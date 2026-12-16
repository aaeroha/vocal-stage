import test from 'node:test'
import assert from 'node:assert/strict'
import { createFrameLimiter, mobileBudget } from '../src/mobile.js'

test('Mobile rendering uses the smaller budget for limited devices and data saver', () => {
  const normal = mobileBudget({})
  assert.equal(normal.fps, 60)
  assert.equal(normal.dpr, 1.2)
  for (const device of [{deviceMemory:4}, {hardwareConcurrency:4}, {connection:{saveData:true}}]) {
    const low = mobileBudget(device)
    assert.equal(low.fps, 30)
    assert.equal(low.dpr, 1)
    assert.equal(low.samples, 0)
    assert.ok(low.steps < normal.steps && low.dust < normal.dust)
  }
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
