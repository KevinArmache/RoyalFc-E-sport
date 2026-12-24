"""Modèles 3D de la section e-sport, construits dans Blender 5.3 : la manette et la couronne.

  blender --background --factory-startup --python assets/3d/build_esport.py -- <dossier de sortie> [fin]

Écrit esport.blend et un .glb par objet, compressés ensuite (voir assets/3d/README.md). Avec « fin », le
fichier Blender contient la manette très détaillée, pour en faire des images : il pèse alors 32 Mo. La
forme de la manette est décrite dans pad_shape.py, en millimètres.

Unité du site : 1 pour 64 mm, la manette est alors large de 2,7. Repère de Blender : Z vers le haut,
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
from mathutils.geometry import tessellate_polygon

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
    "core", "centre", "back", "shellLeft", "shellRight", "touchpad", "strip", "bumperLeft", "bumperRight", "triggerLeft",
    "triggerRight", "stickLeft", "stickRight", "ringLeft", "ringRight", "cross", "keyUp", "keyRight", "keyDown", "keyLeft",
    "start", "pillLeft", "pillRight", "mute",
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


def simplify(points, quads, triangles, field, care=None):
    """Réduit le nombre de triangles sans quitter la surface. care : là où la caméra s'approche, de 0 à 1."""
    mesh = bpy.data.meshes.new("Brut")
    mesh.from_pydata(points.tolist(), [], quads.tolist())
    item = bpy.data.objects.new("Brut", mesh)
    bpy.context.scene.collection.objects.link(item)
    bpy.context.view_layer.objects.active = item
    modifier = item.modifiers.new("Moins", "DECIMATE")
    modifier.ratio = min(1, triangles / (len(quads) * 2))
    modifier.use_collapse_triangulate = True
    if care is not None:
        group = item.vertex_groups.new(name="Soin")
        levels = np.round(1 - care(points[:, 0], points[:, 1]), 1)
        for level in np.unique(levels):
            group.add(np.flatnonzero(levels == level).tolist(), float(level), "REPLACE")
        modifier.vertex_group = "Soin"
        modifier.vertex_group_factor = 1.0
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


def sweep(path, ups, wide, high, sides=8):
    """Bande de lumière : un ovale qui suit un chemin, posé sur la coque."""
    along = np.gradient(path, axis=0)
    along /= np.linalg.norm(along, axis=1)[:, None]
    across = np.cross(along, ups)
    across /= np.linalg.norm(across, axis=1)[:, None]
    ups = np.cross(across, along)
    angles = np.pi * 2 * np.arange(sides) / sides
    c, s = np.cos(angles)[None, :, None], np.sin(angles)[None, :, None]
    points = (path[:, None] + c * wide * across[:, None] + s * high * ups[:, None]).reshape(-1, 3)
    normals = (c / wide * across[:, None] + s / high * ups[:, None]).reshape(-1, 3)
    normals /= np.linalg.norm(normals, axis=1)[:, None]
    faces = [
        (i * sides + j, (i + 1) * sides + j, (i + 1) * sides + (j + 1) % sides, i * sides + (j + 1) % sides)
        for i in range(len(path) - 1) for j in range(sides)
    ]
    # Bouts fermés, chacun avec ses propres sommets.
    for end, sign in ((0, -1), (len(path) - 1, 1)):
        first = len(points)
        points = np.concatenate((points, points[end * sides:(end + 1) * sides]))
        normals = np.concatenate((normals, np.tile(along[end] * sign, (sides, 1))))
        faces += [(first, first + j, first + j + 1) for j in range(1, sides - 1)]
    return points, faces, normals


def gather(pieces):
    """Plusieurs morceaux en une seule pièce."""
    points, faces, normals, first = [], [], [], 0
    for p, f, n in pieces:
        points.append(p)
        normals.append(n)
        faces += [tuple(int(i) + first for i in face) for face in f]
        first += len(p)
    return np.concatenate(points), faces, np.concatenate(normals)


