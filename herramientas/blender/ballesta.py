"""Ballesta china de repetición (zhuge nu) en 3D: la palanca mueve el cargador, tensa la cuerda y dispara.

Uso:
  blender -b --factory-startup -P herramientas/blender/ballesta.py -- <toma> <carpeta_salida> [muestras] [--uno]
  toma = "dispara" (5 disparos seguidos)  |  "gira" (la ballesta quieta girando para verla entera)
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bmesh  # noqa: E402
import bpy  # noqa: E402
from mathutils import Matrix, Vector  # noqa: E402

from comun import (argumentos, caja, camara, cilindro, clave, iluminacion_estudio, limpiar, material,  # noqa: E402
                   mirar, objeto, renderizar, vacio)

TOMA, SALIDA, MUESTRAS, UNO = argumentos("dispara")
FRAMES = 75
CICLO = 15          # fotogramas por disparo (a 15 fps = 1 s)
TIRA = 1.5          # cuánto retrocede el cargador
limpiar()

M_CAJA = material("culata", "#5E3A20", 0.0, 0.55)
M_CARG = material("cargador", "#8A5A33", 0.0, 0.5)
M_ARCO = material("arco", "#2B1A10", 0.1, 0.35)
M_CUERDA = material("cuerda", "#E9DFC6", 0.0, 0.8)
M_ASTA = material("asta", "#D9C089", 0.0, 0.6)
M_PUNTA = material("punta", "#B9BDC2", 0.95, 0.25)
M_PALANCA = material("palanca", "#3E2616", 0.0, 0.5)

raiz = vacio("raiz")

# culata y empuñadura
bm = bmesh.new()
caja(bm, (0, 0, 0), (6.0, 0.5, 0.6))
caja(bm, (-2.55, 0, -0.95), (0.62, 0.46, 1.6), Matrix.Rotation(math.radians(-14), 4, "Y"))
objeto("culata", bm, M_CAJA, suave=False, padre=raiz)

# arco: curva con grosor, puntas hacia atrás
cu = bpy.data.curves.new("arco", "CURVE")
cu.dimensions = "3D"
cu.bevel_depth = 0.13
cu.bevel_resolution = 4
sp = cu.splines.new("POLY")
pts = []
for i in range(41):
    y = -3.3 + 6.6 * i / 40
    pts.append((2.75 + 0.75 * (1 - (y / 3.3) ** 2) - 0.75, y, 0.32))
sp.points.add(len(pts) - 1)
for p, c in zip(sp.points, pts):
    p.co = (*c, 1)
arco = bpy.data.objects.new("arco", cu)
bpy.context.scene.collection.objects.link(arco)
arco.data.materials.append(M_ARCO)
arco.parent = raiz
PUNTAS = [Vector(pts[0]), Vector(pts[-1])]
X_CUERDA = 2.75 - 0.75 + 0.02  # x de la cuerda en reposo (recta entre puntas)


def barra(nombre, mat, radio):
    bm = bmesh.new()
    cilindro(bm, Matrix.Translation((0, 0, 0.5)), radio, 1.0, 12)
    return objeto(nombre, bm, mat, padre=raiz)


cuerdas = [barra("cuerda_a", M_CUERDA, 0.025), barra("cuerda_b", M_CUERDA, 0.025)]


def estirar(ob, a, b):
    """Coloca un cilindro unitario (de z=0 a z=1) entre los puntos a y b."""
    d = b - a
    ob.location = a
    ob.rotation_euler = d.to_track_quat("Z", "Y").to_euler()
    ob.scale = (1, 1, max(d.length, 1e-4))


# cargador (con el canal de flechas a la vista)
carg = vacio("cargador", raiz)
bm = bmesh.new()
caja(bm, (1.2, 0.17, 0.95), (3.6, 0.1, 1.2))
caja(bm, (1.2, -0.17, 0.95), (3.6, 0.1, 1.2))
caja(bm, (-0.55, 0, 0.95), (0.1, 0.44, 1.2))
caja(bm, (1.2, 0, 0.4), (3.6, 0.44, 0.1))
objeto("cargador", bm, M_CARG, suave=False, padre=carg)
# flechas apiladas dentro (se ven por arriba)
bm = bmesh.new()
for k in range(6):
    cilindro(bm, Matrix.Translation((1.1, 0, 0.55 + k * 0.13)) @ Matrix.Rotation(math.pi / 2, 4, "Y"), 0.045, 3.2, 10)
objeto("flechas_dentro", bm, M_ASTA, padre=carg)

palancas = [barra(f"palanca{i}", M_PALANCA, 0.07) for i in range(2)]
agarre = barra("agarre", M_PALANCA, 0.08)
PIVOTE = 2.4, -0.1  # x, z del eje de la palanca (a los lados de la culata)


def flecha(nombre):
    o = vacio(nombre, raiz)
    bm = bmesh.new()
    rot = Matrix.Rotation(math.pi / 2, 4, "Y")
    cilindro(bm, Matrix.Translation((0, 0, 0)) @ rot, 0.045, 3.0, 10)
    objeto(nombre + "_asta", bm, M_ASTA, padre=o)
    bm = bmesh.new()
    cilindro(bm, Matrix.Translation((1.65, 0, 0)) @ rot, 0.09, 0.3, 10, radio2=0.0)
    objeto(nombre + "_punta", bm, M_PUNTA, suave=False, padre=o)
    return o


N = FRAMES // CICLO
vuelos = [flecha(f"flecha{k}") for k in range(N)]


def tirada(f):
    """Cuánto ha retrocedido el cargador en el fotograma f (sube en 9 fotogramas, baja en 6)."""
    t = f % CICLO
    if t < 9:
        return TIRA * (0.5 - 0.5 * math.cos(math.pi * t / 9))
    return TIRA * (0.5 + 0.5 * math.cos(math.pi * (t - 9) / 6))


def actualizar(escena, *_):
    f = escena.frame_current
    d = tirada(f) if TOMA == "dispara" else 0.0
    carg.location.x = -d
    centro = Vector((X_CUERDA - d * 0.85 if (f % CICLO) < 9 else X_CUERDA, 0, 0.32))
    for ob, p in zip(cuerdas, PUNTAS):
        estirar(ob, p, centro)
    fin = []
    for i, (ob, y) in enumerate(zip(palancas, (-0.34, 0.34))):
        a, b = Vector((PIVOTE[0], y, PIVOTE[1])), Vector((-0.75 - d, y, 1.75))
        estirar(ob, a, b)
        fin.append(b)
    estirar(agarre, fin[0] + Vector((0, -0.1, 0)), fin[1] + Vector((0, 0.1, 0)))
    for k, fl in enumerate(vuelos):
        t0 = k * CICLO + 9
        if TOMA == "dispara" and t0 <= f < t0 + 5:
            fl.scale = (1, 1, 1)
            fl.location = (2.6 + (f - t0) * 7.0, 0, 0.5)
        else:
            fl.scale = (0, 0, 0)


bpy.app.handlers.frame_change_pre.append(actualizar)

iluminacion_estudio(escala=1.6, a=(0.5, 0, 0.3))
cam = camara(46)
if TOMA == "dispara":
    mirar(cam, (5.0, -8.6, 5.6), (1.0, 0, 0.5))
else:
    giro = vacio("giro")
    raiz.parent = giro
    mirar(cam, (0, -10.5, 5.6), (0, 0, 0.4))
    clave(giro, "rotation_euler", 0, (0, 0, math.radians(-40)))
    clave(giro, "rotation_euler", FRAMES - 1, (0, 0, math.radians(40)))

actualizar(bpy.context.scene)
renderizar(SALIDA, FRAMES, MUESTRAS, UNO)
