// Angles and offsets are exposures, not interpolation targets. One column
// across the tracks is a whole drawing, held for 100 ms.
export const scenes = {
  trill: {
    tilt:  [-4,-8,-18,-12,-6,-19,-13,-6,-17,-11,-6,-2,0],
    beak:  [-11,-13,19,10,-8,22,12,-7,19,9,-5,-2,0],
    puff:  [4,9,13,9,4,12,8,4,11,7,3,1,0],
    neckY: [-4,-8,-10,-6,-3,-9,-6,-3,-8,-5,-2,0,0],
  },
  flap: {
    tilt:  [2,6,0,-6,-9,-8,-4,1,4,1,-2,0,0],
    lift:  [0,-3,2,11,17,19,14,9,6,4,2,0,0],
    wing:  [6,12,-9,-30,-44,-31,-7,13,7,-12,-4,2,0],
    middle:[9,17,0,-28,-53,-44,-15,14,12,-13,-7,3,0],
    inner: [12,22,5,-21,-57,-63,-28,10,19,-9,-12,4,0],
  },
  bow: {
    tilt:  [-6,-11,5,21,35,43,43,43,27,6,-6,-2,0],
    neckX: [0,-3,5,10,14,16,16,16,12,4,-2,0,0],
    neckY: [-5,-10,5,25,48,62,62,62,38,10,-5,-2,0],
    puff:  [0,2,4,9,14,18,18,18,12,6,1,0,0],
    wing:  [2,4,-3,-9,-14,-18,-18,-18,-13,-5,4,1,0],
    beak:  [0,0,-4,-7,-9,-10,-10,-10,-6,-2,0,0,0],
  },
  shake: {
    tilt:  [4,12,-14,13,-12,14,-10,11,-8,5,-3,1,0],
    neckX: [-4,-10,9,-9,10,-10,9,-8,6,-4,2,0,0],
    neckY: [6,16,6,11,4,9,3,8,2,5,1,0,0],
    wing:  [3,9,-9,12,-8,11,-8,8,-7,4,-2,1,0],
    middle:[-3,-8,-4,4,-3,5,-4,4,-3,2,-1,0,0],
    inner: [-6,-15,-20,-2,-18,-3,-16,-4,-12,2,-3,0,0],
  },
  listen: {
    tilt:  [11,27,27,27,2,-18,-18,-18,-18,-7,4,1,0],
    neckX: [4,9,9,9,0,-5,-5,-5,-5,0,2,0,0],
    neckY: [2,6,6,6,0,-6,-6,-6,-6,-2,0,0,0],
    beak:  [-6,-10,-10,-10,-8,-3,-3,-3,-3,-5,-2,0,0],
    eye:   [7,15,15,15,0,-11,-11,-11,-11,-4,3,0,0],
  },
}

export function createBag() {
  const names = Object.keys(scenes)
  let bag = [], last
  return () => {
    if (!bag.length) bag = [...names]
    // At a bag boundary exclude the previous drawing from the first draw.
    const choices = bag.filter(name => name !== last)
    last = choices[Math.floor(Math.random() * choices.length)]
    bag.splice(bag.indexOf(last), 1)
    return last
  }
}

// Keep the V vertex pinned. Move both sides of the chest to meet the neck.
export function breast(x = 0, y = 0, puff = 0, tilt = 0) {
  // Match the angle of the neck even at the bottom of the bow.
  const p = pivot(tilt, 296, 123)
  const [a,b] = p(298,122), [c,d] = p(294,122)
  const lean = Math.sin(tilt * Math.PI / 180) * 32
  return `M215 291 C${249+puff} 212 ${300+x+puff-lean} ${183+y/2} ${a+x} ${b+y}
    L${c+x} ${d+y} C${286+x+puff-lean} ${178+y/2} ${252+puff} ${181+y/2} 223 244Z`
}

// Rotate a feather's tip and its handles, but keep the roots fixed. The
// trailing feather shares the diagonal seam of the breast in every drawing.
function pivot(angle, ox, oy) {
  const a = angle * Math.PI / 180, c = Math.cos(a), s = Math.sin(a)
  return (x, y) => [ox + (x-ox)*c - (y-oy)*s, oy + (x-ox)*s + (y-oy)*c]
}

export const feathers = [
  angle => {
    const p = pivot(angle, 222, 247)
    return `M${p(105,46)}C${p(101,145)} ${p(211,78)} 222 247C${p(219,72)} ${p(109,137)} ${p(105,46)}Z`
  },
  angle => {
    const p = pivot(angle, 222, 247)
    // Lengthen the middle vane as the three tips spread on the downstroke.
    const spread = Math.max(0, -angle / 53)
    const root = p(211 + 9 * spread, 205 + 30 * spread)
    return `M${p(87,86)}C${p(93,171)} ${p(188,111)} ${root}C${p(182,116)} ${p(97,181)} ${p(87,86)}Z`
  },
  angle => {
    const p = pivot(angle, 218, 253)
    return `M${p(97,138)}C${p(122,199)} ${p(199,143)} 215 291L223 244C${p(211,139)} ${p(126,200)} ${p(97,138)}Z`
  },
]

