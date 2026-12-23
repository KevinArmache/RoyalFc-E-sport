"""Modèles 3D de la section e-sport, construits dans Blender 5.3 : la manette et la couronne.

  blender --background --factory-startup --python assets/3d/build_esport.py -- <dossier de sortie> [fin]

Écrit esport.blend et un .glb par objet, compressés ensuite (voir assets/3d/README.md). Avec « fin », le
fichier Blender contient la manette très détaillée, pour en faire des images : il pèse alors 32 Mo. La forme de la manette est décrite dans pad_shape.py, en millimètres.

Unité du site : 1 pour 64 mm, la manette est alors large de 2,6. Repère de Blender : Z vers le haut,
-Y vers le spectateur.
"""

import math
import sys
from pathlib import Path

import bmesh
import bpy
import numpy as np
import openvdb
from mathutils import Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).parent))
import pad_shape as shape  # noqa: E402
from common import clear_scene, export, flatten, join, make_object  # noqa: E402

OUT, *OPTIONS = sys.argv[sys.argv.index("--") + 1:]
OUT = Path(OUT)
OUT.mkdir(parents=True, exist_ok=True)
clear_scene()

SCALE = 1 / 64

# Pièces de la manette, dans l'ordre lu par le site (src/three/esport/pad.js).
PARTS = [
    "core", "front", "back", "gripLeft", "gripRight", "bumperLeft", "bumperRight", "triggerLeft", "triggerRight",
    "stickLeft", "stickRight", "ringLeft", "ringRight", "cross", "keyUp", "keyRight", "keyDown", "keyLeft",
    "start", "startRing", "pillLeft", "pillRight",
]


def to_blender(points):
    """Millimètres (y vers le haut, z vers le spectateur) vers les unités et les axes de Blender."""
    p = np.asarray(points, dtype=np.float64) * SCALE
    return np.column_stack((p[:, 0], -p[:, 2], p[:, 1]))


def turn(normals):
    n = np.asarray(normals, dtype=np.float64)
    return np.column_stack((n[:, 0], -n[:, 2], n[:, 1]))


def gradient(field, points, e=0.05):
    x, y, z = points[:, 0], points[:, 1], points[:, 2]
    g = np.column_stack((
        field(x + e, y, z) - field(x - e, y, z), field(x, y + e, z) - field(x, y - e, z), field(x, y, z + e) - field(x, y, z - e),
    ))
    return g / np.maximum(np.linalg.norm(g, axis=1), 1e-9)[:, None]


def occlusion(points, normals):
    """Lumière qui atteint chaque point : 1 à l'air libre, moins dans un creux."""
    dark = np.zeros(len(points))
    for reach, weight in ((1.2, 0.34), (3.0, 0.3), (6.5, 0.22), (13.0, 0.14)):
        p = points + normals * reach
        gap = shape.assembled(p[:, 0], p[:, 1], p[:, 2])
        dark += weight * np.clip(1 - gap / reach, 0, 1)
    return np.clip(1 - dark, 0, 1)


def sculpt(field, box, step):
    """Surface d'une fonction de distance : points en millimètres et quadrilatères."""
    axes = [np.arange(low, high + step, step, dtype=np.float32) for low, high in box]
    x, y, z = np.meshgrid(*axes, indexing="ij", sparse=True)
    size = tuple(len(axis) for axis in axes)
    values = np.broadcast_to(field(x, y, z), size).astype(np.float32)
    # Bord du volume : toujours dehors, la surface se referme.
    values = values.copy()
    for axis in range(3):
        for side in (0, -1):
            index = [slice(None)] * 3
            index[axis] = side
            values[tuple(index)] = np.maximum(values[tuple(index)], step)
    grid = openvdb.FloatGrid(float(step * 3))
    grid.copyFromArray(values)
    points, quads = grid.convertToQuads()
    points = points.astype(np.float64) * step + np.array([low for low, _ in box])
    return points, quads


