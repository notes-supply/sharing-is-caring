import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import { destination, resolve_input, shorten } from '../assets/parser.js'
import { preview, previewCard, researchRecord } from '../assets/preview.js'
import { linkLanguages, previewInput, registerShareTool, repositoryInput, selectLines, shareLink } from '../assets/share.js'

const origin = 'https://sharing.sh'
const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8')

test('every example in the guides shortens as written and opens a site', async () => {
  const { requestBody, responses } = JSON.parse(read('assets/openapi.json')).paths['/link'].post
  const examples = [[requestBody.content['text/plain'].example, responses[200].content['text/plain'].example]]
  for (const [, link, path] of read('assets/index.md').matchAll(/^\| `(https:\/\/[^`]+)` \| `(\/[^`]+)` \|$/gm)) examples.push([link, path])
  for (const [, link, path] of read('README.md').matchAll(/^\| `(https:\/\/[^`]+)` \| \[.*?\]\(https:\/\/sharing\.sh(\/[^)]+)\)/gm)) examples.push([link, path])
  assert.ok(examples.length >= 29)
  for (const [link, path] of examples) {
    assert.equal(await shorten(link), path)
    assert.match(await destination(path, 'Mozilla/5.0'), /^https:\/\//)
  }
})

test('a link keeps what matters and moves between languages', async () => {
  const video = 'https://youtu.be/jNQXAC9IVRw?si=discard&t=5s'
  const pair = origin + '/sv,es/jNQXAC9IVRw?t=5'
  for (const [input, languages, wanted] of [
    [video, undefined, '/jNQXAC9IVRw?t=5'],
    [origin + '/' + video, undefined, '/jNQXAC9IVRw?t=5'],
    [video, ['sv', 'es'], '/sv,es/jNQXAC9IVRw?t=5'],
    [pair, undefined, '/sv,es/jNQXAC9IVRw?t=5'],
    [pair, ['de'], '/de/jNQXAC9IVRw?t=5'],
    [pair, [], '/jNQXAC9IVRw?t=5'],
    [origin + '/tt/hull/photo/67183', ['sv'], '/sv/tt/hull/photo/67183'],
    [origin + '/sv/gh/o/r', undefined, '/gh/o/r'],
    ['https://hf.co/blog/smolagents', ['sv'], '/sv/hf/blog/smolagents'],
    ['https://hf.co/o/r', ['sv'], undefined],
    ['https://example.org/a', undefined, undefined],
    [video, ['en', 'en'], undefined],
    [video, ['xx'], undefined],
    [video, ['sv', 'es', 'ja'], undefined],
    [video, ['x/20'], undefined]
  ]) assert.equal(await shareLink(input, origin, languages), wanted && origin + wanted, input + ' ' + languages)
  for (const [path, codes] of [['/sv,es/x/20', ['sv', 'es']], ['/sv/status/20', []], ['/sc/a/b', []], ['/rd/1', []],
    ['/tt/1', []], ['/gh/o/r', []]]) {
    assert.deepEqual(linkLanguages(origin + path, origin), codes)
  }
})

test('only app links ask the site, without their tracking', async t => {
  const answers = [new Response('/sv/rd/15iyszj'), new Response('Bad', { status: 400 }),
    new Response('Busy', { status: 503 })]
  const fetch = t.mock.method(globalThis, 'fetch', async () => answers.shift())
  assert.equal(await shareLink('redd.it/173399', origin), origin + '/rd/173399')
  assert.equal(await shareLink('on.soundcloud.com/Token?secret_token', origin), undefined)
  assert.equal(fetch.mock.callCount(), 0)
  assert.equal(await shareLink('/sv/www.reddit.com/r/comics/s/TjDGhcl22d?share_id=1', origin), origin + '/sv/rd/15iyszj')
  assert.equal(await shareLink('on.soundcloud.com/Bad', origin), undefined)
  await assert.rejects(shareLink('on.soundcloud.com/Busy', origin), /unavailable/)
  assert.deepEqual(fetch.mock.calls.map(({ arguments: [url, { body }] }) => [url, body]), [
    ['/link', '/sv/https://www.reddit.com/r/comics/s/TjDGhcl22d'], ['/link', 'https://on.soundcloud.com/Bad'], ['/link',
      'https://on.soundcloud.com/Busy']
  ])
  assert.equal(await destination('/www.reddit.com/r/comics/s/TjDGhcl22d', 'Mozilla/5.0'), undefined)
})

test('files offer their lines, whatever the address looks like', () => {
  const file = 'https://github.com/o/r/blob/dev/cli%2Fui.blood'
  const short = origin + '/gh/o/r/b/dev/cli/ui.blood'
  assert.equal(selectLines(file, origin, 21, 23), file + '#L21-L23')
  assert.equal(selectLines(short + '?L21-L23', origin, 3), short + '?L3')
  assert.equal(selectLines(short + '?plain=1&L21-L23', origin), short + '?plain=1')
  assert.deepEqual(repositoryInput(file + '#L21-L23', origin), { file: true, from: '21', to: '23' })
  for (const [link, wanted] of [
    ['https://github.com:443/o/r/blob/main/a.rs', true], ['http://github.com:80/o/r/blob/main/a.rs', true], [short, true],
    ['https://github.com/o/r/pull/42', false], ['https://github.com:80/o/r', undefined], [origin + '/x/20', undefined],
    ['https://hf.co:443/o/r/blob/main/a.json', true], ['https://hf.co/datasets/o/blob/raw/main/blob/a', false],
    [origin + '/hf/spaces/o/r/blob/main/a', true],
    ['https://HuggingFace.co/Blog/model/blob/main/a.rs', true], ['https://HF.co/blog/owner/post', undefined], [origin +
      '/sv/hf/posts/a/1', undefined]
  ]) assert.equal(repositoryInput(link, origin)?.file, wanted, link)
})

test('a language chosen before the first link is not kept for the next', () => {
  const chosen = { text: '', languages: ['es'] }
  const blog = 'https://hf.co/blog/x'
  const pasted = previewInput(blog, origin, chosen, 'insertFromPaste')
  assert.deepEqual(pasted.languages, ['es'])
  assert.deepEqual(previewInput(blog + 'y', origin, pasted.pending, 'insertFromPaste').languages, [])
  assert.deepEqual(previewInput(origin + '/sv,fr/x/jack/20', origin, chosen).languages, ['sv', 'fr'])
  assert.deepEqual(previewInput('https://hf.co/o/r', origin, chosen).languages, [])
  const { pending } = previewInput('https://hf.co', origin, chosen, 'insertText')
  assert.deepEqual(previewInput(blog, origin, pending, 'insertText').languages, ['es'])
  assert.deepEqual(previewInput(blog, origin, pending, 'insertFromPaste').languages, [])
})

test('the browser tool for assistants returns the whole address', async () => {
  await registerShareTool(undefined, origin)
  let tool
  await registerShareTool({ registerTool(value) { tool = value } }, origin)
  assert.deepEqual([tool.name, tool.annotations.readOnlyHint], ['create_share_link', true])
  assert.deepEqual(await tool.execute({ url: 'https://youtu.be/jNQXAC9IVRw?t=1m5s', languages: ['sv'] }),
    { url: origin + '/sv/jNQXAC9IVRw?t=65' })
  await assert.rejects(tool.execute({ url: 'https://example.org/' }), /Unsupported/)
})

test('copying and looking share one preview, and a failure can be tried again', async t => {
  const found = { component: { type: 17, components: [{ type: 10, content: 'Hi' }] }, discord_message: 'Hi' }
  const answers = [Error('Offline'), new Response(null, { status: 503 }), Response.json(found), Response.json(found)]
  const fetch = t.mock.method(globalThis, 'fetch', async () => {
    const answer = answers.shift()
    if (answer instanceof Error) throw answer
    return answer
  })
  assert.equal(await preview('/x/jack/20'), undefined)
  assert.equal(await preview('/x/jack/20'), undefined)
  assert.deepEqual(await Promise.all([preview('/x/jack/20'), preview('/x/jack/20')]), [found, found])
  assert.equal(fetch.mock.callCount(), 3)
  await preview('/x/jack/21')
  const [url, { method, body, credentials, keepalive }] = fetch.mock.calls.at(-1).arguments
  assert.deepEqual([url, method, body, credentials, keepalive], ['/preview', 'POST', '/x/jack/21', 'omit', true])
})

test('the preview window shows Discord markup and the whole record', t => {
  const element = tag => ({
    tag, style: {}, children: [],
    setAttribute(name, value) { this[name] = value },
    append(...nodes) { this.children.push(...nodes) }
  })
  globalThis.document = { createElement: element }
  t.after(() => { delete globalThis.document })
  const text = node => typeof node === 'string' ? node : node.textContent ?? node.children.map(text).join('')
  const find = (node, test) => test(node) ? node : node.children?.map(child => find(child, test)).find(Boolean)
  const source = 'https://arxiv.org/abs/1706.03762'
  const card = previewCard({ accent_color: 1,
    components: [{ type: 10, content: '## A \\[part 1\\] & **A\\_B**\n-# [arXiv](' + source + ')' }] })
  assert.equal(text(card), 'A [part 1] & A_BarXiv')
  assert.equal(find(card, ({ tag }) => tag === 'a').href, source)
  const authors = Array.from({ length: 77 }, (_, i) => 'Author ' + (i + 1))
  const abstract = 'Long paper. '.repeat(600)
  const record = researchRecord({
    title: 'A', source, kind: 'PubMed', publication_type: 'Retracted Publication', authors, abstract, citation: 'Source.',
    topics: [], facts: [], resources: [['PDF', source.replace('/abs/', '/pdf/')]]
  })
  for (const part of ['PubMed · Retracted Publication', authors.join(', '), abstract, 'OriginalPDF',
    'Source.']) assert.ok(text(record).includes(part), part)
})

test('the extension copies one link at a time and prepares its preview', async () => {
  const copied = [], asked = [], badges = []
  let click, open = false
  const chrome = {
    contextMenus: { onClicked: { addListener(listener) { click = listener } } },
    action: { setBadgeText: ({ text }) => badges.push(text), setTitle() {} },
    runtime: { onInstalled: { addListener() {} }, async sendMessage({ text }) { return copied.push(text) } },
    offscreen: {
      hasDocument: async () => open,
      async createDocument() { assert.ok(!open); open = true },
      async closeDocument() { assert.ok(open); open = false }
    }
  }
  const fetch = async (url, { body }) => {
    asked.push(url.slice(origin.length) + ' ' + body)
    return new Response('/sc/a/b')
  }
  const menu = read('extension/menu.js').replace(/^import .*$/m, '')
  runInNewContext(menu, { chrome, shorten, resolve_input, fetch, AbortSignal, setTimeout() {}, clearTimeout() {} })
  await Promise.all(['https://x.com/jack/status/20?s=19', 'https://on.soundcloud.com/abc',
    'https://example.org/'].map(linkUrl => click({ linkUrl })))
  assert.deepEqual(copied, [origin + '/x/jack/20', origin + '/sc/a/b'])
  assert.deepEqual(asked, ['/preview /x/jack/20', '/link https://on.soundcloud.com/abc', '/preview /sc/a/b'])
  assert.deepEqual(badges, ['✓', '✓', 'N/A'])
  assert.equal(open, false)
})
