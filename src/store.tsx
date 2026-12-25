import { createContext, useContext, useEffect, useState, useRef, type ReactNode } from 'react'
import { initial, iso, key, normalize, type State } from './model'
import * as audio from './audio'
import { desktop } from './platform'
type Write = Partial<State> | ((s: State) => Partial<State>)
type Timer = { left: number; running: boolean; toggle: () => void; reset: (m: number) => void }
type API = {
  s: State
  patch: (p: Write) => void
  restore: (v: State) => void
  tell: (x: string) => void
  time: Timer
  problem: boolean
}
const Context = createContext<API>(null!)
export const useApp = () => useContext(Context)
export const duration = (n: number) =>
  String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0')
function load() {
  try {
    const value = localStorage.getItem(key)
    if (!value) return { s: initial(), locked: false }
    const s = normalize(JSON.parse(value))
    if (!localStorage.getItem('musica-before-v3'))
      try {
        localStorage.setItem('musica-before-v3', value)
      } catch {
        /* the original is untouched */
      }
    return { s, locked: false }
  } catch {
    return { s: initial(), locked: true }
  }
}
export function Provider({ children }: { children: ReactNode }) {
  const [first] = useState(load),
    [s, set] = useState(first.s),
    current = useRef(s),
    locked = useRef(first.locked)
  const [problem, setProblem] = useState(first.locked),
    [msg, setMsg] = useState(''),
    msgId = useRef(0)
  function tell(x: string) {
    setMsg(x)
    clearTimeout(msgId.current)
    msgId.current = window.setTimeout(() => setMsg(''), 3500)
  }
  function patch(v: Write) {
    const next = { ...current.current, ...(typeof v === 'function' ? v(current.current) : v) }
    current.current = next
    set(next)
    audio.volume(next.muted ? 0 : next.volume)
    if (!locked.current)
      try {
        localStorage.setItem(key, JSON.stringify(next))
        setProblem(false)
      } catch {
        setProblem(true)
      }
  }
  const [left, setLeft] = useState(first.s.goal * 60),
    [running, setRunning] = useState(false)
  const timer = useRef({ start: 0, end: 0, id: 0 })
  function pause() {
    const t = timer.current
    if (!t.start) return
    clearInterval(t.id)
    const elapsed = Math.max(0, Math.round((Math.min(Date.now(), t.end) - t.start) / 1000))
    t.start = 0
    setRunning(false)
    setLeft(Math.max(0, Math.ceil((t.end - Date.now()) / 1000)))
    if (elapsed)
      patch((prev) => ({
        sessions: [...prev.sessions, { date: iso(), seconds: elapsed }].slice(-10000),
      }))
  }
  function toggle() {
    if (timer.current.start) {
      pause()
      return
    }
    const n = left || current.current.goal * 60,
      t = timer.current
    setLeft(n)
    setRunning(true)
    t.start = Date.now()
    t.end = t.start + n * 1000
    t.id = window.setInterval(() => {
      const q = Math.ceil((t.end - Date.now()) / 1000)
      if (q <= 0) {
        pause()
        tell('練習完成，時間已記入日誌。')
      } else setLeft(q)
    }, 250)
  }
  function reset(m: number) {
    pause()
    setLeft(m * 60)
  }
  function restore(next: State) {
    pause()
    locked.current = false
    patch(next)
    setLeft(next.goal * 60)
  }
  useEffect(() => {
    audio.volume(s.muted ? 0 : s.volume)
    if (desktop) audio.warm()
    const unlock = () => {
      audio.warm()
      removeEventListener('pointerdown', unlock, true)
      removeEventListener('keydown', unlock, true)
    }
    const exit = () => {
      pause()
      audio.stop()
    }
    const message = (e: Event) => tell((e as CustomEvent).detail)
    const keydown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !document.querySelector('dialog[open]')) audio.stop()
    }
    const sync = (e: StorageEvent) => {
      if (e.key === key && e.newValue) {
        try {
          const n = normalize(JSON.parse(e.newValue))
          current.current = n
          set(n)
          audio.volume(n.muted ? 0 : n.volume)
        } catch {
          setProblem(true)
        }
      }
    }
    addEventListener('storage', sync)
    addEventListener('pagehide', exit)
    addEventListener('musica-closing', exit)
    addEventListener('pointerdown', unlock, true)
    addEventListener('keydown', unlock, true)
    addEventListener('musica-message', message)
    addEventListener('keydown', keydown)
    return () => {
      removeEventListener('storage', sync)
      removeEventListener('pagehide', exit)
      removeEventListener('musica-closing', exit)
      removeEventListener('pointerdown', unlock, true)
      removeEventListener('keydown', unlock, true)
      removeEventListener('musica-message', message)
      removeEventListener('keydown', keydown)
    }
  }, [])
  return (
    <Context.Provider
      value={{ s, patch, restore, tell, time: { left, running, toggle, reset }, problem }}
    >
      {children}
      <div role="status" aria-live="polite" className={'toast ' + (msg ? 'show' : '')}>
        {msg}
      </div>
    </Context.Provider>
  )
}
