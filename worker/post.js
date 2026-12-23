import { open, run } from './sandbox.js'
import { load } from './widget.js'

const hosts = ['platform.twitter.com', 'cdn.syndication.twimg.com', 'abs.twimg.com']
const lifetime = 300_000
const refreshWindow = 120_000

async function widget(env, ctx, engine, id) {
  const limiter = engine ? env.STATELESS : env.LAUNCHES
  if (!(await limiter.limit({ key: 'widget' })).success) throw Error('Busy')
  const url = 'https://platform.twitter.com/embed/Tweet.html?id=' + id
  const response = await env.BROWSER.script(
    `client => (${load})(client, ${JSON.stringify(url)}, ${JSON.stringify(hosts)})`,
    engine ? { browser: 'kitesurf', timeout: 3500 } : { keepAlive: 10000, timeout: 4300 })
  const session = response.headers.get('cf-browser-session-id')
  if (session) ctx.waitUntil(env.BROWSER.closeSession(session))
  if (!response.ok) throw Error('Browser unavailable')
  const { result } = await response.json()
  if (!result?.body) return new Response(null, { status: result?.status || 502 })
  return new Response(result.base64Encoded ? Uint8Array.from(atob(result.body), c => c.charCodeAt(0)) : result.body)
}

export class PublicPost {
  constructor(ctx, env) {
    Object.assign(this, { ctx, env, retry: 0 })
  }

  alarm() {
    return this.ctx.storage.deleteAll()
  }

  async fetch(request) {
    const saved = await this.ctx.storage.get('post')
    const now = Date.now()
    const hit = saved?.until > now
    if (!hit || (saved.until - now <= refreshWindow && now >= this.retry)) {
      if (!this.pending) this.retry = now + 30_000
      this.pending ??= this.refresh(new URL(request.url).pathname.slice(1)).finally(() => { this.pending = undefined })
      this.ctx.waitUntil(this.pending)
    }
    const { status = 200, preview, until = now } = hit ? saved : await this.pending
    return new Response(preview, { status, headers: { 'Cache-Control': 'max-age=' + Math.floor((until - now) / 1000) } })
  }

  async refresh(id) {
    const { ctx, env } = this
    const job = { waitUntil: task => ctx.waitUntil(task), widget: (engine, id) => widget(env, ctx, engine, id) }
    const [{ status, headers, body }] = await run('edge_post', open(id, job))
    if (status === 404 || status === 410) await ctx.storage.deleteAll()
    if (status !== 200) return { status }
    const preview = await new Response(body).arrayBuffer()
    if (headers.get('Cache-Control') === 'no-store') return { preview }
    const until = Date.now() + lifetime
    await ctx.storage.setAlarm(until)
    await ctx.storage.put('post', { preview, until })
    return { preview, until }
  }
}
