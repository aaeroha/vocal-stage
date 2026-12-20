import {bookingContent} from './catalog.js'
import {loadSceneResources} from './stage-assets.js'
import {createOverlays} from './overlays.js'
import {asset} from './assets.js'

const $=q=>document.querySelector(q)
const $$=q=>[...document.querySelectorAll(q)]
const panels=$$('.copy')
const links=$$('header [data-go]')
const names=['Главная','Обо мне','Подход','Тест голоса','Формат','Контакты']
const motionPref=matchMedia('(prefers-reduced-motion: reduce)')
const touchDevice=matchMedia('(pointer: coarse)').matches
const motionButton=$('.scene-motion')
const compactNav=matchMedia('(max-aspect-ratio:6/5), (max-width:950px)')
const motionKey='vocal-stage-allow-motion'
let allowMotion=false
try{allowMotion=localStorage.getItem(motionKey)==='yes'}catch{}
let reduce=motionPref.matches&&!allowMotion
function reflectMotion(){
  const host=compactNav.matches?$('#sections'):$('footer')
  if(motionButton.parentElement!==host)host.append(motionButton)
  motionButton.hidden=!motionPref.matches
  motionButton.textContent=reduce?'Включить анимацию':'Отключить анимацию'
}
reflectMotion()
compactNav.addEventListener('change',reflectMotion)
function smooth(value,min,max){
  const t=Math.max(0,Math.min(1,(value-min)/(max-min)))
  return t*t*(3-2*t)
}
bookingContent($('.direct-contacts'))
const topics=$$('.topic button')
// On portrait screens let the visitor see all choices before expanding an answer.
if(matchMedia('(max-aspect-ratio:6/5)').matches) for(const topic of topics)topic.setAttribute('aria-expanded','false')
for(const topic of topics)topic.onclick=async()=>{
  const shouldOpen=topic.getAttribute('aria-expanded')!=='true'
  for(const other of topics)other.setAttribute('aria-expanded',String(other===topic&&shouldOpen))
  if(!shouldOpen)return
  // Wait for both accordion rows to settle. Only move the local scroll area.
  const panel=topic.closest('.copy')
  await Promise.allSettled(topic.nextElementSibling.getAnimations().map(animation=>animation.finished))
  if(topic.getAttribute('aria-expanded')!=='true'||panel.inert)return
  const row=topic.parentElement.getBoundingClientRect(),bounds=panel.getBoundingClientRect()
  const delta=row.top<bounds.top?row.top-bounds.top:Math.max(0,row.bottom-bounds.bottom)
  if(delta)panel.scrollBy({top:delta,behavior:reduce?'instant':'smooth'})
}
// Center the chapter against its largest answer, including after font reflow.
const steps=$('.steps')
const sizeSteps=new ResizeObserver(()=>{
  const labels=topics.reduce((total,t)=>total+t.offsetHeight+1,0)
  const tallest=Math.max(...$$('.explanation p').map(p=>p.offsetHeight))
  steps.style.setProperty('--steps-height',labels+tallest+'px')
})
for(const node of [...topics,...$$('.explanation p')])sizeSteps.observe(node)
const {gsap,ScrollTrigger,Lenis}=window
gsap.registerPlugin(ScrollTrigger)
gsap.ticker.lagSmoothing(0)
const lenis=new Lenis({autoRaf:false,smoothWheel:false,virtualScroll:()=>false})
lenis.on('scroll',ScrollTrigger.update)
const overlays=createOverlays({
  onToggle(open){
    $('.interface').inert=open
    if(open){
      pendingChapter=null
      settleFlight()
      lenis.stop()
      swipe=null
      last=-Infinity
    }else{
      lenis.start()
      if(current>=0)seek(current)
    }
    dirty=true
  },
  focusFallback:()=>matchMedia('(max-aspect-ratio:6/5), (max-width:950px)').matches ? $('.menu') : $('#tool-links').previousElementSibling,
  getChapterHash:()=>chapterHash(),
  goToBooking:()=>go(5),
})


