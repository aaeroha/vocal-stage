import * as T from 'three'
import {hallRadiance} from './room.js'

// All surface functions return display-referred colours for a common theatrical grade.
// The 256px tile only supplies scalar noise. Shape and illumination live in world space.
function noiseTile() {
  let v=85443
  const pixels=new Uint8Array(256*256)
  for(let i=0;i<pixels.length;i++){
    v=(Math.imul(1664525,v)+1013904223)>>>0
    pixels[i]=v>>>24
  }
  const t=new T.DataTexture(pixels,256,256,T.RedFormat)
  t.wrapS=t.wrapT=T.RepeatWrapping
  t.generateMipmaps=true
  t.minFilter=T.LinearMipmapLinearFilter
  t.magFilter=T.LinearFilter
  t.needsUpdate=true
  return t
}
const shared={
  grainTex:{value:noiseTile()},
  phase:{value:0},
  clock:{value:0},
}
const vs=/*glsl*/`
  varying vec3 P,N;
  void main(){
    vec4 world=modelMatrix*vec4(position,1.);
    P=world.xyz;
    N=mat3(modelMatrix)*normal;
    gl_Position=projectionMatrix*viewMatrix*world;
  }
`
const common=hallRadiance+/*glsl*/`
  varying vec3 P,N;
  uniform sampler2D grainTex;
  uniform float phase;
  float noise2(vec2 uv){return texture2D(grainTex,uv/256.).r;}
  float sq(float x){return x*x;}
  float gauss(float x){return exp(-x*x);}
  float band(float x,float w,float blur){return 1.-smoothstep(w,w+blur,abs(x));}
  float hash(vec2 p){return fract(sin(dot(p,vec2(71.37,111.51)))*41952.654);}
  // The deck, body and lit dust all resolve the same three optical axes.
  float envelope(vec3 point,vec3 source,vec3 target,float slope){
    vec3 axis=normalize(target-source);
    vec3 r=point-source;
    float t=dot(axis,r);
    float v=length(r-t*axis)/max(.001,.086+t*slope);
    return (1.-smoothstep(.24,1.23,v))*(.84+.16*exp(-2.2*v*v));
  }
  void writeColor(vec3 c){
    float d=hash(gl_FragCoord.xy)-.5;
    float f=length(P-cameraPosition)*fogDensity;
    c=mix(c,mist,1.-exp(-f*f*.5));
    #if LAMP == 1
      c*=floorCue(P.x);
    #elif DECK == 0
      c*=.037+.225*footlights+.738*beamStrength;
    #endif
    #if WINGS == 1
      float fade=smoothstep(4.5,7.11,abs(P.x))*smoothstep(.38,.57,phase);
      if(fade>.0)c=mix(c,fromHall(normalize(P-cameraPosition)),fade);
    #endif
    gl_FragColor=vec4(max(c+(.01+.022*c)*d,0.),1.);
  }
`
// Keep the physical BRDF, including its Charlie sheen lobe. Add the eight
// narrow footlight washes in world coordinates before the final grade.
function velvet(part,mobile){
  const upper=part==='Valance'
  const mat=mobile?new T.MeshLambertMaterial({
    name:part,color:upper?0x9e0b16:0x810812,side:T.DoubleSide,fog:false,toneMapped:false
  }):new T.MeshPhysicalMaterial({
    name:part,color:upper?0x9e0b16:0x810812,metalness:0,roughness:.868,
    sheen:.97,sheenColor:0xce404e,sheenRoughness:.76,side:T.DoubleSide,
    fog:false,toneMapped:false
  })
  if(mobile)mat.defines=upper?{MOBILE_STAGE:1,SWAG:1}:{MOBILE_STAGE:1}
  mat.customProgramCacheKey=()=>part+'-ruby'
  mat.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,shared)
    const pre=common.slice(0,common.indexOf('  void writeColor'))
    shader.vertexShader='varying vec3 P,N;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      P=(modelMatrix*vec4(transformed,1.)).xyz;
      N=mat3(modelMatrix)*normal;
    `)
    shader.fragmentShader=shader.fragmentShader
      .replace('void main() {',pre+'\nvoid main() {')
      .replace('#include <opaque_fragment>',`
       vec3 nCloth=normalize(N);
       vec3 eye=normalize(cameraPosition-P);
       float facing=abs(dot(eye,nCloth));
       float brim=pow(clamp(1.-facing,0.,1.),2.);
       vec2 pFabric=vec2(P.x+.2*P.z,P.y);
       #ifdef MOBILE_STAGE
       float nap=.14*(noise2(pFabric*vec2(57.,16.))-.5);
       #else
       float nap=.088*(noise2(pFabric*vec2(57.,16.))-.5)
                +.116*(noise2(pFabric*vec2(285.,69.))-.5)
                +.10*(noise2(pFabric*vec2(19.,7.))-.5);
       #endif
       float front=clamp(.14+.88*nCloth.z,0.,1.);
       float houseEdge=1.-.7*smoothstep(4.44,5.54,abs(P.x));
       float pleat=clamp(.48+4.0*(P.z+2.45),0.,1.);
       float fold=(.32+.68*pleat)*(.44+.56*front);
       float hCloth=max(.01,P.y-.10);
       float lampX=1.30*(floor(P.x/1.30)+.5);
       float offX=P.x-lampX;
       float lampOn=floorCue(lampX)*(1.-smoothstep(4.66,5.01,abs(lampX)));
       float fanWidth=.058+.118*hCloth;
       float shaft=gauss(offX/fanWidth)*exp(-hCloth*.89);
       float halo=gauss(offX/(.19+.23*hCloth))*exp(-hCloth*.45);
       float hem=gauss(offX/.103)*gauss((hCloth-.04)/.28);
       float zone=gauss(P.x/3.73);
       float fall=smoothstep(.01,.12,P.y);
       vec3 cloth=vec3(.012,.006,.011);
       vec3 velvetLight=sqrt(max(outgoingLight,vec3(0.)));
       #ifdef SWAG
          float roll=smoothstep(-.7,1.,nCloth.y*.68+nCloth.z*.7);
          float detail=smoothstep(.07,.82,nCloth.z);
          float crest=(.16+.84*roll)*(.42+.58*detail);
          cloth+=vec3(.435,.019,.053)*crest*footlights*(.66+.48*zone);
          cloth+=vec3(.163,.028,.049)*pow(roll,5.)*footlights;
          cloth+=velvetLight*vec3(.71,.55,.69)*(.21+.79*crest);
          float borderLight=pow(abs(nCloth.y),6.)*smoothstep(.0,.42,nCloth.z);
          cloth+=vec3(.118,.038,.045)*borderLight*footlights;
          cloth*=vec3(.725,.574,.65)*(1.-.54*smoothstep(4.34,5.58,P.y));
       #else
          float section=clamp(floor(P.x/2.14+.5),-2.,2.);
          float drapeU=abs((P.x-section*2.14)/1.372);
          float gather=pow(max(0.,1.-drapeU*drapeU),.64);
          float edgeY=5.46-gather*(abs(section)<.5?1.18:(abs(section)>1.5?1.38:1.48));
          float occlusion=1.-.79*smoothstep(edgeY-.47,edgeY+.07,P.y);
          cloth+=velvetLight*vec3(.89,.71,.83)*(.35+.74*fold);
          cloth+=vec3(.369,.016,.043)*fold*(.52+.58*zone)*footlights;
          cloth+=vec3(.122,.013,.024)*brim*footlights*pleat;
          cloth+=vec3(.14,.012,.018)*zone*fold*beamStrength*gauss((P.y-3.1)/2.21);
          cloth*=vec3(.618,.532,.594)*(.91+.09*zone);
          cloth+=lampOn*(vec3(.198,.018,.026)*halo*fold+
               vec3(.346,.105,.069)*shaft*(.27+.73*fold)+vec3(.174,.089,.059)*hem);
          cloth*=occlusion*(.46+.54*fall);
       #endif
       cloth*=houseEdge*(1.+nap);

       outgoingLight=cloth;
       #include <opaque_fragment>
      `)
    if(upper&&!mobile)shader.defines.SWAG=1
  }
  return mat
}

const surfaces={
 Projector:/*glsl*/`
   void main(){
     vec3 V=normalize(cameraPosition-P),n=normalize(N);
     float up=max(0.,dot(n,normalize(vec3(.21,.41,.83))));
     float edge=pow(1.-clamp(abs(dot(n,V)),0.,1.),3.);
     float redEdge=pow(abs(dot(n,normalize(vec3(-.69,.06,.65)))),9.);
     float glint=pow(max(.0,dot(n,normalize(V+vec3(.61,-.3,.51)))),22.);
     vec3 c=vec3(.042,.039,.043)+vec3(.115,.103,.086)*(up+.63*edge);
     c+=vec3(.087,.012,.014)*redEdge+vec3(.37,.32,.27)*glint;
     for(int i=0;i<3;i++){
       vec3 d=sources[i]-P;
       c+=vec3(.62,.42,.26)*beamStrength*exp(-dot(d,d)*28.)*max(0.,dot(n,normalize(d)));
     }
     writeColor(c);
   }
