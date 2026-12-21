import * as T from 'three';
import {v,group,add,path,sheet,oval,fabric,batch} from './portrait.js';
import {pathAt,duration} from './gambit.js';
const {sin,cos,PI}=Math,tau=2*PI;
const gold=fabric(0xf5b856,.26,.52),onyx=fabric(0x191625,.32),bone=fabric(0xffe7be,.39),glow=new T.MeshBasicMaterial({color:0xffdb80});
const box=(g,m,x,y,z,a,b,c)=>add(g,m,new T.BoxGeometry(a,b,c),x,y,z);
const ring=(g,m,y,r,w)=>{const o=add(g,m,new T.TorusGeometry(r,w,6,36),0,y,0);o.rotation.x=PI/2;return o};
const marble=fabric(0xffedc1,.29);marble.emissive.setHex(0x80511a);
const obsidian=fabric(0x302a42,.27,.25);obsidian.emissive.setHex(0x322349);
const models={};
function piece(n){
 if(models[n])return models[n].clone();
 const g=new T.Group(),mat=n===4?obsidian:marble;
 const profile=[[.31,0],[.34,.045],[.32,.098],[.245,.13],[.28,.17],[.255,.205],[.2,.23],[.135,.39],[.119,.6],[.159,.68],[.203,.7],[.2,.75],[.12,.77]];
 if(n===4)profile.splice(7,6,[.22,.65],[.32,.74],[.32,.91],[0,.91]);
 if(n===5)profile.push([.17,.82],[.285,1.1],[0,1.1]);
 add(g,mat,new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),28));
 ring(g,gold,.13,.265,.025);ring(g,glow,.045,.34,.014);ring(g,gold,.71,n===4?.29:.19,.023);
 if(n===4){
   for(const [y,r] of [[.206,.26],[.608,.226],[.757,.315],[.9,.315]])ring(g,glow,y,r,.014);
   for(let i=0;i<8;i++){
     const a=tau*i/8;
     box(g,glow,.22*sin(a),.422,.22*cos(a),.071,.152,.036).rotation.y=a;
     box(g,gold,.25*sin(a),1.025,.25*cos(a),.139,.03,.146).rotation.y=a;
   }
 }
 if(n===4||n===5){
   for(let i=0;i<8;i++){
     const a=tau*i/8;
     if(n===4)box(g,mat,.25*sin(a),.96,.25*cos(a),.132,.138,.14).rotation.y=a;
     else{
       const spike=add(g,gold,new T.ConeGeometry(.097,.32,6),.28*sin(a),1.16,.28*cos(a));
       spike.quaternion.setFromUnitVectors(v(0,1,0),v(.45*sin(a),1,.45*cos(a)).normalize());
       oval(g,glow,.34*sin(a),1.32,.34*cos(a),.037,.037,.037);
     }
   }
   if(n===5)oval(g,gold,0,1.19,0,.147,.19,.147);
 }else if(n===3){
   add(g,mat,new T.LatheGeometry([[.1,.75],[.185,.87],[.16,.99],[0,1.22]].map(p=>new T.Vector2(...p)),24));
   oval(g,gold,0,1.22,0,.049,.049,.049);
   for(const s of [-1,1])path(g,onyx,[[.09,1.075,s*.062],[0,.988,s*.159],[-.06,.935,s*.16]],.017);
 }else oval(g,mat,0,.909,0,.19,.19,.19);
 batch(g);models[n]=g;return g.clone();
}
export function mantle(){
 const c=document.createElement('canvas');c.width=c.height=512;
 const ctx=c.getContext('2d');
 for(let j=0;j<16;j++)for(let i=0;i<24;i++){
   ctx.fillStyle=j<3||i<2||i>21?((i+j)%2?'#211e2b':'#ecd6ad'):i<12?'#f2dfbe':'#1d192b';
   ctx.fillRect(i*512/24,j*32,22,32);
 }
 ctx.strokeStyle='#dc9f50';ctx.lineWidth=4;
 for(const r of [4,11,43])ctx.strokeRect(r,r,512-2*r,512-2*r);
 for(const x of [68,444,256]){
   ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,416);ctx.stroke();
   for(let j=0;j<8;j++)for(const s of [-1,1]){
     ctx.beginPath();ctx.ellipse(x+s*8,58+j*46,6,16,s*.57,0,tau);ctx.stroke();
   }
 }
 const mat=fabric(0xffffff);mat.map=new T.CanvasTexture(c);mat.map.colorSpace=T.SRGBColorSpace;mat.map.anisotropy=4;return mat;
}
export function grandmaster(head,chest,arms){
 const details=group(head),hair=fabric(0x251b23),silver=fabric(0xccc6b6);
 head.traverse(o=>{
   if(o.material?.name==='Raven')o.material.color.setHex(0x3b3040);
   if(o.material?.name.includes('corneal'))o.material.emissive.setHex(0x673005);
 });
 add(details,gold,new T.TorusGeometry(.029,.0026,8,40),-.036,.157,.082).rotation.y=-.23;
 path(details,gold,[[-.063,.16,.075],[-.086,.105,.066],[-.099,.084,.011],[-.086,.15,-.009]],.0014);
 for(let j=0;j<8;j++){
   const line=new T.CatmullRomCurve3([v(.028,.25,.061),v(-.017,.29-j*.003,.105),v(-.059,.272-j*.005,.117-j*.002),v(-.093,.219-j*.004,.071),v(-.082-j*.003,.153+j*.006,.045)]);
   add(details,j%3===1?silver:j%3===0?bone:hair,sheet(7,28,(u,t)=>{
     const p=line.getPoint(t),r=.0035*sin(PI*t)**.72;
     return [p.x+cos(tau*u)*r,p.y+cos(tau*u)*r,p.z+sin(tau*u)*r];
   }));
 }
 for(const s of [-1,1]){
   for(let i=0;i<5;i++)path(details,hair,[[s*.001,.097-i*.001,.085],[s*.021,.101-i*.001,.08],[s*.041,.091-i*.001,.069]],.002);
   for(let i=0;i<11;i++)path(details,hair,[[s*.069,.127-i*.002,.025],[s*.054,.087-i*.002,.052],[s*.03,.067-i*.002,.072],[0,.059-i*.002,.079]],.0034);
   for(let i=0;i<4;i++)path(details,hair,[[s*.019,.064,.07],[s*.013,.054,.078],[s*.003,.043-i*.002,.079]],.003);
   for(let j=0;j<3;j++){
     path(chest,gold,[[s*.018,.338-j*.014,-.131],[s*.077,.355-j*.012,-.12],[s*.149,.417-j*.012,-.087],[s*.177,.463-j*.006,-.066]],.0026);
   }
   add(chest,s<0?onyx:bone,sheet(12,10,(u,t)=>[s*(.065+.14*u+.012*t),.47+t*(.098+.045*u),-.08+.155*(1-u)**2-.033*t]));
   path(chest,gold,[[s*.065,.568,.043],[s*.154,.592,-.068],[s*.217,.612,-.113]],.004);
 }
 // Crown insignia on the back of the waistcoat.
 path(chest,gold,[[-.038,.353,-.136],[-.041,.399,-.135],[-.016,.375,-.136],[0,.407,-.136],[.016,.375,-.136],[.041,.399,-.135],[.038,.353,-.136],[-.038,.353,-.136]],.003);
 for(const x of [-.042,0,.042])oval(chest,glow,x,.402,-.135,.006,.006,.006);
 batch(details);
 const board=group(chest,.41,.178,.35);
 box(board,gold,0,0,0,.412,.036,.412);
 for(let j=0;j<8;j++)for(let i=0;i<8;i++)box(board,(i+j)%2?onyx:bone,(i-3.5)*.048,.019,(j-3.5)*.048,.048,.007,.048);
 for(const s of [-1,1])for(const k of [-1,1])oval(board,gold,s*.2,0,k*.2,.018,.037,.018);
 for(const side of [-1,1])for(let j=0;j<8;j++){
   const x=(j-3.5)*.048,z=side*(j===3?.069:.158),mat=side>0?onyx:gold;
   add(board,mat,new T.CylinderGeometry(.007,.015,.034,8),x,.039,z);
   oval(board,mat,x,.061,z,.011,.012,.011);
 }
 batch(board);
 const pawn=piece(1);chest.add(pawn);pawn.scale.setScalar(.116);
 const tip=group(chest,-.32,.33,.49);
 return {tip,animate(time,aim,kick,swing,run){
   const wave=sin(time*2.6);
   arms[0].upper.rotation.set(-.43-.47*aim-.58*kick+.37*swing*(1-aim),.17,-.26-.24*kick);
   arms[0].fore.rotation.set(-1.29+.25*aim+.86*kick-.29*run,0,.2);
   arms[1].upper.rotation.set(-.24-.14*aim,-.14,.3+.06*wave);
   arms[1].fore.rotation.set(-1.31-.07*wave,0,-.1);
   board.position.y=.225+.018*wave;board.rotation.set(.52,.23+.09*wave,-.12);
   pawn.position.set(-.33,.376+.021*wave+.06*aim,.376+.14*aim);
   pawn.visible=kick<.16&&run<.62;pawn.rotation.y=time;
 }};
}
const flat=new T.PlaneGeometry(1,1);flat.rotateX(-PI/2);
function decal(g,mat,x,z,w,h){
 const o=add(g,mat,flat,x,.035,z);o.castShadow=false;o.scale.set(w,1,h);return o;
}
const translucent=(color,opacity)=>new T.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,side:T.DoubleSide});
const trace=translucent(0xffcc62,.69),ink=translucent(0x48245b,.53);
const court=new T.Group();
for(let i=0;i<8;i++)for(let j=0;j<8;j++)decal(court,(i+j)%2?trace:ink,(i-3.5)*.62,(j-3.5)*.62,.607,.607);
batch(court);
const rings=new T.Group();
for(const r of [.87,1])ring(rings,trace,.04,r,.015);
batch(rings);
export function chessEffects(scene,impact){
 const active=[],guide=group(scene),mark=rings.clone(),line=decal(guide,trace,0,0,.06,1);
 guide.add(mark);guide.visible=false;
 function launch(m){
   const root=group(scene),figures=[],rays=[];
   for(const lane of m.n===3?[-1,1]:[1]){
     const obj=piece(m.n);root.add(obj);obj.rotation.y=Math.atan2(m.dx,m.dz);
     obj.scale.setScalar([0,.92,.92,1.24,1.62,2.72][m.n]);
     figures.push({obj,lane,trail:decal(root,trace,0,0,.32,1)});
   }
   if(m.n===4){
     const stripe=decal(root,trace,m.x,m.z,8,.09);
     stripe.position.y=m.y+.22;stripe.rotation.y=Math.atan2(m.dx,m.dz);
   }
   const target=rings.clone();root.add(target);target.position.set(m.x,m.y,m.z);target.scale.setScalar(m.n===5?2.2:.97);
   if(m.n===5){
     const grid=court.clone();root.add(grid);grid.position.copy(target.position);
     for(let i=0;i<8;i++)rays.push(decal(root,glow,0,0,.14,1));
   }
   active.push({root,m,figures,rays,target,t:0});
 }
 return {launch,preview(m){
   guide.visible=!!m;if(!m)return;
   guide.position.set(m.x,m.y+.025,m.z);guide.rotation.y=Math.atan2(m.dx,m.dz);
   line.scale.z=m.d;line.position.z=-m.d/2;
   mark.scale.set(m.n===4?4:m.n===5?2.2:1,1,m.n===5?2.2:1);
 },clear(){for(const a of active)scene.remove(a.root);active.length=0;guide.visible=false},
 update(dt,resolve){
   for(let i=active.length-1;i>=0;i--){
     const a=active[i],{m,root,figures,target,rays}=a,span=duration(m.n),time=a.t;
     a.t+=dt;const t=Math.min(1,a.t/span);
     if(time<span)resolve(m,time,a.t);
     for(const {obj,lane,trail} of figures){
       const [x,y,z]=pathAt(m,lane,t),[u,,v]=pathAt(m,lane,Math.max(0,t-.28));
       obj.position.set(x,y+.08,z);trail.position.set((x+u)/2,m.y+(m.n===4?.47:.1),(z+v)/2);
       trail.rotation.y=Math.atan2(x-u,z-v);trail.scale.z=Math.hypot(x-u,z-v);
       if(a.t>span)obj.scale.multiplyScalar(Math.exp(-dt*21));
     }
     const at=m.n===5?.55:span;
     if(time<at&&a.t>=at)impact(target.position,m.n);
     for(let j=0;j<rays.length;j++){
       const angle=j*PI/4,r=Math.max(0,Math.min(7,(a.t-at)*16));
       const ray=rays[j];ray.rotation.y=angle;ray.scale.z=r;
       ray.position.set(m.x+sin(angle)*r/2,m.y+.12,m.z+cos(angle)*r/2);
     }
     if(a.t>=span+.14){scene.remove(root);active.splice(i,1)}
   }
 }};
}
