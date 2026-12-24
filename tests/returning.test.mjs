import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { browser, host } from './browser.mjs'
import { sleep } from './site.mjs'

const assets = fileURLToPath(new URL('../assets', import.meta.url))

test('a returning visitor opens links without the site and gets a new parser by clicking', async t => {
  const site = await host(t, assets)
  const { open, run } = await browser(t)
  await open(site.url)
  await run('navigator.serviceWorker.ready.then(() => {})')
  site.offline = true
  assert.equal(await open(site.url + '/x/jack/20?s=19'), 'https://x.com/jack/status/20')

  const parser = await readFile(assets + '/parser.js', 'utf8')
  site.changed['parser.js'] = parser.replace(/(call\('destination'.*\))/, "$1.then(url => url + '?new')")
  site.offline = false
  site.asked.length = 0
  await open(site.url + '/x/jack/21')
  await sleep(3000)
  assert.ok(site.asked.includes('/parser.js') && !site.asked.includes('/x/jack/21'), site.asked.join())
  site.offline = true
  assert.equal(await open(site.url + '/x/jack/22'), 'https://x.com/jack/status/22?new')
})

test('the service worker keeps shared text on the device and leaves other requests to the site', async t => {
  const site = await host(t, assets)
  const { open, run } = await browser(t)
  await open(site.url)
  await run('navigator.serviceWorker.ready.then(() => {})')
  const link = 'https://soundcloud.com/excision/robokitty?x=1&y=a+b#t=1:23'
  for (const fields of [{ url: link }, { title: 'Robo Kitty', text: 'Robo Kitty\n' + link }, { title: link },
    { text: 'Just text' }]) {
    await open(site.url)
    site.asked.length = 0
    await run(`{
      const form = document.body.appendChild(document.createElement('form'))
      form.method = 'POST'
      form.action = '/receive'
      form.noValidate = true
      for (const [name, value] of Object.entries(${JSON.stringify(fields)})) {
        const input = form.appendChild(document.createElement('textarea'))
        Object.assign(input, { name, value })
      }
      form.submit()
    }`)
    await sleep(500)
    const wanted = fields.text === 'Just text' ? '' : link
    assert.equal(await run('document.querySelector("input").value'), wanted)
    assert.ok(!site.asked.includes('/receive'))
  }
  for (const path of ['/index.md', '/example.org/a', '/on.soundcloud.com/Token', '/media/instagram/abc/1.jpg']) {
    site.asked.length = 0
    assert.equal(await open(site.url + path), site.url + path)
    assert.ok(site.asked.includes(path))
  }
})
