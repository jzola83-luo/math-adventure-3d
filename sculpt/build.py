"""Rebuild the editable Celestial Orchid or Blackwood portrait in Blender background mode.
Coordinates are millimetres at the head pivot, +Y up and +Z forward.
"""
import bpy, math, os, random
from math import sin,cos,pi,exp,sqrt,hypot
from mathutils import Vector
from pathlib import Path
root=Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
import sys
frost='frost' in sys.argv
vamp='evangeline' in sys.argv
captain='alistair' in sys.argv
pilot='edmund' in sys.argv
male=pilot or captain or 'lucien' in sys.argv
hero='Frost' if frost else 'Edmund' if pilot else 'Evangeline' if vamp else 'Alistair' if captain else 'Lucien' if male else 'Seraphina'
random.seed(31)
def material(name,col,rough=.52,metal=0):
 m=bpy.data.materials.new(name);m.use_nodes=True;m.use_backface_culling=False
 b=m.node_tree.nodes.get('Principled BSDF')
 b.inputs['Base Color'].default_value=(*col,1);b.inputs['Roughness'].default_value=rough;b.inputs['Metallic'].default_value=metal
 return m
def mapped(m,img):
 n=m.node_tree.nodes.new('ShaderNodeTexImage');n.image=img;n.location=(-430,250)
 m.node_tree.links.new(n.outputs['Color'],m.node_tree.nodes.get('Principled BSDF').inputs['Base Color'])
def coords(p):
 x,y,z=p;return (x*.001,-z*.001,y*.001)
def mesh(name,vertices,faces,mat,uv=None,keys=None):
 me=bpy.data.meshes.new(name);me.from_pydata([coords(p) for p in vertices],[],faces);me.update()
 ob=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(ob);me.materials.append(mat)
 for f in me.polygons:f.use_smooth=True
 if uv:
  layer=me.uv_layers.new()
  for loop in me.loops:layer.data[loop.index].uv=uv[loop.vertex_index]
 if keys:
  ob.shape_key_add(name='Basis')
  for key,fn in keys.items():
   k=ob.shape_key_add(name=key);k.value=0
   for i,p in enumerate(vertices):k.data[i].co=coords(fn(*p))
 return ob
def grid(n,m,off=0):
 return [(i,i+1,i+n+2,i+n+1) for j in range(m) for i in range(off+j*(n+1),off+j*(n+1)+n)]
def spot(x,y):return exp(-x*x-y*y)
def sat(x):return min(1,max(0,x))
def smooth(x):
 t=sat(x);return t*t*(3-2*t)
def spline(a,t):
 n=len(a)-1;q=sat(t)*n;i=min(int(q),n-1);u=q-i
 A,B,C,D=a[max(0,i-1)],a[i],a[i+1],a[min(n,i+2)]
 return B+.5*u*(C-A+u*(2*A-5*B+4*C-D+u*(3*(B-C)+D-A)))
photo=bpy.data.images.load(str(root/('edmund.png' if pilot else 'alistair.png' if captain else 'lucien.png' if male else 'complexion.png')));photo.pack()
# The selected portraits supply colour on a continuous mesh, with separate
# landmarks for the eyes, nose, lips and chin. Hair uses its own strand UVs.
face_map=photo
if not male:
 face_map=bpy.data.images.load(str(root.parent/'concepts'/'faces'/(hero.lower()+'.png')))
 face_map.pack()
skin=material(hero+' • complexion',(1,1,1),.67);mapped(skin,face_map)
eye=material(hero+' • corneal glaze',(1,1,1),.28);mapped(eye,face_map)
hair=material('Raven' if male else 'Moon silk',(1,1,1),.63 if male else .42);mapped(hair,photo)
if vamp:
 hair=material('Obsidian waves',(.018,.009,.015),.34)
if frost:
 hair=material('Glacier plaits',(.49,.56,.68),.43,.13)
 pearl=material('Blue spinel',(.06,.44,.86),.2,.22)
lashes=material('Kohl',(.027,.009,.013))
pearl=material('Seed pearls',(.95,.83,.74),.22,.21)
gold=material('Gilt',(.94,.55,.24),.27,.69)
# Horizontal sections, chin to crown. Each describes half-width, facial plane and occiput.
sections=[(54.4,1,49,48),(56,13,58,31),(62,25,65,6),(72,40,68,-20),(83,51,67,-43),(97,60,69,-62),(113,66,70,-76),(130,72,72,-88),(145,76,73,-95),(160,76,74,-99),(180,77,77,-101),(200,78,78,-100),(222,76,74,-94),(242,70,64,-84),(260,56,48,-70),(273,34,25,-49),(280,1,-11,-12)]
if male:
 sections=[(54.4,1,53,52),(56,19,66,29),(62,32,71,8),(72,46,72,-23),(83,60,69,-46),(97,68,70,-67),(113,70,71,-81),(130,73,72,-90),(145,77,74,-98),(160,78,75,-102),(180,79,79,-103),(200,80,79,-101),(222,77,73,-94),(242,70,63,-84),(260,57,48,-70),(273,34,25,-49),(280,1,-11,-12)]
