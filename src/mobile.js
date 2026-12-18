// Conservative starting budget for coarse-pointer devices. Some browsers omit
// deviceMemory, so do not classify an unknown value as a low-memory device.
export function mobileBudget({deviceMemory, hardwareConcurrency, connection} = navigator, shortSide=0) {
  const low = (deviceMemory > 0 && deviceMemory <= 4)
    || (hardwareConcurrency > 0 && hardwareConcurrency <= 4) || connection?.saveData
  if (low) return {profile:"low", dpr:1.3, fps:30, dust:15, hall:.36, radius:5, steps:4, beamScale:.4, idle:12, pip:24}
  return shortSide>=600
    ? {profile:"tablet", dpr:1.35, fps:60, dust:24, hall:.5, radius:8, steps:8, beamScale:.7, idle:15, pip:30}
    : {profile:"phone", dpr:1.55, fps:60, dust:24, hall:.43, radius:6, steps:6, beamScale:.48, idle:15, pip:30}
}

// Use deadlines rather than skipping every Nth callback. Displays can run
// at 60, 90 or 120 Hz. A change of rate or a long pause starts a new cycle.
export function createFrameLimiter() {
  let next = 0, rate = 0
  return function frameDue(nowMs, fps) {
    if (!fps) {
      rate = 0
      return true
    }
    if (rate === fps && nowMs + 1 < next) return false
    const interval = 1000 / fps
    if (rate !== fps || nowMs - next >= interval) next = nowMs
    next += interval
    rate = fps
    return true
  }
}

// Only sample real camera motion. A slow shader on first use, tab switch
// or idle particles must not select a lower frame rate for the entire visit.
export function scenePacer(budget) {
  const due = createFrameLimiter()
  let last, frames=0, slow=0, fast90=0
  return (now,moving,dirty)=>{
    const dt=now-last
    last=moving?now:undefined
    if (!moving || !(dt>0 && dt<125)) {
      frames=slow=fast90=0
    } else if (budget.fps>30) {
      if (dt>24) slow++
      if (dt>10 && dt<12.5) fast90++
      if (++frames===30) {
        if (slow>=12) {
          budget.fps=30
          budget.dust=15
        } else if (fast90>=25) {
          // 45 slots on a 90 Hz display give each frame exactly two refreshes.
          budget.fps=45
        }
        frames=slow=fast90=0
      }
    }
    return due(now,moving?budget.fps:dirty?0:budget.dust)
  }
}
