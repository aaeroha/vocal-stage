import {test} from 'node:test'
import assert from 'node:assert/strict'
import {ignitionGate} from '../src/ignition.js'
test('camera waits for the first fully lit frame plus the hold',()=>{
  const gate=ignitionGate(220)
  gate.request(1)
  assert.equal(gate.advance(0,false),null)
  assert.equal(gate.advance(1500,false),null)
  assert.equal(gate.advance(1700,true),null)
  assert.equal(gate.advance(1919,false),null)
  assert.equal(gate.advance(1920,false),1)
  assert.equal(gate.active(),false)
})
test('retargeting, cancellation and reduced motion',()=>{
  const gate=ignitionGate()
  gate.request(1);gate.advance(0,true);gate.request(2)
  assert.equal(gate.advance(220,false),2)
  gate.request(4);gate.cancel();assert.equal(gate.advance(1000,true),null)
  gate.request(3);assert.equal(gate.take(),3);assert.equal(gate.active(),false)
})
