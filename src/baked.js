import * as T from 'three'
import {floorCueGLSL} from './lighting.js'
import {hallProjection,hallSample} from './hall-views.js'
import {micPass} from './mic-pass.js'
import {integratedBeam,lensGlow,galleryGlow,bulbGlow} from './baked-beams.js'

// All RGB data are in the same display-referred space as the stage target.
// The silver panorama stores HDR radiance, not sRGB colour.
export function bakedStage(images,root,modelBytes,rig) {
  const packed=new Uint8Array(images.Props)
  const end=packed.indexOf(10)
  const {size,index}=JSON.parse(new TextDecoder().decode(packed.subarray(0,end)))
  if(size!==modelBytes)throw Error('Stage geometry changed')
  for(const [name,[start,n]] of Object.entries(index)){
    const vertices=name.startsWith('Lead ')?81*7:root.getObjectByName(name)?.geometry.attributes.position.count
    if(n!==vertices||start<0||end+1+start+n*3>packed.length)throw Error('Light map mismatch: '+name)
  }
  const maps={}
  for(const [name,image] of Object.entries(images)){
    if(name==='Props')continue
    const map=new T.Texture(image)
    map.flipY=false
    if(name==='Silver'||name==='Wire')map.wrapS=T.RepeatWrapping
    if(name==='Beam'||name==='Hall'){
      map.minFilter=T.LinearFilter
      map.generateMipmaps=false
    }
    map.needsUpdate=true
    maps[name]=map
  }
  const panorama=hallProjection(rig,maps.Hall)
  function apply(obj,part,shared){
    const uniforms={...shared}
    let shade,props=false
    if(part==='Valance'||part==='Velvet'){
      uniforms.surface={value:maps[part]}
      shade=part==='Velvet'?curtain:swag
    }else if(part==='Boards'){
      uniforms.surface={value:maps.Floor}
      uniforms.apron={value:maps.Apron}
      shade=deck
    }else if(part==='Chrome'||part==='Satin'){
      uniforms.surface={value:maps.Silver}
      shade=metal
    }else if(part==='Drivers'){
      uniforms.surface={value:maps.Drivers}
      shade=drivers
    }else if(part==='Grille'){
      uniforms.surface={value:maps.Wire}
      shade=grille
    }else{
      const [start,n]=index[obj.name]
      const tint=new Uint8Array(images.Props,end+1+start,n*3)
      obj.geometry.setAttribute('bakedTint',new T.BufferAttribute(tint,3,true))
      props=true
      shade=hardware
    }
    const screen=part==='SpeakerMesh'
    const double=['Velvet','Valance','Drivers','SpeakerMesh','RigMetal','BarnDoors'].includes(part)
    obj.material=new T.ShaderMaterial({
      name:part,uniforms,vertexShader,fragmentShader:common+shade,
      defines:{PROPS:+props,SATIN:+(part==='Satin'),LAMP:+(part==='Lamps'),WIRE:+screen,LENS:+(part==='Lens')},
      transparent:screen,depthWrite:!screen,side:double?T.DoubleSide:T.FrontSide
    })
  }
  return {maps,apply,panorama,micPass,integratedBeam,lensGlow,galleryGlow,bulbGlow}
}

const vertexShader=`
  varying vec3 P,N;
  #if PROPS
    attribute vec3 bakedTint;
    varying vec3 tint;
  #endif
  void main(){
    #if PROPS
      tint=bakedTint;
    #endif
    P=(modelMatrix*vec4(position,1.)).xyz;
    N=mat3(modelMatrix)*normal;
    gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
  }`
const common=`
  ${floorCueGLSL}
  varying vec3 P,N;
  uniform sampler2D surface;
  uniform vec3 mist;
  uniform float fogDensity,footlights,house,beamStrength,phase;
  float cue(){return .037+.225*footlights+.738*beamStrength;}
  vec3 air(vec3 c){
    vec3 d=(cameraPosition-P)*fogDensity;
    return mix(c,mist,1.-exp(-.5*dot(d,d)));
  }`
const curtain=`
  void main(){
    vec2 uv=vec2(.5+P.x/14.46,(P.y+.03)/6.35);
    float wave=floorCue(1.3*(floor(P.x/1.3)+.5));
    float glow=mix(wave,footlights,smoothstep(.15,2.4,P.y));
    vec3 rgb=texture2D(surface,uv).rgb;
    gl_FragColor=vec4(mix(vec3(.006,.003,.005),rgb,.78*glow+.22*beamStrength),1.);
  }`
const swag=`
  void main(){
    vec2 uv=vec2(.5+P.x/11.44,(P.y-3.98)/1.67);
    gl_FragColor=vec4(mix(vec3(.008,.003,.006),texture2D(surface,uv).rgb,footlights),1.);
  }`
