import * as T from 'three'

// Two narrow, pixel-aligned crops instead of multisampling the whole frame.
// The cable runs across the floor, perpendicular to the stand.
export function micPass(scene,root,renderer,budget){
  const mic=focusPass(scene,root,renderer,budget,false)
  const wire=focusPass(scene,root,renderer,budget,true)
  return (camera,width,height,p,bottom,motionRadius)=>{
    const region=mic(camera,width,height,p,bottom,motionRadius)
    wire(camera,width,height,p,bottom)
    return region
  }
}

export function desktopMicPass(scene,root,renderer){
  return focusPass(scene,root,renderer,{profile:'desktop'},false)
}

// Project the corners of a few short segments instead of all cable vertices.
// Build after the mobile index buffers and the monitor split are in place.
function wireBounds(geometry){
  const pos=geometry.attributes.position,point=new T.Vector3()
  const boxes=new Map(),corners=[]
  for(const index of geometry.index.array){
    point.fromBufferAttribute(pos,index)
    const bin=Math.floor(point.x*4)
    if(!boxes.has(bin))boxes.set(bin,new T.Box3())
    boxes.get(bin).expandByPoint(point)
  }
  for(const {min,max} of boxes.values()){
    for(const x of [min.x,max.x])for(const y of [min.y,max.y])for(const z of [min.z,max.z])
      corners.push(new T.Vector3(x,y,z))
  }
  return corners
}

