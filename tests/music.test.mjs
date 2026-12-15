import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { VOICE_TEST_CONTENT } from '../src/tools/test-data.js'
import { compileSongScore } from '../src/tools/score.js'
import { createPitchDetector, summarizePitch } from '../src/tools/pitch.js'
import { noteToFreq } from '../src/tools/sampler.js'
import { INSTRUMENTS, PIANO_KEYS_LOW, PIANO_KEYS_HIGH, WARMUP_PATTERNS_LOW, WARMUP_PATTERNS_HIGH } from '../src/tools/piano-data.js'

const expected = {"kalinka": [108, 24], "valenki": [91, 32], "oy-moroz": [88, 25], "vo-pole-bereza": [80, 33], "soldatushki": [84, 19], "cherny-voron": [122, 15]}

for (const song of VOICE_TEST_CONTENT.songs) {
  test(song.title, () => {
    const normal = compileSongScore(song,1)
    const lower = compileSongScore(song,.5)
    assert.deepEqual([song.sections[0].bpm, normal.events.filter(e => e.freq).length], expected[song.id])
    let elapsed = 0, index = 0, last = -1
    for (const section of song.sections) {
      for (const step of section.notes) {
        const event = normal.events[index], down = lower.events[index++]
        assert.equal(event.startSec, elapsed)
        assert.equal(down.startSec, elapsed)
        elapsed += (60 / section.bpm) * step.duration
        if (step.note == null) {
          assert.equal(event.freq, null)
          assert.equal(event.visualIdx, -1)
        } else {
          assert.ok(event.freq > 0)
          assert.equal(down.freq, event.freq / 2)
          if (step.syllable) {
            assert.equal(normal.visualSyllables[event.visualIdx].text, step.syllable.trimEnd())
            last = event.visualIdx
          } else assert.equal(event.visualIdx, last)
        }
      }
    }
    assert.equal(elapsed, normal.totalDurationSec)
  })
}

test('Both registers can play every exercise', () => {
  for (const [keys, patterns] of [[PIANO_KEYS_HIGH,WARMUP_PATTERNS_HIGH],[PIANO_KEYS_LOW,WARMUP_PATTERNS_LOW]]) {
    assert.equal(patterns.length, 15)
    for (const key of keys) assert.ok(Math.abs(key.freq - noteToFreq(key.note)) < .01)
    for (const name of patterns.flat()) assert.ok(keys.some(key => key.note === name))
  }
  for (const {id} of INSTRUMENTS) {
    for (const name of ['F2','A2','Db3','F3','A3','Db4','F4','A4','C5']) {
      assert.ok(existsSync(new URL('../media/instruments/' + id + '/' + name + '.mp3', import.meta.url)))
    }
  }
})

test('Range excludes silence and transient notes at common microphone rates', () => {
  for (const rate of [44100,48000]) {
    const detect = createPitchDetector(rate,4096)
    assert.equal(detect(new Float32Array(4096)), null)
    const tone = hz => detect(Float32Array.from({length:4096}, (_, i) => .23 * Math.sin(i*2*Math.PI*hz/rate)))
    const readings = [220,220,220,220,220,220,880,330,330,330,330,330,330].map((hz, i) => ({ms:70*i, hz:tone(hz)}))
    assert.equal(summarizePitch(readings.slice(0,3)), null)
    const range = summarizePitch(readings)
    assert.equal(Math.round(range.low),220)
    assert.equal(Math.round(range.high),330)
  }
})
