import defs from './data/definitions.json' with { type: 'json' }
export const { roots, names, intervals } = defs
export interface Formula {
  name: string
  intervals: number[]
  degrees: number[]
  formula: string
  symbol?: string
  desc?: string
}
export const chords: Record<string, Formula> = defs.chords,
  scales: Record<string, Formula> = defs.scales
export const mod = (n: number, m = 12) => ((n % m) + m) % m
export const pretty = (s: string) => s.replaceAll('#', '♯').replaceAll('b', '♭')
export const pitch = (s: string) =>
  [0, 2, 4, 5, 7, 9, 11]['CDEFGAB'.indexOf(s[0])] +
  [...s.slice(1)].reduce((v, x) => v + ('#♯'.includes(x) ? 1 : -1), 0)
export const pc = (s: string) => mod(pitch(s))
export const rootMidi = (s: string, o = 4) => 12 * (o + 1) + pitch(s)
export const noteName = (n: number) => pretty(names[mod(n)]) + (Math.floor(n / 12) - 1)
export function spell(root: string, step: number, degree: number) {
  const letter = 'CDEFGAB'[mod('CDEFGAB'.indexOf(root[0]) + degree - 1, 7)]
  const d = mod(pc(root) + step - pc(letter) + 6) - 6
  return letter + (d > 0 ? '#' : 'b').repeat(Math.abs(d))
}
export function notes(root: string, type: string, kind = 'scale') {
  const d = (kind === 'chord' ? chords : scales)[type]
  return d.intervals.map((v, i) => spell(root, v, d.degrees[i]))
}
export function midi(root: string, type: string, kind = 'scale', octave = 4, inv = 0) {
  const ns = (kind === 'chord' ? chords : scales)[type].intervals.map((v) => v + rootMidi(root, octave))
  for (let i = 0; i < inv; i++) {
    let low = ns.shift()!
    while (low <= ns.at(-1)!) low += 12
    ns.push(low)
  }
  return ns
}
export function diatonic(root: string, mode = 'major', seventh = false) {
  const scale = scales[mode],
    ns = notes(root, mode)
  return scale.intervals.map((v, i) => {
    const ints = (seventh ? [0, 2, 4, 6] : [0, 2, 4]).map(
      (k) => scale.intervals[(i + k) % 7] + 12 * Math.floor((i + k) / 7) - v,
    )
    const quality = Object.keys(chords).find((k) => chords[k].intervals.join() === ints.join())!
    return {
      root: ns[i],
      quality,
      symbol: ns[i] + chords[quality].symbol,
      midi: ints.map((n) => rootMidi(ns[i], 3) + n),
    }
  })
}
export interface Progression {
  root: string
  mode: string
  degrees: number[]
  seventh: boolean
  bpm: number
  bars: number
  smooth: boolean
}
export interface Rhythm {
  meter: string
  sub: number
  bpm: number
  swing: number
  pattern: boolean[]
  click: boolean
}
export function meterInfo(r: Rhythm) {
  const compound = r.meter.endsWith('/8')
  return { beats: parseInt(r.meter) / (compound ? 3 : 1), sub: compound ? 3 : r.sub, compound }
}
export function stepSeconds(r: Rhythm, i: number) {
  const { sub } = meterInfo(r)
  return (60 / r.bpm) * (sub === 2 ? (i % 2 ? 1 - r.swing / 100 : r.swing / 100) : 1 / sub)
}
export function voices(p: Progression) {
  const cs = diatonic(p.root, p.mode, p.seventh)
  const result: number[][] = []
  for (const d of p.degrees) {
    const base = cs[d].midi,
      prev = result.at(-1)
    let best = base,
      score = Infinity
    if (p.smooth && prev)
      for (let inv = 0; inv < base.length; inv++)
        for (const shift of [-12, 0, 12]) {
          const v = base.map((n, j) => n + (j < inv ? 12 : 0) + shift).sort((a, b) => a - b)
          if (v[0] < 43 || v.at(-1)! > 84) continue
          const cost = v.reduce((sum, n, j) => sum + Math.abs(n - prev[j]), 0)
          if (cost < score) {
            score = cost
            best = v
          }
        }
    result.push(best)
  }
  return result.map((v, i) => [36 + pc(cs[p.degrees[i]].root), ...v])
}
// Export the four user-selected voicings, including the chosen meter duration.
export function midiFile(p: Progression) {
  const ppq = 480,
    t: number[] = [],
    tempo = Math.round(60000000 / p.bpm)
  function write(delta: number, bytes: number[]) {
    const v = [delta & 127]
    while ((delta >>= 7)) v.unshift((delta & 127) | 128)
    t.push(...v, ...bytes)
  }
  write(0, [255, 81, 3, (tempo >> 16) & 255, (tempo >> 8) & 255, tempo & 255])
  write(0, [255, 88, 4, 4, 2, 24, 8])
  write(0, [192, 0])
  for (const ns of voices(p)) {
    ns.forEach((n) => write(0, [144, n, 76]))
    ns.forEach((n, i) => write(i ? 0 : ppq * 4 * p.bars, [128, n, 0]))
  }
  write(0, [255, 47, 0])
  const n = t.length
  return new Uint8Array([
    77,
    84,
    104,
    100,
    0,
    0,
    0,
    6,
    0,
    0,
    0,
    1,
    ppq >> 8,
    ppq & 255,
    77,
    84,
    114,
    107,
    (n >>> 24) & 255,
    (n >> 16) & 255,
    (n >> 8) & 255,
    n & 255,
    ...t,
  ])
}
export const shuffle = <T>(arr: T[]): T[] => {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
export function question(mode: string, advanced: boolean, direction: string) {
  const root = 48 + Math.floor(Math.random() * 18)
  let answer = '',
    options: string[] = [],
    pitches: number[] = [],
    together = false,
    info = '',
    step = 0
  if (mode === 'reading') {
    const steps = Array.from({ length: 15 }, (_, i) => i + (advanced ? 14 : 28))
    step = shuffle(steps)[0]
    const label = (x: number) => 'CDEFGAB'[x % 7] + Math.floor(x / 7)
    answer = label(step)
    options = steps.map(label)
    info = advanced ? '低音譜號' : '高音譜號'
    pitches = [rootMidi(answer[0], Math.floor(step / 7))]
  } else if (mode === 'interval') {
    const set = advanced ? Array.from({ length: 13 }, (_, i) => i) : [0, 3, 4, 5, 7, 12],
      n = shuffle(set)[0]
    answer = intervals[n]
    options = set.map((x) => intervals[x])
    pitches = [root, root + (direction === 'down' ? -n : n)]
    together = direction === 'both'
    info = n + ' 個半音'
  } else {
    const set =
      mode === 'chord'
        ? ['major', 'minor', 'dim', 'aug']
        : mode === 'seventh'
          ? ['maj7', 'min7', 'dom7', 'halfDim', 'dim7', 'minMaj7']
          : advanced
            ? ['major', 'minor', 'harmonic', 'melodic', 'dorian', 'phrygian', 'lydian', 'mixolydian']
            : ['major', 'minor', 'majorPent', 'minorPent']
    const dict = ['scale', 'review'].includes(mode) ? scales : chords,
      d = dict[shuffle(set)[0]]
    answer = d.name
    options = set.map((x) => dict[x].name)
    pitches = d.intervals.map((n) => n + root)
    together = mode !== 'scale'
    if (!together) pitches.push(root + 12)
    info = d.formula
  }
  return {
    answer,
    pitches,
    together,
    info,
    step,
    options: shuffle([answer, ...shuffle(options.filter((x) => x !== answer)).slice(0, 3)]),
  }
}
