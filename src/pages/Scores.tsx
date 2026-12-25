import { lazy, Suspense, useEffect, useState, useRef, type MouseEvent } from 'react'
import {
  Search,
  Upload,
  Download,
  Trash2,
  ZoomIn,
  ZoomOut,
  ChevronLeft,
  ChevronRight,
  Play,
  Pause,
  SquareDashed,
  Undo2,
  ExternalLink,
  FileMusic,
} from 'lucide-react'
import { songs, keyFollow, cleanFollow, clamp, type Song, type Pages, type Follow } from '../model'
import { useApp } from '../store'
import { library, addScore, removeScore, type LocalScore } from '../files'
import { strike, useClock } from '../playback'
import { Heading, Tabs, Counter, Empty, Modal } from '../ui'
import { SongTile } from './Home'

const Digital = lazy(() => import('./Digital'))
function LocalViewer({ row }: { row: LocalScore }) {
  const [url, set] = useState('')
  useEffect(() => {
    const u = URL.createObjectURL(row.file)
    set(u)
    return () => URL.revokeObjectURL(u)
  }, [row])
  const pdf = /\.pdf$/i.test(row.name),
    image = /\.(png|webp|jpe?g)$/i.test(row.name)
  return (
    <>
      <div className="crumb">
        <a href="#scores/import">我的匯入</a>
        <ChevronRight />
        本機樂譜
      </div>
      <Heading label={row.name}>
        <a className="btn secondary" href={url} download={row.name}>
          <Download size={17} />
          下載原檔
        </a>
      </Heading>
      {pdf ? (
        <>
          <p>若無法預覽 PDF，請下載原檔閱讀。</p>
          <iframe className="pdf" title={row.name} src={url} />
        </>
      ) : image ? (
        <img className="local-img" alt={row.name} src={url} />
      ) : (
        <Suspense fallback={<Empty>載入讀譜工具…</Empty>}>
          <Digital file={row.file} />
        </Suspense>
      )}
    </>
  )
}
function Local({ id }: { id: string }) {
  const [files, set] = useState<LocalScore[] | null>(null),
    [del, ask] = useState<LocalScore | null>(null),
    { tell } = useApp()
  useEffect(() => {
    library().then(set)
  }, [])
  const row = files?.find((x) => x.id === id)
  if (id !== 'import')
    return row ? (
      <LocalViewer row={row} />
    ) : (
      <Empty>
        {files ? '此裝置中找不到這份譜。' : '讀取中…'} <a href="#scores/import">我的匯入</a>
      </Empty>
    )
  async function upload(file?: File) {
    if (!file) return
    try {
      const { score, stored } = await addScore(file)
      if (!stored) tell('無法永久儲存，本次只能暫時開啟。')
      location.hash = 'scores/' + score.id
    } catch (e) {
      tell((e as Error).message)
    }
  }
  return (
    <>
      <section className="panel pad import-box">
        <FileMusic size={35} />
        <h2>在此裝置加入樂譜</h2>
        <p>Guitar Pro、MusicXML 支援分軌試聽與循環。PDF、PNG、JPG、WebP 可直接閱讀。</p>
        <label className="btn">
          <Upload size={18} />
          選擇樂譜檔案
          <input
            className="sr"
            type="file"
            accept=".gp,.gp3,.gp4,.gp5,.gpx,.musicxml,.mxl,.xml,.pdf,.png,.jpg,.jpeg,.webp"
            onChange={(e) => void upload(e.target.files?.[0])}
          />
        </label>
        <small>每份最多 50 MB。只儲存在此裝置，請另外保留原始檔。</small>
      </section>
      {!!files?.length && (
        <div className="panel pad mt">
          {files.map((f) => (
            <div className="song-row" key={f.id}>
              <a href={'#scores/' + f.id} className="row-link">
                <FileMusic size={20} />
                <div className="grow">
                  <strong>{f.name}</strong>
                  <small>{new Date(f.created).toLocaleDateString('zh-TW')}</small>
                </div>
              </a>
              <button className="plain" aria-label={'移除 ' + f.name} onClick={() => ask(f)}>
                <Trash2 size={18} />
              </button>
            </div>
          ))}
        </div>
      )}
      {del && (
        <Modal title="從此裝置移除？" close={() => ask(null)}>
          <p>{del.name}</p>
          <div className="flex wrap">
            <button className="btn secondary" onClick={() => ask(null)}>
              取消
            </button>
            <button
              className="btn"
              onClick={async () => {
                try {
                  await removeScore(del.id)
                  window.dispatchEvent(new CustomEvent('musica-score-removed', { detail: del.id }))
                  set(await library())
                  ask(null)
                } catch {
                  tell('移除失敗，請重試。')
                }
              }}
            >
              移除檔案
            </button>
          </div>
        </Modal>
      )}
    </>
  )
}
export function Scores({ id }: { id: string }) {
  const { s } = useApp(),
    [q, query] = useState(''),
    [filter, pick] = useState('all')
  const n = Number(id),
    song = songs[n - 1]
  if (song) return <Score id={n} song={song} />
  if (id.startsWith('local-')) return <Local id={id} />
  const list = songs
    .map((x, i) => ({ ...x, n: i + 1 }))
    .filter(
      (x) =>
        [x.title, x.type, x.detail].join(' ').toLowerCase().includes(q.toLowerCase().trim()) &&
        (filter === 'all' ||
          (filter === 'fav' && s.favorites.includes(x.n)) ||
          (filter === 'mine' && x.collection === 'mine') ||
          (filter === 'library' && x.collection !== 'mine') ||
          x.type === filter),
    )
  return (
    <>
      <Heading label="我的樂譜" desc="從收藏的曲目開始，或匯入自己的電子譜。">
        {id !== 'import' && (
          <a className="btn" href="#scores/import">
            <Upload size={17} />
            匯入樂譜
          </a>
        )}
      </Heading>
      <Tabs
        active={id === 'import' ? 'scores/import' : 'scores'}
        items={[
          ['scores', '樂譜庫 · ' + songs.length],
          ['scores/import', '我的匯入'],
        ]}
      />
      {id === 'import' ? (
        <Local id={id} />
      ) : (
        <>
          <div className="flex wrap filters">
            <label className="search-field grow">
              <Search size={18} />
              <input
                type="search"
                placeholder="搜尋曲名、樂器或調弦…"
                aria-label="搜尋樂譜"
                value={q}
                onChange={(e) => query(e.target.value)}
              />
            </label>
            <select aria-label="樂譜分類" value={filter} onChange={(e) => pick(e.target.value)}>
              <option value="all">全部樂譜</option>
              <option value="fav">已收藏</option>
              <option value="mine">我的照片譜</option>
              <option value="library">原有曲庫</option>
              {[...new Set(songs.map((x) => x.type))].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </div>
          {list.length ? (
            <div className="score-grid">
              {list
                .sort((a, b) => Number(b.n === s.lastScore) - Number(a.n === s.lastScore))
                .map((x) => (
                  <SongTile id={x.n} key={x.n} />
                ))}
            </div>
          ) : (
            <Empty>尚無符合的樂譜。</Empty>
          )}
        </>
      )}
    </>
  )
}
function Score({ id, song }: { id: number; song: Song }) {
  const { patch } = useApp(),
    [ordered, order] = useState(!!song.ordered),
    pages = (ordered ? song.ordered : song)!
  useEffect(() => patch({ lastScore: id }), [id])
  const follow = pages.followId || String(id)
  return (
    <>
      <div className="crumb">
        <a href="#scores">我的樂譜</a>
        <ChevronRight />
        {song.type}
      </div>
      <Heading label={song.title} desc={song.detail}>
        {song.url && (
          <a className="btn secondary" href={song.url} rel="noopener noreferrer" target="_blank">
            <ExternalLink size={16} />
            {song.sourceName || '原始來源'}
          </a>
        )}
      </Heading>
      {song.ordered && (
        <Tabs
          active={ordered ? 'ordered' : 'photos'}
          items={[
            ['ordered', '依頁碼閱讀'],
            ['photos', '原始跨頁照片'],
          ]}
          select={(x) => {
            order(x === 'ordered')
          }}
        />
      )}
      {pages.notice && (
        <div className="panel pad notice">
          <p>{pages.notice}</p>
          <details>
            <summary>演奏順序與參考檔</summary>
            {song.performanceRoute?.map((t) => (
              <p key={t}>{t}</p>
            ))}
            <div className="flex wrap">
              {song.downloads?.map((d) => (
                <a className="more" download={d.name} href={d.path} key={d.name}>
                  <Download size={16} />
                  {d.label}
                </a>
              ))}
            </div>
          </details>
        </div>
      )}
      <FollowView key={follow} pg={pages} follow={follow} song={song} />
    </>
  )
}

function FollowView({ pg, song, follow }: { pg: Pages; song: Song; follow: string }) {
  const { tell } = useApp(),
    key = keyFollow + follow
  const [data, set] = useState<Follow>(() => {
    try {
      const x = cleanFollow(JSON.parse(localStorage.getItem(key) || 'null'), pg.pages.length)
      if (x) return x
    } catch {
      /* use built-in regions */
    }
    return {
      regions: pg === song && song.bars ? structuredClone(song.bars) : pg.pages.map(() => []),
      bpm: 80,
      beats: 4,
    }
  })
  const [page, turn] = useState(0),
    [zoom, scale] = useState(100),
    [editing, edit] = useState(false),
    [corner, mark] = useState<number[] | null>(null),
    [idx, seek] = useState(0),
    { pos: pulse, start: run, stop, visible } = useClock('跟拍 · ' + song.title),
    live = useRef(data)
  const { regions, bpm, beats } = data,
    all = regions.flatMap((rows, p) => rows.map((r, i) => ({ p, i, r }))),
    offset = regions.slice(0, page).flat().length
  const label = pg.pageLabels?.[page] || '第 ' + (page + 1) + ' 頁',
    active = useRef<HTMLButtonElement>(null)
  const playing = pulse >= 0
  function update(v: Partial<Follow>) {
    if (v.regions) stop()
    const next = { ...data, ...v }
    live.current = next
    set(next)
    try {
      localStorage.setItem(key, JSON.stringify(next))
    } catch {
      tell('跟譜標記無法儲存，請檢查可用儲存空間。')
    }
  }
  function go(p: number) {
    stop()
    turn(p)
    mark(null)
    seek(regions.slice(0, p).flat().length)
  }
  useEffect(() => {
    if (!visible) return
    function key(e: KeyboardEvent) {
      if (
        (e.target as Element).matches('input,select,textarea') ||
        document.querySelector('dialog[open]')
      )
        return
      if (e.altKey || e.ctrlKey) return
      if (e.key === 'ArrowLeft' && page > 0) go(page - 1)
      if (e.key === 'ArrowRight' && page < pg.pages.length - 1) go(page + 1)
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [page, regions, visible, playing])
  useEffect(() => {
    if (visible && playing) active.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [idx, playing, visible])
  function toggle() {
    if (playing) return stop()
    const start = idx >= all.length ? 0 : idx
    edit(false)
    mark(null)
    let measure = start,
      beat = 0
    const steps = new Map<number, [number, number]>()
    run(
      (i) => {
        if (measure >= all.length) return { seconds: 0, end: true }
        const { beats, bpm } = live.current
        steps.set(i, [measure, beat])
        const accent = beat === 0
        if (++beat >= beats) {
          measure++
          beat = 0
        }
        return { seconds: 60 / bpm, click: true, accent }
      },
      (i) => {
        const [n, pulse] = steps.get(i)!
        steps.delete(i)
        turn(all[n].p)
        seek(n)
        return pulse
      },
    )
  }
  function change(rows: number[][]) {
    const next = regions.map((x, i) => (i === page ? rows : x))
    update({ regions: next })
    seek(offset + Math.max(0, rows.length - 1))
    mark(null)
  }
  function draw(e: MouseEvent<HTMLDivElement>) {
    if (!editing) return
    const box = e.currentTarget.getBoundingClientRect(),
      x = clamp((e.clientX - box.left) / box.width, 0, 1),
      y = clamp((e.clientY - box.top) / box.height, 0, 1)
    if (!corner) {
      mark([x, y])
      return
    }
    const [a, b] = corner,
      w = Math.abs(x - a),
      h = Math.abs(y - b)
    if (w < 0.008 || h < 0.005) {
      mark(null)
      return
    }
    change([...regions[page], [Math.min(a, x), Math.min(b, y), w, h]])
  }
  return (
    <>
      <div className="panel pad follow">
        <div className="flex wrap">
          <button className="btn" disabled={!all.length} {...strike(toggle)}>
            {playing ? <Pause size={16} /> : <Play size={16} />}
            {playing ? '暫停' : '開始跟拍'}
          </button>
          <label className="flex">
            BPM{' '}
            <Counter
              label="跟拍速度"
              min={30}
              max={240}
              value={bpm}
              onChange={(bpm) => update({ bpm })}
            />
          </label>
          <label className="flex">
            每小節{' '}
            <Counter
              label="每小節拍數"
              min={1}
              max={12}
              value={beats}
              onChange={(beats) => update({ beats })}
            />{' '}
            拍
          </label>
          <button
            className="chip"
            aria-pressed={editing}
            onClick={() => {
              stop()
              edit(!editing)
              mark(null)
            }}
          >
            <SquareDashed size={17} />
            {editing ? '完成標記' : '標記小節'}
          </button>
          {editing && (
            <button
              className="chip"
              disabled={!regions[page].length && !corner}
              onClick={() => (corner ? mark(null) : change(regions[page].slice(0, -1)))}
            >
              <Undo2 size={16} />
              復原上一筆
            </button>
          )}
          {!editing && all.length > 0 && (
            <button
              className="chip"
              onClick={() => {
                stop()
                turn(all[0].p)
                seek(0)
              }}
            >
              回到開頭
            </button>
          )}
        </div>
        <p className="hint">
          {editing
            ? corner
              ? '再點對角，完成小節框。'
              : '按演奏順序點選小節左上角與右下角。'
            : all.length
              ? '第 ' +
                (idx >= all.length ? 1 : idx + 1) +
                ' / ' +
                all.length +
                ' 小節 · 第 ' +
                (Math.max(0, pulse) + 1) +
                ' 拍。點選小節可更換起點。'
              : '還沒有小節框，請先標記要跟拍的範圍。'}{' '}
          跟拍只提供節拍提示。
        </p>
      </div>
      <div className="pager flex between wrap">
        <div className="flex">
          <button className="round" aria-label="上一頁" disabled={!page} onClick={() => go(page - 1)}>
            <ChevronLeft size={19} />
          </button>
          <select aria-label="選擇樂譜頁面" value={page} onChange={(e) => go(+e.target.value)}>
            {pg.pages.map((x, i) => (
              <option key={x} value={i}>
                {pg.pageLabels?.[i] || '第 ' + (i + 1) + ' 頁'} · {i + 1}/{pg.pages.length}
              </option>
            ))}
          </select>
          <button
            className="round"
            aria-label="下一頁"
            disabled={page === pg.pages.length - 1}
            onClick={() => go(page + 1)}
          >
            <ChevronRight size={19} />
          </button>
        </div>
        <div className="flex">
          <button
            className="plain"
            aria-label="縮小"
            disabled={zoom <= 70}
            onClick={() => scale(zoom - 15)}
          >
            <ZoomOut size={19} />
          </button>
          <button onClick={() => scale(100)} title="回到原始大小">
            {zoom}%
          </button>
          <button
            className="plain"
            aria-label="放大"
            disabled={zoom >= 295}
            onClick={() => scale(zoom + 15)}
          >
            <ZoomIn size={19} />
          </button>
        </div>
      </div>
      <div className="scroll sheet">
        <div
          className={'score-stage ' + (editing ? 'edit' : '')}
          style={{ width: zoom + '%' }}
          onClick={draw}
        >
          <img
            src={pg.pages[page]}
            alt={song.title + ' ' + label}
            draggable={false}
            onLoad={() => {
              if (visible && playing)
                active.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
            }}
          />
          {regions[page].map(([x, y, w, h], i) => (
            <button
              key={i}
              aria-label={'第 ' + (offset + i + 1) + ' 小節'}
              ref={idx === i + offset ? active : null}
              className={idx === i + offset ? 'current' : ''}
              onClick={() => {
                if (!editing) {
                  stop()
                  seek(i + offset)
                }
              }}
              style={{
                left: x * 100 + '%',
                top: y * 100 + '%',
                width: w * 100 + '%',
                height: h * 100 + '%',
              }}
            >
              {editing ? i + offset + 1 : null}
            </button>
          ))}
          {corner && <i style={{ left: corner[0] * 100 + '%', top: corner[1] * 100 + '%' }} />}
        </div>
      </div>
    </>
  )
}