def strip_path(count):
    """Contour du pavé tactile, d'un côté à l'autre en passant par le bas."""
    reach = 7 + shape.STRIP
    corner, base = np.array((21.94, 20.4)), 0.1974  # centre du coin rond, pente du bord
    top = 42.4
    side_x = lambda y: 27.6 + 0.2 * (y - 13) + shape.STRIP / 0.9806
    arc = [corner + reach * np.array((math.cos(a), math.sin(a))) for a in np.linspace(-base, -math.pi / 2, 60)]
    edge = [np.array((side_x(y), y)) for y in np.linspace(top, arc[0][1], 120)[:-1]]
    x, y = np.array(edge + arc + [np.array((x, arc[-1][1])) for x in np.linspace(corner[0], 0, 60)[1:]]).T
    # Enfoncée dans la rigole : à 1,2 mm sous la surface.
    low, high = shape.face_z(x, y) - 10, shape.face_z(x, y) + 2
    for _ in range(30):
        z = (low + high) / 2
        out = shape.body(x, y, z) > -1.2
        low, high = np.where(out, low, z), np.where(out, z, high)
    half = np.column_stack((x, y, low))
    # Elle plonge dans la tranche du haut, jusqu'à la jonction avec le dos.
    fall = np.linspace(half[0, 2] - 4.6, half[0, 2], 20)[:-1]
    half = np.concatenate((np.column_stack((np.full(19, x[0]), np.full(19, y[0]), fall)), half))
    path = np.concatenate((half, half[-2::-1] * (-1, 1, 1)))
    # Pas égaux, pour des reflets réguliers.
    steps = np.concatenate(([0], np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))))
    path = np.column_stack([np.interp(np.linspace(0, steps[-1], count), steps, path[:, i]) for i in range(3)])
    return path, gradient(shape.body, path)


def line_path(side, count):
    """Fil de lumière au pied d'une coque, du coin du pavé tactile au bout de la poignée."""
    y = np.linspace(19, -70.5, count)
    x = side * shape.edge_x(y)
    # Dans la rainure, juste au-dessus de la pièce centrale, et toujours sous la surface.
    low, high = shape.middle(x, y), shape.centre_z(x, y) + 0.1
    for _ in range(30):
        z = (low + high) / 2
        out = shape.body(x, y, z) > -1.5
        low, high = np.where(out, low, z), np.where(out, z, high)
    path = np.column_stack((x, y, low))
    return path, gradient(shape.body, path)


def lit_core(piece, count, sides):
    """Le cœur et ses deux fils de lumière, en une seule pièce."""
    return gather([piece] + [sweep(*line_path(side, count), 0.72, 0.5, sides) for side in (-1, 1)])


def ring_profile(radius, tube, height, sides=6):
    """Anneau de lumière : un cercle qui tourne autour de l'axe."""
    return [
        (radius + tube * math.cos(a), height + tube * math.sin(a), math.cos(a), math.sin(a))
        for a in (math.pi * 2 * i / sides for i in range(sides + 1))
    ]


def height(surface, spot):
    return float(surface(np.float64(spot[0]), np.float64(spot[1])))


def stick_profile(top):
    return [
        (0, top + 7.3, 0, 1), (4.0, top + 7.4, -0.06, 1), (6.2, top + 7.8, -0.35, 1), (7.4, top + 8.6, -0.55, 1),
        (8.4, top + 9.15, -0.2, 1), (9.3, top + 9.0, 0.5, 1), (10.0, top + 8.2, 1, 0.45), (10.2, top + 7.2, 1, 0),
        (9.9, top + 6.2, 1, -0.5), (8.9, top + 5.5, 0.4, -1), (7.2, top + 5.0, 0.3, -1), (6.3, top + 3.9, 0.9, -0.5),
        (6.1, top + 2.0, 1, 0), (6.6, top - 0.4, 0.9, 0.4), (8.4, top - 1.9, 0.6, 0.8), (10.6, top - 3.6, 0.7, 0.7), (12.2, top - 6.6, 0.95, 0.3),
    ]


def rays(outline, centre, count):
    """Rayons à lancer depuis le centre d'une touche, plus serrés là où son contour tourne."""
    fine = np.linspace(0, 2 * math.pi, 1441)
    loop = contour(outline, centre, fine[:-1], 0)
    loop = np.concatenate((loop, loop[:1]))
    pieces = np.diff(loop, axis=0)
    heading = np.unwrap(np.arctan2(pieces[:, 1], pieces[:, 0]))
    bend = np.abs(np.diff(heading, append=heading[0] + 2 * math.pi))
    length = np.linalg.norm(pieces, axis=1)
    weight = np.concatenate(([0], np.cumsum(0.3 * length / length.sum() + 0.7 * bend / bend.sum())))
    return np.interp(np.arange(count) / count * weight[-1], weight, fine)


