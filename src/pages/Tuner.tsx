import { useEffect, useRef, useState } from 'react'
import { Mic, MicOff } from 'lucide-react'
import { Heading } from '../ui'
import { noteName } from '../music'
import { play } from '../audio'
import { strike } from '../playback'
import { detectHz } from '../tuning'
import { useApp } from '../store'
export function Tuner() {
  const [hz, read] = useState(0),
    [on, listen] = useState(false),
    [busy, waiting] = useState(false),
    [low, set] = useState('E')
  const release = useRef(() => {}),
    id = useRef(0),
    { tell } = useApp()
  function end() {
    id.current++
    release.current()
    release.current = () => {}
    listen(false)
    read(0)
    waiting(false)
  }
  useEffect(() => {
    const hide = () => {
      if (document.hidden) end()
    }
    document.addEventListener('visibilitychange', hide)
    return () => {
      id.current++
      release.current()
      document.removeEventListener('visibilitychange', hide)
    }
  }, [])
  async function begin() {
    waiting(true)
    const token = ++id.current
    try {
      const ctx = new AudioContext()
      release.current = () => void ctx.close()
      await ctx.resume()
      if (token !== id.current) return
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      })
      const detach = () => stream.getTracks().forEach((t) => t.stop())
      if (token !== id.current) {
        detach()
        return
      }
      let loop = 0
      release.current = () => {
        clearInterval(loop)
        detach()
        void ctx.close()
      }
      const source = ctx.createMediaStreamSource(stream),
        a = ctx.createAnalyser()
      a.fftSize = ctx.sampleRate > 65536 ? 8192 : 4096
      source.connect(a)
      const buf = new Float32Array(a.fftSize)
      loop = window.setInterval(() => {
        a.getFloatTimeDomainData(buf)
        read(detectHz(buf, ctx.sampleRate))
      }, 110)
      listen(true)
      waiting(false)
    } catch {
      if (token === id.current) {
        end()
        tell('無法開啟麥克風。請允許此網站使用音訊輸入，或用下方的參考音調弦。')
      }
    }
  }
  const midi = hz ? 69 + 12 * Math.log2(hz / 440) : 0,
    rounded = Math.round(midi),
    cents = Math.round((midi - rounded) * 100)
  const list = low === 'bass' ? [28, 33, 38, 43] : [low === 'D' ? 38 : 40, 45, 50, 55, 59, 64]
  return (
    <>
      <Heading label="調音器" desc="以 A4 = 440 Hz 為基準。一次撥一條空弦，讓指針停在中央。" />
      <section className="panel pad focus">
        <div className="tune-note">{hz ? noteName(rounded) : '—'}</div>
        <div className="meter">
          <i style={{ left: 50 + cents + '%' }} />
        </div>
        <div className="flex between">
          <small>偏低 −50</small>
          <small>0 音分</small>
          <small>偏高 +50</small>
        </div>
        <p className={hz && Math.abs(cents) <= 5 ? 'good' : ''}>
          {hz
            ? hz.toFixed(1) + ' Hz · ' + (cents > 0 ? '+' : '') + cents + ' 音分'
            : on
              ? '等待穩定的單音…'
              : '麥克風尚未開啟'}
        </p>
        <button className="btn" onClick={on || busy ? end : begin}>
          {on || busy ? <MicOff size={18} /> : <Mic size={18} />}
          {on ? '停止調音' : busy ? '取消等待' : '啟用麥克風'}
        </button>
        <small>音訊只在裝置內分析，離開這頁會自動關閉麥克風。</small>
      </section>
      <section className="panel pad mt">
        <div className="flex wrap between">
          <h2>空弦參考音</h2>
          <select aria-label="空弦調弦" value={low} onChange={(e) => set(e.target.value)}>
            <option value="E">吉他標準調弦</option>
            <option value="D">吉他 Drop D</option>
            <option value="bass">四弦貝斯</option>
          </select>
        </div>
        <div className="note-row">
          {list.map((n, i) => (
            <button
              key={n}
              {...strike(() => {
                play([n])
                end()
              })}
            >
              <strong>{noteName(n)}</strong>
              <small>第 {list.length - i} 弦</small>
            </button>
          ))}
        </div>
      </section>
    </>
  )
}
