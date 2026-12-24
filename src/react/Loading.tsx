import {Component,useEffect,useState,type ReactNode} from 'react'
import {scoreImage,scoreStillImage} from '../score-art.js'

export function ScoreBook({still=false}:{still?:boolean}){
  return <img className="score-book" src={still?scoreStillImage:scoreImage} width={224} height={254} alt="" aria-hidden="true" draggable={false}/>
}

export function LoadingPanel({label='Подготавливаем сцену',error=false,compact=false,className='',onClose,onRetry,slowAfter=0}:{label?:string;error?:boolean;compact?:boolean;className?:string;onClose?:()=>void;onRetry?:()=>void;slowAfter?:number}){
  const [slow,setSlow]=useState(false)
  useEffect(()=>{
    if(!slowAfter||error)return
    const timer=setTimeout(()=>setSlow(true),slowAfter)
    return()=>clearTimeout(timer)
  },[slowAfter,error])
  return <div className={'score-status'+(compact?' score-compact':'')+(className?' '+className:'')} data-load-error={error||undefined}>
    <ScoreBook still={error}/>
    <div className="score-label" role={error?'alert':'status'}>{label}</div>
    {!error&&slow&&<div className="score-detail">Загрузка занимает больше времени</div>}
    {(onClose||((error||slow)&&onRetry))&&<div className="score-actions">
      {onRetry&&(error||slow)&&<button type="button" onClick={onRetry}>Повторить</button>}
      {onClose&&<button type="button" onClick={onClose}>Закрыть</button>}
    </div>}
  </div>
}

// Keep the main stage and its navigation mounted if a late chunk fails.
export class LoadingBoundary extends Component<{children:ReactNode;fallback:ReactNode},{failed:boolean}>{
  state={failed:false}
  static getDerivedStateFromError(){return {failed:true}}
  componentDidCatch(error:unknown){console.error('Не удалось открыть раздел',error)}
  render(){return this.state.failed?this.props.fallback:this.props.children}
}
