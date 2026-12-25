import { useState, useEffect } from 'react'
import {
  History,
  Download,
  Upload,
  Pause,
  Play,
  ExternalLink,
  RotateCcw,
  WifiOff,
  BookMarked,
  FileClock,
} from 'lucide-react'
import { useApp, duration } from '../store'
import { lessons, overview, iso } from '../model'
import { desktop, website, releases, saveAs as download } from '../platform'
import { snapshot, parseBackup, applyBackup } from '../backup'
import { Week } from './Home'
import { Volume, Heading, Modal, LessonLine, Empty, Counter, Tabs } from '../ui'
import sources from '../data/sources.json'
import { getInstall, install, offlineStatus } from '../pwa'

export function Journal() {
  const { time, s, patch } = useApp(),
    { days, minutes, accuracy, answers } = overview(s)
  const [date, day] = useState(iso()),
    [filter, pick] = useState('notes')
  const list = lessons.filter((l) =>
    filter === 'notes' ? s.notes[l.id]?.trim() : s.bookmarks.includes(l.id),
  )
  const dates = [
    ...new Set([
      ...Object.keys(s.dailyNotes),
      ...s.sessions.map((v) => v.date),
      ...s.history.map((v) => v.date),
      ...Object.values(s.completedDates),
    ]),
  ]
    .sort()
    .reverse()
  const mins = s.sessions.filter((x) => x.date === date).reduce((a, x) => a + x.seconds, 0),
    qs = s.history.filter((x) => x.date === date)
  return (
    <>
      <Heading label="學習紀錄" desc="計時、記下今天的發現，也可以回顧之前的練習。">
        <a className="btn secondary" href="#settings">
          <Download size={17} />
          備份紀錄
        </a>
      </Heading>
      <div className="stats">
        {[
          ['累計練習', minutes + ' 分鐘'],
          ['學習天數', days + ' 天'],
          ['完成課程', s.completed.length + ' / 64'],
          ['聽力與視譜', accuracy + ' · ' + answers + ' 題'],
        ].map(([title, v]) => (
          <div className="panel pad" key={title}>
            <small>{title}</small>
            <h2>{v}</h2>
          </div>
        ))}
      </div>
      <div className="duo">
        <section className="panel pad focus">
          <h2>專注計時</h2>
          <strong>{duration(time.left)}</strong>
          <div className="flex center wrap">
            {[5, 10, 20, 30, 45].map((n) => (
              <button key={n} className="chip" onClick={() => time.reset(n)}>
                {n} 分
              </button>
            ))}
          </div>
          <div className="flex center mt">
            <button className="btn" onClick={time.toggle}>
              {time.running ? <Pause size={17} /> : <Play size={17} />}
              {time.running ? '暫停' : '開始計時'}
            </button>
            <button className="btn secondary" onClick={() => time.reset(s.goal)}>
              <RotateCcw size={16} />
              重設
            </button>
          </div>
          <small>暫停、重設或完成時會記錄已練習的時間。</small>
        </section>
        <section className="panel pad">
          <h2>最近一週</h2>
          <Week />
          <a className="more mt" href="#settings">
            每日目標：{s.goal} 分鐘
          </a>
        </section>
      </div>
      <section className="panel pad mt">
        <div className="flex wrap between">
          <h2>練習日誌</h2>
          <input
            type="date"
            aria-label="日誌日期"
            value={date}
            max={iso()}
            onChange={(e) => {
              if (e.target.value && e.target.value <= iso()) day(e.target.value)
            }}
          />
        </div>
        <p>
          專注 {Math.floor(mins / 60)} 分 {Math.floor(mins % 60)} 秒　·　答對{' '}
          {qs.filter((v) => v.correct).length} / {qs.length} 題　·　完成{' '}
          {Object.values(s.completedDates).filter((x) => x === date).length} 堂課
        </p>
        <textarea
          rows={5}
          maxLength={50000}
          aria-label="練習日誌"
          placeholder="今天練了什麼？哪個地方想再試一次？"
          value={s.dailyNotes[date] || ''}
          onChange={(e) => patch({ dailyNotes: { ...s.dailyNotes, [date]: e.target.value } })}
        />
        {!!dates.length && (
          <label className="flex wrap">
            回顧紀錄
            <select
              value={dates.includes(date) ? date : ''}
              onChange={(e) => day(e.target.value || iso())}
            >
              <option value="">選擇日期</option>
              {dates.map((d) => (
                <option key={d}>{d}</option>
              ))}
            </select>
          </label>
        )}
      </section>
      <div className="section-bar">
        <h2>我的課程</h2>
        <a className="more" href="#ear/review">
          錯題複習 · {s.mistakes.length}
        </a>
      </div>
      <Tabs
        active={filter}
        select={pick}
        items={[
          ['notes', '有筆記的課程'],
          ['bookmarks', '已收藏的課程'],
        ]}
      />
      {list.length ? (
        <div className="panel module">
          {list.map((l) => (
            <div key={l.id}>
              <LessonLine l={l} />
              {s.notes[l.id] && <p className="excerpt">{s.notes[l.id]}</p>}
            </div>
          ))}
        </div>
      ) : (
        <Empty>
          還沒有這類紀錄。 <a href="#courses">探索課程</a>
        </Empty>
      )}
    </>
  )
}
export function Settings() {
  const { s, patch, problem, restore, time, tell } = useApp(),
    [pending, preview] = useState<ReturnType<typeof parseBackup> | null>(null)
  const [offline, status] = useState(offlineStatus()),
    [canInstall, prompt] = useState(!!getInstall())
  function has(k: string) {
    try {
      return !!localStorage.getItem(k)
    } catch {
      return false
    }
  }
  useEffect(() => {
    function update() {
      status(offlineStatus())
      prompt(!!getInstall())
    }
    addEventListener('pwa-progress', update)
    update()
    return () => removeEventListener('pwa-progress', update)
  }, [])
  async function inspect(f?: File) {
    if (!f) return
    try {
      if (f.size > 20 * 1024 * 1024) throw Error('請選擇 20 MB 以內的 JSON 檔。')
      preview(parseBackup(await f.text()))
    } catch (e) {
      tell(e instanceof SyntaxError ? '無法解析 JSON 檔案。' : (e as Error).message)
    }
  }
  function save(k?: string) {
    try {
      const data = k ? localStorage.getItem(k) : JSON.stringify(snapshot(s), null, 2)
      if (!data) throw Error()
      download(new Blob([data], { type: 'application/json' }), (k || 'musica') + '-' + iso() + '.json')
    } catch {
      tell('備份失敗，請檢查本機儲存權限。')
    }
  }
  return (
    <>
      <Heading
        label="偏好設定"
        desc={
          desktop
            ? '桌面版使用獨立的本機資料。從網頁版匯出 JSON，即可在這裡匯入。'
            : '學習資料保存在此裝置與這個網址下。換裝置或換站前，請先匯出備份。'
        }
      >
        <a href="#updates" className="btn secondary">
          <History size={17} />
          更新紀錄
        </a>
      </Heading>
      <div className="duo">
        <section className="panel pad">
          <h2>音量與計時</h2>
          <p>音階、節拍器、聽力與電子譜共用音量。</p>
          <Volume />
          <div className="flex wrap mt">
            <label>每日目標（分鐘）</label>
            <Counter
              label="每日目標"
              value={s.goal}
              min={1}
              max={180}
              onChange={(goal) => {
                if (!time.running) time.reset(goal)
                patch({ goal })
              }}
            />
          </div>
          <p className="hint">切頁時繼續播放，按 Esc 或音量旁的方形鍵可全部停止。</p>
        </section>
        <section className="panel pad">
          <h2>學習備份</h2>
          <p>包含課程、筆記、日誌、測驗、收藏、節奏與跟譜標記。匯入的樂譜原檔請另外保存。</p>
          {problem && <p className="warn">本機無法儲存變更，請匯出目前的資料。</p>}
          <div className="flex wrap">
            <button className="btn" onClick={() => save()}>
              <Download size={17} />
              匯出 JSON
            </button>
            <label className="btn secondary">
              <Upload size={17} />
              匯入備份
              <input
                className="sr"
                type="file"
                accept="application/json,.json"
                onChange={(e) => {
                  void inspect(e.target.files?.[0])
                  e.target.value = ''
                }}
              />
            </label>
          </div>
          {has('musica-before-v3') && (
            <button className="more mt" onClick={() => save('musica-before-v3')}>
              下載升級前的學習資料
            </button>
          )}
          {has('musica-before-restore') && (
            <button className="more mt" onClick={() => save('musica-before-restore')}>
              下載上次還原前的備份
            </button>
          )}
        </section>
        <section className="panel pad">
          {desktop ? (
            <div className="desktop-info">
              <h2>Windows 桌面版</h2>
              <p className="flex accent">
                <WifiOff size={17} />
                課程、音源和樂譜已內建
              </p>
              <div className="keys">
                <span>匯入樂譜</span>
                <kbd>Ctrl + O</kbd>
                <span>全站搜尋</span>
                <kbd>Ctrl + K</kbd>
                <span>視窗置頂</span>
                <kbd>Ctrl + Shift + P</kbd>
                <span>全螢幕</span>
                <kbd>F11</kbd>
                <span>偏好設定</span>
                <kbd>Ctrl + ,</kbd>
              </div>
              <div className="flex wrap">
                <a className="more" href={releases} target="_blank" rel="noreferrer">
                  查看新版與下載 <ExternalLink size={16} />
                </a>
                <a className="more" href={website + '#settings'} target="_blank" rel="noreferrer">
                  開啟網頁版備份 <ExternalLink size={16} />
                </a>
              </div>
            </div>
          ) : (
            <>
              <h2>離線與安裝</h2>
              <p className="flex accent">
                <WifiOff size={17} />
                {offline}
              </p>
              {canInstall ? (
                <button className="btn" onClick={() => void install()}>
                  安裝音序
                </button>
              ) : (
                <p>
                  在 Edge 或 Chrome 選單選擇「安裝應用程式」；iPhone 可在 Safari
                  的分享選單選「加入主畫面」。
                </p>
              )}
              <p>離線準備完成後可使用課程、工具與站內譜頁。外部連結需連網。</p>
              <a href="./musica-offline.html" download="Musica-v2.html" className="more">
                <Download size={17} />
                另存第 9 版單檔練習室
              </a>
              <p>
                <a className="more" href={releases} target="_blank" rel="noreferrer">
                  <Download size={17} />
                  Windows 桌面版與版本紀錄
                </a>
              </p>
            </>
          )}
        </section>
        <section className="panel pad">
          <h2>關於音序</h2>
          <p>音序 MUSICA　v3.0.1{desktop ? ' · Windows x64' : ''}</p>
          <p>電子譜使用 alphaTab，配合 Bravura 記譜字型與 Sonivox 音源。個人練習資料由本機管理。</p>
          <div className="flex wrap">
            <a className="more" href="#resources">
              <BookMarked size={17} />
              延伸閱讀
            </a>
            <a
              className="more"
              target="_blank"
              rel="noopener noreferrer"
              href="https://github.com/willy0099887/musica"
            >
              GitHub 專案
            </a>
            <a className="more" href="./credits.txt" target="_blank" rel="noreferrer">
              開源授權
            </a>
          </div>
        </section>
      </div>
      {pending && (
        <Modal title="確認還原學習備份" close={() => preview(null)}>
          <p>
            完成 {pending.data.completed.length} 堂課，
            {Object.values(pending.data.notes).filter(Boolean).length} 篇筆記，
            {pending.data.sessions.length} 筆練習，{Object.keys(pending.follows).length} 份跟譜設定。
          </p>
          <p>
            會替換目前的學習資料與同名跟譜設定，並備份還原前的紀錄。
            {time.running ? '請先暫停計時。' : ''}
          </p>
          <div className="flex wrap">
            <button className="btn secondary" onClick={() => preview(null)}>
              取消
            </button>
            <button
              className="btn"
              disabled={time.running}
              onClick={() => {
                try {
                  applyBackup(pending, s)
                  restore(pending.data)
                  preview(null)
                  tell('已還原學習資料。')
                } catch {
                  preview(null)
                  tell('還原失敗，請檢查本機的可用空間。')
                }
              }}
            >
              確認還原
            </button>
          </div>
        </Modal>
      )}
    </>
  )
}
export function Resources() {
  return (
    <>
      <Heading label="延伸閱讀" desc="對照不同教材中的圖解、術語和練習。" />
      <div className="tools-list">
        {sources.map(([title, desc, link]) => (
          <a
            key={link + title}
            className="panel tool-item"
            href={link}
            target="_blank"
            rel="noopener noreferrer"
          >
            <div className="grow">
              <strong>{title}</strong>
              <small>{desc}</small>
            </div>
            <ExternalLink size={18} />
          </a>
        ))}
      </div>
    </>
  )
}
export function Updates() {
  return (
    <>
      <Heading label="更新紀錄" desc="查看音序各版本的功能與資料變更。" />
      <div className="flex wrap version-links">
        <a
          className="btn secondary"
          href="https://github.com/willy0099887/musica/commits/main/"
          target="_blank"
          rel="noopener noreferrer"
        >
          <History size={17} />
          程式變更
        </a>
        <a
          className="btn secondary"
          href="https://github.com/willy0099887/musica/actions"
          target="_blank"
          rel="noopener noreferrer"
        >
          <ExternalLink size={17} />
          部署紀錄
        </a>
      </div>
      {desktop && (
        <section className="panel pad mt">
          <span className="accent">2026.12.25</span>
          <h2 className="mt">Windows 桌面版 3.0.0</h2>
          <p>支援離線讀譜、視窗置頂、全螢幕和原生另存新檔。偏好設定中可匯入網頁版的學習備份。</p>
        </section>
      )}
      <div className="stack mt">
        {[
          [
            '2026.12.26',
            'v3.0.1 · 按下就發聲',
            '快速連按會保留每個音的尾音。切到其他工具時，節拍器、和弦循環與電子譜會繼續播放；點選「播放中」旁的項目即可返回。按 Esc 或音量旁的方形鍵全部停止。',
          ],
          [
            '2026.12.24',
            'v3.0.0 · 全新練習室',
            '重新設計桌機與手機介面；加入本機電子譜、分軌練習、調音器、離線快取與跟譜備份。沿用 64 堂課及 23 份譜。',
          ],
          [
            '2026.12.09',
            '第 9 版 · 總譜閱讀順序',
            '將 LOST AND FOUND 跨頁照依原書順序排成 7 個閱讀頁，附演奏路線和參考 PDF。',
          ],
          ['2026.12.07', '個人樂譜', '加入 4 張跨頁樂團總譜，保留原本的吉他譜庫。'],
        ].map(([date, title, body]) => (
          <section key={date} className="panel pad">
            <span className="accent flex">
              <FileClock size={17} />
              {date}
            </span>
            <h2 className="mt">{title}</h2>
            <p>{body}</p>
          </section>
        ))}
      </div>
    </>
  )
}
