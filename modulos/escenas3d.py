"""Biblioteca de tomas 3D (Blender) para los Reels de ciencia y espacio.

Cada toma construye una escena con primitivas y materiales procedurales (nada descargado,
nada con copyright), anima la cámara y renderiza los fotogramas en PNG con Cycles en CPU.

Se ejecuta en un proceso aparte (lo llama modulos/espacio3d.py):
    python -m modulos.escenas3d '<json con tipo, params, dur, salida>'

Tipos de toma (campo "toma" de cada escena del guion):
  planeta      cuerpo: tierra|marte|luna|jupiter|sol|neptuno · acercar: true/false
  sonda        luz: 1.0 (0-1, baja para "se está apagando") · sol_lejos: true
  viaje_luz    sentido: ida|vuelta · etiqueta: texto 3D opcional (ej. "24 H")
  escala       objetos: ["sol","tierra","sonda"] alineados; la cámara se aleja revelando la distancia
  texto        texto: "1 DÍA LUZ" (grande, metálico) · sub: texto pequeño opcional
  disco        disco de oro girando (para "mensajes", "grabaciones", "señales")
  asteroide    impacto: true/false (asteroide que pasa o choca contra un planeta)
  agujero      agujero negro con disco de acreción
  estrellas    campo de estrellas con nebulosa (transiciones / cierre)
"""
import json, math, random, sys
from pathlib import Path

import bpy
from mathutils import Vector

RAIZ = Path(__file__).resolve().parent.parent
FUENTE = str(RAIZ / "assets/fonts/Anton-Regular.ttf")
NAR = (1.0, 0.42, 0.06, 1)


# ---------------- utilidades ----------------
def limpiar(res, fps, frames, muestras):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = muestras
    sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 4
    sc.cycles.use_adaptive_sampling = True
    sc.render.resolution_x, sc.render.resolution_y = res
    sc.render.resolution_percentage = 100
    sc.render.fps = fps
    sc.frame_start, sc.frame_end = 1, frames
    sc.render.image_settings.file_format = "PNG"
    sc.render.film_transparent = False
    sc.render.use_persistent_data = True  # no reconstruye la escena en cada fotograma (4x más rápido)
    sc.view_settings.view_transform = "AgX"
    sc.view_settings.look = "AgX - Punchy"
    return sc


def nodos(mat):
    mat.use_nodes = True
    return mat.node_tree.nodes, mat.node_tree.links


def mat_emision(nombre, color, fuerza):
    m = bpy.data.materials.new(nombre)
    n, l = nodos(m)
    n.clear()
    e = n.new("ShaderNodeEmission"); e.inputs["Color"].default_value = color; e.inputs["Strength"].default_value = fuerza
    o = n.new("ShaderNodeOutputMaterial"); l.new(e.outputs[0], o.inputs[0])
    return m


def mat_metal(nombre, color, rugosidad=0.3):
    m = bpy.data.materials.new(nombre)
    n, _ = nodos(m)
    b = n["Principled BSDF"]
    b.inputs["Base Color"].default_value = color
    b.inputs["Metallic"].default_value = 1.0
    b.inputs["Roughness"].default_value = rugosidad
    return m


def asignar(obj, mat):
    obj.data.materials.clear(); obj.data.materials.append(mat)
    return obj


def suave(obj):
    for p in obj.data.polygons:
        p.use_smooth = True


