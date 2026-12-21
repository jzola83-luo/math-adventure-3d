import * as T from 'three';

export function createFireControl(scene,button,clearPath){
  let source=null;
  const offset=new T.Vector2();
  const guide=new T.Group();
  const core=new T.MeshBasicMaterial({color:0xffefba,transparent:true,opacity:.92,depthWrite:false,fog:false});
  const halo=core.clone();halo.opacity=.16;
  const cylinder=new T.CylinderGeometry(1,1,1,8);
  cylinder.rotateX(Math.PI/2);cylinder.translate(0,0,.5);
  const line=new T.Mesh(cylinder,core),glow=new T.Mesh(cylinder,halo);
  const tip=new T.Mesh(new T.OctahedronGeometry(.105),core);
  guide.add(line,glow,tip);guide.visible=false;scene.add(guide);
  const probe=new T.Vector3(),forward=new T.Vector3(0,0,1);
  function begin(id,e){
    if(source)return;
    source={id,x:e?.clientX,y:e?.clientY,moved:false,cancel:false};
    offset.set(0,0);
    if(id==='pad'){
      button.classList.add('tracking');
      button.setPointerCapture(e.pointerId);
      source.pointer=e.pointerId;
    }
  }
  function move(e){
    if(source?.id!=='pad'||source.pointer!==e.pointerId)return;
    offset.set(e.clientX-source.x,e.clientY-source.y);
    const radius=offset.length();
    if(radius>12)source.moved=true;
    source.cancel=source.moved&&radius<10;
    button.classList.toggle('cancel',source.cancel);
    if(radius<10)offset.set(0,0);
    offset.clampLength(0,40);
    button.style.setProperty('--dx',offset.x+'px');
    button.style.setProperty('--dy',offset.y+'px');
  }
  function reset(){
    source=null;guide.visible=false;offset.set(0,0);
    button.classList.remove('tracking','cancel');
    button.style.removeProperty('--dx');button.style.removeProperty('--dy');
  }
  function draw(start,direction,ready){
    guide.visible=!!source&&!source.cancel;
    if(!guide.visible)return;
    let length=0;
    for(let d=.1;d<=48;d+=.1){
      probe.copy(start).addScaledVector(direction,d);
      if(!clearPath(probe))break;
      length=d;
    }
    guide.position.copy(start);
    guide.quaternion.setFromUnitVectors(forward,direction);
    line.scale.set(.018,.018,length);glow.scale.set(.075,.075,length);
    tip.position.z=length;
    core.color.setHex(ready?0xffecaa:0xff8299);halo.color.copy(core.color);
  }
  return {begin,move,reset,draw,offset,get source(){return source},get visible(){return guide.visible}};
}