def contour(outline, centre, angles, level):
    """Points du contour décalé de level millimètres vers l'extérieur."""
    c, s = np.cos(angles), np.sin(angles)
    low, high = np.zeros(len(angles)), np.full(len(angles), 20.0)
    for _ in range(40):
        r = (low + high) / 2
        out = outline(centre[0] + r * c, centre[1] + r * s) > level
        low, high = np.where(out, low, r), np.where(out, r, high)
    return np.column_stack((centre[0] + low * c, centre[1] + low * s))


def stack(rings, caps):
    """Assemble des anneaux de même nombre de points. Chacun : points, normales. caps : dernier fermé."""
    points, normals = (np.concatenate([ring[i] for ring in rings]) for i in range(2))
    count = len(rings[0][0])
    faces = [
        (k * count + i, (k + 1) * count + i, (k + 1) * count + (i + 1) % count, k * count + (i + 1) % count)
        for k in range(len(rings) - 1) if rings[k][2] == rings[k + 1][2] for i in range(count)
    ]
    first = (len(rings) - 1) * count
    return points, faces + [tuple(first + i for i in cap) for cap in caps], normals


def slope(surface, x, y, e=0.05):
    """Normale d'une surface donnée par sa hauteur."""
    n = np.column_stack((surface(x - e, y) - surface(x + e, y), surface(x, y - e) - surface(x, y + e), np.full(len(x), 2 * e)))
    return n / np.linalg.norm(n, axis=1)[:, None]


def button(outline, centre, base, lid, edge, count):
    """Touche découpée dans un contour : collerette cachée sous la coque, flanc, bord arrondi, dessus.

    base et lid : hauteur de la coque et du dessus de la touche.
    """
    angles = rays(outline, centre, count)

    def ring(level, height, tip, group):
        p = contour(outline, centre, angles, level)
        x, y = p[:, 0], p[:, 1]
        e = 0.05
        side = np.column_stack((outline(x + e, y) - outline(x - e, y), outline(x, y + e) - outline(x, y - e), np.zeros(len(x))))
        side /= np.maximum(np.linalg.norm(side, axis=1), 1e-9)[:, None]
        n = side * math.cos(tip) + slope(lid, x, y) * math.sin(tip)
        return np.column_stack((x, y, height(x, y))), n / np.linalg.norm(n, axis=1)[:, None], group

    under = lambda x, y: base(x, y) - 2.8
    rings = [ring(1.4, under, math.pi / 2, 0), ring(0, under, math.pi / 2, 0), ring(0, under, 0, 1)]
    for turn_ in (0, 0.5, 1):
        a = turn_ * math.pi / 2
        rings.append(ring(edge * (math.cos(a) - 1), lambda x, y, a=a: lid(x, y) - edge * (1 - math.sin(a)), a, 1))
    points, faces, normals = stack(rings, [])
    # Dessus : un éventail depuis le centre.
    top, last = len(points), len(points) - count
    x, y = np.array([centre[0]]), np.array([centre[1]])
    points = np.concatenate((points, np.column_stack((x, y, lid(x, y)))))
    normals = np.concatenate((normals, slope(lid, x, y)))
    return points, faces + [(last + i, last + (i + 1) % count, top) for i in range(count)], normals


def round_key(spot, count):
    """Touche ronde, à peine bombée. Elle se couche un peu selon la pente de la coque."""
    reach = shape.KEY + 1
    lean = [
        (height(shape.skin_z, (spot[0] + a, spot[1] + b)) - height(shape.skin_z, (spot[0] - a, spot[1] - b))) / (2 * reach)
        for a, b in ((reach, 0), (0, reach))
    ]
    top = height(shape.skin_z, spot) + 1.9

    def lid(x, y):
        dx, dy = x - spot[0], y - spot[1]
        return top + 0.7 * (lean[0] * dx + lean[1] * dy) - 0.012 * (dx * dx + dy * dy)

    return button(lambda x, y: shape.disc(x, y, spot, shape.KEY), spot, shape.skin_z, lid, 1.3, count)