if captain:
 sections=[(y,w*(1.09 if y<=112 else 1.035),f+(4 if y<94 else 0),b) for y,w,f,b in sections]
if vamp:
 sections=[(54.4,1,49,48),(56,17,59,32),(62,31,66,7),(72,45,69,-20),(83,54,68,-43),(97,61,69,-62)]+sections[6:]
 pearl=material('Garnet',(.58,.004,.036),.2,.22)
 gold=material('Sterling',(.62,.57,.66),.27,.7)
if frost:
 sections=[(54.4,1,53,52),(56,16,61,33),(62,28,68,5),(72,40,71,-21),(83,51,70,-45),(97,62,70,-65),(113,69,70,-77),(130,76,72,-88),(145,78,74,-95)]+sections[9:]
 gold=material('Rime silver',(.64,.74,.89),.28,.68)
elif vamp:
 sections=[(54.4,1,52,51),(56,11,61,31),(62,21,67,6),(72,37,69,-20),(83,47,67,-43),(97,56,67,-62),(113,60,68,-76),(130,71,72,-88),(145,75,73,-95)]+sections[9:]
elif not male:
 sections=[(y,w*(1+.043*spot((y-109)/26,0)),f,b) for y,w,f,b in sections]
def section(y):
 i=next((j for j in range(len(sections)-1) if y<=sections[j+1][0]),len(sections)-2)
 return [spline(row,(i+(y-sections[i][0])/(sections[i+1][0]-sections[i][0]))/(len(sections)-1)) for row in list(zip(*sections))[1:]]
def relief(x,y):
 a=abs(x);dx=a-36
 if male:
  # Supraorbital arch, zygoma, hollow below the cheekbone and masseter.
  d=4.1*spot((a-49)/18,(y-139)/12)-3.5*spot((a-54)/14,(y-119)/16)+3*spot((a-61)/11,(y-98)/11)
  d+=5*spot(dx/28,(y-171-dx*.13)/7)-7*spot(dx/25,(y-159)/12)+5*spot(dx/17,(y-159)/7)
  d+=16*spot(x/11,(y-145)/29)+12*spot(x/11,(y-121)/8)+4*spot(x/5,(y-115)/5)
  d+=6*spot((a-12)/5,(y-118)/5)-3*spot((a-9)/3,(y-117)/2)+1.2*spot((a-3)/2,(y-108)/6)
  lip=y-94.8+.0017*x*x
  d+=3*spot(x/27,(y-95)/15)+3*spot(x/19,(lip-3)/3.5)+3.6*spot(x/19,(lip+4)/3.8)
  d-=1.15*spot(x/24,lip/1.15)+2*spot((a-26)/5,(y-94)/4)+2.5*spot(x/20,(y-82)/4)
  return d
 # Malar pad, brow ridge, temples, orbit and lid folds
 d=4*spot((a-46)/19,(y-134)/15)-3*spot((a-70)/9,(y-168)/19)
 d+=3*spot(dx/25,(y-178)/8)-7*spot(dx/24,(y-160)/14)
 d+=5*spot(dx/17,(y-159)/9)-1.3*spot(dx/16,(y-170+dx*dx*.018)/2)
 if vamp:d+=1.65*spot((a-50)/14,(y-139)/11)-1*spot((a-53)/11,(y-115)/13)
 if frost:
  d+=5*spot((a-51)/18,(y-141)/13)+6*spot((a-15)/7,(y-117)/6)-4*spot(a/10,(y-141)/19)
  d+=2.5*spot(a/22,(y-93)/11)+3*spot((a-12)/13,(y-85)/5)
 elif vamp:
  d+=1.1*spot(a/7,(y-136)/25)-.6*spot((a-46)/15,(y-109)/13)+3*spot(dx/23,(y-174-.22*dx)/6)
 else:
  d+=2*spot((a-41)/19,(y-122)/20)-3*spot(a/10,(y-141)/23)
 # Bridge, tip, alae, nostrils, columella and philtrum
 d+=12*spot(x/10,(y-142)/24)+13*spot(x/10,(y-120)/8)+3*spot(x/4,(y-113)/5)
 d+=6*spot((a-11)/5,(y-116)/5)-3*spot((a-8)/3,(y-113)/2)
 d+=1.3*spot((a-3)/2,(y-106)/6)
 # Cupid bow and the lower vermilion roll
 lip=y-93-(.0005 if frost else .0038)*x*x
 d+=3*spot(x/26,(y-96)/15)+3.2*spot(x/18,(lip-3-.8*sin(a*.46))/3)+2.85*spot(x/16,(lip+4)/3.7)
 d-=0.85*spot(x/22,lip/1.05)+2.5*spot((a-27)/5,(y-97)/4)+2*spot(x/17,(y-81)/4)
 return d
