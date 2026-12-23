import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import {asset} from '../assets.js'
import {frameForChapter} from '../stage-route.js'

const phone='(max-width: 600px) and (max-aspect-ratio: 6/5)'
const tablet='(max-aspect-ratio: 6/5)'
const url=(profile:string,frame:string)=>asset('media/posters/'+profile+'-'+frame+'.webp')

function Poster({frame,arriving=false,onLoad}:{frame:string;arriving?:boolean;onLoad?:()=>void}){
  const [loaded,setLoaded]=useState(false)
  return <picture className={'stage-poster'+(arriving?' arriving'+(frame==='1-lit'?' ignition':''):'')+(loaded?' loaded':'')}>
    <source media={phone} srcSet={url('phone',frame)}/>
    <source media={tablet} srcSet={url('tablet',frame)}/>
    <img alt="" src={url('desktop',frame)} decoding="async" fetchPriority={arriving?'auto':'high'} onLoad={()=>{setLoaded(true);onLoad?.()}}/>
  </picture>
}

export function StagePosters({chapter,lit,live,enhanced}:{chapter:number;lit:boolean;live:boolean;enhanced:boolean}){
  const frame=frameForChapter(chapter,lit)
  const [shown,setShown]=useState('1-dark')
  const [wanted,setWanted]=useState('1-dark')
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
  const [decoded,setDecoded]=useState<string|null>(null)
  useEffect(()=>{
    if(decoded!==wanted||wanted===shown)return
    const timer=setTimeout(()=>setShown(wanted),wanted==='1-lit'?1180:360)
    return()=>clearTimeout(timer)
  },[decoded,wanted,shown])
  return <div className="stage-posters" data-frame={shown} aria-hidden="true">
    <Poster key={shown} frame={shown}/>
    {wanted!==shown&&<Poster key={wanted} frame={wanted} arriving onLoad={()=>setDecoded(wanted)}/>}
  </div>
}