def cross(count):
    """Croix directionnelle : quatre touches, chacune relevée vers le bout."""
    lid = lambda x, y: shape.skin_z(x, y) + 0.8 + 0.006 * ((x - shape.CROSS[0]) ** 2 + (y - shape.CROSS[1]) ** 2)
    keys = []
    for dx, dy in ((0, 1), (1, 0), (0, -1), (-1, 0)):
        # Repère de la branche : v vers le bout, u en travers.
        branch = lambda x, y, a=dx, b=dy: shape.arrow_2d(
            (x - shape.CROSS[0]) * b - (y - shape.CROSS[1]) * a, (x - shape.CROSS[0]) * a + (y - shape.CROSS[1]) * b)
        centre = (shape.CROSS[0] + dx * 9, shape.CROSS[1] + dy * 9)
        keys.append(button(branch, centre, shape.skin_z, lid, 1.2, count))
    return gather(keys)


def cut(polygon, lid, edge):
    """Plaque taillée à angles vifs : chaque côté a ses propres reflets."""
    # Longs côtés découpés : la plaque épouse la surface, et l'ombre des flancs reste régulière.
    polygon = np.array([
        np.add(a, np.subtract(b, a) * k / parts)
        for a, b in zip(polygon, polygon[1:] + polygon[:1])
        for parts in [max(1, round(math.dist(a, b) / 1.6))] for k in range(parts)
    ])
    if np.sum(polygon[:, 0] * np.roll(polygon[:, 1], -1) - np.roll(polygon[:, 0], -1) * polygon[:, 1]) < 0:
        polygon = polygon[::-1]
    along = np.roll(polygon, -1, 0) - polygon
    along /= np.linalg.norm(along, axis=1)[:, None]
    out = np.column_stack((along[:, 1], -along[:, 0]))
    before = np.roll(out, 1, 0)
    mitre = (out + before) / (1 + np.einsum("ij,ij->i", out, before))[:, None]
    inner = polygon - mitre * edge
    level = lambda p, drop: np.column_stack((p, lid(p[:, 0], p[:, 1]) - drop))
    outer_low, outer_top, top = level(polygon, 5.0), level(polygon, edge), level(inner, 0)
    points, faces, normals = [], [], []
    for i in range(len(polygon)):
        j = (i + 1) % len(polygon)
        wall = np.array((*out[i], 0.0))
        bevel = np.array((*out[i], 1.0)) / math.sqrt(2)
        for a, b, n in ((outer_low, outer_top, wall), (outer_top, top, bevel)):
            faces.append(tuple(len(points) + k for k in range(4)))
            points += [a[i], a[j], b[j], b[i]]
            normals += [n] * 4
    first = len(points)
    points += list(top)
    normals += list(slope(lid, top[:, 0], top[:, 1]))
    flat = [Vector((x, y, 0)) for x, y in inner]
    faces += [tuple(first + i for i in face) for face in tessellate_polygon([flat])]
    return np.array(points), faces, np.array(normals)


def crown_button(count):
    """Bouton du milieu : la couronne du club, taillée comme un bijou, et son bandeau."""
    place = lambda u, v: ((u - 32) * shape.CROWN_SCALE + shape.START[0], (32 - v) * shape.CROWN_SCALE + shape.START[1])
    lid = lambda x, y: shape.centre_z(x, y) + 1.1
    u = np.linspace(-19.3, 19.3, count)
    band = [(32 + a, shape.band_v(a) - 1.8) for a in u] + [(32 + a, shape.band_v(a) + 1.8) for a in u[::-1]]
    return gather([cut([place(*p) for p in shape.CROWN], lid, 0.55), cut([place(*p) for p in band], lid, 0.28)])


HALF = 90.0
FULL = ((-HALF, HALF), (-80, 50), (-46, 22))
RIGHT = ((-0.6, HALF), (-80, 50), (-46, 22))


def side(field, sign):
    """Une pièce double (poignée, gâchette) : seulement la moitié droite ou gauche."""
    return lambda x, y, z: field(x * sign, y, z)