let current=-1,stage,progress=0,dirty=true,flight=null
// This clock never runs in reverse. Going back to the box keeps the house lit.
const ignition=1.18
const cue={elapsed:0}
let started=false,clock=0,lastPaint=-1
let sceneLoading=true,pendingChapter=null
function lightUp(immediate=false){
  if(started)return
  started=true
  document.body.classList.add('lit')
  if(immediate||reduce){cue.elapsed=ignition;dirty=true;return}
  gsap.to(cue,{elapsed:ignition,duration:ignition,ease:'none',onUpdate:()=>{dirty=true}})
}
const track=$('.ticks')
const ticks=names.map((name,i)=>{
  const button=document.createElement('button')
  button.title=name;button.setAttribute('aria-label',name)
  button.addEventListener('click',()=>go(i))
  track.appendChild(button)
  return button
})
function slideDistance(){
  // Keep the moving block clear of the portrait rail and the desktop header.
  return Math.min(innerHeight*(innerWidth/innerHeight<=1.2 ? .10 : .14),150)
}
function present(i){
  if(current===i){
    if(panels[i].style.visibility==='hidden'&&(flight===null||flight===i))
      gsap.to(panels[i],{autoAlpha:1,'--drift':'0px',duration:reduce?0:.32,overwrite:true})
    return
  }
  const prev=current
  current=i
  if(i===1){
    const portrait=$('[data-portrait]')
    if(portrait&&!portrait.hasAttribute('src')) portrait.src=asset('media/teacher-portrait.webp')
  }
  $('.interface').dataset.copySide=panels[i].classList.contains('right')?'right':'left'
  for(const [j,panel] of panels.entries()){
    const show=i===j
    panel.classList.toggle('active',show)
    panel.inert=!show
    if(show){
      const offset=prev<0?18:Math.sign(i-prev)*slideDistance()
      gsap.fromTo(panel,{autoAlpha:0,'--drift':offset+'px'},
        {autoAlpha:1,'--drift':'0px',duration:reduce?0:.55,ease:'power2.out',overwrite:true})
    }
    else gsap.set(panel,{autoAlpha:0,overwrite:true})
    if(i===j)ticks[j].setAttribute('aria-current','step')
    else ticks[j].removeAttribute('aria-current')
  }
  for(const l of links){
    if(+l.dataset.go===i)l.setAttribute('aria-current','location')
    else l.removeAttribute('aria-current')
  }
  $('#current').textContent=(i+1)+' / '+panels.length
  const hint=$('.scroll-hint')
  hint.classList.toggle('end',i===5)
  hint.lastElementChild.textContent=i===5?'К началу':'Листайте вниз'
  hint.dataset.go=i===5?0:i+1
  hint.href='#'+panels[+hint.dataset.go].parentElement.id
}

function sync(p){
  progress=p
  track.style.setProperty('--fill',(1+p*5)/6)
  const i=Math.round(p*5)
  // The lens briefly crosses the typography between chapters 3 and 4.
  $('main').style.opacity=reduce?'1':String(smooth(Math.abs(p-.5),.025,.071))
  if(i===current||flight===null||i===flight)present(i)
  if(flight!==null&&i!==current)gsap.set(panels[current],{autoAlpha:0,overwrite:true})
  const side=smooth(p,.42,.58)
  $('.grade').style.setProperty('--left',1-side)
  const corner=smooth(p,.5,.6)*(1-smooth(p,.6,.73))
  $('.grade').style.setProperty('--right',side*(1-.44*corner))
  $('.grade').style.setProperty('--mask',smooth(p,.025,.17))
  dirty=true
}
const scroll=ScrollTrigger.create({
  trigger:$('main'),start:'top top',end:'bottom bottom',
  onUpdate:self=>sync(self.progress),onRefresh:self=>sync(self.progress)
})
const navGroups = $$('.nav-group')
const headerTarget = control => control.closest('.nav-list')?.closest('.nav-group')?.querySelector('.nav-trigger') ?? control
function setDropdown(group, open) {
  group.querySelector('.nav-trigger').setAttribute('aria-expanded', String(open))
  group.querySelector('.nav-list').hidden = !open
}
function closeDropdowns(except) {
  for (const group of navGroups) if (group !== except) setDropdown(group, false)
}
for (const group of navGroups) {
  const trigger = group.querySelector('.nav-trigger')
  const list = group.querySelector('.nav-list')
  const hover = matchMedia('(hover:hover) and (pointer:fine) and (min-width:951px) and (min-aspect-ratio:6/5)')
  function open() { closeDropdowns(group); setDropdown(group, true) }
  trigger.onclick = event => {
    if (list.hidden || (hover.matches && event.detail > 0)) open()
    else setDropdown(group, false)
  }
  group.onpointerenter = event => { if (hover.matches && event.pointerType === 'mouse') open() }
  group.onpointerleave = () => {
    if (hover.matches && !list.contains(document.activeElement)) setDropdown(group, false)
  }
  group.onfocusout = event => { if (!group.contains(event.relatedTarget) && hover.matches) setDropdown(group, false) }
  group.onkeydown = event => {
    if (event.key === 'Escape' && !list.hidden) {
      event.stopPropagation()
      setDropdown(group, false)
      trigger.focus()
    }
    if (event.target === trigger && event.key === 'ArrowDown') {
      event.preventDefault()
      event.stopPropagation()
      open()
      list.firstElementChild.focus()
    }
  }
}
document.addEventListener('pointerdown', event => {
  if (!event.target.closest('.nav-group')) closeDropdowns()
})

