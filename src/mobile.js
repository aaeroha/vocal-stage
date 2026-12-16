// Conservative starting budget for coarse-pointer devices. Some browsers omit
// deviceMemory, so do not classify an unknown value as a low-memory device.
export function mobileBudget({deviceMemory, hardwareConcurrency, connection} = navigator) {
  const low = (deviceMemory > 0 && deviceMemory <= 4)
    || (hardwareConcurrency > 0 && hardwareConcurrency <= 4) || connection?.saveData
  return low
    ? {dpr:1, fps:30, dust:15, hall:.45, radius:4, steps:6, samples:0, blur:0, idle:12, pip:24}
    : {dpr:1.2, fps:60, dust:24, hall:.55, radius:5, steps:8, samples:2, blur:2, idle:15, pip:30}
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
    if (rate === fps && nowMs + .5 < next) return false
    const interval = 1000 / fps
    if (rate !== fps || nowMs - next >= interval) next = nowMs
    next += interval
    rate = fps
    return true
  }
}
