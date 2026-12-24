import {useEffect,useLayoutEffect,useRef,useState,type ReactNode,type PointerEvent as ReactPointerEvent} from 'react'
import {asset} from '../assets.js'
import {marks} from '../icons.js'
import {AVITO_REVIEWS_URL,YANDEX_PROFILE_URL,SITE_CONFIG,ABOUT_CONTENT,CERTIFICATES_CONTENT,REVIEWS_CONTENT,CONTACTS_CONTENT,LESSON_DETAILS,FAQ_CONTENT} from '../data/content.js'
import {russianText} from '../typography.js'
import {Icon,PhoneLink,IconLink,catalogNames,toolNames,type View,type Catalog,type Tool} from './Chapters'
import {LoadingPanel} from './Loading'
import {Privacy} from './Legal'
import {reachGoal} from './analytics'

type Certificate=(typeof CERTIFICATES_CONTENT.items)[number]
function Gallery({title,children,badges,fitVisible=false}:{title:string;children:ReactNode;badges?:ReactNode;fitVisible?:boolean}){
  const railRef=useRef<HTMLDivElement>(null),turn=useRef<(direction:number)=>void>(()=>{}),[counter,setCounter]=useState({page:1,total:1})
  useLayoutEffect(()=>{
    const rail=railRef.current!,cards=[...rail.children] as HTMLElement[]
    const abort=new AbortController(),signal=abort.signal
    let stops:number[]=[],pageSize=1,wheelTimer=0,frame=0,lastPage=0,wrapAnimation:Animation|undefined
    const motion=()=>matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'
    const nearest=()=>stops.reduce((best,left,i)=>Math.abs(left-rail.scrollLeft)<Math.abs(stops[best]-rail.scrollLeft)?i:best,0)
    function fitHeight(){
      if(!fitVisible)return
      const bounds=rail.getBoundingClientRect()
      const heights=cards.map(card=>card.getBoundingClientRect()).filter(rect=>rect.right>bounds.left+1&&rect.left<bounds.right-1).map(rect=>rect.height)
      if(!heights.length)return
      const style=getComputedStyle(rail),height=Math.ceil(Math.max(...heights)+parseFloat(style.paddingTop)+parseFloat(style.paddingBottom))+'px'
      if(rail.style.height!==height)rail.style.height=height
    }
    function update(){fitHeight();const next={page:nearest()+1,total:stops.length};if(lastPage&&next.page!==lastPage)reachGoal('browse_gallery');lastPage=next.page;setCounter(old=>old.page===next.page&&old.total===next.total?old:next)}
    function show(i:number){clearTimeout(wheelTimer);wrapAnimation?.cancel();if(stops[i]!==undefined)rail.scrollTo({left:stops[i],behavior:motion()})}
    function turnPage(direction:number){if(stops.length<2)return;const next=nearest()+direction;if(stops[next]!==undefined){show(next);return}const left=direction>0?stops[0]:stops.at(-1)!;if(motion()==='instant'){rail.scrollTo({left,behavior:'instant'});return}const exit=rail.animate([{opacity:1},{opacity:0}],{duration:120,fill:'forwards',easing:'ease-in'});wrapAnimation=exit;exit.onfinish=()=>{rail.scrollTo({left,behavior:'instant'});exit.cancel();wrapAnimation=rail.animate([{opacity:0},{opacity:1}],{duration:180,easing:'ease-out'})}}
    turn.current=turnPage
    function measure(){if(!rail.clientWidth||!cards.length)return;pageSize=Number(getComputedStyle(rail).getPropertyValue('--folio-page-size'))||1;const last=rail.scrollWidth-rail.clientWidth,start=cards[0].getBoundingClientRect().left;stops=[];cards.forEach((card,i)=>{const first=i%pageSize===0;card.toggleAttribute('data-page-start',first);if(first)stops.push(Math.min(last,card.getBoundingClientRect().left-start))});update()}
    const resize=new ResizeObserver(measure);resize.observe(rail);if(fitVisible)cards.forEach(card=>resize.observe(card));measure()
    rail.addEventListener('scroll',()=>{if(!frame)frame=requestAnimationFrame(()=>{frame=0;update()})},{signal})
    let wheelTime=-Infinity,wheelDelta=0,wheelUsed=false,lastTurn=-Infinity
    rail.addEventListener('wheel',e=>{if(e.ctrlKey||e.metaKey||e.shiftKey||Math.abs(e.deltaY)<=Math.abs(e.deltaX)||stops.length<2)return;const now=performance.now();if(now-wheelTime>180){wheelDelta=0;wheelUsed=false}const direction=Math.sign(e.deltaY);e.preventDefault();wheelTime=now;if(wheelUsed||now-lastTurn<420)return;if(Math.sign(wheelDelta)!==direction)wheelDelta=0;wheelDelta+=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?rail.clientHeight:1);if(Math.abs(wheelDelta)<24)return;wheelUsed=true;wheelTimer=window.setTimeout(()=>{lastTurn=performance.now();turnPage(direction)},90)},{passive:false,signal})
    let edge:{direction:number;x:number;y:number}|null=null
    rail.addEventListener('touchstart',e=>{edge=null;if(e.touches.length!==1||stops.length<2||(e.target as Element).closest('.scan-viewport'))return;const direction=rail.scrollLeft<=1?-1:rail.scrollLeft>=stops.at(-1)!-1?1:0;if(direction)edge={direction,x:e.touches[0].clientX,y:e.touches[0].clientY}},{passive:true,signal})
    rail.addEventListener('touchend',e=>{if(!edge)return;const {direction,x,y}=edge;edge=null;const end=e.changedTouches[0];if((x-end.clientX)*direction>Math.max(40,Math.abs(y-end.clientY)))turnPage(direction)},{passive:true,signal})
    rail.addEventListener('touchcancel',()=>{edge=null},{signal})
    let drag:{start:number;left:number}|null=null,suppress=false
    rail.addEventListener('dragstart',e=>e.preventDefault(),{signal})
    rail.addEventListener('pointerdown',e=>{clearTimeout(wheelTimer);wrapAnimation?.cancel();suppress=false;if(e.pointerType==='mouse'&&e.button===0&&!(e.target as Element).closest('.scan-viewport'))drag={start:e.clientX,left:rail.scrollLeft}},{signal})
    rail.addEventListener('pointermove',e=>{if(!drag||!e.buttons)return;const dx=e.clientX-drag.start;if(!suppress&&Math.abs(dx)<6)return;suppress=true;rail.setPointerCapture(e.pointerId);rail.style.scrollSnapType='none';rail.scrollLeft=drag.left-dx},{signal})
    for(const type of ['pointercancel','pointerup','lostpointercapture'])rail.addEventListener(type,()=>{if(!drag)return;drag=null;if(suppress){const page=nearest();rail.style.scrollSnapType='';show(page)}},{signal})
    rail.addEventListener('click',e=>{if(suppress&&e.detail){e.preventDefault();e.stopPropagation()}},{capture:true,signal})
    rail.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();const delta=e.key==='ArrowLeft'?-1:1;if(e.target===rail)turnPage(delta);else{const i=cards.indexOf(e.target as HTMLElement)+delta;if(cards[i]){cards[i].focus({preventScroll:true});show(Math.floor(i/pageSize))}}},{signal})
    return()=>{abort.abort();resize.disconnect();cancelAnimationFrame(frame);clearTimeout(wheelTimer);wrapAnimation?.cancel();turn.current=()=>{}}
  },[])
  return <div className="gallery">{badges}<div className="folio" role="group" aria-label={title} tabIndex={0} ref={railRef}>{children}</div><div className="gallery-pager" role="group" aria-label="Страницы галереи" hidden={counter.total<2}><button className="gallery-arrow" aria-label="Предыдущая страница" onClick={()=>turn.current(-1)}><Icon name="left"/></button><span className="gallery-count" role="status" aria-atomic="true">{counter.page}/{counter.total}</span><button className="gallery-arrow" aria-label="Следующая страница" onClick={()=>turn.current(1)}><Icon name="right"/></button></div></div>
}
function CertificateCard({item}:{item:Certificate}){
  const image=useRef<HTMLImageElement>(null),lens=useRef<HTMLSpanElement>(null),activePointer=useRef<number|null>(null)
  const url=asset(item.imageUrl.slice(2)),thumb=asset(item.imageUrl.slice(2).replace('certificates/','certificates/thumbs/')),scale=2.8
  const [status,setStatus]=useState<'pending'|'ready'|'error'>('pending')
  const viewed=useRef(false)
  const [attempt,setAttempt]=useState(0)
  useLayoutEffect(()=>{
    const node=image.current
    if(!node)return
    if(node.complete){setStatus(node.naturalWidth?'ready':'error');return}
    let timer:number|undefined
    const wait=()=>{if(timer===undefined)timer=window.setTimeout(()=>{if(!node.naturalWidth)setStatus('error')},16000)}
    const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){wait();observer.disconnect()}})
    observer.observe(node.parentElement??node)
    return()=>{observer.disconnect();clearTimeout(timer)}
  },[attempt])
  function hide(){activePointer.current=null;if(lens.current)lens.current.hidden=true}
  function position(e:ReactPointerEvent<HTMLDivElement>){
    const img=image.current!,glass=lens.current!;if(!img.complete||!img.naturalWidth)return
    const rect=img.getBoundingClientRect(),fit=Math.min(rect.width/img.naturalWidth,rect.height/img.naturalHeight)
    const width=img.naturalWidth*fit,height=img.naturalHeight*fit,left=rect.left+(rect.width-width)/2,top=rect.top+(rect.height-height)/2
    const x=Math.max(0,Math.min(e.clientX-left,width)),y=Math.max(0,Math.min(e.clientY-top,height)),touch=e.pointerType!=='mouse'
    if(!touch&&(e.clientX<left||e.clientX>left+width||e.clientY<top||e.clientY>top+height)){hide();return}
    if(!viewed.current){viewed.current=true;reachGoal('view_document')}
    if(!glass.style.backgroundImage)glass.style.backgroundImage=`url("${url}"),url("${thumb}")`
    glass.classList.toggle('scan-reading',touch);glass.hidden=false
    const w=glass.clientWidth,h=glass.clientHeight
    const clamp=(n:number,min:number,max:number)=>Math.max(min,Math.min(n,Math.max(min,max)))
    const offset=(point:number,size:number,zoomed:number)=>zoomed<size?(size-zoomed)/2:clamp(size/2-point*scale,size-zoomed,0)
    glass.style.left=clamp(touch?left+width/2:e.clientX,w/2+8,innerWidth-w/2-8)+'px'
    // Keep the reading strip stationary above the document on touch screens.
    // On desktop, lift the lens above the cursor so the source remains visible.
    const above=touch?top-h/2-14:e.clientY-h/2-22
    glass.style.top=clamp(above,h/2+8,innerHeight-h/2-8)+'px'
    glass.style.backgroundPosition=offset(x,w,width*scale)+'px '+offset(y,h,height*scale)+'px'
    glass.style.backgroundSize=width*scale+'px '+height*scale+'px'
  }
  return <figure className="folio-card certificate" tabIndex={0}><div className={'scan-viewport'+(status!=='ready'?' score-document-pending':'')} onContextMenu={e=>e.preventDefault()} onPointerMove={e=>{if(e.pointerType==='mouse'||e.pointerId===activePointer.current)position(e)}} onPointerDown={e=>{if(status!=='ready'||e.pointerType==='mouse'||!e.isPrimary)return;activePointer.current=e.pointerId;e.currentTarget.setPointerCapture(e.pointerId);position(e)}} onPointerUp={e=>{if(e.pointerId===activePointer.current)hide()}} onPointerCancel={hide} onLostPointerCapture={hide} onPointerLeave={e=>{if(e.pointerType==='mouse')hide()}}><img key={attempt} src={thumb+(attempt&&!thumb.startsWith('data:')?'?retry='+attempt:'')} loading="lazy" decoding="async" alt={item.title} draggable={false} ref={image} onLoad={()=>setStatus('ready')} onError={()=>setStatus('error')}/>{status!=='ready'&&<LoadingPanel compact className="score-overlay" label={status==='error'?'Документ не загрузился':'Загружаем документ'} error={status==='error'} onRetry={()=>{setStatus('pending');setAttempt(a=>a+1)}}/>}<span className="scan-lens" aria-hidden="true" ref={lens} hidden/></div><span className="meta-text">{item.category}</span><strong>{russianText(item.title)}</strong></figure>
}
const ratings=[{id:'yandex',label:'Яндекс '+REVIEWS_CONTENT.yandexRating,href:YANDEX_PROFILE_URL},{id:'avito',label:'Авито '+REVIEWS_CONTENT.avitoRating,href:AVITO_REVIEWS_URL}] as const
function PerformanceVideo(){
  const [status,setStatus]=useState<'idle'|'pending'|'ready'|'error'>('idle')
  const [attempt,setAttempt]=useState(0)
  useEffect(()=>{
    if(status!=='pending')return
    const timer=setTimeout(()=>setStatus('error'),20000)
    return()=>clearTimeout(timer)
  },[attempt,status])
  return <div className="performance-video">
    {status==='idle'?<div><p className="video-consent-note">При загрузке плеера Rutube могут использоваться cookies стороннего сервиса.</p><button className="video-consent-button" data-goal="open_video_player" onClick={()=>setStatus('pending')}>Загрузить видео Rutube</button></div>:<div className="score-media score-media-video">
      <iframe key={attempt} className="rutube-player" src={ABOUT_CONTENT.videoEmbedUrl} title="Выступление Валерии Ерохиной на Rutube" allow="autoplay; fullscreen; picture-in-picture; encrypted-media" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" onLoad={()=>setStatus('ready')} onError={()=>setStatus('error')}/>
      {status!=='ready'&&<LoadingPanel compact className="score-overlay" label={status==='error'?'Видео не загрузилось':'Загружаем видео'} error={status==='error'} onRetry={()=>{setStatus('pending');setAttempt(a=>a+1)}}/>}
    </div>}
    <a className="text-link" href={ABOUT_CONTENT.videoUrl} target="_blank" rel="noopener noreferrer">Смотреть на Rutube</a>
  </div>
}
function Media(){
  const linked=({id,label,href}:{id:string;label:string;href:string})=><IconLink key={id} id={id as keyof typeof marks} label={label} href={href}/>
  const group=(title:string,content:ReactNode)=><section className="profile-group"><h3>{title}</h3><div className="profile-actions">{content}</div></section>
  return <div className="profile-links"><PerformanceVideo/><div className="profile-groups">{group('Для связи',<>{CONTACTS_CONTENT.socialLinks.filter(({id})=>!['youtube','rutube'].includes(id)).map(linked)}<IconLink id="email" label={SITE_CONFIG.email} href={'mailto:'+SITE_CONFIG.email}/><PhoneLink/></>)}{group('Видеоканалы',CONTACTS_CONTENT.socialLinks.filter(({id})=>['youtube','rutube'].includes(id)).map(linked))}{group('Площадки',<><IconLink id="yandex" label="Яндекс" href={YANDEX_PROFILE_URL}/><IconLink id="avito" label="Авито" href={AVITO_REVIEWS_URL}/></>)}</div></div>
}
function CatalogContent({tab}:{tab:Catalog}){
  return <div className="catalog-content">
    {tab==='documents'?<Gallery title="Экспертиза" fitVisible badges={<div className="scan-hint"><Icon name="zoom"/><span className="touch-hint">Ведите пальцем по документу</span><span className="desktop-hint">Наведите курсор на документ</span></div>}>{CERTIFICATES_CONTENT.items.map(item=><CertificateCard item={item} key={item.id}/>)}</Gallery>:tab==='reviews'?<Gallery title="Отзывы учеников и родителей" badges={<div className="ratings">{ratings.map(({id,label,href})=><IconLink key={id} id={`${id}-color`} label={label} href={href} className="rating-link review-platform" platform={id}><span aria-hidden="true">★★★★★</span></IconLink>)}</div>}>{REVIEWS_CONTENT.items.map((review,i)=>{const platform=review.platform==='Авито'?'avito':'yandex';return <a key={i} href={review.url} className="folio-card review-card" target="_blank" rel="noopener noreferrer" data-platform={platform}><div className="review-heading"><h3>{review.author}</h3><span><Icon name={`${platform}-color`}/>{review.platform}</span></div><div className="meta-text">{review.date}</div><span className="meta-text" aria-hidden="true">★★★★★</span><p>«{russianText(review.text)}»</p></a>})}</Gallery>:<Media/>}
  </div>
}
function Details({kind,book}:{kind:'lesson'|'faq';book:()=>void}){
  const [active,setActive]=useState<number|null>(null)
  const trigger=(i:number,label:string)=><button type="button" className="detail-trigger" aria-expanded={active===i} aria-controls={`${kind==='lesson'?'format-details':'faq'}-${i+1}`} onClick={()=>setActive(a=>a===i?null:i)}>{label}</button>
  const collapse=(i:number,content:ReactNode)=><div className="detail-collapse" id={`${kind==='lesson'?'format-details':'faq'}-${i+1}`}><div className="detail-inner">{content}</div></div>
  if(kind==='faq')return <div className="faq-list dialog-stack">{FAQ_CONTENT.map((row,i)=><article key={i} className="detail-row faq-row">{trigger(i,russianText(row.question))}{collapse(i,<p className="faq-answer">{russianText(row.answer)}</p>)}</article>)}</div>
  return <div className="dialog-stack"><ol className="format-details dialog-stack">{LESSON_DETAILS.map((row,i)=><li className="detail-row" key={i}><h3>{i+1}. {russianText(row.title)}</h3><p>{russianText(row.description)}</p>{trigger(i,'Подробнее')}{collapse(i,<ul className="detail-points">{row.points.map(point=><li key={point}>{russianText(point)}</li>)}</ul>)}</li>)}</ol><div className="lesson-action"><button type="button" className="control-button primary-button" onClick={book}>Записаться</button></div></div>
}
function Instrument({tool,close,book}:{tool:Tool;close:()=>void;book:()=>void}){
  const frame=useRef<HTMLIFrameElement>(null),inline=(globalThis as typeof globalThis & {vocalStageInstrument?:(tool:Tool)=>string}).vocalStageInstrument
  const [srcdoc]=useState(()=>inline?.(tool))
  const [attempt,setAttempt]=useState(0),[status,setStatus]=useState<'pending'|'ready'|'error'>('pending')
  useLayoutEffect(()=>{
    const receive=(e:MessageEvent)=>{
      if(e.source!==frame.current?.contentWindow||e.data?.source!=='vocal-stage-instrument')return
      if(e.data.action==='close')close()
      if(e.data.action==='booking'){reachGoal('click_zapis');book()}
      if(e.data.action==='tool-use'){reachGoal('use_interactive');reachGoal(tool==='piano'?'use_piano':tool==='test'?'use_voice_test':'use_anatomy')}
      if(tool==='test'&&e.data.action==='voice-start')reachGoal('start_voice_test')
      if(tool==='test'&&e.data.action==='voice-complete')reachGoal('complete_voice_test')
      if(e.data.action==='ready'||e.data.action==='error')setStatus(e.data.action)
    }
    window.addEventListener('message',receive)
    return()=>window.removeEventListener('message',receive)
  },[close,book,tool])
  useEffect(()=>{
    if(status==='ready'){frame.current?.focus({preventScroll:true});return}
    if(status==='error')return
    const timer=setTimeout(()=>setStatus('error'),21000)
    return()=>clearTimeout(timer)
  },[attempt,status])
  function checkFrame(){
    // Load alone does not mean the interactive component has mounted.
    // Read the same-origin marker or request a fresh handshake.
    try{
      const current=frame.current?.contentDocument?.body?.dataset.instrumentStatus
      if(current==='ready'||current==='error')setStatus(current)
    }catch{}
    frame.current?.contentWindow?.postMessage({source:'vocal-stage-host',action:'probe'},'*')
  }
  const pending=status!=='ready'
  return <div className="instrument-host ym-hide-content">
    <iframe key={attempt} ref={frame} className="instrument-frame" name={'vocal-stage-'+tool} title={toolNames[tool]} allow="microphone *; fullscreen *" srcDoc={srcdoc} src={srcdoc?undefined:'./instrument.html'+(attempt?'?retry='+attempt:'')+'#'+tool} tabIndex={pending?-1:0} aria-hidden={pending||undefined} onLoad={checkFrame} onError={()=>setStatus('error')}/>
    {pending&&<LoadingPanel className="score-overlay" label={status==='error'?'Не удалось загрузить практикум':'Подготавливаем практикум'} error={status==='error'} onClose={close} onRetry={()=>{setStatus('pending');setAttempt(a=>a+1)}}/>}
  </div>
}
export default function Dialog({view,close,book}:{view:View;close:()=>void;book:()=>void}){
  const dialog=useRef<HTMLDialogElement>(null),title=useRef<HTMLHeadingElement>(null)
  const label=view.kind==='catalog'?catalogNames[view.tab]:view.kind==='instrument'?toolNames[view.tool]:view.kind==='faq'?'Частые вопросы':view.kind==='privacy'?'Политика конфиденциальности':'Формат занятий'
  useLayoutEffect(()=>{const node=dialog.current!;node.showModal();if(view.kind!=='instrument')title.current?.focus({preventScroll:true});return()=>{if(node.open)node.close()}},[])
  return <dialog ref={dialog} className={'stage-dialog'+(view.kind==='instrument'?' instrument-dialog':'')} id="stage-dialog" data-view={view.kind} aria-labelledby="dialog-title" onCancel={e=>{e.preventDefault();close()}}><div className="dialog-header"><h2 id="dialog-title" tabIndex={-1} ref={title}>{label}</h2><button type="button" className="dialog-close" aria-label="Закрыть" onClick={close}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button></div><div className="dialog-body">{view.kind==='catalog'?<CatalogContent tab={view.tab}/>:view.kind==='instrument'?<Instrument tool={view.tool} close={close} book={book}/>:view.kind==='privacy'?<Privacy/>:<Details kind={view.kind} book={book}/>}</div></dialog>
}
