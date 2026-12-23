import { layout, open, run } from './sandbox.js'
import { load } from './widget.js'

const hosts = ['platform.twitter.com', 'cdn.syndication.twimg.com', 'abs.twimg.com']
const lifetime = 300_000
const refreshWindow = 120_000
const after = ms => new Promise(resolve => setTimeout(resolve, ms))
const within = (ms, task) => Promise.race([task, after(ms)]).catch(() => {})

async function read(id, tweet = '') {
  const [{ status, body }] = await run('edge_post', open(id + '\n' + tweet))
  if (status === 502) throw Error('Post unavailable')
  return { status, body }
}

export class PublicPost {
  constructor(ctx, env) {
    Object.assign(this, { ctx, env, retry: 0 })
  }

  alarm() {
    return this.ctx.storage.deleteAll()
  }

  async fetch(request) {
    const [, version, id] = new URL(request.url).pathname.split('/')
    if (Number(version) !== layout) throw Error('Another version')
    const saved = await this.ctx.storage.get(version)
    const now = Date.now()
    const hit = saved?.until > now
    if (!hit || (saved.until - now <= refreshWindow && now >= this.retry)) {
      if (!this.pending) this.retry = now + 30_000
      this.pending ??= this.refresh(version, id).finally(() => { this.pending = undefined })
      this.ctx.waitUntil(this.pending)
    }
    const { status = 200, preview, until = now } = hit ? saved : await this.pending
    return new Response(preview, { status, headers: { 'Cache-Control': 'max-age=' + Math.floor((until - now) / 1000) } })
  }

  async refresh(version, id) {
    const { status, body, lasting } = await this.find(id)
    if (status === 404 || status === 410) await this.ctx.storage.deleteAll()
    if (status !== 200) return { status }
    const preview = await new Response(body).arrayBuffer()
    if (!lasting) return { preview }
    const until = Date.now() + lifetime
    await this.ctx.storage.setAlarm(until)
    await this.ctx.storage.put(version, { preview, until })
    return { preview, until }
  }

  async find(id) {
    const first = this.widget(id)
    const second = async () => await within(1300, first) ?? this.widget(id, true)
    const browsed = Promise.any([first, second()])
    const early = await within(400, browsed)
    if (early) return early
    const pages = read(id).catch(() => ({ status: 502 }))
    return await within(4250, browsed) ?? pages
  }

  async widget(id, stateless = false) {
    const { ctx, env } = this
    const limiter = stateless ? env.STATELESS : env.LAUNCHES
    if (!(await limiter.limit({ key: 'widget' })).success) throw Error('Busy')
    const url = 'https://platform.twitter.com/embed/Tweet.html?id=' + id
    const response = await env.BROWSER.script(
      `client => (${load})(client, ${JSON.stringify(url)}, ${JSON.stringify(hosts)})`,
      stateless ? { browser: 'kitesurf', timeout: 3500 } : { keepAlive: 10000, timeout: 4300 })
    const session = response.headers.get('cf-browser-session-id')
    if (session) ctx.waitUntil(env.BROWSER.closeSession(session))
    if (!response.ok) throw Error('Browser unavailable')
    const { result } = await response.json()
    if (result?.status >= 400 && result.status < 500) return { status: result.status }
    if (!result?.body) throw Error('Post unavailable')
    const tweet = result.base64Encoded ? new TextDecoder().decode(Uint8Array.from(atob(result.body), c => c.charCodeAt(0))) : result.body
    return { ...await read(id, tweet), lasting: true }
  }
}