def front(x,y):
 w,f,b=section(y);c=sqrt(max(0,1-(x/w)**2))
 return (f+b)/2+(f-b)/2*c**.79+relief(x,y)*smooth(c*2)
def uv(x,y):
 # Keep the projected albedo inside the jaw silhouette at grazing angles.
 if captain:return (627+5.25*x)/1254,1-max(16,442+(159-y)*6.48+max(0,94-y)*2.1)/1254
 if pilot:return (627+5.42*x)/1254,1-max(18,485+(159-y)*5.95+max(0,92-y)*1.55)/1254
 if male:return (627+5.61*x)/1254,1-max(19,1194-6.69*(y-55))/1254
 # Pixel landmarks in Vale A, Evangeline A and Duchess C.
 if frost:
  cx=405; heights=[944,855,793,680,635,579]; widths=[1.64,2.70,2.53,2.25,2.18,1.82]
 elif vamp:
  cx=390; heights=[408,343,298,181,144,67]; widths=[1.35,2.20,2.14,2.1,2.04,1.48]
 else:
  cx=405; heights=[416,343,296,194,145,55]; widths=[1.67,2.54,2.19,2.29,2.23,1.71]
 levels=[55,93,117,159,180,225]
 i=next((j for j in range(5) if y<levels[j+1]),4)
 t=sat((y-levels[i])/(levels[i+1]-levels[i]))
 py=heights[i]*(1-t)+heights[i+1]*t
 scale=widths[i]*(1-t)+widths[i+1]*t
 limit=66-13*smooth((y-183)/32)
 if vamp or frost:
  # Compress the temple UVs towards the cheek before they meet the framing hair.
  edge=(32 if vamp else 43)+(26 if vamp else 22)*smooth((y-99)/52)
  limit=min(limit,edge)
  if abs(x)>limit-7:x=math.copysign(limit-7+7*math.tanh((abs(x)-limit+7)/7),x)
 u=min(abs(x),limit)-.35*max(0,abs(x)-limit)
 return (cx+math.copysign(u*scale,x))/1536,1-py/1024
def blink(x,y,z):
 if z<24 or not 136<y<181:return x,y,z
 u=(abs(x)-36)/19
 fall=smooth((1.31-abs(u))/.4)
 line=158.7+.9*u*u+.9*u if male else 154+3*u*u+1.6*u
 delta=y-line
 k=fall*(1-smooth((delta-12)/max(1,180-line-12)) if delta>0 else 1-smooth((-delta-3)/12))
 if male:
  k=fall*(1-smooth((delta-5.4)/3.5) if delta>0 else 1-smooth((-delta-6.8)/9))
 return x,y-.993*delta*k,z-1.2*k*spot(u,delta/10)
def smile(x,y,z):
 k=spot((abs(x)-25)/13,(y-96)/9) if z>26 else 0
 return x+math.copysign(2*k,x),y+2.7*k,z-.85*k
def focus(x,y,z):
 k=spot((abs(x)-19)/18,(y-176)/8) if z>26 else 0
 return x,y-3.3*k,z+.7*k
V=[];U=[];F=[];N=128
rows=[54.4,55,56,57,58,60,62,64,66,68,70,72,74,76]+list(range(78,181))+list(range(182,247,2))+list(range(248,281,4))
for y in rows:
 w,f,b=section(y)
 for i in range(N+1):
  a=(i/N-.5)*pi;x=w*sin(a);z=front(x,y)
  # Round out the eye aperture and give the upper lid more space.
  orbit=spot((abs(x)-36)/21,(y-159)/14)
  V.append((x+.072*(x-math.copysign(36,x))*orbit,min(y,248) if captain and y>248 else y+(.16 if male else .045 if vamp else .12 if frost else .23)*(y-159)*orbit,z))
  # Fold outermost UVs back onto the temple and cheek instead of the backdrop.
  lim=min(w*.91,69)
  xx=x-math.copysign(max(0,abs(x)-lim)*1.19,x)
  if vamp or frost:
   # Past the zygomatic arch, sample an unshadowed cheek patch instead
   # of stretching the portrait's outer eye shadow onto the jaw and ears.
   k=smooth((abs(x)/w-.79)/.204)*smooth((160-y)/20)
   xx=xx*(1-k)+math.copysign(39*k,x)
   U.append(uv(xx,min(y,248)*(1-k)+132*k))
  elif captain and y<143:
   k=smooth((abs(x)/w-.70)/.30)*smooth((143-y)/18)
   xx+=math.copysign((69-abs(xx))*k*.89,x)
   U.append(uv(xx,y+k*(100-y)*.83))
  else:U.append(uv(xx,min(y,248)))
