"""Bomba murciélago (Proyecto X-Ray) en 3D, renderizada con Blender por línea de comandos.

Uso:
  blender -b --factory-startup -P herramientas/blender/bomba_murcielago.py -- <toma> <carpeta_salida> [muestras]
  toma = "gira"  (bomba cerrada girando, en bucle)  |  "abre" (la carcasa se abre y muestra las bandejas)
Escribe una secuencia PNG con fondo transparente (0000.png, 0001.png, ...) para usarla en Remotion.
"""
import math
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector

args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
TOMA = args[0] if args else "gira"
SALIDA = args[1] if len(args) > 1 else "/tmp/bomba"
MUESTRAS = int(args[2]) if len(args) > 2 else 14
FRAMES = {"gira": 60, "abre": 75}[TOMA]  # a 15 fps; Remotion repite cada fotograma 2 veces

# ---------- escena limpia ----------
for o in list(bpy.data.objects):
    bpy.data.objects.remove(o)
esc = bpy.context.scene


def material(nombre, color, metal=0.0, rugosidad=0.5):
    m = bpy.data.materials.new(nombre)
    m.use_nodes = True
    p = m.node_tree.nodes["Principled BSDF"]
    p.inputs["Base Color"].default_value = (*color, 1)
    p.inputs["Metallic"].default_value = metal
    p.inputs["Roughness"].default_value = rugosidad
    return m


def hex2rgb(h):
    h = h.lstrip("#")
    return tuple((int(h[i:i + 2], 16) / 255) ** 2.2 for i in (0, 2, 4))


M_CASCO = material("casco", hex2rgb("#4E5A2E"), 0.55, 0.38)
M_BANDA = material("banda", hex2rgb("#E3202C"), 0.2, 0.4)
M_BANDEJA = material("bandeja", hex2rgb("#C9B48A"), 0.0, 0.7)  # cartón
M_MURC = material("murcielago", hex2rgb("#3B2A22"), 0.0, 0.8)
M_EJE = material("eje", hex2rgb("#9A9A9A"), 0.9, 0.3)


def objeto(nombre, bm, mat, suave=True, padre=None):
    me = bpy.data.meshes.new(nombre)
    bm.to_mesh(me)
    bm.free()
    if suave:
        for p in me.polygons:
            p.use_smooth = True
    ob = bpy.data.objects.new(nombre, me)
    esc.collection.objects.link(ob)
    ob.data.materials.append(mat)
    if padre:
        ob.parent = padre
    return ob


def vacio(nombre, padre=None):
    ob = bpy.data.objects.new(nombre, None)
    esc.collection.objects.link(ob)
    if padre:
        ob.parent = padre
    return ob


# ---------- perfil de la carcasa (radio según altura) ----------
def radio(z):
    if z >= 1.0:  # punta ojival
        t = (z - 1.0) / 0.75
        return 0.55 * math.sqrt(max(0.0, 1 - t * t))
    if z <= -1.0:  # cola cónica
        t = (-1.0 - z) / 0.55
        return 0.55 - 0.27 * t
    return 0.55


ZS = [-1.55 + i * (3.3 / 80) for i in range(81)]


def media_carcasa(a0, a1, n=48):
    bm = bmesh.new()
    filas = []
    for z in ZS:
        r = radio(z)
        filas.append([bm.verts.new((r * math.cos(a0 + (a1 - a0) * k / n), r * math.sin(a0 + (a1 - a0) * k / n), z)) for k in range(n + 1)])
    for i in range(len(filas) - 1):
        for k in range(n):
            bm.faces.new((filas[i][k], filas[i][k + 1], filas[i + 1][k + 1], filas[i + 1][k]))
    return bm


