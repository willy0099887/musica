import { useEffect, useRef, useState } from 'react'
import { AlphaTabApi, PlayerMode, ScrollMode } from '@coderline/alphatab'
import { Play, Pause, Square, Repeat } from 'lucide-react'
import { useApp, duration } from '../store'
import { onStop } from '../audio'
import { strike, usePlayback } from '../playback'

export default function Digital({ file }: { file: File }) {
  const el = useRef<HTMLDivElement>(null),
    api = useRef<AlphaTabApi | null>(null)
  const { s } = useApp(),
    volume = s.muted ? 0 : s.volume / 0.7,
    level = useRef(volume)
  const [tracks, setTracks] = useState<string[]>([]),
    [visible, show] = useState<number[]>([]),
    [mute, muteSet] = useState<number[]>([]),
    [solo, soloSet] = useState<number[]>([])
  const [ready, mark] = useState(false),
    [playing, setPlaying] = useState(false),
    [error, fail] = useState(''),
    [loop, repeat] = useState(false)
  const shown = usePlayback(file.name, playing)
  const [speed, rate] = useState(100),
    [times, position] = useState([0, 0])
  useEffect(() => {
    level.current = volume
    if (api.current) api.current.masterVolume = volume
  }, [volume])
  useEffect(() => {
    let disposed = false
    const local = (path: string) => new URL(path, document.baseURI).href
    const a = (api.current = new AlphaTabApi(el.current!, {
      core: { fontDirectory: local('./font/') },
      player: {
        playerMode: PlayerMode.EnabledSynthesizer,
        soundFont: local('./soundfont/sonivox.sf2'),
        enableUserInteraction: true,
        bufferTimeInMilliseconds: 280,
        positionUpdateIntervalInMilliseconds: 32,
      },
    }))
    const unsubscribe = onStop(() => a.pause())
    a.scoreLoaded.on((score) => {
      if (disposed) return
      setTracks(score.tracks.map((t, i) => t.name || '聲部 ' + (i + 1)))
      show(score.tracks.map((_, i) => i))
    })
    a.playerReady.on(() => {
      if (disposed) return
      a.masterVolume = level.current
      mark(true)
    })
    a.playerStateChanged.on((e) => {
      if (!disposed) setPlaying(e.state === 1)
    })
    a.playerPositionChanged.on((e) => position([Math.round(e.currentTime), Math.round(e.endTime)]))
    const bad = () => {
      if (!disposed) fail('無法讀取這份譜或載入音源。請確認檔案完整，或改用未加密的 MusicXML。')
    }
    a.error.on(bad)
    file
      .arrayBuffer()
      .then((x) => {
        if (!disposed && !a.load(new Uint8Array(x), [-1])) bad()
      })
      .catch(bad)
    return () => {
      disposed = true
      unsubscribe()
      a.destroy()
      api.current = null
    }
  }, [file])
  useEffect(() => {
    if (api.current)
      api.current.settings.player.scrollMode = shown ? ScrollMode.Continuous : ScrollMode.Off
  }, [shown, file])
  function toggle(i: number, kind: string) {
    const a = api.current!,
      score = a.score
    if (!score) return
    const t = score.tracks[i],
      prev = kind === 'visible' ? visible : kind === 'mute' ? mute : solo
    const on = !prev.includes(i),
      next = on ? [...prev, i].sort((x, y) => x - y) : prev.filter((x) => x !== i)
    if (kind === 'visible') {
      if (next.length) {
        show(next)
        a.renderTracks(next.map((x) => score.tracks[x]))
      }
    } else if (kind === 'mute') {
      muteSet(next)
      a.changeTrackMute([t], on)
    } else {
      soloSet(next)
      a.changeTrackSolo([t], on)
    }
  }
  return (
    <>
      <section className="panel pad">
        <div className="flex wrap">
          <button className="btn" disabled={!ready} {...strike(() => api.current!.playPause())}>
            {playing ? <Pause size={16} /> : <Play size={16} />}
            {playing ? '暫停' : '播放'}
          </button>
          <button
            className="round"
            disabled={!ready}
            aria-label="停止並歸零"
            onClick={() => api.current!.stop()}
          >
            <Square size={17} />
          </button>
          <label className="flex">
            速度
            <select
              disabled={!ready}
              value={speed}
              onChange={(e) => {
                api.current!.playbackSpeed = +e.target.value / 100
                rate(+e.target.value)
              }}
            >
              {[25, 50, 60, 70, 80, 90, 100, 110, 125, 150].map((v) => (
                <option key={v} value={v}>
                  {v}%
                </option>
              ))}
            </select>
          </label>
          <button
            disabled={!ready}
            className="chip"
            aria-pressed={loop}
            onClick={() => {
              api.current!.isLooping = !loop
              repeat(!loop)
            }}
          >
            <Repeat size={16} />
            循環
          </button>
          <button
            className="chip"
            disabled={!ready}
            onClick={() => (api.current!.playbackRange = null)}
          >
            取消選段
          </button>
        </div>
        <div className="flex mt">
          <small>{duration(Math.floor(times[0] / 1000))}</small>
          <input
            type="range"
            aria-label="樂譜播放位置"
            min={0}
            max={Math.max(1, times[1])}
            value={times[0]}
            disabled={!ready}
            onChange={(e) => (api.current!.timePosition = +e.target.value)}
          />
          <small>{duration(Math.floor(times[1] / 1000))}</small>
        </div>
        {error ? (
          <p className="warn" role="alert">
            {error}
          </p>
        ) : !ready ? (
          <p>載入電子譜與音源中…</p>
        ) : (
          <p className="hint">在譜面拖曳選取段落，再開啟循環。顯示譜面與播放聲部可以分開設定。</p>
        )}
        {tracks.map((name, i) => (
          <div className="track flex wrap" key={i}>
            <strong className="grow">{name}</strong>
            {(
              [
                ['visible', '顯示', visible],
                ['mute', '靜音', mute],
                ['solo', '獨奏', solo],
              ] as const
            ).map(([kind, title, arr]) => (
              <button
                className="chip"
                key={String(kind)}
                aria-pressed={arr.includes(i)}
                disabled={kind === 'visible' && visible.length === 1 && visible[0] === i}
                onClick={() => toggle(i, String(kind))}
              >
                {String(title)}
              </button>
            ))}
          </div>
        ))}
      </section>
      <div className="paper">
        <div ref={el} />
      </div>
    </>
  )
}
