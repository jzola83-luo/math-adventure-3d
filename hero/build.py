"""Build the runtime character from the local atelier sculpt in Blender."""
import sys
import bpy
from math import sin, cos, pi, exp, atan2
from mathutils import Vector, Matrix
from pathlib import Path

here = Path(__file__).resolve().parent
sys.path.insert(0,str(here))
from finishing import finish
from portrait import build_portrait
from atelier import outfit, coiffure

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(here.parents[1]/'assets/piper-beauty-v2.glb'))
parts = {}
def assign(obj, part):
    parts.setdefault(part, []).append(obj)

def group(name):
    n = name.lower()
    if n.startswith('umbrella'): return 'Parasol'
    side = 'L' if n.startswith('left') or n.endswith('-1') else 'R'
    if any(w in n for w in [' arm','glove','finger tip','thumb','cuff piping','sleeve','cuff edge']): return 'Arm'+side
    if any(w in n for w in [' leg',' foot',' pump',' heel',' shoe',' outsole']): return 'Leg'+side
    if any(w in n for w in ['skirt','hem','ruffle','petticoat','diamond trim']): return 'Skirt'
    if 'bow ' in n: return 'Bow'
    if n.startswith(('left','right','face','hair')): return 'Head'
    return 'Body'

for o in list(bpy.context.scene.objects):
    if o.type != 'MESH': continue
    # Use flowing color bands on the locks to avoid subpixel filaments in play.
    if 'fine furrow' in o.name or 'brow filament' in o.name or 'restrained flyaway' in o.name:
        bpy.data.objects.remove(o, do_unlink=True)
        continue
    m = o.matrix_world.copy()
    o.parent = None
    o.data.transform(m)
    o.matrix_world = Matrix.Identity(4)
    part = group(o.name)
    # Preserve the existing joints and accessories while replacing the portrait
    # and the tailored parts whose silhouette is defined by the new reference.
    if (part == 'Head' and not o.name.startswith('Hair v2')
            or part == 'Head' and any(term in o.name for term in ('swept fringe','fine cheek wisp'))
            or part == 'Skirt'
            or part == 'Body' and (o.name.startswith(('Dress','Body • fitted')) or o.name=='Neck')):
        bpy.data.objects.remove(o,do_unlink=True)
        continue
    if 'chignon' in o.name:
        for v in o.data.vertices:
            p=v.co
            p.x=.048+(p.x-.004)*1.19
            p.z=1.650+(p.z-1.645)*1.12
            p.y-=.008
    if any(term in o.name.lower() for term in ('glove finger','finger tip','thumb')):
        # Distal phalanges remain exposed beyond the rose glove hems.
        fingertips=bpy.data.materials.get('Piper | fingertips')
        if not fingertips:
            fingertips=bpy.data.materials['Skin • warm porcelain'].copy()
            fingertips.name='Piper | fingertips'
        o.data.materials.append(fingertips)
        end_index=len(o.data.materials)-1
        for f in o.data.polygons:
            if 'tip' in o.name.lower() or f.center.z < (.898 if 'thumb' in o.name.lower() else .862):
                f.material_index=end_index
    if 'puff sleeve' in o.name:
        side=-1 if part=='ArmL' else 1
        for v in o.data.vertices:
            p=v.co
            u=(abs(p.x)-.132)*.63-(p.z-1.337)*.77
            across=(abs(p.x)-.150)*.77+(p.z-1.323)*.63
            angle=atan2(p.y-.003,across)
            envelope=exp(-((u-.055)/.055)**2)
            pleat=.0058*envelope*(.75*cos(8*angle+.62*sin(u*34))+.25*cos(13*angle-u*7))
            p.x+=side*.77*pleat*cos(angle)
            p.z+=.63*pleat*cos(angle)
            p.y+=pleat*sin(angle)
    if o.name in ('Left foot','Right foot'):
        # The forefoot sits below the vamp while the instep meets the ankle.
        for v in o.data.vertices:
            p=v.co
            p.z+=.30*(p.y+.035)-.017
            p.y+=.010
    if part == 'Head' and o.name.startswith('Hair v2') and o.data.uv_layers and o.data.color_attributes:
        # Bake broad combed highlights into the lock colors before removing UVs.
        # The grooves follow the direction of each lock all the way into the bun.
        uv=o.data.uv_layers.active.data
        attr=o.data.color_attributes.active_color
        colored=set()
        for loop in o.data.loops:
            index=loop.vertex_index if attr.domain=='POINT' else loop.index
            if index in colored: continue
            colored.add(index)
            u,v=uv[loop.index].uv
            wave=.5+.5*cos(2*pi*(3*u+.18*sin(1.7*pi*v)))
            shine=.84+.20*wave**2+.13*exp(-((u-.36-.045*sin(4*v))/.12)**2)
            shade=attr.data[index].color[:]
            attr.data[index].color=(shade[0]*shine,shade[1]*shine**1.3,shade[2]*shine**1.5,shade[3])
    if part == 'Head':
        # Widen the facial silhouette while preserving the neck and head height.
        for v in o.data.vertices:
            amt = min(1,max(0,(v.co.z-1.37)/.10))
            v.co.x *= 1+.15*amt
    if part == 'ArmR':
        # The rear hand keeps a permanent curved grip in both carry and fire.
        for v in o.data.vertices:
            p=v.co
            if p.x > .255 and p.z < .884:
                radius=.015
                angle=min(pi*1.12,(.884-p.z)/radius)
                depth=-p.y-.070
                p.z=.884-(radius-depth)*sin(angle)
                p.y-=(radius-depth)*(1-cos(angle))
    if part == 'ArmR':
        # Bend the forearm forward around the elbow with a soft transition.
        for v in o.data.vertices:
            p=v.co
            a=.90*min(1,max(0,(1.127-p.z)/.045))
            dy,dz=p.y+.013,p.z-1.115
            p.y=-.013+dy*cos(a)+dz*sin(a)
            p.z=1.115-dy*sin(a)+dz*cos(a)
    assign(o,part)