def mundo_estrellas(densidad=1.0, nebulosa=(0.05, 0.02, 0.12)):
    """Fondo: dos capas de estrellas (Voronoi) y una nebulosa tenue de color."""
    w = bpy.data.worlds.new("espacio"); bpy.context.scene.world = w
    w.use_nodes = True
    n, l = w.node_tree.nodes, w.node_tree.links
    n.clear()
    tc = n.new("ShaderNodeTexCoord")
    salida = n.new("ShaderNodeOutputWorld")
    suma = None
    for escala, umbral, brillo in [(260, 0.035 * densidad, 6.0), (90, 0.03 * densidad, 14.0)]:
        v = n.new("ShaderNodeTexVoronoi"); v.inputs["Scale"].default_value = escala
        v.feature = "F1"
        l.new(tc.outputs["Generated"], v.inputs["Vector"])
        lt = n.new("ShaderNodeMath"); lt.operation = "LESS_THAN"; lt.inputs[1].default_value = umbral
        l.new(v.outputs["Distance"], lt.inputs[0])
        mul = n.new("ShaderNodeMath"); mul.operation = "MULTIPLY"; mul.inputs[1].default_value = brillo
        l.new(lt.outputs[0], mul.inputs[0])
        if suma is None:
            suma = mul
        else:
            s = n.new("ShaderNodeMath"); s.operation = "ADD"
            l.new(suma.outputs[0], s.inputs[0]); l.new(mul.outputs[0], s.inputs[1]); suma = s
    # nebulosa
    ruido = n.new("ShaderNodeTexNoise"); ruido.inputs["Scale"].default_value = 2.2
    ruido.inputs["Detail"].default_value = 8
    l.new(tc.outputs["Generated"], ruido.inputs["Vector"])
    rampa = n.new("ShaderNodeValToRGB")
    rampa.color_ramp.elements[0].position = 0.45; rampa.color_ramp.elements[0].color = (0, 0, 0, 1)
    rampa.color_ramp.elements[1].position = 0.85; rampa.color_ramp.elements[1].color = (*nebulosa, 1)
    l.new(ruido.outputs["Fac"], rampa.inputs["Fac"])
    mix = n.new("ShaderNodeMix"); mix.data_type = "RGBA"; mix.blend_type = "ADD"
    mix.inputs["Factor"].default_value = 1.0
    l.new(rampa.outputs["Color"], mix.inputs["A"])
    l.new(suma.outputs[0], mix.inputs["B"])
    bg = n.new("ShaderNodeBackground")
    l.new(mix.outputs["Result"], bg.inputs["Color"])
    l.new(bg.outputs[0], salida.inputs[0])


def sol_luz(direccion=(1, -0.6, 0.4), fuerza=4.0, color=(1, 0.95, 0.85)):
    bpy.ops.object.light_add(type="SUN")
    s = bpy.context.object
    s.data.energy = fuerza; s.data.color = color; s.data.angle = math.radians(1)
    s.rotation_euler = Vector(direccion).to_track_quat("-Z", "Y").to_euler()
    return s


def camara(lente=35):
    bpy.ops.object.camera_add()
    c = bpy.context.object
    c.data.lens = lente
    c.data.clip_end = 5000
    bpy.context.scene.camera = c
    return c


def mirar(obj, objetivo):
    d = Vector(objetivo) - obj.location
    obj.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()


def mover_camara(cam, frames, ini, fin, objetivo_ini, objetivo_fin=None, temblor=0.0):
    """Mueve la cámara de ini a fin mirando al objetivo, con easing y un leve temblor 'de mano'."""
    objetivo_fin = objetivo_fin or objetivo_ini
    rnd = random.Random(7)
    for f in range(1, frames + 1, 2):
        x = (f - 1) / max(frames - 1, 1)
        e = 1 - (1 - x) ** 2.2 if x < 1 else 1
        p = Vector(ini).lerp(Vector(fin), e)
        o = Vector(objetivo_ini).lerp(Vector(objetivo_fin), e)
        if temblor:
            p += Vector((math.sin(f * 0.13) , math.cos(f * 0.11), math.sin(f * 0.07))) * temblor
        cam.location = p
        mirar(cam, o)
        cam.keyframe_insert("location", frame=f); cam.keyframe_insert("rotation_euler", frame=f)


def girar(obj, frames, vueltas_z):
    obj.rotation_euler.z = 0; obj.keyframe_insert("rotation_euler", frame=1)
    obj.rotation_euler.z = vueltas_z * 2 * math.pi; obj.keyframe_insert("rotation_euler", frame=frames)
    lineal(obj)


def lineal(obj):
    ad = obj.animation_data
    if not ad or not ad.action:
        return
    try:
        curvas = ad.action.fcurves
    except AttributeError:  # Blender 5: acciones por capas
        curvas = [fc for capa in ad.action.layers for tira in capa.strips
                  for bolsa in tira.channelbags for fc in bolsa.fcurves]
    for fc in curvas:
        for k in fc.keyframe_points:
            k.interpolation = "LINEAR"


