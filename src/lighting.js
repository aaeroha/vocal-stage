import * as T from 'three'

export const floorCueGLSL=`
  uniform float ignitionTime;
  float floorCue(float x){
    float onset=.092+.027*abs(x);
    return smoothstep(onset,onset+.37,ignitionTime);
  }
`

// Coordinates are in metres, with +Y along the optical axis of each PAR.
// Reuse the two fixtures, their original lens children and shader uniforms.
function floorFollower(camera,fixtures){
  const axis=new T.Vector3(),turn=new T.Quaternion()
  const offset=.245 // lens to yoke pivot, matching create_stage.py
  const returnDuration=1600
  const sides=[fixtures[0],fixtures[2]].map(({lens,light,volume})=>{
    const body=lens.parent
    const home=body.position.clone(),rotation=body.quaternion.clone()
    const forward=new T.Vector3(0,1,0).applyQuaternion(rotation).normalize()
    const pivot=home.clone().addScaledVector(forward,-offset)
    const rest=lens.userData.throwMetres
    const homeTarget=home.clone().addScaledVector(forward,rest)
    const aim=homeTarget.clone(),returnStart=homeTarget.clone()
    function apply(atHome){
      let reach=rest
      if(atHome){
        body.position.copy(home)
        body.quaternion.copy(rotation)
      }else{
        axis.subVectors(aim,pivot)
        reach=axis.length()-offset
        axis.normalize()
        body.position.copy(pivot).addScaledVector(axis,offset)
        body.quaternion.copy(rotation).premultiply(turn.setFromUnitVectors(forward,axis))
      }
      body.updateMatrix() // stage meshes have matrixAutoUpdate disabled
      light.target.position.y=reach
      // Resolve the static lens subtree before sampling targets for this frame.
      body.updateMatrixWorld(true)
      light.distance=reach+2
      volume.material.uniforms.reach.value=reach
      volume.material.uniforms.stretch.value=Math.max(1,reach/rest)
    }
    return {
      startReturn(){returnStart.copy(aim)},
      follow(target,alpha){
        if(aim.equals(target))return false
        aim.lerp(target,alpha)
        if(aim.distanceToSquared(target)<.000001)aim.copy(target)
        apply(false)
        return true
      },
      returnHome(progress){
        aim.lerpVectors(returnStart,homeTarget,progress)
        apply(progress===1)
      }
    }
  })
  const floor=new T.Plane(new T.Vector3(0,1,0),0)
  const ray=new T.Raycaster(),ndc=new T.Vector2()
  const goal=new T.Vector3(),hit=new T.Vector3()
  let tracking=false,returnElapsed=returnDuration
  function reset(){
    if(!tracking)return
    tracking=false
    returnElapsed=0
    for(const side of sides)side.startReturn()
  }
  function move(e){
    if(e.pointerType!=='mouse')return reset()
    ndc.set(2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight)
    ray.setFromCamera(ndc,camera)
    // Reject the wings, curtain and everything beyond the curved apron.
    if(!ray.ray.intersectPlane(floor,hit)||Math.abs(hit.x)>4.65||
       hit.z< -1.95||hit.z>1.355-.014*hit.x*hit.x)return reset()
    tracking=true
    goal.set(hit.x,0,hit.z)
  }
  function tick(ms,enabled,instant){
    if(!enabled||instant)reset()
    const elapsed=Math.min(ms,60)
    if(tracking){
      const alpha=1-Math.pow(.975,elapsed*.06)
      const leftMoved=sides[0].follow(goal,alpha)
      const rightMoved=sides[1].follow(goal,alpha)
      return leftMoved||rightMoved
    }
    if(returnElapsed===returnDuration)return false
    returnElapsed=instant?returnDuration:Math.min(returnDuration,returnElapsed+elapsed)
    // Both ends have zero speed, with a slow start and no jump to the original aim.
    const progress=T.MathUtils.smootherstep(returnElapsed,0,returnDuration)
    for(const side of sides)side.returnHome(progress)
    return true
  }
  return {move,reset,tick}
}

