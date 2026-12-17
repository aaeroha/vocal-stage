import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {loadSceneResources} from '../src/stage-assets.js'

const read=path=>readFileSync(new URL('../'+path,import.meta.url))
const glb=gunzipSync(read('model/stage_mic.glb.gz'))
const gltf=JSON.parse(glb.toString('utf8',20,20+glb.readUInt32LE(12)))

test('Baked RGB data match the authored meshes and both generated cables',()=>{
  const data=gunzipSync(read('model/baked/Props.gz'))
  const end=data.indexOf(10)
  const {size,index}=JSON.parse(data.toString('utf8',0,end))
  assert.equal(size,glb.length)
  const counts=new Map()
  for(const node of gltf.nodes){
    if(node.mesh===undefined||['Chrome','Satin','Boards','Valance','Velvet','Grille','Drivers'].includes(node.name))continue
    const primitive=gltf.meshes[node.mesh].primitives[0]
    counts.set(node.name.replaceAll('.',''),gltf.accessors[primitive.attributes.POSITION].count)
  }
  for(const side of ['L','R'])counts.set('Lead '+side,81*7)
  let offset=0
  for(const [name,[start,n]] of Object.entries(index)){
    assert.equal(start,offset,name)
    assert.equal(counts.get(name),n,name)
    counts.delete(name)
    offset+=3*n
  }
  assert.equal(counts.size,0)
  assert.equal(end+1+offset,data.length)
})

test('Nine auditorium views fit the 3 by 3 atlas',()=>{
  const webp=read('model/baked/Hall.webp')
  assert.equal(webp.toString('ascii',8,12),'WEBP')
  const format=webp.toString('ascii',12,16)
  if(format==='VP8X'){
    assert.equal(1+webp.readUIntLE(24,3),3*448)
    assert.equal(1+webp.readUIntLE(27,3),3*448)
  }else{
    assert.equal(format,'VP8 ')
    assert.equal(webp.readUInt16LE(26)&16383,3*448)
    assert.equal(webp.readUInt16LE(28)&16383,3*448)
  }
})

test('Beam profile matches the pixel grid in the integration shader',()=>{
  const png=read('model/baked/Beam.png')
  assert.equal(png.readUInt32BE(16),256)
  assert.equal(png.readUInt32BE(20),257)
})

test('Only touch screens fetch baked lighting, failed maps recover the original probe',async()=>{
  const original={fetch:globalThis.fetch,Image:globalThis.Image}
  const warn=console.warn
  const requests=[]
  let missing=null
  try{
    globalThis.fetch=async path=>{
      requests.push(path)
      return new Response(read(path))
    }
    globalThis.Image=class{
      async decode(){
        requests.push(this.src)
        if(missing&&this.src.endsWith(missing))throw Error('Missing map')
        assert.ok(read(this.src).length>0)
      }
    }
    const desktop=await loadSceneResources(false)
    assert.equal(desktop[1].src,'./model/radiance.webp')
    assert.ok(!requests.some(path=>path.includes('/baked/')))
    requests.length=0
    const touch=await loadSceneResources(true)
    assert.equal(touch[0].byteLength,glb.length)
    assert.equal(touch[1],null)
    assert.ok(touch[2].byteLength>0&&touch[3].Props.byteLength>0)
    assert.ok(touch[3].Silver&&touch[3].Drivers&&touch[3].Beam&&touch[3].Floor&&touch[3].Hall)
    assert.ok(!requests.includes('./model/radiance.webp'))
    console.warn=()=>{}
    for(missing of ['/Silver.webp','/Hall.webp']){
      const fallback=await loadSceneResources(true)
      assert.equal(fallback[1].src,'./model/radiance.webp')
      assert.equal(fallback[3],null)
    }
  }finally{
    Object.assign(globalThis,original)
    console.warn=warn
  }
})