def largest(points, quads):
    """Ne garde que le plus gros morceau : les rainures laissent parfois un copeau isolé."""
    parent = np.arange(len(points))

    def root(i):
        while parent[i] != i:
            parent[i] = parent[parent[i]]
            i = parent[i]
        return i

    for quad in quads:
        a = root(quad[0])
        for other in quad[1:]:
            parent[root(other)] = a
    roots = np.array([root(i) for i in range(len(points))])
    names, counts = np.unique(roots[quads[:, 0]], return_counts=True)
    keep = roots == names[np.argmax(counts)]
    moved = np.cumsum(keep) - 1
    return points[keep], moved[quads[keep[quads[:, 0]]]]


def outward(points, faces, normals):
    """Tourne chaque face du côté de ses normales."""
    result = []
    for size in (3, 4):
        group = np.array([face for face in faces if len(face) == size], dtype=np.int64)
        if len(group) == 0:
            continue
        a, b, c = (points[group[:, i]] for i in range(3))
        flat = np.cross(b - a, c - a)
        inside = np.einsum("ij,ij->i", flat, normals[group].sum(axis=1)) < 0
        group[inside] = group[inside, ::-1]
        result += group.tolist()
    return result


def build_mesh(name, points, faces, normals):
    """Objet Blender avec des normales exactes. Un coin trop vif garde la normale de sa face."""
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(to_blender(points).tolist(), [], outward(points, faces, normals))
    mesh.polygons.foreach_set("use_smooth", [True] * len(mesh.polygons))
    mesh.update()
    turned = turn(normals)
    flat = np.zeros(len(mesh.polygons) * 3)
    mesh.polygons.foreach_get("normal", flat)
    flat = flat.reshape(-1, 3)
    corners = np.zeros(len(mesh.loops), dtype=np.int64)
    mesh.loops.foreach_get("vertex_index", corners)
    owner = np.repeat(np.arange(len(mesh.polygons)), [len(polygon.vertices) for polygon in mesh.polygons])
    soft = turned[corners]
    agree = np.einsum("ij,ij->i", soft, flat[owner])
    chosen = np.where(agree[:, None] > 0.45, soft, flat[owner])
    # Normales libres : gardées telles quelles. La méthode habituelle les arrondit coin par coin, les
    # sommets ne se soudent plus et le fichier double de poids.
    layer = mesh.attributes.new("custom_normal", "FLOAT_VECTOR", "CORNER")
    layer.data.foreach_set("vector", chosen.astype(np.float32).ravel())
    item = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(item)
    return item


def settle(field, points, rounds=3):
    """Repose chaque point exactement sur la surface."""
    for _ in range(rounds):
        distance = field(points[:, 0], points[:, 1], points[:, 2])
        points = points - gradient(field, points) * np.clip(distance, -0.4, 0.4)[:, None]
    return points


def simplify(points, quads, triangles, field):
    """Réduit le nombre de triangles sans quitter la surface."""
    mesh = bpy.data.meshes.new("Brut")
    mesh.from_pydata(points.tolist(), [], quads.tolist())
    item = bpy.data.objects.new("Brut", mesh)
    bpy.context.scene.collection.objects.link(item)
    bpy.context.view_layer.objects.active = item
    modifier = item.modifiers.new("Moins", "DECIMATE")
    modifier.ratio = min(1, triangles / (len(quads) * 2))
    modifier.use_collapse_triangulate = True
    evaluated = item.evaluated_get(bpy.context.evaluated_depsgraph_get())
    low = evaluated.to_mesh()
    result = np.array([vertex.co[:] for vertex in low.vertices])
    faces = np.array([polygon.vertices[:] for polygon in low.polygons])
    bpy.data.objects.remove(item, do_unlink=True)
    return settle(field, result), faces


def lathe(profile, spot, segments):
    """Pièce de révolution, tournée autour d'un axe perpendiculaire à la face.

    profile : (rayon, hauteur, normale vers l'extérieur, normale vers le haut), du centre du dessus
    jusqu'en bas. Un point doublé avec deux normales marque une arête vive.
    """
    points, normals, faces = [], [], []
    count = len(profile)
    for s in range(segments):
        angle = 2 * math.pi * s / segments
        for r, h, out, up in profile:
            points.append((spot[0] + r * math.cos(angle), spot[1] + r * math.sin(angle), h))
            length = math.hypot(out, up) or 1
            normals.append((out * math.cos(angle) / length, out * math.sin(angle) / length, up / length))
    for s in range(segments):
        a, b = s * count, ((s + 1) % segments) * count
        for i in range(count - 1):
            if profile[i][:2] == profile[i + 1][:2]:
                continue
            if profile[i][0] < 1e-6:
                faces.append((a + i, a + i + 1, b + i + 1))
            else:
                faces.append((a + i, a + i + 1, b + i + 1, b + i))
    return np.array(points), faces, np.array(normals)


