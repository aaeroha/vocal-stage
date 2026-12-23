import {useEffect,useLayoutEffect,useRef,useState,type ReactNode,type PointerEvent as ReactPointerEvent} from 'react'
import {asset} from '../assets.js'
import {marks} from '../icons.js'
import {AVITO_REVIEWS_URL,YANDEX_PROFILE_URL,SITE_CONFIG,ABOUT_CONTENT,CERTIFICATES_CONTENT,REVIEWS_CONTENT,CONTACTS_CONTENT,LESSON_DETAILS,FAQ_CONTENT} from '../data/content.js'
import {Icon,IconLink,catalogNames,toolNames,type View,type Catalog,type Tool} from './Chapters'

type Certificate=(typeof CERTIFICATES_CONTENT.items)[number]
function Gallery({title,children,badges}:{title:string;children:ReactNode;badges?:ReactNode}){
  const railRef=useRef<HTMLDivElement>(null),turn=useRef<(direction:number)=>void>(()=>{}),[counter,setCounter]=useState({page:1,total:1})
  useLayoutEffect(()=>{
    const rail=railRef.current!,cards=[...rail.children] as HTMLElement[]
    const abort=new AbortController(),signal=abort.signal
    let stops:number[]=[],pageSize=1,wheelTimer=0,frame=0,wrapAnimation:Animation|undefined
    const motion=()=>matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'
    const nearest=()=>stops.reduce((best,left,i)=>Math.abs(left-rail.scrollLeft)<Math.abs(stops[best]-rail.scrollLeft)?i:best,0)
    function update(){const next={page:nearest()+1,total:stops.length};setCounter(old=>old.page===next.page&&old.total===next.total?old:next)}
    function show(i:number){clearTimeout(wheelTimer);wrapAnimation?.cancel();if(stops[i]!==undefined)rail.scrollTo({left:stops[i],behavior:motion()})}
    function turnPage(direction:number){if(stops.length<2)return;const next=nearest()+direction;if(stops[next]!==undefined){show(next);return}const left=direction>0?stops[0]:stops.at(-1)!;if(motion()==='instant'){rail.scrollTo({left,behavior:'instant'});return}const exit=rail.animate([{opacity:1},{opacity:0}],{duration:120,fill:'forwards',easing:'ease-in'});wrapAnimation=exit;exit.onfinish=()=>{rail.scrollTo({left,behavior:'instant'});exit.cancel();wrapAnimation=rail.animate([{opacity:0},{opacity:1}],{duration:180,easing:'ease-out'})}}
    turn.current=turnPage
    function measure(){if(!rail.clientWidth||!cards.length)return;pageSize=Number(getComputedStyle(rail).getPropertyValue('--folio-page-size'))||1;const last=rail.scrollWidth-rail.clientWidth,start=cards[0].getBoundingClientRect().left;stops=[];cards.forEach((card,i)=>{const first=i%pageSize===0;card.toggleAttribute('data-page-start',first);if(first)stops.push(Math.min(last,card.getBoundingClientRect().left-start))});update()}
    const resize=new ResizeObserver(measure);resize.observe(rail);measure()
    rail.addEventListener('scroll',()=>{if(!frame)frame=requestAnimationFrame(()=>{frame=0;update()})},{signal})
    let wheelTime=-Infinity,wheelDelta=0,wheelUsed=false,lastTurn=-Infinity
    rail.addEventListener('wheel',e=>{if(e.ctrlKey||e.metaKey||e.shiftKey||Math.abs(e.deltaY)<=Math.abs(e.deltaX)||stops.length<2)return;const now=performance.now();if(now-wheelTime>180){wheelDelta=0;wheelUsed=false}const direction=Math.sign(e.deltaY);e.preventDefault();wheelTime=now;if(wheelUsed||now-lastTurn<420)return;if(Math.sign(wheelDelta)!==direction)wheelDelta=0;wheelDelta+=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?rail.clientHeight:1);if(Math.abs(wheelDelta)<24)return;wheelUsed=true;wheelTimer=window.setTimeout(()=>{lastTurn=performance.now();turnPage(direction)},90)},{passive:false,signal})
    let edge:{direction:number;x:number;y:number}|null=null
    rail.addEventListener('touchstart',e=>{edge=null;if(e.touches.length!==1||stops.length<2)return;const direction=rail.scrollLeft<=1?-1:rail.scrollLeft>=stops.at(-1)!-1?1:0;if(direction)edge={direction,x:e.touches[0].clientX,y:e.touches[0].clientY}},{passive:true,signal})
    rail.addEventListener('touchend',e=>{if(!edge)return;const {direction,x,y}=edge;edge=null;const end=e.changedTouches[0];if((x-end.clientX)*direction>Math.max(40,Math.abs(y-end.clientY)))turnPage(direction)},{passive:true,signal})
    rail.addEventListener('touchcancel',()=>{edge=null},{signal})
    let drag:{start:number;left:number}|null=null,suppress=false
    rail.addEventListener('dragstart',e=>e.preventDefault(),{signal})
    rail.addEventListener('pointerdown',e=>{clearTimeout(wheelTimer);wrapAnimation?.cancel();suppress=false;if(e.pointerType==='mouse'&&e.button===0)drag={start:e.clientX,left:rail.scrollLeft}},{signal})
    rail.addEventListener('pointermove',e=>{if(!drag||!e.buttons)return;const dx=e.clientX-drag.start;if(!suppress&&Math.abs(dx)<6)return;suppress=true;rail.setPointerCapture(e.pointerId);rail.style.scrollSnapType='none';rail.scrollLeft=drag.left-dx},{signal})
    for(const type of ['pointercancel','pointerup','lostpointercapture'])rail.addEventListener(type,()=>{if(!drag)return;drag=null;if(suppress){const page=nearest();rail.style.scrollSnapType='';show(page)}},{signal})
    rail.addEventListener('click',e=>{if(suppress&&e.detail){e.preventDefault();e.stopPropagation()}},{capture:true,signal})
    rail.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();const delta=e.key==='ArrowLeft'?-1:1;if(e.target===rail)turnPage(delta);else{const i=cards.indexOf(e.target as HTMLElement)+delta;if(cards[i]){cards[i].focus({preventScroll:true});show(Math.floor(i/pageSize))}}},{signal})
    return()=>{abort.abort();resize.disconnect();cancelAnimationFrame(frame);clearTimeout(wheelTimer);wrapAnimation?.cancel();turn.current=()=>{}}
  },[])
  return <div className="gallery">{badges}<div className="folio" role="group" aria-label={title} tabIndex={0} ref={railRef}>{children}</div><div className="gallery-pager" role="group" aria-label="Страницы галереи" hidden={counter.total<2}><button className="gallery-arrow" aria-label="Предыдущая страница" onClick={()=>turn.current(-1)}><Icon name="left"/></button><span className="gallery-count" role="status" aria-atomic="true">{counter.page}/{counter.total}</span><button className="gallery-arrow" aria-label="Следующая страница" onClick={()=>turn.current(1)}><Icon name="right"/></button></div></div>
}
function Scan({item}:{item:Certificate}){
  const image=useRef<HTMLImageElement>(null),lens=useRef<HTMLSpanElement>(null),caption=useRef<HTMLHeadingElement>(null),activePointer=useRef<number|null>(null)
  const url=asset(item.imageUrl.slice(2)),scale=2.6
  useLayoutEffect(()=>{caption.current?.focus({preventScroll:true})},[])
  function hide(){activePointer.current=null;if(lens.current)lens.current.hidden=true}
  function position(e:ReactPointerEvent<HTMLDivElement>){const img=image.current!,glass=lens.current!;if(!img.complete||!img.naturalWidth)return;const {left,top,width,height}=img.getBoundingClientRect();const x=Math.max(0,Math.min(e.clientX-left,width)),y=Math.max(0,Math.min(e.clientY-top,height));const touch=e.pointerType!=='mouse';glass.classList.toggle('scan-reading',touch);glass.hidden=false;const w=glass.clientWidth,h=glass.clientHeight;function readingOffset(point:number,size:number,zoomed:number){return zoomed<size?(size-zoomed)/2:Math.max(size-zoomed,Math.min(0,size/2-point*scale))}if(touch){const bounds=img.closest('.dialog-body')!.getBoundingClientRect();const minTop=bounds.top-top+8,maxTop=bounds.bottom-top-h-8;let start=-h-36;if(start<minTop)start=y-h-36;if(start<minTop)start=y+44;glass.style.left='50%';glass.style.top=Math.min(start,maxTop)+h/2+'px';glass.style.backgroundPosition=readingOffset(x,w,width*scale)+'px '+readingOffset(y,h,height*scale)+'px'}else{glass.style.left=x+'px';glass.style.top=y+'px';glass.style.backgroundPosition=(w/2-x*scale)+'px '+(h/2-y*scale)+'px'}glass.style.backgroundSize=width*scale+'px '+height*scale+'px'}
  return <figure className="scan-view"><div className="scan-viewport" onContextMenu={e=>e.preventDefault()} onPointerMove={e=>{if(e.pointerType==='mouse'||e.pointerId===activePointer.current)position(e)}} onPointerDown={e=>{if(e.pointerType==='mouse'||!e.isPrimary)return;activePointer.current=e.pointerId;e.currentTarget.setPointerCapture(e.pointerId);position(e)}} onPointerUp={e=>{if(e.pointerId===activePointer.current)hide()}} onPointerCancel={hide} onLostPointerCapture={hide} onPointerLeave={e=>{if(e.pointerType==='mouse')hide()}}><img src={url} alt={item.title} draggable={false} ref={image}/><span className="scan-lens" aria-hidden="true" ref={lens} hidden style={{backgroundImage:`url("${url}")`}}/></div><figcaption><h3 ref={caption} tabIndex={-1}>{item.title}</h3><span className="scan-hint"><Icon name="zoom"/>{matchMedia('(pointer: coarse)').matches?'Ведите пальцем по документу':'Наведите курсор на документ'}</span></figcaption></figure>
}
const ratings=[{id:'yandex',label:'Яндекс '+REVIEWS_CONTENT.yandexRating,href:YANDEX_PROFILE_URL},{id:'avito',label:'Авито '+REVIEWS_CONTENT.avitoRating,href:AVITO_REVIEWS_URL}] as const
function Media(){
  const linked=({id,label,href}:{id:string;label:string;href:string})=><IconLink key={id} id={id as keyof typeof marks} label={label} href={href}/>
  const group=(title:string,content:ReactNode)=><section className="profile-group"><h3>{title}</h3><div className="profile-actions">{content}</div></section>
  return <div className="profile-links"><iframe className="rutube-player" src={ABOUT_CONTENT.videoEmbedUrl} title="Выступление Валерии Ерохиной на Rutube" allow="autoplay; fullscreen; picture-in-picture; encrypted-media" allowFullScreen referrerPolicy="strict-origin-when-cross-origin"/><div className="profile-groups">{group('Для связи',<>{CONTACTS_CONTENT.socialLinks.filter(({id})=>!['youtube','rutube'].includes(id)).map(linked)}<IconLink id="email" label={SITE_CONFIG.email} href={'mailto:'+SITE_CONFIG.email}/></>)}{group('Видеоканалы',CONTACTS_CONTENT.socialLinks.filter(({id})=>['youtube','rutube'].includes(id)).map(linked))}{group('Площадки',<><IconLink id="yandex" label="Яндекс" href={YANDEX_PROFILE_URL}/><IconLink id="avito" label="Авито" href={AVITO_REVIEWS_URL}/></>)}</div></div>
}
function CatalogContent({tab,scan,select}:{tab:Catalog;scan:Certificate|null;select:(item:Certificate,opener:HTMLElement)=>void}){
  return <><div className="catalog-content" hidden={!!scan} style={scan?{display:'none'}:undefined}>
    {tab==='documents'?<Gallery title="Экспертиза">{CERTIFICATES_CONTENT.items.map(item=><button type="button" className="folio-card certificate" key={item.id} onClick={e=>select(item,e.currentTarget)}><img src={asset(item.imageUrl.slice(2).replace('certificates/','certificates/thumbs/'))} loading="lazy" decoding="async" alt=""/><span className="meta-text">{item.category}</span><strong>{item.title}</strong><span className="scan-hint"><Icon name="zoom"/>Рассмотреть с лупой</span></button>)}</Gallery>:tab==='reviews'?<Gallery title="Отзывы учеников и родителей" badges={<div className="ratings">{ratings.map(({id,label,href})=><IconLink key={id} id={`${id}-color`} label={label} href={href} className="rating-link review-platform" platform={id}><span aria-hidden="true">★★★★★</span></IconLink>)}</div>}>{REVIEWS_CONTENT.items.map((review,i)=>{const platform=review.platform==='Авито'?'avito':'yandex';return <a key={i} href={review.url} className="folio-card review-card" target="_blank" rel="noopener noreferrer" data-platform={platform}><div className="review-heading"><h3>{review.author}</h3><span><Icon name={`${platform}-color`}/>{review.platform}</span></div><div className="meta-text">{review.date}</div><span className="meta-text" aria-hidden="true">★★★★★</span><p>«{review.text}»</p></a>})}</Gallery>:<Media/>}
  </div>{scan&&<Scan item={scan}/>}</>
}
function Details({kind,book}:{kind:'lesson'|'faq';book:()=>void}){
  const [active,setActive]=useState<number|null>(null)
  const trigger=(i:number,label:string)=><button type="button" className="detail-trigger" aria-expanded={active===i} aria-controls={`${kind==='lesson'?'format-details':'faq'}-${i+1}`} onClick={()=>setActive(a=>a===i?null:i)}>{label}</button>
  const collapse=(i:number,content:ReactNode)=><div className="detail-collapse" id={`${kind==='lesson'?'format-details':'faq'}-${i+1}`}><div className="detail-inner">{content}</div></div>
  if(kind==='faq')return <div className="faq-list dialog-stack">{FAQ_CONTENT.map((row,i)=><article key={i} className="detail-row faq-row">{trigger(i,row.question)}{collapse(i,<p className="faq-answer">{row.answer}</p>)}</article>)}</div>
  return <div className="dialog-stack"><ol className="format-details dialog-stack">{LESSON_DETAILS.map((row,i)=><li className="detail-row" key={i}><h3>{i+1}. {row.title}</h3><p>{row.description}</p>{trigger(i,'Подробнее')}{collapse(i,<ul className="detail-points">{row.points.map(point=><li key={point}>{point}</li>)}</ul>)}</li>)}</ol><div className="lesson-action"><button type="button" className="control-button primary-button" onClick={book}>Записаться</button></div></div>
}
function Instrument({tool,close,book}:{tool:Tool;close:()=>void;book:()=>void}){
  const frame=useRef<HTMLIFrameElement>(null),inline=(globalThis as typeof globalThis & {vocalStageInstrument?:(tool:Tool)=>string}).vocalStageInstrument
  const srcdoc=useRef(inline?.(tool))
  useEffect(()=>{const receive=(e:MessageEvent)=>{if(e.source!==frame.current?.contentWindow||e.data?.source!=='vocal-stage-instrument')return;if(e.data.action==='close')close();if(e.data.action==='booking')book()};window.addEventListener('message',receive);frame.current?.focus();return()=>window.removeEventListener('message',receive)},[close,book])
  return <iframe ref={frame} className="instrument-frame" name={'vocal-stage-'+tool} title={toolNames[tool]} allow="microphone *; fullscreen *" srcDoc={srcdoc.current} src={srcdoc.current?undefined:'./instrument.html#'+tool}/>
}
export default function Dialog({view,close,book}:{view:View;close:()=>void;book:()=>void}){
  const dialog=useRef<HTMLDialogElement>(null),body=useRef<HTMLDivElement>(null),title=useRef<HTMLHeadingElement>(null),[scan,setScan]=useState<Certificate|null>(null),saved=useRef<{opener:HTMLElement;left:number;top:number}|null>(null)
  const label=view.kind==='catalog'?catalogNames[view.tab]:view.kind==='instrument'?toolNames[view.tool]:view.kind==='faq'?'Частые вопросы':'Формат занятий'
  useLayoutEffect(()=>{const node=dialog.current!;node.showModal();if(view.kind!=='instrument')title.current?.focus({preventScroll:true});return()=>{if(node.open)node.close()}},[])
  useLayoutEffect(()=>{if(scan){if(body.current)body.current.scrollTop=0}else if(saved.current){const {opener,left,top}=saved.current;saved.current=null;opener.parentElement?.scrollTo({left,behavior:'instant'});if(body.current)body.current.scrollTop=top;opener.focus({preventScroll:true})}},[scan])
  function select(item:Certificate,opener:HTMLElement){saved.current={opener,left:opener.parentElement?.scrollLeft??0,top:body.current?.scrollTop??0};setScan(item)}
  return <dialog ref={dialog} className={'stage-dialog'+(view.kind==='instrument'?' instrument-dialog':'')} id="stage-dialog" data-view={view.kind} aria-labelledby="dialog-title" onCancel={e=>{e.preventDefault();if(scan)setScan(null);else if(view.kind!=='instrument')close()}} onClick={e=>{if(scan&&!(e.target as Element).closest('.scan-viewport, .scan-view figcaption, button'))setScan(null)}}><div className="dialog-header"><button type="button" className="dialog-back" aria-label="Вернуться к дипломам" hidden={!scan} onClick={()=>setScan(null)}>‹ <span>К дипломам</span></button><h2 id="dialog-title" tabIndex={-1} ref={title}>{label}</h2><button type="button" className="dialog-close" aria-label="Закрыть" onClick={close}>×</button></div><div className="dialog-body" ref={body}>{view.kind==='catalog'?<CatalogContent tab={view.tab} scan={scan} select={select}/>:view.kind==='instrument'?<Instrument tool={view.tool} close={close} book={book}/>:<Details kind={view.kind} book={book}/>}</div></dialog>
}
