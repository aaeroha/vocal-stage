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

async function loadReflection(){
  const image=new Image()
  image.src=asset('model/radiance.webp')
  await image.decode()
  return image
}

export function loadSceneResources(touchDevice=false){
  const assets=[loadModel(),loadReflection()]
  if(touchDevice&&typeof DecompressionStream==='function'){
    // The full model remains usable if older deployments lack the optional index file.
    assets.push(unpack('model/stage_lod.gz').catch(()=>null))
  }
  return Promise.all(assets)
}