def ring_profile(radius, tube, height, sides=6):
    """Anneau de lumière : un cercle qui tourne autour de l'axe."""
    return [
        (radius + tube * math.cos(a), height + tube * math.sin(a), math.cos(a), math.sin(a))
        for a in (math.pi * 2 * i / sides for i in range(sides + 1))
    ]


def face_height(spot):
    return float(shape.face_z(spot[0], spot[1]))


def stick_profile(top):
    return [
        (0, top + 7.9, 0, 1), (4.5, top + 8.1, -0.08, 1), (7.8, top + 8.8, -0.3, 1), (9.4, top + 9.5, -0.2, 1),
        (10.5, top + 9.5, 0.45, 1), (11.2, top + 8.8, 1, 0.45), (11.35, top + 7.6, 1, 0), (11.1, top + 6.4, 1, -0.4),
        (10.2, top + 5.6, 0.5, -1), (8.0, top + 5.1, 0.2, -1), (6.6, top + 4.2, 0.8, -0.7), (6.2, top + 2.4, 1, 0),
        (6.3, top - 0.6, 1, 0.1), (7.6, top - 2.2, 0.75, 0.75), (10.6, top - 3.6, 0.5, 0.9), (12.9, top - 6.2, 0.8, 0.5),
    ]


def key_profile(top, radius, rise):
    return [
        (0, top + rise, 0, 1), (radius * 0.6, top + rise - 0.12, 0.08, 1), (radius - 1.1, top + rise - 0.4, 0.3, 1),
        (radius - 0.3, top + rise - 1.0, 0.85, 0.6), (radius, top + rise - 1.8, 1, 0.1), (radius, top - 5, 1, 0),
    ]


def cross_field(x, y, z):
    top = face_height(shape.CROSS)
    r = np.sqrt((x - shape.CROSS[0]) ** 2 + (y - shape.CROSS[1]) ** 2)
    # Branches relevées aux extrémités, creux au milieu.
    lid = z - (top + 1.0 + 0.011 * r * r)
    d = shape.smax(shape.cross_2d(x, y), lid, 1.7)
    dip = np.sqrt(r * r + (z - top - 9.4) ** 2) - 8.8
    return np.maximum(shape.smax(d, -dip, 1.0), top - 4 - z)


def pill_field(spot):
    top = face_height(spot)
    return lambda x, y, z: np.maximum(shape.smax(shape.pill_2d(x, y, spot), z - top - 0.9, 1.0), top - 4 - z)


HALF = 89.0
FULL = ((-HALF, HALF), (-78, 50), (-46, 22))
RIGHT = ((-0.6, HALF), (-78, 50), (-46, 22))


def side(field, sign):
    """Une pièce double (poignée, gâchette) : seulement la moitié droite ou gauche."""
    return lambda x, y, z: field(x * sign, y, z)


def sculpted(field, box, triangles, step=0.5, mirror=False):
    """Pièce sculptée, en deux versions : légère pour le site, fine pour les images."""
    points, quads = largest(*sculpt(field, box, step))
    if mirror:
        points = points * (-1, 1, 1)
        surface = side(field, -1)
    else:
        surface = field
    points = settle(surface, points, 2)
    light, faces = simplify(points, quads, triangles, surface)
    return {
        "light": (light, faces, gradient(surface, light)),
        "fine": (points, quads, gradient(surface, points, 0.12)),
    }


def turned(profile, spot, segments):
    light = lathe(profile, spot, segments)
    return {"light": light, "fine": lathe(profile, spot, 160)}


