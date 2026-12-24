const base = self.registration.scope
const prefix = 'musica-v3:' + base + ':'
const current = prefix + version
self.addEventListener('install', (e) =>
  e.waitUntil(
    (async () => {
      const cache = await caches.open(current)
      for (let i = 0; i < files.length; i += 10) {
        const batch = files
          .slice(i, i + 10)
          .map((x) => new Request(new URL(x, base), { cache: 'reload' }))
        await cache.addAll(batch)
      }
    })(),
  ),
)
self.addEventListener('activate', (e) =>
  e.waitUntil(
    (async () => {
      const old = (await caches.keys()).filter((x) => x.startsWith(prefix) && x !== current)
      await Promise.all(old.map((k) => caches.delete(k)))
      await self.clients.claim()
    })(),
  ),
)
self.addEventListener('fetch', (e) => {
  const req = e.request
  if (req.method !== 'GET' || !req.url.startsWith(base) || req.headers.has('range')) return
  const file = new URL(req.url).pathname.slice(new URL(base).pathname.length)
  const name = file || 'index.html'
  if (!files.includes(name)) return
  e.respondWith(
    (async () => {
      const cache = await caches.open(current)
      return (await cache.match(new URL(name, base))) || fetch(req)
    })(),
  )
})