`,
 Lens:/*glsl*/`
   void main(){
     float d=min(length(P-sources[0]),min(length(P-sources[1]),length(P-sources[2])));
     float rings=.91+.09*cos(d*380.);
     vec3 c=vec3(.08,.063,.056)+vec3(1.7,1.46,1.16)*beamStrength*rings*(1.-smoothstep(.127,.157,d)*.38);
     writeColor(c);
   }
`,
 Boards:/*glsl*/`
void main(){
    vec3 V=normalize(cameraPosition-P);
    vec2 uv=P.xz;
    if(P.y<-.001){
      float y=-P.y;
      float slat=mod(P.x+.12,.24);
      float seams=smoothstep(.0,.009,min(slat,.24-slat));
      float wash=gauss((y-.24)/.42)*gauss(P.x/3.5);
      float grain=noise2(P.xy*vec2(38.,2.8));
      vec3 apron=vec3(.054,.027,.02)+vec3(.16,.069,.032)*wash*(.46+.47*grain)*(.62+.38*seams);
      apron+=vec3(.138,.075,.04)*gauss((y-.119)/.009)*wash;
      writeColor(apron*(1.-.64*smoothstep(.51,1.05,y))*(.099+.45*footlights+.45*beamStrength));
      return;
    }
    float board=(1.36-uv.y)/.18;
    float id=floor(board);
    float t=fract(board);
    float variation=hash(vec2(id,.184));
    float joint=fract(uv.x/2.54+variation);
    float knot=hash(vec2(id,floor(uv.x/2.54+variation)+.54));
    float x=uv.x+.2*id;
    float radial=length(vec2((joint-.45)*10.,(t-knot)*2.5));
    #ifdef MOBILE_STAGE
    float line=t+.061*sin(3.*x+id)+.16*gauss(radial*1.35);
    vec2 samplePt=vec2(x,line+id*3.);
    float streak=noise2(samplePt*vec2(5.,30.));
    float banding=noise2(samplePt*vec2(.73,5.));
    float grain=noise2(samplePt*vec2(16.2,91.));
    float wood=.633+.20*variation+.10*knot+.18*banding+.147*streak+.155*grain-.19*gauss(radial*3.1);
    #else
    float swirl=.16*gauss(radial*1.35);
    float irregular=(noise2(vec2(x*.85,id+1.5*t))-.5)*.117+
                    (noise2(uv*vec2(4.,28.))-.5)*.018;
    float line=t+.061*sin(3.*x+id)+irregular+swirl;
    vec2 samplePt=vec2(x,line+id*3.);
    float annual=line*88.+3.6*noise2(samplePt*vec2(1.7,3.9));
    float rings=sin(annual)*(.5+.5*noise2(uv*vec2(9.,35.)))*(1.-smoothstep(.6,4.,fwidth(annual)));
    float streak=noise2(samplePt*vec2(5.,30.));
    float banding=noise2(samplePt*vec2(.73,5.));
    float grain=noise2(samplePt*vec2(16.2,91.));
    float pores=noise2(samplePt*vec2(86.,120.));
    float wood=(.633+.20*variation+.10*knot+.18*banding+.147*streak+.155*grain+
              .11*(pores-.5)+.058*rings-.19*gauss(radial*3.1));
    #endif
    float gap=min(t,1.-t);
    float deriv=min(fwidth(board),.48);
    float groove=(1.-smoothstep(.003,.012+deriv,gap))/(1.+32.*deriv);
    float endgap=1.-smoothstep(.0,.0007+fwidth(uv.x)*.35,min(joint,1.-joint));
    float bevel=gauss((t-.034)/(.009+.34*deriv))*(1.-smoothstep(.02,.2,deriv));
    float wear=noise2(uv*vec2(32.,47.));
    float softness=noise2(uv*vec2(7.,23.))-.5;
    // The penumbra comes from actual cone cross sections on the floor.
    // Shadows are projected from each optical centre through the pole and head.
    float pool=0.,shadowed=0.;
    for(int i=0;i<3;i++){
      vec3 src=sources[i];
      float energy=(i==1?.49:.255)*envelope(P,src,targets[i],slopes[i]);
      float height=1.52;
      vec2 head=-src.xz*height/(src.y-height);
      float u=clamp(dot(uv,head)/dot(head,head),0.,1.);
      float offset=length(uv-u*head);
      float pole=1.-smoothstep(.008,.028+u*.026,offset);
      float cap=1.-smoothstep(.047,.122,length(uv-head));
      shadowed+=energy*max(.92*pole,.79*cap);
      pool+=energy;
    }
    float core=gauss(length(uv)/.51);
    float warm=gauss(length(uv)/1.83);
    float poolLight=beamStrength*max(0.,pool-shadowed);
    float finish=wood*(1.-.35*groove-.13*endgap);
    vec3 c=(vec3(.052,.027,.021)+vec3(.14,.064,.042)*warm)*finish;
    c*=.052+.11*house+.838*beamStrength;
    c+=vec3(.927,.757,.512)*poolLight*(.84+.09*core)*finish;
    c+=vec3(.167,.112,.069)*bevel*(warm+poolLight)*(.31+streak)*beamStrength;
    c+=vec3(.087,.073,.054)*(grain+wear*.32)*poolLight;
    float shoe=gauss(length(uv)/.144);
    c*=1.-.82*shoe;
    c*=1.-.71*(1.-smoothstep(.132,.173,length(uv)));
    // A restrained reflection directly below the stand breaks along the grain.
    float offset=abs(uv.x*V.z-uv.y*V.x+softness*.011);
    float reflection=gauss(offset/(.013+.069*abs(uv.y)))*smoothstep(.12,.22,uv.y);
    c+=vec3(.19,.132,.093)*reflection*(.34+.67*grain)*poolLight;
    c*=1.-.51*smoothstep(1.72,2.38,-uv.y);
    c*=1.-.89*smoothstep(2.4,6.18,abs(uv.x));
    vec2 m=vec2(abs(P.x)-.915,P.z-.794);
    vec2 box=abs(mat2(.946,.324,-.324,.946)*m)-vec2(.323,.222);
    c*=1.-.85*gauss(length(max(box,vec2(0.)))/.092);
    c*=1.-.71*smoothstep(.98,1.48,P.z+.014*P.x*P.x);
    c*=1.-.61*smoothstep(.54,.94,phase);
    c*=1.-.70*smoothstep(1.33,4.24,abs(P.x));
    float lip=abs(P.z+.014*P.x*P.x-1.355);
    c+=vec3(.21,.115,.061)*gauss(lip/.007)*beamStrength;
    c+=vec3(.012,.008,.006)*smoothstep(.91,1.27,P.z)*house;
    if(phase>.45){
      float reach=smoothstep(.45,.69,phase);
      float veil=reach*gauss(lip/.195);
      vec3 background=texture2D(hall,gl_FragCoord.xy/screenSize).rgb;
      c=mix(c,background+vec3(.017,.012,.008),veil*.86);
      c+=vec3(.047,.031,.022)*reach*gauss((lip-.046)/.026);
    }
    writeColor(c);
  }

