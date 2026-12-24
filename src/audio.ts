// Shared Web Audio bus for notes, interval drills and the practice clock.
let ctx: AudioContext | undefined,
  master: GainNode | undefined,
  level = 0.35,
  token = 0
const sounding = new Set<OscillatorNode>()
const timers = new Set<number>()
const listeners = new Set<() => void>()
export function volume(v: number) {
  level = v
  if (ctx && master) master.gain.setTargetAtTime(v, ctx.currentTime, 0.015)
}
export function onStop(fn: () => void) {
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
  }
}
export function stop() {
  token++
  timers.forEach((id) => window.clearTimeout(id))
  timers.clear()
  for (const n of sounding)
    try {
      n.stop()
    } catch {
      /* finished */
    }
  sounding.clear()
  listeners.forEach((fn) => fn())
}
function later(fn: () => void, ms: number) {
  const id = window.setTimeout(
    () => {
      timers.delete(id)
      fn()
    },
    Math.max(0, ms),
  )
  timers.add(id)
}
async function start() {
  stop()
  const id = token
  try {
    if (!ctx) {
      ctx = new AudioContext()
      master = ctx.createGain()
      master.gain.value = level
      master.connect(ctx.destination)
    }
    if (ctx.state !== 'running') await ctx.resume()
    return id === token ? ctx : null
  } catch {
    window.dispatchEvent(
      new CustomEvent('musica-message', { detail: '無法啟動音訊，請檢查瀏覽器的聲音權限。' }),
    )
    return null
  }
}
function tone(n: number, t: number, d: number, g: number, click = false) {
  const c = ctx!,
    osc = c.createOscillator(),
    env = c.createGain()
  osc.frequency.value = 440 * 2 ** ((n - 69) / 12)
  osc.type = click ? 'sine' : 'triangle'
  env.gain.setValueAtTime(0, t)
  env.gain.linearRampToValueAtTime(g, t + (click ? 0.002 : 0.011))
  env.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.04)
  osc.connect(env)
  env.connect(master!)
  sounding.add(osc)
  osc.onended = () => {
    sounding.delete(osc)
    osc.disconnect()
    env.disconnect()
  }
  osc.start(t)
  osc.stop(t + d + 0.06)
}
export async function play(ns: number[], together = false, spacing = 0.4, drone?: number) {
  const c = await start()
  if (!c) return
  const t = c.currentTime + 0.035
  ns.forEach((n, i) =>
    tone(n, t + (together ? 0 : spacing * i), together ? 2.3 : 1.2, together ? 0.17 : 0.32),
  )
  if (drone !== undefined) tone(drone, t, spacing * ns.length + 0.3, 0.13)
}
export async function clock(
  step: (idx: number) => {
    seconds: number
    accent?: boolean
    click?: boolean
    tap?: boolean
    notes?: number[]
    end?: boolean
  },
  paint: (i: number) => void,
) {
  const c = await start()
  if (!c) return false
  const id = token
  let i = 0,
    next = c.currentTime + 0.075
  function schedule() {
    if (id !== token || !c) return
    if (next < c.currentTime - 0.12) next = c.currentTime + 0.02
    while (next < c.currentTime + 0.12) {
      const idx = i++,
        s = step(idx),
        delta = (next - c.currentTime) * 1000
      if (s.end) {
        later(stop, delta)
        return
      }
      if (s.click) tone(s.accent ? 92 : 84, next, 0.035, 0.48, true)
      if (s.tap) tone(74, next + 0.001, 0.043, 0.4, true)
      s.notes?.forEach((n) => tone(n, next, s.seconds * 0.93, 0.16))
      later(() => paint(idx), delta)
      next += Math.max(0.025, s.seconds)
    }
    later(schedule, 24)
  }
  schedule()
  return true
}
