import {useCallback,useEffect,useLayoutEffect,useRef,useState} from 'react'
import {asset} from '../assets.js'
import {frameForChapter} from '../stage-route.js'
import {LoadingPanel} from './Loading'

const phone='(max-width: 600px) and (max-aspect-ratio: 6/5)'
const tablet='(max-aspect-ratio: 6/5)'
const url=(profile:string,frame:string)=>asset('media/posters/'+profile+'-'+frame+'.webp')

type PosterStatus='pending'|'ready'|'error'
function Poster({frame,arriving=false,onStatus}:{frame:string;arriving?:boolean;onStatus:(frame:string,status:PosterStatus)=>void}){
  const [loaded,setLoaded]=useState(false)
  const image=useRef<HTMLImageElement>(null)
  const report=(status:PosterStatus)=>{setLoaded(status==='ready');onStatus(frame,status)}
  useLayoutEffect(()=>{
    // Cached/prerendered images can finish before React attaches onLoad.
    const node=image.current
    if(node?.complete){report(node.naturalWidth?'ready':'error');return}
    report('pending')
    const deadline=setTimeout(()=>{if(!node?.naturalWidth)report('error')},16000)
    return()=>clearTimeout(deadline)
  },[frame])
  return <picture className={'stage-poster'+(arriving?' arriving'+(frame==='1-lit'?' ignition':''):'')+(loaded?' loaded':'')}>
    <source media={phone} srcSet={url('phone',frame)}/>
    <source media={tablet} srcSet={url('tablet',frame)}/>
    <img ref={image} alt="" src={url('desktop',frame)} decoding="async" fetchPriority={arriving?'auto':'high'} onLoad={()=>report('ready')} onError={()=>report('error')}/>
  </picture>
}

export function StagePosters({chapter,lit,live,enhanced}:{chapter:number;lit:boolean;live:boolean;enhanced:boolean}){
  const frame=frameForChapter(chapter,lit)
  const [shown,setShown]=useState('1-dark')
  const [wanted,setWanted]=useState('1-dark')
  const [statuses,setStatuses]=useState<Record<string,PosterStatus>>({})
  const onStatus=useCallback((key:string,status:PosterStatus)=>setStatuses(old=>old[key]===status?old:{...old,[key]:status}),[])
  const first=useRef(true)
  useLayoutEffect(()=>{
    if(!enhanced)return
    if(first.current){
      // A direct link/reload must open its final poster without animating
      // through the default intro picture or any other chapter.
      first.current=false;setShown(frame);setWanted(frame)
    }else if(!live)setWanted(frame)
  },[enhanced,frame,live])
  useEffect(()=>{
    // Cache the light cue and the nearest chapter, not every poster.
    const connection=(navigator as Navigator&{connection?:{saveData?:boolean}}).connection
    if(live||connection?.saveData)return
    const profile=matchMedia(phone).matches?'phone':matchMedia(tablet).matches?'tablet':'desktop'
    const timer=setTimeout(()=>{
      const frames=chapter===0?['1-lit','2']:chapter<5?[String(chapter+2)]:[]
      for(const key of frames){const image=new Image();image.fetchPriority='low';image.src=url(profile,key)}
    },400)
    return()=>clearTimeout(timer)
  },[chapter,live])
  useEffect(()=>{
    if(statuses[wanted]!=='ready'||wanted===shown)return
    const timer=setTimeout(()=>setShown(wanted),wanted==='1-lit'?1180:360)
    return()=>clearTimeout(timer)
  },[statuses,wanted,shown])
  const waiting=enhanced&&!live&&statuses[wanted]!=='ready'&&statuses[wanted]!=='error'
  const [delayed,setDelayed]=useState(false)
  useEffect(()=>{
    setDelayed(false)
    if(!waiting)return
    const timer=setTimeout(()=>setDelayed(true),600)
    return()=>clearTimeout(timer)
  },[waiting,wanted])
  const failed=enhanced&&!live&&statuses[wanted]==='error'
  return <><div className="stage-posters" data-frame={shown} aria-hidden="true">
    <Poster key={shown} frame={shown} onStatus={onStatus}/>
    {wanted!==shown&&<Poster key={wanted} frame={wanted} arriving onStatus={onStatus}/>}
  </div>{!live&&((waiting&&delayed)||failed)&&<div className="stage-asset-status" data-side={chapter>=3?'left':'right'} data-pending={waiting}><LoadingPanel compact label={failed?'Фон сцены временно недоступен':'Подготавливаем сцену'} error={failed}/></div>}</>
}
