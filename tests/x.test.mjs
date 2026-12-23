import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'

const mk = createRequire(import.meta.url)('../../../x/probe/mf.cjs')
const fixture = path => readFileSync(new URL('../../../x/fixtures/' + path, import.meta.url))
const built = path => readFileSync(new URL('../build/' + path, import.meta.url))
const main = `
import Site, { PublicPost as Base } from './index.js'
const post = (path, body) => fetch('https://browser.test' + path, { method: 'POST', body: JSON.stringify(body) })
const limit = name => ({ limit: async () => ({ success: (await post('/limit', { name })).ok }) })
const fake = {
  BROWSER: {
    script: (code, options) => post('/script', { engine: options.browser ?? 'chromium' }),
    closeSession: id => post('/close', { id })
  },
  LAUNCHES: limit('LAUNCHES'), STATELESS: limit('STATELESS'), VIDEOS: limit('VIDEOS')
}
export class PublicPost extends Base { constructor(ctx, env) { super(ctx, { ...env, ...fake }) } }
export default { fetch: (request, env, ctx) => Site.fetch(request, { ...env, ...fake }, ctx) }
`
const openai = '2133960979360985268', thso = '2134009075126161575'

async function site(t, { browser, web = () => new Response(null, { status: 503 }), limited = false }) {
  const calls = []
  const mf = mk({
    main: 'test.js',
    modules: {
      'test.js': { type: 'esm', contents: main },
      ...Object.fromEntries(['index', 'sandbox', 'video', 'post', 'widget'].map(name => [name + '.js', { type: 'esm', contents: built(name + '.js').toString() }])),
      'sharing.wasm': { type: 'wasm', contents: built('sharing.wasm') }
    },
    env: { POSTS: { type: 'durable-object', worker: 'probe', exportName: 'PublicPost' } },
    extra: { exports: { PublicPost: { type: 'durable-object', storage: 'sqlite' } } },
    outbound: async request => {
      const url = new URL(request.url)
      if (url.host !== 'browser.test') { calls.push(url.host + url.pathname); return web(url) }
      const body = await request.json()
      if (url.pathname === '/limit') return new Response(null, { status: limited ? 429 : 200 })
      calls.push(url.pathname === '/close' ? 'close' : body.engine)
      return url.pathname === '/close' ? new Response() : browser(body)
    }
  })
  t.after(() => mf.dispose())
  const read = async (path, headers = { 'User-Agent': 'WhatsApp/2' }) => {
    const start = performance.now()
    const response = await mf.dispatchFetch('https://sharing.sh' + path, { headers, redirect: 'manual' })
    return { status: response.status, headers: response.headers, body: Buffer.from(await response.arrayBuffer()), ms: Math.round(performance.now() - start) }
  }
  return { read, calls }
}
const widget = name => () => Response.json({ result: { body: fixture(name).toString() } }, { headers: { 'cf-browser-session-id': 's' } })
const pages = url => {
  if (url.host === 'publish.x.com') return new Response(fixture(`${url.searchParams.get('url').endsWith(thso) ? 'thso' : 'openai'}.oembed.json`))
  if (url.host === 't.co') return new Response(null, { status: 301, headers: { Location: 'https://twitter.com/OpenAI/status/' + openai } })
  return new Response(fixture(`${url.pathname.endsWith(thso) ? 'thso' : 'openai'}.html`))
}

test('crawlers of one X post share one browser through the Durable Object', async t => {
  const { read, calls } = await site(t, { browser: widget('openai.json'), web: pages })
  const [first, second] = await Promise.all([read('/x/' + openai), read('/x/' + openai)])
  assert.equal(first.status, 200)
  assert.deepEqual(first.body, second.body)
  assert.match(first.body.toString(), /og:video" content="https:\/\/video\.twimg\.com/)
  await read('/x/' + openai)
  assert.deepEqual(calls, ['chromium', 'close', 'x.com/OpenAI/status/' + openai])
})

test('without a browser the post comes from public pages', async t => {
  const { read, calls } = await site(t, { limited: true, web: pages })
  const { body } = await read('/x/' + thso)
  assert.match(body.toString(), /@thsottiaux/)
  await read('/x/' + thso)
  assert.equal(calls.filter(call => call.startsWith('publish')).length, 2)
})

test('a visitor never waits for X', async t => {
  const { read, calls } = await site(t, {})
  assert.equal((await read('/x/' + thso, {})).headers.get('location'), 'https://x.com/i/status/' + thso)
  assert.deepEqual(calls, [])
})

test('an old video link still plays and seeks', async t => {
  const { read } = await site(t, { web: url => {
    try { return new Response(fixture('cdn' + url.pathname)) } catch { return new Response(null, { status: 404 }) }
  } })
  const path = '/media/x/amplify_video/2133954462444339200/tkxUTdWDREqh-cje.mp4'
  const whole = await read(path)
  assert.equal(whole.status, 200)
  assert.deepEqual(whole.body, readFileSync(new URL('../../../x/out/blood.mp4', import.meta.url)))
  const part = await read(path, { Range: 'bytes=-4' })
  assert.equal(part.status, 206)
  assert.deepEqual(part.body, whole.body.subarray(-4))
})
