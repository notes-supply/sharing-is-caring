import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { site } from './site.mjs'

const media = process.env.X_MEDIA

test('an old video link still plays and seeks', { skip: !media && 'Set X_MEDIA to a folder with recorded segments' }, async t => {
  const { read } = await site(t, { web: ({ pathname }) => {
    try { return new Response(readFileSync(media + '/fixtures/cdn' + pathname)) } catch { return new Response(null, { status: 404 }) }
  } })
  const path = '/media/x/amplify_video/2133954462444339200/tkxUTdWDREqh-cje.mp4'
  const whole = await read(path)
  assert.equal(whole.status, 200)
  assert.deepEqual(whole.body, readFileSync(media + '/out/blood.mp4'))
  const part = await read(path, { Range: 'bytes=-4' })
  assert.equal(part.status, 206)
  assert.deepEqual(part.body, whole.body.subarray(-4))
  assert.equal((await read(path.replace('cje', 'cjf'))).status, 502)
})
