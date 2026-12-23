"""Matières des modèles : une sphère par matière, éclairée en studio.

  blender --background --factory-startup --python assets/3d/render_matcaps.py -- <dossier de sortie> [matière...]

Sur le site, la couleur d'un point se lit dans ces images d'après l'orientation de sa surface :
l'éclairage est déjà calculé, le téléphone n'a presque rien à faire.
"""

import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

OUT, *ONLY = sys.argv[sys.argv.index("--") + 1:]
OUT = Path(OUT)
OUT.mkdir(parents=True, exist_ok=True)

for item in list(bpy.data.objects):
    bpy.data.objects.remove(item, do_unlink=True)

scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.device = "CPU"
scene.cycles.samples = 96
scene.cycles.use_denoising = True
scene.render.resolution_x = scene.render.resolution_y = 384
scene.render.film_transparent = True
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGBA"
scene.view_settings.view_transform = "Standard"
scene.view_settings.look = "None"

camera = bpy.data.objects.new("Camera", bpy.data.cameras.new("Camera"))
camera.data.type = "ORTHO"
camera.data.ortho_scale = 2.0
camera.location = (0, -6, 0)
camera.rotation_euler = (math.pi / 2, 0, 0)
scene.collection.objects.link(camera)
scene.camera = camera

bpy.ops.mesh.primitive_uv_sphere_add(segments=128, ring_count=64, radius=1)
sphere = bpy.context.object
bpy.ops.object.shade_smooth()

material = bpy.data.materials.new("Matiere")
material.use_nodes = True
sphere.data.materials.append(material)
shader = next(n for n in material.node_tree.nodes if n.type == "BSDF_PRINCIPLED")

world = scene.world or bpy.data.worlds.new("Studio")
scene.world = world
world.use_nodes = True
background = next(n for n in world.node_tree.nodes if n.type == "BACKGROUND")


def panel(name, place, size, power, color=(1, 1, 1)):
    """Boîte à lumière tournée vers la sphère."""
    light = bpy.data.lights.new(name, "AREA")
    light.shape = "RECTANGLE"
    light.size, light.size_y = size
    light.energy = power
    light.color = color
    item = bpy.data.objects.new(name, light)
    item.location = place
    item.rotation_euler = (-Vector(place)).to_track_quat("-Z", "Y").to_euler()
    scene.collection.objects.link(item)
    return item


# Décor en dégradé, du sol au plafond : ce que le métal reflète entre les boîtes à lumière.
nodes, links = world.node_tree.nodes, world.node_tree.links
direction = nodes.new("ShaderNodeTexCoord")
split = nodes.new("ShaderNodeSeparateXYZ")
height = nodes.new("ShaderNodeMapRange")
ramp = nodes.new("ShaderNodeValToRGB")
height.inputs["From Min"].default_value = -1
links.new(direction.outputs["Generated"], split.inputs[0])
links.new(split.outputs["Z"], height.inputs["Value"])
links.new(height.outputs["Result"], ramp.inputs["Fac"])
links.new(ramp.outputs["Color"], background.inputs["Color"])


def studio(stops, lights):
    """stops : (hauteur de 0 au sol à 1 au plafond, intensité)."""
    for item in [o for o in bpy.data.objects if o.type == "LIGHT"]:
        bpy.data.objects.remove(item, do_unlink=True)
    elements = ramp.color_ramp.elements
    while len(elements) > 1:
        elements.remove(elements[-1])
    for index, (position, value) in enumerate(stops):
        element = elements[0] if index == 0 else elements.new(position)
        element.position = position
        element.color = (value, value, value, 1)
    for index, light in enumerate(lights):
        panel(f"Boite {index}", *light)


def render(name, color, metallic, roughness, specular=0.5, coat=0.0):
    if ONLY and name not in ONLY:
        return
    shader.inputs["Base Color"].default_value = (*color, 1)
    shader.inputs["Metallic"].default_value = metallic
    shader.inputs["Roughness"].default_value = roughness
    shader.inputs["Specular IOR Level"].default_value = specular
    shader.inputs["Coat Weight"].default_value = coat
    shader.inputs["Coat Roughness"].default_value = 0.12
    scene.render.filepath = str(OUT / f"{name}.png")
    bpy.ops.render.render(write_still=True)
    print("MATIERE", name)


KEY = ((-3.2, -3.4, 4.2), (3.4, 3.4), 330)
FLOOR = ((0.4, -1.4, -4.4), (6, 6), 60)

# Le bord reste gris tout autour : le ballon se détache d'une page blanche comme d'une page noire.
studio([(0, 0.1), (0.5, 0.1), (1, 0.3)], [
    ((-2.6, -4.6, 4.4), (4.4, 4.4), 330),
    ((3.4, -4.4, 1.0), (3, 4), 46),
    ((0.4, -2.4, -4.4), (6, 6), 46),
])
render("white", (0.84, 0.84, 0.845), 0, 0.5, 0.4)

studio([(0, 0.05), (1, 0.05)], [KEY, ((4.2, 1.2, 1.6), (0.9, 4.8), 420), ((-4.6, 1.4, -0.6), (0.6, 4), 160), FLOOR])
render("black", (0.012, 0.012, 0.013), 0, 0.34, 0.6, 0.35)

# Métal : ciel clair, ligne d'horizon sombre, sol gris. C'est ce contraste qui fait le poli.
studio([(0, 0.34), (0.34, 0.16), (0.47, 0.012), (0.53, 0.02), (0.62, 0.3), (0.82, 0.62), (1, 0.85)], [
    ((-3.0, -3.2, 3.4), (1.7, 3.2), 230),
    ((3.6, -1.6, 2.2), (0.5, 4.4), 200),
    ((-4.4, 0.6, -0.8), (0.5, 4), 130),
])
render("chrome", (0.95, 0.95, 0.955), 1, 0.17)

# Coque de la manette : graphite satiné, un filet de lumière ambrée sur les bords.
studio([(0, 0.03), (0.5, 0.05), (1, 0.09)], [
    ((-2.8, -3.6, 4.4), (4.2, 3.4), 360),
    ((4.0, 2.4, 1.2), (0.7, 5), 420, (1, 0.72, 0.3)),
    ((-4.2, 2.4, -0.8), (0.5, 4.4), 240, (1, 0.7, 0.28)),
    ((0.2, -1.2, -4.4), (6, 5), 70, (1, 0.86, 0.62)),
])
render("graphite", (0.034, 0.032, 0.03), 0, 0.38, 0.5)

# Or de la couronne : le même studio que le métal, en plus chaud.
studio([(0, 0.3), (0.34, 0.13), (0.47, 0.012), (0.53, 0.02), (0.62, 0.28), (0.82, 0.6), (1, 0.85)], [
    ((-3.0, -3.2, 3.4), (1.7, 3.2), 260),
    ((3.6, -1.6, 2.2), (0.5, 4.4), 220),
    ((-4.4, 0.6, -0.8), (0.5, 4), 150),
])
render("gold", (1.0, 0.6, 0.13), 1, 0.19)
