import {asset} from './assets.js'

async function fetchModel(path){
  const response=await fetch(asset(path))
  if(!response.ok)throw new Error(`Could not load ${path}: ${response.status}`)
  return response
}

async function loadModel(){
  if(typeof DecompressionStream==='function'){
    try{
      const {body}=await fetchModel('model/stage_mic.glb.gz')
      return await new Response(body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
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

export function loadSceneResources(){
  return Promise.all([loadModel(),loadReflection()])
}
