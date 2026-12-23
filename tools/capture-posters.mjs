import {build} from 'esbuild'
import {mkdir,readFile,writeFile,readdir} from 'node:fs/promises'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
const root=path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const entry=await build({absWorkingDir:root,stdin:{contents:`
import {createScene} from './src/scene.js'
import {loadSceneResources} from './src/stage-assets.js'
const canvas=document.querySelector('canvas')
let stage
globalThis.prepareCapture=async(mobile)=>{
  const resources=await loadSceneResources(mobile)
  stage=await createScene({canvas,touchDevice:mobile,resources})
}
globalThis.captureScene=(chapter,lit)=>{
  stage.resize()
  stage.draw(chapter/5,lit?1.18:0,0,0,false)
  return canvas.toDataURL('image/webp',.84)
}
`,resolveDir:root,sourcefile:'capture-scene.js'},bundle:true,format:'esm',target:'es2022',write:false,alias:{three:path.join(root,'vendor','three.module.js')}})
const files=['model/stage_mic.glb.gz','model/stage_lod.gz','model/radiance.webp',...(await readdir(path.join(root,'model/baked'))).map(n=>'model/baked/'+n)]
const assets={}
for(const filename of files){const ext=path.extname(filename);const mime=ext==='.webp'?'image/webp':ext==='.png'?'image/png':'application/gzip';assets[filename]='data:'+mime+';base64,'+(await readFile(path.join(root,filename))).toString('base64')}
const safe=s=>s.replace(/<\/script/gi,'<\\/script')
await mkdir(path.join(root,'dist'),{recursive:true})
const html='<!doctype html><meta charset="utf-8"><style>html,body{margin:0;width:100%;height:100%;background:#130607}canvas{width:100%;height:100%;display:block}</style><canvas></canvas><script type="module">globalThis.vocalStageAssets='+JSON.stringify(assets)+';\n'+safe(entry.outputFiles[0].text)+'</script>'
await writeFile(path.join(root,'dist','capture-posters.html'),html)
console.log('Capture harness: dist/capture-posters.html')