F=grid(N,len(rows)-1)
# Wrap the rear skull with perimeter UVs behind the ears.
start=len(V)
for y in rows:
 w,f,b=section(y)
 for i in range(41):
  a=pi*(.5+i/40);V.append((w*sin(a),min(y,248) if captain else y,(f+b)/2+(f-b)*cos(a)/2));edge=w-max(0,w-min(w*.91,69))*1.19
  fade=smooth(min(i,40-i)/7)
  if vamp or frost:
   U.append(uv(math.copysign(39,20-i),132))
  elif captain and y<143:
   fade=smooth(min(i,40-i)/12)
   U.append(uv((66-14*fade)*max(-1,min(1,(20-i)/5)),100+9*fade))
  else:U.append(uv((edge*(1-fade)+fade*54)*max(-1,min(1,(20-i)/7)),min(y,248)*(1-fade)+fade*127))
# Join the temple loops for continuous normals along the cheek.
def join(j):
 row,col=divmod(j-start,41)
 if col==0:return row*(N+1)+N
 if col==40:return row*(N+1)
 return j
F.extend(tuple(join(j) for j in quad) for quad in grid(40,len(rows)-1,start))
active=sorted({j for quad in F for j in quad})
indices={j:i for i,j in enumerate(active)}
V=[V[j] for j in active];U=[U[j] for j in active]
F=[tuple(indices[j] for j in quad) for quad in F]
face=mesh(hero+' | continuous head',V,F,skin,U,{'Blink':blink,('Smirk' if male else 'Smile'):smile,'Focus':focus})
face.data.materials.append(eye)
for poly in face.data.polygons:
 x,z,y=[q*1000 for q in poly.center]
 if z<-30 and ((abs(x)-36)/(7.1 if vamp or frost else 16.8))**2+((y-159)/5.9)**2<1:poly.material_index=1
def ball(name,pos,r,mat,tex=None):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=14,location=coords(pos))
 ob=bpy.context.object;ob.name=name;ob.scale=(r[0]*.001,r[2]*.001,r[1]*.001);ob.data.materials.append(mat)
 for p in ob.data.polygons:p.use_smooth=True
 if tex:
  for loop in ob.data.loops:
   v=ob.data.vertices[loop.vertex_index].co
   ob.data.uv_layers.active.data[loop.index].uv=tex(v.x,v.z)
 return ob
for s in (-1,1):
 if male:
  # A cupped concha, raised helix and soft lobe on each side.
  ev=[];eu=[]
  for j in range(19):
   r=j/18
   for i in range(41):
    a=s*i*pi/20
    u=r*cos(a);v=r*sin(a)
    depth=3*spot((r-.82)/.15,0)-4*spot(u/.47,(v-.05)/.48)+2*spot((r-.5)/.13,(v-.24)/.59)
    ev.append((s*(80+8*u+4*v+depth*.79),143+22*v,4-12*u+depth*.63))
    eu.append(((627+s*(469+30*u))/1254,1-(593-96*v)/1254))
  mesh('Sculpted pinna',ev,grid(40,18),skin,eu)
  ball('Lobe',(s*75,142,3),(8,20,10),skin,lambda x,y:uv(s*85+2*x,148+8*y))
  continue
 ball('Auricle',(s*76,143,4),(12,23,10),skin,lambda x,y:uv(s*51+4*x,132+7*y))
 ball('Stud',(s*79,125,12),(3,3,3),gold)
 ball('Pearl drop',(s*79,116,12),(3.2,5.8,3.2),pearl)
# One material batch per movable section. Parallel transported strand cross-sections.
def begin():
 global V,F,U
 V=[];F=[];U=[]
