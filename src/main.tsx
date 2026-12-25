import { useEffect, useState, Component, Suspense, lazy, type ReactNode } from 'react'
import { desktop } from './platform'
import { createRoot } from 'react-dom/client'
import {
  House,
  BookOpen,
  LibraryBig,
  Guitar,
  AudioLines,
  Headphones,
  Piano,
  NotebookPen,
  Music2,
  Settings,
  History,
  Search,
  Menu,
  X,
  ChevronRight,
  SlidersHorizontal,
  Clock3,
  BookMarked,
  Mic,
  Layers3,
  LayoutGrid,
  type LucideIcon,
} from 'lucide-react'
import { Provider, useApp, duration } from './store'
import { lessons, songs, lessonById } from './model'
import { stop } from './audio'
import { Volume, Modal, Empty } from './ui'
import { Home, TimerWidget, Tools } from './pages/Home'
import { Courses, LessonPage, matches } from './pages/Study'
import { Lab } from './pages/Lab'
import { RhythmPage, Ear, Compose } from './pages/Practice'
import { Scores } from './pages/Scores'
import { Resources, Updates, Journal, Settings as Preferences } from './pages/Personal'
import { Tuner } from './pages/Tuner'
import './pwa'
import './style.css'

const DesktopControls = desktop ? lazy(() => import('./DesktopControls')) : null

