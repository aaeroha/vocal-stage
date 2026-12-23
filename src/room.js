import {lightingRig,floorCueGLSL} from './lighting.js'
import * as T from 'three'
import {buildTheatre} from './theatre.js'
import {desktopMicPass} from './mic-pass.js'
import {FXAAShader} from '../vendor/FXAAShader.js'

// Nine Gaussian weights paired into five bilinear reads per axis.
const gaussian=`
  vec3 focusBlur(sampler2D source,vec2 uv,vec2 stepUV){
    vec2 a=stepUV*1.384615,b=stepUV*3.230769;
    return .227027*texture2D(source,uv).rgb
      +.316216*(texture2D(source,uv-a).rgb+texture2D(source,uv+a).rgb)
      +.070270*(texture2D(source,uv-b).rgb+texture2D(source,uv+b).rgb);
  }`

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

export function auditorium(scene,renderer,model,budget,baked){
  const touchDevice=Boolean(budget)
  let fly,bounce
  if(!baked){
    fly=new T.DirectionalLight(0xffcbd3,0)
    fly.position.set(1.7,3.8,2.4)
    bounce=new T.DirectionalLight(0xffd5e0,0)
    bounce.position.set(-4.6,.6,1.3)
    scene.add(fly,bounce)
  }
  scene.fog=new T.FogExp2(new T.Color(.104,.069,.061),.034)
  const house=scene.userData.house={value:0}
  const theatre=buildTheatre(scene,touchDevice,baked)
  const renderMic=touchDevice?baked?.micPass(scene,model,renderer,budget):desktopMicPass(scene,model,renderer)
  const samples=touchDevice?0:Math.min(4,renderer.capabilities.maxSamples)
  // The hall is already filtered in two passes before compositing.
  const room=baked?null:new T.WebGLRenderTarget(1,1,{samples})
  const horizontal=baked?null:new T.WebGLRenderTarget(1,1,{depthBuffer:false})
  const defocus=baked?null:new T.WebGLRenderTarget(1,1,{depthBuffer:false})
  const depth=new T.DepthTexture(1,1,T.UnsignedIntType)
  const frame=new T.WebGLRenderTarget(1,1,{samples,depthTexture:depth})
  const screenSize={value:new T.Vector2()}
  const lightMap=touchDevice?new T.WebGLRenderTarget(1,1,{depthBuffer:false}):null
  const lightSize=lightMap?{value:new T.Vector2()}:screenSize
  const coverage=touchDevice?null:{surface:{value:frame.texture},region:{value:new T.Vector4()}}
  const rig=lightingRig(model,depth,lightSize,budget?.steps,baked,coverage)
  const uniforms={
    screenSize,hall:{value:defocus?.texture},blur:{value:0},
    mist:{value:scene.fog.color},fogDensity:{value:scene.fog.density},
    ...rig.uniforms,...baked?.panorama.uniforms,
    footlights:{value:0},house,gallery:{value:baked?.maps.Gallery}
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
    depthWrite:false,depthTest:Boolean(baked),uniforms,
    vertexShader:`
      varying vec3 ray;
      varying vec2 coord;
      void main(){
        gl_Position=vec4(position.xy,${baked?'1.':'0.'},1.);
        coord=uv;
        ray=transpose(mat3(viewMatrix))*(inverse(projectionMatrix)*gl_Position).xyz;
      }`,
    fragmentShader:hallRadiance+(baked?.galleryGlow??`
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
      }`)
  }))
  plate.frustumCulled=false;plate.renderOrder=baked?99:-99;scene.add(plate)
  const fx=new T.ShaderMaterial({...FXAAShader,depthTest:false,depthWrite:false})
  let small,soft,downsample,blurPass
  if(lightMap){
    // Work on a small copy of the lit scene. Text and controls stay sharp.
    small=new T.WebGLRenderTarget(1,1,{depthBuffer:false})
    soft=small.clone()
    const motionRadius={value:0},hiddenEdge={value:0},showLights={value:false}
    const common={depthTest:false,depthWrite:false,vertexShader:filter.vertexShader}
    downsample=new T.Mesh(pass.geometry,new T.ShaderMaterial({
      ...common,uniforms:{source:{value:frame.texture},light:{value:lightMap.texture},
        showLights,hiddenEdge,resolution:fx.uniforms.resolution},
      fragmentShader:`
        varying vec2 pos;
        uniform sampler2D source,light;
        uniform vec2 resolution;
        uniform float hiddenEdge;
        uniform bool showLights;
        void main(){
          vec2 uv=vec2(pos.x,max(pos.y,hiddenEdge+3.*resolution.y));
          vec2 d=.75*resolution,e=vec2(d.x,-d.y);
          vec3 c=.25*(texture2D(source,uv+d).rgb+texture2D(source,uv-d).rgb
            +texture2D(source,uv+e).rgb+texture2D(source,uv-e).rgb);
          if(showLights)c+=texture2D(light,uv).rgb;
          gl_FragColor=vec4(c,1.);
        }`
    }))
    blurPass=new T.Mesh(pass.geometry,new T.ShaderMaterial({
      ...common,uniforms:{source:{value:small.texture},axis:{value:new T.Vector2()}},
      fragmentShader:gaussian+`
        varying vec2 pos;
        uniform sampler2D source;
        uniform vec2 axis;
        void main(){
          gl_FragColor=vec4(focusBlur(source,pos,axis),1.);
        }`
    }))
    downsample.frustumCulled=blurPass.frustumCulled=false
    // Sample the lower-resolution shaft texture in the existing FXAA pass.
    // The full-resolution depth texture still clips the light at solid surfaces.
    fx.uniforms={...fx.uniforms,lightMap:{value:lightMap.texture},showLights,hiddenEdge,
      sceneZ:{value:depth},micRegion:{value:new T.Vector4()},motionRadius,softImage:{value:small.texture}}
    fx.fragmentShader=`uniform sampler2D lightMap,softImage;
      uniform highp sampler2D sceneZ;
      uniform vec4 micRegion;
      uniform float motionRadius;
      uniform bool showLights;
      uniform float hiddenEdge;
      ${fx.fragmentShader.replace('void main()', 'void resolveWorld()')}
      // Reconstruct shafts on the same side of the silhouette as the full-res
      // pixel. Elsewhere, including the floor, hardware filtering is enough.
      vec3 shafts(vec2 uv){
        vec2 local=uv-micRegion.xy;
        if(any(lessThan(local,vec2(0.)))||any(greaterThan(local,micRegion.zw)))
          return textureLod(lightMap,uv,0.).rgb;
        vec2 size=vec2(textureSize(lightMap,0));
        vec2 cell=uv*size-.5;
        vec2 f=fract(cell);
        float z=textureLod(sceneZ,uv,0.).r;
        vec4 total=vec4(0.),behind=vec4(0.);
        for(int i=0;i<4;i++){
          vec2 offset=vec2(i%2,i/2);
          vec2 tap=(floor(cell)+offset+.5)/size;
          float delta=textureLod(sceneZ,tap,0.).r-z;
          vec2 k=mix(1.-f,f,offset);
          vec4 light=vec4(textureLod(lightMap,tap,0.).rgb,1.)*(k.x*k.y+.0001);
          total+=light*(1.-smoothstep(.00035,.0016,abs(delta)));
          behind+=light*smoothstep(.00035,.0016,delta);
        }
        vec3 raw=textureLod(lightMap,uv,0.).rgb;
        vec3 nearLight=total.a>0.?total.rgb/total.a:raw;
        if(behind.a>0.)
          nearLight=mix(behind.rgb/behind.a,nearLight,textureLod(tDiffuse,uv,0.).a);
        return nearLight;
      }
      void main(){
        if(vUv.y<hiddenEdge){gl_FragColor=vec4(0.,0.,0.,1.);return;}
        float blend=smoothstep(.15,2.1,motionRadius);
        vec3 c=vec3(0.);
        if(blend<1.){
          resolveWorld();
          c=gl_FragColor.rgb;
          if(showLights)c+=shafts(vUv);
        }
        if(blend>0.)c=mix(c,texture2D(softImage,vUv).rgb,blend);
        gl_FragColor=vec4(c,1.);
      }`
  }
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
    room?.setSize(Math.round(w*overscan),Math.round(h*overscan))
    horizontal?.setSize(room.width,room.height)
    defocus?.setSize(w,h)
    frame.setSize(x,y)
    still?.setSize(x,y)
    if(lightMap){
      small.setSize(Math.ceil(x/3),Math.ceil(y/3))
      soft.setSize(small.width,small.height)
      lightMap.setSize(Math.round(x*budget.beamScale),Math.round(y*budget.beamScale))
      lightSize.value.set(lightMap.width,lightMap.height)
    }
    savedPose=null
    fx.uniforms.resolution.value.set(1/x,1/y)
  }
  function draw(camera,p,time,resting,geometry,motionRadius){
    if(lightMap)fx.uniforms.motionRadius.value=motionRadius
    if(!resting||savedPose!==p){
      renderWorld(camera,p,time,resting?still:null,geometry,motionRadius)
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
  function renderWorld(camera,p,time,output,geometry,motionRadius){
    // One irreversible light cue, independent of which way the camera moves.
    const S=T.MathUtils.smoothstep
    const front=S(time,.09,.58)
    const power=S(time,.38,.99)*(1+.105*(1-S(time,.94,1.18)))
    house.value=S(time,.17,1.09)
    uniforms.ignitionTime.value=time
    uniforms.footlights.value=front
    rig.update(camera,p,power)
    if(fly)fly.intensity=front*1.07
    if(bounce)bounce.intensity=front*.59
    renderer.setClearColor(clear.copy(scene.fog.color).multiplyScalar(.078+.32*house.value))

    // Share depth across stalls, rail and stage while the lens is in the
    // auditorium. Switch to the defocused plate behind the full-frame curtain.
    const split=p>.444
    theatre(p)
    uniforms.blur.value=T.MathUtils.smoothstep(p,.47,.86)
    plate.visible=split
    // Draw a depth-tested background only where the stage leaves holes.
    // The atlas already includes the defocus and the remote seats.
    if(split&&baked)baked.panorama.update(p)
    if(split&&!baked){
      roomCamera.copy(camera,false)
      // Scale both the lens centre and the frustum, preserving composition.
      const m=roomCamera.projectionMatrix
      for(const i of [0,5,8,9])m.elements[i]/=overscan
      roomCamera.projectionMatrixInverse.copy(m).invert()
      roomCamera.layers.set(1)
      geometry?.hall(roomCamera)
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
    if(!split){
      camera.layers.enable(1)
      geometry?.hall(camera)
    }
    // Below 61% the portrait text gradient is opaque after the intro.
    // Keep a guard band for the FXAA and downsample taps.
    const bottom=baked&&p>=.17&&camera.aspect<=1.2?Math.floor(frame.height*.39):0
    if(baked){
      for(const target of [frame,lightMap]){
        const cut=Math.floor(target.height*bottom/frame.height)
        target.scissorTest=bottom>0
        target.scissor.set(0,cut,target.width,target.height-cut)
      }
      fx.uniforms.hiddenEdge.value=bottom/frame.height
    }
    geometry?.stage(camera,frame.width,p,bottom/frame.height)
    const region=renderMic?.(camera,frame.width,frame.height,p,bottom,motionRadius)
    if(coverage){
      if(region)coverage.region.value.copy(region)
      else coverage.region.value.set(0,0,0,0)
    }
    if(lightMap){
      const bounds=fx.uniforms.micRegion.value
      if(region&&p<.78)bounds.copy(region)
      else bounds.set(0,0,0,0)
    }
    renderer.setRenderTarget(frame)
    renderer.render(scene,camera)
    if(lightMap){
      fx.uniforms.showLights.value=front>.00001&&rig.hasLight()
      if(fx.uniforms.showLights.value){
        renderer.setRenderTarget(lightMap)
        renderer.setClearColor(0,0)
        camera.layers.set(2)
        renderer.render(scene,camera)
        camera.layers.set(0)
      }
      if(motionRadius>.15){
        renderer.setRenderTarget(small)
        renderer.render(downsample,ortho)
        const {axis,source}=blurPass.material.uniforms
        source.value=small.texture
        axis.value.set(.59*motionRadius/frame.width,0)
        renderer.setRenderTarget(soft)
        renderer.render(blurPass,ortho)
        source.value=soft.texture
        axis.value.set(0,.59*motionRadius/frame.height)
        renderer.setRenderTarget(small)
        renderer.render(blurPass,ortho)
      }
    }
    renderer.setRenderTarget(output)
    renderer.render(screen,ortho)
    if(!lightMap&&front>.00001){
      // Composite the real cone meshes over the resolved world. The depth
      // texture belongs to frame, never to the current draw framebuffer.
      renderer.autoClear=false
      camera.layers.set(2)
      renderer.render(scene,camera)
      renderer.autoClear=true
      camera.layers.set(0)
    }
  }
  // Warm only offscreen resources after first paint. Never advance the light
  // cue or replace the visible frame. Give input priority between groups.
  function prepare(camera,canPrepare,signal,warmFrames=[]){
    // Three includes the active light count in its program key. Compile
    // the additive layers with the same masks and targets used at draw time.
    const shafts=camera.clone(),particles=camera.clone(),houseView=camera.clone()
    shafts.layers.set(2)
    particles.layers.set(3)
    houseView.layers.set(1)
    const dust=scene.children.find(obj=>obj.isPoints&&obj.layers.isEnabled(3))
    const bulbs=scene.children.find(obj=>obj.material?.transparent&&obj.layers.isEnabled(1))
    const jobs=[
      ...rig.beamMeshes.map(beam=>[lightMap,beam,shafts,scene]),
      [null,dust,particles,scene], [frame,bulbs,camera,scene],
      [still,screen,ortho], [null,backdrop,ortho],
      [small,downsample,ortho], [soft,blurPass,ortho],
      [frame,plate,camera,scene],
      ...warmFrames,
      ...(!baked?[[room,bulbs,houseView,scene],[horizontal,pass,ortho],[defocus]]:[])
    ]
    if(baked){
      // Precompile even materials first seen on the far side of the stage.
      const seen=new Set()
      model.traverse(obj=>{
        if(!obj.isMesh||obj.layers.isEnabled(2)||seen.has(obj.material.name))return
        seen.add(obj.material.name)
        jobs.push([frame,obj,camera,scene])
      })
    }
    function schedule(){
      if(signal?.aborted||!jobs.length)return
      if(window.requestIdleCallback)requestIdleCallback(run)
      else setTimeout(run,32)
    }
    function run(){
      if(signal?.aborted)return
      if(!canPrepare()){
        setTimeout(schedule,180)
        return
      }
      const job=jobs.shift()
      if(typeof job==='function'){
        try{job()}catch(error){console.warn('Stage warm-up:',error)}
        schedule()
        return
      }
      const [target,object,view,world]=job
      const prev=renderer.getRenderTarget()
      try{
        renderer.setRenderTarget(target)
        const ready=object&&renderer.compileAsync(object,view,world)
        Promise.resolve(ready).catch(error=>console.warn('Shader warm-up:',error)).then(schedule)
      }catch(error){console.warn('Shader warm-up:',error);schedule()}finally{
        renderer.setRenderTarget(prev)
      }
    }
    schedule()
  }
  function warm(camera,p,geometry,motionRadius){
    if(!still)return
    const prev=renderer.getRenderTarget()
    try{
      if(lightMap)fx.uniforms.motionRadius.value=motionRadius
      renderWorld(camera,p,1.18,still,geometry,motionRadius)
    }finally{
      savedPose=null
      renderer.setRenderTarget(prev)
    }
  }
  return {baked,uniforms,resize,draw,prepare,warm,mobile:touchDevice,createFollower:rig.createFollower,dustDepth:touchDevice?depth:null}
}
