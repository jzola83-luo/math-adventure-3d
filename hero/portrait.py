"""Sculpt and paint the face in metres using the supplied front and profile studies."""
from math import cos, pi, sin
import bpy
import numpy as np

# Cross sections of the jaw, skull and forehead. Front is Blender -Y.
SECTIONS = np.array([
    (1.425,.002,-.044,.002,.005), (1.429,.017,-.038,.017,.028),
    (1.438,.036,-.025,.037,.056), (1.453,.055,-.010,.056,.068),
    (1.475,.069,-.001,.068,.078), (1.500,.078,.004,.076,.080),
    (1.525,.082,.007,.081,.083), (1.548,.085,.008,.082,.085),
    (1.575,.087,.009,.083,.085), (1.604,.082,.009,.070,.082),
    (1.635,.072,.010,.060,.071), (1.660,.053,.013,.046,.052),
    (1.677,.034,.014,.031,.037), (1.682,.002,.014,.002,.003)
])

def section(z, column):
    # Cubic Hermite interpolation avoids visible rings at the profile controls.
    a=SECTIONS[:,0]; v=SECTIONS[:,column]
    k=np.clip(np.searchsorted(a,z)-1,0,len(a)-2)
    t=np.clip((z-a[k])/(a[k+1]-a[k]),0,1)
    slope=np.gradient(v,a)
    h=a[k+1]-a[k]
    return (2*t**3-3*t*t+1)*v[k]+(t**3-2*t*t+t)*h*slope[k]+(-2*t**3+3*t*t)*v[k+1]+(t**3-t*t)*h*slope[k+1]

def gauss(x,z,dx,dz,wx,wz):
    return np.exp(-((x-dx)/wx)**2-((z-dz)/wz)**2)

def surface(x,z):
    w=section(z,1); axis=section(z,2)
    edge=np.maximum(0,1-(x/w)**2)
    y=axis-section(z,3)*edge**.44
    scale=np.clip(edge*2.4,0,1)
    cheek=gauss(abs(x),z,.043,1.495,.026,.022)
    orbit=gauss(abs(x),z,.040,1.525,.026,.017)
    bridge=gauss(x,z,0,1.508,.009,.026)
    tip=gauss(x,z,0,1.492,.011,.009)
    alae=gauss(abs(x),z,.009,1.489,.005,.004)
    philtrum=gauss(x,z,0,1.479,.006,.008)
    lip=gauss(x,z,0,1.470,.019,.006)+1.15*gauss(x,z,0,1.460,.016,.005)
    seam=gauss(x,z,0,1.465,.019,.0016)
    chin=gauss(x,z,0,1.442,.025,.012)
    return y+scale*(.004*orbit-.006*cheek-.008*bridge-.010*tip-.003*alae+.0015*philtrum-.005*lip+.002*seam-.003*chin)

