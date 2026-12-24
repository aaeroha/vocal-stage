import {startupGate} from './startup.js'
import {chapterFromHash} from './stage-route.js'
import {ignitionGate} from './ignition.js'
import {createGesture} from './gesture.js'
import {loadSceneResources} from './stage-assets.js'


type Motion = {reduced:boolean;visible:boolean;compact:boolean}
type Callbacks = {onChapter:(i:number)=>void;onMenu:(open:boolean)=>void;onMotion:(motion:Motion)=>void;onLight:(lit:boolean)=>void;onSceneReady:(ready:boolean)=>void;onStartup:(waiting:boolean)=>void}
type Tween = {kill():void;progress():number;progress(value:number):Tween}
type TweenOptions = Record<string,unknown>
type Scroll = {start:number;end:number;progress:number;kill():void}
type ScrollTriggerApi = {create(options:{trigger:HTMLElement;start:string;end:string;onUpdate:(self:Scroll)=>void;onRefresh:(self:Scroll)=>void}):Scroll;update():void;refresh():void}
type Ticker = (time:number,deltaMs:number)=>void
type Gsap = {registerPlugin(plugin:ScrollTriggerApi):void;set(target:unknown,options:TweenOptions):void;to(target:unknown,options:TweenOptions):Tween;fromTo(target:unknown,from:TweenOptions,to:TweenOptions):Tween;killTweensOf(target:unknown):void;ticker:{add(callback:Ticker):void;remove(callback:Ticker):void;lagSmoothing(value:number):void}}
type LenisInstance = {on(event:string,callback:()=>void):void;stop():void;start():void;scrollTo(position:number,options:{immediate:boolean;force:boolean}):void;resize():void;raf(ms:number):void;destroy():void}
type Follower = {move(event:PointerEvent):void;reset():void;tick(deltaMs:number,active:boolean,force?:boolean):boolean}
type Stage = {resize():void;draw(progress:number,cue:number,time:number,speed?:number,settled?:boolean):void;budget:unknown;frameDue:((time:number,moving:boolean,dirty:boolean)=>boolean)|null;prepare:((when:()=>boolean,signal:AbortSignal)=>void)|null;createFollower():Follower|null;dispose?():void}
type SceneModule = {createScene(options:{canvas:HTMLCanvasElement;touchDevice:boolean;resources:Awaited<ReturnType<typeof loadSceneResources>>}):Promise<Stage>}
type StageGlobals = {gsap:Gsap;ScrollTrigger:ScrollTriggerApi;Lenis:new(options:Record<string,unknown>)=>LenisInstance;vocalStageLoadScene?:()=>Promise<SceneModule>;vocalStageBootAt?:number;vocalStageEndBoot?:()=>void}

