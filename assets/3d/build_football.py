"""Modèles 3D de la section football, construits dans Blender 5.3.

  blender --background --factory-startup --python assets/3d/build_football.py -- <dossier de sortie>

Écrit football.blend et un .glb par objet, compressés ensuite (voir assets/3d/README.md).
Unité : le rayon du ballon vaut 1. Repère de Blender : Z vers le haut, -Y vers le spectateur.
"""

import math
import re
import sys
from pathlib import Path

import bmesh
import bpy
from mathutils import Matrix, Vector

OUT = Path(sys.argv[sys.argv.index("--") + 1])
OUT.mkdir(parents=True, exist_ok=True)

for block in list(bpy.data.objects):
    bpy.data.objects.remove(block, do_unlink=True)


def make_object(name, verts, faces, uv=None, uv1=None, smooth=True):
    """Maillage à partir de listes. uv et uv1 : une valeur par sommet."""
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    for layer_name, values in (("UVMap", uv), ("Data", uv1)):
        if values is None:
            continue
        layer = mesh.uv_layers.new(name=layer_name)
        for loop in mesh.loops:
            layer.data[loop.index].uv = values[loop.vertex_index]
    mesh.polygons.foreach_set("use_smooth", [smooth] * len(mesh.polygons))
    mesh.validate()
    mesh.update()
    item = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(item)
    return item


# ---------------------------------------------------------------------------
# Ballon : 12 pentagones et 20 hexagones, chacun une pièce séparée avec son épaisseur.
# uv   : position à plat sur le panneau, de 0 à 1 (pour le marquage et le grain).
# uv1  : (numéro du panneau / 32, distance au centre du panneau de 0 à 1).
# Les panneaux 0 à 11 sont les pentagones.
# ---------------------------------------------------------------------------

def ball_panels():
    phi = (1 + math.sqrt(5)) / 2
    ico = [Vector(v).normalized() for a in (-1, 1) for b in (-phi, phi) for v in ((0, a, b), (a, b, 0), (b, 0, a))]
    edge = min((a - b).length for i, a in enumerate(ico) for b in ico[i + 1:])
    near = lambda a, b: a is not b and abs((a - b).length - edge) < 1e-4
    # Un pentagone regarde le spectateur, une pointe vers le haut.
    front = Matrix.Identity(3)
    axis = ico[0]
    front = axis.rotation_difference(Vector((0, -1, 0))).to_matrix()
    ico = [front @ v for v in ico]
    first = next(v for v in ico if near(ico[0], v))
    angle = math.atan2(first.x, first.z)
    ico = [Matrix.Rotation(-angle, 3, "Y") @ v for v in ico]

    def around(points, center):
        helper = Vector((0, 0, 1)) if abs(center.normalized().z) < 0.9 else Vector((0, 1, 0))
        right = helper.cross(center).normalized()
        up = center.cross(right).normalized()
        return sorted(points, key=lambda p: math.atan2((p - center).dot(up), (p - center).dot(right)))

    panels = []
    for v in ico:
        ring = [v.lerp(n, 1 / 3) for n in ico if near(v, n)]
        panels.append(around(ring, sum(ring, Vector()) / 5))
    for i, a in enumerate(ico):
        for j in range(i + 1, 12):
            for k in range(j + 1, 12):
                b, c = ico[j], ico[k]
                if near(a, b) and near(b, c) and near(a, c):
                    ring = [p.lerp(q, 1 / 3) for p, q in ((a, b), (b, a), (b, c), (c, b), (c, a), (a, c))]
                    panels.append(around(ring, sum(ring, Vector()) / 6))
    return panels


