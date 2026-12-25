import { useRef, useState } from 'react'
import {
  Headphones,
  Play,
  Square,
  Minus,
  Plus,
  Save,
  Download,
  RefreshCw,
  AudioLines,
} from 'lucide-react'
import { play } from '../audio'
import { strike, useClock } from '../playback'
import { answerPatch, clamp, lessonById, meters } from '../model'
import { saveAs as download } from '../platform'
import {
  diatonic,
  meterInfo,
  midiFile,
  pretty,
  question,
  roots,
  stepSeconds,
  voices,
  type Rhythm,
  type Progression,
} from '../music'
import { useApp } from '../store'
import { Heading, Counter, Tabs, Empty } from '../ui'
import { Quiz } from './Study'
import { Roots } from './Lab'

export function RhythmPage() {
  const { s, patch, tell } = useApp(),
    { pos, start, stop } = useClock('節拍器')
  const [r, set] = useState<Rhythm>(
    s.savedRhythm || {
      bpm: 66,
      meter: '4/4',
      sub: 4,
      pattern: Array.from({ length: 16 }, (_, i) => i % 4 === 0),
      swing: 50,
      click: true,
    },
  )
  const current = useRef(r)
  const taps = useRef<number[]>([]),
    { compound, beats, sub } = meterInfo(r),
    steps = r.pattern.length
  function change(v: Partial<Rhythm>, preset = '') {
    const next = { ...r, ...v },
      m = meterInfo(next)
    if (next.pattern.length !== m.beats * m.sub || preset)
      next.pattern = Array.from({ length: m.beats * m.sub }, (_, i) =>
        preset === 'all'
          ? true
          : preset === 'clear'
            ? false
            : preset === 'off'
              ? i % 2 === 1
              : preset === 'dot'
                ? [0, 3].includes(i % 4)
                : i % m.sub === 0,
      )
    current.current = next
    set(next)
  }
  function tempo(n: number) {
    change({ bpm: clamp(Math.round(n), 30, 240) })
  }
  function tap() {
    const t = performance.now()
    if (t - taps.current.at(-1)! > 2200) taps.current = []
    taps.current = [...taps.current, t].slice(-7)
    if (taps.current.length > 1) tempo((60000 * (taps.current.length - 1)) / (t - taps.current[0]))
    else tell('再點幾下，依你的拍速計算 BPM。')
  }
  function toggle() {
    if (pos >= 0) {
      stop()
      return
    }
    start(
      (i) => {
        const v = current.current,
          { sub } = meterInfo(v),
          n = i % v.pattern.length
        return {
          seconds: stepSeconds(v, n),
          click: v.click && n % sub === 0,
          accent: n === 0,
          tap: v.pattern[n],
        }
      },
      (i) => i % current.current.pattern.length,
    )
  }
  return (
    <>
      <Heading label="節拍器" desc="調整拍速與細分，點選方格決定起音位置。">
        <button
          className="btn secondary"
          onClick={() => {
            patch({ savedRhythm: r })
            tell('已記住這組節奏設定。')
          }}
        >
          <Save size={17} />
          儲存節奏
        </button>
      </Heading>
      <div className="rhythm-layout">
        <div className="panel tempo pad">
          <small>{compound ? '附點四分音符' : '四分音符'}</small>
          <div className="tempo-dial">
            <button className="round" onClick={() => tempo(r.bpm - 1)} aria-label="降低速度">
              <Minus size={18} />
            </button>
            <div>
              <Counter value={r.bpm} onChange={tempo} min={30} max={240} label="速度 BPM" />
              <small>BPM</small>
            </div>
            <button className="round" onClick={() => tempo(r.bpm + 1)} aria-label="提高速度">
              <Plus size={18} />
            </button>
          </div>
          <input
            type="range"
            min={30}
            max={240}
            value={r.bpm}
            aria-label="調整速度"
            onChange={(e) => tempo(+e.target.value)}
          />
          <div className="light-row">
            {Array.from({ length: beats }, (_, i) => (
              <span key={i} className={i === Math.floor(pos / sub) ? 'on' : ''}>
                {i + 1}
              </span>
            ))}
          </div>
          <button className="btn" {...strike(toggle)}>
            {pos >= 0 ? <Square size={17} /> : <Play size={17} fill="currentColor" />}
            {pos >= 0 ? '停止練習' : '開始練習'}
          </button>
          <button className="btn secondary" {...strike(tap)}>
            點擊測速 TAP
          </button>
        </div>
        <section className="panel pad">
          <h2>節奏編輯</h2>
          <div className="fields mt">
            <label>
              拍號
              <select value={r.meter} onChange={(e) => change({ meter: e.target.value }, 'beat')}>
                {meters.map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
            </label>
            <label>
              每拍細分
              <select
                disabled={compound}
                value={sub}
                onChange={(e) => change({ sub: +e.target.value }, 'beat')}
              >
                {[1, 2, 3, 4].map((n) => (
                  <option value={n} key={n}>
                    {n} 等分
                  </option>
                ))}
              </select>
            </label>
            <label className="check">
              <input
                type="checkbox"
                checked={r.click}
                onChange={(e) => change({ click: e.target.checked })}
              />
              大拍提示
            </label>
          </div>
          <div
            className="rhythm-grid"
            style={{
              gridTemplateColumns:
                'repeat(' + Math.min(steps, sub * (beats === 3 && sub <= 2 ? 3 : 2)) + ',1fr)',
            }}
          >
            {r.pattern.map((hit, i) => (
              <button
                key={i}
                aria-label={'第 ' + (Math.floor(i / sub) + 1) + ' 拍第 ' + ((i % sub) + 1) + ' 格'}
                aria-pressed={hit}
                className={(hit ? 'hit ' : '') + (i === pos ? 'playing' : '')}
                onClick={() => change({ pattern: r.pattern.map((x, j) => (i === j ? !x : x)) })}
              >
                {i % sub === 0
                  ? Math.floor(i / sub) + 1
                  : sub === 3
                    ? ['', 'la', 'li'][i % sub]
                    : sub === 2
                      ? '&'
                      : ['', 'e', '&', 'a'][i % sub]}
                <i />
              </button>
            ))}
          </div>
          <div className="flex wrap">
            {[
              ['beat', '每拍起音'],
              ['off', '反拍'],
              ['dot', '附點'],
              ['all', '全部細分'],
              ['clear', '清空'],
            ].map(([id, text]) => (
              <button
                key={id}
                className="chip"
                onClick={() =>
                  change(
                    ['off', 'dot'].includes(id)
                      ? { meter: compound ? '4/4' : r.meter, sub: id === 'off' ? 2 : 4 }
                      : {},
                    id,
                  )
                }
              >
                {text}
              </button>
            ))}
          </div>
          <label className="mt">
            Swing · {sub === 2 ? r.swing + '%' : '選擇二等分後可調整'}
            <input
              aria-label="Swing 比例"
              type="range"
              disabled={sub !== 2}
              min={50}
              max={75}
              value={r.swing}
              onChange={(e) => change({ swing: +e.target.value })}
            />
          </label>
          <p className="hint">
            {compound ? '每個大拍由三個八分音符組成。' : '亮色格子代表起音，深色格子留白。'}
            先用腳踩大拍，再跟著格子拍手。
          </p>
        </section>
      </div>
    </>
  )
}
function Staff({ step, bass }: { step: number; bass: boolean }) {
  const y = 116 - (step - (bass ? 18 : 30)) * 8
  return (
    <svg viewBox="0 0 360 180" className="staff" aria-label={bass ? '低音譜號辨音' : '高音譜號辨音'}>
      {[52, 68, 84, 100, 116].map((v) => (
        <path d={'M20 ' + v + 'h320'} stroke="#887e9c" key={v} />
      ))}
      <text x="42" y={bass ? 68 : 100} fontFamily="Bravura" fontSize={64} fill="#2c2547">
        {bass ? '\uE062' : '\uE050'}
      </text>
      {[20, 36, 132, 148]
        .filter((v) => (v < 52 ? y <= v : y >= v))
        .map((v) => (
          <path key={v} d={'M177 ' + v + 'h36'} stroke="#302d45" />
        ))}
      <ellipse
        cx="195"
        cy={y}
        rx="11"
        ry="7.5"
        transform={'rotate(-18 195 ' + y + ')'}
        fill="#352b53"
      />
      <path
        d={'M' + (y < 84 ? 185 : 205) + ' ' + y + 'v' + (y < 84 ? 45 : -45)}
        stroke="#352b53"
        strokeWidth={2}
      />
    </svg>
  )
}
export function Ear({ mode }: { mode: string }) {
  const { s, patch } = useApp()
  const [advanced, difficulty] = useState(false),
    [dir, direction] = useState('up')
  const [q, set] = useState(() => question(mode, false, 'up')),
    [played, hear] = useState(false),
    [chosen, pick] = useState(''),
    reading = mode === 'reading'
  const [reviewId, review] = useState(s.mistakes[0]),
    [replay, retry] = useState(0)
  const l = lessonById(reviewId),
    history = s.history.filter((h) => ['ear', 'reading'].includes(h.kind))
  function next(a = advanced, d = dir) {
    set(question(mode, a, d))
    pick('')
    hear(false)
  }
  function listen() {
    hear(true)
    play(q.pitches, q.together, mode === 'interval' ? 0.62 : 0.36)
  }
  function answer(v: string) {
    if (chosen) return
    pick(v)
    patch((prev) => answerPatch(prev, v === q.answer, reading ? 'reading' : 'ear'))
    if (reading) listen()
  }
  return (
    <>
      <Heading label="聽力與視譜" desc="用耳朵分辨，用眼睛確認。答錯的課程題目可在這裡複習。" />
      <Tabs
        active={'ear/' + mode}
        items={[
          ['ear/interval', '音程'],
          ['ear/chord', '三和弦'],
          ['ear/seventh', '七和弦'],
          ['ear/scale', '音階'],
          ['ear/reading', '五線譜'],
          ['ear/review', '錯題複習 · ' + s.mistakes.length],
        ]}
      />
      {mode === 'review' ? (
        l ? (
          <section className="panel pad">
            <a className="accent" href={'#lesson/' + l.id}>
              {l.title}
            </a>
            <Quiz key={l.id + replay} lesson={l} review />
            <button
              className="btn mt"
              onClick={() => {
                review(s.mistakes.find((id) => id !== reviewId) || s.mistakes[0])
                retry((x) => x + 1)
              }}
            >
              {s.mistakes.length ? '繼續複習' : '完成複習'}
            </button>
          </section>
        ) : (
          <Empty>
            目前沒有待複習的題目。 <a href="#courses">回到樂理課程</a>
          </Empty>
        )
      ) : (
        <section className="panel pad ear-stage">
          <div className="flex between wrap">
            <div className="flex wrap">
              {['interval', 'scale', 'reading'].includes(mode) && (
                <select
                  aria-label="難度或譜號"
                  value={advanced ? 'advanced' : 'beginner'}
                  onChange={(e) => {
                    const a = e.target.value === 'advanced'
                    difficulty(a)
                    next(a)
                  }}
                >
                  <option value="beginner">{reading ? '高音譜號' : '入門'}</option>
                  <option value="advanced">{reading ? '低音譜號' : '進階'}</option>
                </select>
              )}
              {mode === 'interval' && (
                <select
                  aria-label="發聲方式"
                  value={dir}
                  onChange={(e) => {
                    direction(e.target.value)
                    next(advanced, e.target.value)
                  }}
                >
                  <option value="up">上行音程</option>
                  <option value="down">下行音程</option>
                  <option value="both">同時發聲</option>
                </select>
              )}
            </div>
            <small>
              累計答對 {history.filter((h) => h.correct).length} / {history.length} 題
            </small>
          </div>
          <div className="ear-center">
            {reading ? (
              <Staff step={q.step} bass={advanced} />
            ) : (
              <div className="listen-icon">
                <Headphones size={46} />
              </div>
            )}
            <h2>{reading ? '這個音的音名和八度是？' : '你聽見了什麼？'}</h2>
            {!reading && (
              <button className="btn" {...strike(listen)}>
                <AudioLines size={19} />
                {played ? '再聽一次' : '播放題目'}
              </button>
            )}
            <div className="choices">
              {q.options.map((x) => (
                <button
                  key={x}
                  className={chosen ? (x === q.answer ? 'yes' : chosen === x ? 'no' : '') : ''}
                  disabled={!!chosen || (!reading && !played)}
                  onClick={() => answer(x)}
                >
                  {x}
                </button>
              ))}
            </div>
            <div className="feedback" role="status">
              {chosen ? (
                <span className={chosen === q.answer ? 'good' : 'warn'}>
                  {chosen === q.answer ? '答對了！' : '答案是 ' + q.answer + '。'} {q.info}
                </span>
              ) : reading ? (
                '中央 C 記作 C4。'
              ) : played ? (
                '選擇一個答案。'
              ) : (
                '請先播放題目。'
              )}
            </div>
            <div className="flex center wrap">
              {!chosen && (
                <button className="btn secondary" onClick={() => answer('揭曉')}>
                  顯示答案
                </button>
              )}
              <button className="btn secondary" onClick={() => next()}>
                <RefreshCw size={16} />
                下一題
              </button>
            </div>
          </div>
        </section>
      )}
    </>
  )
}

export function Compose({ rootKey }: { rootKey: string }) {
  const { s, patch, tell } = useApp(),
    { pos, start: run, stop } = useClock('和弦工作台')
  const [p, set] = useState<Progression>(() => ({
    ...(s.savedProgression || {
      root: 'C',
      mode: 'major',
      degrees: [-1, -1, -1, -1],
      seventh: false,
      bpm: 80,
      bars: 1,
      smooth: true,
    }),
    ...(roots.includes(rootKey) ? { root: rootKey } : {}),
  }))
  const cs = diatonic(p.root, p.mode, p.seventh),
    complete = p.degrees.every((v) => v >= 0)
  const current = useRef({ bpm: p.bpm, bars: p.bars, notes: complete ? voices(p) : [] })
  function change(a: Partial<Progression>) {
    const next = { ...p, ...a }
    const notes = next.degrees.every((v) => v >= 0) ? voices(next) : []
    if (!notes.length) stop()
    current.current = { bpm: next.bpm, bars: next.bars, notes }
    set(next)
  }
  function start() {
    if (pos >= 0) return stop()
    if (!complete) return
    run(
      (i) => {
        const v = current.current
        return { seconds: (240 * v.bars) / v.bpm, notes: v.notes[i % 4] }
      },
      (i) => i % 4,
    )
  }
  return (
    <>
      <Heading label="和弦工作台" desc="在同一個調內挑選四個和弦，聽聽各聲部如何連接。" />
      <section className="panel pad">
        <div className="fields">
          <Roots root={p.root} set={(root) => change({ root })} />
          <label>
            調性
            <select value={p.mode} onChange={(e) => change({ mode: e.target.value })}>
              <option value="major">大調</option>
              <option value="minor">自然小調</option>
            </select>
          </label>
          <label>
            和弦結構
            <select value={+p.seventh} onChange={(e) => change({ seventh: !!+e.target.value })}>
              <option value={0}>三和弦</option>
              <option value={1}>七和弦</option>
            </select>
          </label>
        </div>
        <h3 className="mt">試聽調內和弦</h3>
        <div className="diatonic">
          {cs.map((c, i) => (
            <button key={i} {...strike(() => play(c.midi, true))}>
              <small>第 {i + 1} 級</small>
              <strong>{pretty(c.symbol)}</strong>
            </button>
          ))}
        </div>
        <h3 className="mt">我的和弦排列</h3>
        <div className="sequence">
          {p.degrees.map((d, i) => (
            <label className={pos === i ? 'playing' : ''} key={i}>
              位置 {i + 1}
              <select
                value={d}
                onChange={(e) =>
                  change({ degrees: p.degrees.map((v, j) => (i === j ? +e.target.value : v)) })
                }
              >
                <option value={-1}>選擇和弦</option>
                {cs.map((c, n) => (
                  <option key={n} value={n}>
                    {pretty(c.symbol)}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>
        <div className="fields">
          <label>
            速度 BPM
            <Counter
              label="速度"
              min={40}
              max={180}
              value={p.bpm}
              onChange={(bpm) => change({ bpm })}
            />
          </label>
          <label>
            長度（4/4）
            <select value={p.bars} onChange={(e) => change({ bars: +e.target.value })}>
              <option value={1}>一小節</option>
              <option value={2}>兩小節</option>
            </select>
          </label>
          <label className="check">
            <input
              type="checkbox"
              checked={p.smooth}
              onChange={(e) => change({ smooth: e.target.checked })}
            />
            用轉位平順連接
          </label>
        </div>
        <div className="flex wrap mt">
          <button className="btn" disabled={!complete} {...strike(start)}>
            {pos >= 0 ? <Square size={16} /> : <Play size={16} />}
            {pos >= 0 ? '停止' : '循環試聽'}
          </button>
          <button
            className="btn secondary"
            disabled={!complete}
            onClick={() => {
              patch({ savedProgression: p })
              tell('已儲存目前的和弦排列。')
            }}
          >
            <Save size={16} />
            儲存排列
          </button>
          <button
            className="btn secondary"
            disabled={!complete}
            onClick={() => download(new Blob([midiFile(p)], { type: 'audio/midi' }), 'Musica.mid')}
          >
            <Download size={16} />
            匯出 MIDI
          </button>
        </div>
        {!complete && <p className="hint">選好四個位置後即可試聽、儲存和匯出。</p>}
      </section>
    </>
  )
}
