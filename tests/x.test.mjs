import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fixture, site, sleep, stalled } from './site.mjs'

const openai = '2133960979360985268', thso = '2134009075126161575'

const post = (name, wait = 0) => async () => {
  await sleep(wait)
  return Response.json({ result: { body: fixture('x/' + name + '.json').toString() } }, { headers: { 'cf-browser-session-id': 's' } })
}

function pages(url) {
  const name = decodeURIComponent(url).includes(thso) ? 'thso' : 'openai'
  if (url.host === 'publish.x.com') return new Response(fixture('x/' + name + '.oembed.json'))
  if (url.host === 't.co') return new Response(null, { status: 301, headers: { Location: 'https://twitter.com/OpenAI/status/' + openai } })
  return new Response(fixture('x/' + name + '.html'))
}

test('crawlers of one post share one browser and its answer', async t => {
  const { read, calls } = await site(t, { browser: post('openai'), web: pages })
  const [first, second] = await Promise.all([read('/x/' + openai), read('/x/' + openai)])
  assert.equal(first.status, 200)
  assert.deepEqual(first.body, second.body)
  assert.match(first.body.toString(), /og:video" content="https:\/\/video\.twimg\.com/)
  await read('/x/' + openai)
  assert.deepEqual(calls, ['chromium', 'close', 'x.com/OpenAI/status/' + openai])
})

test('without a browser the post comes from public pages and is completed a minute later', async t => {
  let busy = true
  const web = url => pages(url)
  const { read, calls, later } = await site(t, { web, browser: () => busy ? new Response(null, { status: 429 }) : post('thso')() })
  const { body } = await read('/x/' + thso)
  assert.match(body.toString(), /@thsottiaux/)
  await sleep(100)
  busy = false
  calls.length = 0
  await read('/x/' + thso)
  assert.deepEqual(calls, [])
  await later(61)
  assert.deepEqual((await read('/x/' + thso)).body, body)
  await sleep(500)
  assert.deepEqual(calls, ['chromium', 'close'])
  assert.notDeepEqual((await read('/x/' + thso)).body, body)
})

test('an expired post is served at once everywhere', async t => {
  let wait = 0
  const { read, calls, later, forget } = await site(t, { browser: () => post('thso', wait)() })
  const { body } = await read('/x/' + thso)
  wait = 900
  await later(301)
  await forget()
  const again = await read('/x/' + thso)
  assert.deepEqual(again.body, body)
  assert.ok(again.ms < 400, again.ms + ' ms')
  await sleep(1200)
  assert.equal(calls.filter(call => call === 'chromium').length, 2)
})

test('a visitor never waits for X', async t => {
  const { read, calls } = await site(t)
  assert.equal((await read('/x/' + thso, {})).headers.get('location'), 'https://x.com/i/status/' + thso)
  assert.deepEqual(calls, [])
})

test('a second browser helps when the first is slow or fails', async t => {
  const { read, calls } = await site(t, { browser: ({ engine }) => engine === 'kitesurf' ? post('openai')() : post('openai', 3500)() })
  const { status, ms } = await read('/x/' + openai)
  assert.equal(status, 200)
  assert.ok(ms > 1200 && ms < 2600, ms + ' ms')
  assert.equal(calls.filter(call => call === 'kitesurf').length, 1)
  const broken = await site(t, { browser: ({ engine }) => engine === 'kitesurf' ? post('openai')() : Response.json({ result: { body: '{}' } }) })
  const found = await broken.read('/x/' + openai)
  assert.equal(found.status, 200)
  assert.ok(found.ms < 1200, found.ms + ' ms')
})

test('public pages answer when no browser does', async t => {
  const { read } = await site(t, { browser: post('thso', 9000), web: pages })
  const { body, ms } = await read('/x/' + thso)
  assert.match(body.toString(), /@thsottiaux/)
  assert.ok(ms < 5000, ms + ' ms')
})

test('a stalled side page does not hold up the browser', async t => {
  await Promise.all(['publish.x.com', 'x.com'].map(async host => {
    const { read } = await site(t, { browser: post('thso', 1900), web: url => url.host === host ? stalled() : pages(url) })
    const { status, ms } = await read('/x/' + thso)
    assert.equal(status, 200)
    assert.ok(ms < 2600, host + ' ' + ms + ' ms')
  }))
})

test('when everything stalls the crawler gets the link in time', async t => {
  const { read } = await site(t, { browser: post('thso', 9000), web: () => stalled() })
  const { status, ms } = await read('/x/' + thso)
  assert.equal(status, 307)
  assert.ok(ms < 6800, ms + ' ms')
})

test('a denied post starts one browser and is remembered', async t => {
  const { read, calls } = await site(t, { browser: () => Response.json({ result: { status: 404 } }), web: pages })
  assert.equal((await read('/x/' + openai)).status, 307)
  await sleep(100)
  const { status, ms } = await read('/x/' + openai)
  assert.equal(status, 307)
  assert.ok(ms < 200, ms + ' ms')
  assert.deepEqual(calls, ['chromium'])
})

const failures = {
  'fails': source => source.replace('async refresh(id) {', "$& throw Error('failed')"),
  'has another layout': source => source.replace('Response((saved', "Response('{}' + (saved"),
  'never answers': source => source.replace('async refresh(id) {', '$& await new Promise(() => {})')
}
for (const [name, change] of Object.entries(failures)) {
  test('the site reads the public page itself when the X object ' + name, async t => {
    const { read } = await site(t, { browser: () => new Response(null, { status: 503 }), web: pages, patch: { 'post.js': change } })
    const { status, body, ms } = await read('/x/' + thso)
    assert.equal(status, 200)
    assert.match(body.toString(), /@thsottiaux/)
    assert.ok(ms < 6800, ms + ' ms')
  })
}