# ---------------- objetos ----------------
def esfera(radio, pos=(0, 0, 0), seg=96):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=seg // 2, radius=radio, location=pos)
    o = bpy.context.object; suave(o)
    return o


def mat_planeta(cuerpo):
    m = bpy.data.materials.new(cuerpo)
    n, l = nodos(m)
    b = n["Principled BSDF"]
    b.inputs["Roughness"].default_value = 0.75
    tc = n.new("ShaderNodeTexCoord")
    ruido = n.new("ShaderNodeTexNoise"); ruido.inputs["Detail"].default_value = 12
    ruido.inputs["Roughness"].default_value = 0.6
    l.new(tc.outputs["Object"], ruido.inputs["Vector"])
    rampa = n.new("ShaderNodeValToRGB"); cr = rampa.color_ramp
    l.new(ruido.outputs["Fac"], rampa.inputs["Fac"]); l.new(rampa.outputs["Color"], b.inputs["Base Color"])
    def paleta(pares):
        while len(cr.elements) < len(pares):
            cr.elements.new(0.5)
        for el, (pos, col) in zip(cr.elements, pares):
            el.position = pos; el.color = (*col, 1)
    if cuerpo == "tierra":
        ruido.inputs["Scale"].default_value = 2.4
        paleta([(0.0, (0.01, 0.05, 0.25)), (0.52, (0.02, 0.12, 0.45)), (0.55, (0.12, 0.32, 0.08)),
                (0.68, (0.35, 0.28, 0.12)), (0.8, (0.9, 0.9, 0.92))])
    elif cuerpo == "marte":
        ruido.inputs["Scale"].default_value = 3
        paleta([(0.3, (0.35, 0.09, 0.03)), (0.55, (0.75, 0.3, 0.1)), (0.75, (0.5, 0.2, 0.08))])
    elif cuerpo == "luna":
        ruido.inputs["Scale"].default_value = 6
        paleta([(0.35, (0.18, 0.18, 0.19)), (0.6, (0.55, 0.55, 0.55)), (0.8, (0.75, 0.75, 0.74))])
    elif cuerpo in ("jupiter", "neptuno"):
        # bandas: estira el ruido en Z
        mp = n.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (0.4, 0.4, 9)
        l.new(tc.outputs["Object"], mp.inputs["Vector"]); l.new(mp.outputs[0], ruido.inputs["Vector"])
        ruido.inputs["Scale"].default_value = 1.5
        if cuerpo == "jupiter":
            paleta([(0.3, (0.55, 0.35, 0.2)), (0.5, (0.9, 0.8, 0.65)), (0.7, (0.6, 0.3, 0.15))])
        else:
            paleta([(0.3, (0.05, 0.15, 0.6)), (0.6, (0.2, 0.4, 0.9)), (0.8, (0.6, 0.75, 1.0))])
    # relieve
    bump = n.new("ShaderNodeBump"); bump.inputs["Strength"].default_value = 0.25
    l.new(ruido.outputs["Fac"], bump.inputs["Height"]); l.new(bump.outputs[0], b.inputs["Normal"])
    return m


def atmosfera(radio, pos, color=(0.25, 0.5, 1.0)):
    o = esfera(radio * 1.035, pos)
    m = bpy.data.materials.new("atm")
    n, l = nodos(m); n.clear()
    lw = n.new("ShaderNodeLayerWeight"); lw.inputs["Blend"].default_value = 0.35
    e = n.new("ShaderNodeEmission"); e.inputs["Color"].default_value = (*color, 1); e.inputs["Strength"].default_value = 3
    tr = n.new("ShaderNodeBsdfTransparent")
    mx = n.new("ShaderNodeMixShader")
    pw = n.new("ShaderNodeMath"); pw.operation = "POWER"; pw.inputs[1].default_value = 2.5
    l.new(lw.outputs["Facing"], pw.inputs[0])
    l.new(pw.outputs[0], mx.inputs[0]); l.new(tr.outputs[0], mx.inputs[1]); l.new(e.outputs[0], mx.inputs[2])
    out = n.new("ShaderNodeOutputMaterial"); l.new(mx.outputs[0], out.inputs[0])
    return asignar(o, m)


