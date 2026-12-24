import curriculum from './data/curriculum.json' with { type: 'json' }
import catalog from './data/songs.json' with { type: 'json' }
import { meterInfo, roots, type Rhythm, type Progression } from './music.ts'
export const { modules, lessons } = curriculum
export type Lesson = (typeof lessons)[number]
export interface Pages {
  pages: string[]
  pageUnit?: string
  pageLabels?: string[]
  followId?: string
  notice?: string
}
export interface Song extends Pages {
  title: string
  type: string
  detail: string
  url?: string
  sourceName?: string
  collection?: string
  ordered?: Pages
  bars?: number[][][]
  performanceRoute?: string[]
  downloads?: { label: string; path: string; name: string }[]
}
export const songs: Song[] = catalog
export const key = 'musica-progress-v1'
export const keyFollow = 'musica-score-follow-'
export const meters = ['4/4', '3/4', '2/4', '5/4', '6/8', '9/8', '12/8']
export const lessonById = (id: string) => lessons.find((l) => l.id === id)
export const modById = (id: string) => modules.find((m) => m.id === id)!
export const iso = (d = new Date()) =>
  [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-')
export const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(v, max))
export type Answer = { date: string; correct: boolean; kind: string; lessonId?: string }
export interface State {
  schema: 1
  completed: string[]
  bookmarks: string[]
  notes: Record<string, string>
  dailyNotes: Record<string, string>
  sessions: { date: string; seconds: number }[]
  history: Answer[]
  mistakes: string[]
  completedDates: Record<string, string>
  lastLesson: string
  volume: number
  muted: boolean
  savedRhythm: Rhythm | null
  savedProgression: Progression | null
  favorites: number[]
  lastScore: number
  goal: number
  visited: string[]
  quizDeck: string[]
}
export const initial = (): State => ({
  schema: 1,
  completed: [],
  bookmarks: [],
  notes: {},
  dailyNotes: {},
  sessions: [],
  history: [],
  mistakes: [],
  completedDates: {},
  lastLesson: 'foundations-1',
  volume: 0.35,
  muted: false,
  savedRhythm: null,
  savedProgression: null,
  favorites: [],
  lastScore: 23,
  goal: 20,
  visited: [],
  quizDeck: [],
})
const validDay = (d: unknown): d is string =>
  typeof d === 'string' &&
  /^\d{4}-\d{2}-\d{2}$/.test(d) &&
  !isNaN(Date.parse(d)) &&
  new Date(d).toISOString().slice(0, 10) === d
const lessonId = (id: unknown): id is string => typeof id === 'string' && !!lessonById(id)
const validScore = (n: unknown): n is number =>
  typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= songs.length
const finite = (v: unknown, lo: number, hi: number, def: number) =>
  typeof v === 'number' && Number.isFinite(v) ? clamp(v, lo, hi) : def
