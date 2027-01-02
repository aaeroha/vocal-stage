import {attachSongbird} from './songbird.js'

// These pages have no React client bundle.
attachSongbird(document.querySelector('.info-brand .brand-mark'))

// Keep the prerendered text and direct links usable even on a slow connection.
for(const box of document.querySelectorAll('[data-media-kind]')){
  const video=box.dataset.mediaKind==='video'
  const media=box.querySelector(video?'iframe':'img')
  const label=box.querySelector('[data-media-indicator] .score-label')
  const art=box.querySelector('[data-media-indicator] .score-book')
  let deadline
  const finish=ready=>{
    clearTimeout(deadline)
    box.dataset.mediaState=ready?'ready':'error'
    if(!ready){
      label.textContent=video?'Видео не загрузилось. Откройте ссылку ниже.':'Документ не загрузился. Открыть оригинал'
      art.src='../media/score-loader-still.svg'
    }
  }
  const begin=()=>{
    if(!video&&media.complete){finish(!!media.naturalWidth);return}
    box.dataset.mediaState='pending'
    media.addEventListener('load',()=>finish(true),{once:true})
    media.addEventListener('error',()=>finish(false),{once:true})
    deadline=setTimeout(()=>finish(false),video?20000:16000)
    if(video)media.src=box.dataset.mediaSrc
  }
  if(video){
    const trigger=document.querySelector('[data-load-video]');
    trigger?.addEventListener('click',()=>{trigger.hidden=true;begin()},{once:true});
    continue;
  }
  if(typeof IntersectionObserver==='function'){
    const observer=new IntersectionObserver(entries=>{
      if(entries.some(entry=>entry.isIntersecting)){observer.disconnect();begin()}
    },{rootMargin:'200px'})
    observer.observe(box)
  }else begin()
}
