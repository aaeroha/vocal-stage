const threshold={wheel:140,touch:76}
const travel=20
const tapSlop=10
export function clampGesture(value,index,count,limit){
  return Math.max(index===0?0:-limit,Math.min(index===count-1?0:limit,value))
}
export function spring(position,velocity,target,ms){
  const rate=target===0?.013:.018, gap=position-target
  const term=(velocity+rate*gap)*ms, decay=Math.exp(-rate*ms)
  let next=target+(gap+term)*decay, speed=(velocity-rate*term)*decay
  if(position===target||(position-target)*(next-target)<0||Math.abs(next-target)<.08&&Math.abs(speed)<.004){next=target;speed=0}
  return {position:next,velocity:speed}
}
export function createGesture({panels,index,busy,paused,reduced,innerScroll,step,stopTween}){
  let panel=null,frame=0,lastFrame=0,position=0,target=0,velocity=0
  let lastWheel=-Infinity,wheelTotal=0,spent=false,touch=null
  function render(){
    const ratio=Math.min(1,Math.abs(position)/travel)
    panel.style.setProperty('--drift',(reduced()?0:-position)+'px')
    panel.style.opacity=String(1-.12*ratio)
  }
  function tick(now){
    frame=0
    const elapsed=Math.min(32,Math.max(0,now-lastFrame));lastFrame=now
    const next=spring(position,velocity,target,elapsed)
    position=clampGesture(next.position,index(),panels.length,travel)
    velocity=position===next.position?next.velocity:0
    render()
    if(position!==target||velocity!==0)frame=requestAnimationFrame(tick)
    else if(!position)panel=null
  }
  function aim(value){target=value;if(!frame){lastFrame=performance.now();frame=requestAnimationFrame(tick)}}
  function release(){wheelTotal=0;if(panel)aim(0)}
  function clear(keep=false){cancelAnimationFrame(frame);if(panel&&!keep){position=0;render()}panel=null;frame=position=target=velocity=0}
  function reset(keep=false){const speed=keep&&panel?-velocity:0;clear(keep);wheelTotal=0;touch=null;spent=true;return speed}
  function preview(value,max){
    const clamped=clampGesture(value,index(),panels.length,max)
    if(!clamped){if(panel)aim(0);return false}
    const next=panels[index()]
    if(panel!==next){clear();panel=next;stopTween(next)}
    if(Math.abs(clamped)>=max){step(Math.sign(clamped));return true}
    const fraction=Math.abs(clamped)/max
    aim(Math.sign(clamped)*travel*fraction)
    return false
  }
  const abort=new AbortController(),signal=abort.signal
  const capture={capture:true,passive:false,signal}
  window.addEventListener('wheel',event=>{
    if(paused()||event.ctrlKey||event.metaKey||!event.deltaY)return
    if(Math.abs(event.deltaX)>Math.abs(event.deltaY)){if(event.cancelable)event.preventDefault();return}
    const now=performance.now()
    if(now-lastWheel>210){wheelTotal=0;spent=false}lastWheel=now
    const delta=event.deltaY*(event.deltaMode===1?17:event.deltaMode===2?innerHeight:1)
    if(!busy()&&!touch&&innerScroll(event.target,delta)){release();spent=true;return}
    if(event.cancelable)event.preventDefault()
    if(busy()||touch||spent){spent=true;return}
    const total=clampGesture(wheelTotal+delta,index(),panels.length,threshold.wheel)
    // Wheels and trackpads turn the page directly, without dragging the text.
    wheelTotal=total
    if(Math.abs(total)>=threshold.wheel){spent=true;step(Math.sign(total))}
  },capture)
  window.addEventListener('touchstart',event=>{
    if(paused())return
    if(event.touches.length!==1){reset();return}
    release();spent=true
    const point=event.touches[0]
    touch={x:point.clientX,y:point.clientY,blocked:busy(),nested:null,
      tap:!!event.target?.closest?.('a[href],button,summary,input,select,textarea,[role="button"]'),
      preview:!reduced()&&matchMedia('(max-aspect-ratio:6/5), (max-width:950px)').matches}
  },{capture:true,passive:true,signal})
  window.addEventListener('touchmove',event=>{
    if(paused()||event.touches.length!==1)return
    const state=touch
    if(!state){if(event.cancelable)event.preventDefault();return}
    const dy=state.y-event.touches[0].clientY,dx=state.x-event.touches[0].clientX
    // Small finger movement on a link is still a tap, not a chapter swipe.
    if(state.tap&&Math.hypot(dx,dy)<tapSlop)return
    state.tap=false
    if(state.blocked||busy()){if(event.cancelable)event.preventDefault();return}
    if(state.nested===null&&Math.abs(dy)>Math.abs(dx))state.nested=innerScroll(event.target,dy)
    if(!state.nested){
      if(event.cancelable)event.preventDefault()
      if(Math.abs(dy)<Math.abs(dx))return
      if(!state.preview){
        if(Math.abs(dy)>=threshold.touch){state.blocked=true;step(Math.sign(dy))}
      }else state.blocked=preview(dy,threshold.touch)
    }
  },capture)
  for(const type of ['touchend','touchcancel'])window.addEventListener(type,()=>{if(touch){touch=null;release()}},{capture:true,passive:true,signal})
  window.addEventListener('blur',()=>reset(),{signal})
  return {reset,dispose(){abort.abort();reset()}}
}
