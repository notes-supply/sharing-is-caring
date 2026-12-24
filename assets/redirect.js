import { destination } from './parser.js'

const address = /https?:\/\/[^\s<>]*[^\s<>()[\]"'.,:;!?]/i

async function visit(request, path) {
  const target = await destination(path, navigator.userAgent).catch(() => {})
  return target ? Response.redirect(target, 307) : fetch(request)
}

async function receive(request) {
  const form = await request.formData()
  const links = ['url', 'text', 'title'].map(field => address.exec(form.get(field))?.[0])
  const link = links.find(link => link?.length <= 4096) ?? ''
  return Response.redirect('/#share=' + encodeURIComponent(link), 303)
}

self.addEventListener('install', event => event.waitUntil(destination('/x/20', '').then(() => self.skipWaiting())))
self.addEventListener('activate', event => event.waitUntil(caches.delete('sharing-parser')))
self.addEventListener('fetch', event => {
  const { request } = event
  const { origin, pathname, search } = new URL(request.url)
  if (request.mode !== 'navigate' || origin !== location.origin) return
  if (request.method === 'GET' && pathname !== '/') {
    event.respondWith(visit(request, pathname + search))
    event.waitUntil(self.registration.update().catch(() => {}))
  }
  if (request.method === 'POST' && pathname === '/receive') event.respondWith(receive(request))
})
