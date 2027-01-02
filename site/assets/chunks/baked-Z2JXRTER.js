import{a as P,c as b,f as z,g as l}from"./chunk-5PJF3AAD.js";import{I as x,S as y,a as u,c as d,i as g,o as p,sa as h}from"./chunk-SPZJHHPH.js";import"./chunk-Y6SLVHK3.js";var S=`
  uniform sampler2D profile;
  uniform highp sampler2D zScene;
  uniform vec2 screenSize,clip;
  uniform float reach,slope,level,progress,primary;
  varying float cue;
  varying vec3 eye,exitPoint,mvExit;
  float integral(float t,float r){
    vec2 uv=vec2((clamp(t/3.4+.5,0.,1.)*255.+.5)/256.,(r*150.+1.5)/257.);
    return dot(texture2D(profile,uv).rg,vec2(65280.,255.)/32767.);
  }
  void main(){
    vec3 ray=normalize(exitPoint-eye);
    float z=texture2D(zScene,gl_FragCoord.xy/screenSize).r;
    float depth=clip.x*clip.y/(clip.y-z*(clip.y-clip.x));
    float farT=length(mvExit)*min(1.,depth/max(.001,-mvExit.z));
    float cross2=max(.00001,dot(ray.xz,ray.xz));
    float middle=-dot(eye.xz,ray.xz)/cross2;
    float speed=sqrt(cross2);
    float along=clamp(middle,0.,farT);
    float y=eye.y+along*ray.y;
    float radius=.086+max(0.,y)*slope;
    float r=length(eye.xz+middle*ray.xz)/radius;
    if(r>=1.7)discard;
    float a=max(-1.7,-middle*speed/radius);
    float b=min(1.7,(farT-middle)*speed/radius);
    if(b<=a)discard;
    float f=(eye.y+(middle+.5*(a+b)*radius/speed)*ray.y)/reach;
    if(f<0.||f>1.10)discard;
    vec2 fade=texture2D(profile,vec2((clamp(f,0.,1.)*255.+.5)/256.,.5/257.)).rg*(255./700.);
    float haze=(integral(b,r)-integral(a,r))/max(speed,.12);
    #if UPLIGHT
      float amount=haze*fade.g*cue*(.91+.49*smoothstep(.43,.60,progress));
      vec3 tint=vec3(1.,.70,.43);
    #else
      float amount=haze*fade.r*level*(.92+.19*primary);
      amount*=1.-smoothstep(.38,.66,progress);
      vec3 tint=mix(vec3(1.,.79,.575),vec3(1.,.87,.695),primary);
    #endif
    gl_FragColor=vec4(tint*amount,1.);
  }`,D=`
  varying vec2 offset;
  varying float forward;
  uniform sampler2D profile;
  uniform highp sampler2D zScene;
  uniform vec2 screenSize,clip;
  uniform float level;
  void main(){
    float z=texture2D(zScene,gl_FragCoord.xy/screenSize).r;
    float d=clip.x*clip.y/(clip.y-z*(clip.y-clip.x));
    float a=texture2D(profile,vec2(length(offset)/.53,.5/257.)).b;
    gl_FragColor=vec4(vec3(1.,.842,.657)*level*a*smoothstep(-.032,.04,d-forward),1.);
  }`,w=l+`
  uniform sampler2D gallery;
  varying vec3 ray;
  varying vec2 coord;
  uniform float blur;
  void main(){
    vec3 r=normalize(ray);
    vec3 c=auditoriumColor(r);
    if(r.z>.15){
      vec3 q=cameraPosition+r*(13.55-cameraPosition.z)/r.z;
      vec2 uv=vec2(.5+q.x/18.,(7.66-q.y)/10.);
      c+=texture2D(gallery,uv).rgb*smoothstep(.19,.62,r.z);
    }
    float y=(r.y+.092)/.16;
    c+=vec3(.039,.032,.029)*exp(-y*y)*blur;
    c+=.005*(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5);
    gl_FragColor=vec4(c,1.);
  }`,T=`
  uniform float house;
  uniform sampler2D bulbs;
  varying vec2 uvLamp;
  varying float scale;
  void main(){
    float a=smoothstep(.15,.55,scale);
    gl_FragColor=vec4(texture2D(bulbs,uvLamp+.5).rgb*4.*(.20+.89*a)*house,1.);
  }`;function X(c,C,F,L){let n=new Uint8Array(c.Props),s=n.indexOf(10),{size:_,index:v}=JSON.parse(new TextDecoder().decode(n.subarray(0,s)));if(_!==F)throw Error("Stage geometry changed");for(let[r,[e,a]]of Object.entries(v)){let o=r.startsWith("Lead ")?567:C.getObjectByName(r)?.geometry.attributes.position.count;if(a!==o||e<0||s+1+e+a*3>n.length)throw Error("Light map mismatch: "+r)}let t={};for(let[r,e]of Object.entries(c)){if(r==="Props")continue;let a=new x(e);a.flipY=!1,r==="Wire"&&(a.wrapS=g),(r==="Beam"||r==="Hall")&&(a.minFilter=p,a.generateMipmaps=!1),a.needsUpdate=!0,t[r]=a}let M=z(L,t.Hall);function k(r,e,a){let o={...a},i,m=!1;if(e==="Valance"||e==="Velvet")o.surface={value:t[e]},i=e==="Velvet"?R:W;else if(e==="Boards")o.surface={value:t.Floor},o.apron={value:t.Apron},i=V;else if(e==="Drivers")o.surface={value:t.Drivers},i=q;else if(e==="Grille")o.surface={value:t.Wire},i=j;else{let[G,O]=v[r.name],A=new Uint8Array(c.Props,s+1+G,O*3);r.geometry.setAttribute("bakedTint",new y(A,3,!0)),m=!0,i=U}let f=e==="SpeakerMesh",E=["Velvet","Valance","Drivers","SpeakerMesh","RigMetal","BarnDoors"].includes(e);r.material=new h({name:e,uniforms:o,vertexShader:B,fragmentShader:N+i,defines:{PROPS:+m,LAMP:+(e==="Lamps"),WIRE:+f,LENS:+(e==="Lens")},transparent:f,depthWrite:!f,side:E?d:u})}return{maps:t,apply:k,panorama:M,micPass:b,integratedBeam:S,lensGlow:D,galleryGlow:w,bulbGlow:T}}var B=`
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
  }`,N=`
  ${P}
  varying vec3 P,N;
  uniform sampler2D surface;
  uniform vec3 mist;
  uniform float fogDensity,footlights,house,beamStrength,phase;
  float cue(){return .037+.225*footlights+.738*beamStrength;}
  vec3 air(vec3 c){
    vec3 d=(cameraPosition-P)*fogDensity;
    return mix(c,mist,1.-exp(-.5*dot(d,d)));
  }`,R=`
  void main(){
    vec2 uv=vec2(.5+P.x/14.46,(P.y+.03)/6.35);
    float wave=floorCue(1.3*(floor(P.x/1.3)+.5));
    float glow=mix(wave,footlights,smoothstep(.15,2.4,P.y));
    vec3 rgb=texture2D(surface,uv).rgb;
    gl_FragColor=vec4(mix(vec3(.006,.003,.005),rgb,.78*glow+.22*beamStrength),1.);
  }`,W=`
  void main(){
    vec2 uv=vec2(.5+P.x/11.44,(P.y-3.98)/1.67);
    gl_FragColor=vec4(mix(vec3(.008,.003,.006),texture2D(surface,uv).rgb,footlights),1.);
  }`,V=l+`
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
  }`,q=`
  void main(){
    vec2 d=vec2(abs(P.x)-.915,P.z-.794);
    float u=dot(d,vec2(.946,-.324));
    float v=.707107*(P.y+dot(d,vec2(.324,.946))-.079);
    vec3 c=texture2D(surface,vec2(u/.62,v/.42)+.5).rgb;
    gl_FragColor=vec4(air(c)*cue(),1.);
  }`,U=`
  varying vec3 tint;
  void main(){
    float level=cue();
    #if LAMP
      level=floorCue(P.x);
    #elif LENS
      level=.004+.996*beamStrength;
    #endif
    gl_FragColor=vec4(air(tint)*level,1.-.596*float(WIRE));
  }`,j=`
  void main(){
    vec2 uv=vec2(atan(P.x,P.z)*(14./6.2831853)+.5,(P.y-1.47)/.115);
    vec3 c=texture2D(surface,uv).rgb;
    gl_FragColor=vec4(air(c)*cue(),1.);
  }`;export{X as bakedStage};
