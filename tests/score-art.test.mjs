import test from 'node:test'
import assert from 'node:assert/strict'
import {scoreSvg,scoreStillSvg} from '../src/score-art.js'

test('the page turn keeps the ornamental marks attached to every pose',()=>{
  const poses=[...scoreSvg.matchAll(/<g class="sheet-frame" style="--pose:(\d+)">(.*?)<\/g>/g)]
  assert.equal(poses.length,14)
  for(const [,pose,markup] of poses){
    assert.equal((markup.match(/class="score-note"/g)||[]).length,8,`Missing decorative marks in pose ${pose}`)
    assert.match(markup,/class="score-rules"/)
  }
  assert.match(scoreSvg,/steps\(1,end\)/)
  assert.match(scoreSvg,/prefers-reduced-motion:no-preference/)
  assert.doesNotMatch(scoreStillSvg,/<g class="sheet-frame"/)
  assert.equal((scoreStillSvg.match(/class="score-note"/g)||[]).length,16)
})