def build_ball():
    rings = [0.22, 0.45, 0.68, 0.84, 0.94, 1.0]
    height = [0.012, 0.011, 0.008, 0.0, -0.014, -0.052]
    per_side = 4
    verts, faces, uv, uv1 = [], [], [], []

    for index, corners in enumerate(ball_panels()):
        center = sum(corners, Vector()) / len(corners)
        normal = center.normalized()
        # Haut du panneau : vers le haut du ballon, pour un marquage droit.
        up = Vector((0, 0, 1)) - normal * normal.z
        up = up.normalized() if up.length > 0.05 else Vector((0, 1, 0))
        right = up.cross(normal)
        inner = min(((corners[i] + corners[(i + 1) % len(corners)]) / 2 - center).length for i in range(len(corners)))
        border = [
            corners[i].lerp(corners[(i + 1) % len(corners)], step / per_side)
            for i in range(len(corners)) for step in range(per_side)
        ]
        count = len(border)
        start = len(verts)

        def add(point, radius, t):
            flat = point - center
            verts.append(point.normalized() * radius)
            uv.append((0.5 + flat.dot(right) / inner / 2.5, 0.5 + flat.dot(up) / inner / 2.5))
            uv1.append(((index + 0.5) / 32, t))
            return len(verts) - 1

        add(center, 1.012, 0.0)
        for t, h in zip(rings, height):
            for point in border:
                add(center.lerp(point, t), 1 + h, t)
        faces += [(start, start + 1 + i, start + 1 + (i + 1) % count) for i in range(count)]
        for ring in range(len(rings) - 1):
            a, b = start + 1 + ring * count, start + 1 + (ring + 1) * count
            faces += [(a + i, b + i, b + (i + 1) % count, a + (i + 1) % count) for i in range(count)]

        # Tranche et dos du panneau, visibles quand le ballon est démonté.
        wall = len(verts)
        for radius in (0.948, 0.87):
            for point in border:
                add(point, radius, 1.0)
        faces += [(wall + i, wall + count + i, wall + count + (i + 1) % count, wall + (i + 1) % count) for i in range(count)]
        back = len(verts)
        for point in border:
            add(point, 0.87, 0.9)
        middle = add(center, 0.87, 0.6)
        faces += [(middle, back + (i + 1) % count, back + i) for i in range(count)]

    item = make_object("Ball", verts, faces, uv, uv1)
    # Toutes les faces vers l'extérieur de chaque pièce.
    bm = bmesh.new()
    bm.from_mesh(item.data)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(item.data)
    bm.free()
    return item


# ---------------------------------------------------------------------------
# Couronne : la silhouette du logo, enroulée deux fois autour d'un anneau évasé.
# ---------------------------------------------------------------------------

CROWN = "M582.1 120C547.8 153.8 540.8 194.8 543 241.1C524.9 214.3 514.9 191.6 505.8 160.7C495.6 181.7 491 202.7 490.2 226C462.7 198.2 446.7 164.5 443.5 125.3C437.5 130.8 431.7 136.3 426.9 143C397.6 184 408.2 238.5 421.8 283.1L323.3 223.2L393.3 435.5C410.5 431 427.9 426.5 445.4 423C557.3 401 683.4 400.9 795.3 423C813.9 426.7 832.1 431.5 850.4 436.4L920.6 223.1L821.1 283.8C835.9 240.6 845.5 186.5 818.7 145.7C813.6 138 807.1 131.6 800.3 125.3C795.6 166.6 780.4 199.8 750.3 228.7C749.9 204.4 745.6 182.3 734.6 160.6C726.7 189.7 714.8 215.9 697.7 240.7C699.1 195.8 692.5 152.7 658.5 120.2C650.1 48.2 587.5 51.7 582.1 120Z"


def flatten(path, steps=7):
    """Tracé SVG en majuscules (M, L, C, Z) vers une liste de points."""
    points, cursor = [], None
    for command, body in re.findall(r"([MLCZ])([^MLCZ]*)", path):
        numbers = [float(n) for n in re.findall(r"-?\d+(?:\.\d+)?", body)]
        pairs = [Vector((numbers[i], numbers[i + 1])) for i in range(0, len(numbers), 2)]
        if command in "ML":
            for point in pairs:
                points.append(point)
                cursor = point
        elif command == "C":
            for i in range(0, len(pairs), 3):
                a, b, c = pairs[i:i + 3]
                for step in range(1, steps + 1):
                    t = step / steps
                    points.append(cursor * (1 - t) ** 3 + a * 3 * t * (1 - t) ** 2 + b * 3 * t * t * (1 - t) + c * t ** 3)
                cursor = c
    clean = [points[0]]
    for point in points[1:]:
        if (point - clean[-1]).length > 0.4:
            clean.append(point)
    if (clean[0] - clean[-1]).length < 0.4:
        clean.pop()
    return clean


BASE_RADIUS = 0.62
MIDDLE_X = 621.9   # axe du logo
HALF_BASE = 228.5  # demi-largeur de la base de la couronne
SCALE = BASE_RADIUS / HALF_BASE
LEAN = 0.33        # évasement mesuré sur les pointes extérieures du logo
GAP = 0.2          # hauteur à laquelle commencent les pointes, au-dessus du bandeau


