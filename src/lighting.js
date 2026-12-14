import * as T from 'three'

export const floorCueGLSL=`
  uniform float ignitionTime;
  float floorCue(float x){
    float onset=.092+.027*abs(x);
    return smoothstep(onset,onset+.37,ignitionTime);
  }
`

export function lightingRig(root,depth,screenSize){
  root.updateMatrixWorld(true)
  const lenses=[]
  root.traverse(o=>{if(o.userData.role==='Lens')lenses[o.userData.slot]=o})
  if(lenses.filter(Boolean).length!==3)throw new Error('Expected three lens nodes')
  const sources=lenses.map(()=>new T.Vector3())
  const targets=lenses.map(()=>new T.Vector3())
  const slopes=lenses.map(o=>Math.tan(o.userData.halfAngle))
  const level={value:0},clip={value:new T.Vector2()},progress={value:0}
  const ignitionTime={value:0}
  function makeBeam(reach,slope,primary,uplight=false){
    const length=uplight?reach:reach+1.65
    // Oversized bounding cone. The visible penumbra is integrated below.
    const cone=new T.CylinderGeometry(.13+length*slope*1.48,.13,length,64,1,false)
    cone.translate(0,length*.5,0)
    const volume=new T.Mesh(cone,new T.ShaderMaterial({
      defines:{UPLIGHT:uplight?1:0},
      uniforms:{zScene:{value:depth},screenSize,clip,level,progress,ignitionTime,
        reach:{value:reach},slope:{value:slope},primary:{value:primary?1:0}},
      side:T.BackSide,transparent:true,blending:T.AdditiveBlending,depthWrite:false,depthTest:false,
      vertexShader:`
        ${floorCueGLSL}
        varying float cue;
        varying vec3 eye,exitPoint,mvExit;
        void main(){
          cue=floorCue(modelMatrix[3].x);
          eye=transpose(mat3(modelMatrix))*(cameraPosition-modelMatrix[3].xyz);
          exitPoint=position;
          mvExit=(modelViewMatrix*vec4(position,1.)).xyz;
          gl_Position=projectionMatrix*vec4(mvExit,1.);
        }`,
      fragmentShader:`
        uniform sampler2D zScene;
        uniform vec2 screenSize,clip;
        uniform float reach,slope,level,progress,primary;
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
          float angle=max(.00001,dot(ray.xz,ray.xz));
          float middle=-dot(eye.xz,ray.xz)/angle;
          float width=clamp(.10+(eye.y+middle*ray.y)*slope,.10,1.35);
          float halfSpan=1.65*width*inversesqrt(angle);
          float startT=max(0.,middle-halfSpan);
          endT=min(endT,middle+halfSpan);
          if(endT<=startT)discard;
          float ds=(endT-startT)/12.;
          float haze=0.;
          for(int k=0;k<12;k++){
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
    const light=new T.SpotLight(i===1?0xffebcc:0xffdeb7,0,throwMetres+2,halfAngle,.58,2)
    light.name='Spot '+(i+1)
    light.position.set(0,0,0)
    light.target.position.set(0,throwMetres,0)
    lens.add(light,light.target)
    const volume=makeBeam(throwMetres,slopes[i],i===1)
    volume.name='Volumetric cone '+(i+1)
    lens.add(volume)
    // A lens-sized quad in camera space spreads only the immediate glow.
    // Test against resolved depth so it cannot shine through the valance.
    const halo=new T.Mesh(new T.PlaneGeometry(1.05,1.05),new T.ShaderMaterial({
      uniforms:{zScene:{value:depth},level,clip,screenSize},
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
      fragmentShader:`
        varying vec2 offset;
        varying float forward;
        uniform sampler2D zScene;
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
    uniforms:{sources:{value:sources},targets:{value:targets},slopes:{value:slopes},beamStrength:level,ignitionTime},
    update(camera,p,power){
      level.value=power
      progress.value=p
      clip.value.set(camera.near,camera.far)
      for(const [i,{light,volume,halo}] of fixtures.entries()){
        light.getWorldPosition(sources[i])
        light.target.getWorldPosition(targets[i])
        light.intensity=(i===1?87:69)*power
        volume.visible=halo.visible=power>.00001&&p<.66
      }
    }
  }
}
