import {asset} from './assets.js'

async function fetchModel(path){
  const response=await fetch(asset(path))
  if(!response.ok)throw new Error(`Could not load ${path}: ${response.status}`)
  return response
}

async function unpack(path){
  const {body}=await fetchModel(path)
  return new Response(body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
}

async function loadModel(){
  if(typeof DecompressionStream==='function'){
    try{
      return await unpack('model/stage_mic.glb.gz')
    }catch(error){
      if(globalThis.vocalStageAssets)throw error
    }
  }
  return (await fetchModel('model/stage_mic.glb')).arrayBuffer()
}

async function loadImage(path){
  const image=new Image()
  image.src=asset(path)
  await image.decode()
  return image
}

export const loadReflection=()=>loadImage('model/radiance.webp')

async function loadBaked(){
  const files=['Floor.webp','Drivers.webp','Apron.webp','Velvet.webp','Valance.webp','Silver.webp',
    'Wire.webp','Gallery.webp','Hall.webp','Beam.png','Bulbs.png','Props.gz']
  const entries=await Promise.all(files.map(async file=>{
    const path='model/baked/'+file
    const value=await (file.endsWith('.gz')?unpack(path):loadImage(path))
    return [file.split('.')[0],value]
  }))
  return Object.fromEntries(entries)
}

export function loadSceneResources(touchDevice=false){
  const model=loadModel()
  if(touchDevice&&typeof DecompressionStream==='function'){
    // Load either the prelit set or the original probe, never both on success.
    const lighting=loadBaked().then(maps=>[null,maps]).catch(async error=>{
      console.warn('Using original stage lighting',error)
      return [await loadReflection(),null]
    })
    return Promise.all([model,lighting,unpack('model/stage_lod.gz').catch(()=>null)])
      .then(([glb,[probe,maps],lod])=>[glb,probe,lod,maps])
  }
  return Promise.all([model,loadReflection()])
}
