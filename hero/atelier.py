"""Reference-matched hair and tailored cloth for the fully rotating figure."""
from math import cos, sin, pi, exp, sqrt, hypot
import bpy
import numpy as np
from mathutils import Vector

def fabric(name, rgb, rough=.46, metal=0, sheen=0):
    m=bpy.data.materials.new(name); m.use_nodes=True
    b=m.node_tree.nodes.get('Principled BSDF')
    b.inputs['Base Color'].default_value=(*rgb,1); b.inputs['Roughness'].default_value=rough
    b.inputs['Metallic'].default_value=metal
    b.inputs['Sheen Weight'].default_value=sheen
    b.inputs['Sheen Tint'].default_value=tuple(sheen*(.25+.75*c) for c in rgb)+(1,)
    return m

def make(name,verts,faces,material,colors=None):
    mesh=bpy.data.meshes.new(name); mesh.from_pydata(verts,[],faces)
    for f in mesh.polygons: f.use_smooth=True
    mesh.materials.append(material)
    if colors is not None:
        attr=mesh.color_attributes.new(name='Pigment',type='BYTE_COLOR',domain='POINT')
        rgba=np.column_stack((np.clip(colors,0,1),np.ones(len(colors)))).astype(np.float32)
        attr.data.foreach_set('color',rgba.ravel()); mesh.color_attributes.active_color=attr
        if not material.node_tree.nodes.get('Pigment'):
            tint=material.node_tree.nodes.new('ShaderNodeVertexColor'); tint.name='Pigment'; tint.layer_name='Pigment'
            material.node_tree.links.new(tint.outputs['Color'],material.node_tree.nodes.get('Principled BSDF').inputs['Base Color'])
    obj=bpy.data.objects.new(name,mesh); bpy.context.collection.objects.link(obj)
    return obj

def rings(name, rows, cols, sample, mat):
    verts=[sample(i/rows,j*2*pi/cols) for i in range(rows+1) for j in range(cols)]
    faces=[]
    for i in range(rows):
        for j in range(cols):
            k=i*cols+j; b=i*cols+(j+1)%cols
            faces.append((k,k+cols,b+cols,b))
    return make(name,verts,faces,mat)

