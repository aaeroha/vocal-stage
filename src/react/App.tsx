import {lazy,Suspense,useCallback,useEffect,useLayoutEffect,useRef,useState} from 'react'
import {StagePosters} from './StagePosters'
import {createStageController} from '../stage-controller.ts'
import {Chapters,Header,MotionButton,chapters,chapterNames,toolNames,type View,type Tool,type Motion} from './Chapters'
import {LoadingBoundary,LoadingPanel} from './Loading'
import {reachGoal,trackHit} from './analytics'
const Dialog=lazy(()=>import('./Dialog'))
const openGoals={documents:'open_expertise',reviews:'open_reviews',media:'open_video',piano:'open_piano',test:'open_voice_test',anatomy:'open_anatomy',lesson:'open_lessons',faq:'open_faq',privacy:'open_privacy'}
type Controller=ReturnType<typeof createStageController>
export function App(){
  const root=useRef<HTMLDivElement>(null),engine=useRef<Controller|null>(null)
  const [chapter,setChapter]=useState(0),[enhanced,setEnhanced]=useState(false),[menu,setMenu]=useState(false),[motion,setMotion]=useState<Motion>({reduced:false,visible:false,compact:false}),[view,setView]=useState<View|null>(null)
  const [lit,setLit]=useState(false),[live,setLive]=useState(false)
  const viewRef=useRef<View|null>(null),opener=useRef<HTMLElement|null>(null)
  const go=useCallback((i:number)=>engine.current?.go(i),[])
  const toggleMenu=useCallback((open:boolean)=>engine.current?.setMenu(open),[])
  const toggleMotion=useCallback(()=>engine.current?.toggleMotion(),[])
  const open=useCallback((next:View,control?:HTMLElement,route=true)=>{
    if(!viewRef.current)opener.current=control??document.activeElement as HTMLElement
    engine.current?.setMenu(false)
    if(next.kind==='instrument'&&route){const hash='#/interactive/'+next.tool;if(location.hash!==hash){if(location.hash.startsWith('#/interactive'))history.replaceState(history.state,'',hash);else history.pushState({vocalStageInteractive:true},'',hash)}}
    if(!viewRef.current)engine.current?.setOverlay(true)
    viewRef.current=next;setView(next)
    reachGoal(openGoals[next.kind==='catalog'?next.tab:next.kind==='instrument'?next.tool:next.kind],!route);if(next.kind==='instrument')trackHit()
  },[])
  const close=useCallback((restore=true)=>{
    const old=viewRef.current;if(!old)return
    const interactive=location.hash.startsWith('#/interactive')
    ;(document.querySelector('#stage-dialog') as HTMLDialogElement|null)?.close()
    viewRef.current=null;setView(null);engine.current?.setOverlay(false)
    if(restore){requestAnimationFrame(()=>{const target=opener.current;if(target?.isConnected&&target.getClientRects().length)target.focus({preventScroll:true});else root.current?.querySelector<HTMLElement>('.menu,.nav-trigger')?.focus({preventScroll:true})})}
    if(restore&&interactive){if(history.state?.vocalStageInteractive)history.back();else {history.replaceState(null,'',engine.current?.getChapterHash()??'#intro');trackHit()}}
  },[])
  const book=useCallback(()=>{close(false);go(5)},[close,go])
  useEffect(()=>{if(enhanced){trackHit();if(chapter===5)reachGoal('scroll_bottom',true)}},[chapter,enhanced])
  useEffect(()=>{const privacy=(event:MouseEvent)=>{if(location.protocol!=='file:'||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;const link=(event.target as Element)?.closest<HTMLElement>('[data-privacy-link]');if(link){event.preventDefault();open({kind:'privacy'},link)}};document.addEventListener('click',privacy);return()=>document.removeEventListener('click',privacy)},[open])
  const dismiss=useCallback(()=>close(),[close])
  useLayoutEffect(()=>{
    if(!root.current)return
    document.body.classList.add('stage-enhanced')
    let controller:Controller
    try{controller=createStageController(root.current,{onChapter:setChapter,onMenu:setMenu,onMotion:setMotion,onLight:setLit,onSceneReady:setLive,onStartup:()=>{}})}
    catch(error){document.body.classList.remove('stage-enhanced');document.documentElement.classList.remove('stage-booting');console.error('Stage initialization failed; static content remains available.',error);return}
    engine.current=controller;setEnhanced(true)
    function route(){const hash=location.hash;const match=hash.match(/^#\/interactive(?:\/(piano|test|anatomy))?$/);if(match){const tool=(match[1]||'piano') as Tool;if(viewRef.current?.kind!=='instrument'||viewRef.current.tool!==tool)open({kind:'instrument',tool},undefined,false)}else if(viewRef.current?.kind==='instrument')close(false)}
    window.addEventListener('hashchange',route);route()
    return()=>{window.removeEventListener('hashchange',route);controller.dispose();engine.current=null;document.body.classList.remove('stage-enhanced')}
  },[open,close])
  const next=chapter===5?0:chapter+1
  return <div ref={root}>
    <StagePosters chapter={chapter} lit={lit} live={live} enhanced={enhanced}/><canvas id="scene" className={live?'scene-live':undefined} aria-hidden="true"/><div className="grade"/>
    <div className="interface" data-copy-side={chapter>=3?'right':'left'} inert={!!view}>
      <Header current={chapter} menu={menu} go={go} setMenu={toggleMenu} open={open} motion={motion} toggleMotion={toggleMotion}/>
      <Chapters current={chapter} enhanced={enhanced} go={go} open={open} reduced={motion.reduced}/>
      <div className="track" role="group" aria-label="Этапы"><div className="ticks">{chapterNames.map((name,i)=><button type="button" title={name} aria-label={name} aria-current={chapter===i?'step':undefined} key={name} onClick={()=>go(i)}/>)}</div><span id="current" aria-live="polite">{chapter+1} / {chapters.length}</span></div>
      <footer>{!motion.compact&&<MotionButton motion={motion} onToggle={toggleMotion}/>}<a className={'scroll-hint'+(chapter===5?' end':'')} data-go={next} href={'#'+chapters[next]} onClick={e=>{if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||!engine.current)return;e.preventDefault();go(next)}}><svg viewBox="0 0 24 24"><path d="M12 1v21M5 15l7 7 7-7"/></svg><span>{chapter===5?'К началу':'Листайте вниз'}</span></a></footer>
    </div>
    {view&&<LoadingBoundary key={JSON.stringify(view)} fallback={<LoadingPanel className="react-loading" label="Не удалось открыть раздел" error onClose={dismiss} onRetry={()=>location.reload()}/>}><Suspense fallback={<LoadingPanel className="react-loading" label={view.kind==='instrument'?'Подготавливаем практикум':'Подготавливаем раздел'} onClose={dismiss} onRetry={()=>location.reload()} slowAfter={12000}/>}><Dialog view={view} close={dismiss} book={book}/></Suspense></LoadingBoundary>}
  </div>
}

