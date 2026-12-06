"""Escenas 3D nocturnas para historias de robos (formato vertical, fondo opaco).

Uso:
  blender -b --factory-startup -P herramientas/blender/banco.py -- <toma> <carpeta_salida> [muestras] [--uno]
  toma = "fachada" (banco de noche rodeado de patrullas) | "boveda" (cajas de seguridad abiertas)
         "tunel" (bote inflable con el botín alejándose por un desagüe)
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bmesh  # noqa: E402
import bpy  # noqa: E402
from mathutils import Matrix  # noqa: E402

from comun import argumentos, caja, camara, cilindro, limpiar, material, mirar, objeto, renderizar, vacio  # noqa: E402

TOMA, SALIDA, MUESTRAS, UNO = argumentos("fachada")
FRAMES = 75
random.seed(7)
esc = limpiar()


def mundo(color, fuerza, niebla=0.0):
    w = bpy.data.worlds.new("mundo")
    esc.world = w
    w.use_nodes = True
    nt = w.node_tree
    nt.nodes["Background"].inputs["Color"].default_value = (*color, 1)
    nt.nodes["Background"].inputs["Strength"].default_value = fuerza
    if niebla:
        vol = nt.nodes.new("ShaderNodeVolumePrincipled")
        vol.inputs["Density"].default_value = niebla
        nt.links.new(vol.outputs[0], nt.nodes["World Output"].inputs["Volume"])


def luz_punto(nombre, energia, pos, color, radio=0.3):
    d = bpy.data.lights.new(nombre, "POINT")
    d.energy, d.color, d.shadow_soft_size = energia, color, radio
    ob = bpy.data.objects.new(nombre, d)
    esc.collection.objects.link(ob)
    ob.location = pos
    return ob


def parpadeo(luz_ob, mat, fase, periodo=4, energia=1500, emision=60):
    """Luz de sirena que se prende y apaga (interpolación constante)."""
    nodo = mat.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"]
    for f in range(0, FRAMES + periodo, periodo):
        on = ((f // periodo) + fase) % 2 == 0
        luz_ob.data.energy = energia if on else 0
        luz_ob.data.keyframe_insert("energy", frame=f)
        nodo.default_value = emision if on else 0.3
        nodo.keyframe_insert("default_value", frame=f)
    for dat in (luz_ob.data, mat.node_tree):
        if dat.animation_data and dat.animation_data.action:
            act = dat.animation_data.action
            curvas = act.fcurves if hasattr(act, "fcurves") else [c for l in act.layers for s in l.strips for b in s.channelbags for c in b.fcurves]
            for c in curvas:
                for k in c.keyframe_points:
                    k.interpolation = "CONSTANT"


def camara_mov(cam, desde, hasta, mira_desde, mira_hasta):
    for f, p, a in ((0, desde, mira_desde), (FRAMES - 1, hasta, mira_hasta)):
        mirar(cam, p, a)
        cam.keyframe_insert("location", frame=f)
        cam.keyframe_insert("rotation_euler", frame=f)


# ======================================================================
if TOMA == "fachada":
    mundo((0.01, 0.015, 0.035), 0.5, niebla=0.006)
    M_ASF = material("asfalto", "#1A1B1E", 0.0, 0.18)
    M_VEREDA = material("vereda", "#55524C", 0.0, 0.7)
    M_MURO = material("muro", "#8C867A", 0.0, 0.85)
    M_VENT = material("ventana", "#FFC777", 0.0, 0.4, emision=3.5)
    M_VENT_OFF = material("ventana_off", "#10141C", 0.3, 0.15)
    M_CARTEL = material("cartel", "#FFFFFF", 0.0, 0.5, emision=8)
    M_AUTO = material("auto", "#E8E8E8", 0.3, 0.3)
    M_VIDRIO = material("vidrio", "#0A0C10", 0.5, 0.05)
    M_RUEDA = material("rueda", "#0B0B0B", 0.0, 0.6)
    M_POSTE = material("poste", "#2B2B2B", 0.7, 0.4)
    M_FAROL = material("farol", "#FFD9A0", 0.0, 0.4, emision=25)

    bm = bmesh.new(); caja(bm, (0, 0, -0.05), (200, 200, 0.1)); objeto("calle", bm, M_ASF, suave=False)
    bm = bmesh.new(); caja(bm, (0, 4.2, 0.08), (80, 4.5, 0.16)); objeto("vereda", bm, M_VEREDA, suave=False)
    bm = bmesh.new(); caja(bm, (0, 13.5, 7), (28, 14, 14)); objeto("edificio", bm, M_MURO, suave=False)
    # ventanas de los pisos altos
    bm_on, bm_off = bmesh.new(), bmesh.new()
    for fila in range(3):
        for col in range(9):
            x, z = -11.2 + col * 2.8, 6.3 + fila * 2.6
            caja(bm_on if random.random() < 0.35 else bm_off, (x, 6.44, z), (1.6, 0.1, 1.5))
    # planta baja: vidrieras
    for col in range(5):
        caja(bm_on if col != 2 else bm_off, (-10 + col * 5, 6.44, 2.2), (3.6, 0.1, 2.8))
    objeto("ventanas_on", bm_on, M_VENT, suave=False)
    objeto("ventanas_off", bm_off, M_VENT_OFF, suave=False)
    cu = bpy.data.curves.new("cartel", "FONT"); cu.body = "BANCO"; cu.size = 1.7; cu.extrude = 0.08; cu.align_x = "CENTER"
    cartel = bpy.data.objects.new("cartel", cu); esc.collection.objects.link(cartel)
    cartel.data.materials.append(M_CARTEL); cartel.location = (0, 6.35, 4.35); cartel.rotation_euler = (math.pi / 2, 0, 0)
    luz_punto("cartel_luz", 300, (0, 5.0, 4.9), (1, 1, 1), 1.5)

    # faroles
    for x in (-15, 15):
        bm = bmesh.new(); cilindro(bm, Matrix.Translation((x, 2.4, 3)), 0.08, 6, 12); objeto("poste", bm, M_POSTE)
        bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=12, v_segments=8, radius=0.25, matrix=Matrix.Translation((x, 2.4, 6.1)))
        objeto("farol", bm, M_FAROL)
        luz_punto("farol_luz", 900, (x, 2.4, 5.8), (1, 0.8, 0.55), 0.4)

    # patrulleros con sirenas
    for k, (x, y, giro) in enumerate(((-6.5, -1.5, 0.25), (1.8, -2.6, -0.12), (9.5, -1.2, 0.4))):
        auto = vacio(f"auto{k}", pos=(x, y, 0)); auto.rotation_euler = (0, 0, giro)
        bm = bmesh.new(); caja(bm, (0, 0, 0.75), (4.6, 1.9, 0.75)); objeto("carro", bm, M_AUTO, suave=False, padre=auto)
        bm = bmesh.new(); caja(bm, (-0.2, 0, 1.4), (2.3, 1.7, 0.6)); objeto("cabina", bm, M_VIDRIO, suave=False, padre=auto)
        bm = bmesh.new()
        for xr in (-1.5, 1.5):
            for yr in (-0.95, 0.95):
                cilindro(bm, Matrix.Translation((xr, yr, 0.38)) @ Matrix.Rotation(math.pi / 2, 4, "X"), 0.38, 0.25, 16)
        objeto("ruedas", bm, M_RUEDA, padre=auto)
        for lado, (col, fase) in enumerate((("#FF1A1A", 0), ("#1A4DFF", 1))):
            m = material(f"sirena{k}{lado}", col, 0.0, 0.3, emision=60)
            bm = bmesh.new(); caja(bm, (-0.2, -0.35 + lado * 0.7, 1.78), (0.35, 0.6, 0.16)); objeto("sirena", bm, m, suave=False, padre=auto)
            rgb = (1, 0.05, 0.05) if lado == 0 else (0.1, 0.3, 1)
            l = luz_punto(f"sirena_luz{k}{lado}", 1500, (0, 0, 0), rgb, 0.2)
            l.parent = auto; l.location = (-0.2, -0.35 + lado * 0.7, 2.2)
            parpadeo(l, m, fase + k, periodo=3 + (k % 2))

    cam = camara(26, (0.1, 400))
    camara_mov(cam, (-8, -24, 1.4), (-4.5, -17.5, 2.0), (1, 6, 4.2), (0, 6, 4.8))

# ======================================================================
elif TOMA == "boveda":
    mundo((0.0, 0.0, 0.0), 0.0, niebla=0.012)
    M_ACERO = material("acero", "#A7ABB0", 0.9, 0.32)
    M_HUECO = material("hueco", "#050505", 0.0, 0.9)
    M_PISO = material("piso", "#3A3631", 0.0, 0.35)
    M_TECHO = material("techo", "#26292C", 0.0, 0.8)
    M_TUBO = material("tubo", "#DDEBFF", 0.0, 0.5, emision=12)
    M_PUERTA = material("puerta", "#7E8287", 0.95, 0.25)

    bm = bmesh.new(); caja(bm, (0, 4, 0), (3.4, 14, 0.1)); objeto("piso", bm, M_PISO, suave=False)
    bm = bmesh.new(); caja(bm, (0, 4, 3.1), (3.4, 14, 0.1)); objeto("techo", bm, M_TECHO, suave=False)
    bm_p, bm_h, bm_c = bmesh.new(), bmesh.new(), bmesh.new()
    for lado in (-1, 1):
        xp = lado * 1.65
        for fila in range(10):
            for col in range(22):
                y, z = -2.6 + col * 0.52, 0.25 + fila * 0.29
                if random.random() < 0.38:  # caja abierta: hueco negro y cajón tirado
                    caja(bm_h, (xp, y, z), (0.05, 0.47, 0.25))
                    if random.random() < 0.12:
                        caja(bm_c, (lado * random.uniform(0.6, 1.2), y + random.uniform(-0.2, 0.2), 0.09), (0.36, 0.26, 0.12),
                             Matrix.Rotation(random.uniform(-0.6, 0.6), 4, "Z"))
                else:
                    caja(bm_p, (xp, y, z), (0.04, 0.47, 0.25))
    objeto("puertitas", bm_p, M_ACERO, suave=False)
    objeto("huecos", bm_h, M_HUECO, suave=False)
    objeto("cajones", bm_c, M_ACERO, suave=False)
    # puerta redonda de la bóveda, abierta, al fondo
    bm = bmesh.new(); cilindro(bm, Matrix.Translation((1.2, 11.2, 1.5)) @ Matrix.Rotation(1.1, 4, "Z") @ Matrix.Rotation(math.pi / 2, 4, "X"), 1.4, 0.5, 48)
    objeto("puerta", bm, M_PUERTA)
    # tubos de luz fría
    bm = bmesh.new()
    for y in (-1, 3, 7):
        caja(bm, (0, y, 3.02), (0.15, 1.6, 0.05))
    objeto("tubos", bm, M_TUBO, suave=False)
    for y in (-1, 3, 7):
        d = bpy.data.lights.new("tubo", "AREA"); d.energy = 260; d.color = (0.8, 0.88, 1); d.size = 1.0
        ob = bpy.data.objects.new("tubo", d); esc.collection.objects.link(ob); ob.location = (0, y, 2.95)
    # linterna que barre las paredes
    d = bpy.data.lights.new("linterna", "SPOT"); d.energy = 2500; d.spot_size = 0.45; d.spot_blend = 0.4; d.color = (1, 0.92, 0.75)
    lin = bpy.data.objects.new("linterna", d); esc.collection.objects.link(lin)
    for f, (pos, a) in ((0, ((0.3, -2.5, 1.7), (-1.65, 2, 1.0))), (FRAMES - 1, ((0.2, 2.5, 1.6), (1.65, 6, 1.6)))):
        mirar(lin, pos, a); lin.keyframe_insert("location", frame=f); lin.keyframe_insert("rotation_euler", frame=f)

    cam = camara(20, (0.05, 100))
    camara_mov(cam, (0.0, -2.8, 1.55), (0.0, 2.6, 1.45), (0.15, 8, 1.4), (-0.1, 12, 1.35))

# ======================================================================
else:  # tunel
    mundo((0.0, 0.0, 0.0), 0.0, niebla=0.03)
    M_CEM = material("cemento", "#4A4741", 0.0, 0.55)
    M_AGUA = material("agua", "#10140F", 0.2, 0.16)
    M_BOTE = material("bote", "#2B2D2E", 0.0, 0.45)
    M_BORDE = material("borde", "#C4561C", 0.0, 0.5)
    M_BOLSA = material("bolsa", "#1E1E1C", 0.0, 0.7)
    R = 1.7
    # tubo de cemento visto por dentro
    bm = bmesh.new(); cilindro(bm, Matrix.Translation((0, 40, 0)) @ Matrix.Rotation(math.pi / 2, 4, "X"), R, 90, 48)
    bmesh.ops.reverse_faces(bm, faces=bm.faces); tun = objeto("tunel", bm, M_CEM, suave=True)
    bm = bmesh.new()
    for y in range(-4, 85, 3):
        bmesh.ops.create_cone(bm, cap_ends=False, segments=48, radius1=R - 0.02, radius2=R - 0.02, depth=0.25,
                              matrix=Matrix.Translation((0, y, 0)) @ Matrix.Rotation(math.pi / 2, 4, "X"))
    objeto("anillos", bm, M_CEM, suave=False)
    bm = bmesh.new(); caja(bm, (0, 40, -1.05), (3.0, 90, 0.02)); objeto("agua", bm, M_AGUA, suave=False)
    # bote inflable con bolsas del botín
    bote = vacio("bote", pos=(0, 4, -0.85))
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=32, radius1=0.55, radius2=0.55, depth=0.08, matrix=Matrix.Translation((0, 0, -0.15)) @ Matrix.Diagonal((1, 1.9, 1, 1)))
    objeto("piso_bote", bm, M_BOTE, padre=bote)
    for k in range(40):  # borde inflable (tubos que forman el óvalo)
        a = 2 * math.pi * k / 40
        bmesh_t = bmesh.new()
        bmesh.ops.create_uvsphere(bmesh_t, u_segments=12, v_segments=8, radius=0.2,
                                  matrix=Matrix.Translation((0.62 * math.cos(a), 1.2 * math.sin(a), 0.0)) @ Matrix.Diagonal((1, 1.6, 1, 1)))
        objeto("tubo_bote", bmesh_t, M_BORDE if k % 10 == 0 else M_BOTE, padre=bote)
    bm = bmesh.new()
    for (x, y) in ((-0.2, -0.3), (0.22, 0.05), (-0.1, 0.45), (0.15, -0.65)):
        bmesh.ops.create_uvsphere(bm, u_segments=14, v_segments=10, radius=0.25, matrix=Matrix.Translation((x, y, 0.1)) @ Matrix.Diagonal((1, 1.2, 0.8, 1)))
    objeto("bolsas", bm, M_BOLSA, padre=bote)
    d = bpy.data.lights.new("frente", "SPOT"); d.energy = 900; d.spot_size = 0.9; d.spot_blend = 0.5; d.color = (1, 0.9, 0.7)
    lb = bpy.data.objects.new("frente", d); esc.collection.objects.link(lb); lb.parent = bote; lb.location = (0, 0.9, 0.6)
    lb.rotation_euler = (math.radians(-80), 0, 0)
    luz_punto("ambiente", 60, (0, 3, 1.2), (0.6, 0.7, 0.8), 1.0).parent = bote
    luz_punto("fondo", 400, (0, 70, 0.5), (0.9, 0.95, 1), 1.0)
    bote.keyframe_insert("location", frame=0)
    bote.location = (0, 16, -0.85); bote.keyframe_insert("location", frame=FRAMES - 1)
    for f, ang in ((0, 0.04), (25, -0.05), (50, 0.05), (74, -0.03)):
        bote.rotation_euler = (0, ang, ang * 0.5); bote.keyframe_insert("rotation_euler", frame=f)
    cam = camara(24, (0.05, 200))
    cam.parent = bote
    mirar(cam, (0.25, -3.6, 0.95), (0, 6, -0.1))

renderizar(SALIDA, FRAMES, MUESTRAS, UNO, res=(720, 1280), transparente=False)
