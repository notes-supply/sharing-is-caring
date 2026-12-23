import { open, run } from './sandbox.js'

const active = new Map()

async function each(paths, budget, signal) {
  const parts = []
  let next = 0
  await Promise.all(Array.from({ length: 5 }, async () => {
    while (next < paths.length) {
      const i = next++
      const response = await fetch('https://video.twimg.com' + paths[i], { redirect: 'manual', signal })
      if (response.status !== 200 || !response.body) throw Error('Missing media')
      parts[i] = new Uint8Array(await response.arrayBuffer())
      budget -= parts[i].byteLength
      if (budget < 0) throw Error('Media too large')
    }
  }))
  return parts
}

async function assemble(path) {
  const signal = AbortSignal.timeout(10000)
  let pieces
  const job = {
    load: async paths => { job.parts = await each(paths, 10 * 1024 * 1024, signal) },
    movie: (head, slices) => {
      pieces = [head]
      for (let i = 0; i < slices.length; i += 3) pieces.push(job.parts[slices[i]].subarray(slices[i + 1], slices[i + 1] + slices[i + 2]))
    }
  }
  const [, status] = await run('edge_video', open(path, job))
  return { status, pieces }
}

function file(pieces, ctx) {
  const { readable, writable } = new FixedLengthStream(pieces.reduce((n, piece) => n + piece.byteLength, 0))
  ctx.waitUntil((async () => {
    const writer = writable.getWriter()
    for (const piece of pieces) await writer.write(piece)
    await writer.close()
  })().catch(() => {}))
  return new Response(readable, { headers: {
    'Content-Type': 'video/mp4', 'Accept-Ranges': 'bytes', 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'public, max-age=300'
  } })
}

export async function video(url, request, env, ctx) {
  if (url.search) return new Response(null, { status: 404 })
  const range = request.headers.get('Range')
  const cache = await caches.open('x-mp4')
  const saved = () => cache.match(new Request(url, { headers: range ? { Range: range } : {} }))
  let response = await saved()
  if (!response) {
    if (!active.has(url.pathname)) {
      if (active.size >= 3) return new Response(null, { status: 503 })
      const job = (async () => {
        if (!(await env.VIDEOS.limit({ key: 'mp4' })).success) return { status: 429 }
        const made = await assemble(url.pathname)
        if (made.pieces) await cache.put(url, file(made.pieces, ctx)).catch(() => {})
        return made
      })().catch(() => ({ status: 502 })).finally(() => active.delete(url.pathname))
      active.set(url.pathname, job)
      ctx.waitUntil(job)
    }
    const { status, pieces } = await active.get(url.pathname)
    if (!pieces) return new Response(null, { status })
    response = await saved() ?? file(pieces, ctx)
  }
  return request.method === 'HEAD' ? new Response(null, response) : response
}
