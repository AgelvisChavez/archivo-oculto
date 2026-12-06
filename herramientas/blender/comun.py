"""Utilidades compartidas por los modelos 3D de los reels (se importan desde los scripts de Blender)."""
import math
import sys

import bmesh
import bpy
from mathutils import Vector


def argumentos(defecto_toma):
    a = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    toma = a[0] if a else defecto_toma
    salida = a[1] if len(a) > 1 else "/tmp/render3d"
    muestras = int(a[2]) if len(a) > 2 and a[2].isdigit() else 14
    return toma, salida, muestras, "--uno" in sys.argv


def limpiar():
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o)
    return bpy.context.scene


def hex2rgb(h):
    h = h.lstrip("#")
    return tuple((int(h[i:i + 2], 16) / 255) ** 2.2 for i in (0, 2, 4))


def material(nombre, color, metal=0.0, rugosidad=0.5, emision=0.0, alfa=1.0):
    m = bpy.data.materials.new(nombre)
    m.use_nodes = True
    p = m.node_tree.nodes["Principled BSDF"]
    c = hex2rgb(color) if isinstance(color, str) else color
    p.inputs["Base Color"].default_value = (*c, 1)
    p.inputs["Metallic"].default_value = metal
    p.inputs["Roughness"].default_value = rugosidad
    if emision:
        p.inputs["Emission Color"].default_value = (*c, 1)
        p.inputs["Emission Strength"].default_value = emision
    if alfa < 1:
        p.inputs["Alpha"].default_value = alfa
    return m


def objeto(nombre, bm, mat, suave=True, padre=None):
    me = bpy.data.meshes.new(nombre)
    bm.to_mesh(me)
    bm.free()
    if suave:
        for p in me.polygons:
            p.use_smooth = True
    ob = bpy.data.objects.new(nombre, me)
    bpy.context.scene.collection.objects.link(ob)
    if mat:
        ob.data.materials.append(mat)
    if padre:
        ob.parent = padre
    return ob


def vacio(nombre, padre=None, pos=(0, 0, 0)):
    ob = bpy.data.objects.new(nombre, None)
    bpy.context.scene.collection.objects.link(ob)
    ob.location = pos
    if padre:
        ob.parent = padre
    return ob


def mirar(ob, pos, a=(0, 0, 0)):
    ob.location = pos
    ob.rotation_euler = (Vector(a) - Vector(pos)).to_track_quat("-Z", "Y").to_euler()


def luz(nombre, tipo, energia, pos, color=(1, 1, 1), tam=3.0, a=(0, 0, 0)):
    d = bpy.data.lights.new(nombre, tipo)
    d.energy = energia
    d.color = color
    if tipo == "AREA":
        d.size = tam
    ob = bpy.data.objects.new(nombre, d)
    bpy.context.scene.collection.objects.link(ob)
    mirar(ob, pos, a)
    return ob


def iluminacion_estudio(escala=1.0, a=(0, 0, 0)):
    s = escala
    luz("clave", "AREA", 900 * s * s, (4 * s, -4 * s, 5 * s), (1, 0.95, 0.88), 4 * s, a)
    luz("relleno", "AREA", 250 * s * s, (-5 * s, -3 * s, 1 * s), (0.85, 0.9, 1), 5 * s, a)
    luz("contra", "AREA", 700 * s * s, (0, 5 * s, 3 * s), (1, 0.75, 0.7), 3 * s, a)
    esc = bpy.context.scene
    esc.world = bpy.data.worlds.new("mundo")
    esc.world.use_nodes = True
    esc.world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.35


def camara(lente=50, recorte=(0.1, 1000)):
    d = bpy.data.cameras.new("cam")
    d.lens = lente
    d.clip_start, d.clip_end = recorte
    cam = bpy.data.objects.new("cam", d)
    bpy.context.scene.collection.objects.link(cam)
    bpy.context.scene.camera = cam
    return cam


def clave(ob, prop, frame, valor):
    setattr(ob, prop, valor)
    ob.keyframe_insert(prop, frame=frame)


def suelo_sombra(tam=200):
    """Plano invisible que solo recibe sombras (queda transparente en el PNG)."""
    bm = bmesh.new()
    bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=tam / 2)
    ob = objeto("suelo", bm, None, suave=False)
    ob.is_shadow_catcher = True
    return ob


def caja(bm, centro, tam, rot=None):
    from mathutils import Matrix
    m = Matrix.Translation(centro)
    if rot:
        m = m @ rot
    m = m @ Matrix.Diagonal((*tam, 1))
    bmesh.ops.create_cube(bm, size=1.0, matrix=m)


def cilindro(bm, matriz, radio, largo, lados=32, radio2=None):
    bmesh.ops.create_cone(bm, cap_ends=True, segments=lados, radius1=radio, radius2=radio if radio2 is None else radio2, depth=largo, matrix=matriz)


def renderizar(salida, frames, muestras, uno, res=720, fps=15, transparente=True):
    esc = bpy.context.scene
    esc.frame_start, esc.frame_end = 0, frames - 1
    r = esc.render
    r.engine = "CYCLES"
    esc.cycles.device = "CPU"
    esc.cycles.samples = muestras
    esc.cycles.use_denoising = True
    r.film_transparent = transparente
    r.resolution_x, r.resolution_y = (res, res) if isinstance(res, int) else res
    r.resolution_percentage = 100
    r.fps = fps
    r.image_settings.file_format = "PNG"
    r.image_settings.color_mode = "RGBA" if transparente else "RGB"
    if not transparente:
        try:
            esc.view_settings.look = "AgX - Medium High Contrast"
        except TypeError:
            pass
    if uno:
        esc.frame_set(int(frames * 0.7))
        r.filepath = salida.rstrip("/") + "/prueba.png"
        bpy.ops.render.render(write_still=True)
    else:
        r.filepath = salida.rstrip("/") + "/"
        bpy.ops.render.render(animation=True)