def strand(points,r,n=30,m=8,flat=.72,taper=True):
 off=len(V);path=list(map(Vector,points));seed=random.uniform(.32,.54)
 B=None
 for j in range(n+1):
  t=j/n;p=spline(path,t);D=(spline(path,t+.001)-spline(path,t-.001)).normalized()
  if B is None:B=D.orthogonal().normalized()
  B=(B-B.dot(D)*D).normalized();C=D.cross(B)
  w=r*((.65+.35*sin(pi*t))*(1-t**3) if taper else 1)
  for i in range(m+1):
   a=i*2*pi/m
   V.append(tuple(p+w*(B*cos(a)+C*flat*sin(a))))
   U.append((seed+.075*i/m+.022*t,.993-.038*t if male else .989-.086*t))
 F.extend(grid(m,n,off))
begin()
for s in (-1,1):
 for j in range(19):
  t=j/18;x=s*(21+35*t);y=154+5*t+8*sin(pi*t)**.7;z=front(x,y);y+=.235*(y-159)*spot((abs(x)-36)/21,(y-159)/14)
  if male:
   y=156+2*t+5.8*sin(pi*t)**.8;z=front(x,y)
   strand([(x,y,z-.3),(x+s*.6,y+.6,z+1),(x+s*1.7,y+1.1+t,z+2.4)],.31,4,4)
   continue
  if vamp or frost:y=155+6*t+5.3*sin(pi*t)**.85;z=front(x,y)
  strand([(x,y,z-.3),(x+s*1.2,y+.7,z+2),(x+s*(1+4*t),y+2+3*t,z+4)],.34+.23*t,6,5)
mesh('Lash fringe',V,F,lashes,keys={'Blink':blink})
if captain:
 navy=material('Midnight felt',(.014,.019,.037),.68)
 lacquer=material('Patent leather',(.014,.01,.015),.22)
 ball('Chestnut waves',(0,179,-43),(86,77,78),hair,lambda x,y:(.4+.17*x,.973+.019*y))
 begin()
 for j in range(35):
  a=(j/34-.5)*3.88;s=sin(a);c=-cos(a);h=84+112*(a/2.155)**2+11*cos(4*j)
  strand([(s*72,223,c*73-15),(s*84,199,c*91-14),(s*91,174,c*100-15),(s*86+9*sin(a*3),h+14,c*87-19),(s*100,h,c*99-17),(s*102,h+10,c*93-26)],14,23,7,.78)
 for s in (-1,1):
  for j in range(7):
   strand([(s*54,216,56),(s*77,194,42),(s*80,170+j,22),(s*91,176+4*j,34),(s*94,190+3*j,27)],6,18,6)
 mesh('Temple curls',V,F,hair,U)
 def capband(name,rings,mat):
  pts=[]
  for y,r,d,tilt in rings:
   for i in range(65):
    a=i*pi/32;pts.append((r*sin(a),y+tilt*cos(a),d*cos(a)-6))
  mesh(name,pts,grid(64,len(rings)-1),mat)
 capband('Officer crown',[(197,86,103,6),(202,91,109,5),(226,95,110,8),(241,113,124,13),(257,119,127,16),(262,114,124,15),(270,82,98,10),(278,.01,.01,0)],navy)
 capband('Peak binding',[(198,90,108,6),(210,96,111,6)],lacquer)
 for y in [208,212,259]:
  r,d,h=(118,127,16) if y==259 else (97,113,6)
  capband('Gold piping',[(y,r,d,h),(y+1.7,r,d,h)],gold)
 pts=[]
 for j in range(9):
  t=j/8
  for i in range(49):
   a=(i/48-.5)*2.7;pts.append((92*sin(a),202+6*cos(a)-13*t*cos(a),-6+(108+36*t)*cos(a)))
 mesh('Visor',pts,grid(48,8),lacquer)
 begin()
 for j in range(20):
  a=j*pi/10;r=24 if j%2 else 31
  strand([(9*sin(a),237+9*cos(a),117),(16*sin(a),237+16*cos(a),118+5*cos(a)),(r*sin(a),237+r*cos(a),118+9*cos(a))],2,7,5)
 mesh('Sunburst',V,F,gold)
 ball('Sun',(0,237,119),(13,13,5),gold)
 ball('Enamel',(0,237,124),(8,8,3),navy)
 ball('Star',(0,237,127),(4,4,2),gold)