def crown_radius(z):
    """Rayon et pente à la hauteur z : évasé en bas, vertical tout en haut."""
    if z <= 0.4:
        return BASE_RADIUS + LEAN * z, LEAN
    t = min(1.0, (z - 0.4) / 0.6)
    return BASE_RADIUS + LEAN * (0.4 + 0.6 * (t - t ** 3 + t ** 4 / 2)), LEAN * (1 - t * t * (3 - 2 * t))


def spread(k):
    """Entre l'enroulement régulier et la projection : de face, on retrouve le logo."""
    return 0.45 * k * math.pi / 2 + 0.55 * math.asin(max(-1, min(1, k)))


def build_crown():
    outline = flatten(CROWN, 6)
    # La base est cintrée dans le logo (vue en perspective) : elle redevient plate.
    low = max(p.y for p in outline)
    sag = low - max(p.y for p in outline if abs(p.x - MIDDLE_X) < 20)
    flat = []
    for p in outline:
        k = abs(p.x - MIDDLE_X) / HALF_BASE
        base = low - sag * max(0, 1 - k * k)
        flat.append(Vector(((p.x - MIDDLE_X) * SCALE, max(0, base - p.y) * SCALE, 0)))

    bm = bmesh.new()
    face = bm.faces.new([bm.verts.new(p) for p in flat])
    face.normal_update()
    if face.normal.z < 0:
        face.normal_flip()

    def cut(point, normal):
        bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=point, plane_no=normal, dist=1e-5)

    # Coupes verticales, régulières une fois enroulées : sans elles, la surface ne se courberait pas.
    # Chaque plan suit l'évasement, donc reste vertical sur la couronne.
    steps = 44
    for step in range(1, steps):
        target = -math.pi / 2 + math.pi * step / steps
        a, b = -1.0, 1.0
        for _ in range(40):
            middle = (a + b) / 2
            a, b = (middle, b) if spread(middle) < target else (a, middle)
        x = a * BASE_RADIUS
        cut((x, 0, 0), (1, -a * LEAN, 0))
    for z in (0.12, 0.24, 0.36, 0.48, 0.6, 0.72, 0.84, 0.94):
        cut((0, z, 0), (0, 1, 0))
    bmesh.ops.triangulate(bm, faces=bm.faces[:], quad_method="BEAUTY", ngon_method="BEAUTY")

    thickness = 0.062
    solid = bmesh.ops.extrude_face_region(bm, geom=bm.faces[:])
    for item in solid["geom"]:
        if isinstance(item, bmesh.types.BMVert):
            item.co.z = 1.0  # 0 : face intérieure, 1 : face extérieure
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)

    pieces = []
    for turn in (0, math.pi):
        copy = bm.copy()
        for vert in copy.verts:
            radius, _ = crown_radius(vert.co.y)
            # Les deux moitiés se chevauchent un peu : pas de fente à la jointure.
            angle = spread(vert.co.x / radius) * 1.03 + turn
            r = radius + (vert.co.z - 0.5) * thickness
            vert.co = Vector((r * math.sin(angle), -r * math.cos(angle), vert.co.y + GAP))
        bmesh.ops.recalc_face_normals(copy, faces=copy.faces)
        mesh = bpy.data.meshes.new("Crown")
        copy.to_mesh(mesh)
        copy.free()
        piece = bpy.data.objects.new("Crown", mesh)
        bpy.context.scene.collection.objects.link(piece)
        # Arêtes adoucies : ce sont elles qui accrochent la lumière.
        bpy.context.view_layer.objects.active = piece
        bevel = piece.modifiers.new("Bevel", "BEVEL")
        bevel.width = 0.012
        bevel.segments = 2
        bevel.limit_method = "ANGLE"
        bevel.angle_limit = math.radians(50)
        bevel.use_clamp_overlap = True
        bpy.ops.object.modifier_apply(modifier="Bevel")
        polish(piece.data)
        pieces.append(piece)
    bm.free()

    def ring(name, profile, segments=72):
        """Anneau de révolution. profile : (rayon, hauteur, normale vers l'extérieur, normale vers le haut)."""
        verts, normals = [], []
        for s in range(segments):
            angle = 2 * math.pi * s / segments
            for r, z, out, up in profile:
                verts.append((r * math.sin(angle), -r * math.cos(angle), z))
                normals.append(Vector((out * math.sin(angle), -out * math.cos(angle), up)).normalized())
        n = len(profile)
        faces = [
            (s * n + i, ((s + 1) % segments) * n + i, ((s + 1) % segments) * n + (i + 1) % n, s * n + (i + 1) % n)
            for s in range(segments) for i in range(n) if (profile[i][0], profile[i][1]) != (profile[(i + 1) % n][0], profile[(i + 1) % n][1])
        ]
        item = make_object(name, verts, faces)
        item.data.normals_split_custom_set([normals[loop.vertex_index] for loop in item.data.loops])
        return item

    # Bandeau bombé, puis manchon intérieur qui relie bandeau et pointes.
    r = BASE_RADIUS
    pieces.append(ring("Band", [
        (r - 0.04, 0.0, 0, -1), (r + 0.02, 0.0, 0, -1), (r + 0.045, 0.016, 0.8, -0.7), (r + 0.06, 0.07, 1, 0),
        (r + 0.045, 0.124, 0.8, 0.7), (r + 0.02, 0.14, 0, 1), (r - 0.04, 0.14, 0, 1), (r - 0.04, 0.14, -1, 0), (r - 0.04, 0.0, -1, 0),
    ]))
    pieces.append(ring("Sleeve", [
        (r - 0.05, 0.02, -1, 0), (r - 0.02, 0.02, 1, 0), (r + 0.012, 0.27, 1, 0), (r - 0.012, 0.27, -1, 0),
    ]))

    bpy.ops.object.select_all(action="DESELECT")
    for piece in pieces:
        piece.select_set(True)
    bpy.context.view_layer.objects.active = pieces[0]
    bpy.ops.object.join()
    crown = bpy.context.view_layer.objects.active
    crown.name = "Crown"
    return crown


