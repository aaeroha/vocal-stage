import {useEffect, useId, useRef} from 'react'
import {attachSongbird, breast, feathers} from '../songbird.js'

/** The still pose is also the prerendered mark when JavaScript is unavailable. */
export function Songbird() {
  const ref = useRef<SVGSVGElement>(null)
  const gold = useId()
  useEffect(() => attachSongbird(ref.current!), [])

  // The original drawing occupies 264 units. The outer square leaves room for
  // the wing sweep and the notes, without changing the layout of the link.
  return <svg ref={ref} className="brand-mark" viewBox="-20 -63 464 464"
    aria-hidden="true" focusable="false" width="48" height="48">
    <defs>
      <linearGradient id={gold} gradientUnits="userSpaceOnUse" x1="136" y1="66" x2="221" y2="291">
        <stop stopColor="#E6C99E"/>
        <stop offset="1" stopColor="#D8B47C"/>
      </linearGradient>
    </defs>
    <g className="bird" fill={`url(#${gold})`}>
      <g className="body-base"><path pathLength="1" d={breast()}/></g>
      <g className="wing">
        {feathers.map((draw, i) => <g key={i} className={`feather-${i + 1}`}><path pathLength="1" d={draw(0)}/></g>)}
      </g>
      <g className="head">
        <path pathLength="1" d="M210 126C230 124 241 115 251 96C263 73 283 64 306 74L310 76L306 78C283 69 267 76 255 99Q241 127 210 126Z"/>
        <path pathLength="1" d="M294 125C295 106 302 95 315 86L316 90C305 97 300 108 298 124Z"/>
        <path pathLength="1" className="eye" d="M278 86Q289 91 297 81Q293 96 278 86Z"/>
        <g className="beak-top"><path pathLength="1" d="M305 74L334 59L313 84L306 88Q309 81 316 74L306 78Z"/></g>
        <g className="beak-bottom"><path pathLength="1" d="M306 88L337 80Q322 85 313 92L310 92Z"/></g>
      </g>
      <g className="fx-layer" visibility="hidden">
        <g className="trill">
          {[0, 1, 2].map(n => <path key={n} opacity="0" d="M5 -33Q8 -25 16 -22Q27 -17 19 -3Q20 -14 10 -15V5C10 16 -13 21 -13 10C-13 3 -3 -1 5 1Z"/>)}
        </g>
        <g className="sparks">
          {[0, 1, 2, 3].map(n => <path key={n} opacity="0" d="M0 -12Q1 -1 9 0Q1 1 0 12Q-1 1 -9 0Q-1 -1 0 -12Z"/>)}
        </g>
      </g>
    </g>
  </svg>
}

// Pen trajectories in the local Great Vibes font, at a 100-unit em.
// The mask reveals the original glyphs, including their thin connecting strokes.
const script = [
  {label:'Валерия',width:311.4,guide:'M66 46C34 91 5 14 92 20C155 17 135 60 93 55C151 56 132 122 42 82C12 72 36 130 77 73L116 11 M133 92Q160 39 166 75L153 98L176 80L204 61L194 95L232 63L210 95L249 65L219 121L267 60L246 94L275 61L268 96L301 60L286 95L321 64L309 90L338 60L324 96L347 75'},
  {label:'Ерохина',width:284.2,guide:'M89 178C132 168 86 137 57 170Q43 190 79 194C19 191 6 258 82 235Q113 223 104 207 M122 198L96 262L144 197L116 240L173 199L147 239L207 200L167 240L185 202L193 237L224 196L202 239L241 196L224 241L260 194L239 235L276 198L259 237L309 194L278 238L308 209L297 238L319 214'},
]

export function BrandName(){
  const id=useId()
  return <span className="brand-script">{script.map(({label,width,guide},i)=>
    <svg key={label} width={width/100+'em'} height="1em" viewBox={`25 9 ${width} 100`} aria-hidden="true">
      <defs><mask id={id+i} maskUnits="userSpaceOnUse" x="0" y="-25" width="370" height="180">
        <path className="ink-path" transform={i?'translate(0 -140)':undefined} d={guide} pathLength="1" stroke="white" fill="none" strokeWidth="35" strokeLinecap="round" strokeLinejoin="round"/>
      </mask></defs>
      <text x="25" y="95" fontSize="100" fill="currentColor" mask={`url(#${id+i})`}>{label}</text>
    </svg>)}</span>
}

export function Inkwell(){
  return <svg className="reserve-pen" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round">
    <path d="M7.5 15C10 10 14 6 20 2M9.6 11.6C10 5 15.6 1.8 22 1.6L19.6 7L16 8.6L18.6 8.8C16.2 12.2 12.5 12.6 9.6 11.6Z"/>
    <path d="M4.5 15h6v2l2.2 2v3H2.3v-3l2.2-2zM4.5 17h6"/>
  </svg>
}