def outfit(assign, skin):
    blue=fabric('Atelier | cornflower duchess satin',(.009,.235,.68),.51,0,.10)
    ivory=fabric('Atelier | porcelain cotton',(.93,.91,.87),.57,0,.12)
    silver=fabric('Atelier | polished silver buckle',(.76,.77,.80),.25,.62)
    rose=fabric('Atelier | raspberry belt leather',(.77,.056,.24),.41)
    pale=fabric('Atelier | blue hem binding',(.12,.55,.84),.49)
    
    def skirt(t,a,offset=0):
        # The narrow gathers open into a few deep valleys and wider front panels.
        flow=a+.069*sin(2*a+.4)*(1-t)+.035*sin(5*a-1.3*t)
        wave=.64*cos(8*flow+.94*sin(3*flow))+.29*cos(6*flow-.7)+.13*cos(17*flow+.9)
        narrow=max(0,cos(8*flow+.94*sin(3*flow)-.68))**5
        fold=(.011*(1-t)**3+.044*sin(pi*t*.53)**.78)*(wave-.50*narrow)
        r=.084+.305*t**.84+fold+offset
        z=1.102-.674*t+t*t*(.009*sin(3*a+.6)+.006*sin(8*a-1)+.004*cos(8*flow))
        return (r*cos(a),(.77*r+.004*t)*sin(a)+.007*t,z)
    # Bake the soft occlusion within each fold into the cloth, so it still
    # reads when the skirt turns away from the key light.
    panel=rings('Gored blue skirt',54,256,skirt,blue.copy())
    cloth=panel.data.materials[0]
    cloth.name='Atelier | gathered azure satin'
    tint=cloth.node_tree.nodes.new('ShaderNodeVertexColor')
    tint.layer_name='FoldTint'
    cloth.node_tree.links.new(tint.outputs['Color'],cloth.node_tree.nodes.get('Principled BSDF').inputs['Base Color'])
    attr=panel.data.color_attributes.new(name='FoldTint',type='FLOAT_COLOR',domain='POINT')
    for i,datum in enumerate(attr.data):
        t=(i//256)/54; a=(i%256)*2*pi/256
        x,y,z=panel.data.vertices[i].co
        depth=hypot(x,(y-.007*t)/.77)-(.084+.305*t**.84)
        occlusion=min(1,max(0,.53+depth/(.025+.058*t)))
        light=(.43+.77*occlusion)*(1-.34*exp(-t*25))
        datum.color=(.009*light,.256*light,.76*light,1)
    assign(panel,'Skirt')
    gold=fabric('Atelier | pale gold braid',(.96,.61,.22),.32,.49)
    for edge in [.897,.982]:
        assign(rings('Satin piping',2,304,lambda t,a:skirt(edge+.0032*t,a,.0021),gold),'Skirt')
    assign(rings('Rolled blue edge',2,224,lambda t,a:skirt(.988+.012*t,a,.0017),pale),'Skirt')
    # A continuous ivory band with broad concave edges between the diamonds.
    def lace(t,a):
        lobes=abs(sin(a*12+.18))**.72
        point=.043*(1-lobes)
        return skirt(.956-.014*lobes+(2*t-1)*(.0033+point*.50),a,.0026)
    assign(rings('Ivory harlequin border',4,360,lace,ivory),'Skirt')
    def ruffle(t,a):
        x,y,z=skirt(.995,a)
        frill=.006*sin(29*a+.7*t)+.002*sin(49*a-.4)
        flare=(.009+frill)*t
        return (x+cos(a)*flare,y+sin(a)*flare,z-.032*t-.006*(.5+.5*cos(29*a))*t)
    assign(rings('Pleated ivory petticoat',6,290,ruffle,ivory),'Skirt')

    def neckline(a):
        return 1.351+.009*abs(sin(a))-.077*max(0,1-abs(cos(a))/.72)*max(0,-sin(a))
    def bodice(z,a,offset=0):
        heights=[1.096,1.13,1.17,1.22,1.258,1.30,1.335,1.37]
        rx=np.interp(z,heights,[.093,.094,.105,.122,.136,.141,.147,.136])
        ry=np.interp(z,heights,[.071,.072,.076,.085,.096,.087,.063,.044])
        gathers=(.0015+.0028*exp(-((z-1.127)/.046)**2))*cos(15*a+20*z+1.4*sin(4*a))
        front=max(0,-sin(a))
        # Bias-cut folds are strongest beside the waist and fade over the chest.
        gathers+=.0036*sin(71*(z-1.12)+4*cos(a))*exp(-((z-1.16)/.068)**2)*front
        gathers+=.0040*exp(-((z-(1.248+.048*cos(a)))/.011)**2)*front
        return ((rx+gathers+offset)*cos(a),.005+(ry+gathers+offset)*sin(a),z)
    def upper(t,a):
        return bodice(neckline(a)+(1.105-neckline(a))*t,a)
    def yoke(t,a):
        x,y,z=bodice(neckline(a),a)
        xx=.036*cos(a); yy=.006+.030*sin(a)
        return (xx*(1-t)+x*t,yy*(1-t)+y*t,1.391*(1-t)+z*t+.008*sin(pi*t)*abs(cos(a)))
    def torso(t,a):
        row=t*58
        return yoke(row/18,a) if row<=18 else upper((row-18)/40,a)
    shell=rings('Contoured satin bodice and neckline',58,128,torso,blue)
    assign(shell,'Body')
    def neck(t,a):
        rx=.031+.012*t**2+.009*(1-t)**2
        ry=.026+.009*t**3+.005*(1-t)**3
        return (rx*cos(a),.010+ry*sin(a),1.467-.088*t)
    assign(rings('Neck',22,64,neck,skin),'Head')
    # Fit the rolled collar to the actual curved chest in both front and side
    # view. A strip wraps the back of the neck and meets the two folded points.
    from mathutils.bvhtree import BVHTree
    surfaces=[BVHTree.FromPolygons([v.co for v in o.data.vertices],[f.vertices[:] for f in o.data.polygons]) for o in (shell,)]
    def front(x,z):
        hits=[tree.ray_cast(Vector((x,-.3,z)),Vector((0,1,0)))[0] for tree in surfaces]
        return min((p.y for p in hits if p is not None),default=-.024)
    # Cut the chest opening with continuous edges beneath the collar tips.
    # This avoids stepped boundaries where a diagonal crosses the torso grid.
    zs=[1.282,1.297,1.318,1.34,1.363,1.38,1.391]
    widths=[.001,.020,.039,.055,.053,.043,.034]
    points=[]; polys=[]
    for i in range(49):
        z=zs[0]+(zs[-1]-zs[0])*i/48
        w=np.interp(z,zs,widths)
        for j in range(41):
            x=w*(j/20-1)
            points.append((x,front(x,z)-.0012,z))
            if i and j:
                k=i*41+j;polys.append((k-42,k-41,k,k-1))
    assign(make('Open V neckline',points,polys,skin),'Body')
    def band(t,a):
        x,y,z=yoke(.43*t,a)
        return (x+.004*cos(a),y+.005*sin(a),z+.007*(1-t)+.001)
    points=[];polys=[]
    for i in range(7):
        for j in range(97):
            a=-pi/2+.37+(2*pi-.74)*j/96
            points.append(band(i/6,a))
            if i and j:
                k=i*97+j; polys.append((k-98,k-1,k,k-97))
    assign(make('Ivory neckband',points,polys,ivory),'Body')
    for sign in (-1,1):
        # Lines from the inner fold to the outer seam. The second-to-last
        # station forms the sharp collar point against the blue bodice.
        lines=[(.014,1.397,.032,1.394),(.024,1.378,.064,1.376),
               (.035,1.354,.075,1.360),(.038,1.337,.087,1.338),
               (.031,1.319,.097,1.302),(.026,1.312,.027,1.312)]
        verts=[];faces=[]
        for i in range((len(lines)-1)*6+1):
            k=min(i//6,len(lines)-2); blend=i/6-k
            x0,z0,x1,z1=[a+(b-a)*blend for a,b in zip(lines[k],lines[k+1])]
            for j in range(9):
                t=j/8; x=sign*(x0*(1-t)+x1*t); z=z0*(1-t)+z1*t
                verts.append((x,min(-.022,front(x,z))-.003-.003*sin(pi*t),z))
                if i and j:
                    q=i*9+j; faces.append((q-10,q-1,q,q-9))
        piece=make('Turned ivory collar leaf',verts,faces,ivory)
        solid=piece.modifiers.new('Cotton edge','SOLIDIFY'); solid.thickness=.0012
        bpy.context.view_layer.objects.active=piece; bpy.ops.object.modifier_apply(modifier=solid.name)
        assign(piece,'Body')
    assign(rings('Rose waist sash',6,100,lambda t,a:((.100+.002*sin(pi*t))*cos(a),(.077+.002*sin(pi*t))*sin(a)+.003,1.139-.042*t),rose),'Body')
    def bar(x,z,w,h):
        bpy.ops.mesh.primitive_cube_add(size=1,location=(x,-.079,z))
        obj=bpy.context.object; obj.name='Square silver sash buckle'; obj.dimensions=(w,.006,h)
        bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
        bevel=obj.modifiers.new('Soft metal edge','BEVEL'); bevel.width=.0014;bevel.segments=3
        bpy.ops.object.modifier_apply(modifier=bevel.name);obj.data.materials.append(silver)
        assign(obj,'Body')
    for side in [-1,1]:
        bar(side*.022,1.118,.004,.047); bar(0,1.118+side*.022,.044,.004)
    bar(-.014,1.118,.016,.0028)
    return blue

def coiffure(assign,reference):
    mat=fabric('Coiffure | honey gold silk',(.85,.52,.18),.46,0,.08)
    warm=np.array([.82,.43,.10]); honey=np.array([.37,.145,.038])
    # Recover the illustrated flow of light on the fringe. Feather it into
    # the sculpt's longitudinal pigment at the temples and rear of the head.
    source=bpy.data.images.load(str(reference),check_existing=True)
    iw,ih=source.size
    flat=np.empty(iw*ih*4,dtype=np.float32);source.pixels.foreach_get(flat)
    pixels=flat.reshape(ih,iw,4)[::-1,:,:3]
    def hair_pigment(verts,baked):
        x,y,z=np.array(verts).T
        u=x*820;v=(1.522-z)*820
        px=np.clip(np.rint(496+u*cos(.104)-v*sin(.104)).astype(int),0,iw-1)
        py=np.clip(np.rint(173+u*sin(.104)+v*cos(.104)).astype(int),0,ih-1)
        ref=pixels[py,px]
        gold=np.clip((ref[:,1]/np.maximum(.001,ref[:,2])-1.24)/.49,0,1)
        face=np.clip((-y-.012)/.045,0,1)
        pigment=np.clip(ref,0,1)**1.28*np.array([.89,.84,.77])
        wgt=(.58*face*gold)[:,None]
        return np.array(baked)*(1-wgt)+pigment*wgt
    def lock(name,points,widths,depths):
        pts=[Vector(p) for p in points]; path=[]; ws=[]; ds=[]
        for i in range(len(pts)-1):
            a,b,c,d=pts[max(i-1,0)],pts[i],pts[i+1],pts[min(i+2,len(pts)-1)]
            for j in range(8):
                t=j/8
                path.append(.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t**3))
                blend=t*t*(3-2*t)
                ws.append(widths[i]*(1-blend)+widths[i+1]*blend)
                ds.append(depths[i]*(1-blend)+depths[i+1]*blend)
        path.append(pts[-1]);ws.append(widths[-1]);ds.append(depths[-1])
        verts=[];colors=[];faces=[];prev=None; n=36
        for i,p in enumerate(path):
            t=i/(len(path)-1)
            tangent=(path[min(i+1,len(path)-1)]-path[max(0,i-1)]).normalized()
            outward=Vector((p.x*6,1 if name=="Combed nape" else -1,.26+.58*(p.z-1.56)/.12))
            normal=(outward-tangent*tangent.dot(outward)).normalized()
            width=tangent.cross(normal).normalized()
            if prev is not None and width.dot(prev)<0: width.negate()
            prev=width
            for j in range(n):
                a=2*pi*j/n; u=cos(a); ridge=cos(3.4*pi*u+.35*sin(6*t))
                height=ds[i]*sin(a)*(1+.095*ridge)
                verts.append(tuple(p+width*(u*ws[i])+normal*height))
                lit=.62+.26*(1-u*u)+.19*ridge+.09*exp(-((u+.32)/.19)**2)
                root=.36+.63*min(1,t*5)+.065*sin(4*t)
                colors.append((honey*(1-root)+warm*root)*lit)
                if i:
                    k=i*n+j; q=i*n+(j+1)%n
                    faces.append((k-n,q-n,q,k))
        faces.extend((tuple(reversed(range(n))),tuple(range(len(verts)-n,len(verts)))))
        assign(make(name,verts,faces,mat,hair_pigment(verts,colors)),'Head')
    # The crown joins at the part and sweeps backwards into the chignon.
    # Cover the scalp with a continuous shell beneath the individual locks.
    def cap(t,a):
        front=max(0,-sin(a))
        # The bangs grow out of a full crown. Its front volume backs the
        # swept locks even when viewed edge-on, then tapers to the nape.
        side=abs(cos(a))
        progress=min(1,side/.85)
        progress=progress*progress*(3-2*progress)
        reach=1.96-(.80*(1-progress)+.12*progress)*front
        reach+=.43*max(0,sin(a))**1.35
        p=.012+t*reach
        sweep=2.2*sin(p*1.45)*cos(a)
        fluting=.0027*cos(18*a+sweep)*sin(p)+.0008*cos(41*a+2*sweep)
        fluting-=.014*max(0,sin(a))*max(0,(t-.87)/.13)**2
        temple=.020*sin(p)**2*front*min(1,side*2)
        return ((.111+fluting)*sin(p)*cos(a),.009+(.096+.010*front+temple+fluting)*sin(p)*sin(a),1.555+.126*cos(p))
    crown=fabric('Coiffure | shaded roots',(.58,.30,.078),.46,0,.10)
    crownverts=[cap(i/58,j*2*pi/188) for i in range(59) for j in range(188)]
    crownfaces=[]
    base=[]
    for i in range(59):
        for j in range(188):
            t=i/58; a=j*2*pi/188
            flow=a+.18*sin(t*3.6)*cos(a)
            shade=.79+.17*cos(18*flow)+.08*cos(39*flow-1.2*t)
            shade*=1-.46*max(0,sin(a))*t**4
            base.append(np.array([.65,.325,.085])*shade)
            if i:
                k=i*188+j; nxt=i*188+(j+1)%188
                crownfaces.append((k-188,k,nxt,nxt-188))
    assign(make('Parted crown foundation',crownverts,crownfaces,crown,hair_pigment(crownverts,base)),'Head')
    tie=fabric('Coiffure | rose satin hair tie',(.74,.043,.17),.42,0,.13)
    def ribbon(t,a):
        # An inclined band wraps around the foot of the high knot.
        dx=.047*cos(a); dz=.042*sin(a)
        return (.049+dx,.084-.50*dz+.005*(t-.5),1.643+dz+.005*t)
    assign(rings('Rose chignon ribbon',3,88,ribbon,tie),'Head')
    # Converging swept locks cover the back seam and join the chignon.
    for k in range(-6,7):
        a=pi/2+k*.206
        path=[]
        for j in range(9):
            t=j/8
            angle=a+(pi/2-.48-a)*t**1.52+.08*sin(pi*t)
            x,y,z=cap(.97-.64*t,angle)
            path.append((x*1.008,y*1.023,z+.004*t))
        lock('Combed nape',path,[.001,.008,.012,.014,.013,.012,.011,.006,.0002],
             [.0003,.003,.004,.005,.006,.005,.003,.002,.0002])
    for sign in [-1,1]:
        # Tapered S-curves break the outline and soften the transition to the ear.
        for layer in range(3):
            out=.005*layer
            wave=[(.078,-.053,1.573),(.090+out,-.066,1.539),
                  (.082+out,-.079,1.506),(.080+out,-.072,1.480),
                  (.090+out,-.063,1.458),(.082+out,-.053,1.431),
                  (.069+out,-.055,1.414),(.072+out,-.054,1.393)]
            widths=[.001,.004,.005,.004,.0035,.002,.001,.0001]
            factor=[1,.50,.23][layer]
            lock('Temple spiral',[(sign*x,y+.003*layer,z+.008*layer+.004*sign*sin(i)) for i,(x,y,z) in enumerate(wave)],
                 [w*factor for w in widths],[w*factor*.58 for w in widths])
        for j in range(2):
            # Wisps above the sweeps trail off into fine points beyond the temple.
            path=[(.008,-.072,1.637),(.025,-.091,1.649),(.051,-.100,1.616),
                  (.074,-.101,1.572),(.103,-.083,1.545),(.116,-.064,1.546)]
            widths=[.0002,.0012,.0015,.0015,.0009,.00008]
            lock('Gilded fringe',[(sign*(x+.003*j),y+.004*j,z+.006*j+.006*sin(i*.93+j*1.4)) for i,(x,y,z) in enumerate(path)],widths,widths)
        inner=[(.0003,-.091,1.605),(.008,-.093,1.616),(.024,-.096,1.622),
               (.045,-.095,1.609),(.061,-.099,1.582),(.078,-.094,1.553),
               (.096,-.081,1.531),(.113,-.064,1.535)]
        lock('Curved centre-part wave',[(sign*x,y,z+.003*sign*sin(i*.67)) for i,(x,y,z) in enumerate(inner)],
             [.0004,.006,.010,.012,.013,.014,.009,.0002],[.001,.003,.005,.007,.007,.006,.004,.0002])
        for k in range(4):
            d=k*.005
            pts=[(.005+d,.015+.008*k,1.670+.001*k),(.003+d,-.017+.008*k,1.681-.001*k),(.002+d,-.048+.006*k,1.658+.003*k),
                 (.012+d,-.076+.007*k,1.648+.005*k),
                 (.036+d,-.089+.0055*k,1.635+.004*k),
                 (.057+d,-.093+.006*k,1.603+.004*k),
                 (.077+d,-.087+.008*k,1.562+.006*k),
                 (.096+d*.66,-.072+.011*k,1.538+.009*k),
                 (.114+d*.32,-.048+.014*k,1.540+.011*k)]
            if sign<0: pts=[(x,y-.001,z+.004*sin(i*.62)) for i,(x,y,z) in enumerate(pts)]
            lock('Swept curtain lock',[(sign*x,y,z) for x,y,z in pts],
                 [.001,.007,.008,.009,.013,.015,.015,.010,.00024],
                 [.001,.003,.004,.006,.008,.008,.006,.004,.0003])
        pts=[(.087,-.040,1.580),(.094,-.055,1.548),(.088,-.066,1.508),(.086,-.068,1.477),
             (.093,-.061,1.447),(.102,-.047,1.427),(.097,-.042,1.414)]
        if sign<0: pts=[(x-.003*sin(i),y,z+.009*sin(i*.7)) for i,(x,y,z) in enumerate(pts)]
        lock('Loose face-framing curl',[(sign*x,y,z) for x,y,z in pts],[.004,.008,.008,.006,.004,.002,.0002],[.002,.004,.004,.003,.002,.001,.00015])
