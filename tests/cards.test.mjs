import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { brotliDecompressSync } from 'node:zlib'
import { fixture, site } from './site.mjs'

const most = 0.75

test('every card draws within the stack', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'cards-'))
  t.after(() => rmSync(dir, { recursive: true }))
  const text = brotliDecompressSync(fixture('cards.jsonl.br')).toString()
  writeFileSync(join(dir, 'cards.jsonl'), text)
  const pack = new URL('../build/pages', import.meta.url).pathname
  const packed = execFileSync(pack, ['pack', join(dir, 'cards.jsonl')], { maxBuffer: 1 << 26 }).toString().split('\n')
  const cases = text.trim().split('\n').map(line => JSON.parse(line))
  const { read, kept, keep, memory } = await site(t, {
    web: ({ host, pathname }) => host === 'avatars.githubusercontent.com'
      ? new Response(readFileSync(new URL('fixtures/avatars/' + pathname.split('/').pop(), import.meta.url)))
      : new Response(null, { status: 503 })
  })
  let deepest = { used: 0 }, largest = 0, drawn = 0
  const wrong = []
  for (const [i, { name, path, sha1 }] of cases.entries()) {
    const url = 'https://card' + i + '.invalid' + path
    await read(url)
    const [shelf, key] = (await kept()).at(-1)
    await keep(shelf, key, Buffer.from(packed[i], 'base64'))
    await memory()
    const { status, body } = await read(url)
    const [{ stack, used, memory: size }] = await memory()
    if (used > deepest.used) deepest = { name, used, stack }
    largest = Math.max(largest, size)
    if (status === 200) drawn++
    const got = status === 200 ? createHash('sha1').update(body).digest('hex') : null
    if (got !== sha1) wrong.push(name + ' ' + status + (status === 200 ? '' : ' ' + body))
  }
  t.diagnostic(drawn + ' of ' + cases.length + ' drawn, deepest stack ' + deepest.used + ' of ' + deepest.stack + ' bytes (' + deepest.name + '), largest instance ' + largest + ' bytes')
  assert.deepEqual(wrong, [])
  assert.ok(deepest.used <= most * deepest.stack)
})
