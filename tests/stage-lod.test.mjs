import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'

test('Mobile levels reference existing vertices in the delivered stage', () => {
  const model=gunzipSync(readFileSync(new URL('../model/stage_mic.glb.gz',import.meta.url)))
  const gltf=JSON.parse(model.toString('utf8',20,20+model.readUInt32LE(12)))
  const bytes=gunzipSync(readFileSync(new URL('../model/stage_lod.gz',import.meta.url)))
  const size=bytes.readUInt32LE(0)
  const {modelBytes,entries}=JSON.parse(bytes.toString('utf8',4,4+size))
  assert.equal(model.length,modelBytes)
  let offset=4+size+size%2
  for(const name of ['Chrome','Satin','Grille']){
    assert.equal(entries.find(row=>row[0]===name).length,4)
  }
  for(const [name,count,...sizes] of entries){
    const node=gltf.nodes.find(obj=>obj.name===name)
    const [prim]=gltf.meshes[node.mesh].primitives
    assert.equal(gltf.accessors[prim.attributes.POSITION].count,count)
    let previous=0
    for(const n of sizes){
      assert.ok(previous<n&&n<gltf.accessors[prim.indices].count,name)
      assert.equal(n%3,0)
      let index=0
      for(let i=0;i<n;i++){
        index=(index+bytes.readUInt16LE(offset))&65535
        assert.ok(index<count,name)
        offset+=2
      }
      previous=n
    }
  }
  assert.equal(offset,bytes.length)
})