const boil = [0, 2, -3, 1, -2, 3, 0, -2, 2, -1, 2, -1, 0]
const specks = [[119,87,-6,-6], [310,111,8,-5], [148,153,-8,1], [238,81,-2,-7]]

export function attachSongbird(svg) {
  const link = svg.closest('a')
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const next = createBag()
  const bird = svg.querySelector('.bird')
  const chest = svg.querySelector('.body-base path')
  const head = svg.querySelector('.head')
  const eye = svg.querySelector('.eye')
  const top = svg.querySelector('.beak-top'), bottom = svg.querySelector('.beak-bottom')
  const wing = svg.querySelectorAll('.wing path')
  const fx = svg.querySelector('.fx-layer')
  const notes = svg.querySelectorAll('.trill path'), sparks = svg.querySelectorAll('.sparks path')
  let timer, pendingStep = false

  function draw(name, frame) {
    const pose = scenes[name]
    const x = (pose.neckX?.[frame] ?? 0) + boil[frame]
    const y = (pose.neckY?.[frame] ?? 0) - boil[frame]
    const angle = pose.tilt[frame], open = pose.beak?.[frame] ?? 0
    bird.setAttribute('transform', `translate(0 ${-(pose.lift?.[frame] ?? 0)})`)
    chest.setAttribute('d', breast(x, y, pose.puff?.[frame], angle))
    head.setAttribute('transform', `translate(${x} ${y}) rotate(${angle} 296 123)`)
    eye.setAttribute('transform', `rotate(${pose.eye?.[frame] ?? 0} 288 86)`)
    top.setAttribute('transform', `rotate(${-open} 306 77)`)
    bottom.setAttribute('transform', `rotate(${open} 312 89)`)
    const sweep = pose.wing?.[frame] ?? 0
    const bends = [sweep, pose.middle?.[frame] ?? sweep, pose.inner?.[frame] ?? sweep]
    wing.forEach((path, i) => path.setAttribute('d', feathers[i](bends[i] + boil[frame] * (i === 1 ? -.23 : .23))))

    const singing = name === 'trill'
    if (!singing && name !== 'shake') return
    fx.setAttribute('visibility', 'visible')
    const particles = singing ? notes : sparks
    particles.forEach((path, i) => {
      const age = frame - 2 - i * (singing ? 3 : 2)
      const visible = age >= 0 && age < 4
      path.setAttribute('opacity', visible ? [1, .95, .63, .28][age] : 0)
      if (!visible) return
      if (singing) {
        // Once released, each note floats independently of the beak.
        path.setAttribute('transform', `translate(${340+age*8} ${54-age*20}) rotate(${[8,-12,15][i]+age*4}) scale(${[.78,1,1.08,.88][age]})`)
      } else {
        const [sx,sy,dx,dy] = specks[i]
        path.setAttribute('transform', `translate(${sx+age*dx} ${sy+age*dy}) scale(${[.5,1,.75,.4][age]})`)
      }
    })
  }

  function reset() {
    clearTimeout(timer)
    timer = undefined
    pendingStep = false
    for (const el of [bird, head, eye, top, bottom, fx]) el.removeAttribute('transform')
    chest.setAttribute('d', breast())
    wing.forEach((path, i) => path.setAttribute('d', feathers[i](0)))
    fx.setAttribute('visibility', 'hidden')
    for (const path of [...notes, ...sparks]) {
      path.removeAttribute('transform')
      path.setAttribute('opacity', '0')
    }
    svg.removeAttribute('data-scene')
  }

  function play() {
    if (timer !== undefined || motion.matches || link.closest('[data-reduced-motion]')) return
    svg.setAttribute('data-inked', '')
    const name = next()
    svg.setAttribute('data-scene', name)
    let frame = 0
    function tick() {
      if (link.closest('[data-reduced-motion]')) return reset()
      if (frame === scenes[name].tilt.length) {
        const replay = pendingStep
        reset()
        if (replay) play()
        return
      }
      draw(name, frame++)
      timer = setTimeout(tick, 100)
    }
    tick()
  }
  function onStep() {
    if (timer !== undefined) pendingStep = true
    else play()
  }
  svg.addEventListener('stage-step', onStep)
  link.addEventListener('mouseenter', play)
  link.addEventListener('touchstart', play, {passive:true})
  link.addEventListener('click', play)
  motion.addEventListener('change', reset)
  return () => {
    svg.removeEventListener('stage-step', onStep)
    link.removeEventListener('mouseenter', play)
    link.removeEventListener('touchstart', play)
    link.removeEventListener('click', play)
    motion.removeEventListener('change', reset)
    reset()
  }
}
