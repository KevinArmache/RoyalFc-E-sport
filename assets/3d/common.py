"""Outils communs aux scripts de modélisation (build_football.py, build_esport.py)."""

import re

import bpy
from mathutils import Vector


def clear_scene():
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


def join(pieces, name):
    """Réunit plusieurs objets en un seul."""
    bpy.ops.object.select_all(action="DESELECT")
    for piece in pieces:
        piece.select_set(True)
    bpy.context.view_layer.objects.active = pieces[0]
    if len(pieces) > 1:
        bpy.ops.object.join()
    item = bpy.context.view_layer.objects.active
    item.name = name
    return item


def export(item, path):
    """Écrit un .glb sans matière : les couleurs sont calculées sur le site."""
    bpy.ops.object.select_all(action="DESELECT")
    item.select_set(True)
    bpy.context.view_layer.objects.active = item
    bpy.ops.export_scene.gltf(
        filepath=str(path), export_format="GLB", use_selection=True, export_apply=True,
        export_materials="NONE", export_animations=False, export_yup=True,
    )
    mesh = item.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    mesh.calc_loop_triangles()
    print(f"MODELE {path.stem}: {len(mesh.vertices)} sommets, {len(mesh.loop_triangles)} triangles, taille {tuple(round(v, 2) for v in item.dimensions)}")