export function createStageController(root:HTMLElement,{onChapter,onMenu,onMotion,onLight,onSceneReady,onStartup}:Callbacks){
const runtime=window as unknown as StageGlobals
const abort=new AbortController(),signal=abort.signal
const $=<T extends HTMLElement=HTMLElement>(q:string)=>root.querySelector<T>(q)!, $$=(q:string)=>[...root.querySelectorAll<HTMLElement>(q)]
const panels=$$('.copy')
const motionPref=matchMedia('(prefers-reduced-motion: reduce)')
const touchDevice=matchMedia('(pointer: coarse)').matches
const compactNav=matchMedia('(max-aspect-ratio:6/5), (max-width:950px)')
const motionKey='vocal-stage-allow-motion'
let allowMotion=false
try{allowMotion=localStorage.getItem(motionKey)==='yes'}catch{}
let reduce=motionPref.matches&&!allowMotion
function reflectMotion(){onMotion({reduced:reduce,visible:motionPref.matches,compact:compactNav.matches})}
reflectMotion()
function smooth(value:number,min:number,max:number){const t=Math.max(0,Math.min(1,(value-min)/(max-min)));return t*t*(3-2*t)}
const {gsap,ScrollTrigger,Lenis}=runtime
gsap.registerPlugin(ScrollTrigger)
gsap.ticker.lagSmoothing(0)
const lenis=new Lenis({autoRaf:false,smoothWheel:false,virtualScroll:()=>false})
lenis.on('scroll',ScrollTrigger.update)
let overlayOpen=false, menuOpened=false
const overlays={active:()=>overlayOpen}
const gate=ignitionGate(220)
const startup=startupGate()
let startupTimer=0,releaseTimer=0
const bootAt=runtime.vocalStageBootAt??performance.now()
function finishStartup(continueQueued=true,force=false){
  if(!startup.active())return
  const remaining=2000-(performance.now()-bootAt)
  if(continueQueued&&!force&&remaining>0){clearTimeout(releaseTimer);releaseTimer=window.setTimeout(()=>finishStartup(true,true),remaining);return}
  clearTimeout(startupTimer);clearTimeout(releaseTimer);runtime.vocalStageEndBoot?.()
  const next=startup.finish()
  onStartup(false)
  if(continueQueued&&next!==null&&!signal.aborted&&!menuOpened&&!overlayOpen)go(next)
}
function skipStartup(){
  finishStartup(false)
  if(current===0)go(1)
}
function setOverlay(open:boolean){
  overlayOpen=open
  if(open){finishStartup(false);gate.cancel();settleFlight();lenis.stop();gesture.reset()}
  else {if(!menuOpened)lenis.start();if(current>=0)seek(current)}
  dirty=true
}
function setMenu(open:boolean){
  if(open){finishStartup(false);gate.cancel();gesture.reset();settleFlight();lenis.stop()}
  else if(!overlayOpen)lenis.start()
  menuOpened=open;onMenu(open);dirty=true
}
function closeMenu(){setMenu(false)}
compactNav.addEventListener('change',()=>{
  if(menuOpened&&!compactNav.matches)closeMenu()
  reflectMotion()
},{signal})
let current=-1,stage:Stage|undefined,progress=0,dirty=true,flight:number|null=null,gesture:ReturnType<typeof createGesture>
// This clock never runs in reverse. Going back to the box keeps the house lit.
const ignition=1.18
const cue={elapsed:0}
let started=false,clock=0,lastPaint=-1

function lightUp(immediate=false){
  if(started)return
  started=true
  document.body.classList.add('lit');onLight(true)
  if(immediate||reduce){cue.elapsed=ignition;dirty=true;return}
  gsap.to(cue,{elapsed:ignition,duration:ignition,ease:'none',onUpdate:()=>{dirty=true}})
}
const track=$('.ticks')
function slideDistance(){
  // Keep the moving block clear of the portrait rail and the desktop header.
  return Math.min(innerHeight*.065,64)
}
function present(i:number){
  if(current===i)return
  const prev=current
  if(prev>=0&&flight===null)gesture?.reset()
  current=i
  // The URL follows the visible chapter at the midpoint, not just at landing.
  // Refreshing during the second half of a flight therefore opens this chapter.
  if(prev>=0&&!overlays.active())history.replaceState(null,'','#'+panels[i].parentElement!.id)
  onChapter(i)
  for(const [j,panel] of panels.entries()){
    const show=i===j
    if(show&&flight!==null)gsap.set(panel,{autoAlpha:1,'--drift':'0px',overwrite:true})
    else if(show){
      const offset=prev<0?18:Math.sign(i-prev)*slideDistance()
      gsap.fromTo(panel,{autoAlpha:0,'--drift':offset+'px'},
        {autoAlpha:1,'--drift':'0px',duration:reduce?0:.42,ease:'power2.out',overwrite:true})
    }
    else gsap.set(panel,{autoAlpha:0,overwrite:true})
  }
}

function sync(p:number){
  progress=p
  track.style.setProperty('--fill',String((1+p*5)/6))
  const i=Math.round(p*5)
  // The lens briefly crosses the typography between chapters 3 and 4.
  $('main').style.opacity='1'
  if(flight===null)present(i)
  const side=smooth(p,.42,.58)
  $('.grade').style.setProperty('--left',String(1-side))
  const corner=smooth(p,.5,.6)*(1-smooth(p,.6,.73))
  $('.grade').style.setProperty('--right',String(side*(1-.44*corner)))
  $('.grade').style.setProperty('--mask',String(smooth(p,.025,.17)))
  dirty=true
}
const scroll=ScrollTrigger.create({
  trigger:$('main'),start:'top top',end:'bottom bottom',
  // ScrollTrigger supplies the range; chapters are controlled exclusively by
  // explicit navigation. Native fragment jumps/scroll restoration must not select a chapter.
  onUpdate:()=>{},onRefresh:()=>{}
})
// The only producer of animated document scroll is the chapter tween.
// Wheel inertia and touches begun during a chapter transition are discarded.
let move:Tween|null=null,velocity=0
const menuOpen=()=>menuOpened
const busy=()=>startup.active()||gate.active()||flight!==null||menuOpen()||overlays.active()
const offset=(i:number)=>scroll.start+(scroll.end-scroll.start)*i/5
const chapterHash=(i=current)=>'#'+panels[Math.max(0,i)].parentElement!.id
function seek(i:number){
  lenis.scrollTo(offset(i),{immediate:true,force:true})
  ScrollTrigger.update()
}
function settleFlight(){
  if(flight===null)return
  const destination=flight
  move?.kill();velocity=0
  present(destination)
  gsap.set(panels[destination],{autoAlpha:1,'--drift':'0px',overwrite:true})
  seek(destination);flight=null;sync(destination/5)
  if(!overlays.active())history.replaceState(null,'',chapterHash(destination))
}
function go(i:number){
  if(i<0||i>=panels.length||overlays.active())return
  closeMenu()
  if(current===0&&i===1&&startup.request(i)){gesture.reset();return}
  finishStartup(false)
  if(i===current&&flight===null){gate.cancel();gesture.reset();return}
  // All chapter navigation (links, rail, keyboard, wheel and swipe) shares
  // this entry point. The bird queues the next performance if already active.
  $('.brand-mark').dispatchEvent(new Event('stage-step'))
  if(!reduce&&(!started||cue.elapsed<ignition||gate.active())){
    gesture.reset(true)
    gsap.to(panels[current],{'--drift':'0px',opacity:1,duration:.36,ease:'sine.out',overwrite:true})
    gate.request(i)
    lightUp()
    return
  }
  lightUp()
  flyTo(i,gesture.reset(i!==current))
}
function flyTo(i:number,springVelocity=0){
  const dist=Math.abs(progress*5-i)
  move?.kill();velocity=0;flight=i
  const cursor={step:progress*5}
  const delta=i/5-progress, duration=1.14+.43*Math.sqrt(dist)
  const land=()=>{
    present(i)
    gsap.set(panels[i],{autoAlpha:1,'--drift':'0px',overwrite:true})
    seek(i);flight=null;velocity=0;sync(i/5)
    history.replaceState(null,'',chapterHash(i))
  }
  if(reduce||dist<.012){land();return}
  const direction=Math.sign(i-current), outgoing=panels[current]
  gsap.killTweensOf(outgoing)
  const drift=parseFloat(outgoing.style.getPropertyValue('--drift'))||0
  const opacity=Number(getComputedStyle(outgoing).opacity),distance=slideDistance()
  function animateCopy(p:number){
    if(!direction)return
    if(p<.5){
      const u=Math.min(1,p/.5), ease=u*u*(3-2*u)
      outgoing.style.setProperty('--drift',(drift+(-direction*distance-drift)*ease)+'px')
      outgoing.style.opacity=String(opacity*(1-ease))
    }else{
      present(i)
      const ease=1-smooth(p,.5,1)
      panels[i].style.setProperty('--drift',direction*distance*ease+'px')
      panels[i].style.opacity=String(1-ease)
    }
  }
  move=gsap.to(cursor,{step:i,duration,ease:'sine.inOut',onUpdate:()=>{
    velocity=delta*Math.PI*Math.sin(Math.PI*move!.progress())/(2*duration)
    animateCopy(move!.progress());seek(cursor.step);sync(cursor.step/5)
  },onComplete:land})
}
function step(d:number){
  const i=current+Math.sign(d)
  if(busy()||i<0||i>=panels.length)return
  go(i)
}
function innerScroll(target:EventTarget|null,dy:number){
  const el=target instanceof Element?target.closest<HTMLElement>('.copy'):null
  if(!el||el.clientHeight>=el.scrollHeight-1)return false
  return dy<0?el.scrollTop>1:el.scrollTop+el.clientHeight<el.scrollHeight-1
}
gesture=createGesture({panels,index:()=>current,busy,paused:()=>overlays.active()||menuOpen(),reduced:()=>reduce,innerScroll,step,
  stopTween(panel:HTMLElement){gsap.killTweensOf(panel);gsap.set(panel,{autoAlpha:1,'--drift':'0px'})}
})
const keydown=(e:KeyboardEvent)=>{
  const target=e.target
  if(!(target instanceof Element))return
  if(overlays.active())return
  if(e.key==='Escape'){
    closeMenu()
  }
  if(target.matches('input,textarea,select,[contenteditable=true]')||menuOpen()||e.ctrlKey||e.altKey||e.metaKey)return
  if(e.key===' '&&target.closest('button,summary,a'))return
  const directions:Record<string,number>={ArrowDown:1,ArrowRight:1,PageDown:1,' ':e.shiftKey?-1:1,ArrowUp:-1,ArrowLeft:-1,PageUp:-1}
  const d=directions[e.key]
  if(!d&&!['Home','End'].includes(e.key))return
  if(d&&(innerScroll(target,d)||target.closest('.nav-group')))return
  e.preventDefault()
  if(e.repeat||busy())return
  if(d)step(d)
  else go(e.key==='Home'?0:5)
}
window.addEventListener('keydown',keydown,{signal})
function resize(){
  const keep=current
  stage?.resize()
  lenis.resize()
  ScrollTrigger.refresh()
  if(flight!==null){seek(progress*5);sync(progress)}
  else if(keep>=0){seek(keep);sync(keep/5)}
  dirty=true
}
window.addEventListener('resize',resize,{signal})
// Respect Reduce Motion by default. Allow an explicit per-site opt-in.
function updateMotion(){
  gesture.reset()
  reduce=motionPref.matches&&!allowMotion
  reflectMotion()
  if(reduce){
    finishStartup();velocity=0
    if(started){gsap.killTweensOf(cue);cue.elapsed=ignition}
    if(flight!==null)move?.progress(1)
    const queued=gate.take();if(queued!==null)flyTo(queued)
    panels.forEach((panel,i)=>gsap.set(panel,{autoAlpha:i===current?1:0,'--drift':'0px',overwrite:true}))
  }
  if(stage&&!touchDevice)configurePointer()
  dirty=true
}
motionPref.addEventListener('change',()=>{
  allowMotion=false
  try{localStorage.removeItem(motionKey)}catch{}
  updateMotion()
},{signal})
function toggleMotion(){
  if(menuOpen())closeMenu()
  allowMotion=!allowMotion
  try{localStorage.setItem(motionKey,allowMotion?'yes':'no')}catch{}
  updateMotion()
}
function advanceIgnition(now:number,litFrame:boolean){
  const next=gate.advance(now,litFrame)
  if(next!==null)flyTo(next)
}
const frameTick:Ticker=(t,deltaMs)=>{
  lenis.raf(t*1000)
  if(document.hidden||overlays.active()||menuOpen())return
  const now=performance.now()
  if(!stage){advanceIgnition(now,cue.elapsed>=ignition);return}
  if(follower?.tick(deltaMs,flight===null&&progress<.66&&!menuOpen()))dirty=true
  const dust=started&&!reduce&&progress<.61&&cue.elapsed>.38
  const moving=!reduce&&(flight!==null||(started&&cue.elapsed<ignition))
  if(!dirty&&!dust){advanceIgnition(now,false);return}
  if(stage.budget){
    // Limit WebGL only. Keep input, scrolling and DOM animations on the GSAP clock.
    // GSAP time is rounded to milliseconds. Use the display timestamp for pacing.
    if(stage.frameDue&&!stage.frameDue(Number(document.timeline?.currentTime??performance.now()),moving,dirty)){advanceIgnition(now,false);return}
  }else if(!dirty&&t-lastPaint<1/31)return
  if(!reduce)clock=t
  lastPaint=t
  try{
    stage.draw(reduce?Math.round(progress*5)/5:progress,cue.elapsed,clock,
      reduce||flight===null?0:velocity,!reduce&&flight===null&&cue.elapsed===ignition)
  }catch(error){
    console.error('Stage rendering failed; keeping the poster.',error)
    const failedStage=stage;stage=undefined;follower=null
    try{failedStage.dispose?.()}catch{}
    onSceneReady(false);document.body.classList.add('fallback')
    finishStartup();advanceIgnition(now,cue.elapsed>=ignition);return
  }
  dirty=false
  advanceIgnition(performance.now(),cue.elapsed>=ignition)
}
gsap.ticker.add(frameTick)
const pointer=matchMedia('(pointer: fine)')
let follower:Follower|null=null
function aimAtFloor(e:PointerEvent){
  if(flight===null&&started&&progress<.66&&!menuOpen()&&!overlays.active())follower?.move(e)
  else follower?.reset()
}
function home(){follower?.reset()}
function configurePointer(){
  if(pointer.matches&&!touchDevice&&!reduce){
    follower??=stage?.createFollower()??null
    window.addEventListener('pointermove',aimAtFloor,{signal})
    document.documentElement.addEventListener('pointerleave',home,{signal})
    window.addEventListener('pointercancel',home,{signal})
    window.addEventListener('blur',home,{signal})
    window.addEventListener('resize',home,{signal})
  }else if(follower){
    window.removeEventListener('pointermove',aimAtFloor)
    document.documentElement.removeEventListener('pointerleave',home)
    window.removeEventListener('pointercancel',home)
    window.removeEventListener('blur',home)
    window.removeEventListener('resize',home)
    if(follower.tick(0,false,true))dirty=true
    follower=null
  }
}

// URL is the single source of truth on first entry and reload. Never infer
// the chapter from scrollY while the prerendered layout is becoming pinned.
const initial=Math.max(0,chapterFromHash(location.hash))
seek(initial);sync(initial/5)
if(initial>0)lightUp(true)
if(document.documentElement.classList.contains('stage-booting')){
  startup.start();onStartup(true)
  startupTimer=window.setTimeout(()=>finishStartup(true,true),Math.max(0,6000-(performance.now()-bootAt)))
}
document.body.classList.add('controls-ready')
$<HTMLCanvasElement>('#scene').addEventListener('webglcontextlost',event=>{
  event.preventDefault();stage=undefined;follower=null;onSceneReady(false);finishStartup()
},{signal})

void (async()=>{
try{
  // Start the large assets and modules together. Yield a paint before starting WebGL.
  const sceneModule=runtime.vocalStageLoadScene?.() ?? (import('./scene.js') as unknown as Promise<SceneModule>)
  const resources=loadSceneResources(touchDevice)
  const paint=new Promise<void>(resolve=>{
    if(document.hidden)resolve()
    else requestAnimationFrame(()=>setTimeout(resolve,0))
  })
  const [{createScene}, loaded]=await Promise.all([sceneModule,resources,paint])
  if(signal.aborted)return
  // Keep the poster interactive while assets arrive. Do not initialize WebGL
  // on the same frame as the first ignition or camera transition.
  async function waitForRest(){
    while(!signal.aborted&&(gate.active()||(started&&cue.elapsed<ignition)||flight!==null||overlayOpen||menuOpened||document.hidden))
      await new Promise(resolve=>setTimeout(resolve,100))
  }
  await waitForRest()
  if(signal.aborted)return
  const loadedStage=await createScene({canvas:$<HTMLCanvasElement>('#scene'),touchDevice,resources:loaded})
  await waitForRest()
  if(signal.aborted){loadedStage.dispose?.();return}
  stage=loadedStage
  if(!touchDevice){
    pointer.addEventListener('change',configurePointer,{signal})
    configurePointer()
  }
  resize()
  stage.draw(progress,cue.elapsed,clock)
  dirty=false;onSceneReady(true)
  finishStartup()
  stage.prepare?.(()=>!signal.aborted&&!document.hidden&&!menuOpen()&&!overlays.active()&&flight===null&&!gate.active()&&(!started||cue.elapsed===ignition),signal)
}catch(err){
  console.error(err)
  stage=undefined;follower=null
  document.body.classList.add('fallback');onSceneReady(false);finishStartup()
}
if(signal.aborted)return
document.body.classList.add('ready')
})()
return {go,setMenu,setOverlay,toggleMotion,skipStartup,getChapterHash:chapterHash,dispose(){
  abort.abort();finishStartup(false);gate.cancel();gesture?.dispose();move?.kill();gsap.killTweensOf(cue);gsap.ticker.remove(frameTick);
  scroll.kill();lenis.destroy();stage?.dispose?.();panels.forEach(panel=>gsap.killTweensOf(panel));
}}
}
