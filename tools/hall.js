// Capture the original auditorium with the same camera path as the site.
import * as T from 'three'
import {buildTheatre} from '../src/theatre.js'
import {cameraTrack,stops,tileSize,hallView} from '../src/hall-views.js'

export async function bakeHall(save){
  const renderer=new T.WebGLRenderer({antialias:false})
  const scene=new T.Scene(),rig=cameraTrack()
  scene.fog=new T.FogExp2(new T.Color(.104,.069,.061),.034)
  scene.userData.house={value:1}
  const theatre=buildTheatre(scene,false)
  renderer.setClearColor(scene.fog.color.clone().multiplyScalar(.398))
  const n=tileSize
  const target=new T.WebGLRenderTarget(n,n,{samples:4})
  const rgba=new Uint8Array(n*n*4)
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=3*n
  const sheet=canvas.getContext('2d',{alpha:false})
  const cell=document.createElement('canvas')
  cell.width=cell.height=n
  for(const [i,p] of stops.entries()){
    theatre(p)
    const camera=hallView(rig,p)
    camera.layers.set(1)
    renderer.setRenderTarget(target)
    renderer.render(scene,camera)
    renderer.readRenderTargetPixels(target,0,0,n,n,rgba)
    if(!rgba.some((v,j)=>j%4!==3&&v>80))throw Error('Empty hall view '+p)
    cell.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(rgba.buffer),n,n),0,0)
    sheet.save()
    const x=(i%3)*n,y=Math.floor(i/3)*n
    sheet.beginPath()
    sheet.rect(x,y,n,n)
    sheet.clip()
    const blur=T.MathUtils.smoothstep(p,.47,.86)
    sheet.filter=`blur(${.32+1.05*blur}px)`
    sheet.drawImage(cell,x,y)
    sheet.restore()
  }
  target.dispose()
  renderer.dispose()
  const uri=canvas.toDataURL('image/webp',.97)
  if(!uri.startsWith('data:image/webp;'))throw Error('WebP encoder required')
  await save('Hall.webp',uri.split(',')[1])
}