`,
 StageLip:/*glsl*/`
void main(){
    vec3 v=normalize(cameraPosition-P);
    float line=gauss((P.y+.014)/.006)+.56*gauss((P.y+.17)/.004);
    float glint=gauss((P.x+v.x-.28)/.36);
    float sp=.11+.52*gauss((P.x+v.x)/1.5)+.57*glint;
    float uneven=noise2(P.xy*vec2(9.,140.))*.28+noise2(P.xy*220.)*.21;
    vec3 c=vec3(.97,.672,.395)*sp*(.29+line)*(.74+uneven);
    c+=vec3(.4,.335,.325)*glint*line;
    writeColor(c);
  }

`,
 Cabinet:/*glsl*/`
   void main(){
     vec3 V=normalize(cameraPosition-P),n=normalize(N);
     float edge=pow(clamp(1.-abs(dot(V,n)),0.,1.),3.);
     float key=max(.0,dot(n,normalize(sources[1]-P)));
     float grain=noise2((P.xy+P.zz*.45)*550.);
     vec3 c=vec3(.046,.044,.045)+vec3(.118,.105,.093)*(key+edge*.65)*(.7+.6*grain);
     float side=abs(P.x)-.915;
     float x=.946*side-.324*(P.z-.794);
     float z=.324*side+.946*(P.z-.794);
     float inset=band(x,.275,.005)*band(P.y-.14,.091,.005)*smoothstep(.216,.222,z);
     c*=1.-.56*inset;
     float bevel=gauss((abs(x)-.306)/.003)+gauss((P.y-.299)/.004);
     c+=vec3(.086,.077,.064)*bevel*smoothstep(.214,.222,z);
     c+=vec3(.012,.012,.014)*noise2(P.xy*120.);
     c+=vec3(.098,.053,.025)*edge;
     c*=smoothstep(-.05,.108,P.y);
     if(P.z<-.9)c+=vec3(.157,.036,.022)*smoothstep(.052,.15,P.y)*floorCue(P.x);
     else{
       float ventR=length(vec2(x,(z-.153)*1.3));
       float slot=smoothstep(.28,.65,sin(ventR*840.))*(1.-smoothstep(.003,.009,fwidth(ventR)));
       c*=1.-.57*slot*(1.-smoothstep(.051,.06,ventR))*smoothstep(.24,.28,P.y);
       c+=vec3(.045,.037,.031)*(.32+.68*key);
     }
     writeColor(c);
   }