def build_parts():
    tops = {spot: face_height(spot) for spot in (*shape.STICKS, *shape.KEYS, shape.START)}
    parts = {
        "core": sculpted(shape.core, FULL, 2400),
        "front": sculpted(shape.front_shell, ((-72, 72), (-34, 46), (-10, 18)), 4200, 0.4),
        "back": sculpted(shape.back_shell, FULL, 1700),
    }
    for name, field, triangles in (("grip", shape.grip, 900), ("bumper", shape.bumper, 420), ("trigger", shape.trigger, 420)):
        parts[f"{name}Right"] = sculpted(field, RIGHT, triangles)
        parts[f"{name}Left"] = sculpted(field, RIGHT, triangles, mirror=True)
    for name, spot in (("Left", shape.STICKS[0]), ("Right", shape.STICKS[1])):
        parts[f"stick{name}"] = turned(stick_profile(tops[spot]), spot, 32)
        parts[f"ring{name}"] = turned(ring_profile(shape.WELL + 0.35, 0.8, tops[spot] - 0.45), spot, 44)
    for name, spot in zip(("keyUp", "keyRight", "keyDown", "keyLeft"), shape.KEYS):
        parts[name] = turned(key_profile(tops[spot], shape.KEY, 1.9), spot, 26)
    parts["start"] = turned(key_profile(tops[shape.START], shape.START_KEY, 1.5), shape.START, 56)
    parts["startRing"] = turned(ring_profile(shape.START_KEY + 1.15, 0.7, tops[shape.START] - 0.1), shape.START, 72)
    cx, cy = shape.CROSS
    parts["cross"] = sculpted(cross_field, ((cx - 15, cx + 15), (cy - 15, cy + 15), (6, 20)), 620, 0.22)
    for name, spot in (("pillLeft", shape.PILLS[0]), ("pillRight", shape.PILLS[1])):
        parts[name] = sculpted(pill_field(spot), ((spot[0] - 8, spot[0] + 8), (spot[1] - 4, spot[1] + 4), (6, 18)), 130, 0.22)
    return parts


def build_pad(parts):
    """Un seul maillage pour le site : le numéro de la pièce est rangé dans les coordonnées UV."""
    points, faces, normals, data = [], [], [], []
    start = 0
    for index, name in enumerate(PARTS):
        p, f, n = parts[name]["light"]
        # Lumière reçue par pas de 1/64 : assez fin pour l'œil.
        light = np.round(occlusion(p, n) * 64) / 64
        points.append(p)
        normals.append(n)
        faces += [tuple(int(i) + start for i in face) for face in f]
        data.append(np.column_stack((np.full(len(p), (index + 0.5) / len(PARTS)), light)))
        start += len(p)
    item = build_mesh("Pad", np.concatenate(points), faces, np.concatenate(normals))
    corners = np.zeros(len(item.data.loops), dtype=np.int64)
    item.data.loops.foreach_get("vertex_index", corners)
    layer = item.data.uv_layers.new(name="UVMap")
    layer.uv.foreach_set("vector", np.concatenate(data)[corners].astype(np.float32).ravel())
    return item


# ---------------------------------------------------------------------------
# Couronne du logo e-sport, taillée à angles vifs et enroulée deux fois autour d'un anneau évasé.
# ---------------------------------------------------------------------------

CROWN = "M640 164L705.4 218L759.6 330L873.6 263L844 426L436 426L406.4 263L520.4 330L574.6 218Z"
GEMS = ((640, 307.6, 27.0, 45), (513.5, 382.5, 9.5, 0), (766.5, 382.5, 9.5, 0))
MIDDLE_X = 640.0
HALF_BASE = 204.0
BASE_RADIUS = 0.78
CROWN_SCALE = BASE_RADIUS / HALF_BASE
LEAN = 0.18
GAP = 0.25


def crown_radius(z):
    return BASE_RADIUS + LEAN * z


def spread(k):
    """Entre l'enroulement régulier et la projection : de face, on retrouve le logo."""
    return 0.5 * k * math.pi / 2 + 0.5 * math.asin(max(-1, min(1, k)))


