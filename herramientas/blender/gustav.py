"""Cañón Schwerer Gustav (1941) en 3D, a escala real aproximada (metros), con una persona para comparar.

Uso:
  blender -b --factory-startup -P herramientas/blender/gustav.py -- <toma> <carpeta_salida> [muestras] [--uno]
  toma = "escala"  (la cámara se aleja desde la persona hasta mostrar el cañón entero)
         "dispara" (el cañón sube y dispara)
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bmesh  # noqa: E402
from mathutils import Matrix  # noqa: E402

from comun import (argumentos, caja, camara, cilindro, clave, iluminacion_estudio, limpiar, material,  # noqa: E402
                   mirar, objeto, renderizar, suelo_sombra, vacio)

TOMA, SALIDA, MUESTRAS, UNO = argumentos("escala")
FRAMES = 75
limpiar()

M_CUERPO = material("cuerpo", "#5B6152", 0.45, 0.5)
M_OSCURO = material("oscuro", "#2E322B", 0.5, 0.45)
M_RIEL = material("riel", "#8D8F90", 0.9, 0.3)
M_TRAV = material("traviesa", "#5A4632", 0.0, 0.8)
M_PERSONA = material("persona", "#E3202C", 0.0, 0.6)
M_FOGON = material("fogonazo", "#FFB347", 0.0, 0.5, emision=40)

# ---------- vías dobles (dos vías de tren lado a lado) ----------
bm = bmesh.new()
for yc in (-2.6, 2.6):
    for s in (-0.72, 0.72):
        caja(bm, (0, yc + s, 0.12), (110, 0.08, 0.16))
objeto("rieles", bm, M_RIEL, suave=False)
bm = bmesh.new()
x = -55
while x <= 55:
    caja(bm, (x, 0, 0.03), (0.25, 9.5, 0.08))
    x += 0.9
objeto("traviesas", bm, M_TRAV, suave=False)

# ---------- carros con 80 ruedas ----------
bm_r, bm_c = bmesh.new(), bmesh.new()
for yc in (-2.6, 2.6):
    for xb in (-16.5, -5.5, 5.5, 16.5):
        caja(bm_c, (xb, yc, 1.15), (9.6, 2.0, 0.9))
        for k in range(5):
            for s in (-0.72, 0.72):
                m = Matrix.Translation((xb - 3.8 + k * 1.9, yc + s, 0.65)) @ Matrix.Rotation(math.pi / 2, 4, "X")
                cilindro(bm_r, m, 0.5, 0.18, 20)
    caja(bm_c, (0, yc, 2.2), (44, 1.6, 1.2))  # viga sobre cada vía
objeto("ruedas", bm_r, M_OSCURO)
objeto("carros", bm_c, M_OSCURO, suave=False)

# ---------- cuerpo principal ----------
bm = bmesh.new()
caja(bm, (-2, 0, 5.2), (30, 7.0, 4.8))
caja(bm, (-2, 0, 8.0), (14, 6.2, 1.4))
for xs in (-15, 11):  # plataformas laterales
    caja(bm, (xs, 0, 3.1), (6, 8.4, 0.3))
objeto("cuerpo", bm, M_CUERPO, suave=False)

# ---------- cañón (pivota en la cuna) ----------
cuna = vacio("cuna", pos=(-3, 0, 8.6))
bm = bmesh.new()
caja(bm, (0, 0, 0), (7, 3.2, 3.2))
objeto("recamara", bm, M_OSCURO, suave=False, padre=cuna)
canon = vacio("canon", cuna)
bm = bmesh.new()
rot = Matrix.Rotation(math.pi / 2, 4, "Y")
cilindro(bm, Matrix.Translation((14, 0, 0)) @ rot, 1.15, 28, 48, radio2=0.72)
cilindro(bm, Matrix.Translation((28.2, 0, 0)) @ rot, 0.92, 1.2, 48)
objeto("tubo", bm, M_CUERPO, padre=canon)
boca = vacio("boca", canon, pos=(29.5, 0, 0))

# ---------- persona para comparar escala (1,8 m) ----------
bm = bmesh.new()
for s in (-0.12, 0.12):
    cilindro(bm, Matrix.Translation((0, s, 0.45)), 0.09, 0.9, 12)
cilindro(bm, Matrix.Translation((0, 0, 1.2)), 0.2, 0.65, 16)
bmesh.ops.create_uvsphere(bm, u_segments=16, v_segments=10, radius=0.13, matrix=Matrix.Translation((0, 0, 1.68)))
persona = objeto("persona", bm, M_PERSONA)
persona.location = (30, -7.2, 0)

suelo_sombra(3000)
iluminacion_estudio(escala=9, a=(0, 0, 5))
cam = camara(35, (0.1, 2000))

if TOMA == "escala":
    cuna.rotation_euler = (0, math.radians(-22), 0)
    for f, pos, a in ((0, (33.5, -11.5, 1.5), (30, -7.2, 1.1)), (20, (36, -16, 2.4), (28, -6, 2.5)), (FRAMES - 1, (48, -78, 20), (2, 0, 7))):
        mirar(cam, pos, a)
        cam.keyframe_insert("location", frame=f)
        cam.keyframe_insert("rotation_euler", frame=f)
else:
    mirar(cam, (34, -62, 12), (4, 0, 10))
    clave(cuna, "rotation_euler", 0, (0, math.radians(-6), 0))
    clave(cuna, "rotation_euler", 36, (0, math.radians(-38), 0))
    # retroceso
    clave(canon, "location", 44, (0, 0, 0))
    clave(canon, "location", 46, (-1.8, 0, 0))
    clave(canon, "location", 64, (0, 0, 0))
    # fogonazo
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=24, v_segments=16, radius=1.0)
    fog = objeto("fogonazo", bm, M_FOGON, padre=boca)
    fog.location = (2.0, 0, 0)
    for f, s in ((44, 0.01), (46, 4.5), (49, 2.0), (52, 0.01)):
        clave(fog, "scale", f, (s * 1.6, s, s))
    # humo
    for i in range(7):
        m = material(f"humo{i}", "#B8B2A6", 0.0, 1.0, alfa=0.85)
        bm = bmesh.new()
        bmesh.ops.create_icosphere(bm, subdivisions=3, radius=1.0)
        h = objeto(f"humo{i}", bm, m, padre=boca)
        h.location = (1.5 + i * 1.2, 0.6 * math.cos(i * 0.9), 0.6 * math.sin(i * 0.9))
        clave(h, "scale", 45, (0.01, 0.01, 0.01))
        clave(h, "scale", 48, (2.0, 2.0, 2.0))
        clave(h, "scale", FRAMES - 1, (5 + i * 0.4, 5 + i * 0.4, 5 + i * 0.4))
        clave(h, "location", FRAMES - 1, (4 + i * 2.6, h.location.y * 3, h.location.z * 3 + 2))
        alfa = m.node_tree.nodes["Principled BSDF"].inputs["Alpha"]
        alfa.default_value = 0.85
        alfa.keyframe_insert("default_value", frame=50)
        alfa.default_value = 0.0
        alfa.keyframe_insert("default_value", frame=FRAMES - 1)
    # sacudida de cámara
    base = cam.location.copy()
    for f, d in ((44, 0), (46, 0.6), (48, -0.4), (50, 0.25), (53, 0)):
        clave(cam, "location", f, (base.x, base.y, base.z + d))

renderizar(SALIDA, FRAMES, MUESTRAS, UNO)
