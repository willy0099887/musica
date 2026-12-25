import { test } from 'node:test'
import assert from 'node:assert/strict'
import { play, clock, stop, stopPreviews, volume } from '../src/audio.ts'

// Decouple the audio timeline from wall-clock / driver latency in headless CI.
let now = 5
const voices = [],
  timers = new Map(),
  changes = []
let seq = 0
globalThis.window = {
  setTimeout(fn, ms) {
    const id = ++seq
    timers.set(id, { at: now + ms / 1000, fn })
    return id
  },
  clearTimeout(id) {
    timers.delete(id)
  },
}
function advance(seconds) {
  const end = now + seconds
  while (timers.size) {
    const [id, t] = [...timers].sort((a, b) => a[1].at - b[1].at)[0]
    if (t.at > end) break
    now = t.at
    timers.delete(id)
    t.fn()
  }
  now = end
}
const node = { connect() {}, disconnect() {} }
globalThis.AudioContext = class {
  state = 'running'
  get currentTime() {
    return now
  }
  createGain() {
    return {
      ...node,
      gain: {
        setTargetAtTime(v) {
          changes.push(v)
        },
        setValueAtTime() {},
        linearRampToValueAtTime() {},
        exponentialRampToValueAtTime() {},
      },
    }
  }
  createWaveShaper() {
    return { ...node }
  }
  createOscillator() {
    const osc = {
      ...node,
      frequency: {},
      start(t) {
        this.at = t
      },
      stop(t) {
        this.until = t ?? now
      },
    }
    voices.push(osc)
    return osc
  }
}

test('快速連按立即起音，保留音階後續音、和弦尾音與全站靜音', () => {
  play([60, 62, 64], false, 0.4)
  const [first, , last] = voices
  assert.equal(first.at, now)
  const tail = first.until
  advance(0.02)
  play([60, 64, 67], true)
  assert.equal(first.until, tail)
  assert.ok(last.at > now && last.until > last.at)
  assert.ok(voices.slice(-3).every((v) => v.at === now && v.until > now + 2))
  volume(0)
  volume(0.25)
  assert.deepEqual(changes, [0, 0.25])
  stop()
  assert.ok(voices.every((v) => v.until <= now))
})
test('節拍器、和弦與試聽可獨立停止；總停止清除待播音符和計時器', () => {
  let a = 0,
    b = 0
  const tick = clock(
    () => ({ seconds: 0.1, click: true }),
    () => a++,
    () => {},
  )
  clock(
    () => ({ seconds: 0.2, notes: [60, 64, 67] }),
    () => b++,
    () => {},
  )
  assert.deepEqual([a, b], [1, 1])
  play([65, 67])
  stopPreviews()
  assert.equal(voices.at(-1).until, now)
  assert.ok(voices.at(-3).until > now)
  advance(0.25)
  assert.deepEqual([a, b], [3, 2])
  tick()
  advance(0.22)
  assert.deepEqual([a, b], [3, 3])
  stop()
  advance(1)
  assert.equal(timers.size, 0)
  assert.deepEqual([a, b], [3, 3])
})
test('跟拍自然結束不會切掉獨立單音或其他循環', () => {
  let ended = 0,
    beat = 0
  clock(
    (i) => ({ seconds: 0.1, click: true, end: i === 2 }),
    () => {},
    () => ended++,
  )
  clock(
    () => ({ seconds: 0.12, tap: true }),
    () => beat++,
    () => {},
  )
  play([60])
  const note = voices.at(-1)
  advance(0.45)
  assert.equal(ended, 1)
  assert.equal(beat, 4)
  assert.ok(note.until > now)
  stop()
})