type NavItem = [string, string, LucideIcon]
const groups: [string, NavItem[]][] = [
  [
    '',
    [
      ['home', '我的練習室', House],
      ['courses', '樂理課程', BookOpen],
      ['scores', '我的樂譜', LibraryBig],
      ['journal', '學習紀錄', NotebookPen],
    ],
  ],
  [
    '練習工具',
    [
      ['lab', '音階與和弦', Piano],
      ['guitar', '吉他指板', Guitar],
      ['rhythm', '節拍器', AudioLines],
      ['ear', '聽力與視譜', Headphones],
      ['compose', '和弦工作台', Layers3],
      ['tuner', '調音器', Mic],
    ],
  ],
  [
    '探索',
    [
      ['tools', '所有工具', LayoutGrid],
      ['resources', '延伸閱讀', BookMarked],
    ],
  ],
]
const nav = groups.flatMap((g) => g[1])
const more: NavItem[] = [
  ['settings', '偏好設定', Settings],
  ['updates', '更新紀錄', History],
  ['lab/circle', '五度圈', Piano],
  ['lab/chord', '和弦字典', Piano],
  ['ear/reading', '五線譜辨音', BookOpen],
  ['ear/review', '錯題複習', BookOpen],
  ['scores/import', '匯入樂譜', Music2],
]
function path() {
  const [page, slug = ''] = location.hash.slice(1).split('/')
  try {
    return [page || 'home', decodeURIComponent(slug)]
  } catch {
    return ['home', '']
  }
}
function route(page: string, id: string) {
  switch (page) {
    case 'home':
      return <Home />
    case 'courses':
      return <Courses id={id} />
    case 'lesson':
      return <LessonPage id={id} />
    case 'lab':
    case 'guitar':
      return <Lab tab={['chord', 'circle'].includes(id) ? id : 'scale'} guitar={page === 'guitar'} />
    case 'rhythm':
      return <RhythmPage />
    case 'ear':
      return (
        <Ear mode={['chord', 'seventh', 'reading', 'scale', 'review'].includes(id) ? id : 'interval'} />
      )
    case 'compose':
      return <Compose rootKey={id} />
    case 'scores':
      return <Scores id={id} />
    case 'tools':
      return <Tools />
    case 'tuner':
      return <Tuner />
    case 'journal':
      return <Journal />
    case 'resources':
      return <Resources />
    case 'settings':
      return <Preferences />
    case 'updates':
      return <Updates />
    default:
      return (
        <Empty>
          找不到這一頁。 <a href="#home">回到練習室</a>
        </Empty>
      )
  }
}
function Find({ close }: { close: () => void }) {
  const [q, set] = useState(''),
    term = q.trim().toLowerCase()
  const results = [
    ...[...nav, ...more].filter((x) => x[1].includes(term)).map((x) => [x[0], x[1], '功能']),
    ...lessons
      .filter((l) => matches(l, term))
      .sort((a, b) => Number(b.title.includes(term)) - Number(a.title.includes(term)))
      .map((l) => ['lesson/' + l.id, l.title, '課程']),
    ...songs
      .map((x, i) => ['scores/' + (i + 1), x.title, '樂譜'])
      .filter((x) => x[1].toLowerCase().includes(term)),
  ]
  return (
    <Modal title="全站搜尋" close={close}>
      <label className="search-field">
        <Search size={18} />
        <input
          type="search"
          aria-label="全站搜尋"
          placeholder="搜尋課程、樂譜或工具…"
          value={q}
          onChange={(e) => set(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.nativeEvent.isComposing && results.length) {
              location.hash = results[0][0]
              close()
            }
          }}
        />
      </label>
      <small>{term ? results.length + ' 個結果' : '快速前往'}</small>
      <div className="search-list">
        {results.map(([link, title, type]) => (
          <a key={link} href={'#' + link} onClick={close}>
            <small>{type}</small>
            <strong className="grow">{title}</strong>
            <ChevronRight size={16} />
          </a>
        ))}
      </div>
    </Modal>
  )
}
function Logo() {
  return (
    <a href="#home" className="logo" aria-label="音序 MUSICA 首頁">
      <AudioLines strokeWidth={3} size={33} />
      <b>MUSICA</b>
      <span>音序</span>
    </a>
  )
}
class Boundary extends Component<{ children: ReactNode }, { bad: boolean }> {
  state = { bad: false }
  static getDerivedStateFromError() {
    return { bad: true }
  }
  render() {
    return this.state.bad ? (
      <Empty>
        這頁未能載入。{' '}
        <button className="accent" onClick={() => location.reload()}>
          重新載入
        </button>{' '}
        或 <a href="#home">回到首頁</a>
      </Empty>
    ) : (
      this.props.children
    )
  }
}
function App() {
  const [[page, id], goto] = useState(path),
    [open, menu] = useState(false),
    [search, find] = useState(false),
    { time, problem } = useApp()
  const active = page === 'lesson' ? 'courses' : page
  const bottom: NavItem[] = [nav[0], nav[1], ['tools', '工具', LayoutGrid], nav[2], nav[3]]
  useEffect(() => {
    function navigate() {
      stop()
      goto(path())
      menu(false)
      find(false)
      window.scrollTo(0, 0)
    }
    function keys(e: KeyboardEvent) {
      if (e.key === 'Escape') menu(false)
      if (
        ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') ||
        (e.key === '/' && !(e.target as Element).matches('input,select,textarea,[contenteditable]'))
      ) {
        e.preventDefault()
        if (!document.querySelector('dialog[open]')) {
          menu(false)
          find(true)
        }
      }
    }
    addEventListener('hashchange', navigate)
    addEventListener('keydown', keys)
    return () => {
      removeEventListener('hashchange', navigate)
      removeEventListener('keydown', keys)
    }
  }, [])
  useEffect(() => {
    document.title =
      ((page === 'lesson'
        ? lessonById(id)?.title
        : page === 'scores' && +id
          ? songs[+id - 1]?.title
          : [...nav, ...more].find((n) => n[0] === page)?.[1]) || '樂理練習室') + '｜音序 MUSICA'
  }, [page, id])
  useEffect(() => {
    document.body.classList.toggle('opened', open)
  }, [open])
  return (
    <>
      {open && <button className="scrim" onClick={() => menu(false)} aria-label="關閉導覽" />}
      <aside
        className={'sidebar ' + (open ? 'open' : '')}
        onClick={(e) => {
          if ((e.target as Element).closest('a')) menu(false)
        }}
      >
        <div className="branding">
          <Logo />
          <button className="plain mobile" onClick={() => menu(false)} aria-label="收起導覽">
            <X size={20} />
          </button>
        </div>
        <nav aria-label="主導覽">
          {groups.map(([title, items]) => (
            <div className="nav-group" key={title}>
              {title && <div className="nav-title">{title}</div>}
              {items.map(([href, label, Icon]) => (
                <a key={href} href={'#' + href} aria-current={active === href ? 'page' : undefined}>
                  <Icon size={20} />
                  {label}
                </a>
              ))}
            </div>
          ))}
        </nav>
        <div className="side-tail">
          <TimerWidget />
          <a href="#settings" className="side-settings">
            <Settings size={19} />
            偏好設定<span>v3.0</span>
          </a>
        </div>
      </aside>
      <div className={desktop ? 'workspace windows-app' : 'workspace'}>
        <div className="topbar">
          <div className="top-in">
            <button
              className="plain mobile"
              aria-label="開啟導覽"
              aria-expanded={open}
              onClick={() => menu(true)}
            >
              <Menu size={23} />
            </button>
            <div className="mobile">
              <Logo />
            </div>
            <button className="trigger" aria-label="搜尋課程、樂譜或工具" onClick={() => find(true)}>
              <Search size={19} />
              <span>搜尋課程、樂譜或工具</span>
              <kbd>Ctrl K</kbd>
            </button>
            <div className="grow space" />
            {DesktopControls && (
              <Suspense fallback={null}>
                <DesktopControls route={page + '/' + id} />
              </Suspense>
            )}
            <Volume />
            <div className="divider" />
            <a className="plain desktop" href="#updates" aria-label="更新紀錄" title="更新紀錄">
              <History size={21} />
            </a>
            <a className="avatar" href="#settings" aria-label="偏好設定" title="偏好設定">
              <SlidersHorizontal size={19} />
            </a>
          </div>
        </div>
        <main>
          <div className="container">
            {problem && (
              <a className="warning" href="#settings">
                未能儲存學習資料，請前往設定備份。
              </a>
            )}
            <Boundary key={page + '/' + id}>{route(page, id)}</Boundary>
          </div>
        </main>
      </div>
      {time.running && page !== 'journal' && (
        <a className="floating-timer" href="#journal">
          <Clock3 size={15} />
          {duration(time.left)}
        </a>
      )}
      <nav className="mobile-nav" aria-label="手機捷徑">
        {bottom.map(([link, title, Icon]) => (
          <a
            href={'#' + link}
            key={link}
            aria-current={
              active === link ||
              (link === 'tools' &&
                ['lab', 'guitar', 'compose', 'tuner', 'ear', 'rhythm'].includes(page))
                ? 'page'
                : undefined
            }
          >
            <Icon size={21} />
            {title.replace('我的', '').replace('樂理', '').replace('學習', '')}
          </a>
        ))}
      </nav>
      {search && <Find close={() => find(false)} />}
    </>
  )
}
createRoot(document.getElementById('root')!).render(
  <Provider>
    <App />
  </Provider>,
)
