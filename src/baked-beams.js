import {hallSample} from './hall-views.js'

// Beam.png contains the cumulative cross-section of a cone, the two
// longitudinal profiles and the halo. Two endpoints replace the ray march.
// Depth clipping remains live so moving past the grille still masks the fog.
export const integratedBeam=`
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
  }`
export const lensGlow=`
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
  }`
export const galleryGlow=hallSample+`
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
  }`
export const bulbGlow=`
  uniform float house;
  uniform sampler2D bulbs;
  varying vec2 uvLamp;
  varying float scale;
  void main(){
    float a=smoothstep(.15,.55,scale);
    gl_FragColor=vec4(texture2D(bulbs,uvLamp+.5).rgb*4.*(.20+.89*a)*house,1.);
  }`