def planeta(cuerpo, radio=1.0, pos=(0, 0, 0)):
    if cuerpo == "sol":
        o = esfera(radio, pos)
        m = bpy.data.materials.new("sol"); n, l = nodos(m); n.clear()
        ruido = n.new("ShaderNodeTexNoise"); ruido.inputs["Scale"].default_value = 8; ruido.inputs["Detail"].default_value = 10
        rampa = n.new("ShaderNodeValToRGB")
        rampa.color_ramp.elements[0].color = (1, 0.25, 0.02, 1); rampa.color_ramp.elements[1].color = (1, 0.85, 0.4, 1)
        e = n.new("ShaderNodeEmission"); e.inputs["Strength"].default_value = 12
        out = n.new("ShaderNodeOutputMaterial")
        l.new(ruido.outputs["Fac"], rampa.inputs["Fac"]); l.new(rampa.outputs["Color"], e.inputs["Color"])
        l.new(e.outputs[0], out.inputs[0])
        asignar(o, m)
        atmosfera(radio * 1.08, pos, (1, 0.5, 0.1))
        return o
    o = asignar(esfera(radio, pos), mat_planeta(cuerpo))
    o.rotation_euler.x = math.radians(23)
    if cuerpo == "tierra":
        nubes = esfera(radio * 1.012, pos)
        m = bpy.data.materials.new("nubes"); n, l = nodos(m); n.clear()
        rz = n.new("ShaderNodeTexNoise"); rz.inputs["Scale"].default_value = 5; rz.inputs["Detail"].default_value = 10
        tc = n.new("ShaderNodeTexCoord"); l.new(tc.outputs["Object"], rz.inputs["Vector"])
        cr = n.new("ShaderNodeValToRGB"); cr.color_ramp.elements[0].position = 0.55; cr.color_ramp.elements[1].position = 0.75
        d = n.new("ShaderNodeBsdfDiffuse"); tr = n.new("ShaderNodeBsdfTransparent"); mx = n.new("ShaderNodeMixShader")
        out = n.new("ShaderNodeOutputMaterial")
        l.new(rz.outputs["Fac"], cr.inputs["Fac"]); l.new(cr.outputs["Color"], mx.inputs[0])
        l.new(tr.outputs[0], mx.inputs[1]); l.new(d.outputs[0], mx.inputs[2]); l.new(mx.outputs[0], out.inputs[0])
        asignar(nubes, m)
        atmosfera(radio, pos)
    elif cuerpo == "marte":
        atmosfera(radio, pos, (1.0, 0.45, 0.25))
    elif cuerpo == "neptuno":
        atmosfera(radio, pos, (0.3, 0.5, 1.0))
    return o


def cilindro(r, h, pos, rot=(0, 0, 0), v=24):
    bpy.ops.mesh.primitive_cylinder_add(vertices=v, radius=r, depth=h, location=pos, rotation=rot)
    return bpy.context.object


def sonda(pos=(0, 0, 0)):
    """Nave tipo sonda espacial clásica: antena parabólica, cuerpo dorado, brazos y generador."""
    blanco = mat_metal("blanco", (0.85, 0.85, 0.82, 1), 0.35)
    oro = mat_metal("oro", (1.0, 0.62, 0.18, 1), 0.25)
    gris = mat_metal("gris", (0.3, 0.3, 0.32, 1), 0.5)
    partes = []
    # antena parabólica (esfera aplanada, vista de frente)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=32, radius=1.8, location=(0, 0, 0.55))
    d = bpy.context.object; d.scale = (1, 1, 0.18); suave(d); asignar(d, blanco); partes.append(d)
    partes.append(asignar(cilindro(0.05, 0.9, (0, 0, 1.0)), gris))  # alimentador
    # cuerpo (decágono)
    partes.append(asignar(cilindro(0.75, 0.45, (0, 0, -0.05), v=10), oro))
    # brazos (magnetómetro largo y brazo de instrumentos)
    partes.append(asignar(cilindro(0.025, 7.0, (3.6, 0, -0.1), rot=(0, math.radians(90), 0), v=8), gris))
    partes.append(asignar(cilindro(0.04, 2.6, (-1.6, 0, -0.3), rot=(0, math.radians(90), 0), v=8), gris))
    partes.append(asignar(cilindro(0.18, 0.7, (-2.9, 0, -0.3), rot=(0, math.radians(90), 0)), gris))  # generador
    partes.append(asignar(cilindro(0.2, 0.35, (-0.2, 1.2, -0.4), rot=(math.radians(90), 0, 0)), blanco))  # cámaras
    for p in partes:
        p.location += Vector(pos)
    raiz = bpy.data.objects.new("sonda", None); bpy.context.collection.objects.link(raiz)
    raiz.location = pos
    for p in partes:
        p.parent = raiz; p.location -= Vector(pos)
    return raiz


