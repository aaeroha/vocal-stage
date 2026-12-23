import {test} from 'node:test'
import assert from 'node:assert/strict'
import {startupGate} from '../src/startup.js'
import {chapterFromHash,frameForChapter,chapterIds} from '../src/stage-route.js'
test('startup retains only the latest intentional destination until released',()=>{
  const gate=startupGate()
  assert.equal(gate.request(1),false)
  gate.start()
  assert.ok(gate.active())
  assert.equal(gate.request(1),true)
  assert.equal(gate.request(1),true)
  assert.equal(gate.finish(),1)
  assert.equal(gate.active(),false)
  assert.equal(gate.finish(),null)
  assert.equal(gate.request(1),false)
})
test('startup releases without moving when there is no queued swipe',()=>{
  const gate=startupGate();gate.start()
  assert.equal(gate.finish(),null)
})
test('deep link maps directly to the exact scene and poster',()=>{
  for(const [index,id] of chapterIds.entries()){
    assert.equal(chapterFromHash('#'+id),index)
    assert.equal(frameForChapter(index,index>0),index===0?'1-dark':String(index+1))
  }
  assert.equal(chapterFromHash('#/interactive/anatomy'),-1)
  assert.equal(chapterFromHash(''),-1)
  assert.equal(frameForChapter(0,true),'1-lit')
})
