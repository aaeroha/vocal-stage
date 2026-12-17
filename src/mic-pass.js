import * as T from 'three'

// Two narrow, pixel-aligned crops instead of multisampling the whole frame.
// The cable runs across the floor, perpendicular to the stand.
export function micPass(scene,root,renderer,budget){
  const mic=focusPass(scene,root,renderer,budget,false)
  const wire=focusPass(scene,root,renderer,budget,true)
  return (camera,width,height,p)=>{
    mic(camera,width,height,p)
    wire(camera,width,height,p)
  }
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
  const names=cable?['Cable']:['Chrome','Satin','Rubber','Grille']
  const parts=names.map(name=>root.getObjectByName(name))
  const layer=cable?5:4
  const low=budget.dpr===1,tablet=budget.dpr>1.2
  const w=cable?(low?864:tablet?2048:1088):(low?320:tablet?640:448)
  const h=cable?(low?384:tablet?576:448):(low?1256:tablet?1536:1584)
  const target=new T.WebGLRenderTarget(w,h,{depthTexture:new T.DepthTexture(w,h,T.UnsignedIntType)})
  target.scissorTest=true
  const view=new T.PerspectiveCamera()
  const bounds=new T.Box3(),corner=new T.Vector3(),vp=new T.Matrix4()
  const crop={value:new T.Vector4()},step={value:new T.Vector4()},axisDepth={value:new T.Vector2()}
  const resolve=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:{crop,stepSize:step,axisDepth,front:{value:target.texture},zFront:{value:target.depthTexture}},
    transparent:true,premultipliedAlpha:true,depthTest:true,depthWrite:true,
    vertexShader:`
      uniform vec4 crop;
      varying vec2 coord;
      void main(){
        gl_Position=vec4((crop.xy+uv*crop.zw)*2.-1.,0.,1.);
        coord=uv;
      }`,
    fragmentShader:`
      uniform sampler2D front,zFront;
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
  const levels=[[0,.136],[.10,.136],[1.60,.077]]
  let wire
  return function renderMic(camera,width,height,p){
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
    }else for(const [y,r] of levels){
      for(const x of [-r,r])for(const z of [-r,r])
        bounds.expandByPoint(corner.set(x,y,z).applyMatrix4(vp))
    }
    const x=Math.max(0,Math.floor((bounds.min.x+1)*.5*width)-2)
    const y=Math.max(0,Math.floor((bounds.min.y+1)*.5*height)-2)
    const dx=Math.min(width,Math.ceil((bounds.max.x+1)*.5*width)+2)-x
    const dy=Math.min(height,Math.ceil((bounds.max.y+1)*.5*height)+2)-y
    const fit=Math.min(w/dx,h/dy)
    // Leave room for the tallest projection along the 3 -> 4 arc.
    const fine=!cable&&(p<.4||(!tablet&&height<=(low?890:1024)))
    const scale=fine&&fit>=4?4:fit>=2?2:1
    resolve.visible=scale>1&&dx>0&&dy>0
    for(const obj of parts)obj.layers.set(resolve.visible?layer:0)
    if(!resolve.visible)return
    view.copy(camera,false)
    view.layers.set(layer)
    const m=view.projectionMatrix.elements
    m[0]*=width/dx
    m[5]*=height/dy
    m[8]=(m[8]+(2*x+dx)/width-1)*width/dx
    m[9]=(m[9]+(2*y+dy)/height-1)*height/dy
    view.projectionMatrixInverse.copy(view.projectionMatrix).invert()
    crop.value.set(x/width,y/height,dx/width,dy/height)
    step.value.set(scale*dx/w,scale*dy/h,scale/w,scale/h)
    corner.set(0,0,0).applyMatrix4(vp)
    const bottom=corner.y,z0=corner.z
    corner.set(0,1.6,0).applyMatrix4(vp)
    const dz=(corner.z-z0)/(corner.y-bottom)
    axisDepth.value.set(dz/height,.5*(1+z0-dz*(bottom+1)))
    target.viewport.set(0,0,dx*scale,dy*scale)
    target.scissor.copy(target.viewport)
    renderer.getClearColor(oldColor)
    const alpha=renderer.getClearAlpha()
    renderer.setClearColor(0,0)
    renderer.setRenderTarget(target)
    renderer.render(cable?parts[0]:scene,view)
    renderer.setClearColor(oldColor,alpha)
  }
}