def texto3d(txt, pos=(0, 0, 0), tam=1.0, mat=None, extruir=0.12):
    curva = bpy.data.curves.new("txt", "FONT")
    curva.body = txt
    try:
        curva.font = bpy.data.fonts.load(FUENTE)
    except Exception:
        pass
    curva.align_x = "CENTER"; curva.align_y = "CENTER"
    curva.size = tam; curva.extrude = extruir; curva.bevel_depth = 0.015; curva.bevel_resolution = 2
    o = bpy.data.objects.new("txt", curva); bpy.context.collection.objects.link(o)
    o.location = pos; o.rotation_euler.x = math.radians(90)
    o.data.materials.append(mat or mat_metal("txt", (0.95, 0.95, 0.97, 1), 0.2))
    return o


def pulso(desde, hasta, f0, f1, color=(0.6, 0.85, 1.0, 1)):
    """Un destello de luz que viaja de 'desde' a 'hasta' entre los fotogramas f0 y f1, con estela."""
    m = mat_emision("pulso", color, 40)
    cabeza = asignar(esfera(0.12, desde, seg=24), m)
    estela = asignar(cilindro(0.04, 1.6, desde), mat_emision("estela", color, 12))
    dirv = (Vector(hasta) - Vector(desde)).normalized()
    estela.rotation_euler = dirv.to_track_quat("Z", "Y").to_euler()
    for o, atraso in ((cabeza, 0.0), (estela, 0.8)):
        o.location = Vector(desde) - dirv * atraso
        o.keyframe_insert("location", frame=f0)
        o.location = Vector(hasta) - dirv * atraso
        o.keyframe_insert("location", frame=f1)
        lineal(o)
    # línea guía tenue
    largo = (Vector(hasta) - Vector(desde)).length
    medio = (Vector(desde) + Vector(hasta)) / 2
    guia = asignar(cilindro(0.006, largo, medio, v=6), mat_emision("guia", (0.3, 0.45, 0.7, 1), 1.2))
    guia.rotation_euler = dirv.to_track_quat("Z", "Y").to_euler()


def asteroide(radio, pos):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=5, radius=radio, location=pos)
    o = bpy.context.object; suave(o)
    tx = bpy.data.textures.new("roca", "VORONOI"); tx.noise_scale = 0.5
    md = o.modifiers.new("d", "DISPLACE"); md.texture = tx; md.strength = radio * 0.35
    tx2 = bpy.data.textures.new("roca2", "CLOUDS"); tx2.noise_scale = 0.25
    md2 = o.modifiers.new("d2", "DISPLACE"); md2.texture = tx2; md2.strength = radio * 0.15
    m = bpy.data.materials.new("roca"); n, _ = nodos(m)
    n["Principled BSDF"].inputs["Base Color"].default_value = (0.12, 0.1, 0.09, 1)
    n["Principled BSDF"].inputs["Roughness"].default_value = 0.95
    return asignar(o, m)


# ---------------- tomas ----------------
def toma_planeta(p, F):
    cuerpo = p.get("cuerpo", "tierra")
    mundo_estrellas(); sol_luz((1, -0.7, 0.3), 4.5)
    o = planeta(cuerpo, 1.0)
    if cuerpo != "sol":
        girar(o, F, 0.06)
    cam = camara(40)
    lejos, cerca = (0, -6.5, 0.6), (0.9, -3.4, 0.35)
    ini, fin = (lejos, cerca) if p.get("acercar", True) else (cerca, lejos)
    mover_camara(cam, F, ini, fin, (0, 0, 0), (0.25, 0, 0), temblor=0.004)