`,
 SpeakerMesh:/*glsl*/`
   void main(){
     vec3 V=normalize(cameraPosition-P),n=normalize(N);
     float x=.946*(abs(P.x)-.915)-.324*(P.z-.794);
     float z=.324*(abs(P.x)-.915)+.946*(P.z-.794);
     vec2 st=vec2(x,(P.y+z-.079)*.7071)/.0059;
     float footprint=max(length(dFdx(st)),length(dFdy(st)));
     st.y*=1.155;
     st.x+=mod(floor(st.y),2.)*.5;
     vec2 q=fract(st)-.5;
     q.y*=.866;
     float r=length(q);
     float detail=1.-smoothstep(.23,.58,footprint);
     float wire=mix(.404,smoothstep(.321,.468,r),detail);
     float glint=gauss((r-.416)/.059)*(.5+.5*normalize(vec2(.001)+q).y);
     float key=max(0.,dot(n,normalize(sources[1]-P)));
     float f=1.-abs(dot(V,n));
     vec3 metal=vec3(.185,.183,.191)*(.76+key*.55+f*.42)+vec3(.32,.33,.31)*mix(.13,glint,detail);
     writeColor(metal);
     gl_FragColor.a=wire;
   }
`,
 Drivers:/*glsl*/`
   void main(){
     vec3 n=normalize(N),V=normalize(cameraPosition-P);
     if(!gl_FrontFacing)n=-n;
     float x=.946*(abs(P.x)-.915)-.324*(P.z-.794);
     float z=.324*(abs(P.x)-.915)+.946*(P.z-.794);
     float slant=(P.y+z-.079)*.707107;
     float r=length(vec2(abs(x)-.147,slant));
     float k=abs(dot(n,normalize(V+normalize(sources[1]-P))));
     float spec=pow(k,33.);
     float rolled=gauss((r-.113)/.009)+.45*gauss((r-.044)/.003);
     vec3 cone=vec3(.035,.035,.041)+vec3(.56,.54,.50)*(.29*rolled+.86*spec+.13*gauss(r/.033));
     if(abs(x)<.059&&slant>.078)cone=vec3(.032,.031,.034)+vec3(.16,.149,.14)*pow(k,5.);
     writeColor(cone);
   }