def mat(name, rgb, metallic=0):
    m=bpy.data.materials.new(name)
    m.diffuse_color=(*rgb,1)
    m.use_nodes=True
    b=m.node_tree.nodes.get('Principled BSDF')
    b.inputs['Base Color'].default_value=(*rgb,1)
    b.inputs['Metallic'].default_value=metallic
    b.inputs['Roughness'].default_value=.33
    return m
rose=mat('Rose enamel',(.91,.11,.31),.18)
gold=mat('Champagne filigree',(.93,.56,.15),.64)
pearl=mat('Pearl',(.98,.90,.72),.18)
def bead(name, part, loc, scale, material):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=14,ring_count=8,location=loc)
    o=bpy.context.object
    o.name=name
    o.scale=scale
    o.data.materials.append(material)
    for p in o.data.polygons:p.use_smooth=True
    assign(o,part)
    return o

skin=bpy.data.materials.get('Skin • warm porcelain')
blue=outfit(assign,skin)
coiffure(assign,here.parents[1]/'references/tripo-piper-front-v1.png')
for side in [-1,1]:
    # Outer shell, inner concha and the raised helix fold read in profile.
    ear=bead('Ear shell','Head',(side*.079,.002,1.503),(.015,.013,.026),skin)
    ear.rotation_euler.y=side*.26
    ear_tint=mat('Warm ear '+str(side),(.71,.34,.25))
    bead('Ear concha','Head',(side*.088,-.006,1.505),(.005,.005,.014),ear_tint)
    bead('Inner ear fold','Head',(side*.091,-.008,1.504),(.003,.003,.011),skin)
    bead('Pearl stud','Head',(side*.087,-.006,1.484),(.003,.003,.003),pearl)