def build_portrait(reference):
    image=bpy.data.images.load(str(reference),check_existing=True)
    w,h=image.size
    pixels=np.empty(w*h*4,dtype=np.float32)
    image.pixels.foreach_get(pixels)
    rgb=pixels.reshape(h,w,4)[::-1,:,:3]
    def sample(x,z):
        # Undo the small head tilt in the frontal artwork. The neutral mesh
        # and eye line stay level and can be posed freely in the game.
        u=x*820; v=(1.522-z)*820
        px=np.clip(496+u*cos(.104)-v*sin(.104),0,w-1.001)
        py=np.clip(173+u*sin(.104)+v*cos(.104),0,h-1.001)
        i=px.astype(int); j=py.astype(int)
        fu=(px-i)[...,None]; fv=(py-j)[...,None]
        return (rgb[j,i]*(1-fu)+rgb[j,i+1]*fu)*(1-fv)+(rgb[j+1,i]*(1-fu)+rgb[j+1,i+1]*fu)*fv

    def painted(name,verts,faces,colors,roughness):
        mesh=bpy.data.meshes.new(name)
        mesh.from_pydata(verts.tolist(),[],faces)
        mesh.polygons.foreach_set('use_smooth',np.ones(len(mesh.polygons),dtype=bool))
        attr=mesh.color_attributes.new(name='Pigment',type='BYTE_COLOR',domain='POINT')
        rgba=np.column_stack([np.clip(colors,0,1),np.ones(len(colors))]).astype(np.float32)
        attr.data.foreach_set('color',rgba.ravel())
        mesh.color_attributes.active_color=attr
        material=bpy.data.materials.new(name)
        material.use_nodes=True
        bsdf=material.node_tree.nodes.get('Principled BSDF')
        bsdf.inputs['Roughness'].default_value=roughness
        bsdf.inputs['Specular IOR Level'].default_value=.25
        tint=material.node_tree.nodes.new('ShaderNodeVertexColor'); tint.layer_name='Pigment'
        material.node_tree.links.new(tint.outputs['Color'],bsdf.inputs['Base Color'])
        mesh.materials.append(material)
        obj=bpy.data.objects.new(name,mesh); bpy.context.collection.objects.link(obj)
        return obj

    # Keep small eye and lip markings across a rotating surface. Samples are
    # denser on the cheeks and face than on the back of the cranium.
    angles=np.concatenate([np.linspace(-pi,-1.20,20,endpoint=False),np.linspace(-1.20,1.20,164,endpoint=False),np.linspace(1.20,pi,20,endpoint=False)])
    heights=np.concatenate([np.linspace(1.425,1.452,16,endpoint=False),np.linspace(1.452,1.558,105,endpoint=False),np.linspace(1.558,1.683,39)])
    a,z=np.meshgrid(angles,heights)
    a=a.ravel(); z=z.ravel()
    x=section(z,1)*np.sin(a); front=np.cos(a)
    y=np.where(front>=0,surface(x,z),section(z,2)-section(z,4)*front)
    color=sample(x,z)
    # Only carry facial pigment onto skin. Hair, studio backdrop and the
    # shadow beneath the chin fall outside the paintable facial region.
    u=abs(x)*820; v=(1.522-z)*820
    neutral=np.array([.83,.49,.365])
    warmth=gauss(abs(x),z,.045,1.496,.025,.015)+.42*gauss(x,z,0,1.493,.013,.009)
    base=neutral+(np.array([.87,.37,.31])-neutral)*(.69*warmth[:,None])
    eyes=.46*np.exp(-((u-31)/23)**6-((v+.7)/14.0)**6)
    lips=np.exp(-(u/19.5)**6-((v-48)/9.1)**4)
    nose=np.exp(-(u/13)**4-((v-28)/8.1)**4)
    blush=.23*np.exp(-((u-40)/19)**2-((v-19)/10)**2)
    weight=np.maximum.reduce([eyes,lips,nose*.77,blush])*np.clip(front*4,0,1)
    color=np.clip(color,0,1)**1.13*np.array([.96,.84,.81])
    color[:,1]*=1-.25*lips
    color[:,2]*=1-.12*lips
    pigment=base*(1-weight[:,None])+color*weight[:,None]
    # The lip line lifts at the corners, with two shallow peaks at the bow.
    span=np.clip(1-(u/17.7)**2,0,1)
    seam=48.1-2.75*(1-span)
    upper=seam-span*(1.1+2.1*np.exp(-((u-5.5)/4.6)**2))
    lower=seam+4.0*span
    edge=np.minimum(v-upper,lower-v)
    lip_mask=(np.clip(edge+.48,0,1)*np.clip(17.7-u,0,1)*np.clip(front*4,0,1))[:,None]
    lower_glow=np.exp(-((v-seam-2.2)/1.3)**2-(u/9)**2)
    tint=np.column_stack([.65+.15*lower_glow,.14+.10*lower_glow,.15+.07*lower_glow])
    line=np.exp(-((v-seam)/.72)**2)*.56
    tint=tint*(1-line[:,None])+np.array([.36,.067,.068])*line[:,None]
    pigment=pigment*(1-lip_mask*.82)+tint*lip_mask*.82
    # Shape the temples and soften the planes between brow, cheek and nose.
    socket=gauss(abs(x),z,.040,1.535,.026,.008)
    shade=gauss(abs(x),z,.068,1.542,.016,.036)
    pigment*=1-(.20*socket+.15*shade)[:,None]
    pigment+=(gauss(x,z,0,1.493,.003,.002)*.14)[:,None]
    skull_z=z-.029*np.clip((z-1.599)/.082,0,1)**1.3
    smile=np.clip(front*3,0,1)*gauss(abs(x),z,.020,1.465,.013,.010)
    skull_z+=.0029*smile
    verts=np.column_stack([x,y,skull_z])
    n=len(angles)
    faces=[(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j) for i in range(len(heights)-1) for j in range(n)]
    faces+=[tuple(range(n-1,-1,-1)),tuple(range(len(verts)-n,len(verts)))]
    parts=[painted('Portrait | cheek and lip pigment',verts,faces,pigment,.53)]
    for sign in [-1,1]:
        # Each almond-shaped cornea has a physical lid-to-lid dome. Iris
        # pigment is registered to the dome and remains coherent in profile.
        t,vv=np.meshgrid(np.linspace(0,1,81),np.linspace(0,1,27))
        t=t.ravel(); vv=vv.ravel()
        u=sign*(14.6+33.9*t); arc=np.maximum(0,np.sin(pi*t))
        mid=4.1-8.4*t
        top=mid-9.1*arc**.74
        bottom=mid+8.2*arc**.73
        v=top+(bottom-top)*vv
        x=u/820; z=1.522-v/820
        depth=.00025+.0024*arc**.8*np.sin(pi*vv)
        eye=np.column_stack([x,surface(x,z)-depth,z])
        faces=[(i*81+j,i*81+j+1,(i+1)*81+j+1,(i+1)*81+j) for i in range(26) for j in range(80)]
        if sign>0: faces=[f[::-1] for f in faces]
        socket_shadow=.81+.16*np.sin(pi*vv*.86)
        pigment=socket_shadow[:,None]*np.array([.91,.85,.79])
        # Paint each limbal ring, pupil and radial iris fibre at mesh resolution.
        # The almond border clips the iris beneath the physical upper eyelid.
        dx=(u-sign*30.4)/10.1; dy=(v+1.35)/10.7
        radius=np.hypot(dx,dy); theta=np.arctan2(dy,dx)
        lower=np.clip(.48+.50*dy,0,1)[:,None]
        iris=(1-lower)*np.array([.012,.067,.175])+lower*np.array([.040,.235,.55])
        iris*= (1+.11*np.sin(34*theta+8*radius)+.08*np.cos(19*theta-6*radius))[:,None]
        boundary=np.clip((radius-.82)/.17,0,1)[:,None]
        iris=iris*(1-boundary)+np.array([.014,.037,.085])*boundary
        pupil=np.clip((.47-radius)/.075,0,1)[:,None]
        iris=iris*(1-pupil)+np.array([.006,.012,.029])*pupil
        glint=np.exp(-((dx+.27)/.165)**4-((dy+.37)/.174)**4)[:,None]
        secondary=.87*np.exp(-((dx-.44)/.090)**2-((dy-.42)/.093)**2)[:,None]
        glint=np.maximum(glint,secondary)
        iris=iris*(1-glint)+np.array([.98,.99,1])*glint
        mask=np.clip((1.03-radius)/.065,0,1)[:,None]
        pigment=pigment*(1-mask)+iris*mask
        parts.append(painted('Portrait | glazed blue eye',eye,faces,pigment,.38))
        # Give the lids a tapered lash line that stays sharp at portrait scale.
        cols=71; t,q=np.meshgrid(np.linspace(0,1,cols),np.linspace(0,1,4))
        t=t.ravel();q=q.ravel(); u=14.6+37.0*t
        v=4.1-8.4*np.minimum(t/.915,1)-9.1*np.maximum(0,np.sin(pi*np.minimum(t/.915,1)))**.74
        v-=np.maximum(0,(t-.915)/.085)*2.3
        thick=.23+1.85*np.sin(pi*t*.84)**.75
        thick*=np.clip((1-t)*17,0,1)
        x=sign*u/820; z=1.522-(v-q*thick)/820
        strip=np.column_stack([x,surface(x,z)-.00068,z])
        faces=[(j+i*cols,j+1+i*cols,j+1+(i+1)*cols,j+(i+1)*cols) for i in range(3) for j in range(cols-1)]
        shade=np.tile([.043,.016,.020],(len(x),1))
        parts.append(painted('Portrait | velvet lashes',strip,faces,shade,.65))
        # Short curved lash fans follow the outer third of the upper lid.
        fans=[];indices=[]
        for j in range(8):
            f=.43+j*.070
            length=.0023+.0039*(j/7)**1.5
            for k in range(7):
                q=k/6
                for edge in (-1,1):
                    a=f+.011*edge*(1-q)
                    xx=sign*(14.6+33.9*a)/820
                    zz=1.522-(4.1-8.4*a-9.1*sin(pi*a)**.74)/820
                    yy=float(surface(xx,zz))-.0007
                    fans.append((xx+sign*q*length*(.28+.76*f),yy-.0016*q,zz+length*(.48*q+.52*q*q)))
                if k:
                    i=len(fans)-1
                    indices.append((i-3,i-2,i,i-1))
        parts.append(painted('Portrait | lash fans',np.array(fans),indices,np.tile([.036,.013,.020],(len(fans),1)),.67))
    # Paint onto a separate curved brow ribbon so the aimed expression poses
    # the two tails and inner corners without dragging the eye socket.
    vertices=[]; colors=[]; faces=[]
    for sign in [-1,1]:
        t,vv=np.meshgrid(np.linspace(0,1,51),np.linspace(0,1,9)); t=t.ravel(); vv=vv.ravel()
        u=13+36*t
        upper=-20.2-7.8*np.sin(t*pi*.61)
        thickness=(1-t)**.70*(2.4+2*np.sin(pi*t))*np.clip(.30+t*7,0,1)
        v=upper+(vv-.47)*thickness
        x=sign*u/820; z=1.522-v/820
        start=len(vertices)
        vertices.extend(np.column_stack([x,surface(x,z)-.00075,z]))
        edge=np.sin(pi*vv)**.6*np.clip(.45+t*3,0,1)
        c=np.array([.55,.31,.18])*(1-edge[:,None])+np.array([.30,.132,.064])*edge[:,None]
        colors.extend(c)
        for i in range(8):
            for j in range(50):
                k=start+51*i+j; face=(k,k+1,k+52,k+51)
                faces.append(face[::-1] if sign>0 else face)
    parts.append(painted('Brows v2 | soft chestnut arch',np.array(vertices),faces,np.array(colors),.66))
    return parts
