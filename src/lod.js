import * as T from 'three'

// Lower detail meshes share the existing attribute buffers. Only element
// indices change, so the authored normals and material bindings are preserved.
function indexLevels(root,bytes,modelBytes) {
  const size=new DataView(bytes).getUint32(0,true)
  const header=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,4,size)))
  if(header.modelBytes!==modelBytes)return []
  let offset=4+size+size%2
  const levels=[]
  for(const [name,count,...sizes] of header.entries){
    const mesh=root.getObjectByName(name)
    const source=mesh.geometry
    if(source.attributes.position.count!==count)return []
    const geometries=sizes.map(length=>{
      const indices=new Uint16Array(bytes,offset,length)
      offset+=length*2
      for(let i=1;i<length;i++)indices[i]+=indices[i-1]
      const geo=new T.BufferGeometry()
      geo.attributes={...source.attributes}
      geo.setIndex(new T.BufferAttribute(indices,1))
      geo.boundingBox=source.boundingBox
      geo.boundingSphere=source.boundingSphere
      return geo
    })
    levels.push({mesh,geometries,source})
  }
  return levels
}

// Partition the static scenery in view order. One indexed draw per mesh,
// even if several adjacent sectors intersect the camera frustum.
function sectors(mesh) {
  const geo=mesh.geometry, pos=geo.attributes.position, indices=geo.index.array
  const groups=Array.from({length:12},()=>({box:new T.Box3(),indices:[]}))
  const v=new T.Vector3()
  for(let i=0;i<indices.length;i+=3){
    v.fromBufferAttribute(pos,indices[i])
    let u=(v.x+7.5)/15
    if(mesh.name==='Stalls')u=v.z/18
    if(mesh.name==='Balconies')u=.5+Math.atan2(v.x,v.z-10.85)/(2*Math.PI)
    const g=groups[Math.max(0,Math.min(11,Math.floor(u*12)))]
    for(let j=i;j<i+3;j++){
      g.indices.push(indices[j])
      g.box.expandByPoint(v.fromBufferAttribute(pos,indices[j]))
    }
  }
  let offset=0
  const ranges=[]
  for(const g of groups){
    if(!g.indices.length)continue
    indices.set(g.indices,offset)
    const start=offset
    offset+=g.indices.length
    ranges.push({start,end:offset,box:g.box.applyMatrix4(mesh.matrixWorld)})
  }
  return frustum=>{
    let start=indices.length,end=0
    for(const r of ranges)if(frustum.intersectsBox(r.box)){
      start=Math.min(start,r.start)
      end=r.end
    }
    mesh.visible=end>start
    if(mesh.visible)geo.setDrawRange(start,end-start)
  }
}

// Blender groups the monitor fittings and floor cable under one material.
// Keep the fittings in the world pass. Both draws share the vertex buffers.
function separateCable(mesh){
  const geo=mesh.geometry, pos=geo.attributes.position, indices=geo.index.array
  const fittings=[],wire=[]
  for(let i=0;i<indices.length;i+=3){
    // The loop ends at z=.26, the monitor housings start beyond z=.45.
    const group=pos.getZ(indices[i])<.45?wire:fittings
    group.push(indices[i],indices[i+1],indices[i+2])
  }
  if(!wire.length||!fittings.length)return
  const mounts=mesh.clone(false)
  mounts.name='Monitor fittings'
  mounts.geometry=new T.BufferGeometry()
  mounts.geometry.attributes={...geo.attributes}
  mounts.geometry.setIndex(fittings)
  mesh.parent.add(mounts)
  geo.setIndex(wire)
}

// Single Blender meshes span both sides of the stage. A shared bounding
// sphere intersects the camera even when every individual piece is outside.
function staticParts(mesh){
  const pos=mesh.geometry.attributes.position, indices=mesh.geometry.index.array
  const cells=new Map(),point=new T.Vector3(),tri=new T.Box3()
  for(let i=0;i<indices.length;i+=3){
    point.fromBufferAttribute(pos,indices[i])
    const key=Math.floor(point.x*2)*128+Math.floor(point.z*2)
    if(!cells.has(key))cells.set(key,new T.Box3())
    tri.makeEmpty().expandByPoint(point)
    for(let j=1;j<=2;j++)tri.expandByPoint(point.fromBufferAttribute(pos,indices[i+j]))
    cells.get(key).union(tri)
  }
  const boxes=Array.from(cells.values(),box=>box.applyMatrix4(mesh.matrixWorld))
  return frustum=>{mesh.visible=boxes.some(box=>frustum.intersectsBox(box))}
}

export function stageGeometry(scene,root,bytes,modelBytes,baked,mobile){
  const mic=[]
  if(bytes){
    try{
      for(const level of indexLevels(root,bytes,modelBytes)){
        level.mesh.geometry=level.geometries[0]
        if(level.geometries.length>1)mic.push(level)
      }
    }catch(error){
      console.warn('Using full stage geometry',error)
    }
  }
  if(baked)separateCable(root.getObjectByName('Cable'))
  scene.updateMatrixWorld(true)
  const stage=[],hall=[]
  if(mobile)for(const name of ['Proscenium','Valance','Velvet','Stalls','Balconies']){
    const mesh=scene.getObjectByName(name)
    if(mesh)(mesh.layers.isEnabled(1)?hall:stage).push(sectors(mesh))
  }
  const distributed=new Set(['Cabinet','RigMetal','Drivers','SpeakerMesh','HeatSink','Sockets',
    'Monitor fittings','Cable','Lead L','Lead R','Boards','StageLip'])
  // Never hide a parent of a moving light.
  root.traverse(mesh=>{
    if(!mesh.isMesh||mesh.children.length)return
    if(distributed.has(mesh.name)){
      stage.push(staticParts(mesh))
      return
    }
    if(!mobile&&!['Valance','Velvet','FlyBar'].includes(mesh.name))return
    if(mobile&&(mesh.name==='Valance'||mesh.name==='Velvet'))return
    if(!mesh.layers.isEnabled(0)&&!mesh.name.startsWith('Uplight '))return
    const box=new T.Box3().setFromObject(mesh)
    stage.push(frustum=>{mesh.visible=frustum.intersectsBox(box)})
  })
  const frustum=new T.Frustum(),projection=new T.Matrix4(),head=new T.Vector3()
  function clip(camera,parts,bottom=0){
    projection.copy(camera.projectionMatrix)
    if(bottom){
      const m=projection.elements
      m[5]/=1-bottom
      m[9]=(m[9]+bottom)/(1-bottom)
    }
    frustum.setFromProjectionMatrix(projection.multiply(camera.matrixWorldInverse))
    for(const update of parts)update(frustum)
  }
  return {
    hall(camera){clip(camera,hall)},
    stage(camera,width,p,bottom){
      // Project the head diameter in pixels, independent of the scroll direction.
      head.set(0,1.52,0).applyMatrix4(camera.matrixWorldInverse)
      const pixels=.13*width*camera.projectionMatrix.elements[0]/Math.max(.01,-head.z)
      for(const {mesh,geometries,source} of mic){
        mesh.geometry=pixels<11?geometries[0]:(p<.65||pixels<65)?geometries[1]:source
      }
      clip(camera,stage,bottom)
    }
  }
}