for arm in ['ArmL','ArmR']:
    for o in parts[arm]:
        for slot in o.material_slots:
            if slot.material and 'blue silk satin' in slot.material.name: slot.material=blue

# A recessed enamel and brass crown on the instrument tip.
for z,r,h,material in [(1.34,.017,.014,gold),(1.353,.014,.01,rose),(1.367,.010,.01,gold)]:
    bead('Parasol crown','Parasol',(.48,.10,z),(r,r,h),material)

finish(assign,bead,gold,pearl,rose,parts)

# glTF has one vertex-color set for base color. Use one layer and domain
# across joined materials so other engines also read the intended pigment.
def unify_colors(obj):
    import numpy as np
    mesh=obj.data
    source=mesh.color_attributes.active_color
    if source is not None and source.name=='GameTint': return
    if source is None:
        colors=np.ones((len(mesh.loops),4),dtype=np.float32)
    else:
        raw=np.empty((len(source.data),4),dtype=np.float32)
        source.data.foreach_get('color',raw.ravel())
        if source.domain=='POINT':
            indices=np.empty(len(mesh.loops),dtype=np.int32)
            mesh.loops.foreach_get('vertex_index',indices)
            colors=raw[indices]
        else: colors=raw
    for attr in list(mesh.color_attributes): mesh.color_attributes.remove(attr)
    attr=mesh.color_attributes.new(name='GameTint',type='BYTE_COLOR',domain='CORNER')
    attr.data.foreach_set('color',np.ascontiguousarray(colors).ravel())
    mesh.color_attributes.active_color=attr
    mesh.color_attributes.render_color_index=0
    for material in mesh.materials:
        if material and material.node_tree:
            for node in material.node_tree.nodes:
                if node.type=='VERTEX_COLOR': node.layer_name='GameTint'

for part, group_objs in parts.items():
    if part=='Head':
        for o in group_objs: unify_colors(o)
    bpy.ops.object.select_all(action='DESELECT')
    for o in group_objs:o.select_set(True)
    obj=group_objs[0]
    bpy.context.view_layer.objects.active=obj
    bpy.ops.object.join()
    obj.name=part
    mod=obj.modifiers.new('Gameplay topology', 'DECIMATE')
    mod.ratio={'Head':.31,'Body':.74,'Skirt':.42,'Bow':.55,'Parasol':.39}.get(part,.19)
    bpy.ops.object.modifier_apply(modifier=mod.name)
    obj.select_set(False)

# Preserve portrait color sampling across the lids and lips. The rest of the
# character uses its gameplay simplification before joining these surfaces.
head=bpy.data.objects['Head']
portrait=build_portrait(here.parents[1]/'references/tripo-piper-front-v1.png')
bpy.ops.object.select_all(action='DESELECT')
for piece in portrait:
    unify_colors(piece); piece.select_set(True)
head.select_set(True); bpy.context.view_layer.objects.active=head
bpy.ops.object.join()

for obj in bpy.context.scene.objects:
    obj.select_set(obj.name in parts)
# A UV-free gameplay mesh has no tangent frame for anisotropic reflection.
for material in bpy.data.materials:
    if material.use_nodes and ('complexion' in material.name or 'warm porcelain' in material.name):
        skin=material.node_tree.nodes.get('Principled BSDF')
        skin.inputs['Roughness'].default_value=.57
        skin.inputs['Specular IOR Level'].default_value=.30
    if material.use_nodes and material.name.startswith('Hair'):
        for node in material.node_tree.nodes:
            if node.type == 'BSDF_PRINCIPLED':
                for socket in node.inputs:
                    if socket.name.startswith('Anisotrop') and 'Rotation' not in socket.name and socket.type == 'VALUE':
                        socket.default_value = 0
                node.inputs['Sheen Weight'].default_value = .08
bpy.ops.export_scene.gltf(filepath=str(here/'piper.glb'),export_format='GLB',use_selection=True,export_texcoords=False,export_tangents=False,export_attributes=False)
