// One low-latency mixer for previews, exercises and independent practice clocks.
let ctx: AudioContext | undefined,
  master: GainNode | undefined,
  level = 0.35
const sounding = new Set<OscillatorNode>()
const previews = new Set<OscillatorNode>()
const listeners = new Set<() => void>()

export function volume(v: number) {
  if (level === v) return
  level = v
  if (ctx && master) master.gain.setTargetAtTime(v, ctx.currentTime, 0.006)
}
export function onStop(fn: () => void) {
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
  }
}
export function stopPreviews() {
  for (const osc of previews) {
    osc.stop()
    sounding.delete(osc)
  }
  previews.clear()
}
export function stop() {
  for (const fn of [...listeners]) fn()
  for (const osc of sounding) osc.stop()
  sounding.clear()
  previews.clear()
}

function mixer() {
  if (ctx && ctx.state !== 'closed') return ctx
  const c = new AudioContext({ latencyHint: 'interactive' })
  const gain = c.createGain()
  gain.gain.value = level
  // Transparent at normal levels; round off peaks when several chords overlap.
  // No look-ahead compressor in the live key path.
  const limit = c.createWaveShaper()
  const curve = new Float32Array(2049)
  for (let i = 0; i < curve.length; i++) {
    const x = (i - 1024) / 1024
    curve[i] =
      Math.abs(x) <= 0.7 ? x : Math.sign(x) * (0.7 + 0.28 * Math.tanh((Math.abs(x) - 0.7) / 0.28))
  }
  limit.curve = curve
  gain.connect(limit)
  limit.connect(c.destination)
  master = gain
  ctx = c
  return c
}

function failed() {
  window.dispatchEvent(
    new CustomEvent('musica-message', { detail: '無法啟動音訊，請檢查聲音輸出設定。' }),
  )
}

// Pre-create on desktop, and unlock on the first user gesture on the web.
// Queue notes on the audio timeline immediately, even while resume is pending.
export function warm() {
  try {
    const c = mixer()
    if (c.state !== 'running') void c.resume().catch(failed)
    return c
  } catch {
    failed()
    return null
  }
}

function tone(
  c: AudioContext,
  n: number,
  t: number,
  d: number,
  g: number,
  click = false,
  group = previews,
) {
  const osc = c.createOscillator(),
    env = c.createGain()
  osc.frequency.value = 440 * 2 ** ((n - 69) / 12)
  osc.type = click ? 'sine' : 'triangle'
  env.gain.setValueAtTime(0, t)
  env.gain.linearRampToValueAtTime(g, t + (click ? 0.002 : 0.003))
  if (!click) env.gain.exponentialRampToValueAtTime(g * 0.14, t + d * 0.36)
  env.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.04)
  osc.connect(env)
  env.connect(master!)
  sounding.add(osc)
  group.add(osc)
  osc.onended = () => {
    group.delete(osc)
    sounding.delete(osc)
    osc.disconnect()
    env.disconnect()
  }
  osc.start(t)
  osc.stop(t + d + 0.06)
}

export function play(ns: number[], together = false, spacing = 0.4, drone?: number) {
  const c = warm()
  if (!c) return
  const t = c.currentTime
  ns.forEach((n, i) =>
    tone(c, n, t + (together ? 0 : spacing * i), together ? 2.3 : 1.2, together ? 0.17 : 0.32),
  )
  if (drone !== undefined) tone(c, drone, t, spacing * ns.length + 0.3, 0.13)
}

export type Step = {
  seconds: number
  accent?: boolean
  click?: boolean
  tap?: boolean
  notes?: number[]
  end?: boolean
}

// Each loop owns its scheduled voices, callbacks and stop action. A running loop
// never cancels a note preview, another tool, or an imported score.
export function clock(step: (index: number) => Step, paint: (i: number) => void, ended: () => void) {
  const c = warm()
  if (!c) return null
  const timers = new Set<number>(),
    group = new Set<OscillatorNode>()
  let i = 0,
    next = c.currentTime,
    active = true
  const off = onStop(cancel)
  function finish() {
    if (!active) return
    active = false
    off()
    for (const id of timers) window.clearTimeout(id)
    timers.clear()
    ended()
  }
  function cancel() {
    if (!active) return
    finish()
    for (const osc of group) {
      osc.stop()
      sounding.delete(osc)
    }
    group.clear()
  }
  function later(fn: () => void, ms: number) {
    const id = window.setTimeout(
      () => {
        timers.delete(id)
        if (active) fn()
      },
      Math.max(0, ms),
    )
    timers.add(id)
  }
  function schedule() {
    if (!c || !active) return
    const now = c.currentTime
    if (next < now - 0.045) next = now
    while (next < now + 0.09) {
      const idx = i++,
        s = step(idx),
        delta = (next - now) * 1000
      if (s.end) {
        later(finish, delta)
        return
      }
      if (s.click) tone(c, s.accent ? 92 : 84, next, 0.035, 0.48, true, group)
      if (s.tap) tone(c, 74, next + 0.001, 0.043, 0.4, true, group)
      s.notes?.forEach((n) => tone(c, n, next, s.seconds * 0.93, 0.16, false, group))
      if (idx === 0) paint(idx)
      else later(() => paint(idx), delta)
      next += Math.max(0.025, s.seconds)
    }
    later(schedule, 20)
  }
  schedule()
  return cancel
}
