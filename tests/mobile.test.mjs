import test from 'node:test'
import assert from 'node:assert/strict'
import { createFrameLimiter, mobileBudget, scenePacer } from '../src/mobile.js'

test('Mobile rendering uses the smaller budget for limited devices and data saver', () => {
  const normal = mobileBudget({})
  assert.equal(normal.fps, 60)
  assert.equal(normal.dpr, 1.55)
  const tablet = mobileBudget({}, 768)
  assert.equal(tablet.dpr, 1.35)
  assert.ok(tablet.beamScale > normal.beamScale)
  for (const device of [{deviceMemory:4}, {hardwareConcurrency:4}, {connection:{saveData:true}}]) {
    const low = mobileBudget(device)
    assert.equal(low.fps, 30)
    assert.equal(low.dpr, 1.3)
    assert.equal(low.beamScale, .4)
    assert.equal(mobileBudget(device, 768).fps, 30)
    assert.ok(low.steps < normal.steps && low.dust < normal.dust)
  }
})

test('Rounded timestamps never produce 50 / 17 ms pairs on a 60 Hz phone', () => {
  for (const hz of [60, 90, 120]) {
    for (const fps of [30, 60]) {
      if (hz % fps) continue
      for (const phase of [0, .25, .5, .75]) {
        const due = createFrameLimiter()
        for (let i=0; i<10*hz; i++) {
          assert.equal(due(Math.floor(i*1000/hz+phase),fps), i%(hz/fps)===0)
        }
      }
    }
  }
})

test('Only sustained slow motion lowers the frame budget', () => {
  const budget=mobileBudget({})
  const draw=scenePacer(budget)
  for(let i=0;i<60;i++)draw(i*42,false,false)
  for(let i=0;i<60;i++)draw(3000+i*16.67,true,true)
  assert.equal(budget.fps,60)
  draw(4000,false,true)
  for(let i=0;i<35;i++)draw(5000+i*32,true,true)
  assert.equal(budget.fps,30)
  assert.ok(draw(6090,false,true))
})

test('A 90 Hz display settles on a two-refresh cadence', () => {
  const budget=mobileBudget({})
  const draw=scenePacer(budget)
  for(let i=0;i<36;i++)draw(i*1000/90,true,true)
  assert.equal(budget.fps,45)
})

test('Rendering cadence is independent of display refresh rate', () => {
  for (const hz of [60, 90, 120, 144]) {
    for (const fps of [12, 15, 24, 30, 60]) {
      const due = createFrameLimiter()
      let frames = 0
      for (let i = 0; i < hz; i++) if (due(i * 1000 / hz, fps)) frames++
      assert.equal(frames, fps, `${hz} Hz, ${fps} fps`)
    }
  }
})

test('A gesture or landing renders immediately and a pause never causes a burst', () => {
  const due = createFrameLimiter()
  assert.ok(due(0, 15))
  assert.ok(!due(8, 15))
  assert.ok(due(16, 60))
  assert.ok(due(17, 0))
  assert.ok(due(18, 15))
  assert.ok(due(2000, 15))
  assert.ok(!due(2008, 15))
})
