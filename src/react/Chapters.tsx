import {useEffect, useLayoutEffect, useRef, useState, type MouseEvent, type ReactNode} from 'react'
import {marks} from '../icons.js'
import {CONTACTS_CONTENT} from '../data/contacts.js'
import {asset} from '../assets.js'
import {russianText} from '../typography.js'
import {BrandName,Inkwell,Songbird} from './Songbird'
import {Legal} from './Legal'

import {chapterIds as chapters} from '../stage-route.js'
export {chapters}
export const chapterNames = ['Главная','Обо мне','Подход','Тест голоса','Формат','Контакты'] as const
export const catalogNames = {documents:'Экспертиза', reviews:'Отзывы', media:'Видео и ссылки'} as const
export const toolNames = {piano:'Вокальное пианино',anatomy:'3D-анатомия голоса',test:'Тест голоса'} as const
export type Catalog = keyof typeof catalogNames
export type Tool = keyof typeof toolNames
export type View = {kind:'catalog'; tab:Catalog}|{kind:'instrument';tool:Tool}|{kind:'lesson'}|{kind:'faq'}|{kind:'privacy'}
export function viewHref(view:View){return view.kind==='catalog'?'./'+view.tab+'/':view.kind==='lesson'?'./lessons/':view.kind==='faq'?'./faq/':view.kind==='privacy'?'./privacy/':'#/interactive/'+view.tool}
function enhanceLink(e:MouseEvent<HTMLAnchorElement>,action:()=>void){if(e.button!==0||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey||!document.body.classList.contains('stage-enhanced'))return;e.preventDefault();action()}
export type OpenView = (view:View, opener?:HTMLElement)=>void
export type Motion = {reduced:boolean;visible:boolean;compact:boolean}
export function Icon({name}:{name:keyof typeof marks}){return <svg viewBox="0 0 24 24" aria-hidden="true" className="glyph" dangerouslySetInnerHTML={{__html:marks[name]}}/>}
export function IconLink({id,label,href,className='action-row',children,platform}:{id:keyof typeof marks;label:string;href:string;className?:string;children?:ReactNode;platform?:string}){
  return <a href={href} target="_blank" rel="noopener noreferrer" className={className} data-platform={platform}><Icon name={id}/>{label}{children}</a>
}
function arrow(){return <svg className="advance-arrow" viewBox="0 0 32 16" aria-hidden="true"><path d="M1 8h29m-6-6 6 6-6 6"/></svg>}
export function PhoneLink(){
  const {phone}=CONTACTS_CONTENT
  return <a className="phone-link" href={'tel:'+phone.replace(/[^+\d]/g,'')}><Icon name="phone"/>{phone}</a>
}
export function ChapterLink({i,current,go,children,className,ariaLabel}:{i:number;current:number;go:(i:number)=>void;children:ReactNode;className?:string;ariaLabel?:string}){
  return <a href={'#'+chapters[i]} className={className} data-go={i} aria-current={current===i?'location':undefined} aria-label={ariaLabel} onClick={e=>enhanceLink(e,()=>go(i))}>{children}</a>
}
export function MotionButton({motion,onToggle}:{motion:Motion;onToggle:()=>void}){return <button type="button" className="scene-motion" hidden={!motion.visible} onClick={onToggle}>{motion.reduced?'Включить анимацию':'Отключить анимацию'}</button>}
export function Header({current,menu,go,setMenu,open,motion,toggleMotion}:{current:number;menu:boolean;go:(i:number)=>void;setMenu:(open:boolean)=>void;open:OpenView;motion:Motion;toggleMotion:()=>void}){
  const [dropdown,setDropdown]=useState<'about'|'tools'|null>(null)
  const nav=useRef<HTMLElement>(null)
  const hover=()=>matchMedia('(hover:hover) and (pointer:fine) and (min-width:951px) and (min-aspect-ratio:6/5)').matches
  useEffect(()=>{const close=(e:PointerEvent)=>{if(!(e.target as Element)?.closest('.nav-group'))setDropdown(null)};document.addEventListener('pointerdown',close);return()=>document.removeEventListener('pointerdown',close)},[])
  useEffect(()=>{if(!menu)setDropdown(null)},[menu,current])
  function selectView(view:View,control:HTMLElement){const opener=control.closest('.nav-list')?.closest('.nav-group')?.querySelector<HTMLElement>('.nav-trigger')??control;setDropdown(null);open(view,opener)}
  function groupProps(name:'about'|'tools'){return {onPointerEnter:(e:React.PointerEvent)=>{if(hover()&&e.pointerType==='mouse')setDropdown(name)},onPointerLeave:(e:React.PointerEvent)=>{if(hover()&&!e.currentTarget.querySelector('.nav-list')?.contains(document.activeElement))setDropdown(d=>d===name?null:d)},onBlur:(e:React.FocusEvent)=>{if(hover()&&!e.currentTarget.contains(e.relatedTarget))setDropdown(d=>d===name?null:d)},onKeyDown:(e:React.KeyboardEvent)=>{const trigger=e.currentTarget.querySelector<HTMLElement>('.nav-trigger');if(e.key==='Escape'&&dropdown===name){e.stopPropagation();setDropdown(null);trigger?.focus()}if(e.target===trigger&&e.key==='ArrowDown'){e.preventDefault();e.stopPropagation();setDropdown(name);requestAnimationFrame(()=>trigger?.closest('.nav-group')?.querySelector<HTMLElement>('.nav-items > :first-child')?.focus())}}}}
  const toggle=(name:'about'|'tools',e:MouseEvent)=>setDropdown(d=>d!==name||(hover()&&e.detail>0)?name:null)
  const chapter=(i:number,label:string)=><ChapterLink i={i} current={current} go={go}>{label}</ChapterLink>
  return <header className={menu?'open':undefined} data-reduced-motion={motion.reduced || undefined}>
    <div className="menu-curtain" aria-hidden="true"/>
    <ChapterLink i={0} current={current} go={go} className="signature" ariaLabel="Валерия Ерохина. В начало"><Songbird/><BrandName/></ChapterLink>
    <nav ref={nav} id="sections" data-lenis-prevent="" aria-label="Разделы сайта">
      <div className="nav-group nav-about" {...groupProps('about')}><a className="nav-about-fallback" href="#teacher">Обо мне</a><button type="button" className="nav-trigger" data-current={current===1?'true':undefined} aria-expanded={dropdown==='about'} aria-controls="about-links" onClick={e=>toggle('about',e)}>Обо мне</button>
        <div className="nav-list" id="about-links" data-open={dropdown==='about'} inert={dropdown!=='about'}><div className="nav-items"><a href="#teacher" aria-current={current===1?'location':undefined} onClick={e=>enhanceLink(e,()=>{setDropdown(null);go(1)})}>О преподавателе</a>{(Object.keys(catalogNames) as Catalog[]).map(tab=><a key={tab} href={viewHref({kind:'catalog',tab})} data-catalog={tab} onClick={e=>enhanceLink(e,()=>selectView({kind:'catalog',tab},e.currentTarget))}>{catalogNames[tab]}</a>)}</div></div></div>
      {chapter(2,'Подход')}{chapter(3,'Тест голоса')}{chapter(4,'Формат')}{chapter(5,'Контакты')}
      <div className="nav-group" {...groupProps('tools')}><button type="button" className="nav-trigger" aria-expanded={dropdown==='tools'} aria-controls="tool-links" onClick={e=>toggle('tools',e)}>Практикум</button>
        <div className="nav-list" id="tool-links" data-open={dropdown==='tools'} inert={dropdown!=='tools'}><div className="nav-items">{(Object.keys(toolNames) as Tool[]).map(tool=><a key={tool} href={'#/interactive/'+tool} data-tool={tool} onClick={e=>enhanceLink(e,()=>selectView({kind:'instrument',tool},e.currentTarget))}>{toolNames[tool]}</a>)}</div></div></div>
      <a className="faq-nav" data-faq="" href={viewHref({kind:'faq'})} onClick={e=>enhanceLink(e,()=>selectView({kind:'faq'},e.currentTarget))}>Вопросы</a>
      {motion.compact&&<MotionButton motion={motion} onToggle={toggleMotion}/>}
    </nav>
    <ChapterLink i={5} current={current} go={go} className="reserve" ariaLabel="Записаться на занятие"><span>Записаться</span><Inkwell/></ChapterLink>
    <button className="menu" aria-label={menu?'Закрыть меню':'Открыть меню'} aria-controls="sections" aria-expanded={menu} onClick={()=>setMenu(!menu)}><i/><i/></button>
  </header>
}
const topics=[
 {id:'physiology',title:'Бережная работа с голосом',text:'Никакого форсирования звука и усталости даже на высоких нотах. Мягко снимаем гортанные и телесные зажимы, возвращая голосу выносливость и природную свободу.'},
 {id:'mechanics',title:'Понятная вокальная механика',text:'Объясняю сложные процессы простым языком. Вы точно знаете, как управлять звуком — от лёгкого субтона до плотных высоких нот.'},
 {id:'confidence',title:'От первых нот к уверенному звучанию',text:'Помогаю раскрыть индивидуальность тембра и петь с удовольствием — для себя, в компании, в студии или на сцене.'}
]
function MethodTopics({reduced}:{reduced:boolean}){
  const [active,setActive]=useState<number|null>(0)
  useLayoutEffect(()=>{if(matchMedia('(max-aspect-ratio:6/5), (max-height:520px)').matches)setActive(null)},[])
  const steps=useRef<HTMLDivElement>(null)
  useLayoutEffect(()=>{const node=steps.current!;const measure=()=>{const labels=[...node.querySelectorAll<HTMLElement>('.topic button')].reduce((n,t)=>n+t.offsetHeight+1,0);const tallest=Math.max(...[...node.querySelectorAll<HTMLElement>('.explanation p')].map(t=>t.offsetHeight));node.style.setProperty('--steps-height',labels+tallest+'px')};const resize=new ResizeObserver(measure);node.querySelectorAll('.topic button,.explanation p').forEach(el=>resize.observe(el));measure();return()=>resize.disconnect()},[])
  useEffect(()=>{if(active===null)return;const topic=steps.current?.querySelectorAll<HTMLElement>('.topic')[active];if(!topic)return;let disposed=false;void Promise.allSettled([...topic.querySelectorAll('.explanation')].flatMap(el=>el.getAnimations().map(anim=>anim.finished))).then(()=>{const panel=topic.closest<HTMLElement>('.copy');if(disposed||!panel||panel.inert)return;const row=topic.getBoundingClientRect(),bounds=panel.getBoundingClientRect();const delta=row.top<bounds.top?row.top-bounds.top:Math.max(0,row.bottom-bounds.bottom);if(delta)panel.scrollBy({top:delta,behavior:reduced?'instant':'smooth'})});return()=>{disposed=true}},[active,reduced])
  return <div className="steps" ref={steps}>{topics.map((topic,i)=><div className="topic" key={topic.id}><button type="button" aria-expanded={active===i} aria-controls={'topic-'+topic.id} onClick={()=>setActive(a=>a===i?null:i)}>{russianText(topic.title)}</button><div className="explanation" id={'topic-'+topic.id}><div><p>{russianText(topic.text)}</p></div></div></div>)}</div>
}
export function Chapters({current,enhanced,go,open,reduced}:{current:number;enhanced:boolean;go:(i:number)=>void;open:OpenView;reduced:boolean}){
  const article=(i:number,children:ReactNode)=><section id={chapters[i]} key={i}><article className={'copy'+(i>=3?' right':'')+(current===i?' active':'')} inert={enhanced&&current!==i}>{children}</article></section>
  const advance=(text:string,view:View)=><a href={viewHref(view)} className="advance" onClick={e=>enhanceLink(e,()=>open(view,e.currentTarget))}>{text} {arrow()}</a>
  return <main>
    {article(0,<><h1>Ваш голос<br/><em>Ваша сцена</em></h1><p className="intro-subtitle">{russianText('Индивидуальные занятия по вокалу для детей и взрослых')}</p><div className="intro-location"><Icon name="map"/><span className="intro-place">{russianText('Новая Москва, Ватутинки')}</span><span className="intro-format">Очно · Онлайн</span></div><ChapterLink className="advance intro-advance" i={1} current={current} go={go}><span className="arrow"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2v19M4 13l8 8 8-8"/></svg></span><span>Познакомиться</span></ChapterLink></>)}
    {article(1,<><div className="eyebrow">Педагог по вокалу</div><div className="teacher-layout"><div className="teacher-photo"><img className="teacher-portrait" alt="Валерия Ерохина" src={asset('media/teacher-portrait.webp')} loading="lazy" width="640" height="960" decoding="async" data-portrait=""/></div><div className="teacher-bio"><h2>Валерия<br/><em>Ерохина</em></h2><p>{russianText('Преподаватель высшей категории, магистр педагогических наук и действующая вокалистка с опытом работы более 10 лет.')}</p></div><div className="chapter-actions teacher-actions">{(Object.keys(catalogNames) as Catalog[]).map(tab=><a href={viewHref({kind:'catalog',tab})} className="advance" key={tab} data-catalog={tab} onClick={e=>enhanceLink(e,()=>open({kind:'catalog',tab},e.currentTarget))}>{catalogNames[tab]} {arrow()}</a>)}</div></div></>)}
    {article(2,<><div className="eyebrow">Подход</div><h2>Мой метод<br/><em>Ваш инструмент</em></h2><p className="approach-intro">{russianText('Соединяю академическую школу, современную вокальную механику, фонопедию и живой концертный опыт.')}</p><MethodTopics reduced={reduced}/></>)}
    {article(3,<><div className="eyebrow">Тест голоса</div><h2>Экспресс-диагностика<br/><em>голоса</em></h2><p>{russianText('Выберите песню или распевку из списка, спойте её и узнайте свой тип голоса, рабочий диапазон и подходящий репертуар.')}</p>{advance('Пройти тест',{kind:'instrument',tool:'test'})}</>)}
    {article(4,<><div className="eyebrow">Формат</div><h2>Без шаблонов<br/><em>Точно под вас</em></h2><p className="lesson-duration">{russianText('Индивидуальная программа под ваши цели в комфортном темпе.')}</p><ol className="lesson-overview"><li>{russianText('Снятие зажимов и свобода звука')}</li><li>{russianText('Точечные упражнения под ваш голос')}</li><li>{russianText('Разбор репертуара')}</li><li>{russianText('Микрофон, запись и сцена')}</li></ol><div className="chapter-actions">{advance('Подробнее',{kind:'lesson'})}</div></>)}
    {article(5,<><div className="eyebrow">Контакты</div><h2>Теперь<br/><em>ваша очередь</em></h2><p>{russianText('Выберите удобный способ связи — обсудим ваши цели и подберем время для первой встречи в студии или онлайн.')}</p><div className="direct-contacts"><PhoneLink/><div className="contact-list">{CONTACTS_CONTENT.socialLinks.filter(({id})=>['telegram','whatsapp','max'].includes(id)).map(({id,label,href})=><IconLink key={id} id={id as keyof typeof marks} label={label} href={href}/>)}</div></div><Legal/></>)}
  </main>
}
