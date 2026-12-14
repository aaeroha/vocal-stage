let ctx
function context(){
  ctx ??= new AudioContext()
  if(ctx.state==='suspended')ctx.resume()
  return ctx
}
function note(out,hz,when,seconds,gain,overtones=[1,.37,.18,.075,.035]){
  for(let i=0;i<overtones.length;i++){
    const a=ctx.createGain(),o=ctx.createOscillator()
    o.frequency.value=hz*(i+1)*(1+i*i*.00024)
    a.gain.setValueAtTime(0,when)
    a.gain.linearRampToValueAtTime(gain*overtones[i],when+.008+i*.002)
    a.gain.exponentialRampToValueAtTime(.00001,when+seconds/(1+.43*i))
    o.connect(a);a.connect(out)
    o.start(when);o.stop(when+seconds+.05)
  }
}
function bus(){
  const c=context(),out=c.createGain()
  out.connect(c.destination)
  return out
}
function fade(out){
  out.gain.setTargetAtTime(.00001,ctx.currentTime,.065)
  setTimeout(()=>out.disconnect(),450)
}
export function audio(){
  const play=document.querySelector('#phrase'),wave=document.querySelector('.wave')
  const toggle=document.querySelector('.audio-toggle'),clock=document.querySelector('.clock')
  const bars=Array.from({length:57},(_,i)=>{
    const el=document.createElement('i')
    el.style.height=(9+(77-6*i%44)*Math.abs(Math.sin(i*.65)+.18*Math.cos(3*i)))+'%'
    wave.appendChild(el)
    return el
  })
  let phrase,frame,atmos,repeat
  function stop(){
    if(!phrase)return
    cancelAnimationFrame(frame);fade(phrase);phrase=null
    play.querySelector('path').setAttribute('d','M8 5 19 12 8 19Z')
    play.setAttribute('aria-label','Воспроизвести фразу')
    bars.forEach(b=>b.classList.remove('played'))
    clock.textContent='00:06'
    if(atmos)atmos.gain.setTargetAtTime(1,ctx.currentTime,.45)
  }
  play.onclick=()=>{
    if(phrase) return stop()
    phrase=bus()
    if(atmos)atmos.gain.setTargetAtTime(.06,ctx.currentTime,.1)
    const start=ctx.currentTime+.05
    ;[261.626,293.665,329.628,392,329.628,293.665,261.626].forEach((hz,i)=>{
      note(phrase,hz,start+i*.685,i===6?1.86:1.55,.18)
    })
    play.querySelector('path').setAttribute('d','M6 4h4v16H6zM14 4h4v16h-4z')
    play.setAttribute('aria-label','Остановить фразу')
    const update=()=>{
      const t=ctx.currentTime-start
      if(t>=6)return stop()
      clock.textContent='00:0'+Math.min(6,Math.ceil(6-t))
      bars.forEach((b,i)=>b.classList.toggle('played',i<=t/6*bars.length))
      frame=requestAnimationFrame(update)
    }
    update()
  }
  toggle.onclick=()=>{
    if(atmos){
      clearInterval(repeat);fade(atmos);atmos=null
    }else{
      atmos=bus()
      if(phrase)atmos.gain.value=.06
      const motif=()=>{
        const t=ctx.currentTime+.08
        ;[146.83,220,329.63,392,440,261.63,196,293.66,349.23,440,329.63,220].forEach((f,i)=>{
          const when=t+i*1.65
          note(atmos,f,when,6.6,.044,[1,.27,.112,.02])
          note(atmos,f*1.002,when+.23,7.6,.015,[1,.12])
          if(i%3===0)note(atmos,f*.5,when,8,.029,[1,.4,.11])
        })
      }
      motif(); repeat=setInterval(motif,19800)
    }
    toggle.setAttribute('aria-pressed',String(!!atmos))
    toggle.querySelector('.caption').textContent=atmos?'Звук вкл.':'Звук выкл.'
  }
  document.addEventListener('visibilitychange',()=>{
    if(ctx)document.hidden?ctx.suspend():ctx.resume()
  })
  return stop
}