function closeMenu(){
  closeDropdowns()
  $('header').classList.remove('open')
  $('.menu').setAttribute('aria-expanded','false')
  $('.menu').setAttribute('aria-label','Открыть меню')
  if(!overlays.active())lenis.start()
}
// The only producer of animated document scroll is the chapter tween.
// Wheel inertia and touches begun during the settle period are discarded.
const cooldown=250
let nextAllowed=0,move=null,velocity=0
const menuOpen=()=>$('header').classList.contains('open')
const busy=()=>pendingChapter!==null||flight!==null||(started&&cue.elapsed<ignition)||performance.now()<nextAllowed||menuOpen()||overlays.active()
const offset=i=>scroll.start+(scroll.end-scroll.start)*i/5
const chapterHash=(i=current)=>'#'+panels[Math.max(0,i)].parentElement.id
function seek(i){
  lenis.scrollTo(offset(i),{immediate:true,force:true})
  ScrollTrigger.update()
}
function settleFlight(){
  if(flight===null)return
  const destination=flight
  move?.kill()
  velocity=0
  flight=null
  seek(destination)
  sync(destination/5)
}
function go(i){
  closeMenu()
  if(overlays.active())return
  // Keep the entire first light cue visible, even if a gesture arrives while loading.
  if(sceneLoading){pendingChapter=i;return}
  lightUp()
  const dist=Math.abs(progress*5-i)
  move?.kill()
  velocity=0
  flight=i
  const cursor={step:progress*5}
  const delta=i/5-progress, duration=1.14+.43*Math.sqrt(dist)
  const land=()=>{
    seek(i)
    flight=null
    velocity=0
    sync(i/5)
    nextAllowed=performance.now()+cooldown
    history.replaceState(null,'',chapterHash(i))
  }
  if(reduce||dist<.012){land();return}
  if(i!==current){
    gsap.to(panels[current],{
      '--drift':Math.sign(current-i)*slideDistance()+'px',autoAlpha:0,
      duration:.55,ease:'power1.inOut',overwrite:true
    })
  }
  move=gsap.to(cursor,{step:i,delay:Math.max(0,ignition-cue.elapsed),
    duration,ease:'sine.inOut',
    // Keep the 3D pose subpixel-accurate even where native scrollY is rounded.
    onUpdate:()=>{
      // Exact derivative of sine.inOut in normalized scroll units per second.
      velocity=delta*Math.PI*Math.sin(Math.PI*move.progress())/(2*duration)
      seek(cursor.step)
      progress=cursor.step/5
      dirty=true
    },onComplete:land})
}
function step(d){
  const i=current+Math.sign(d)
  if(!busy()&&i>=0&&i<panels.length)go(i)
}
function innerScroll(target,dy){
  const el=target.closest('.copy')
  if(!el||el.clientHeight>=el.scrollHeight-1)return false
  return dy<0?el.scrollTop>1:el.scrollTop+el.clientHeight<el.scrollHeight-1
}
for(const a of $$('[data-go]'))a.onclick=ev=>{ev.preventDefault();go(+a.dataset.go)}
for(const control of $$('[data-catalog]'))control.onclick=()=>{closeMenu();overlays.openCatalog(control.dataset.catalog, headerTarget(control))}
$('[data-faq]').onclick=event=>{closeMenu();overlays.openFaq(event.currentTarget)}
$('[data-lesson]').onclick=event=>overlays.openLesson(event.currentTarget)
$('[data-voice-test]').onclick=event=>overlays.openVoiceTest(event.currentTarget)
for (const link of $$('[data-tool]')) link.onclick = event => {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
  event.preventDefault()
  closeMenu()
  overlays.goInteractive(link.dataset.tool, headerTarget(link))
}
window.addEventListener('hashchange',()=>overlays.syncRoute())
let last=-Infinity,total=0,spent=false
window.addEventListener('wheel',e=>{
  if(overlays.active()||e.ctrlKey||e.metaKey||!e.deltaY||menuOpen()&&e.target.closest('nav'))return
  if(Math.abs(e.deltaX)>Math.abs(e.deltaY)){e.preventDefault();return}
  const dy=e.deltaY*(e.deltaMode===1?17:e.deltaMode===2?innerHeight:1)
  const now=performance.now()
  if(now-last>145){total=0;spent=false}
  last=now
  if(innerScroll(e.target,dy)&&!menuOpen()){spent=true;return}
  e.preventDefault()
  if(busy()||spent){spent=true;return}
  if(dy*total<0)total=0
  total+=dy
  if(Math.abs(total)>=(started?16:4)){spent=true;step(started?total:1)}
},{passive:false,capture:true})
let swipe
window.addEventListener('touchstart',e=>{
  if(overlays.active())return
  const t=e.touches[0]
  swipe=e.touches.length===1?{x:t.clientX,y:t.clientY,spent:busy(),nested:null}:null
},{passive:true,capture:true})
window.addEventListener('touchmove',e=>{
  if(overlays.active()||!swipe||e.touches.length!==1||menuOpen()&&e.target.closest('nav'))return
  const dy=swipe.y-e.touches[0].clientY,dx=swipe.x-e.touches[0].clientX
  if(!dy||Math.abs(dy)<Math.abs(dx)){if(e.cancelable)e.preventDefault();return}
  if(swipe.nested===null)swipe.nested=innerScroll(e.target,dy)&&!menuOpen()
  if(swipe.nested)return
  if(e.cancelable)e.preventDefault()
  if(swipe.spent||Math.abs(dy)<36)return
  swipe.spent=true
  step(dy)
},{passive:false,capture:true})
for(const type of ['touchend','touchcancel'])window.addEventListener(type,()=>{swipe=null},{passive:true})
$('.menu').onclick=()=>{
  if($('header').classList.contains('open'))return closeMenu()
  settleFlight()
  lenis.stop()
  $('header').classList.add('open')
  $('.menu').setAttribute('aria-expanded','true')
  $('.menu').setAttribute('aria-label','Закрыть меню')
}
window.addEventListener('keydown',e=>{
  if(overlays.active())return
  if(e.key==='Escape'){
    closeMenu()
  }
  if(e.target.matches('input,textarea,select,[contenteditable=true]')||menuOpen()||e.ctrlKey||e.altKey||e.metaKey)return
  if(e.key===' '&&e.target.closest('button,summary,a'))return
  const d=({ArrowDown:1,ArrowRight:1,PageDown:1,' ':e.shiftKey?-1:1,ArrowUp:-1,ArrowLeft:-1,PageUp:-1})[e.key]
  if(!d&&!['Home','End'].includes(e.key))return
  if(d&&(innerScroll(e.target,d)||e.target.closest('.nav-group')))return
  e.preventDefault()
  if(e.repeat||busy())return
  if(d)step(d)
  else go(e.key==='Home'?0:5)
})
function resize(){
  const keep=flight??current
  stage?.resize()
  lenis.resize()
  ScrollTrigger.refresh()
  if(keep>=0&&flight===null){seek(keep);sync(keep/5)}
  dirty=true
}
window.addEventListener('resize',resize)
// Respect Reduce Motion by default. Allow an explicit per-site opt-in.
function updateMotion(){
  reduce=motionPref.matches&&!allowMotion
  reflectMotion()
  if(reduce){
    velocity=0
    if(started){gsap.killTweensOf(cue);cue.elapsed=ignition}
    if(flight!==null)move?.progress(1)
    panels.forEach((panel,i)=>gsap.set(panel,{autoAlpha:i===current?1:0,'--drift':'0px',overwrite:true}))
  }
  if(stage&&!touchDevice)configurePointer()
  dirty=true
}
motionPref.addEventListener('change',()=>{
  allowMotion=false
  try{localStorage.removeItem(motionKey)}catch{}
  updateMotion()
})
motionButton.onclick=()=>{
  if(menuOpen())closeMenu()
  allowMotion=!allowMotion
  try{localStorage.setItem(motionKey,allowMotion?'yes':'no')}catch{}
  updateMotion()
}
gsap.ticker.add((t,deltaMs)=>{
  lenis.raf(t*1000)
  if(!stage||document.hidden||overlays.active())return
  if(stage.budget&&menuOpen())return
  if(follower?.tick(deltaMs,flight===null&&progress<.66&&!menuOpen()))dirty=true
  const dust=started&&!reduce&&progress<.61&&cue.elapsed>.38
  const moving=!reduce&&(flight!==null||(started&&cue.elapsed<ignition))
  if(!dirty&&!dust)return
  if(stage.budget){
    // Limit WebGL only. Keep input, scrolling and DOM animations on the GSAP clock.
    // GSAP time is rounded to milliseconds. Use the display timestamp for pacing.
    if(!stage.frameDue(document.timeline?.currentTime??performance.now(),moving,dirty))return
  }else if(!dirty&&t-lastPaint<1/31)return
  if(!reduce)clock=t
  lastPaint=t
  stage.draw(reduce?Math.round(progress*5)/5:progress,cue.elapsed,clock,
    reduce||flight===null?0:velocity,!reduce&&flight===null&&cue.elapsed===ignition)
  dirty=false
})
const pointer=matchMedia('(pointer: fine)')
let follower=null
function aimAtFloor(e){
  if(flight===null&&started&&progress<.66&&!menuOpen()&&!overlays.active())follower.move(e)
  else follower.reset()
}
function home(){follower?.reset()}
function configurePointer(){
  if(pointer.matches&&!touchDevice&&!reduce){
    follower??=stage.createFollower()
    window.addEventListener('pointermove',aimAtFloor)
    document.documentElement.addEventListener('pointerleave',home)
    window.addEventListener('pointercancel',home)
    window.addEventListener('blur',home)
    window.addEventListener('resize',home)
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

const initial=panels.findIndex((panel)=>location.hash==='#'+panel.parentElement.id)
if(initial>=0){
  seek(initial)
  sync(initial/5)
}else sync(scroll.progress)
if(progress>.001||initial>0)lightUp(true)
overlays.syncRoute()
document.body.classList.add('controls-ready')

try{
  // Start the large assets and modules together. Yield a paint before starting WebGL.
  const sceneModule=globalThis.vocalStageLoadScene?.() ?? import('./scene.js')
  const resources=loadSceneResources(touchDevice)
  const paint=new Promise(resolve=>{
    if(document.hidden)resolve()
    else requestAnimationFrame(()=>setTimeout(resolve,0))
  })
  const [{createScene}, loaded]=await Promise.all([sceneModule,resources,paint])
  stage=await createScene({canvas:$('#scene'),touchDevice,resources:loaded})
  if(!touchDevice){
    pointer.addEventListener('change',configurePointer)
    configurePointer()
  }
  resize()
  if(progress>.001)lightUp(true)
  stage.draw(progress,cue.elapsed,clock)
  dirty=false
  stage.prepare?.(()=>!document.hidden&&!menuOpen()&&!overlays.active()&&flight===null&&(!started||cue.elapsed===ignition))
}catch(err){
  console.error(err)
  document.body.classList.add('fallback')
}
sceneLoading=false
document.body.classList.add('ready')
const queued=pendingChapter
pendingChapter=null
if(queued!==null&&!menuOpen())go(queued)