def place_on_crown(x, y, depth, turn_angle):
    radius = crown_radius(y)
    angle = spread(x / radius) * 1.02 + turn_angle
    r = radius + depth
    return Vector((r * math.sin(angle), -r * math.cos(angle), y + GAP))


def build_crown():
    outline = [Vector(((p.x - MIDDLE_X) * CROWN_SCALE, (426 - p.y) * CROWN_SCALE, 0)) for p in flatten(CROWN)]
    bm = bmesh.new()
    bm.faces.new([bm.verts.new(p) for p in outline])

    # Emplacements des pierres : trous carrés, posés en losange ou à plat.
    hole_edges = []
    for x, y, half, angle in GEMS:
        corners = []
        for i in range(4):
            a = math.radians(angle + 45 + 90 * i)
            reach = half * (1 if angle else math.sqrt(2))
            corners.append(bm.verts.new((((x - MIDDLE_X) + reach * math.cos(a)) * CROWN_SCALE, ((426 - y) + reach * math.sin(a)) * CROWN_SCALE, 0)))
        hole_edges += [bm.edges.new((corners[i], corners[(i + 1) % 4])) for i in range(4)]
    border = list(bm.edges)
    bmesh.ops.delete(bm, geom=bm.faces[:], context="FACES_ONLY")
    bmesh.ops.triangle_fill(bm, use_beauty=True, use_dissolve=False, edges=border)
    for face in bm.faces:
        if face.normal.z < 0:
            face.normal_flip()

    def cut(point, normal):
        bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=point, plane_no=normal, dist=1e-5)

    steps = 34
    for step in range(1, steps):
        target = -math.pi / 2 + math.pi * step / steps
        a, b = -1.0, 1.0
        for _ in range(40):
            middle = (a + b) / 2
            a, b = (middle, b) if spread(middle) < target else (a, middle)
        cut((a * BASE_RADIUS, 0, 0), (1, -a * LEAN, 0))
    for z in (0.2, 0.4, 0.6, 0.8):
        cut((0, z, 0), (0, 1, 0))
    bmesh.ops.triangulate(bm, faces=bm.faces[:], quad_method="BEAUTY", ngon_method="BEAUTY")

    thickness = 0.085
    solid = bmesh.ops.extrude_face_region(bm, geom=bm.faces[:])
    for item in solid["geom"]:
        if isinstance(item, bmesh.types.BMVert):
            item.co.z = 1.0
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)

    pieces = []
    for turn_angle in (0, math.pi):
        copy = bm.copy()
        for vert in copy.verts:
            vert.co = place_on_crown(vert.co.x, vert.co.y, (vert.co.z - 0.5) * thickness, turn_angle)
        bmesh.ops.recalc_face_normals(copy, faces=copy.faces)
        mesh = bpy.data.meshes.new("Couronne")
        copy.to_mesh(mesh)
        copy.free()
        piece = bpy.data.objects.new("Couronne", mesh)
        bpy.context.scene.collection.objects.link(piece)
        bpy.context.view_layer.objects.active = piece
        bevel = piece.modifiers.new("Bevel", "BEVEL")
        bevel.width = 0.014
        bevel.segments = 2
        bevel.limit_method = "ANGLE"
        bevel.angle_limit = math.radians(50)
        bevel.use_clamp_overlap = True
        bpy.ops.object.modifier_apply(modifier="Bevel")
        polish(piece.data)
        pieces.append(piece)
    bm.free()

    r = BASE_RADIUS
    pieces.append(crown_ring("Bandeau", [
        (r - 0.05, 0.0, 0, -1), (r + 0.02, 0.0, 0, -1), (r + 0.055, 0.018, 0.8, -0.7), (r + 0.072, 0.085, 1, 0),
        (r + 0.055, 0.152, 0.8, 0.7), (r + 0.02, 0.17, 0, 1), (r - 0.05, 0.17, 0, 1), (r - 0.05, 0.17, -1, 0), (r - 0.05, 0.0, -1, 0),
    ]))
    pieces.append(crown_ring("Manchon", [
        (r - 0.055, 0.03, -1, 0), (r - 0.02, 0.03, 1, 0), (r + 0.01, 0.31, 1, 0), (r - 0.014, 0.31, -1, 0),
    ]))
    crown = join(pieces, "Crown")
    tag(crown, 0)

    # Pierres : octaèdres aplatis au milieu des trous, allumés sur le site.
    stones = []
    for turn_angle in (0, math.pi):
        for x, y, half, angle in GEMS:
            stones.append(build_gem((x - MIDDLE_X) * CROWN_SCALE, (426 - y) * CROWN_SCALE, half * CROWN_SCALE, angle, turn_angle))
    gems = join(stones, "Gems")
    tag(gems, 1)
    return join([crown, gems], "EsportCrown")