`,
 HeatSink:/*glsl*/`
   void main(){
     vec3 n=normalize(N),V=normalize(cameraPosition-P);
     float edge=pow(1.-abs(dot(n,V)),2.);
     float k=abs(dot(n,normalize(V+vec3(.2,1.,.46))));
     float rear=abs(n.z);
     vec3 base=vec3(.033,.033,.036)+vec3(.11,.094,.084)*pow(k,6.);
     base+=vec3(.098,.09,.082)*smoothstep(.68,.95,rear);
     writeColor(base+.026*edge);
   }
`,
 Sockets:/*glsl*/`
   void main(){
     writeColor(vec3(.051,.112,.17)+vec3(.12,.23,.37)*abs(normalize(N).y));
   }
`,
 RigMetal:/*glsl*/`
   void main(){
     vec3 n=normalize(N),V=normalize(cameraPosition-P);
     float gloss=pow(max(0.,dot(n,normalize(V+normalize(sources[1]-P)))),8.);
     writeColor(vec3(.11,.095,.073)+vec3(.42,.33,.23)*gloss);
   }
`,
 Lamps:/*glsl*/`
   void main(){
     vec2 local=vec2(mod(P.x,1.30)-.65,P.z+2.01);
     float core=1.-smoothstep(.032,.086,length(local));
     writeColor(vec3(.93,.39,.115)+vec3(.39,.40,.25)*core);
   }
`,
 Cable:/*glsl*/`
   void main(){
     vec3 n=normalize(N),V=normalize(cameraPosition-P);
     float gleam=pow(max(0.,dot(n,normalize(V+normalize(sources[1]-P)))),14.);
     vec3 rubber=vec3(.024,.022,.021)+vec3(.36,.25,.16)*gleam+.054*max(0.,n.y);
     writeColor(rubber*(1.-.88*smoothstep(1.7,5.47,abs(P.x))));
   }
`,
 Grille:/*glsl*/`
void main(){
    vec3 V=normalize(cameraPosition-P),n=normalize(N);
    float z=P.y-1.520;
    float theta=atan(P.x,P.z);
    // Crossed wire at a fixed metric pitch. Suppress unresolved detail at distance.
    vec2 s=vec2(theta*142.,z*3680.);
    vec2 t=vec2(s.x+s.y,s.x-s.y);
    float visible=1.-smoothstep(1.75,4.4,max(fwidth(t.x),fwidth(t.y)));
    float wire=pow(max(0.,max(cos(t.x),cos(t.y))),1.75);
    float mesh=mix(.41,wire,visible);
    float side=max(0.,dot(n,normalize(vec3(.81,1.,-.66))));
    float edge=abs(fract(z/.011+.5)-.5);
    float cavity=1.-.84*smoothstep(.05,.4,edge);
    float upper=smoothstep(.032,.067,z);
    float depth=pow(max(0.,dot(n,V)),.5);
    vec3 c=vec3(.024,.022,.022)+vec3(1.,.91,.83)*(.072+.053*side+upper*.23)*mesh;
    writeColor(c*(.56+.44*depth)*(.52+.48*cavity));
  }

`,
 Rubber:/*glsl*/`
  void main(){writeColor(vec3(.029,.022,.021)+vec3(.042)*max(0.,normalize(N).x));}