const deck=hallSample+`
  uniform sampler2D apron,grainTex;
  void main(){
    float u=.5+P.x/14.4;
    vec3 c;
    if(P.y<-.001){
      c=texture2D(apron,vec2(u,1.+P.y/1.24)).rgb*(.099+.45*footlights+.45*beamStrength);
    }else{
      c=texture2D(surface,vec2(u,(1.38-P.z)/5.25)).rgb;
      c=c*c*(beamStrength/.60)+vec3(.006,.003,.002)*(1.-beamStrength);
      vec2 grain=P.xz*vec2(.068,1.82);
      float detail=texture2D(grainTex,grain).r+texture2D(grainTex,grain*vec2(.33,.51)).r;
      c*=.81+.19*detail;
      c*=1.-.61*smoothstep(.54,.94,phase);
      if(phase>.45&&abs(P.z+.014*P.x*P.x-1.355)<.60){
        float reach=smoothstep(.45,.69,phase);
        float lip=abs(P.z+.014*P.x*P.x-1.355);
        vec3 background=auditoriumColor(P-cameraPosition);
        c=mix(c,background+vec3(.017,.012,.008),reach*exp(-26.3*lip*lip)*.86);
      }
    }
    gl_FragColor=vec4(air(c),1.);
  }`
const drivers=`
  void main(){
    vec2 d=vec2(abs(P.x)-.915,P.z-.794);
    float u=dot(d,vec2(.946,-.324));
    float v=.707107*(P.y+dot(d,vec2(.324,.946))-.079);
    vec3 c=texture2D(surface,vec2(u/.62,v/.42)+.5).rgb;
    gl_FragColor=vec4(air(c)*cue(),1.);
  }`
const hardware=`
  varying vec3 tint;
  void main(){
    float level=cue();
    #if LAMP
      level=floorCue(P.x);
    #elif LENS
      level=.004+.996*beamStrength;
    #endif
    gl_FragColor=vec4(air(tint)*level,1.-.596*float(WIRE));
  }`
const grille=`
  void main(){
    vec2 uv=vec2(atan(P.x,P.z)*(14./6.2831853)+.5,(P.y-1.47)/.115);
    vec3 c=texture2D(surface,uv).rgb;
    gl_FragColor=vec4(air(c)*cue(),1.);
  }`
const metal=`
  uniform sampler2D grainTex;
  void main(){
    vec3 n=normalize(N),eye=normalize(cameraPosition-P);
    float satin=float(SATIN);
    float z=P.y-1.52;
    // The panorama already contains the light directions, flags and rims.
    vec3 r=normalize(reflect(-eye,n)-vec3(P.x*.38,z*.43,P.z*.38));
    vec2 uv=vec2(atan(r.x,r.z)/6.2831853,asin(clamp(r.y,-1.,1.))/3.14159265)+.5;
    float footprint=max(length(dFdx(r)),length(dFdy(r)));
    float distanceBias=smoothstep(1.7,6.,length(cameraPosition-P));
    float lod=clamp(log2(2.35+satin*3.8+min(.8,footprint)*50.)+distanceBias*.65,1.,5.3);
    // Filter small highlights before the final resolve. Keep the close-up crisp.
    float farView=smoothstep(1.3,3.1,length(cameraPosition-P));
    vec3 hdr=textureLod(surface,uv,max(lod,4.8*farView)).rgb;
    float rim=1.-clamp(dot(n,eye),0.,1.);
    vec3 f=mix(vec3(.72,.70,.67),vec3(.52,.476,.425),satin);
    vec3 c=16.*hdr*hdr*hdr*hdr*mix(f,vec3(1.),rim*rim*rim*rim*rim);
    c+=vec3(.012,.01,.008)*(.31+satin)+vec3(.17,.115,.076)*rim*rim*rim*rim;
    float shell=(1.-smoothstep(.043,.047,abs(P.x)))*(1.-smoothstep(.054,.07,abs(z)));
    c*=1.-.80*shell*smoothstep(.43,.88,abs(n.y))*(1.-smoothstep(.031,.039,abs(z)));
    c*=.30+.70*smoothstep(0.,.061,P.y);
    if(P.y<.041)c*=.84-.798*abs(n.y);
    vec2 groove=vec2(atan(P.x,P.z)*.005,P.y*3.1);
    float brushed=texture2D(grainTex,groove).r-.5;
    c*=1.+brushed*(.14+.24*satin)*(1.-distanceBias);
    c=pow(c/(c+.56),vec3(.56));
    c=mix(c,vec3(.39,.35,.31),farView*(.16+.19*rim));
    gl_FragColor=vec4(air(c)*cue(),1.);
  }`
