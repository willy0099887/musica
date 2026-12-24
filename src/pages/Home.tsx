import {
  BookOpen,
  Bookmark,
  CalendarDays,
  ChevronRight,
  Clock3,
  Play,
  Pause,
  Timer,
  Music2,
  Headphones,
  LibraryBig,
} from 'lucide-react'
import { lessons, lessonById, modules, modById, overview, songs } from '../model'
import { useApp, duration } from '../store'
import { Heading, LinkMore, Progress } from '../ui'

export const quick = [
  ['rhythm', '節拍器', '速度與節奏', 'met'],
  ['guitar', '吉他指板', '音階與把位', 'gtr'],
  ['ear', '聽力訓練', '音程與和弦', 'ear'],
  ['lab/chord', '和弦字典', '琴鍵與組成音', 'key'],
]
export function Quick() {
  return (
    <div className="quick">
      {quick.map(([href, name, sub, art]) => (
        <a key={href} className={'quick-link ' + art} href={'#' + href}>
          <div>
            <strong>{name}</strong>
            <span>{sub}</span>
          </div>
          <div aria-hidden="true" className="instrument-art" />
        </a>
      ))}
    </div>
  )
}

export function SongTile({ id }: { id: number }) {
  const song = songs[id - 1],
    { s, patch } = useApp(),
    fav = s.favorites.includes(id),
    pg = song.ordered || song
  return (
    <div className="song-row">
      <a href={'#scores/' + id} className="row-link">
        <div className={'cover c' + (id % 5)}>
          <Music2 size={20} />
        </div>
        <div className="grow">
          <strong>{song.title}</strong>
          <small>
            {song.type} · {pg.pages.length} {pg.pageUnit || '頁'}
          </small>
        </div>
      </a>
      <button
        className="plain"
        aria-pressed={fav}
        title={fav ? '取消收藏' : '收藏樂譜'}
        aria-label={(fav ? '取消收藏' : '收藏') + song.title}
        onClick={() =>
          patch({ favorites: fav ? s.favorites.filter((v) => v !== id) : [...s.favorites, id] })
        }
      >
        <Bookmark size={18} fill={fav ? 'currentColor' : 'none'} />
      </button>
      <a className="plain" aria-label={'開啟' + song.title} href={'#scores/' + id}>
        <ChevronRight size={19} />
      </a>
    </div>
  )
}
export function Week() {
  const { s } = useApp(),
    { week } = overview(s),
    sum = week.reduce((a, x) => a + x.minutes, 0),
    max = Math.max(s.goal, ...week.map((x) => x.minutes))
  return (
    <>
      <div className="week-caption">
        <strong>{sum}</strong> 分鐘 <span>近 7 天</span>
      </div>
      <div className="week" aria-label="近七天專注時間">
        {week.map((x, i) => (
          <div key={x.date} title={x.date + '：' + x.minutes + ' 分鐘'}>
            <div className="bar">
              <i style={{ height: x.minutes ? Math.max(5, (x.minutes / max) * 100) + '%' : '0%' }} />
            </div>
            <span className={i === 6 ? 'accent' : ''}>{i === 6 ? '今天' : x.day}</span>
            <span className="sr">{x.minutes} 分鐘</span>
          </div>
        ))}
      </div>
    </>
  )
}
export function Home() {
  const { s, patch } = useApp()
  const next =
    (s.completed.includes(s.lastLesson)
      ? lessons.find((x) => !s.completed.includes(x.id))
      : lessonById(s.lastLesson)) || lessons[0]
  const mod = modById(next.module),
    saved = s.bookmarks.includes(next.id),
    seen = s.visited.length || s.completed.length || s.lastLesson !== lessons[0].id,
    all = s.completed.length === lessons.length
  const list = [...new Set([s.lastScore, ...s.favorites, 1, 9, 2])].slice(0, 3)
  const [day, weekday] = [
    new Date().toLocaleDateString('zh-TW', { month: 'long', day: 'numeric' }),
    new Date().toLocaleDateString('zh-TW', { weekday: 'long' }),
  ]
  return (
    <div className="home">
      <Heading label="我的練習室">
        <span className="date">
          <CalendarDays size={17} />
          {day}，{weekday}
        </span>
      </Heading>
      <section className="hero">
        <div className="hero-copy">
          <div className="hero-label">
            <BookOpen size={17} />
            {all ? '重溫課程' : seen ? '接續學習' : '今日課程'}
            <i />
            {mod.name}
          </div>
          <h2>{next.title}</h2>
          <div className="meta">
            <span>第 {next.index} / 8 堂</span>
            <b />
            <span>
              <Clock3 size={16} />
              {next.minutes} 分鐘
            </span>
            <b />
            {mod.level.split(' ')[0]}
          </div>
          <div className="flex hero-actions">
            <a className="btn" href={'#lesson/' + next.id}>
              <Play size={17} fill="currentColor" />
              {all ? '複習課程' : seen ? '繼續學習' : '開始學習'}
            </a>
            <button
              aria-label={saved ? '取消收藏課程' : '收藏課程'}
              title={saved ? '取消收藏課程' : '收藏課程'}
              className="round"
              aria-pressed={saved}
              onClick={() =>
                patch({
                  bookmarks: saved
                    ? s.bookmarks.filter((x) => x !== next.id)
                    : [...s.bookmarks, next.id],
                })
              }
            >
              <Bookmark size={20} fill={saved ? 'currentColor' : 'none'} />
            </button>
          </div>
        </div>
      </section>
      <div className="section-bar">
        <h2>快速練習</h2>
        <LinkMore href="#tools">所有工具</LinkMore>
      </div>
      <Quick />
      <div className="home-split">
        <section className="panel home-panel">
          <div className="section-bar">
            <h2>我的樂譜</h2>
            <LinkMore href="#scores">全部樂譜</LinkMore>
          </div>
          {list.map((id) => (
            <SongTile id={id} key={id} />
          ))}
        </section>
        <section className="panel home-panel">
          <div className="section-bar">
            <h2>練習時間</h2>
            <LinkMore href="#journal">查看紀錄</LinkMore>
          </div>
          <Week />
        </section>
      </div>
      <div className="section-bar">
        <h2>學習進度</h2>
        <LinkMore href="#courses">課程地圖</LinkMore>
      </div>
      <div className="panel pad">
        <div className="flex between">
          <div className="flex">
            <LibraryBig size={22} />
            <strong>全部課程</strong>
          </div>
          {s.completed.length} / {lessons.length} 堂
        </div>
        <Progress n={s.completed.length} max={lessons.length} />
        <div className="module-short">
          {modules.map((m) => (
            <a key={m.id} href={'#courses/' + m.id}>
              {m.name}
              <small>{s.completed.filter((x) => x.startsWith(m.id + '-')).length} / 8</small>
            </a>
          ))}
        </div>
      </div>
    </div>
  )
}
export function TimerWidget() {
  const { time } = useApp()
  return (
    <div className="mini-timer">
      <a href="#journal" className="flex">
        <Timer size={17} />
        專注計時
      </a>
      <div className="flex between">
        <strong>{duration(time.left)}</strong>
        <button
          className="round"
          onClick={time.toggle}
          aria-label={time.running ? '暫停計時' : '開始計時'}
        >
          {time.running ? (
            <Pause size={16} fill="currentColor" />
          ) : (
            <Play size={16} fill="currentColor" />
          )}
        </button>
      </div>
    </div>
  )
}
export function Tools() {
  return (
    <>
      <Heading label="練習工具" desc="依照今天的練習目標，選擇一個工具。" />
      <Quick />
      <div className="section-bar">
        <h2>探索更多</h2>
      </div>
      <div className="tools-list">
        {[
          ['lab', '音階探索', '15 種音階與調式，對照鋼琴鍵盤'],
          ['lab/circle', '五度圈', '比較調號、關係小調與調內和弦'],
          ['tuner', '調音器', '透過麥克風查看音名及音準偏差'],
          ['ear/reading', '五線譜辨音', '高音、低音譜號與加線練習'],
          ['compose', '和弦工作台', '編排和弦、調整轉位並匯出 MIDI'],
          ['scores/import', '電子樂譜', '匯入 Guitar Pro 或 MusicXML 分軌練習'],
          ['ear/review', '錯題複習', '重試尚未答對的樂理題目'],
          ['journal', '專注計時', '設定時間並記錄練習心得'],
        ].map(([id, t, d]) => (
          <a key={id} href={'#' + id} className="panel tool-item">
            <Headphones size={21} />
            <div className="grow">
              <strong>{t}</strong>
              <small>{d}</small>
            </div>
            <ChevronRight size={18} />
          </a>
        ))}
      </div>
    </>
  )
}