def polish(mesh):
    """Normales exactes sur les deux grandes faces : sans elles, les longs triangles font des stries."""
    def exact(point):
        angle = math.atan2(point.x, -point.y)
        _, slope = crown_radius(point.z - GAP)
        return Vector((math.sin(angle), -math.cos(angle), -slope)).normalized()

    side = {}  # sommet -> +1 face extérieure, -1 face intérieure
    for polygon in mesh.polygons:
        facing = polygon.normal.dot(exact(polygon.center))
        if abs(facing) > 0.97:
            for vertex in polygon.vertices:
                side[vertex] = 1 if facing > 0 else -1
    soft = [Vector() for _ in mesh.vertices]
    for polygon in mesh.polygons:
        for vertex in polygon.vertices:
            soft[vertex] += polygon.normal * polygon.area
    mesh.polygons.foreach_set("use_smooth", [True] * len(mesh.polygons))
    normals = []
    for loop in mesh.loops:
        vertex = loop.vertex_index
        if vertex in side:
            normals.append(exact(mesh.vertices[vertex].co) * side[vertex])
        else:
            normals.append(soft[vertex].normalized())
    mesh.normals_split_custom_set(normals)


# ---------------------------------------------------------------------------
# But : cadre rond, et filet à mailles hexagonales comme les panneaux du ballon.
# Largeur 24, hauteur 9, profondeur 3 en haut et 7 au sol. L'ouverture regarde le spectateur.
# ---------------------------------------------------------------------------

WIDTH, HEIGHT, TOP_DEPTH, FLOOR_DEPTH = 24.0, 9.0, 3.0, 7.0


def tube(points, radius, sides=12):
    """Tube le long d'une ligne brisée, coudes compris."""
    verts, faces = [], []
    count = len(points)
    for i, point in enumerate(points):
        before = (point - points[i - 1]).normalized() if i > 0 else None
        ahead = (points[i + 1] - point).normalized() if i < count - 1 else None
        direction = ((before or ahead) + (ahead or before)).normalized()
        helper = Vector((0, 1, 0)) if abs(direction.y) < 0.9 else Vector((1, 0, 0))
        side = direction.cross(helper).normalized()
        other = direction.cross(side).normalized()
        stretch = 1.0
        if before and ahead:
            stretch = 1 / max(0.4, math.cos(before.angle(ahead) / 2))
        for s in range(sides):
            angle = 2 * math.pi * s / sides
            offset = side * math.cos(angle) + other * math.sin(angle)
            if before and ahead and before.angle(ahead) > 0.01:
                bend = (ahead - before).normalized()
                offset += bend * offset.dot(bend) * (stretch - 1)
            verts.append(point + offset * radius)
    for i in range(count - 1):
        for s in range(sides):
            a, b = i * sides + s, i * sides + (s + 1) % sides
            faces.append((a, b, b + sides, a + sides))
    faces.append(tuple(range(sides - 1, -1, -1)))
    faces.append(tuple((count - 1) * sides + s for s in range(sides)))
    return verts, faces