`
}
const polished=/*glsl*/`
uniform sampler2D probe;
  const float pi=3.14159265;
  // Fourth-root RGB encoding preserves the range of the hot light sources.
  vec3 incoming(vec3 r,float rough){
    vec2 uv=vec2(atan(r.x,r.z)/6.2831853,asin(clamp(r.y,-1.,1.))/pi)+.5;
    float footprint=max(length(dFdx(r)),length(dFdy(r)));
    float lod=clamp(log2(163.*(rough*rough+min(.31,footprint)*.24)),.1,4.35);
    vec3 pixel=textureLod(probe,uv,lod).rgb;
    return 16.*pixel*pixel*pixel*pixel;
  }
  float highlight(vec3 n,vec3 V,vec3 L,float width) {
    vec3 H=normalize(V+L);
    float nh=max(.0,dot(n,H));
    float size=width*width;
    float lobe=size/(1.+nh*nh*(size-1.));
    return lobe*lobe*max(0.,dot(n,L));
  }
  vec3 photograph(vec3 c){
    // Soft highlight roll-off, with a mostly neutral silver shoulder.
    c=max(vec3(.0),c);
    return pow(c/(c+.56),vec3(.56));
  }
  void main(){
    vec3 V=normalize(cameraPosition-P);
    vec3 N0=normalize(N);
    float satin=float(SATIN);
    vec2 coord=vec2(atan(P.x,P.z)*.042,P.y);
    float machining=noise2(coord*vec2(27.,1320.))-.5;
    float hair=noise2(coord*vec2(180.,2833.))-.5;
    float burnish=noise2(coord*vec2(372.,119.))-.5;
    float blemish=noise2(coord*vec2(96.,109.))-.5;
    // Stop subpixel lathe marks and narrow studio highlights from sparkling
    // on the long tubes. Leave the base, collar and head at full detail.
    float tube=smoothstep(.096,.104,P.y)*(1.-smoothstep(.88,.892,P.y))
      +smoothstep(.95,.96,P.y)*(1.-smoothstep(1.385,1.398,P.y));
    float unresolved=tube*smoothstep(.00022,.0012,fwidth(P.y));
    machining*=1.-unresolved;
    hair*=1.-unresolved;
    burnish*=1.-.85*unresolved;
    blemish*=1.-.75*unresolved;
    float roll=abs(P.x)-.004;
    float spine=gauss(roll/.00095)*smoothstep(.026,.034,abs(P.z))*(1.-smoothstep(.046,.068,abs(P.y-1.52)));
    N0=normalize(N0+vec3(sign(P.x)*.18*spine,0.,0.));
    vec3 n=normalize(N0+vec3(burnish*.006,(machining+hair*.65)*(.008+.018*satin),blemish*.004));
    float nv=clamp(dot(n,V),0.,1.);
    float z=P.y-1.52;
    float head=smoothstep(1.43,1.455,P.y);
    float rough=.128+.078*satin+.021*blemish+.012*machining+.068*unresolved;
    vec3 r=reflect(-V,n);
    // Offset the virtual studio flags for the height of the sampled surface.
    r=normalize(r+vec3(-P.x*.38,-z*.43,-P.z*.38));
    vec3 spec=incoming(r,rough);
    vec3 f0=mix(vec3(.72,.70,.67),vec3(.52,.476,.425),satin);
    vec3 F=f0+(vec3(1.)-f0)*pow(1.-nv,5.);
    vec3 light=spec*F;
    float spread=min(.12,.28*length(fwidth(n)));
    float shine=0.,fill=0.;
    for(int i=0;i<3;i++){
      vec3 key=normalize(sources[i]-P);
      float profile=envelope(P,sources[i],targets[i],slopes[i]);
      float amount=(i==1?.5:.25)*(.23+.77*profile);
      shine+=amount*highlight(n,V,key,rough*.39+.014+spread)*(.061/(.061+spread));
      fill+=amount*(.24*highlight(n,V,key,.25)+.032*max(0.,dot(n,key)));
    }
    light+=vec3(1.,.849,.629)*beamStrength*(15.*shine+fill);
    light+=vec3(.012,.01,.008)*(.31+satin);
    light+=vec3(.17,.115,.076)*pow(1.-nv,4.);
    float stripWidth=.016+min(.09,fwidth(r.y)*.65)*tube;
    light+=vec3(1.,.75,.48)*(.7*gauss((r.y-.83)/.085)+.96*gauss((r.y+.47)/stripWidth)*.016/stripWidth);
    // The lower shell catches a softened reflection of its own cradle.
    float shell=1.-smoothstep(.043,.047,abs(P.x));
    float rim=1.-smoothstep(.031,.039,abs(z));
    float under=gauss((z+.061)/.016);
    // Intersect a reflected ray with the cradle tangent and the spindle planes.
    // Their sizes and heights are taken from the metric model.
    if(z<-.033 && z>-.075 && r.y<-.01){
      vec2 reflected=P.xz+r.xz*((1.438-P.y)/r.y);
      float contact=band(reflected.y,.008,.003)*band(reflected.x,.023,.013);
      vec3 bounce=vec3(1.,.61,.34)*(.006+.23*gauss((reflected.y-.005)/.0019)+.066*gauss(reflected.y/.003));
      light=mix(light,bounce,.77*contact);
    }
    if(z<-.015 && z>-.070 && abs(P.x)<.044 && abs(r.x)>.05){
      vec2 ref=P.zy+r.zy*((sign(r.x)*.051-P.x)/r.x);
      float cradle=band(ref.x,.006,.003)*band(ref.y-1.482,.014,.017);
      float railLight=gauss((ref.x+.007)/.0014);
      light=mix(light,vec3(.008,.003,.002)+vec3(1.,.57,.25)*railLight,.86*cradle);
    }
    light*=1.-under*shell*.60;
    light+=under*shell*vec3(.35,.15,.046)*gauss((r.x+.37)/.34)*gauss((r.y+.75)/.14);
    light+=shell*vec3(1.,.014,.003)*.61*gauss((r.z-.051)/.10)*smoothstep(.0,.6,r.x);
    light+=vec3(1.,.78,.53)*3.2*gauss(length(r-normalize(vec3(.32,.68,-.58)))/.097);
    light+=vec3(1.,.69,.412)*.76*gauss(length(r-normalize(vec3(.44,.55,.69)))/.19);
    light+=vec3(1.,.76,.51)*.245*max(0.,n.y)*head*gauss((z-.061)/.017);
    light+=vec3(1.,.84,.64)*2.1*gauss(length(r-normalize(vec3(.4,.36,-.8)))/.08);
    light+=vec3(1.,.78,.53)*2.8*gauss(length(r-normalize(vec3(.23,.30,.9)))/.125);
    float sideSlot=abs(atan(P.x,abs(P.z)));
    float rail=(1.-smoothstep(.084,.117,sideSlot))*(1.-smoothstep(.043,.061,abs(z)));
    if(abs(z)<.066 && shell>.5){
      float cavity=smoothstep(.43,.88,abs(n.y))*rim;
      light*=1.-.80*cavity;
      float width=.00043+fwidth(P.x)*.52;
      float joint=gauss(roll/width)*.00043/width;
      light*=1.-joint*.39*(1.-smoothstep(.042,.065,abs(z)));
      light+=rail*vec3(.26,.177,.10)*(.19+.81*smoothstep(-.044,.051,z));
    }
    light*=.30+.70*smoothstep(0.,.061,P.y);
    if(P.y<.041)light*=.84-.798*abs(n.y);
    // Shaded joints and the knurled collar have less of a mirror response.
    float joint=gauss((P.y-1.433)/.003)+gauss((P.y-.949)/.004)+gauss((P.y-.092)/.004);
    light*=1.-.47*joint;
    light*=1.+.08*machining+.05*burnish;
    writeColor(photograph(light));
  }
