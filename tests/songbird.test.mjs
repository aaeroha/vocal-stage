import test from 'node:test'
import assert from 'node:assert/strict'
import {createBag, scenes} from '../src/songbird.js'

test('each bag plays all five scenes once, with no repeats between bags', () => {
  const next = createBag()
  const names = Object.keys(scenes)
  assert.equal(names.length, 5)
  let last
  for (let i = 0; i < 50; i++) {
    const batch = names.map(() => next())
    assert.notEqual(batch[0], last)
    assert.deepEqual(new Set(batch), new Set(names))
    last = batch.at(-1)
  }
})

test('every track covers the entire scene and returns to the idle drawing', () => {
  for (const [name, scene] of Object.entries(scenes)) {
    const frames = scene.tilt.length
    assert.ok(frames >= 12 && frames <= 16)
    for (const [part, track] of Object.entries(scene)) {
      assert.equal(track.length, frames, name + '.' + part)
      assert.ok(track.every(Number.isFinite))
      assert.equal(track.at(-1), 0, name + '.' + part)
    }
  }
})
