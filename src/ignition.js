export function ignitionGate(holdMs=220){
  let destination=null,litAt=null
  return {
    active:()=>destination!==null,
    request(i){if(destination===null)litAt=null;destination=i},
    cancel(){destination=null;litAt=null},
    take(){const i=destination;destination=null;litAt=null;return i},
    advance(now,litFrame){
      if(destination===null)return null
      if(litAt===null&&litFrame)litAt=now
      return litAt!==null&&now-litAt>=holdMs?this.take():null
    }
  }
}
