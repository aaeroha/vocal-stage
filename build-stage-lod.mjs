// Offline only. Keep the GLB and its original split normals intact. Lower
// detail levels need only new indices into the same position/normal buffers.
import { readFile, writeFile } from 'node:fs/promises'
import { gzipSync } from 'node:zlib'
import { MeshoptSimplifier as simplify } from '../webp-vocal/node_modules/meshoptimizer/meshopt_simplifier.js'

await simplify.ready
const file = await readFile(new URL('./model/stage_mic.glb', import.meta.url))
const end = 20 + file.readUInt32LE(12)
const gltf = JSON.parse(file.toString('utf8', 20, end))
const bin = end + 8
function read(id) {
  const a = gltf.accessors[id], view = gltf.bufferViews[a.bufferView]
  const ArrayType = {5123:Uint16Array, 5125:Uint32Array, 5126:Float32Array}[a.componentType]
  if (!ArrayType || view.byteStride || a.sparse) throw Error('Expected tightly packed GLB data')
  const offset = file.byteOffset + bin + (view.byteOffset || 0) + (a.byteOffset || 0)
  return new ArrayType(file.buffer, offset, a.count * (a.type === 'VEC3' ? 3 : 1))
}

const targets = {
  Chrome:[5200,21800], Satin:[1000,3100], Grille:[1100,2400],
  Valance:[12600], Velvet:[13900], Cable:[2400], Drivers:[2600],
  FlyBar:[1750], PAR_1:[1500], PAR_2:[1650], PAR_3:[1500], RigMetal:[2400]
}
const blocks = [], entries = []
for (const [name, levels] of Object.entries(targets)) {
  const node = gltf.nodes.find(n => n.name === name)
  const [p] = gltf.meshes[node.mesh].primitives
  const indices = new Uint32Array(read(p.indices))
  const positions = read(p.attributes.POSITION), normals = read(p.attributes.NORMAL)
  if (positions.length / 3 > 65535) throw Error(name + ' requires 32-bit indices')
  const sizes = []
  for (const count of levels) {
    const [lod] = simplify.simplifyWithAttributes(indices, positions, 3, normals, 3,
      [.01,.01,.01], null, count * 3, .04, ['Permissive'])
    // Delta encoding makes adjacent triangles much smaller after gzip.
    const delta = Uint16Array.from(lod, (v, i) => v - (i ? lod[i-1] : 0))
    blocks.push(Buffer.from(delta.buffer))
    sizes.push(delta.length)
  }
  entries.push([name, positions.length / 3, ...sizes])
  console.log(name, indices.length / 3, '=>', sizes.map(s => s / 3))
}
const header = Buffer.from(JSON.stringify({modelBytes:file.length, entries}))
const prefix = Buffer.alloc(4 + header.length + header.length % 2)
prefix.writeUInt32LE(header.length)
header.copy(prefix, 4)
const packed = gzipSync(Buffer.concat([prefix, ...blocks]), {level:9})
await writeFile(new URL('./model/stage_lod.gz', import.meta.url), packed)
console.log(packed.length, 'bytes')
