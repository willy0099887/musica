import { useCallback, useEffect, useState } from 'react'
import { Maximize, Minimize, Pin, PinOff, FolderOpen } from 'lucide-react'
import { getCurrentWindow } from '@tauri-apps/api/window'
import { attachDesktopLinks, report } from './platform'

export default function DesktopControls({ route }: { route: string }) {
  const [top, pin] = useState(false),
    [full, expand] = useState(false)
  const toggle = useCallback(async (kind: 'pin' | 'full') => {
    try {
      const win = getCurrentWindow()
      if (kind === 'pin') {
        const next = !(await win.isAlwaysOnTop())
        await win.setAlwaysOnTop(next)
        pin(next)
        report(next ? '視窗已置頂。' : '已取消置頂。')
      } else {
        const next = !(await win.isFullscreen())
        await win.setFullscreen(next)
        expand(next)
      }
    } catch {
      report('無法變更視窗模式。')
    }
  }, [])
  useEffect(() => {
    const win = getCurrentWindow()
    void win
      .isAlwaysOnTop()
      .then(pin)
      .catch(() => {})
    void win
      .isFullscreen()
      .then(expand)
      .catch(() => {})
    const unsubscribe = attachDesktopLinks()
    const off = win.onCloseRequested((event) => {
      event.preventDefault()
      window.dispatchEvent(new Event('musica-closing'))
      void win.destroy()
    })
    function keys(e: KeyboardEvent) {
      if (e.isComposing || e.repeat || document.querySelector('dialog[open]')) return
      if (e.key === 'F11') {
        e.preventDefault()
        void toggle('full')
      }
      if (e.ctrlKey && e.shiftKey && e.code === 'KeyP') {
        e.preventDefault()
        void toggle('pin')
      }
      if (e.ctrlKey && !e.shiftKey && e.code === 'KeyO') {
        e.preventDefault()
        location.hash = 'scores/import'
      }
      if (e.ctrlKey && e.code === 'Comma') {
        e.preventDefault()
        location.hash = 'settings'
      }
      if (e.altKey && e.key === 'ArrowLeft') {
        e.preventDefault()
        history.back()
      }
      if (e.altKey && e.key === 'ArrowRight') {
        e.preventDefault()
        history.forward()
      }
    }
    addEventListener('keydown', keys)
    return () => {
      unsubscribe()
      removeEventListener('keydown', keys)
      void off.then((remove) => remove())
    }
  }, [toggle])
  useEffect(() => {
    const update = requestAnimationFrame(
      () =>
        void getCurrentWindow()
          .setTitle(document.title)
          .catch(() => {}),
    )
    return () => cancelAnimationFrame(update)
  }, [route])
  return (
    <div className="desktop-tools">
      <a
        className="plain desktop-import"
        href="#scores/import"
        aria-label="匯入樂譜"
        title="匯入樂譜（Ctrl + O）"
      >
        <FolderOpen size={19} />
      </a>
      <button
        className="plain"
        aria-pressed={top}
        title="置頂（Ctrl + Shift + P）"
        aria-label="視窗置頂"
        onClick={() => void toggle('pin')}
      >
        {top ? <PinOff size={18} /> : <Pin size={18} />}
      </button>
      <button
        className="plain"
        aria-pressed={full}
        title="全螢幕（F11）"
        aria-label="全螢幕"
        onClick={() => void toggle('full')}
      >
        {full ? <Minimize size={18} /> : <Maximize size={18} />}
      </button>
    </div>
  )
}
