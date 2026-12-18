import * as T from 'three'

export function cameraTrack(){
  // Two knots per leg keep the entrance above the box rail and the side
  // pass clear of the capsule. Distance and focal length vary independently.
  const path=[
    [-6.12,5.9,11.8],[-4.19,4.67,8.81],[-2.35,1.04,6.6],
    [-1.21,.84,4.64],[-.29,1.105,3.085],[2.12,1.44,2.24],
    [4.18,1.48,.36],[2.17,1.57,-.98],[.49,1.645,-.75],
    [.23,1.60,-.60],[0,1.56,-.45]
  ]
  return new T.CatmullRomCurve3(path.map(q=>new T.Vector3(...q)),false,'centripetal')
}

export const stops=[.444,.505,.558,.60,.645,.70,.76,.82,1]
export const tileSize=640

// Identical projection for the offline capture and the two live lookups.
export function hallView(rig,p){
  const lens=new T.PerspectiveCamera(p<.65?112:94,1,.072,36)
  rig.getPoint(p,lens.position)
  lens.lookAt(0,p<.65?1.15:1.52,0)
  lens.updateMatrixWorld()
  return lens
}

export function hallProjection(rig,atlas){
  const views=stops.map((p,i)=>{
    const lens=hallView(rig,p)
    const m=new T.Matrix4().multiplyMatrices(lens.projectionMatrix,lens.matrixWorldInverse)
    return {m,offset:new T.Vector2(i%3,Math.floor(i/3))}
  })
  const uniforms={
    venue:{value:atlas},viewA:{value:null},viewB:{value:null},
    cellA:{value:null},cellB:{value:null},blendView:{value:0}
  }
  function update(p){
    let i=0
    while(i<stops.length-2&&p>stops[i+1])i++
    uniforms.viewA.value=views[i].m
    uniforms.viewB.value=views[i+1].m
    uniforms.cellA.value=views[i].offset
    uniforms.cellB.value=views[i+1].offset
    uniforms.blendView.value=T.MathUtils.smoothstep(p,stops[i],stops[i+1])
  }
  update(0)
  return {uniforms,update}
}

export const hallSample=`
  uniform highp sampler2D venue;
  uniform mat4 viewA,viewB;
  uniform vec2 cellA,cellB;
  uniform float blendView;
  vec3 projectView(vec4 clip,vec2 cell){
    vec2 uv=.5+.5*clip.xy/max(.001,clip.w);
    return texture2D(venue,(cell+clamp(uv,.003,.997))/3.).rgb;
  }
  vec3 auditoriumColor(vec3 ray){
    // Intersect the moving sightline with the gallery walls and stalls.
    // Reprojection keeps distant features fixed as adjacent views blend.
    vec3 edge=mix(vec3(-7.15,-.55,-3.),vec3(7.15,7.8,18.),step(vec3(0.),ray));
    vec3 t=abs(edge-cameraPosition)/max(abs(ray),vec3(.0001));
    // The rear balconies curve around a horseshoe, not a flat back wall.
    float distanceToWall=min(t.x,t.z);
    if(cameraPosition.z+ray.z*distanceToWall>10.85){
      vec2 delta=cameraPosition.xz-vec2(0.,10.85);
      float a=max(dot(ray.xz,ray.xz),.00001);
      float b=dot(delta,ray.xz);
      distanceToWall=(sqrt(max(0.,b*b-a*(dot(delta,delta)-7.21*7.21)))-b)/a;
    }
    vec4 q=vec4(cameraPosition+ray*min(distanceToWall,t.y),1.);
    return mix(projectView(viewA*q,cellA),projectView(viewB*q,cellB),blendView);
  }`
