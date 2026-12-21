"""Swept locks, jewellery and hand-laid gold trim for the atelier figure."""
from math import sin, cos, pi
from mathutils import Vector
import numpy as np
from atelier import make, fabric


def cord(name, path, width, material, taper=False, sides=7):
    # Transport a cross section without twisting it as the spline turns.
    verts,faces=[],[]
    path=[Vector(p) for p in path]
    up=Vector((0,1,0))
    for i,p in enumerate(path):
        tangent=(path[min(i+1,len(path)-1)]-path[max(i-1,0)]).normalized()
        if abs(tangent.dot(up))>.98:
            up=tangent.orthogonal()
        side=tangent.cross(up).normalized()
        up=side.cross(tangent).normalized()
        r=width*(.045+.955*sin(pi*i/(len(path)-1))**.65) if taper else width
        for j in range(sides):
            a=2*pi*j/sides
            verts.append(tuple(p+r*(side*cos(a)+up*sin(a))))
            if i:
                k=i*sides+j
                q=i*sides+(j+1)%sides
                faces.append((k-sides,k,q,q-sides))
    return make(name,verts,faces,material)


def finish(assign,bead,gold,pearl,rose,parts):
    sapphire=fabric('Midnight sapphire',(.009,.083,.31),.19,.25)
    # A rosette clasp on the back bow reads clearly from the chase camera.
    for k in range(6):
        a=k*pi/3
        petal=bead('Sash rosette','Bow',(.015*sin(a),.103,1.114+.015*cos(a)),(.008,.006,.013),gold)
        petal.rotation_euler.y=a
    bead('Enamel heart','Bow',(0,.111,1.114),(.012,.007,.012),sapphire)
    bead('Bow pearl','Bow',(0,.117,1.114),(.005,.003,.005),pearl)
    for side in [-1,1]:
        for j in range(3):
            bead('Ear drop','Head',(side*.087,-.006,1.480-.004*j),(.0017,.0016,.0025),gold)
        bead('Pearl pendant','Head',(side*.087,-.006,1.466),(.0045,.0045,.0068),pearl)
        # Drape two fine chains from the sash to the bow.
        for row in range(2):
            path=[]
            for t in np.linspace(0,1,49):
                a=t*pi*.5
                z=1.112-(.036+.018*row)*sin(pi*t)**.84
                r=.099+.65*max(0,1.105-z)
                path.append((side*r*cos(a),.83*r*sin(a),z))
            assign(cord('Draped waist chain',path,.00145,gold),'Body')
    # Tapered, swept hairpins at the bun with enamel petals and gold veins.
    for x,y,z,r in [(.098,.067,1.638,.019),(.077,.132,1.625,.014),(.098,.085,1.618,.011)]:
        normal=Vector((.9,(y-.08)*12,-.15)).normalized()
        u=normal.cross(Vector((0,0,1))).normalized()
        v=u.cross(normal)
        center=Vector((x,y,z))
        for i in range(5):
            a=2*pi*i/5
            axis=u*sin(a)+v*cos(a)
            petal=bead('Enamel primrose','Head',center+axis*r*.55,(r*.27,r*.42,r*.65),rose)
            petal.rotation_euler=axis.to_track_quat('Z','Y').to_euler()
        bead('Flower bezel','Head',center+normal*.005,(.0054,)*3,gold)
        bead('Pearl pollen','Head',center+normal*.009,(.0036,)*3,pearl)
    # A bezel at the collar picks up the same blue stone as the rear sash.
    from mathutils.bvhtree import BVHTree
    bodice=next(o for o in parts['Body'] if 'Contoured satin' in o.name)
    front=BVHTree.FromPolygons([v.co for v in bodice.data.vertices],[p.vertices[:] for p in bodice.data.polygons])
    for j in range(3):
        z=1.270-.036*j
        hit=front.ray_cast(Vector((0,-.25,z)),Vector((0,1,0)))[0]
        r=.009 if j==0 else .004
        bead('Covered button','Body',(0,hit.y-.002,z),(r,.003,r*1.1),gold)
        bead('Button inset','Body',(0,hit.y-.005,z),(.73*r,.003,.85*r),sapphire if j==0 else pearl)
    # Gold cuff buttons with pearl inlays.
    for arm in ('ArmL','ArmR'):
        cuff=next(o for o in parts[arm] if 'glove cuff' in o.name)
        center=sum((v.co for v in cuff.data.vertices),Vector())/len(cuff.data.vertices)
        outer=Vector((-1 if arm=='ArmL' else 1,0,0))
        bead('Cuff bezel',arm,center+outer*.022,(.003,.007,.007),gold)
        bead('Cuff inset',arm,center+outer*.025,(.002,.004,.004),pearl)
    # Embroider eight open arabesques on the actual folded canopy surface.
    canopy=next(o for o in parts['Parasol'] if 'eight folded' in o.name)
    tree=BVHTree.FromPolygons([v.co for v in canopy.data.vertices],[p.vertices[:] for p in canopy.data.polygons])
    for i in range(8):
        for sign in [-1,1]:
            path=[]
            for t in np.linspace(0,1,49):
                a=i*pi/4+sign*(.245*sin(pi*t)**1.2-.042*sin(4*pi*t))
                z=.765+.506*t
                ray=Vector((cos(a),sin(a),0))
                hit=tree.ray_cast(Vector((.48,.10,z))+ray*.19,-ray,.18)[0]
                if hit is not None: path.append(hit+ray*.0017)
            assign(cord('Parasol goldwork',path,.00195,gold),'Parasol')
        a=i*pi/4
        bead('Canopy cabochon','Parasol',(.48+.085*cos(a),.10+.085*sin(a),.761),(.005,.005,.010),gold)