function focusPass(scene,root,renderer,budget,cable){
  const desktop=budget.profile==='desktop'
  const names=cable?['Cable']:['Chrome','Satin','Rubber','Grille']
  const parts=names.map(name=>root.getObjectByName(name))
  const layer=cable?5:4
  const low=budget.profile==='low',tablet=budget.profile==='tablet'
  const w=desktop?1024:cable?(low?880:tablet?1584:1152):(low?576:tablet?1024:704)
  const h=desktop?2048:cable?(low?400:tablet?608:512):(low?1664:tablet?2048:1920)
  const target=new T.WebGLRenderTarget(w,h,{depthTexture:new T.DepthTexture(w,h,T.UnsignedIntType)})
  target.scissorTest=true
  const view=new T.PerspectiveCamera()
  const bounds=new T.Box3(),corner=new T.Vector3(),vp=new T.Matrix4()
  const crop={value:new T.Vector4()},step={value:new T.Vector4()},axisDepth={value:new T.Vector2()}
  const resolve=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:{crop,stepSize:step,axisDepth,front:{value:target.texture},zFront:{value:target.depthTexture}},
    transparent:true,premultipliedAlpha:true,depthTest:true,depthWrite:true,
    // Keep coverage in the offscreen alpha channel for the shaft resolve.
    blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
    blendSrcAlpha:T.OneFactor,blendDstAlpha:T.ZeroFactor,
    vertexShader:`
      uniform vec4 crop;
      varying vec2 coord;
      void main(){
        gl_Position=vec4((crop.xy+uv*crop.zw)*2.-1.,0.,1.);
        coord=uv;
      }`,
    fragmentShader:`
      uniform sampler2D front;
      uniform highp sampler2D zFront;
      uniform vec4 stepSize;
      uniform vec2 axisDepth;
      varying vec2 coord;
      void main(){
        vec2 uv=coord*stepSize.xy;
        vec2 d=stepSize.zw*.25;
        vec4 c=.25*(texture2D(front,uv+d)+texture2D(front,uv-d)
          +texture2D(front,uv+vec2(d.x,-d.y))+texture2D(front,uv+vec2(-d.x,d.y)));
        if(c.a<.001)discard;
        float a=min(texture2D(zFront,uv+d).r,texture2D(zFront,uv-d).r);
        float b=min(texture2D(zFront,uv+vec2(d.x,-d.y)).r,texture2D(zFront,uv+vec2(-d.x,d.y)).r);
        float z=min(a,b);
        // A bilinear tap can cover an edge while its nearest depth tap
        // misses. Use the projected pole axis just for those fringe pixels.
        gl_FragDepth=z<1.?z:dot(axisDepth,vec2(gl_FragCoord.y,1.));
        gl_FragColor=c;
      }`
  }))
  resolve.frustumCulled=false
  resolve.renderOrder=cable?1:2
  resolve.visible=false
  scene.add(resolve)
  const oldColor=new T.Color()
  // Do not let the base, far outside the close-up, consume the whole crop.
  const segments=[[0,.05,.136,.136],[.05,1.40,.019,.019],[1.40,1.61,.064,.038]]
  const box=new T.Box3()
  let wire
  return function renderMic(camera,width,height,p,bottom,motionRadius=0){
    if(cable&&(p>.68||!parts[0].visible)){
      resolve.visible=false
      parts[0].layers.set(0)
      return
    }
    vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    bounds.makeEmpty()
    if(cable){
      vp.multiply(parts[0].matrixWorld)
      wire??=wireBounds(parts[0].geometry)
      for(let i=0;i<wire.length;i++){
        corner.copy(wire[i]).applyMatrix4(vp)
        if(corner.z>=-1&&corner.z<=1)bounds.expandByPoint(corner)
      }
    }else for(const [lo,hi,rx,rz] of segments){
      box.makeEmpty()
      for(const y of [lo,hi])for(const x of [-rx,rx])for(const z of [-rz,rz])
        box.expandByPoint(corner.set(x,y,z).applyMatrix4(vp))
      if(box.max.y>=2*bottom/height-1&&box.min.y<=1)bounds.union(box)
    }
    const x=Math.max(0,Math.floor((bounds.min.x+1)*.5*width)-2)
    const y=Math.max(bottom,Math.floor((bounds.min.y+1)*.5*height)-2)
    const dx=Math.min(width,Math.ceil((bounds.max.x+1)*.5*width)+2)-x
    const dy=Math.min(height,Math.ceil((bounds.max.y+1)*.5*height)+2)-y
    const fit=Math.min(w/dx,h/dy)
    // Leave room for the tallest projection along the 3 -> 4 arc.
    const fine=!cable&&(p<.32||(!tablet&&height<=(low?1216:1400)))
    // At peak blur the close-up already blends neighbouring pixels.
    // Keep supersampling for thin silhouettes, slow moves and every landing.
    const softCloseup=!cable&&p>=.66&&motionRadius>=2.6
    const scale=softCloseup?1:fine&&fit>=4?4:fit>=2?2:1
    const scaleX=desktop?(4*dx<=w?4:2):scale
    const scaleY=desktop?(2*dy<=h?2:1):scale
    resolve.visible=dx>0&&dy>0&&scaleX>1&&scaleX*dx<=w&&scaleY*dy<=h&&(!desktop||p<.69)
    for(const obj of parts)obj.layers.set(resolve.visible?layer:0)
    if(dx<=0||dy<=0)return
    crop.value.set(x/width,y/height,dx/width,dy/height)
    if(!resolve.visible)return desktop?null:crop.value
    view.copy(camera,false)
    view.layers.set(layer)
    const m=view.projectionMatrix.elements
    m[0]*=width/dx
    m[5]*=height/dy
    m[8]=(m[8]+(2*x+dx)/width-1)*width/dx
    m[9]=(m[9]+(2*y+dy)/height-1)*height/dy
    view.projectionMatrixInverse.copy(view.projectionMatrix).invert()
    step.value.set(scaleX*dx/w,scaleY*dy/h,scaleX/w,scaleY/h)
    corner.set(0,0,0).applyMatrix4(vp)
    const baseY=corner.y,z0=corner.z
    corner.set(0,1.6,0).applyMatrix4(vp)
    const dz=(corner.z-z0)/(corner.y-baseY)
    axisDepth.value.set(dz/height,.5*(1+z0-dz*(baseY+1)))
    target.viewport.set(0,0,dx*scaleX,dy*scaleY)
    target.scissor.copy(target.viewport)
    renderer.getClearColor(oldColor)
    const alpha=renderer.getClearAlpha()
    renderer.setClearColor(0,0)
    renderer.setRenderTarget(target)
    renderer.render(cable?parts[0]:scene,view)
    renderer.setClearColor(oldColor,alpha)
    return crop.value
  }
}
