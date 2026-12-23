import * as T from 'three'
import {GLTFLoader} from '../vendor/loaders/GLTFLoader.js'
import {shadeStage,createHaze} from './surfaces.js'
import {auditorium} from './room.js'
import {scenePacer,mobileBudget} from './mobile.js'
import {cameraTrack} from './hall-views.js'
import {loadReflection} from './stage-assets.js'

const smooth=T.MathUtils.smoothstep

export async function createScene({canvas,touchDevice,resources}){
  const scene=new T.Scene()
  const camera=new T.PerspectiveCamera(36,1,.072,36)
  // MSAA is on the world target. The back buffer only receives a fullscreen FXAA pass.
  const renderer=new T.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:'high-performance'})
  const [model,image]=resources
  const [result,lod,lighting]=await Promise.all([
    new GLTFLoader().parseAsync(model,''),
    import('./lod.js'),
    touchDevice&&resources[3]?import('./baked.js'):null
  ])
  const rig=cameraTrack()
  let baked
  if(lighting){
    try{baked=lighting.bakedStage(resources[3],result.scene,model.byteLength,rig)}
    catch(error){console.warn('Using original stage lighting',error)}
  }
  const probe=new T.Texture(image??await loadReflection())
  probe.needsUpdate=true
  const budget=touchDevice?mobileBudget(navigator,Math.min(innerWidth,innerHeight)):null
  const hall=auditorium(scene,renderer,result.scene,budget,baked)
  shadeStage(result.scene,probe,hall)
  scene.add(result.scene)
  const haze=createHaze(scene,hall.dustDepth,budget)
  const geometry=lod.stageGeometry(scene,result.scene,resources[2],model.byteLength,baked,touchDevice)
  // Baked fixtures never move. Camera, light cues and dust still update,
  // but the scene graph needs only the initial world-matrix pass in stageGeometry.
  if(baked)scene.matrixWorldAutoUpdate=false
  const keys=new T.CatmullRomCurve3([
    [1.26,46.6,.686],[1.61,42,.684],[.707,48,.618],
    [.95,43,.5],[1.444,46,.265],[1.533,37.5,.26]
  ].map(p=>new T.Vector3(...p)),false,'catmullrom',.42)
  const pose=new T.Vector3()
  let w,h,portrait,scale
  function resize(){
    const pixelBudget=touchDevice?(budget.profile==='low'?600000:1300000):2760000
    // Keep every attachment allocated through takeoff, flight and landing.
    const cap=budget?.dpr??1.55
    const next=Math.min(Math.max(1.30,devicePixelRatio),cap,Math.sqrt(pixelBudget/(innerWidth*innerHeight)))
    if(w===innerWidth&&h===innerHeight&&next===scale)return
    w=innerWidth;h=innerHeight;portrait=w/h<=1.2
    scale=next
    renderer.setDrawingBufferSize(w,h,scale)
    hall.resize()
  }
  function place(camera,p){
    rig.getPoint(p,camera.position)
    keys.getPoint(p,pose)
    camera.lookAt(0,pose.x,0)
    camera.fov=pose.y
    const v=w/h
    // Reserve room for the nearer yoke on narrow phones during the descent.
    const framing=portrait?(1-smooth(v,.53,.85))*smooth(p,0,.2)*(1-smooth(p,.2,.4)):0
    const cx=portrait ? .5+.108*framing : pose.z-.014*Math.exp(-((p-.4)**2)/.006)
    const cy=portrait ? .283+.018*framing : .524-.033*smooth(p,.56,.99)
    camera.zoom=portrait?Math.min(.525,v*(.77+.27*smooth(p,.05,.33)))*(1-.18*framing):Math.min(1,v/1.68)
    camera.setViewOffset(w,h,(.5-cx)*w,(.5-cy)*h,w,h)
    camera.updateMatrixWorld()
  }
  function draw(p,cueTime,seconds,speed=0,settled=false){
    place(camera,p)
    // Let the lens stay out of focus through the middle of the flight.
    const motion=smooth(Math.abs(speed),.014,.18)
    if(!touchDevice){
      const blur=5*motion
      canvas.style.filter=blur>=.01?`blur(${blur.toFixed(2)}px)`:''
    }
    haze(p,seconds,touchDevice?motion:0)
    const resting=touchDevice&&settled&&p<.61
    hall.draw(camera,p,cueTime,resting,geometry,touchDevice?motion*scale*3.6:0)
  }
  resize()
  // Avoid a second, invisible world render on mobile at startup.
  if(!touchDevice)draw(.45,1.18,0)
  canvas.addEventListener('webglcontextrestored',()=>location.reload())
  return {draw,resize,budget,frameDue:budget&&scenePacer(budget),
    prepare:budget?(canPrepare,signal)=>hall.prepare(camera,canPrepare,signal,[0,.1].map(p=>()=>{
      const warmCamera=camera.clone()
      place(warmCamera,p)
      hall.warm(warmCamera,p,geometry,p===0?0:scale*3.6)
    })):null,
    createFollower:()=>hall.createFollower(camera)}
}