export function normalize(value: unknown): State {
  if (!value || typeof value !== 'object' || (value as State).schema !== 1)
    throw new Error('請選擇音序匯出的 JSON 備份。')
  const raw = value as State,
    s = initial()
  for (const k of ['completed', 'bookmarks', 'mistakes', 'visited'] as const)
    if (Array.isArray(raw[k])) s[k] = [...new Set(raw[k].filter(lessonId))]
  for (const k of ['notes', 'dailyNotes', 'completedDates'] as const)
    for (const [a, b] of Object.entries(raw[k] || {})) {
      if (
        typeof b === 'string' &&
        (k === 'dailyNotes' ? validDay(a) : lessonId(a)) &&
        (k !== 'completedDates' || validDay(b))
      )
        s[k][a] = b.slice(0, 50000)
    }
  if (Array.isArray(raw.sessions))
    s.sessions = raw.sessions
      .filter(
        (x) =>
          x && validDay(x.date) && Number.isFinite(x.seconds) && x.seconds >= 0 && x.seconds <= 86400,
      )
      .slice(-10000)
      .map(({ date, seconds }) => ({ date, seconds }))
  if (Array.isArray(raw.history))
    s.history = raw.history
      .filter((h) => h && validDay(h.date) && typeof h.correct === 'boolean')
      .slice(-10000)
      .map((h) => ({
        correct: h.correct,
        date: h.date,
        kind: ['lesson', 'ear', 'reading', 'review'].includes(h.kind) ? h.kind : 'ear',
        ...(lessonId(h.lessonId) ? { lessonId: h.lessonId } : {}),
      }))
  if (lessonId(raw.lastLesson)) s.lastLesson = raw.lastLesson
  if (validScore(raw.lastScore)) s.lastScore = raw.lastScore
  if (Array.isArray(raw.favorites)) s.favorites = [...new Set(raw.favorites.filter(validScore))]
  s.goal = Math.round(finite(raw.goal, 1, 180, 20))
  s.volume = finite(raw.volume, 0, 0.7, 0.35)
  s.muted = raw.muted === true
  const r = raw.savedRhythm
  if (
    r &&
    meters.includes(r.meter) &&
    [1, 2, 3, 4].includes(r.sub) &&
    Array.isArray(r.pattern) &&
    r.pattern.every((v) => typeof v === 'boolean')
  ) {
    const info = meterInfo(r),
      len = info.beats * info.sub
    s.savedRhythm = {
      meter: r.meter,
      sub: r.sub,
      bpm: Math.round(finite(r.bpm, 30, 240, 66)),
      swing: finite(r.swing, 50, 75, 50),
      pattern: Array.from({ length: len }, (_, i) => !!r.pattern[i]),
      click: r.click !== false,
    }
  }
  const p = raw.savedProgression
  if (
    p &&
    roots.includes(p.root) &&
    ['major', 'minor'].includes(p.mode) &&
    Array.isArray(p.degrees) &&
    p.degrees.length === 4 &&
    p.degrees.every((n) => Number.isInteger(n) && n >= 0 && n <= 6)
  )
    s.savedProgression = {
      root: p.root,
      mode: p.mode,
      degrees: [...p.degrees],
      seventh: !!p.seventh,
      bpm: Math.round(finite(p.bpm, 40, 180, 80)),
      bars: p.bars === 2 ? 2 : 1,
      smooth: p.smooth !== false,
    }
  return s
}
export type Follow = { regions: number[][][]; bpm: number; beats: number }
export function cleanFollow(input: unknown, count: number): Follow | null {
  const s = input as Follow
  if (
    !s ||
    !Array.isArray(s.regions) ||
    s.regions.length > count ||
    !s.regions.every(
      (page) =>
        Array.isArray(page) &&
        page.length <= 500 &&
        page.every(
          (r) =>
            Array.isArray(r) &&
            r.length === 4 &&
            r.every((x) => typeof x === 'number' && Number.isFinite(x) && x >= 0 && x <= 1) &&
            r[2] > 0 &&
            r[3] > 0 &&
            r[0] + r[2] <= 1.001 &&
            r[1] + r[3] <= 1.001,
        ),
    )
  )
    return null
  return {
    regions: Array.from({ length: count }, (_, i) => s.regions[i] || []),
    bpm: Math.round(finite(s.bpm, 30, 240, 80)),
    beats: Math.round(finite(s.beats, 1, 12, 4)),
  }
}
export const followIds = Object.fromEntries(
  songs.flatMap((s, i) => [
    [String(i + 1), s.pages.length],
    ...(s.ordered ? [[s.ordered.followId!, s.ordered.pages.length]] : []),
  ]),
) as Record<string, number>
export function overview(s: State) {
  const days = new Set([
    ...s.sessions.map((x) => x.date),
    ...s.history.map((x) => x.date),
    ...Object.values(s.completedDates),
  ])
  const answers = s.history.filter((x) => ['ear', 'reading'].includes(x.kind))
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = new Date()
    d.setDate(d.getDate() - 6 + i)
    const date = iso(d)
    return {
      date,
      day: '日一二三四五六'[d.getDay()],
      minutes: Math.floor(
        s.sessions.filter((x) => x.date === date).reduce((sum, x) => sum + x.seconds, 0) / 60,
      ),
    }
  })
  return {
    days: days.size,
    week,
    minutes: Math.floor(s.sessions.reduce((sum, x) => sum + x.seconds, 0) / 60),
    accuracy: answers.length
      ? Math.round((100 * answers.filter((x) => x.correct).length) / answers.length) + '%'
      : '—',
    answers: answers.length,
  }
}
export function answerPatch(s: State, correct: boolean, kind: string, id?: string) {
  const mistakes = !id
    ? s.mistakes
    : correct
      ? s.mistakes.filter((x) => x !== id)
      : [...new Set([...s.mistakes, id])]
  return {
    history: [...s.history, { date: iso(), correct, kind, lessonId: id }].slice(-10000),
    mistakes,
  }
}
export function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob),
    a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 10000)
}
