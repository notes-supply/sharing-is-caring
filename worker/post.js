import { open, run } from './sandbox.js'
import { load } from './widget.js'

const hosts = ['platform.twitter.com', 'cdn.syndication.twimg.com', 'abs.twimg.com']
const denied = '{"__typename":"TweetTombstone"}'
const after = ms => new Promise(resolve => setTimeout(resolve, ms))
const within = (ms, task) => Promise.race([task, after(ms)]).catch(() => {})

export class PublicPost {
  constructor(ctx, env) {
    Object.assign(this, { ctx, env, version: 'post-' + env.VERSION?.id })
  }

  alarm() {
    return this.ctx.storage.deleteAll()
  }

  async fetch(request) {
    const saved = await this.ctx.storage.get(this.version)
    if (!(saved?.until > Date.now())) {
      this.pending ??= this.refresh(new URL(request.url).pathname.slice(1)).finally(() => { this.pending = undefined })
      this.ctx.waitUntil(this.pending.catch(() => {}))
    }
    return new Response((saved ?? await this.pending).entry)
  }

  async refresh(id) {
    const { entry, until, forget, lasting } = await this.find(id)
    if (lasting) {
      await this.ctx.storage.setAlarm(forget)
      await this.ctx.storage.put(this.version, { entry, until })
    }
    return { entry }
  }

  async find(id) {
    const first = this.widget(id)
    const second = async () => await within(1300, first) ?? this.widget(id, true)
    const browsed = Promise.any([first, second()])
    const early = await within(400, browsed)
    if (early) return early
    const pages = this.read(id)
    pages.catch(() => {})
    return await within(4250, browsed) ?? pages
  }

  async read(id, tweet = '') {
    const response = await run('edge_post', open(id + '\n' + tweet, this.ctx))
    if (response.status !== 200) throw Error('Post unavailable')
    const [until, forget] = ['Until', 'Forget'].map(name => 1000 * response.headers.get(name))
    return { entry: await response.arrayBuffer(), until, forget }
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
    const gone = result?.status === 404 || result?.status === 410
    if (!gone && !result?.body) throw Error('Post unavailable')
    const body = result.base64Encoded ? new TextDecoder().decode(Uint8Array.from(atob(result.body), c => c.charCodeAt(0))) : result.body
    return { ...await this.read(id, gone ? denied : body), lasting: true }
  }
}
