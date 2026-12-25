import { key, keyFollow, followIds, cleanFollow, normalize, type State, type Follow } from './model.ts'
export function parseBackup(raw: string) {
  const input = JSON.parse(raw)
  if (
    !Array.isArray(input?.completed) ||
    !Array.isArray(input?.bookmarks) ||
    typeof input.notes !== 'object' ||
    !input.notes
  )
    throw Error('不是有效的學習備份。')
  const data = normalize(input),
    follows: Record<string, Follow> = {}
  for (const [id, v] of Object.entries(input.follows || {})) {
    if (!Object.hasOwn(followIds, id)) continue
    const f = cleanFollow(v, followIds[id])
    if (!f) throw Error('備份的小節標記格式有誤，未進行還原。')
    follows[id] = f
  }
  return { data, follows }
}
export function snapshot(s: State, storage: Storage = localStorage) {
  const follows: Record<string, Follow> = {}
  for (const id of Object.keys(followIds)) {
    const v = storage.getItem(keyFollow + id)
    if (!v) continue
    const f = cleanFollow(JSON.parse(v), followIds[id])
    if (f) follows[id] = f
  }
  return { ...s, follows, appVersion: '3.0.1', exportedAt: new Date().toISOString() }
}
export function applyBackup(
  next: ReturnType<typeof parseBackup>,
  s: State,
  storage: Storage = localStorage,
) {
  const pending = Object.entries(next.follows).map(([id, f]) => [keyFollow + id, JSON.stringify(f)])
  pending.push([key, JSON.stringify(next.data)])
  const before = pending.map(([k]) => [k, storage.getItem(k)] as const)
  const current = storage.getItem(key)
  if (current) storage.setItem('musica-raw-before-restore', current)
  storage.setItem('musica-before-restore', JSON.stringify(snapshot(s, storage)))
  let written = 0
  try {
    for (const [k, v] of pending) {
      storage.setItem(k, v)
      written++
    }
  } catch {
    for (const [k, v] of before.slice(0, written).reverse())
      v === null ? storage.removeItem(k) : storage.setItem(k, v)
    throw Error('可用空間不足，未套用備份。')
  }
}
