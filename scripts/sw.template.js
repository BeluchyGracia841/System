const APP = 'eveil-app-__VERSION__'
const MODELS = 'eveil-models-v1'
const FILES = __FILES__

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(APP).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()))
})
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k !== APP && k !== MODELS).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})
self.addEventListener('fetch', (e) => {
  const { request } = e
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  const isModel = url.pathname.startsWith('/mediapipe/') || url.pathname.includes('/mediapipe-models/')
  if (isModel) {
    e.respondWith(
      caches.open(MODELS).then(async (c) => {
        const hit = await c.match(request.url, { ignoreVary: true })
        if (hit) return hit
        const res = await fetch(request)
        if (res.ok) c.put(request.url, res.clone())
        return res
      }),
    )
    return
  }
  if (url.origin !== location.origin) return
  if (request.mode === 'navigate') {
    e.respondWith(fetch(request).catch(() => caches.match('/', { ignoreVary: true })))
    return
  }
  e.respondWith(caches.match(request, { ignoreVary: true }).then((hit) => hit || fetch(request)))
})
