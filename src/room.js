import {lightingRig,floorCueGLSL} from './lighting.js'
import * as T from 'three'
import {buildTheatre} from './theatre.js'
import {FXAAShader} from '../vendor/FXAAShader.js'

export const hallRadiance=`
  uniform sampler2D hall;
  uniform vec2 screenSize;
  uniform float footlights,house;
  ${floorCueGLSL}
  uniform vec3 sources[3],targets[3],mist;
  uniform float slopes[3],fogDensity,beamStrength;
  vec3 fromHall(vec3 ray){
    return texture2D(hall,gl_FragCoord.xy/screenSize).rgb;
  }
`

function worldSamples(renderer,budget){
  if(!budget)return Math.min(4,renderer.capabilities.maxSamples)
  if(!budget.samples)return 0
  // Some drivers round 2x up to 4x. Fall back to FXAA in that case.
  const gl=renderer.getContext()
  const supports=format=>gl.getInternalformatParameter(gl.RENDERBUFFER,format,gl.SAMPLES).includes(budget.samples)
  return supports(gl.RGBA8)&&supports(gl.DEPTH_COMPONENT24)?budget.samples:0
}

export function auditorium(scene,renderer,model,budget){
  const touchDevice=Boolean(budget)
  const fly=new T.DirectionalLight(0xffcbd3,0)
  fly.position.set(1.7,3.8,2.4)
  const bounce=new T.DirectionalLight(0xffd5e0,0)
  bounce.position.set(-4.6,.6,1.3)
  scene.add(fly,bounce)
  scene.fog=new T.FogExp2(new T.Color(.104,.069,.061),.034)
  const house=scene.userData.house={value:0}
  const theatre=buildTheatre(scene,touchDevice)
  const samples=worldSamples(renderer,budget)
  // The hall is already filtered in two passes before compositing.
  const room=new T.WebGLRenderTarget(1,1,{samples:touchDevice?0:samples})
  const horizontal=new T.WebGLRenderTarget(1,1,{depthBuffer:false})
  const defocus=new T.WebGLRenderTarget(1,1,{depthBuffer:false})
  const depth=new T.DepthTexture(1,1,T.UnsignedIntType)
  const frame=new T.WebGLRenderTarget(1,1,{samples,depthTexture:depth})
  const screenSize={value:new T.Vector2()}
  const rig=lightingRig(model,depth,screenSize,budget?.steps)
  // The long, flat curtains have bounding spheres that reach behind the
  // camera on close-ups. Their static world boxes fit the fabric tightly.
  const curtains=[]
  const frustum=new T.Frustum(),projection=new T.Matrix4()
  if(touchDevice){
    model.updateMatrixWorld(true)
    model.traverse(mesh=>{
      const part=mesh.userData.role||mesh.name
      if(mesh.isMesh&&(part==='Valance'||part==='Velvet')){
        curtains.push({mesh,box:new T.Box3().setFromObject(mesh)})
      }
    })
  }
  const uniforms={
    screenSize,hall:{value:defocus.texture},blur:{value:0},
    mist:{value:scene.fog.color},fogDensity:{value:scene.fog.density},
    ...rig.uniforms,
    footlights:{value:0},house
  }
  // Constant, symmetric Gaussian weights. No mip selection, temporal noise
  // or luminance threshold. Padding lets bright edges leave the lens smoothly.
  const overscan=1.135
  const filter=new T.ShaderMaterial({
    depthTest:false,depthWrite:false,
    defines:{RADIUS:budget?.radius??9},
    uniforms:{source:{value:null},axis:{value:new T.Vector2()},crop:{value:1}},
    vertexShader:`
      varying vec2 pos;
      void main(){gl_Position=vec4(position.xy,0.,1.);pos=uv;}`,
    fragmentShader:`
      uniform sampler2D source;
      uniform float crop;
      uniform vec2 axis;
      varying vec2 pos;
      void main(){
        vec2 uv=(pos-.5)*crop+.5;
        vec3 c=texture2D(source,uv).rgb;
        float sum=1.;
        for(int i=1;i<=RADIUS;i++){
          float q=float(i)*(9./float(RADIUS)),w=exp(-q*q*.0435);
          c+=w*(texture2D(source,uv+axis*q).rgb+texture2D(source,uv-axis*q).rgb);
          sum+=2.*w;
        }
        gl_FragColor=vec4(c/sum,1.);
      }`
  })
  const pass=new T.Mesh(new T.PlaneGeometry(2,2),filter)
  pass.frustumCulled=false
  const roomCamera=new T.PerspectiveCamera()
  const plate=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    depthWrite:false,depthTest:false,uniforms,
    vertexShader:`
      varying vec3 ray;
      varying vec2 coord;
      void main(){
        gl_Position=vec4(position.xy,0.,1.);
        coord=uv;
        ray=transpose(mat3(viewMatrix))*(inverse(projectionMatrix)*gl_Position).xyz;
      }`,
    fragmentShader:hallRadiance+`
      varying vec3 ray;
      varying vec2 coord;
      uniform float blur;
      float sq(float x){return x*x;}
      void main(){
        vec3 r=normalize(ray);
        vec3 c=texture2D(hall,coord).rgb;
        if(r.z>.15){
          vec3 q=cameraPosition+r*(13.55-cameraPosition.z)/r.z;
          float y=4.66-q.y;
          float xx=abs(q.x);
          float lamp=min(abs(xx-3.3),abs(xx-5.4));
          float d=length(vec2(q.x,y));
          float a=clamp(.12+.32*y,.10,2.38);
          float fade=smoothstep(-.18,.16,y)*exp(-max(0.,y)*.38);
          float shaft=(1.-smoothstep(.64,1.42,abs(q.x)/a))+.36*exp(-sq((lamp+.18*y)/a));
          c+=vec3(1.,.843,.696)*(.51*shaft*fade+.46*exp(-2.*d*d)+.09*exp(-d*d*.125))
             *smoothstep(.19,.62,r.z);
        }
        c+=vec3(.039,.032,.029)*exp(-sq((r.y+.092)/.16))*blur;
        c+=.005*(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5);
        gl_FragColor=vec4(c,1.);
      }`
  }))
  plate.frustumCulled=false;plate.renderOrder=-99;scene.add(plate)
  const fx=new T.ShaderMaterial({...FXAAShader,depthTest:false,depthWrite:false})
  fx.uniforms.tDiffuse.value=frame.texture
  const screen=new T.Mesh(new T.PlaneGeometry(2,2),fx)
  screen.frustumCulled=false
  // Only dust moves at a settled stop. Reuse the resolved colour and depth.
  const still=touchDevice?new T.WebGLRenderTarget(1,1,{depthBuffer:false}):null
  const backdrop=still&&new T.Mesh(screen.geometry,new T.ShaderMaterial({
    depthTest:false,depthWrite:false,uniforms:{image:{value:still.texture}},
    vertexShader:filter.vertexShader,
    fragmentShader:`uniform sampler2D image;
      varying vec2 pos;
      void main(){gl_FragColor=texture2D(image,pos);}`
  }))
  let savedPose=null
  const ortho=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const clear=new T.Color()
  function resize(){
    const {x,y}=renderer.getDrawingBufferSize(uniforms.screenSize.value)
    const scale=touchDevice?Math.min(budget.hall,Math.sqrt(530000/(x*y))):Math.min(.81,Math.sqrt(1100000/(x*y)))
    const w=Math.round(x*scale),h=Math.round(y*scale)
    room.setSize(Math.round(w*overscan),Math.round(h*overscan))
    horizontal.setSize(room.width,room.height)
    defocus.setSize(w,h)
    frame.setSize(x,y)
    still?.setSize(x,y)
    savedPose=null
    fx.uniforms.resolution.value.set(1/x,1/y)
  }
  function draw(camera,p,time,resting){
    if(!resting||savedPose!==p){
      renderWorld(camera,p,time,resting?still:null)
      savedPose=resting?p:null
    }
    if(resting){
      renderer.setRenderTarget(null)
      renderer.render(backdrop,ortho)
    }
    if(still&&p<.61&&time>.38){
      renderer.autoClear=false
      camera.layers.set(3)
      renderer.render(scene,camera)
      camera.layers.set(0)
      renderer.autoClear=true
    }
  }
  function renderWorld(camera,p,time,output){
    // One irreversible light cue, independent of which way the camera moves.
    const S=T.MathUtils.smoothstep
    const front=S(time,.09,.58)
    const power=S(time,.38,.99)*(1+.105*(1-S(time,.94,1.18)))
    house.value=S(time,.17,1.09)
    uniforms.ignitionTime.value=time
    uniforms.footlights.value=front
    rig.update(camera,p,power)
    fly.intensity=front*1.07
    bounce.intensity=front*.59
    renderer.setClearColor(clear.copy(scene.fog.color).multiplyScalar(.078+.32*house.value))

    // Share depth across stalls, rail and stage while the lens is in the
    // auditorium. Switch to the defocused plate behind the full-frame curtain.
    const split=p>.444
    theatre(p)
    uniforms.blur.value=T.MathUtils.smoothstep(p,.47,.86)
    plate.visible=split
    if(split){
      roomCamera.copy(camera,false)
      // Scale both the lens centre and the frustum, preserving composition.
      const m=roomCamera.projectionMatrix
      for(const i of [0,5,8,9])m.elements[i]/=overscan
      roomCamera.projectionMatrixInverse.copy(m).invert()
      roomCamera.layers.set(1)
      renderer.setRenderTarget(room)
      renderer.render(scene,roomCamera)
      const spread=uniforms.blur.value*.00234/overscan
      const u=filter.uniforms
      u.source.value=room.texture
      u.axis.value.set(spread/roomCamera.aspect,0)
      u.crop.value=1
      renderer.setRenderTarget(horizontal)
      renderer.render(pass,ortho)
      u.source.value=horizontal.texture
      u.axis.value.set(0,spread)
      u.crop.value=1/overscan
      renderer.setRenderTarget(defocus)
      renderer.render(pass,ortho)
    }
    camera.layers.set(0)
    if(!split)camera.layers.enable(1)
    if(curtains.length){
      frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
      for(const {mesh,box} of curtains)mesh.visible=frustum.intersectsBox(box)
    }
    renderer.setRenderTarget(frame)
    renderer.render(scene,camera)
    renderer.setRenderTarget(output)
    renderer.render(screen,ortho)
    if(front>.00001){
      // Composite the real cone meshes over the resolved world. The depth
      // texture belongs to frame, never to the current draw framebuffer.
      renderer.autoClear=false
      camera.layers.set(2)
      renderer.render(scene,camera)
      renderer.autoClear=true
      camera.layers.set(0)
    }
  }
  return {uniforms,resize,draw,createFollower:rig.createFollower,dustDepth:touchDevice?depth:null}
}
