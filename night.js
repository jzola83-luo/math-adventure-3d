import * as T from 'three';

// Direction-only sky. The reflected camera samples the same horizon as the
// player. Fold the outer cloud banks back on themselves away from the moon.
export function nightSky(scene){
 const tex=new T.TextureLoader().load('./meridian-night.png');
 tex.colorSpace=T.SRGBColorSpace;
 const uniforms={panorama:{value:tex},haze:{value:scene.fog.color},tint:{value:new T.Color()},skyTime:{value:0}};
 const sky=new T.Mesh(new T.SphereGeometry(1,36,20),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,uniforms,toneMapped:false,
  vertexShader:`
   varying vec3 ray;
   void main(){
     ray=position;
     vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
     gl_Position=p.xyww;
   }`,
  fragmentShader:`
   uniform sampler2D panorama;
   uniform vec3 haze,tint;
   uniform float skyTime;
   varying vec3 ray;
   void main(){
     vec3 d=normalize(ray);
     float a=atan(d.x,-d.z),e=asin(clamp(d.y,-1.,1.));
     float u=.488+a/1.75;
     float v=.485+(e-.268)*1.78;
     if(u<.01)u=.01+.25*abs(sin((u-.01)*4.));
     if(u>.99)u=.99-.42*abs(sin((u-.99)*2.38));
     float drift=.005*sin(4.*v+skyTime*.065)*smoothstep(.06,.2,abs(u-.4));
     vec3 c=texture2D(panorama,vec2(u+drift,clamp(v,.004,.996))).rgb;
     c=mix(c,vec3(.005,.011,.03),max(smoothstep(.89,1.05,v),smoothstep(2.86,3.14,abs(a))));
     c=mix(haze,c*tint, smoothstep(-.017,.158,e));
     gl_FragColor=vec4(c,1.);
     #include <colorspace_fragment>
   }`
 }));
 sky.frustumCulled=false;sky.renderOrder=100;scene.add(sky);
 const colors=[0xffffff,0xffc4bb,0xbaffe8,0xcb93ff,0xdbeaff];
 const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
 return (t,id,daylight,arena)=>{
   sky.visible=!daylight&&(arena||id!==3)&&!!tex.image;
   uniforms.skyTime.value=still?0:t;
   uniforms.tint.value.setHex(colors[id]||0xffffff);
 };
}
