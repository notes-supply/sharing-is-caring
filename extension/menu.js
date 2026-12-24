import { resolve_input, shorten } from './parser.js'

const origin = 'https://sharing.sh'
let clear
let queue = Promise.resolve()

const post = (path, body) => fetch(origin + path, {
  method: 'POST', body, credentials: 'omit', redirect: 'error', signal: AbortSignal.timeout(10000)
})

async function shortPath(link) {
  const path = await shorten(link)
  if (path) return path
  const body = await resolve_input(link)
  if (!body) return
  const response = await post('/link', body)
  if (!response.ok) throw Error('Unavailable')
  return response.text()
}

async function copy(text) {
  if (!await chrome.offscreen.hasDocument()) {
    await chrome.offscreen.createDocument({
      url: 'copy.html', reasons: ['CLIPBOARD'], justification: 'Copy the link selected in the context menu.'
    })
  }
  try {
    if (!await chrome.runtime.sendMessage({ text })) throw Error('Copy failed')
  } finally {
    await chrome.offscreen.closeDocument()
  }
}

function show(badge, title) {
  clearTimeout(clear)
  chrome.action.setBadgeText({ text: badge })
  chrome.action.setTitle({ title })
  clear = setTimeout(() => {
    chrome.action.setBadgeText({ text: '' })
    chrome.action.setTitle({ title: 'Copy with sharing.sh' })
  }, 3000)
}

async function share(url) {
  try {
    const path = await shortPath(url.startsWith(origin + '/') ? url.slice(origin.length) : url)
    if (!path) return show('N/A', 'Unsupported link')
    await copy(origin + path)
    show('✓', 'Sharing link copied')
    post('/preview', path).catch(() => {})
  } catch {
    show('!', 'Could not copy this link')
  }
}

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.removeAll(() => chrome.contextMenus.create({
    id: 'copy', title: 'Copy sharing.sh link', contexts: ['link', 'page']
  }))
})

chrome.contextMenus.onClicked.addListener(info => {
  queue = queue.then(() => share(info.linkUrl || info.pageUrl))
  return queue
})
