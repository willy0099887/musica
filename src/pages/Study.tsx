import { useEffect, useState } from 'react'
import {
  Bookmark,
  BookOpen,
  Check,
  Clock3,
  Search,
  ChevronRight,
  Headphones,
  GraduationCap,
  Lightbulb,
} from 'lucide-react'
import { lessons, modules, modById, lessonById, iso, answerPatch, type Lesson } from '../model'
import { useApp } from '../store'
import { Heading, LessonLine, Tabs, Progress, Empty } from '../ui'
import { shuffle } from '../music'

export const matches = (l: Lesson, q: string) =>
  [l.title, l.lead, l.formula, ...l.body, l.example, modById(l.module).name]
    .join(' ')
    .toLowerCase()
    .includes(q.trim().toLowerCase())
export function Courses({ id }: { id: string }) {
  const { s } = useApp(),
    [q, query] = useState(''),
    [filter, set] = useState('all')
  const mod = modules.find((m) => m.id === id)
  const items = lessons.filter(
    (l) =>
      (!mod || l.module === mod.id) &&
      matches(l, q) &&
      (filter === 'all' ||
        (filter === 'fav'
          ? s.bookmarks.includes(l.id)
          : filter === 'done'
            ? s.completed.includes(l.id)
            : !s.completed.includes(l.id))),
  )
  return (
    <>
      <Heading label="樂理課程" desc="8 大主題，每個主題各有 8 堂課。">
        <span className="soft">
          <GraduationCap size={18} />
          已完成 {s.completed.length} / 64 堂
        </span>
      </Heading>
      <div className="flex wrap filters">
        <label className="search-field grow">
          <Search size={18} />
          <input
            type="search"
            aria-label="搜尋課程"
            placeholder="搜尋音程、節奏、CAGED…"
            value={q}
            onChange={(e) => query(e.target.value)}
          />
        </label>
        <select
          aria-label="課程主題"
          value={mod?.id || ''}
          onChange={(e) => (location.hash = 'courses' + (e.target.value ? '/' + e.target.value : ''))}
        >
          <option value="">全部主題</option>
          {modules.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </select>
      </div>
      <Tabs
        active={filter}
        select={set}
        items={[
          ['all', '全部'],
          ['unfinished', '尚未完成'],
          ['done', '已完成'],
          ['fav', '已收藏'],
        ]}
      />
      {!items.length && <Empty>這裡還沒有符合的課程。請換個關鍵字或篩選條件。</Empty>}
      <div className={'course-grid ' + (mod ? 'one' : '')}>
        {modules.map((m) => {
          const ls = items.filter((l) => l.module === m.id),
            n = s.completed.filter((x) => x.startsWith(m.id + '-')).length
          return ls.length ? (
            <section className="panel module" key={m.id}>
              <div className="module-title">
                <div className="flex between">
                  <a href={'#courses/' + m.id}>
                    <h2>{m.name}</h2>
                  </a>
                  <span>{n} / 8</span>
                </div>
                <p>{m.desc}</p>
                <Progress n={n} max={8} />
              </div>
              {ls.map((l) => (
                <LessonLine key={l.id} l={l} small />
              ))}
            </section>
          ) : null
        })}
      </div>
    </>
  )
}
export function Quiz({ lesson, review = false }: { lesson: Lesson; review?: boolean }) {
  const { patch } = useApp(),
    [chosen, pick] = useState(''),
    [list] = useState(() => shuffle(lesson.quiz.options))
  const { answer, question } = lesson.quiz
  return (
    <div className="quiz-box">
      <h3>{question}</h3>
      <div className="choices">
        {list.map((o) => (
          <button
            disabled={!!chosen}
            className={chosen ? (o === answer ? 'yes' : o === chosen ? 'no' : '') : ''}
            key={o}
            onClick={() => {
              pick(o)
              patch((s) => answerPatch(s, o === answer, review ? 'review' : 'lesson', lesson.id))
            }}
          >
            {o}
          </button>
        ))}
      </div>
      {chosen && (
        <div role="status" className={chosen === answer ? 'good' : 'warn'}>
          {chosen === answer
            ? '答對了！' + (review ? '已移出錯題清單。' : '')
            : '正確答案是「' + answer + '」。已加入錯題複習。'}
        </div>
      )}
    </div>
  )
}
export function LessonPage({ id }: { id: string }) {
  const { s, patch, problem } = useApp(),
    l = lessonById(id)
  useEffect(() => {
    if (l)
      patch((prev) => ({
        lastLesson: l.id,
        visited: [l.id, ...prev.visited.filter((x) => x !== l.id)].slice(0, 20),
      }))
  }, [id])
  if (!l)
    return (
      <Empty>
        找不到這堂課。 <a href="#courses">回到課程</a>
      </Empty>
    )
  const mod = modById(l.module),
    idx = lessons.indexOf(l),
    fav = s.bookmarks.includes(l.id),
    done = s.completed.includes(l.id),
    completed = s.completed.filter((x) => x.startsWith(l.module + '-')).length
  const mark = () => {
    const dates = { ...s.completedDates }
    if (done) delete dates[l.id]
    else dates[l.id] = iso()
    patch({
      completed: done ? s.completed.filter((x) => x !== l.id) : [...s.completed, l.id],
      completedDates: dates,
    })
  }
  return (
    <>
      <div className="crumb">
        <a href="#courses">樂理課程</a>
        <ChevronRight />
        <a href={'#courses/' + mod.id}>{mod.name}</a>
        <ChevronRight />第 {l.index} 堂
      </div>
      <div className="reading">
        <article className="panel article">
          <div className="flex between">
            <span className="accent flex">
              <BookOpen size={18} />
              {mod.name}
            </span>
            <button
              className="plain"
              onClick={() =>
                patch({
                  bookmarks: fav ? s.bookmarks.filter((x) => x !== l.id) : [...s.bookmarks, l.id],
                })
              }
              aria-label={fav ? '取消收藏' : '收藏課程'}
              aria-pressed={fav}
            >
              <Bookmark fill={fav ? 'currentColor' : 'none'} />
            </button>
          </div>
          <h1>{l.title}</h1>
          <div className="meta">
            <Clock3 size={16} />
            {l.minutes} 分鐘
            <b />
            {mod.level}
          </div>
          <p className="lead">{l.lead}</p>
          {l.body.map((p) => (
            <p key={p}>{p}</p>
          ))}
          <div className="formula">{l.formula}</div>
          <h2>實際例子</h2>
          <p>{l.example}</p>
          <h2>換你練習</h2>
          <ol>
            {l.practice.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ol>
          <div className="flex wrap">
            <a className="btn" href={'#' + (l.module === 'guitar' ? 'guitar' : mod.tool)}>
              <Headphones size={17} />
              開啟練習工具
            </a>
            <a className="btn secondary" href="#ear">
              聽力與視譜
            </a>
          </div>
          <div className="tip">
            <Lightbulb size={20} />
            {l.caution}
          </div>
          <h2>隨堂小測驗</h2>
          <Quiz lesson={l} />
          <div className="flex wrap between lesson-nav">
            {idx > 0 ? <a href={'#lesson/' + lessons[idx - 1].id}>上一堂</a> : <span />}
            <button className={'btn ' + (done ? 'secondary' : '')} onClick={mark}>
              <Check size={17} />
              {done ? '已完成，取消標記' : '完成這堂課'}
            </button>
            <a href={idx < 63 ? '#lesson/' + lessons[idx + 1].id : '#courses'}>
              {idx < 63 ? '下一堂' : '所有課程'}
            </a>
          </div>
        </article>
        <aside className="study-side">
          <section className="panel pad">
            <h3>課程筆記</h3>
            <textarea
              maxLength={50000}
              rows={6}
              placeholder="寫下你的理解或練習方式…"
              aria-label="課程筆記"
              value={s.notes[l.id] || ''}
              onChange={(e) => patch({ notes: { ...s.notes, [l.id]: e.target.value } })}
            />
            <small>{problem ? '無法寫入，請先匯出備份。' : '自動儲存在此瀏覽器'}</small>
          </section>
          <section className="panel pad">
            <h3>{mod.name}</h3>
            <Progress n={completed} max={8} />
            {lessons
              .filter((x) => x.module === l.module)
              .map((x) => (
                <a
                  key={x.id}
                  className={'toc ' + (x.id === id ? 'accent' : '')}
                  href={'#lesson/' + x.id}
                >
                  {s.completed.includes(x.id) ? <Check size={15} /> : <span>{x.index}</span>}
                  {x.title}
                </a>
              ))}
          </section>
        </aside>
      </div>
    </>
  )
}
