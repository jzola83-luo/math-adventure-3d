import * as T from 'three';

const {sin,cos,exp,abs,hypot}=Math,{smoothstep,lerp}=T.MathUtils;
const spot=(u,v)=>exp(-u*u-v*v);

// The cornea grid doubles as a palette for the iris and its fine radial fibres.
function iris(c,i,x,y){
 const u=(abs(x)-.0361)/.0114,w=(y-1.5234)/.0126,r=hypot(u,w);
 const a=Math.atan2(w,u), fibre=.11*sin(49*a+3*r)+.08*cos(83*a-r*8)+.07*sin(23*a);
 const light=(.62-.29*w+fibre)*smoothstep(r,.41,.56)*(1-smoothstep(r,.76,.99));
 const rim=smoothstep(r,.97,1.08),white=.75-.42*smoothstep(w,.08,.77);
 const shine=1.9*spot((u*Math.sign(x)+.31)/.15,(w-.36)/.16)+.87*spot((u*Math.sign(x)-.42)/.09,(w+.37)/.08);
 c.setXYZ(i,lerp(.017+.29*light,white,rim)+shine,lerp(.006+.113*light,white*.94,rim)+shine,lerp(.035+.44*light,white*.95,rim)+shine);
}
export function refine(mesh){
 const {position:p,color:c}=mesh.geometry.attributes,m=mesh.material,n=m.name;
 const face=n.includes('pigment'),eye=n.includes('glazed'),hair=n.includes('Coiffure'),brow=n.includes('Brows');
 if(!(face||eye||hair||brow||n.includes('lash')))return;
 if(eye){m.roughness=.29;m.color.setRGB(1,1,1)}
 if(hair){m.roughness=.44;m.color.setRGB(1,1,1)}
 for(let i=0;i<p.count;i++){
   const x=p.getX(i),X=abs(x),y=p.getY(i),z=p.getZ(i);
   if(hair){
     const root=spot(x/.03,(y-1.61)/.045);
     const l=(.13+.79*c.getX(i))*(.88-.36*root+.09*sin(840*y+460*z+390*X));
     c.setXYZ(i,l*.91,l*.89,l);
     continue;
   }
   if(n.includes('lash fans')){
     const fan=smoothstep(X,.036,.06);
     p.setXYZ(i,x*(1+.044*fan),y+.0022*fan,z+.001*fan);
   }
   if(eye)iris(c,i,x,y);
   if(brow){
     const f=.105+.10*(1-smoothstep(X,.019,.04));
     c.setXYZ(i,f,f*.55,f*.58);
     p.setY(i,y+.0045-.008*smoothstep(X,.02,.057)+(y-1.552)*.08);
   }
   if(z<.02)continue;
   const socket=spot((X-.038)/.03,(y-1.522)/.024);
   p.setY(i,p.getY(i)+.066*(y-1.522)*socket);
   if(!face)continue;
   const cheek=spot((X-.053)/.024,(y-1.496)/.019);
   const rose=spot((X-.052)/.028,(y-1.5)/.016);
   const mouth=spot(x/.025,(y-1.464)/.011);
   const lip=spot(x/.019,(y-1.463)/.007);
   const crease=spot((X-.038)/.024,(y-1.536)/.007);
   const nostril=spot((X-.007)/.0034,(y-1.486)/.002);
   const tip=spot(x/.012,(y-1.492)/.009);
   const shadow=.28*crease+.13*socket+.38*nostril+.11*tip+.19*spot(x/.08,(y-1.607)/.03);
   p.setXYZ(i,x*(1-.045*spot((y-1.462)/.023,0)+.038*cheek+.052*mouth),p.getY(i)+.0017*mouth*smoothstep(X,.011,.023)+.17*(y-1.464)*mouth+.001*tip,z+.0023*cheek+.0013*lip-.0016*nostril);
   c.setXYZ(i,c.getX(i)*(1-shadow*.85-.14*lip),c.getY(i)*(1-shadow-.115*rose-.23*lip),c.getZ(i)*(1-shadow*.75-.055*rose-.13*lip));
 }
 if(face)mesh.geometry.computeVertexNormals();
}
