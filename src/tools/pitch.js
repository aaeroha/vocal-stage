const NOTE_NAMES = ['До','До♯','Ре','Ми♭','Ми','Фа','Фа♯','Соль','Соль♯','Ля','Си♭','Си']
const CHROMATIC = ['C','C♯','D','E♭','E','F','F♯','G','G♯','A','B♭','B']

export function noteName(hz) {
  const midi = Math.round(69 + 12 * Math.log2(hz / 440))
  const index = ((midi % 12) + 12) % 12
  const octave = Math.floor(midi / 12) - 1
  return { label: NOTE_NAMES[index] + octave, notation: CHROMATIC[index] + octave }
}

export function createPitchDetector(sampleRate, frameSize) {
  const stride = Math.max(1, Math.floor(sampleRate / 24000))
  const rate = sampleRate / stride
  const reduced = new Float32Array(Math.floor(frameSize / stride))
  const maxLag = Math.ceil(rate / 65)
  const minLag = Math.max(2, Math.floor(rate / 1100))
  const span = Math.min(1152, reduced.length - maxLag - 2)
  const difference = new Float32Array(maxLag + 2)

  return frame => {
    let squareSum = 0
    for (let index = 0; index < reduced.length; index++) {
      let sum = 0
      for (let offset = 0; offset < stride; offset++) sum += frame[index * stride + offset]
      const sample = sum / stride
      reduced[index] = sample
      squareSum += sample * sample
    }
    if (span < maxLag || squareSum / reduced.length < .000064) return null

    let cumulative = 0
    // YIN difference curve. Normalizing by the running average reduces octave errors.
    for (let lag = 1; lag <= maxLag + 1; lag++) {
      let sum = 0
      for (let index = 0; index < span; index++) {
        const delta = reduced[index] - reduced[index + lag]
        sum += delta * delta
      }
      cumulative += sum
      difference[lag] = cumulative ? sum * lag / cumulative : 1
    }
    for (let lag = minLag; lag <= maxLag; lag++) {
      if (difference[lag] >= .14) continue
      while (lag < maxLag && difference[lag + 1] < difference[lag]) lag++
      const left = difference[lag - 1], middle = difference[lag], right = difference[lag + 1]
      const slope = 2 * middle - left - right
      const correction = slope ? Math.max(-.5, Math.min(.5, (right - left) / (2 * slope))) : 0
      const hz = rate / (lag + correction)
      return hz >= 64.5 && hz <= 1105 ? hz : null
    }
    return null
  }
}

function median(values) {
  const sorted = [...values].sort((a, b) => a - b)
  const middle = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2
}

export function summarizePitch(readings) {
  const sustained = []
  for (let i = 0; i <= readings.length - 4; i++) {
    const window = readings.slice(i, i + 4)
    if (window.some(reading => reading.hz === null)) continue
    const values = window.map(reading => reading.hz)
    if (window[3].ms - window[0].ms <= 420 && Math.max(...values) / Math.min(...values) <= 1.065) {
      sustained.push(median(values))
    }
  }
  if (sustained.length < 3) return null
  return { low: Math.min(...sustained), high: Math.max(...sustained), middle: median(sustained) }
}