raiz = vacio("raiz")
mitades = []
for nombre, a0 in (("mitad_a", -math.pi / 2), ("mitad_b", math.pi / 2)):
    piv = vacio(nombre + "_piv", raiz)
    ob = objeto(nombre, media_carcasa(a0, a0 + math.pi), M_CASCO, padre=piv)
    sol = ob.modifiers.new("grosor", "SOLIDIFY")
    sol.thickness = 0.035
    # banda roja y aletas que pertenecen a esta mitad
    bm = bmesh.new()
    for z in (0.62, -0.62):
        filas = []
        for dz in (-0.05, 0.05):
            filas.append([bm.verts.new((0.565 * math.cos(a0 + math.pi * k / 48), 0.565 * math.sin(a0 + math.pi * k / 48), z + dz)) for k in range(49)])
        for k in range(48):
            bm.faces.new((filas[0][k], filas[0][k + 1], filas[1][k + 1], filas[1][k]))
    objeto(nombre + "_banda", bm, M_BANDA, padre=piv).modifiers.new("g", "SOLIDIFY").thickness = 0.01
    for ang in (a0 + math.pi / 4, a0 + 3 * math.pi / 4):
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1.0)
        bmesh.ops.scale(bm, vec=(0.55, 0.03, 0.7), verts=bm.verts)
        # recorte en diagonal de la aleta
        for v in bm.verts:
            if v.co.x > 0 and v.co.z > 0:
                v.co.z -= 0.3
        bmesh.ops.transform(bm, matrix=Matrix.Rotation(ang, 4, "Z") @ Matrix.Translation((0.5, 0, -1.45)), verts=bm.verts)
        objeto(nombre + "_aleta", bm, M_CASCO, suave=False, padre=piv)
    mitades.append((piv, Vector((math.cos(a0 + math.pi / 2), math.sin(a0 + math.pi / 2), 0))))

# ---------- interior: eje, bandejas apiladas y murciélagos dormidos ----------
interior = vacio("interior", raiz)
bm = bmesh.new()
bmesh.ops.create_cone(bm, cap_ends=True, segments=24, radius1=0.04, radius2=0.04, depth=2.3)
objeto("eje", bm, M_EJE, padre=interior)

N_BANDEJAS, N_CELDAS = 13, 8
bm_b, bm_m = bmesh.new(), bmesh.new()
for i in range(N_BANDEJAS):
    z = -0.95 + i * (1.9 / (N_BANDEJAS - 1))
    m = Matrix.Translation((0, 0, z))
    bmesh.ops.create_cone(bm_b, cap_ends=True, segments=48, radius1=0.5, radius2=0.5, depth=0.02, matrix=m)
    for c in range(N_CELDAS):
        a = 2 * math.pi * c / N_CELDAS
        pared = Matrix.Translation((0, 0, z + 0.06)) @ Matrix.Rotation(a, 4, "Z") @ Matrix.Translation((0.27, 0, 0)) @ Matrix.Diagonal((0.46, 0.012, 0.11, 1))
        bmesh.ops.create_cube(bm_b, size=1.0, matrix=pared)
        am = a + math.pi / N_CELDAS
        cuerpo = Matrix.Translation((0.3 * math.cos(am), 0.3 * math.sin(am), z + 0.055)) @ Matrix.Rotation(am, 4, "Z") @ Matrix.Diagonal((0.1, 0.06, 0.05, 1))
        bmesh.ops.create_uvsphere(bm_m, u_segments=12, v_segments=8, radius=1.0, matrix=cuerpo)
        for lado in (-1, 1):  # alas plegadas
            ala = Matrix.Translation((0.3 * math.cos(am), 0.3 * math.sin(am), z + 0.05)) @ Matrix.Rotation(am, 4, "Z") @ Matrix.Translation((0, lado * 0.07, 0.01)) @ Matrix.Rotation(lado * 0.5, 4, "X") @ Matrix.Diagonal((0.09, 0.06, 0.015, 1))
            bmesh.ops.create_uvsphere(bm_m, u_segments=10, v_segments=6, radius=1.0, matrix=ala)
objeto("bandejas", bm_b, M_BANDEJA, suave=False, padre=interior)
objeto("murcielagos", bm_m, M_MURC, padre=interior)