def build_gem(x, y, half, angle, turn_angle):
    reach = half * (1 if angle else math.sqrt(2)) * 0.9
    verts = [place_on_crown(x, y, 0.075, turn_angle)]
    for inner, depth in ((0.55, 0.062), (1.0, 0.0)):
        for i in range(4):
            a = math.radians(angle + 45 + 90 * i)
            verts.append(place_on_crown(x + reach * inner * math.cos(a), y + reach * inner * math.sin(a), depth, turn_angle))
    faces = [(0, 1 + i, 1 + (i + 1) % 4) for i in range(4)] + [(1 + i, 5 + i, 5 + (i + 1) % 4, 1 + (i + 1) % 4) for i in range(4)]
    return make_object("Pierre", verts, faces, smooth=False)


def tag(item, value):
    """uv.x : 0 pour le métal, 1 pour les pierres."""
    layer = item.data.uv_layers.new(name="UVMap")
    for loop in item.data.loops:
        layer.data[loop.index].uv = (value, 0)


def crown_ring(name, profile, segments=64):
    verts, normals = [], []
    for s in range(segments):
        angle = 2 * math.pi * s / segments
        for r, z, out, up in profile:
            verts.append((r * math.sin(angle), -r * math.cos(angle), z))
            normals.append(Vector((out * math.sin(angle), -out * math.cos(angle), up)).normalized())
    n = len(profile)
    faces = [
        (s * n + i, ((s + 1) % segments) * n + i, ((s + 1) % segments) * n + (i + 1) % n, s * n + (i + 1) % n)
        for s in range(segments) for i in range(n) if profile[i][:2] != profile[(i + 1) % n][:2]
    ]
    item = make_object(name, verts, faces)
    item.data.normals_split_custom_set([normals[loop.vertex_index] for loop in item.data.loops])
    return item


def polish(mesh):
    """Normales exactes sur les deux grandes faces, les chants gardent les leurs."""
    def exact(point):
        angle = math.atan2(point.x, -point.y)
        return Vector((math.sin(angle), -math.cos(angle), -LEAN)).normalized()

    wide = {}
    for polygon in mesh.polygons:
        facing = polygon.normal.dot(exact(polygon.center))
        if abs(facing) > 0.96:
            for vertex in polygon.vertices:
                wide[vertex] = 1 if facing > 0 else -1
    soft = [Vector() for _ in mesh.vertices]
    for polygon in mesh.polygons:
        for vertex in polygon.vertices:
            soft[vertex] += polygon.normal * polygon.area
    mesh.polygons.foreach_set("use_smooth", [True] * len(mesh.polygons))
    normals = []
    for loop in mesh.loops:
        vertex = loop.vertex_index
        normals.append(exact(mesh.vertices[vertex].co) * wide[vertex] if vertex in wide else soft[vertex].normalized())
    mesh.normals_split_custom_set(normals)


pieces = build_parts()
export(build_pad(pieces), OUT / "pad.glb")
crown = build_crown()
export(crown, OUT / "crown-esport.glb")

# Le fichier Blender garde une pièce par objet.
detail = "fine" if "fin" in OPTIONS else "light"
bpy.data.objects.remove(bpy.data.objects["Pad"], do_unlink=True)
pad = bpy.data.collections.new("Manette")
bpy.context.scene.collection.children.link(pad)
for name in PARTS:
    item = build_mesh(name, *pieces[name][detail])
    bpy.context.scene.collection.objects.unlink(item)
    pad.objects.link(item)
bpy.ops.wm.save_as_mainfile(filepath=str(OUT / "esport.blend"), compress=True)