elif male:
 def raven(x,y):return (.5+.14*x,.971+.021*y)
 ball('Crown',(0,229,-11),(86,63,88),hair,raven)
 ball('Occipital volume',(0,182,-46),(87,99,77),hair,raven)
 ball('Nape',(0,148,-63),(69,70,53),hair,raven)
 begin()
 # Staggered layers sweep from the temples to the nape.
 for j in range(29):
  a=(j/28-.5)*3.25;s=sin(a);c=-cos(a);h=70+85*abs(s)**5+13*cos(j*3.7)
  strand([(0,282,-23),(s*65,270,c*69-30),(s*87,216,c*92-29),(s*82+10*cos(3*a),166,c*91-28),(s*79-13*cos(4*a),h+28,c*81-36),(s*92+8*sin(j),h+8,c*95-18),(s*99+16*cos(j),h+18,c*104-21)],17,30,8,.85)
 for s in [-1,1]:
  for j in range(10):
   t=j/9;h=10*sin(2*j)
   strand([(s*26,253,-24),(s*74,235+h,22-56*t),(s*86,212-34*t,23-66*t),(s*94,191-48*t,-11-59*t),(s*90,196-64*t,-51-52*t),(s*76,211-60*t,-69-42*t)],13,27,8)
  for j in range(4):
   strand([(s*63,215,31),(s*79,184,34),(s*(73+j),166,36),(s*76,148+3*j,28),(s*71,143+3*j,32)],6-j,26,7)
 # Offset rows overlap to break up the rear silhouette.
 for j in range(21):
  a=(j/20-.5)*2.9;h=126+19*sin(j*1.9)+24*abs(a);wave=cos(2*a+.4)
  pts=[]
  for b,y,r in [(a,276,38),(a+.23*wave,250,79),(a+.19*wave,220+12*sin(j),103),(a-.13*wave,182,106),(a-.18*wave,h,95),(a+.04,h-12,103),(a+.17*wave,h-1,105)]:
   pts.append((sin(b)*r,y,-cos(b)*r-27))
  strand(pts,13+3*cos(j),28,7,.84)
 mesh('Nape and temple waves',V,F,hair,U)
 begin()
 for j in range(8):
  t=j/7
  strand([(18,225,63),(-17,245,75),(-52,222+t*13,72),(-69,194+t*13,46),(-86,201+21*t,26),(-86,212+19*t,-15)],13,22,7)
 for side in (-1,1):
  for j in range(8):
   t=j/7
   strand([(side*52,225,35),(side*72,199,43),(side*(74+7*t),166+14*t,34),(side*72,151+16*t,40),(side*75,144+18*t,47)],3.8,20,6)
   strand([(side*76,201,5),(side*86,175,-12),(side*84,137,-29),(side*74,110,-36),(side*85,109+22*t,-42)],9,18,6)
  for j in range(7):
   t=j/6
   strand([(side*65,219,33),(side*78,197,46-26*t),(side*(87+4*t),177+15*t,12-29*t),(side*92,187+10*t,-16-20*t),(side*85,199,-36)],8,22,7)
   strand([(side*62,244,14),(side*81,220+13*t,17),(side*96,202+12*t,2),(side*104,213+t*9,-24),(side*99,227+10*t,-27)],4,24,7)
 # Raised offset part, leading S-curve and a loose forelock.
 for j in range(15):
  t=j/14;d=6*sin(j*1.8)
  strand([(30,220,63-39*t),(26+11*t,251,91-84*t),(6,270+d+17*t,97-110*t),(-38,244+d+40*t,102-127*t),(-75,213+48*t,76-138*t),(-95+10*t,219+44*t,38-115*t),(-86+19*t,247+23*t,15-104*t)],16+4*t,37,9,.83)
 for j in range(12):
  t=j/11
  strand([(23,222,68-30*t),(45,244+21*t,74-51*t),(71,232+22*t,64-58*t),(80,194+23*t,58-54*t),(94,174+18*t,39-53*t),(104,188+23*t,12-57*t),(96,204+19*t,5-47*t)],12,34,8,.8)
 for j in range(9):
  t=j/8
  strand([(19,221,70),(6,238+8*t,94),(-18-16*t,232+8*t,98),(-42-15*t,207+14*t,88),(-68-14*t,182+26*t,71),(-87-9*t,189+26*t,48),(-80,206+15*t,37)],9-4*t,33,8)
 for j in range(4):
  t=[.43,.58,.82,1][j]
  strand([(-12,240,93),(-24-8*t,211,100),(-11-38*t,189+13*t,89),(-14-48*t,170+26*t,82),(-32-46*t,158+34*t,76),(-52-25*t,161+33*t,61)],1.1+1.45*t,36,6)
 for j in range(8):
  t=j/7
  strand([(22,232,66),(20,266+6*t,90-70*t),(-18,276+16*t,80-91*t),(-54,263+25*t,62-86*t),(-72,266+7*t,35-90*t),(-66,281,10-94*t)],1.2+t,32,6)
 for j in range(7):
  t=j/6
  strand([(18,224,78),(8,254+6*t,99),(-28,232+14*t,109),(-53,205+15*t,99),(-86,194+23*t,80),(-103,215+19*t,59),(-97,230+18*t,49)],2+1.5*sin(j),34,6)
 def drift(x,y,z):
  k=smooth((z-32)/55)*smooth((241-y)/83)
  return x-6*k,y+8*k,z+3*k
 if pilot:
  for j in range(34):
   a=j*2.4;pts=[]
   for k in range(23):
    t=k/22;u=6*t+a
    pts.append(((85+13*cos(u))*sin(a)+9*cos(u),254+32*sin(t*pi)-58*t+15*sin(a*4)+12*sin(u),-13+(91+13*sin(u))*cos(a)))
   strand(pts,9,32,7,.76,False)
 mesh('Raven forelock',V,F,hair,U,{'Sweep':drift})
