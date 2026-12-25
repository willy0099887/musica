import { useState } from 'react'
import { Guitar, Play, Piano, Square } from 'lucide-react'
import {
  roots,
  names,
  notes,
  pretty,
  midi,
  pc,
  spell,
  chords,
  scales,
  diatonic,
  rootMidi,
  noteName,
  type Formula,
} from '../music'
import { play, stopPreviews } from '../audio'
import { strike } from '../playback'
import { Heading, Tabs } from '../ui'

export function Roots({ root, set }: { root: string; set: (r: string) => void }) {
  return (
    <label>
      主音
      <select
        value={root}
        onChange={(e) => {
          set(e.target.value)
        }}
      >
        {roots.map((n) => (
          <option key={n} value={n}>
            {pretty(n)}
          </option>
        ))}
      </select>
    </label>
  )
}
const wheel = ['C', 'G', 'D', 'A', 'E', 'B', 'F#', 'Db', 'Ab', 'Eb', 'Bb', 'F']
export function Circle() {
  const [key, set] = useState('C'),
    sig = wheel.indexOf(key),
    count = sig > 6 ? sig - 12 : sig,
    rel = spell(key, 9, 6)
  return (
    <div className="panel pad">
      <div className="circle-layout">
        <div className="wheel">
          {wheel.map((k, i) => {
            const a = (i * Math.PI) / 6
            return (
              <button
                key={k}
                aria-label={pretty(k) + ' 大調'}
                className={k === key ? 'selected' : ''}
                style={{ left: 50 + 40 * Math.sin(a) + '%', top: 50 - 40 * Math.cos(a) + '%' }}
                onClick={() => {
                  set(k)
                }}
              >
                <strong>{pretty(k)}</strong>
                <small>{pretty(spell(k, 9, 6))}m</small>
              </button>
            )
          })}
          <div className="wheel-center">
            <h1>{pretty(key)}</h1>大調
          </div>
        </div>
        <div className="wheel-info">
          <h2>{pretty(key)} 大調</h2>
          <p>關係小調：{pretty(rel)} 小調</p>
          <p>
            調號：
            {count === 0
              ? '無升降記號'
              : (count > 0 ? [...'FCGDAEB'] : [...'BEADGCF'])
                  .slice(0, Math.abs(count))
                  .map((x) => x + (count > 0 ? '♯' : '♭'))
                  .join('、')}
          </p>
          <div className="formula">{notes(key, 'major').map(pretty).join('　')}</div>
          <p>順時針移動一格，主音上行純五度。比較左右相鄰的調，找出改變的音。</p>
          <div className="flex wrap">
            <button className="btn" {...strike(() => play([...midi(key, 'major'), rootMidi(key, 5)]))}>
              <Play size={16} />
              聽音階
            </button>
            <a className="btn secondary" href={'#compose/' + encodeURIComponent(key)}>
              帶入和弦工作台
            </a>
          </div>
        </div>
      </div>
      <h3 className="mt">調內三和弦</h3>
      <div className="diatonic">
        {diatonic(key).map((c, i) => (
          <button key={i} {...strike(() => play(c.midi, true))}>
            <small>{['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°'][i]}</small>
            <strong>{pretty(c.symbol)}</strong>
            <small>{chords[c.quality].name}</small>
          </button>
        ))}
      </div>
    </div>
  )
}
function Keyboard({ ns }: { ns: string[] }) {
  const keys = Array.from({ length: 25 }, (_, i) => 60 + i),
    white = [0, 2, 4, 5, 7, 9, 11]
  let offset = 0
  return (
    <div className="scroll">
      <div className="piano">
        {keys.map((k) => {
          const isWhite = white.includes(k % 12),
            i = ns.findIndex((n) => pc(n) === k % 12)
          if (isWhite) offset++
          return (
            <button
              key={k}
              title={noteName(k)}
              aria-label={'播放 ' + noteName(k)}
              {...strike(() => play([k]))}
              className={
                (isWhite ? 'white' : 'black') + (i >= 0 ? ' marked' : '') + (i === 0 ? ' root' : '')
              }
              style={!isWhite ? { left: (offset / 15) * 100 + '%' } : undefined}
            >
              <span>{pretty(ns[i] || names[k % 12])}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
function Board({ ns, obj }: { ns: string[]; obj: Formula }) {
  const [tuning, tune] = useState('standard'),
    [degrees, deg] = useState(false),
    strings =
      tuning === 'bass' ? [43, 38, 33, 28] : [64, 59, 55, 50, 45, tuning === 'standard' ? 40 : 38]
  const frets = Array.from({ length: 16 }, (_, i) => i)
  return (
    <>
      <div className="flex wrap">
        <select aria-label="樂器調弦" value={tuning} onChange={(e) => tune(e.target.value)}>
          <option value="standard">吉他標準調弦</option>
          <option value="drop">吉他 Drop D</option>
          <option value="bass">四弦 Bass</option>
        </select>
        <label className="check">
          <input type="checkbox" checked={degrees} onChange={(e) => deg(e.target.checked)} />
          顯示級數
        </label>
      </div>
      <div className="scroll">
        <div className="frets">
          {frets.map((i) => (
            <small key={i} className={[3, 5, 7, 9, 12, 15].includes(i) ? 'accent' : ''}>
              {i || '空弦'}
            </small>
          ))}
          {strings.map((k, j) =>
            frets.map((i) => {
              const n = k + i,
                idx = ns.findIndex((x) => pc(x) === n % 12)
              return (
                <button
                  key={j + '-' + i}
                  aria-label={'第 ' + (j + 1) + ' 弦第 ' + i + ' 格 ' + noteName(n)}
                  {...strike(() => play([n]))}
                  className={(idx === 0 ? 'root ' : idx > 0 ? 'marked ' : '') + (i === 0 ? 'nut' : '')}
                >
                  <span>
                    {idx < 0
                      ? i
                        ? ''
                        : pretty(names[n % 12])
                      : degrees
                        ? obj.formula.trim().split(/\s+/)[idx] || idx + 1
                        : pretty(ns[idx])}
                  </span>
                </button>
              )
            }),
          )}
        </div>
      </div>
      <small>最上方是第一弦。點任一格試聽，橘色標記是主音。</small>
    </>
  )
}
export function Lab({ tab, guitar = false }: { tab: string; guitar?: boolean }) {
  const chord = tab === 'chord',
    kind = chord ? 'chord' : 'scale'
  const [root, set] = useState(guitar ? 'A' : 'C'),
    [scale, pickScale] = useState(guitar ? 'minorPent' : 'major'),
    [quality, pickChord] = useState('major'),
    [inv, invert] = useState(0),
    [board, showBoard] = useState(guitar),
    [drone, hold] = useState(false)
  const dict = chord ? chords : scales,
    type = chord ? quality : scale,
    obj = dict[type],
    ns = notes(root, type, kind),
    tones = midi(root, type, kind, 4, chord ? inv : 0)
  function listen(both = false) {
    const line = chord ? tones : [...tones, rootMidi(root, 5), ...(both ? [...tones].reverse() : [])]
    play(line, chord && !both, 0.38, !chord && drone ? rootMidi(root, 3) : undefined)
  }
  return (
    <>
      <Heading
        label={guitar ? '吉他指板' : '音階與和弦'}
        desc={
          guitar
            ? '切換調弦或級數，把同一組音放到不同把位。'
            : '比較不同主音與音程，點選鍵盤或指板試聽。'
        }
      />
      <Tabs
        active={(guitar ? 'guitar/' : 'lab/') + (tab || 'scale')}
        items={
          guitar
            ? [
                ['guitar/scale', '音階指型'],
                ['guitar/chord', '和弦音'],
                ['lab/circle', '五度圈'],
              ]
            : [
                ['lab/scale', '音階探索'],
                ['lab/chord', '和弦字典'],
                ['lab/circle', '五度圈'],
              ]
        }
      />
      {tab === 'circle' ? (
        <Circle />
      ) : (
        <section className="panel pad lab">
          <div className="fields">
            <Roots root={root} set={set} />
            <label className="grow">
              {chord ? '和弦類型' : '音階與調式'}
              <select
                value={type}
                onChange={(e) => {
                  ;(chord ? pickChord : pickScale)(e.target.value)
                  invert(0)
                }}
              >
                {Object.entries(dict).map(([v, x]) => (
                  <option value={v} key={v}>
                    {x.name}
                  </option>
                ))}
              </select>
            </label>
            {chord && (
              <label>
                低音配置
                <select
                  value={inv}
                  onChange={(e) => {
                    invert(+e.target.value)
                  }}
                >
                  {ns.map((x, i) => (
                    <option key={x} value={i}>
                      {i ? '第 ' + i + ' 轉位' : '原位'} · {pretty(x)}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>
          <div className="lab-read">
            <h2>
              {pretty(root)}
              {obj.symbol || ''} <span>{obj.name}</span>
            </h2>
            <p>{obj.desc || '先聽整個和弦，再逐音辨認各個和弦音。'}</p>
            <div className="note-row">
              {ns.map((n, i) => (
                <button {...strike(() => play([rootMidi(root) + obj.intervals[i]]))} key={i}>
                  <strong>{pretty(n)}</strong>
                  <small>
                    {type === 'chromatic' ? i + ' 半音' : obj.formula.trim().split(/\s+/)[i]}
                  </small>
                </button>
              ))}
            </div>
          </div>
          <div className="flex wrap">
            <button className="btn" {...strike(() => listen())}>
              <Play size={16} fill="currentColor" />
              {chord ? '播放和弦' : '播放音階'}
            </button>
            <button className="btn secondary" {...strike(() => listen(true))}>
              {chord ? '逐音播放' : '上行與下行'}
            </button>
            <button
              className="plain"
              aria-label="停止試聽"
              title="停止試聽，保留伴奏"
              onClick={stopPreviews}
            >
              <Square size={18} />
            </button>
            {!chord && (
              <label className="check">
                <input type="checkbox" checked={drone} onChange={(e) => hold(e.target.checked)} />
                主音持續音
              </label>
            )}
          </div>
          <div className="instrument-toggle">
            <button aria-pressed={!board} onClick={() => showBoard(false)}>
              <Piano size={18} />
              鋼琴鍵盤
            </button>
            <button aria-pressed={board} onClick={() => showBoard(true)}>
              <Guitar size={18} />
              吉他與貝斯
            </button>
          </div>
          {board ? <Board ns={ns} obj={obj} /> : <Keyboard ns={ns} />}
        </section>
      )}
    </>
  )
}
