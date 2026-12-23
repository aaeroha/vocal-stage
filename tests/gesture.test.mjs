import {test} from 'node:test'
import assert from 'node:assert/strict'
import {clampGesture,spring} from '../src/gesture.js'

test('Gesture preview cannot move beyond the first and last chapters',()=>{
  assert.equal(clampGesture(-120,0,6,90),0)
  assert.equal(clampGesture(120,5,6,90),0)
  assert.equal(clampGesture(-120,2,6,90),-90)
  assert.equal(clampGesture(120,2,6,90),90)
})

test('Gesture spring settles at its target without overshoot in either direction',()=>{
  for(const target of [-90,90]){
    let position=0,velocity=0
    for(let i=0;i<100;i++){
      ({position,velocity}=spring(position,velocity,target,16.67))
      assert.ok(Math.abs(position)<=Math.abs(target))
    }
    assert.equal(position,target);assert.equal(velocity,0)
    for(let i=0;i<150;i++)({position,velocity}=spring(position,velocity,0,16.67))
    assert.equal(position,0);assert.equal(velocity,0)
  }
})
