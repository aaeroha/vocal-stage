import {build} from 'esbuild'
import {readFile,writeFile,mkdir,cp,readdir,unlink} from 'node:fs/promises'
import path from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {chapterIds} from './src/stage-route.js'
import {scoreSvg,scoreStillSvg} from './src/score-art.js'
const root=path.dirname(fileURLToPath(import.meta.url)),dist=path.join(root,'dist','react')
const read=name=>readFile(path.join(root,name),'utf8')
const options={absWorkingDir:root,bundle:true,format:'esm',target:'es2022',minify:true,legalComments:'inline',jsx:'automatic',alias:{three:path.join(root,'vendor','three.module.js')},define:{'process.env.NODE_ENV':'"production"'}}
// Resolve deep links before hydration. Only the deployed page starts network
// requests here; standalone images/models are embedded in the offline payload.
function entryBootstrap(online){
  const picture=online?"const profile=matchMedia('(max-width:600px) and (max-aspect-ratio:6/5)').matches?'phone':matchMedia('(max-aspect-ratio:6/5)').matches?'tablet':'desktop';document.documentElement.style.setProperty('--entry-poster','url('+new URL('./media/posters/'+profile+'-'+(chapter+1)+'.webp',document.baseURI).href+')');":""
  const init=`try{history.scrollRestoration='manual'}catch{};const hash=location.hash;{globalThis.vocalStageBootAt=performance.now();document.documentElement.classList.add('stage-booting');const timeout=setTimeout(()=>document.documentElement.classList.remove('stage-booting'),6000);globalThis.vocalStageEndBoot=()=>{clearTimeout(timeout);document.documentElement.classList.remove('stage-booting')}};const ids=${JSON.stringify(chapterIds)};function entry(){const chapter=ids.indexOf(location.hash.slice(1));if(chapter>0){document.documentElement.dataset.entryChapter=String(chapter);${picture}}else{delete document.documentElement.dataset.entryChapter;document.documentElement.style.removeProperty('--entry-poster')}}entry();window.addEventListener('hashchange',()=>{if(!document.body?.classList.contains('stage-enhanced'))entry()});`
  const preload=online?`if(typeof DecompressionStream==='function'&&!navigator.connection?.saveData&&!hash.startsWith('#/interactive')){const link=document.createElement('link');link.rel='preload';link.as='fetch';link.crossOrigin='anonymous';link.fetchPriority='low';link.href='./model/stage_mic.glb.gz';document.head.append(link)}`:''
  return '<script>(()=>{'+init+preload+'})()</script>'
}
const withScoreArt=html=>html.replace('<!-- score-art -->',()=>scoreSvg.replace('<svg ','<svg class="score-book" '))
const staticFiles=['index.html','instrument.html','instrument.css','instrument.js','sitemap.xml']
const staticDirs=['fonts','media','model','models','draco','vendor','instruments/runtime']
await mkdir(dist,{recursive:true})
for(const file of staticFiles)await cp(path.join(root,file),path.join(dist,file))
await writeFile(path.join(dist,'instrument.html'),withScoreArt(await read('instrument.html')))
for(const folder of staticDirs)await cp(path.join(root,folder),path.join(dist,folder),{recursive:true})
await writeFile(path.join(dist,'media','score-loader.svg'),scoreSvg)
await writeFile(path.join(dist,'media','score-loader-still.svg'),scoreStillSvg)
await mkdir(path.join(dist,'src'),{recursive:true})
const siteStyles=['style','interface','brand','studio','loader','legal']
for(const name of [...siteStyles.map(name=>name+'.css'),'info.css','info-brand.js','songbird.js','analytics.js'])await cp(path.join(root,'src',name),path.join(dist,'src',name))
const result=await build({...options,entryPoints:['src/react/main.tsx'],outdir:path.join(dist,'assets'),entryNames:'app',chunkNames:'chunks/[name]-[hash]',splitting:true,metafile:true})
// Render the very same React app to HTML at build time (no Node server on Pages).
// Keep the temporary Node bundle outside the deployed artifact.
const serverBundle=path.join(root,'dist','.prerender.mjs')
await build({absWorkingDir:root,entryPoints:['src/react/prerender.tsx'],outfile:serverBundle,
  bundle:true,platform:'node',format:'esm',target:'node22',jsx:'automatic',packages:'external',
  external:['./scene.js'],define:{'process.env.NODE_ENV':'"production"'}})
try {
  const {renderMain,renderPage,pages}=await import(pathToFileURL(serverBundle).href)
  const template=withScoreArt(await read('index.html')).replace(/<meta name="viewport"[^>]*>/,m=>m+'\n  '+entryBootstrap(true))
  const baseUrl=template.match(/<link rel="canonical" href="([^"]+)"/)?.[1]
  if(!baseUrl)throw new Error('Missing canonical URL in index.html')
  const placeholder='<div id="root"></div>'
  if(!template.includes(placeholder))throw new Error('Missing React root placeholder')
  await writeFile(path.join(dist,'index.html'),template.replace(placeholder,()=>'<div id="root">'+renderMain()+'</div>'))
  for(const page of pages){
    const folder=path.join(dist,page.slug)
    await mkdir(folder,{recursive:true})
    await writeFile(path.join(folder,'index.html'),renderPage(page,baseUrl))
  }
  const locations=[baseUrl,...pages.map(page=>new URL(page.slug+'/',baseUrl).href)]
  const xml=locations.map(url=>'<url><loc>'+url.replaceAll('&','&amp;')+'</loc></url>').join('')
  await writeFile(path.join(dist,'sitemap.xml'),'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+xml+'</urlset>\n')
  await writeFile(path.join(dist,'.nojekyll'),'')
  console.log('SSG:',locations.length,'indexable HTML pages')
}finally{await unlink(serverBundle)}
console.log('React production build:',dist, Object.keys(result.metafile.outputs).length,'JS chunks')
if(!process.argv.includes('--standalone'))process.exit(0)