def toma_sonda(p, F):
    mundo_estrellas(1.2)
    luz = p.get("luz", 1.0)
    sol_luz((0.8, -0.6, 0.5), 5.0)
    sol_luz((-1, 0.8, -0.2), 2.5, (0.6, 0.75, 1.0))  # luz de borde azul
    s = sonda()
    # de perfil: la antena apunta a la izquierda y un poco hacia la cámara (se ve su interior)
    s.rotation_euler = Vector((-1, -0.45, 0.25)).to_track_quat("Z", "Y").to_euler()
    s.keyframe_insert("rotation_euler", frame=1)
    s.rotation_euler.z += math.radians(8); s.keyframe_insert("rotation_euler", frame=F); lineal(s)
    if p.get("sol_lejos", True):
        lejano = asignar(esfera(0.25, (-60, 200, 8), seg=24), mat_emision("sol_l", (1, 0.9, 0.7, 1), 60))
    cam = camara(32)
    mover_camara(cam, F, (6.5, -10, 4.5), (4.0, -7.5, 2.2), (0.8, 0, 0), (0.3, 0, 0), temblor=0.006)
    if luz < 1:
        # luz del sol que se va apagando durante la toma
        for ob in bpy.data.objects:
            if ob.type == "LIGHT":
                ob.data.energy = 5.0; ob.data.keyframe_insert("energy", frame=1)
                ob.data.energy = 5.0 * luz; ob.data.keyframe_insert("energy", frame=F)


def toma_viaje_luz(p, F):
    mundo_estrellas(); sol_luz((1, -0.5, 0.3), 4)
    tierra = (-0.6, 0, -5.0); nave = (0.6, 0, 5.2)
    t = planeta("tierra", 1.0, tierra); girar(t, F, 0.05)
    sn = sonda(nave); sn.scale = (0.4,) * 3; sn.rotation_euler = (math.radians(150), 0, math.radians(30))
    a, b = (tierra, nave) if p.get("sentido", "ida") == "ida" else (nave, tierra)
    a = Vector(a) + (Vector(b) - Vector(a)).normalized() * 1.1
    pulso(a, b, int(F * 0.12), int(F * 0.92))
    if p.get("etiqueta"):
        texto3d(p["etiqueta"], (0, -1.0, 0.2), 1.3, mat_emision("etq", NAR, 6), 0.05)
    cam = camara(26)
    mover_camara(cam, F, (0.6, -15.5, 0.6), (-0.3, -14, 0.3), (0, 0, 0.2), temblor=0.005)


def toma_escala(p, F):
    """Objetos apilados en vertical (el primero abajo). La cámara arranca en el primero y se aleja
    hacia arriba hasta revelar lo lejos que está el último. Cada objeto lleva su nombre en 3D."""
    mundo_estrellas(); sol_luz((1, -0.6, 0.3), 4.5)
    objs = p.get("objetos", ["sol", "tierra", "sonda"])
    etiquetas = p.get("etiquetas", [o.upper() for o in objs])
    z, sep = 0.0, p.get("separacion", 22)
    for i, nombre in enumerate(objs):
        if nombre == "sonda":
            s = sonda((0, 0, z)); s.scale = (0.9,) * 3
            s.rotation_euler = Vector((-1, -0.45, 0.25)).to_track_quat("Z", "Y").to_euler()
        else:
            planeta(nombre, 3.0 if nombre == "sol" else 1.6, (0, 0, z))
        texto3d(etiquetas[i], (0, -0.5, z - (4.2 if nombre == "sol" else 2.8)), 1.5, mat_emision("etq%d" % i, NAR, 5), 0.04)
        z += sep * (i + 1)
    largo = z - sep * len(objs)
    guia = asignar(cilindro(0.015, largo, (0, 0.6, largo / 2), v=6), mat_emision("guia", (0.3, 0.45, 0.7, 1), 2))
    cam = camara(30)
    mover_camara(cam, F, (0.5, -16, -1.5), (0.8, -largo * 1.25, largo * 0.5), (0, 0, -1), (0, 0, largo * 0.5))


