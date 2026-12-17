// Offline only. Render the authored stage materials to world-space maps.
// Nothing in this module is loaded by the public entry point.
import * as T from 'three'
import {GLTFLoader} from '../vendor/loaders/GLTFLoader.js'
import {loadSceneResources} from '../src/stage-assets.js'
import {mobileBudget} from '../src/mobile.js'
import {auditorium} from '../src/room.js'
import {shadeStage} from '../src/surfaces.js'

export async function bake(save) {
  const renderer=new T.WebGLRenderer({antialias:false})
  renderer.debug.onShaderError=(gl,p,vs,fs)=>{
    throw Error(gl.getShaderInfoLog(vs)+gl.getShaderInfoLog(fs)+gl.getProgramInfoLog(p))
  }
  renderer.setSize(64,64)
  const [bytes,image]=await loadSceneResources()
  const {scene:root}=await new GLTFLoader().parseAsync(bytes,'')
  const scene=new T.Scene(),lens=new T.PerspectiveCamera(42,1,.072,36)
  const probe=new T.Texture(image)
  probe.needsUpdate=true
  lens.position.set(-.6,1.34,5.1)
  lens.lookAt(0,1.25,0)
  const hall=auditorium(scene,renderer,root,mobileBudget({},390))
  shadeStage(root,probe,hall)
  scene.add(root)
  hall.resize()
  hall.draw(lens,.2,1.18,false)
  const get=name=>root.getObjectByName(name)
  const uniforms=get('Boards').material.uniforms
  uniforms.fogDensity.value=0
  const screen=new T.PlaneGeometry(2,2)
  renderer.setClearColor(0,0)
  async function capture(name,w,h,object,camera=lens){
    const target=new T.WebGLRenderTarget(w,h)
    renderer.setRenderTarget(target)
    object.frustumCulled=false
    renderer.render(object,camera)
    const pixels=new Uint8Array(w*h*4)
    renderer.readRenderTargetPixels(target,0,0,w,h,pixels)
    renderer.setRenderTarget(null)
    target.dispose()
    if(!pixels.some((v,i)=>v&&i%4!==3))throw Error('Empty map: '+name)
    // Extend fabric across a narrow guard band for mip filtering.
    if(name==='Velvet'||name==='Valance'){
      for(let pass=0;pass<3;pass++){
        const src=pixels.slice()
        for(let i=0;i<pixels.length;i+=4)if(!src[i+3]){
          for(const j of [i-4,i+4,i-4*w,i+4*w])if(src[j+3]){
            pixels.set(src.subarray(j,j+4),i)
            break
          }
        }
      }
    }
    const canvas=document.createElement('canvas')
    canvas.width=w;canvas.height=h
    const ctx=canvas.getContext('2d',{alpha:false})
    ctx.putImageData(new ImageData(new Uint8ClampedArray(pixels.buffer),w,h),0,0)
    const uri=canvas.toDataURL('image/webp',({Floor:.92,Silver:.96,Wire:.95})[name]??.93)
    if(!uri.startsWith('data:image/webp;'))throw Error('WebP encoder required')
    await save(name+'.webp',uri.split(',')[1])
  }
  const meshes=[]
  scene.traverse(o=>{if(o.isMesh){meshes.push([o,o.material.visible]);o.material.visible=false}})
  for(const [name,x,y0,y1,w,h] of [
    ['Velvet',7.23,-.03,6.32,1536,704],['Valance',5.72,3.98,5.65,1280,256]
  ]){
    const cam=new T.OrthographicCamera(-x,x,y1,y0,.01,20)
    cam.position.z=5
    get(name).material.visible=true
    await capture(name,w,h,scene,cam)
    get(name).material.visible=false
  }
  for(const [o,visible] of meshes)o.material.visible=visible
  const quad=(fragment,position='vec3(uv,0.)',defines={})=>
    new T.Mesh(screen,new T.ShaderMaterial({uniforms,defines,
      vertexShader:`varying vec3 P,N;void main(){
        P=${position};N=vec3(0.,1.,0.);gl_Position=vec4(position.xy,0.,1.);
      }`,fragmentShader:fragment}))
  const boards=get('Boards').material
  const wood=boards.fragmentShader.replace('float d=hash(gl_FragCoord.xy)-.5;', 'float d=0.;')
    .replace('writeColor(c);','writeColor(sqrt(max(c,vec3(0.))*.60));')
  await capture('Floor',2048,768,quad(wood,'vec3((uv.x-.5)*14.4,0.,1.38-uv.y*5.25)',boards.defines))
  await capture('Apron',1024,128,quad(wood,'vec3((uv.x-.5)*14.4,(uv.y-1.)*1.24-.0011,1.36)',boards.defines))
  const driver=get('Drivers').material
  const headOn=lens.position.clone()
  lens.position.set(.49,1.645,-.75)
  const speaker=driver.fragmentShader.replace('.29*rolled','1.04*rolled')
    .replace('.13*gauss(r/.033)','.29*gauss(r/.033)')
    .replace('float spec=pow(k,33.);','float spec=.014;').replace('void main(){',`void main(){
    float u=.62*(P.x-.5),v=.42*(P.y-.5);
    float localZ=.707107*v-.09;
    vec3 surfacePoint=vec3(.915+.946*u+.324*localZ,.169+.707107*v,.794-.324*u+.946*localZ);
    vec3 facing=normalize(vec3(-.324,1.,-.946));
    #define P surfacePoint
    #define N facing
  `)
  await capture('Drivers',384,256,quad(speaker,undefined,driver.defines))
  lens.position.copy(headOn)
  const grille=get('Grille').material
  const wire=grille.fragmentShader.replace('void main(){',`
    void main(){
      float a=(P.x-.5)*6.2831853*10./142.;
      vec3 direction=vec3(sin(a),0.,cos(a));
      vec3 pos=vec3(.033*direction.x,1.47+.115*P.y,.033*direction.z);
      #define P pos
      #define N direction
    `).replace('float depth=pow(max(0.,dot(n,V)),.5);','float depth=1.;')
      .replace('float side=max(0.,dot(n,normalize(vec3(.81,1.,-.66))));','float side=.28;')
  await capture('Wire',128,512,quad(wire,undefined,grille.defines))
  // HDR incident radiance, including the three PAR lamps, rims and studio
  // flags. One panoramic lookup in fourth-root RGB.
  await capture('Silver',1024,512,quad(`
    varying vec3 P,N;
    uniform sampler2D probe;
    uniform vec3 sources[3];
    float gauss(float q){return exp(-q*q);}
    void main(){
      vec2 a=(P.xy-.5)*vec2(6.2831853,3.14159265);
      vec3 r=vec3(sin(a.x)*cos(a.y),sin(a.y),cos(a.x)*cos(a.y));
      vec3 c=textureLod(probe,P.xy,0.).rgb;
      vec3 light=16.*c*c*c*c;
      for(int i=0;i<3;i++){
        vec3 key=normalize(sources[i]-vec3(0.,1.52,0.));
        float d=length(key-r);
        float spot=1./(1.+d*d*60.);
        light+=vec3(1.,.849,.629)*(i==1?.5:.25)*(13.*spot*spot+.19*gauss(d/.44));
      }
      light+=vec3(1.,.75,.48)*(.7*gauss((r.y-.83)/.085)+.96*gauss((r.y+.47)/.016));
      light+=vec3(1.,.014,.003)*.61*gauss((r.z-.051)/.10)*smoothstep(0.,.6,r.x);
      light+=vec3(1.,.78,.53)*3.2*gauss(length(r-normalize(vec3(.32,.68,-.58)))/.097);
      light+=vec3(1.,.69,.412)*.76*gauss(length(r-normalize(vec3(.44,.55,.69)))/.19);
      light+=vec3(1.,.76,.51)*.245*max(0.,r.y);
      light+=vec3(1.,.84,.64)*2.1*gauss(length(r-normalize(vec3(.4,.36,-.8)))/.08);
      light+=vec3(1.,.78,.53)*2.8*gauss(length(r-normalize(vec3(.23,.30,.9)))/.125);
      gl_FragColor=vec4(sqrt(sqrt(light/16.)),1.);
    }`))
  // One RGB texel per original vertex, valid across index-only LOD changes.
  const colors=[],index={}
  root.traverse(o=>{
    if(!o.isMesh||o.layers.isEnabled(2)||['Chrome','Satin','Grille','Boards','Valance','Velvet','Drivers'].includes(o.name))return
    const count=o.geometry.attributes.position.count
    const geo=new T.BufferGeometry()
    geo.attributes={...o.geometry.attributes}
    const mat=o.material
    const vertexShader=mat.vertexShader.replace('gl_Position=projectionMatrix*viewMatrix*world;',`
      float k=float(gl_VertexID);
      gl_PointSize=1.;
      gl_Position=vec4((vec2(mod(k,256.),floor(k/256.))+.5)/128.-1.,0.,1.);
    `)
    const m=new T.ShaderMaterial({uniforms,defines:mat.defines,vertexShader,
      fragmentShader:mat.fragmentShader.replace('float d=hash(gl_FragCoord.xy)-.5;','float d=0.;')})
    const points=new T.Points(geo,m)
    points.frustumCulled=false
    points.matrixAutoUpdate=false
    points.matrix.copy(o.matrixWorld)
    const target=new T.WebGLRenderTarget(256,256,{depthBuffer:false})
    renderer.setRenderTarget(target)
    renderer.render(points,lens)
    const data=new Uint8Array(256*256*4)
    renderer.readRenderTargetPixels(target,0,0,256,256,data)
    renderer.setRenderTarget(null)
    target.dispose()
    if(count>65536||!data.some(v=>v))throw Error(o.name)
    index[o.name]=[colors.length,count]
    for(let i=0;i<count;i++)colors.push(data[4*i],data[4*i+1],data[4*i+2])
  })
  const head=new TextEncoder().encode(JSON.stringify({size:bytes.byteLength,index})+'\n')
  const blob=new Blob([head,new Uint8Array(colors)])
  const reader=new FileReader()
  const result=new Promise((resolve,reject)=>{reader.onload=()=>resolve(reader.result);reader.onerror=reject})
  reader.readAsDataURL(blob)
  await save('Props.gz',(await result).split(',')[1])
  await capture('Gallery',512,256,quad(`
    varying vec3 P,N;
    float sq(float x){return x*x;}
    void main(){
      float x=(P.x-.5)*18., y=P.y*10.-3.;
      float lamp=min(abs(abs(x)-3.3),abs(abs(x)-5.4));
      float d=length(vec2(x,y));
      float a=clamp(.12+.32*y,.10,2.38);
      float fade=smoothstep(-.18,.16,y)*exp(-max(0.,y)*.38);
      float shaft=(1.-smoothstep(.64,1.42,abs(x)/a))+.36*exp(-sq((lamp+.18*y)/a));
      float v=.51*shaft*fade+.46*exp(-2.*d*d)+.09*exp(-d*d*.125);
      gl_FragColor=vec4(vec3(1.,.843,.696)*v,1.);
    }`))
  renderer.dispose()
}