`

export function shadeStage(root,probe,room) {
  if(probe){
    probe.wrapS=T.RepeatWrapping
    probe.colorSpace=T.NoColorSpace
  }
  shared.probe={value:probe}
  Object.assign(shared,room.uniforms)
  root.traverse(obj=>{
    if(!obj.isMesh||obj.layers.isEnabled(2))return
    const part=obj.userData.role||obj.name
    if(!room.baked&&(part==='Velvet'||part==='Valance')){
      obj.material.dispose()
      obj.material=velvet(part,room.mobile)
      return
    }
    const fragment=surfaces[part]||(['FlyBar','Projector','BarnDoors'].includes(part)?surfaces.Projector:polished)
    // Rebuild normals for the joined hardware. The shell has analytic split
    // normals from Blender at the rounded aperture boundaries. Preserve them.
    const g=obj.geometry
    if(['Grille','Satin','Cable','Lamps','Rubber'].includes(part))g.computeVertexNormals()
    else if(part==='Chrome'){
      const cast=g.getAttribute('normal').clone()
      g.computeVertexNormals()
      const a=g.attributes.position,b=g.attributes.normal
      for(let j=0;j<a.count;j++)if(a.getY(j)>1.42)
        b.setXYZ(j,cast.getX(j),cast.getY(j),cast.getZ(j))
    }
    obj.material.dispose()
    const meshScreen=part==='SpeakerMesh'
    if(room.baked&&part!=='Chrome'&&part!=='Satin')room.baked.apply(obj,part,shared)
    else obj.material=new T.ShaderMaterial({
      uniforms:shared,
      defines: {LAMP:part==='Lamps'?1:0,DECK:part==='Boards'?1:0,SATIN:part==='Satin'?1:0,WINGS:['Boards','Velvet','StageLip'].includes(part)?1:0},
      name:part,
      vertexShader:vs,
      fragmentShader:common+fragment,
      transparent:meshScreen,depthWrite:!meshScreen,
      side:['Drivers','SpeakerMesh','RigMetal','BarnDoors'].includes(part)?T.DoubleSide:T.FrontSide
    })
    if(room.mobile&&!room.baked&&part==='Boards')obj.material.defines.MOBILE_STAGE=1
    obj.updateMatrix()
    obj.matrixAutoUpdate=false
  })
  // Both service leads start within their strain relief, settle onto the deck
  // and turn behind the wings. Reuse the same black elastomer as the mic lead.
  const jacket=root.getObjectByName('Cable')?.material
  for(const s of [-1,1]){
    const path=[[1.2045,.104,.991],[1.224,.1,1.046],[1.265,.051,1.094],[1.351,.0103,1.125],
      [1.679,.0103,1.04],[1.91,.0103,.835],[2.18,.0103,.767],[2.59,.0103,.807],
      [3.36,.0103,.62],[4.33,.0103,.275],[5.62,.0103,-1.03],[6.26,.0103,-2.86]]
    const curve=new T.CatmullRomCurve3(path.map(([x,y,z])=>new T.Vector3(x*s,y,z)),false,'centripetal')
    const point=curve.getPoint.bind(curve)
    curve.getPoint=(t,out)=>{const a=point(t,out);a.y=Math.max(.0103,a.y);return a}
    const cable=new T.Mesh(new T.TubeGeometry(curve,room.mobile?80:156,.010,room.mobile?6:12,false),jacket)
    cable.name=s<0?'Lead L':'Lead R'
    room.baked?.apply(cable,'Cable',shared)
    root.add(cable)
  }
}

// Air currents evolve in time even when the camera rests. Normalized particle
// coordinates keep the full dust cloud inside the changing beam cross-section.
export function createHaze(scene,depth,budget) {
  let seed=2147
  const rand=()=>{seed=(seed*16807)%2147483647;return seed/2147483647}
  const vertices=[],sizes=[],slots=[]
  const count=budget?(budget.profile==='low'?192:budget.profile==='tablet'?360:288):matchMedia("(max-width: 890px)").matches?513:1287
  for(let i=0;i<count;i++){
    vertices.push(Math.sqrt(rand()),rand(),rand()*Math.PI*2)
    sizes.push(rand())
    slots.push(i%3)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geo.setAttribute('size',new T.Float32BufferAttribute(sizes,1))
  geo.setAttribute('slot',new T.Float32BufferAttribute(slots,1))
  const dust=new T.Points(geo,new T.ShaderMaterial({
    uniforms:{...shared,worldDepth:{value:depth},defocusAmount:{value:0}},
    defines:{OVERLAY:depth?1:0},
    depthTest:!depth,depthWrite:false,transparent:true,blending:T.AdditiveBlending,
    vertexShader:`
      attribute float size,slot;
      uniform vec2 screenSize;
      uniform float phase,clock,beamStrength,slopes[3],defocusAmount;
      uniform vec3 sources[3],targets[3];
      varying float strength;
      void main(){
        float t=fract(position.y+clock*(.006+.012*size));
        float angle=position.z+clock*.12+.19*sin(clock*.8+position.z);
        int i=int(slot+.5);
        vec3 delta=sources[i]-targets[i];
        vec3 tangent=normalize(cross(delta,vec3(0.,0.,1.)));
        vec3 bitangent=normalize(cross(delta,tangent));
        float rad=(.84+.075*sin(clock*.73+position.y*14.))*position.x*(1.-t)*length(delta)*slopes[i];
        vec3 p=mix(targets[i],sources[i],t)+(cos(angle)*tangent+sin(angle)*bitangent)*rad;
        p+=.021*normalize(delta)*sin(clock*1.08+position.z);
        vec4 mv=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp((6.3+16.*size*size)/max(.29,-mv.z),1.12,4.95);
        float fade=smoothstep(.012,.17,t)*(1.-smoothstep(.75,.96,t));
        strength=(.078+.52*pow(size,4.))*fade*beamStrength*(1.-smoothstep(.33,.61,phase))
          *(.77+.23*sin(clock*1.91+position.z*7.));
        #if OVERLAY
          float spread=1.+2.*defocusAmount;
          gl_PointSize*=spread;
          strength/=spread*spread;
          // Avoid bright moving points crossing the narrow chrome silhouette.
          vec4 a=projectionMatrix*viewMatrix*vec4(0.,0.,0.,1.);
          vec4 b=projectionMatrix*viewMatrix*vec4(0.,1.60,0.,1.);
          vec2 rel=.5*screenSize*(gl_Position.xy/gl_Position.w-a.xy/a.w);
          vec2 axis=.5*screenSize*(b.xy/b.w-a.xy/a.w);
          float u=clamp(dot(rel,axis)/max(1.,dot(axis,axis)),0.,1.);
          float r=mix(.016,.078,smoothstep(.84,.90,u));
          r*=.5*screenSize.y*projectionMatrix[1][1]/max(.1,mix(a.w,b.w,u));
          strength*=smoothstep(r+3.,r+8.,length(rel-u*axis));
        #endif
      }
`,
    fragmentShader:`
      varying float strength;
      uniform highp sampler2D worldDepth;
      void main(){
        #if OVERLAY
          if(gl_FragCoord.z>texelFetch(worldDepth,ivec2(gl_FragCoord.xy),0).r)discard;
        #endif
        vec2 p=gl_PointCoord-.5;
        gl_FragColor=vec4(vec3(1.,.89,.71),strength*exp(-16.*dot(p,p)));
      }
`
  }))
  dust.frustumCulled=false
  if(depth)dust.layers.set(3)
  dust.renderOrder=3
  scene.add(dust)
  return (progress,t,defocus=0)=>{
    dust.material.uniforms.defocusAmount.value=defocus
    shared.phase.value=progress
    shared.clock.value=t
    dust.visible=progress<.61
  }
}