def sculpted(field, box, triangles, step=0.5, mirror=False, care=None):
    """Pièce sculptée, en deux versions : légère pour le site, fine pour les images."""
    points, quads = largest(*sculpt(field, box, step))
    if mirror:
        points = points * (-1, 1, 1)
        surface = side(field, -1)
    else:
        surface = field
    points = settle(surface, points, 2)
    light, faces = simplify(points, quads, triangles, surface, care)
    return {
        "light": (light, faces, gradient(surface, light)),
        "fine": (points, quads, gradient(surface, points, 0.12)),
    }


def turned(profile, spot, segments):
    return {"light": lathe(profile, spot, segments), "fine": lathe(profile, spot, 160)}


def both(build, light, fine):
    return {"light": build(light), "fine": build(fine)}


def build_parts():
    # La caméra plonge vers la couronne à la fin de la page : ses abords gardent plus de détails.
    crowned = lambda x, y: 0.9 * np.exp(-((x / 11) ** 2 + ((y + 7) / 12) ** 2) ** 2)
    # Même soin au bord des trous des touches, pour qu'ils restent ronds.
    pierced = lambda x, y: 0.75 * np.exp(-((shape.shell_holes(x, y) / 1.6) ** 2))
    core = sculpted(shape.core, FULL, 1500, 0.6)
    parts = {
        "core": {"light": lit_core(core["light"], 40, 6), "fine": lit_core(core["fine"], 300, 24)},
        "centre": sculpted(shape.centre, ((-78, 78), (-80, 48), (-44, 20)), 4000, 0.45, care=crowned),
        "back": sculpted(shape.back_shell, FULL, 2100),
        "shellLeft": sculpted(shape.shells, ((-HALF, -22), (-80, 48), (-40, 18)), 2300, 0.4, care=pierced),
        "shellRight": sculpted(shape.shells, ((22, HALF), (-80, 48), (-40, 18)), 2300, 0.4, care=pierced),
        "touchpad": sculpted(shape.touchpad, ((-40, 40), (8, 50), (-14, 20)), 520, 0.4),
    }
    for name, field, triangles in (("bumper", shape.bumper, 440), ("trigger", shape.trigger_piece, 520)):
        parts[f"{name}Right"] = sculpted(field, RIGHT, triangles)
        parts[f"{name}Left"] = sculpted(field, RIGHT, triangles, mirror=True)
    parts["strip"] = {"light": sweep(*strip_path(58), 1.15, 0.8), "fine": sweep(*strip_path(400), 1.15, 0.8, 32)}
    for name, spot in (("Left", shape.STICKS[0]), ("Right", shape.STICKS[1])):
        top = height(shape.centre_z, spot)
        parts[f"stick{name}"] = turned(stick_profile(top), spot, 34)
        parts[f"ring{name}"] = turned(ring_profile(shape.WELL - 0.1, 0.62, top - 1.5), spot, 60)
    for name, spot in zip(("keyUp", "keyRight", "keyDown", "keyLeft"), shape.KEYS):
        parts[name] = both(lambda count, at=spot: round_key(at, count), 28, 160)
    parts["cross"] = both(cross, 24, 160)
    parts["start"] = both(crown_button, 9, 60)
    low = lambda x, y: shape.centre_z(x, y) + 0.7
    parts["mute"] = both(lambda count: button(shape.mute_2d, shape.MUTE, shape.centre_z, low, 0.6, count), 18, 120)
    for name, spot in (("pillLeft", shape.PILLS[0]), ("pillRight", shape.PILLS[1])):
        pill = lambda x, y, at=spot: shape.pill_2d(x, y, at, 2.2, 2.4)
        lid = lambda x, y: shape.skin_z(x, y) + 0.8
        parts[name] = both(lambda count, f=pill, at=spot: button(f, at, shape.skin_z, lid, 0.9, count), 20, 120)
    return parts


def build_pad(parts):
    """Un seul maillage pour le site : le numéro de la pièce est rangé dans les coordonnées UV."""
    points, faces, normals, data = [], [], [], []
    start = 0
    for index, name in enumerate(PARTS):
        p, f, n = parts[name]["light"]
        # Lumière reçue par pas de 1/64 : assez fin pour l'œil.
        light = np.round(occlusion(p, n) * 64) / 64
        if name == "core":
            # Montée, la manette ne montre du cœur que ses deux fils de lumière, juste sous la surface.
            light = np.where(shape.body(p[:, 0], p[:, 1], p[:, 2]) > -3.9, 1.0, 0.0)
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
