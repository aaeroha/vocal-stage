/** A short first-entry grace period, not a blocking page-wide loader. */
export function startupGate(){
  let waiting=false,destination=null
  return {
    active:()=>waiting,
    start(){waiting=true;destination=null},
    request(i){if(!waiting)return false;destination=i;return true},
    finish(){const next=destination;waiting=false;destination=null;return next}
  }
}