# ---------- luces y cámara ----------
def luz(nombre, tipo, energia, pos, color=(1, 1, 1), tam=3.0):
    d = bpy.data.lights.new(nombre, tipo)
    d.energy = energia
    d.color = color
    if tipo == "AREA":
        d.size = tam
    ob = bpy.data.objects.new(nombre, d)
    esc.collection.objects.link(ob)
    ob.location = pos
    ob.rotation_euler = (Vector((0, 0, 0)) - Vector(pos)).to_track_quat("-Z", "Y").to_euler()
    return ob


luz("clave", "AREA", 900, (4, -4, 5), (1, 0.95, 0.88), 4)
luz("relleno", "AREA", 250, (-5, -3, 1), (0.85, 0.9, 1), 5)
luz("contra", "AREA", 700, (0, 5, 3), (1, 0.75, 0.7), 3)
esc.world = bpy.data.worlds.new("mundo")
esc.world.use_nodes = True
esc.world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.35

cam_d = bpy.data.cameras.new("cam")
cam_d.lens = 60
cam = bpy.data.objects.new("cam", cam_d)
esc.collection.objects.link(cam)
esc.camera = cam


def apuntar(pos, a=(0, 0, 0)):
    cam.location = pos
    cam.rotation_euler = (Vector(a) - Vector(pos)).to_track_quat("-Z", "Y").to_euler()


# ---------- animación ----------
raiz.rotation_euler = (math.radians(-18), math.radians(28), 0) if TOMA == "gira" else (math.radians(38), 0, math.radians(-12))
esc.frame_start, esc.frame_end = 0, FRAMES - 1


def clave(ob, prop, frame, valor):
    setattr(ob, prop, valor)
    ob.keyframe_insert(prop, frame=frame)


giro = vacio("giro", None)
raiz.parent = giro
if TOMA == "gira":
    apuntar((0, -7.6, 0.6))
    clave(giro, "rotation_euler", 0, (0, 0, 0))
    clave(giro, "rotation_euler", FRAMES, (0, 0, 2 * math.pi))
    for fc in giro.animation_data.action.fcurves if hasattr(giro.animation_data.action, "fcurves") else []:
        for k in fc.keyframe_points:
            k.interpolation = "LINEAR"
else:
    apuntar((0, -9.0, 1.2))
    clave(giro, "rotation_euler", 0, (0, 0, math.radians(-10)))
    clave(giro, "rotation_euler", FRAMES - 1, (0, 0, math.radians(12)))
    for piv, dirc in mitades:
        clave(piv, "location", 25, (0, 0, 0))
        clave(piv, "location", 85, tuple(dirc * 1.25))
        clave(piv, "rotation_euler", 25, (0, 0, 0))
        clave(piv, "rotation_euler", 85, (0, 0, 0))
    clave(interior, "rotation_euler", 0, (0, 0, 0))
    clave(interior, "rotation_euler", FRAMES - 1, (0, 0, math.radians(70)))
    clave(cam, "location", 0, (0, -9.8, 1.3))
    clave(cam, "location", FRAMES - 1, (0, -8.4, 1.1))

# ---------- render ----------
r = esc.render
r.engine = "CYCLES"
esc.cycles.device = "CPU"
esc.cycles.samples = MUESTRAS
esc.cycles.use_denoising = True
r.film_transparent = True
r.resolution_x = r.resolution_y = 720
r.resolution_percentage = 100
r.fps = 15
r.image_settings.file_format = "PNG"
r.image_settings.color_mode = "RGBA"
r.filepath = SALIDA.rstrip("/") + "/"
if "--uno" in sys.argv:  # prueba rápida: solo un fotograma
    esc.frame_set(int(FRAMES * 0.7))
    r.filepath = SALIDA.rstrip("/") + "/prueba.png"
    bpy.ops.render.render(write_still=True)
else:
    bpy.ops.render.render(animation=True)