def build_goal():
    half = WIDTH / 2
    parts = [
        ([Vector((-half, 0, 0)), Vector((-half, 0, HEIGHT)), Vector((half, 0, HEIGHT)), Vector((half, 0, 0))], 0.3, 14),
        ([Vector((-half, 0, HEIGHT)), Vector((-half, TOP_DEPTH, HEIGHT)), Vector((-half, FLOOR_DEPTH, 0)), Vector((-half, 0, 0))], 0.12, 8),
        ([Vector((half, 0, HEIGHT)), Vector((half, TOP_DEPTH, HEIGHT)), Vector((half, FLOOR_DEPTH, 0)), Vector((half, 0, 0))], 0.12, 8),
        ([Vector((-half, FLOOR_DEPTH, 0)), Vector((half, FLOOR_DEPTH, 0))], 0.12, 8),
        ([Vector((-half, TOP_DEPTH, HEIGHT)), Vector((half, TOP_DEPTH, HEIGHT))], 0.08, 8),
    ]
    verts, faces = [], []
    for points, radius, sides in parts:
        part_verts, part_faces = tube(points, radius, sides)
        shift = len(verts)
        verts += part_verts
        faces += [tuple(i + shift for i in face) for face in part_faces]
    goal = make_object("Goal", verts, faces)
    bm = bmesh.new()
    bm.from_mesh(goal.data)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(goal.data)
    bm.free()
    bpy.context.view_layer.objects.active = goal
    goal.select_set(True)
    bpy.ops.object.shade_auto_smooth(angle=math.radians(50))
    for modifier in list(goal.modifiers):
        bpy.ops.object.modifier_apply(modifier=modifier.name)
    return goal