def toma_texto(p, F):
    mundo_estrellas(0.8, (0.08, 0.03, 0.02)); sol_luz((0.6, -1, 0.8), 6)
    bpy.ops.object.light_add(type="AREA", location=(-3, -3, 3)); a = bpy.context.object
    a.data.energy = 900; a.data.size = 4; a.data.color = (1, 0.55, 0.25); mirar(a, (0, 0, 0))
    bpy.ops.object.light_add(type="AREA", location=(2.5, -5, 1.5)); fr = bpy.context.object
    fr.data.energy = 1500; fr.data.size = 5; mirar(fr, (0, 0, 0))
    mt = mat_metal("cromo", (0.95, 0.93, 0.9, 1), 0.28); mt.node_tree.nodes["Principled BSDF"].inputs["Metallic"].default_value = 0.6
    t = texto3d(p["texto"], (0, 0, 0.35), 1.25, mt, 0.18)
    t.rotation_euler.z = math.radians(-14); t.keyframe_insert("rotation_euler", frame=1)
    t.rotation_euler.z = math.radians(10); t.keyframe_insert("rotation_euler", frame=F)
    if p.get("sub"):
        texto3d(p["sub"], (0, 0, -0.75), 0.42, mat_emision("sub", NAR, 5), 0.03)
    cam = camara(45)
    mover_camara(cam, F, (0, -8.5, 0.2), (0, -6.8, 0.0), (0, 0, 0.0), temblor=0.004)


def toma_disco(p, F):
    mundo_estrellas(); sol_luz((1, -0.8, 1), 5)
    bpy.ops.object.light_add(type="AREA", location=(-2, -2, 2)); a = bpy.context.object
    a.data.energy = 300; a.data.size = 3; mirar(a, (0, 0, 0))
    d = cilindro(1.6, 0.05, (0, 0, 0), rot=(math.radians(80), 0, 0), v=128)
    m = bpy.data.materials.new("oro_disco"); n, l = nodos(m)
    b = n["Principled BSDF"]; b.inputs["Base Color"].default_value = (1.0, 0.7, 0.25, 1)
    b.inputs["Metallic"].default_value = 1; b.inputs["Roughness"].default_value = 0.22
    onda = n.new("ShaderNodeTexWave"); onda.wave_type = "RINGS"; onda.inputs["Scale"].default_value = 18
    tc = n.new("ShaderNodeTexCoord"); l.new(tc.outputs["Object"], onda.inputs["Vector"])
    bump = n.new("ShaderNodeBump"); bump.inputs["Strength"].default_value = 0.15
    l.new(onda.outputs["Fac"], bump.inputs["Height"]); l.new(bump.outputs[0], b.inputs["Normal"])
    asignar(d, m)
    centro = cilindro(0.35, 0.06, (0, 0, 0), rot=(math.radians(80), 0, 0), v=64)
    asignar(centro, mat_metal("centro", (0.6, 0.4, 0.15, 1), 0.5))
    for o in (d, centro):
        o.rotation_euler.y = 0; o.keyframe_insert("rotation_euler", frame=1)
        o.rotation_euler.y = math.radians(40); o.keyframe_insert("rotation_euler", frame=F); lineal(o)
    cam = camara(50)
    mover_camara(cam, F, (3.5, -10.5, 2.5), (1.2, -8.0, 1.0), (0, 0, 0), temblor=0.004)


def toma_asteroide(p, F):
    mundo_estrellas(); sol_luz((1, -0.4, 0.5), 5)
    t = planeta(p.get("cuerpo", "tierra"), 2.0, (0, 6, -1)); girar(t, F, 0.03)
    a = asteroide(0.45, (-3, -3, 2.2))
    fin = (0, 4.2, -0.6) if p.get("impacto") else (3.5, 2.5, 0.8)
    a.keyframe_insert("location", frame=1)
    a.location = fin; a.keyframe_insert("location", frame=int(F * 0.9))
    a.rotation_euler = (0, 0, 0); a.keyframe_insert("rotation_euler", frame=1)
    a.rotation_euler = (2.5, 1.2, 0.4); a.keyframe_insert("rotation_euler", frame=F); lineal(a)
    if p.get("impacto"):
        fl = asignar(esfera(0.05, (0, 4.15, -0.55), seg=32), mat_emision("flash", (1, 0.6, 0.2, 1), 80))
        fl.scale = (0.01,) * 3; fl.keyframe_insert("scale", frame=int(F * 0.88))
        fl.scale = (14,) * 3; fl.keyframe_insert("scale", frame=F)
    cam = camara(30)
    mover_camara(cam, F, (-1.5, -7, 1.5), (-0.5, -5.5, 0.8), (-1, 0, 1), (0, 3.5, 0), temblor=0.01)


