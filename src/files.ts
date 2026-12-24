export interface LocalScore {
  id: string
  name: string
  file: File
  created: number
}
const memory = new Map<string, LocalScore>()
const dbName = 'musica-scores'
function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(dbName, 1)
    req.onupgradeneeded = () => req.result.createObjectStore('library', { keyPath: 'id' })
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
    req.onblocked = () => reject(new Error('資料庫忙碌中'))
  })
}
async function transaction<T>(
  mode: IDBTransactionMode,
  run: (s: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const db = await openDB()
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction('library', mode),
        request = run(tx.objectStore('library'))
      tx.oncomplete = () => resolve(request.result)
      tx.onabort = () => reject(tx.error)
    })
  } finally {
    db.close()
  }
}
export async function library(): Promise<LocalScore[]> {
  const rows: LocalScore[] = await transaction('readonly', (s) => s.getAll()).catch(() => [])
  return rows.concat([...memory.values()]).sort((a, b) => b.created - a.created)
}
export async function addScore(file: File) {
  if (
    !/\.(gp[345x]?|mxl|musicxml|xml|pdf|png|jpe?g|webp)$/i.test(file.name) ||
    !file.size ||
    file.size > 50 * 1024 * 1024
  )
    throw Error('請選擇 50 MB 以內的樂譜檔案。')
  const score = { id: 'local-' + crypto.randomUUID(), name: file.name, file, created: Date.now() }
  try {
    await transaction('readwrite', (s) => s.put(score))
    return { score, stored: true }
  } catch {
    memory.set(score.id, score)
    return { score, stored: false }
  }
}
export async function removeScore(id: string) {
  if (!memory.delete(id)) await transaction('readwrite', (s) => s.delete(id))
}
