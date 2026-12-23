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
      <g className="body-base"><path d={breast()}/></g>
      <g className="wing">
        {feathers.map((draw, i) => <g key={i} className={`feather-${i + 1}`}><path d={draw(0)}/></g>)}
      </g>
      <g className="head">
        <path d="M210 126C230 124 241 115 251 96C263 73 283 64 306 74L310 76L306 78C283 69 267 76 255 99Q241 127 210 126Z"/>
        <path d="M294 125C295 106 302 95 315 86L316 90C305 97 300 108 298 124Z"/>
        <path className="eye" d="M278 86Q289 91 297 81Q293 96 278 86Z"/>
        <g className="beak-top"><path d="M305 74L334 59L313 84L306 88Q309 81 316 74L306 78Z"/></g>
        <g className="beak-bottom"><path d="M306 88L337 80Q322 85 313 92L310 92Z"/></g>
      </g>
      <g className="fx-layer" visibility="hidden">
        <g className="trill">
          {[0, 1, 2].map(n => <path key={n} opacity="0" d="M0 -14Q9 -2 9 14Q18 -3 0 -14Z"/>)}
        </g>
        <g className="sparks">
          {[0, 1, 2, 3].map(n => <path key={n} opacity="0" d="M0 -12Q1 -1 9 0Q1 1 0 12Q-1 1 -9 0Q-1 -1 0 -12Z"/>)}
        </g>
      </g>
    </g>
  </svg>
}
