// Small, self-contained illustration. The marks on the paper are decorative
// isolated musical symbols, with no clef, meter or playable score.
// The same SVG is used by the initial HTML, React and the instrument frames.
const FRAME_COUNT=20
const FPS=12
const n=value=>Math.round(value*10)/10
const xy=p=>p.map(n).join(' ')
const line=(points,close=false)=>points.map((p,i)=>(i?'L':'M')+xy(p)).join(' ')+(close?'Z':'')
const sample=(fn,steps=12)=>Array.from({length:steps+1},(_,i)=>fn(i/steps))
const rad=degrees=>degrees*Math.PI/180

// Project a flexible sheet. The upper corner overtakes the lower one, and
// the surface curls through the turn rather than rotating a flat rectangle.
function sheet(degrees){
  const theta=rad(degrees), lift=Math.sin(theta)
  return (u,v)=>{
    const bend=theta+.38*lift*(.5-v)*u
    const width=79+9*v
    return [
      111-5*v + width*u*Math.cos(bend)+11*lift*Math.sin(Math.PI*u),
      53+74*v -(7+3*v)*u-8*Math.sin(Math.PI*u)
        -lift*(37+8*(1-v))*u-5*lift*Math.sin(Math.PI*u)
    ]
  }
}
function paper(map){
  const outline=[
    ...sample(u=>map(u,0)),
    ...sample(v=>map(1,v),8).slice(1),
    ...sample(u=>map(1-u,1)).slice(1),
    ...sample(v=>map(0,1-v),8).slice(1)
  ]
  return '<path class="score-paper" d="'+line(outline,true)+'"/>'
}
function symbols(map,back){
  // Two groups of ruled lines, and ornamental note-heads with stems.
  const paths=[]
  const marks=[]
  for(const band of [.125,.535]){
    for(let i=0;i<5;i++){
      const v=band+i*.047
      paths.push(line(sample(t=>map(.13+.73*t,v),10)))
    }
    for(const [u,v,flag] of [[.23,.17,false],[.43,.30,true],[.64,.24,false],[.79,.335,true]]){
      // Mirror individual glyphs on the reverse face so that their stems
      // and flags are upright when the sheet lands on the left.
      const center=band+v-.10, dir=back?-1:1
      const ellipse=sample(t=>map(u+dir*(.035*Math.cos(t*2*Math.PI)+.009*Math.sin(t*2*Math.PI)),center+.022*Math.sin(t*2*Math.PI)),12)
      const stemU=u+dir*.031
      const stemTop=center-.105
      marks.push('<path class="score-note" d="'+line(ellipse,true)+'"/>')
      marks.push('<path class="score-stem" d="'+line([map(stemU,center),map(stemU,stemTop)])+'"/>')
      if(flag){
        const [a,b,c]=[map(stemU,stemTop),map(stemU+dir*.047,stemTop+.016),map(stemU+dir*.066,stemTop+.055)]
        marks.push('<path class="score-stem" d="M'+xy(a)+'Q'+xy(b)+' '+xy(c)+'"/>')
      }
    }
  }
  return '<path class="score-rules" d="'+paths.join(' ')+'"/>'+marks.join('')
}
const front=sheet(0),back=sheet(180)
const poses=[5,14,30,51,74,96,118,140,159,173,183,176,181,180]
const frames=poses.map((angle,index)=>{
  const map=sheet(angle),frame=index+3
  const spark=index>=4&&index<=8
    ?'<path class="score-spark" d="M'+(191+index*2)+' '+(29-index*2)+' l0 7 m-3.5 -3.5h7"/>':''
  return '<g class="sheet-frame" style="--pose:'+frame+'">'+paper(map)+symbols(map,angle>90)+spark+'</g>'
}).join('')

export const scoreSvg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 224 254" aria-hidden="true">'+
  '<style>'+
  '.score-ink{fill:none;stroke:#E5C391;stroke-width:1.55;stroke-linecap:round;stroke-linejoin:round}'+
  '.score-paper{fill:#120A08;stroke-width:1.55}'+
  '.score-rules{stroke-width:.7;opacity:.81}.score-note{fill:#E5C391;stroke:none}.score-stem{stroke-width:1.05}'+
  '.score-spark{stroke-width:1;opacity:.76}.sheet-frame{opacity:0}'+
  '@keyframes score-page{0%{opacity:1}'+(100/FRAME_COUNT)+'%,100%{opacity:0}}'+
  '@keyframes score-boil{0%,50%,100%{transform:translate(0,0)}25%{transform:translate(.5px,-.32px)}75%{transform:translate(-.38px,.3px)}}'+
  '@media(prefers-reduced-motion:no-preference){.sheet-frame{animation:score-page '+(FRAME_COUNT/FPS)+'s steps(1,end) infinite;animation-delay:calc(var(--pose)*'+(1/FPS)+'s)}.score-paperwork{animation:score-boil .333333s steps(1,end) infinite}}'+
  '</style>'+
  '<g class="score-ink">'+
  // Stable music stand: open rest, telescopic column and three feet.
  '<path d="M24 120 200 116 211 128 206 136 19 140 10 131Z" fill="#120A08"/>'+
  '<path d="M13 131 103 134 209 128M22 137l82-2 100-1" stroke-width=".8" opacity=".8"/>'+
  '<path d="M96 137q10 8 21 0l-6 7h-8Z" fill="#120A08"/>'+
  '<path d="M104 144v30m6-30v30M102 175h10v9h-10zM104 184v30m6-30v30" fill="#120A08"/>'+
  '<path d="M105.8 146v25M106 187v24M102 179h-7" stroke-width=".8"/>'+
  '<circle cx="92" cy="179" r="3" fill="#120A08"/>'+
  '<path d="M101 212q6-3 12 0l3 8q-8 5-18 0Z" fill="#120A08"/>'+
  '<path d="M102 219 52 237q-5 2-8-1t4-5l48-17M113 219l49 15q6 2 4 5t-7 0l-49-15M106 222 94 245q-2 4-6 3t-2-5l12-23" fill="#120A08"/>'+
  '<path d="M49 234 95 218M160 237l-45-15M91 245l11-22" stroke-width=".8" opacity=".65"/>'+
  '<g class="score-paperwork">'+
  '<path d="M32 43 23 43 11 124 105 132 207 124 195 42 189 42" fill="#120A08" stroke-width="1.8"/>'+
  '<path d="M17 121 105 130l95-9M19 124l86 9 98-10" stroke-width=".75" opacity=".8"/>'+
  paper(back)+symbols(back,true)+paper(front)+symbols(front,false)+
  '<path d="M111 53Q107 90 106 127" stroke-width="1.8"/>'+frames+
  '</g></g></svg>'

export const scoreImage='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(scoreSvg)
export const scoreStillSvg=scoreSvg.replace(frames,'').replace('</style>','.score-paperwork{animation:none!important}</style>')
export const scoreStillImage='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(scoreStillSvg)
