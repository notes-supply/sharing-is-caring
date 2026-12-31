const MOST_READ = 256 * 1024

async function track(url, pieces) {
  const last = pieces.at(-1)
  const { status, body } = await fetch(url, { headers: { Range: `bytes=${pieces[0].from}-${last.from + last.bytes - 1}` } })
  if (status !== 206) throw Error('No part of ' + url)
  return { at: pieces[0].from, reader: body.getReader({ mode: 'byob' }) }
}

async function* read(track, { from, bytes }) {
  while (track.at < from + bytes) {
    const left = (track.at < from ? from : from + bytes) - track.at
    const size = Math.min(left, MOST_READ)
    const { value } = await track.reader.read(new Uint8Array(size), { min: size })
    if (value?.length !== size) throw Error('Unfinished')
    if (track.at >= from) yield value
    track.at += size
  }
}

export async function play(head, plan) {
  const urls = plan.filter(line => line.startsWith('https:'))
  const pieces = plan.slice(urls.length).map(line => {
    const [source, from, bytes] = line.split(' ').map(Number)
    return { source, from, bytes }
  })
  const own = source => pieces.filter(piece => piece.source === source)
  const tracks = await Promise.all(urls.map((url, i) => own(i + 1).length ? track(url, own(i + 1)) : undefined))
  const { readable, writable } = new FixedLengthStream(pieces.reduce((sum, { bytes }) => sum + bytes, 0))
  const writer = writable.getWriter()
  const send = async () => {
    for (const piece of pieces) {
      const parts = piece.source ? read(tracks[piece.source - 1], piece) : [head.subarray(piece.from, piece.from + piece.bytes)]
      for await (const part of parts) await writer.write(part)
    }
    await writer.close()
  }
  send().catch(error => {
    writer.abort(error).catch(() => {})
    for (const track of tracks) track?.reader.cancel().catch(() => {})
  })
  return readable
}