else:
 ball('Crown',(0,229,-16),(81,61,86),hair,lambda x,y:(.46+.11*x,.953+.044*y))
 ball('Chignon underlay',(0,201,-38),(85,90,84),hair,lambda x,y:(.48+.12*x,.946+.04*y))
 ball('Nape',(0,160,-58),(76,62,63),hair,lambda x,y:(.5+.1*x,.95+.04*y))
 begin()
 for s in (-1,1):
  for j in range(7):
   t=j/6
   strand([(s*2,226+40*t,62-17*t),(s*18,240+29*t,76-22*t),(s*50,236+22*t,67-30*t),(s*71,218+14*t,42-20*t),(s*83,189,5)],11,22,7,.77,False)
  for i in range(8):
   t=i/7
   strand([(s*4,234+42*t,60-82*t),(s*(48+18*t),248-35*t,51-87*t),(s*(76+6*t),216-70*t,13-45*t),(s*68,173-51*t,-66),(s*5,164-42*t,-99)],19,22,7,.84,False)
  for j in range(10):
   t=j/9;d=random.uniform(-4,4)
   path=[(0,226+22*t,70-23*t),(s*20,242+23*t+d,93-36*t),(s*43,237+22*t,95-37*t),(s*(61+7*t),204+24*t,78-20*t+d),(s*(82+3*t),181+29*t,53-22*t),(s*94,188+28*t,16),(s*77,208,-37)]
   strand(path,8.7 if j%3 else 2.1,38,9,.67)
  for k in range(0 if frost or vamp else 5):
   d=k*2
   strand([(0,227,73),(s*19,237,96),(s*(35+d),222,99),(s*(36+d),197,88),(s*(27+d),174+d,84)],2.4 if k<3 else .65,31)
 # Laid bands meet in a tucked coil at the nape.
 for s in [-1,1]:
  for j in range(7):
   t=j/6
   strand([(s*73,171+49*t,-52),(s*69,157+68*t,-80),(s*51,143+71*t,-104),(s*24,145+69*t,-123),(s*5,158+48*t,-115)],12,20,7,.86,False)
 for k in range(3):
  pts=[]
  for j in range(100):
   t=j/99;a=11*t;b=3*a+k*2*pi/3;r=44*(1-t)+6*cos(b)
   pts.append((r*cos(a),153+r*sin(a),-120-15*t+5*sin(b)))
  strand(pts,10,115,7,.86,False)

 # Interwoven crown.
 for k in range(0 if vamp or frost else 3):
  pts=[]
  for j in range(83):
   a=(j/82-.5)*3.9;b=a*12+2*pi*k/3;r=93+7*cos(b)
   pts.append((r*sin(a),194+r*cos(a),-10+14*sin(b)-20*sin(a)**2))
  strand(pts,10,164,10,.9,False)
 mesh('Plait and swept silver bangs',V,F,hair,U)
 if not vamp and not frost:
  for s in (-1,1):
   begin()
   for j in range(11):
    w=random.uniform(-8,8);d=random.uniform(-10,10)
    strand([(s*86,190,36),(s*(74+w),160,47),(s*(76+w),142+d,58),(s*(91-w*.4),114+d,49),(s*(84+w),88+d,61),(s*(67-w),62+d,72),(s*(72+w),33+d*2,62)],5 if j<4 else 1.1,36,6,.65)
   mesh('TendrilL' if s<0 else 'TendrilR',V,F,hair,U,{'Trail':lambda x,y,z:(x+11*s*sat((154-y)/130)**2,y+12*sat((154-y)/130)**2,z-48*sat((154-y)/130)**2)})
 else:
  begin()
  # Braids wind around a shared centre line. The nape trails behind the
  # collar while shorter temple plaits frame the cheekbones.
  if frost:
   bands=[]
   for side in (-1,1):
    for j in range(13):
     u=j/12;back=j>=4
     length=295+65*sin(j*2.71) if back else 152+25*j
     for k in range(3):
      path=[]
      for n in range(67):
       t=n/66;angle=t*46+k*2*pi/3
       x=(84-25*u+14*sin(t*4+j*.39)+13*t if back else 75+j*6+7*sin(t*7+j)) + 3.45*cos(angle)
       z=(-45-11*(j-4)-65*t if back else 52-12*j+18*t)+3.45*sin(angle)
       path.append((side*x,220-length*t,z))
      strand(path,4.28,68,5,.92,False)
      if k==0 and j in (0,2,5,8,10):
       idx=32+((j*11+side*3)%24)
       bands.append([(side*(abs(path[h][0])-3.45*cos(h/66*46)),path[h][1],path[h][2]-3.45*sin(h/66*46)) for h in range(idx-2,idx+3)])
    for j in range(5):
     for k in range(3):
      pts=[]
      for n in range(38):
       t=n/37;a=28*t+k*2*pi/3
       pts.append((side*(6+86*sin(t*1.54)+3.6*sin(a)),238+8*j+28*sin(pi*t)-53*t*t+3*cos(a),78-11*j-44*t+3*sin(a)))
      strand(pts,4.6,45,6,.95,False)
  else:
   # Broad finger waves, a pointed hairline and a long trailing mantle.
   for side in (-1,1):
    for j in range(16):
     u=j/15
     pts=[(0,218+u*32,76-55*u),(side*37,252+24*u,90-76*u),(side*79,233+21*u,69-101*u)]
     for n in range(23):
      t=n/22
      x=86+15*sin(13*t+u*3)+20*t-45*u*u
      pts.append((side*x,208-t*(300+55*sin(19*u)),53-174*u+15*cos(13*t+u*3)-49*t))
     strand(pts,16 if j%4 else 11,61,8,.88)
   for j in range(9):
    x=(j-4)*14
    strand([(x,215,-75),(x,158,-122),(x+14,68,-155),(x-20,-34,-157),(x+8,-145,-184)],19,36,7,.85)
  if frost:
   for k in range(13):
    x=13*(k-6)
    strand([(x,193,-79),(x,142,-112),(x*.93,48,-140),(x*1.14,-122+22*sin(k),-168)],10.2,22,6,.9)
  mesh('Cascade',V,F,hair,U,{'Sweep':lambda x,y,z:(x+18*sat((220-y)/385)**2,y+52*sat((220-y)/385)**2,z-112*sat((220-y)/385)**2)})
 if frost:
  begin()
  for band in bands:
   strand(band,9,5,10,1,False)
  mesh('Platinum braid cuffs',V,F,gold)
 if not frost:
  # Five cupped petals and a fine gold rim around the cabochon.
  ivory=material('Orchid satin',(.95,.81,.71),.37)
  if vamp:ivory=material('Velvet rose',(.32,.002,.015),.39)
  begin()
  for k in range(14 if vamp else 5):
   a=k*2*pi/5+.2+k*.19*vamp
   off=len(V)
   for j in range(19):
    t=j/18
    for i in range(13):
     u=i/6-1;w=14*sin(pi*t)**.58*u;r=4+35*t
     if vamp:
      r*=1.18-.067*k;w*=1.44-.063*k
     dx=r*sin(a)+w*cos(a);dy=r*cos(a)-w*sin(a)
     depth=5*sin(t*pi)+3*u*u*t+3*cos(4*u)*t*t
     V.append((84+.84*dx+.54*depth,239+dy,48-.54*dx+.84*depth))
   F.extend(grid(12,18,off))
  mesh('Celestial orchid',V,F,ivory)
  ball('Cabochon',(89,239,55),(9,9,9),gold)
  ball('Moonstone',(92,241,59),(6,6,6),pearl)
  begin()
  for j in range(3):
   x=101+6*j;y=196-j*12
   strand([(90,238,46),(x,217,39),(x,y,42)],.66,14,6,1,False)
   ball('Dew',(x,y,42),(3.3,5.8,3.3),pearl)
  mesh('Filigree',V,F,gold)
 
for screen in bpy.data.screens:
 for area in screen.areas:
  if area.type=='VIEW_3D':
   view=area.spaces.active
   view.region_3d.view_distance=.5;view.region_3d.view_location=(0,0,.17)
   view.region_3d.view_rotation=(.707107,.707107,0,0)
   view.shading.type='SOLID';view.shading.color_type='TEXTURE'
   view.overlay.show_overlays=False
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(root/(hero+'.blend')))
bpy.ops.export_scene.gltf(filepath=str(root.parent/'hero'/(hero.lower()+'.glb')),export_format='GLB',export_morph=True,export_morph_normal=False,export_animations=False,export_image_format='JPEG',export_jpeg_quality=94)
