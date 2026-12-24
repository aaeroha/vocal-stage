import {test} from 'node:test'
import assert from 'node:assert/strict'
import {clampGesture,createGesture,spring} from '../src/gesture.js'

test('Gesture preview cannot move beyond the first and last chapters',()=>{
  assert.equal(clampGesture(-120,0,6,90),0)
  assert.equal(clampGesture(120,5,6,90),0)
  assert.equal(clampGesture(-120,2,6,90),-90)
  assert.equal(clampGesture(120,2,6,90),90)
})

test('Gesture spring settles at its target without overshoot in either direction',()=>{
  for(const target of [-90,90]){
    let position=0,velocity=0
    for(let i=0;i<100;i++){
      ({position,velocity}=spring(position,velocity,target,16.67))
      assert.ok(Math.abs(position)<=Math.abs(target))
    }
    assert.equal(position,target);assert.equal(velocity,0)
    for(let i=0;i<150;i++)({position,velocity}=spring(position,velocity,0,16.67))
    assert.equal(position,0);assert.equal(velocity,0)
  }
})

test('only compact touch input previews the next chapter, one step per gesture', t=>{
  const events=new EventTarget()
  let compact=true,frame,drift=0
  const steps=[]
  const globals={
    window:events,matchMedia:()=>({matches:compact}),
    requestAnimationFrame:cb=>{frame=cb;return 1},
    cancelAnimationFrame:()=>{frame=null},
  }
  t.after(()=>gesture.dispose())
  for(const [key,value] of Object.entries(globals)){
    const previous=Object.getOwnPropertyDescriptor(globalThis,key)
    globalThis[key]=value
    t.after(()=>previous?Object.defineProperty(globalThis,key,previous):delete globalThis[key])
  }
  const panel={style:{setProperty:(_,value)=>{drift=parseFloat(value)}}}
  const gesture=createGesture({
    panels:[panel,panel,panel],index:()=>1,step:d=>steps.push(d),
    busy:()=>false,paused:()=>false,reduced:()=>false,innerScroll:()=>false,stopTween:()=>{}
  })
  const send=(type,props)=>events.dispatchEvent(Object.assign(new Event(type,{cancelable:true}),props))
  const wheel=deltaY=>send('wheel',{deltaY,deltaX:0,deltaMode:0})
  const touch=(type,y)=>send('touch'+type,{touches:[{clientX:10,clientY:y}]})
  wheel(70)
  assert.ok(!frame)
  wheel(70);wheel(170)
  assert.deepEqual(steps,[1])
  touch('start',100);touch('move',28)
  const start=performance.now()
  for(let i=1;i<=16;i++)frame(start+i*16)
  assert.ok(drift < -16 && drift >= -20)
  touch('move',24);touch('move',0)
  assert.deepEqual(steps,[1,1])
  gesture.reset()
  compact=false
  touch('start',100);touch('move',170)
  assert.ok(!frame)
  touch('move',180)
  assert.deepEqual(steps,[1,1,-1])
  gesture.reset()
  // The target behaves like a link/button in the browser. Finger jitter must
  // not cancel its native click, but an intentional swipe still turns a page.
  events.closest=()=>events
  touch('start',100)
  assert.equal(touch('move',104),true)
  assert.equal(touch('move',108),true)
  assert.deepEqual(steps,[1,1,-1])
  assert.equal(touch('move',180),false)
  assert.deepEqual(steps,[1,1,-1,-1])
})