def build_net():
    half = WIDTH / 2
    slant = Vector((0, FLOOR_DEPTH - TOP_DEPTH, -HEIGHT))
    # (coin, axe u, axe v, longueur u, longueur v, polygone utile en uv, creux)
    surfaces = [
        (Vector((-half, TOP_DEPTH, HEIGHT)), Vector((1, 0, 0)), slant.normalized(), WIDTH, slant.length, None, 0.55),
        (Vector((-half, 0, HEIGHT)), Vector((1, 0, 0)), Vector((0, 1, 0)), WIDTH, TOP_DEPTH, None, 0.35),
        (Vector((-half, 0, HEIGHT)), Vector((0, 1, 0)), Vector((0, 0, -1)), FLOOR_DEPTH, HEIGHT, "side", 0.3),
        (Vector((half, 0, HEIGHT)), Vector((0, 1, 0)), Vector((0, 0, -1)), FLOOR_DEPTH, HEIGHT, "side", 0.3),
    ]
    a = 0.56  # côté d'une maille
    width = 0.045
    verts, faces, uv, uv1 = [], [], [], []

    for corner, axis_u, axis_v, length_u, length_v, shape, sag in surfaces:
        normal = axis_u.cross(axis_v).normalized()
        if normal.y < 0 or (abs(normal.y) < 0.5 and normal.z < 0):
            normal = -normal
        if shape == "side":
            normal = Vector((1 if corner.x > 0 else -1, 0, 0))

        def limit(v):
            """Bord arrière du panneau de côté, à cette hauteur."""
            return TOP_DEPTH + (FLOOR_DEPTH - TOP_DEPTH) * v / length_v if shape == "side" else length_u

        def edge_distance(u, v):
            return max(0.0, min(u, limit(v) - u, v, length_v - v))

        def place(u, v):
            loose = min(1.0, edge_distance(u, v) / 2.2)
            loose = loose * loose * (3 - 2 * loose)
            return corner + axis_u * u + axis_v * v + normal * sag * loose, loose

        def clip(p, q):
            """Coupe un fil sur les bords du panneau."""
            inside = lambda s: 0 <= s[0] <= limit(s[1]) and 0 <= s[1] <= length_v
            if not inside(p) and not inside(q):
                return None
            for first, second in ((True, False), (False, True)):
                good, bad = (p, q) if first else (q, p)
                if inside(good) and not inside(bad):
                    low, high = 0.0, 1.0
                    for _ in range(14):
                        middle = (low + high) / 2
                        point = (good[0] + (bad[0] - good[0]) * middle, good[1] + (bad[1] - good[1]) * middle)
                        low, high = (middle, high) if inside(point) else (low, middle)
                    cut = (good[0] + (bad[0] - good[0]) * low, good[1] + (bad[1] - good[1]) * low)
                    return (good, cut) if first else (cut, good)
            return p, q

        step_u, step_v = math.sqrt(3) * a, 1.5 * a
        for row in range(-1, int(length_v / step_v) + 2):
            for column in range(-1, int(length_u / step_u) + 2):
                cu = column * step_u + (step_u / 2 if row % 2 else 0)
                cv = row * step_v
                corners = [(cu + a * math.sin(math.radians(60 * i)), cv - a * math.cos(math.radians(60 * i))) for i in range(6)]
                # Trois côtés par maille : les voisines apportent les autres.
                for i in range(3):
                    thread = clip(corners[i], corners[i + 1])
                    if not thread:
                        continue
                    (p, loose_p), (q, loose_q) = place(*thread[0]), place(*thread[1])
                    if (q - p).length < 0.03:
                        continue
                    across = (q - p).normalized().cross(normal).normalized() * width / 2
                    base = len(verts)
                    verts += [p - across, p + across, q + across, q - across]
                    uv += [(thread[0][0] / 32, thread[0][1] / 32)] * 2 + [(thread[1][0] / 32, thread[1][1] / 32)] * 2
                    uv1 += [(loose_p, 0.5)] * 2 + [(loose_q, 0.5)] * 2
                    faces.append((base, base + 1, base + 2, base + 3))
    return make_object("Net", verts, faces, uv, uv1, smooth=False)


# ---------------------------------------------------------------------------
# Plot d'entraînement. uv.y : hauteur, pour la bande claire.
# ---------------------------------------------------------------------------

def build_cone():
    profile = [
        (0.0, 1.62), (0.16, 1.62), (0.2, 1.58), (0.62, 0.17), (0.66, 0.13), (0.98, 0.12), (1.02, 0.09), (1.02, 0.0),
    ]
    segments = 28
    verts, faces, uv = [], [], []
    for r, z in profile:
        for s in range(segments):
            angle = 2 * math.pi * s / segments
            verts.append((r * math.cos(angle), r * math.sin(angle), z))
            uv.append((s / segments, z / 1.62))
    for i in range(len(profile) - 1):
        for s in range(segments):
            p, q = i * segments + s, i * segments + (s + 1) % segments
            faces.append((p, p + segments, q + segments, q) if i else (p, p + segments, q + segments))
    cone = make_object("Cone", verts, faces, uv)
    bm = bmesh.new()
    bm.from_mesh(cone.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(cone.data)
    bm.free()
    bpy.context.view_layer.objects.active = cone
    cone.select_set(True)
    bpy.ops.object.shade_auto_smooth(angle=math.radians(35))
    for modifier in list(cone.modifiers):
        bpy.ops.object.modifier_apply(modifier=modifier.name)
    return cone


def export(item, name):
    bpy.ops.object.select_all(action="DESELECT")
    item.select_set(True)
    bpy.context.view_layer.objects.active = item
    bpy.ops.export_scene.gltf(
        filepath=str(OUT / f"{name}.glb"), export_format="GLB", use_selection=True, export_apply=True,
        export_materials="NONE", export_animations=False, export_yup=True,
    )
    mesh = item.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    mesh.calc_loop_triangles()
    print(f"MODELE {name}: {len(mesh.vertices)} sommets, {len(mesh.loop_triangles)} triangles, taille {tuple(round(v, 2) for v in item.dimensions)}")


items = {"ball": build_ball(), "crown": build_crown(), "goal": build_goal(), "net": build_net(), "cone": build_cone()}
for key, thing in items.items():
    export(thing, key)
bpy.ops.wm.save_as_mainfile(filepath=str(OUT / "football.blend"), compress=True)