def toma_agujero(p, F):
    mundo_estrellas(1.3, (0.02, 0.02, 0.06))
    asignar(esfera(1.0, seg=64), mat_emision("negro", (0, 0, 0, 1), 0))
    bpy.ops.mesh.primitive_circle_add(vertices=128, radius=4.2, fill_type="NGON")
    disco = bpy.context.object
    m = bpy.data.materials.new("acrecion"); n, l = nodos(m); n.clear()
    tc = n.new("ShaderNodeTexCoord"); grad = n.new("ShaderNodeTexGradient"); grad.gradient_type = "SPHERICAL"
    mp = n.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (0.24, 0.24, 0.24)
    l.new(tc.outputs["Object"], mp.inputs["Vector"]); l.new(mp.outputs[0], grad.inputs["Vector"])
    ruido = n.new("ShaderNodeTexNoise"); ruido.inputs["Scale"].default_value = 6
    l.new(tc.outputs["Object"], ruido.inputs["Vector"])
    mul = n.new("ShaderNodeMath"); mul.operation = "MULTIPLY"
    l.new(grad.outputs["Fac"], mul.inputs[0]); l.new(ruido.outputs["Fac"], mul.inputs[1])
    rampa = n.new("ShaderNodeValToRGB"); cr = rampa.color_ramp
    cr.elements[0].position = 0.05; cr.elements[0].color = (0, 0, 0, 1)
    cr.elements[1].position = 0.6; cr.elements[1].color = (1, 0.55, 0.15, 1)
    l.new(mul.outputs[0], rampa.inputs["Fac"])
    e = n.new("ShaderNodeEmission"); e.inputs["Strength"].default_value = 9
    tr = n.new("ShaderNodeBsdfTransparent"); mx = n.new("ShaderNodeMixShader")
    out = n.new("ShaderNodeOutputMaterial")
    l.new(rampa.outputs["Color"], e.inputs["Color"]); l.new(mul.outputs[0], mx.inputs[0])
    l.new(tr.outputs[0], mx.inputs[1]); l.new(e.outputs[0], mx.inputs[2]); l.new(mx.outputs[0], out.inputs[0])
    asignar(disco, m)
    # agujero en el centro del disco
    bpy.ops.object.select_all(action="DESELECT")
    girar(disco, F, 0.15)
    anillo = asignar(esfera(1.08, seg=64), mat_emision("foton", (1, 0.7, 0.35, 1), 3))
    anillo.scale = (1, 1, 0.02); anillo.rotation_euler.x = math.radians(90)
    cam = camara(35)
    mover_camara(cam, F, (0, -11, 2.6), (0, -7.5, 1.2), (0, 0, 0), temblor=0.004)


def toma_estrellas(p, F):
    mundo_estrellas(1.4, (0.1, 0.03, 0.15))
    cam = camara(24)
    mover_camara(cam, F, (0, 0, 0), (0, 0, 0), (0, 10, 0.5), (3, 10, 1.5))


TOMAS = {"planeta": toma_planeta, "sonda": toma_sonda, "viaje_luz": toma_viaje_luz, "escala": toma_escala,
         "texto": toma_texto, "disco": toma_disco, "asteroide": toma_asteroide, "agujero": toma_agujero,
         "estrellas": toma_estrellas}


def renderizar(cfg):
    frames = max(int(round(cfg["dur"] * cfg.get("fps", 30))), 2)
    sc = limpiar(tuple(cfg.get("res", (720, 1280))), cfg.get("fps", 30), frames, cfg.get("muestras", 12))
    random.seed(cfg.get("semilla", 1))
    toma = dict(cfg["toma"])
    TOMAS[toma.pop("tipo")](toma, frames)
    salida = Path(cfg["salida"]); salida.mkdir(parents=True, exist_ok=True)
    sc.render.filepath = str(salida / "f_")
    if cfg.get("solo_frame"):
        sc.frame_set(int(frames * cfg["solo_frame"]))
        sc.render.filepath = str(salida / "prueba.png")
        bpy.ops.render.render(write_still=True)
    else:
        bpy.ops.render.render(animation=True)


if __name__ == "__main__":
    renderizar(json.loads(sys.argv[1]))
