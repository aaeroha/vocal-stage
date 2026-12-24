export const reachGoal=(name:string,once=false)=>{if(typeof window!=='undefined')(window as Window & {vocalStageReachGoal?:(name:string,once?:boolean)=>void}).vocalStageReachGoal?.(name,once)}
export const trackHit=()=> (window as Window & {vocalStageAnalyticsHit?:()=>void}).vocalStageAnalyticsHit?.()
