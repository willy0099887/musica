import { useEffect, useRef, type ReactNode } from 'react'
import { Check, Bookmark, Volume2, VolumeX, Clock3, X, ChevronRight } from 'lucide-react'
import { type Lesson, modById } from './model'
import { useApp } from './store'
export const pad = (n: number) => String(n).padStart(2, '0')
export function Volume() {
  const { s, patch } = useApp(),
    value = Math.round((s.volume / 0.7) * 100)
  return (
    <div className="volume">
      <button
        type="button"
        className="plain"
        onClick={() => patch({ muted: !s.muted })}
        title={s.muted ? '取消靜音' : '靜音'}
        aria-label={s.muted ? '取消靜音' : '靜音'}
        aria-pressed={s.muted}
      >
        {s.muted || !value ? <VolumeX /> : <Volume2 />}
      </button>
      <input
        type="range"
        aria-label="全站音量"
        min={0}
        max={100}
        value={value}
        style={{
          background:
            'linear-gradient(to right, var(--purple) ' + (s.muted ? 0 : value) + '%,var(--track) 0)',
        }}
        onChange={(e) => patch({ volume: +e.target.value * 0.007, muted: false })}
      />
      <span>{s.muted ? '靜音' : value + '%'}</span>
    </div>
  )
}
export function Modal({
  title,
  children,
  close,
}: {
  title: string
  children: ReactNode
  close: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    el.querySelector('input')?.focus()
    return () => el.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="dialog-in">
        <div className="flex between">
          <h2>{title}</h2>
          <button className="plain" aria-label="關閉" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
export function Heading({
  label,
  desc,
  children,
}: {
  label: string
  desc?: string
  children?: ReactNode
}) {
  return (
    <header className="heading">
      <div>
        <h1>{label}</h1>
        {desc && <p>{desc}</p>}
      </div>
      {children}
    </header>
  )
}
export function LessonLine({ l, small = false }: { l: Lesson; small?: boolean }) {
  const { s, patch } = useApp(),
    done = s.completed.includes(l.id),
    fav = s.bookmarks.includes(l.id)
  return (
    <div className="lesson-line">
      <a href={'#lesson/' + l.id}>
        <span className={'step-num ' + (done ? 'done' : '')}>
          {done ? <Check size={18} /> : pad(l.index)}
        </span>
        <div className="grow">
          <strong>{l.title}</strong>
          {!small && <small>{modById(l.module).name}</small>}
        </div>
        <span className="length">
          <Clock3 size={14} />
          {l.minutes} 分鐘
        </span>
      </a>
      <button
        aria-label={(fav ? '取消收藏' : '收藏') + l.title}
        aria-pressed={fav}
        className="plain"
        onClick={() =>
          patch({ bookmarks: fav ? s.bookmarks.filter((x) => x !== l.id) : [...s.bookmarks, l.id] })
        }
      >
        <Bookmark size={18} fill={fav ? 'currentColor' : 'none'} />
      </button>
    </div>
  )
}
export function LinkMore({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a className="more" href={href}>
      {children}
      <ChevronRight size={16} />
    </a>
  )
}
export function Tabs({
  items,
  active,
  select,
}: {
  items: string[][]
  active: string
  select?: (id: string) => void
}) {
  return (
    <div className="tabs">
      {items.map(([id, name]) =>
        select ? (
          <button
            className={id === active ? 'selected' : ''}
            aria-pressed={id === active}
            key={id}
            onClick={() => select(id)}
          >
            {name}
          </button>
        ) : (
          <a key={id} className={id === active ? 'selected' : ''} href={'#' + id}>
            {name}
          </a>
        ),
      )}
    </div>
  )
}
export function Progress({ n, max }: { n: number; max: number }) {
  return (
    <div
      className="progress"
      role="progressbar"
      aria-label="完成進度"
      aria-valuenow={n}
      aria-valuemax={max}
    >
      <i style={{ width: Math.min(100, (n / max) * 100) + '%' }} />
    </div>
  )
}
export function Empty({ children }: { children: ReactNode }) {
  return <div className="empty">{children}</div>
}
export function Counter({
  value,
  onChange,
  min,
  max,
  label,
}: {
  value: number
  onChange: (n: number) => void
  min: number
  max: number
  label: string
}) {
  return (
    <input
      aria-label={label}
      type="number"
      key={value}
      min={min}
      max={max}
      defaultValue={value}
      onKeyDown={(e) => {
        if (e.key === 'Enter') e.currentTarget.blur()
      }}
      onBlur={(e) => {
        const num = e.target.value ? Math.min(max, Math.max(min, Math.round(+e.target.value))) : value
        e.target.value = String(num)
        onChange(num)
      }}
    />
  )
}
