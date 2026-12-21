import * as T from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';

function paving(scene,small){
  const base=Reflector.ReflectorShader;
  const shader={...base,uniforms:{...base.uniforms,clock:{value:0}},
    vertexShader:'varying vec2 road;\n'+base.vertexShader.replace('vUv =','road=position.xy; vUv ='),
    fragmentShader:`
      uniform sampler2D tDiffuse;
      uniform float clock;
      varying vec2 road;
      varying vec4 vUv;
      float hash(vec2 p){return fract(sin(dot(p,vec2(31.61,73.39)))*43758.54);}
      float noise(vec2 p){
        vec2 a=floor(p),b=fract(p); b=b*b*(3.-2.*b);
        return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),
                   mix(hash(a+vec2(0,1)),hash(a+1.),b.x),b.y);
      }
      void main(){
        float film=noise(road*.45)*.65+noise(road*1.4)*.25+noise(road*8.)*.10;
        float pool=smoothstep(.54,.65,film);
        vec2 uv=vUv.xy/vUv.w;
        uv.y+=(noise(road*vec2(8.,28.)+clock*.8)-.5)*mix(.08,.012,pool);
        vec3 reflection=texture2D(tDiffuse,uv).rgb;
        gl_FragColor=vec4(reflection,.085+.40*pool);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`};
  const mirror=new Reflector(new T.PlaneGeometry(43,74),{shader,textureWidth:small?224:480,textureHeight:256,multisample:0,clipBias:.001});
  mirror.rotation.x=-Math.PI/2;mirror.position.set(0,.009,-2);
  mirror.material.transparent=true;mirror.material.depthWrite=false;mirror.renderOrder=-1;
  scene.add(mirror);
  return mirror.material.uniforms.clock;
}

export function createWeather(scene,moon,{lamps,relics,floorAt},random){
  const small=matchMedia('(pointer:coarse)').matches;
  const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
  const time=paving(scene,small);
  const c=document.createElement('canvas');c.width=c.height=128;
  const ctx=c.getContext('2d'),g=ctx.createRadialGradient(64,64,0,64,64,64);
  for(const [d,a] of [[0,1],[.1,.68],[.35,.22],[.76,.05],[1,0]])g.addColorStop(d,'rgba(255,255,255,'+a+')');
  ctx.fillStyle=g;ctx.fillRect(0,0,128,128);
  const map=new T.CanvasTexture(c);
  function glow(color,x,y,z,w,h,opacity){
    const sprite=new T.Sprite(new T.SpriteMaterial({map,color,transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity}));
    sprite.scale.set(w,h,1);sprite.position.set(x,y,z);scene.add(sprite);return sprite;
  }
  for(let z=-28;z<=32;z+=12)for(const x of [-18.2,18.2])lamps.push(new T.Vector3(x,3.39,z));
  const lights=[0,1].map(()=>{const l=new T.PointLight(0xff963e,13,7);scene.add(l);return l});
  const fog=Array.from({length:16},(_,i)=>glow(0x99cced,random(-17,17),random(.2,2),30-i*4.3,random(12,29),random(3,7),.15));
  for(const x of [-9,0,9]){
    const shaft=glow(0xb5e5ff,x,8,-23+x*.6,5,36,.17);
    shaft.material.rotation=-.58;
  }
  const n=small?410:980,positions=new Float32Array(n*6),geo=new T.BufferGeometry();
  const drops=Array.from({length:n},()=>[random(-15,15),random(0,14),random(-15,15),random(9,14)]);
  geo.setAttribute('position',new T.BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage));
  const rain=new T.LineSegments(geo,new T.LineBasicMaterial({color:0xbcdef7,transparent:true,opacity:calm?.035:.13,depthWrite:false}));
  rain.frustumCulled=false;scene.add(rain);
  const rings=new T.InstancedMesh(new T.RingGeometry(.77,1,12),new T.MeshBasicMaterial({color:0xafdafa,transparent:true,opacity:.24,depthWrite:false}),100);
  rings.frustumCulled=false;scene.add(rings);
  const stamp=new T.Object3D();stamp.rotation.x=-Math.PI/2;
  const wrap=a=>a-30*Math.floor(a/30+.5);
  return (t,p,id,daylight=false,arena=false)=>{
    rain.visible=rings.visible=!daylight&&id!==3;
    rain.material.opacity=calm?.035:(.085+.073*Math.sin(t*.22))*(id===2?.36:1);

    for(const f of fog)f.visible=!daylight&&id!==3;
    
    time.value=t;
    const flash=t%19;
    moon.intensity=daylight?3.45:id===3?.18:2.15+.26*Math.sin(t*.42)+(calm?0:1.8*Math.exp(-flash*11)+.86*Math.exp(-Math.abs(flash-.32)*17));
    relics.forEach((r,i)=>{r.rotation.y=t*1.6;r.position.y=floorAt(r.position.x,r.position.z)+1+.12*Math.sin(t*2+i)});

    const near=lamps.slice().sort((a,b)=>a.distanceToSquared(p)-b.distanceToSquared(p));
    lights.forEach((l,i)=>{l.position.copy(near[i]);l.intensity=16+1.6*Math.sin(t*9+i);
      if(daylight)l.intensity=0;
      else if(id){l.position.set(p.x+(i?4:-4),p.y+2.5,p.z-4);l.color.setHex([0,0xffaa55,0x66ffcf,0xcb75ff,0xf9bf69][id]);l.intensity=id===3?31:16}
      else l.color.setHex(0xff963e)});
    fog.forEach((f,i)=>f.position.x=16*Math.sin(i*4.6+t*.063));
    if(!rain.visible)return;
    let count=0;
    drops.forEach(([a,b,c,v],i)=>{
      const y=(b+14-(t*v)%14)%14,x=wrap(a-y*.13-p.x)+p.x,z=wrap(c-p.z)+p.z;
      const k=6*i;
      positions[k]=x;positions[k+1]=y;positions[k+2]=z;
      positions[k+3]=x-.03;positions[k+4]=y+.23;positions[k+5]=z;
      if(y<1.35&&count<100){
        stamp.position.set(x+y*.13,.032,z);stamp.scale.setScalar(.012+(1.35-y)*.068);stamp.updateMatrix();
        rings.setMatrixAt(count++,stamp.matrix);
      }
    });
    rings.count=count;rings.instanceMatrix.needsUpdate=true;geo.attributes.position.needsUpdate=true;
  };
}