export function lightingRig(root,depth,screenSize,steps=12,baked,coverage){
  root.updateMatrixWorld(true)
  const lenses=[]
  root.traverse(o=>{if(o.userData.role==='Lens')lenses[o.userData.slot]=o})
  if(lenses.filter(Boolean).length!==3)throw new Error('Expected three lens nodes')
  const sources=lenses.map(()=>new T.Vector3())
  const targets=lenses.map(()=>new T.Vector3())
  const slopes=lenses.map(o=>Math.tan(o.userData.halfAngle))
  const level={value:0},clip={value:new T.Vector2()},progress={value:0}
  const ignitionTime={value:0}
  const profile={value:baked?.maps.Beam}
  function makeBeam(reach,slope,primary,uplight=false){
    const length=uplight?reach:reach+1.65
    // Oversized bounding cone. The visible penumbra is integrated below.
    const cone=new T.CylinderGeometry(.13+length*slope*1.48,.13,length,64,1,false)
    cone.translate(0,length*.5,0)
    const volume=new T.Mesh(cone,new T.ShaderMaterial({
      defines:{UPLIGHT:uplight?1:0,STEPS:steps,COVERAGE:coverage?1:0},
      uniforms:{...coverage,zScene:{value:depth},screenSize,clip,level,progress,ignitionTime,profile,
        stretch:{value:1},reach:{value:reach},slope:{value:slope},primary:{value:primary?1:0}},
      side:T.BackSide,transparent:true,blending:T.AdditiveBlending,depthWrite:false,depthTest:false,
      vertexShader:`
        ${floorCueGLSL}
        uniform float stretch;
        varying float cue;
        varying vec3 eye,exitPoint,mvExit;
        void main(){
          cue=floorCue(modelMatrix[3].x);
          eye=transpose(mat3(modelMatrix))*(cameraPosition-modelMatrix[3].xyz);
          // Extend only the integration bounds for a longer throw.
          exitPoint=position*stretch;
          mvExit=(modelViewMatrix*vec4(exitPoint,1.)).xyz;
          gl_Position=projectionMatrix*vec4(mvExit,1.);
        }`,
      fragmentShader:baked?.integratedBeam??`
        uniform highp sampler2D zScene;
        uniform vec2 screenSize,clip;
        #if COVERAGE
          uniform sampler2D surface;
          uniform vec4 region;
        #endif
        uniform float reach,slope,level,progress,primary;
        uniform float stretch;
        varying float cue;
        varying vec3 eye,exitPoint,mvExit;
        void main(){
          vec3 ray=normalize(exitPoint-eye);
          float z=texture2D(zScene,gl_FragCoord.xy/screenSize).r;
          float d=clip.x*clip.y/(clip.y-z*(clip.y-clip.x));
          float range=length(mvExit);
          // Clip the ray segment to the first opaque object, including the
          // portal, drapery, the four barn doors, grille and floor.
          float endT=min(range,d*range/max(.001,-mvExit.z));
          #if COVERAGE
            // A depth texel only stores the nearest sample. The rest of a
            // partially covered silhouette still receives light from behind.
            float nearT=endT,covered=1.;
            vec2 uv=gl_FragCoord.xy/screenSize;
            vec2 local=uv-region.xy;
            if(all(greaterThanEqual(local,vec2(0.)))&&all(lessThan(local,region.zw))){
              covered=textureLod(surface,uv,0.).a;
              if(covered<.999){
                vec2 stepUV=1./screenSize;
                float back=max(textureLod(zScene,uv+vec2(stepUV.x,0.),0.).r,
                               textureLod(zScene,uv-vec2(stepUV.x,0.),0.).r);
                back=max(back,max(textureLod(zScene,uv+vec2(0.,stepUV.y),0.).r,
                                  textureLod(zScene,uv-vec2(0.,stepUV.y),0.).r));
                float farD=clip.x*clip.y/(clip.y-max(z,back)*(clip.y-clip.x));
                endT=min(range,farD*range/max(.001,-mvExit.z));
              }
            }
          #endif
          float angle=max(.00001,dot(ray.xz,ray.xz));
          float middle=-dot(eye.xz,ray.xz)/angle;
          float width=clamp(.10+(eye.y+middle*ray.y)*slope,.10,1.35);
          float halfSpan=1.65*width*inversesqrt(angle);
          float startT=max(0.,middle-halfSpan);
          endT=min(endT,middle+halfSpan);
          if(endT<=startT)discard;
          float ds=(endT-startT)/float(STEPS);
          #if COVERAGE
            float cutoff=(nearT-startT)/ds;
          #endif
          float haze=0.;
          for(int k=0;k<STEPS;k++){
            vec3 q=eye+ray*(startT+(float(k)+.5)*ds);
            float f=q.y/reach;
            float radius=.086+max(0.,q.y)*slope;
            float r=length(q.xz)/radius;
            float radial=.56*exp(-1.5*r*r)+.44*(1.-smoothstep(.48,1.18,r));
            #if UPLIGHT
              float fade=smoothstep(0.,.006,f)*(1.-smoothstep(.22,1.,f));
            #else
              float fade=smoothstep(.0,.017,f)*(1.-smoothstep(.75,1.10,f));
            #endif
            // The normalization keeps the bright narrow part visible and lets
            // the shafts dissolve where they overlap in front of the stand.
            #if COVERAGE
              fade*=1.-covered*clamp(float(k+1)-cutoff,0.,1.);
            #endif
            haze+=radial*fade*(.155+.178*exp(-3.2*max(0.,f)))/radius;
          }
          #if UPLIGHT
            // Compensate for the darker curtain under the side-view text.
            float amount=haze*ds*cue*(.91+.49*smoothstep(.43,.60,progress));
            vec3 tint=vec3(1.,.70,.43);
          #else
            float amount=haze*ds*level*(.92+.19*primary);
            amount*=1.-smoothstep(.38,.66,progress);
            vec3 tint=mix(vec3(1.,.79,.575),vec3(1.,.87,.695),primary);
          #endif
          gl_FragColor=vec4(tint*amount,1.);
        }`
    }))
    volume.layers.set(2)
    return volume
  }
  // The eight lens caps form one mesh. Match the top rings in create_stage.py.
  const lamps=root.getObjectByName('Lamps')
  const uplight=makeBeam(3.24,.099,false,true)
  for(let i=0;i<8;i++){
    const beam=uplight.clone()
    beam.name='Uplight '+(i+1)
    beam.position.set((i-3.5)*1.30,.154,-2.01)
    beam.rotation.x=-.095
    lamps.add(beam)
  }
  const fixtures=lenses.map((lens,i)=>{
    const {halfAngle,throwMetres}=lens.userData
    let light
    if(baked){
      // Dust needs only the fixed optical axes, sampled once.
      lens.getWorldPosition(sources[i])
      lens.localToWorld(targets[i].set(0,throwMetres,0))
    }else{
      light=new T.SpotLight(i===1?0xffebcc:0xffdeb7,0,throwMetres+2,halfAngle,.58,2)
      light.name='Spot '+(i+1)
      light.position.set(0,0,0)
      light.target.position.set(0,throwMetres,0)
      lens.add(light,light.target)
    }
    const volume=makeBeam(throwMetres,slopes[i],i===1)
    volume.name='Volumetric cone '+(i+1)
    lens.add(volume)
    // A lens-sized quad in camera space spreads only the immediate glow.
    // Test against resolved depth so it cannot shine through the valance.
    const halo=new T.Mesh(new T.PlaneGeometry(1.05,1.05),new T.ShaderMaterial({
      uniforms:{...coverage,zScene:{value:depth},level,clip,screenSize,profile},
      depthTest:false,depthWrite:false,transparent:true,blending:T.AdditiveBlending,
      vertexShader:`
        varying vec2 offset;
        varying float forward;
        void main(){
          vec4 pos=modelViewMatrix*vec4(0.,.042,0.,1.);
          forward=-pos.z;
          offset=position.xy;
          pos.xy+=offset;
          gl_Position=projectionMatrix*pos;
        }`,
      fragmentShader:baked?.lensGlow??`
        varying vec2 offset;
        varying float forward;
        uniform highp sampler2D zScene;
        uniform vec2 screenSize,clip;
        uniform float level;
        void main(){
          float z=texture2D(zScene,gl_FragCoord.xy/screenSize).r;
          float d=clip.x*clip.y/(clip.y-z*(clip.y-clip.x));
          float r=length(offset);
          float a=(.64*exp(-r*r*132.)+.17*exp(-r*r*19.))*(1.-smoothstep(.31,.52,r));
          gl_FragColor=vec4(vec3(1.,.842,.657)*level*a*smoothstep(-.032,.04,d-forward),1.);
        }`
    }))
    halo.layers.set(2)
    halo.name='Lens bloom '+(i+1)
    lens.add(halo)
    return {light,lens,volume,halo}
  })
  return {
    createFollower:camera=>baked?null:floorFollower(camera,fixtures),
    beamMeshes:[uplight,fixtures[0].volume,fixtures[0].halo],
    hasLight:()=>fixtures[0].volume.visible||lamps.visible&&lamps.children.some(beam=>beam.visible),
    uniforms:{sources:{value:sources},targets:{value:targets},slopes:{value:slopes},beamStrength:level,ignitionTime},
    update(camera,p,power){
      // On the reverse angle the whole row, including its cones, is behind the lens.
      lamps.visible=p<.78||camera.aspect>2.1
      level.value=power
      progress.value=p
      clip.value.set(camera.near,camera.far)
      for(const [i,{light,volume,halo}] of fixtures.entries()){
        if(light){
          light.getWorldPosition(sources[i])
          light.target.getWorldPosition(targets[i])
          light.intensity=(i===1?87:69)*power
        }
        volume.visible=halo.visible=power>.00001&&p<.66
      }
    }
  }
}
