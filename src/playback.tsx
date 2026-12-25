import {
  createContext,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent,
  type MouseEvent,
  type KeyboardEvent,
} from 'react'
import { clock, type Step } from './audio'

// A pointer sounds as soon as it lands. The subsequent physical click is ignored;
// detail=0 remains available to assistive technologies and keyboard activation.
export function strike(action: () => void) {
  return {
    onPointerDown(e: PointerEvent<HTMLButtonElement>) {
      if (e.button === 0 && !e.currentTarget.disabled) action()
    },
    onKeyDown(e: KeyboardEvent<HTMLButtonElement>) {
      if (e.key !== ' ' && e.key !== 'Enter') return
      e.preventDefault()
      if (!e.repeat) action()
    },
    onClick(e: MouseEvent<HTMLButtonElement>) {
      if (e.detail === 0) action()
    },
  }
}

export const PlaybackPage = createContext({ visible: true, hold: (_title: string | null) => {} })
export function usePlayback(title: string, active: boolean) {
  const { visible, hold } = useContext(PlaybackPage)
  useLayoutEffect(() => {
    if (!active) return
    hold(title)
    return () => hold(null)
  }, [active, hold, title])
  return visible
}

export function useClock(title: string) {
  const [pos, paint] = useState(-1)
  const cancel = useRef<(() => void) | null>(null)
  const visible = usePlayback(title, pos >= 0)
  function stop() {
    cancel.current?.()
  }
  useLayoutEffect(() => stop, [])
  function start(step: (i: number) => Step, display: (i: number) => number) {
    stop()
    cancel.current = clock(
      step,
      (i) => paint(display(i)),
      () => {
        cancel.current = null
        paint(-1)
      },
    )
  }
  return { pos, start, stop, visible }
}