// Offline bundle: preserve the 2.28 embedded-resource protocol and lazy WebGL scene.
const safe=s=>s.replace(/\/\/# sourceMappingURL=.*/g,'').replace(/<\/script/gi,'<\\/script')
const embed=(id,value)=>`<script type="text/plain" id="${id}">${safe(value)}</script>`
const b64=async p=>(await readFile(path.join(root,p))).toString('base64')
const mime={'.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.jpeg':'image/jpeg','.woff2':'font/woff2','.gz':'application/gzip','.glb':'model/gltf-binary','.mp3':'audio/mpeg','.wasm':'application/wasm','.js':'text/javascript'}
async function walk(dir){const entries=await readdir(path.join(root,dir),{withFileTypes:true}),nested=await Promise.all(entries.map(e=>e.isDirectory()?walk(`${dir}/${e.name}`):[`${dir}/${e.name}`]));return nested.flat()}
const fontPaths=await walk('fonts')
async function fontCSS(css,prefix){for(const name of fontPaths.filter(n=>n.endsWith('.woff2')))css=css.replaceAll(prefix+name,`data:font/woff2;base64,${await b64(name)}`);return css}
let html=withScoreArt(await read('index.html')).replace(/<meta name="viewport"[^>]*>/,m=>m+'\n  '+entryBootstrap(false))
const brand=['media/favicon-nightingale.png','media/vocal-mark.png'];for(const name of brand)html=html.replaceAll('./'+name,`data:image/png;base64,${await b64(name)}`)
for(const name of siteStyles){
  const css=await fontCSS(await read(`src/${name}.css`),'../')
  html=html.replace(`<link rel="stylesheet" href="./src/${name}.css">`,()=>`<style>${css}</style>`)
}
const safeAnalytics=safe(await read('src/analytics.js'));html=html.replace('<script defer src="./src/analytics.js"></script>',()=>`<script>${safeAnalytics}</script>`)
const libs=[];for(const name of ['gsap.min.js','ScrollTrigger.min.js','lenis.min.js']){html=html.replace(`  <script defer src="./vendor/${name}"></script>\n`,'');libs.push(`<script>${safe(await read('vendor/'+name))}</script>`)}
const files=['model/stage_mic.glb.gz','model/stage_lod.gz','model/radiance.webp',...await walk('model/baked'),...await walk('media'),...await walk('models'),...await walk('draco')].filter(p=>mime[path.extname(p)]&&p!=='media/og-cover-v2.jpg')
const payload=[];for(const name of [...new Set(files)].sort())payload.push(embed('asset:'+name,`data:${mime[path.extname(name)]};base64,${await b64(name)}`))
let shell=withScoreArt(await read('instrument.html'));for(const name of brand)shell=shell.replaceAll('./'+name,`data:image/png;base64,${await b64(name)}`)
const studioStyle=await read('src/studio.css')
shell=shell.replace('<link rel="stylesheet" href="./src/studio.css">',()=>`<style>${studioStyle}</style>`)
const loaderStyle=await read('src/loader.css')
shell=shell.replace('<link rel="stylesheet" href="./src/loader.css">',()=>`<style>${loaderStyle}</style>`)
const toolStyle=await fontCSS(await read('instrument.css'),'./');shell=shell.replace('<link rel="stylesheet" href="./instrument.css">',()=>`<style>${toolStyle}</style>`).replace('<script defer src="./instrument.js"></script>','<!-- instrument entry -->')
payload.push(embed('instrument:shell',shell));for(const tool of ['piano','test','anatomy'])payload.push(embed('instrument:'+tool,await read(`instruments/runtime/${tool}.js`)))
const scene=await build({...options,entryPoints:['src/scene.js'],write:false});payload.push(embed('stage:scene',scene.outputFiles[0].text))
const app=await build({...options,entryPoints:['src/react/main.tsx'],external:['./scene.js'],write:false})
const boot=`const embedded=id=>document.getElementById(id)?.textContent;globalThis.vocalStageAssets=new Proxy(Object.create(null),{get:(_,path)=>embedded('asset:'+path)});globalThis.vocalStageLoadScene=async()=>{const url=URL.createObjectURL(new Blob([embedded('stage:scene')],{type:'text/javascript'}));try{return await import(url)}finally{URL.revokeObjectURL(url)}};globalThis.vocalStageInstrument=tool=>embedded('instrument:shell').replaceAll('<'+String.fromCharCode(92)+'/script','<'+'/script').replace('<!-- instrument entry -->',()=>'<script>'+embedded('instrument:'+tool)+'</'+'script>');`
html=html.replace('<script type="module" src="./assets/app.js"></script>',()=>[...libs,`<script type="module">${safe(boot+app.outputFiles[0].text)}</script>`,...payload].join('\n'))
const filename='Vocal-Stage-v3.4.html';await writeFile(path.join(root,filename),html);console.log('Standalone:',filename,Buffer.byteLength(html),'bytes')
