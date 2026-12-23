import module from './sharing.wasm'

const encoder = new TextEncoder()
const decoder = new TextDecoder()
const ENDED = -1
const TIMED_OUT = -2
const OFFLINE = -3
const MOST_IDLE_BYTES = 16 * 1024 * 1024
const idle = []

const suspending = run => new WebAssembly.Suspending(run)
const fields = lines => {
  const headers = {}
  for (const line of lines ? lines.split('\n') : []) {
    const colon = line.indexOf(': ')
    headers[line.slice(0, colon)] = line.slice(colon + 2)
  }
  return headers
}

class Sandbox {
  constructor() {
    const env = {
      js_answer: (status, headers, headersLength, body, bodyLength) => {
        this.response = new Response(bodyLength ? this.bytes(body, bodyLength).slice() : null, { status, headers: fields(this.text(headers, headersLength)) })
      },
      js_now: () => Date.now(),
      js_keep: (name, nameLength, key, keyLength, value, valueLength, ttl) => {
        const url = this.text(key, keyLength)
        const entry = new Response(this.bytes(value, valueLength).slice(), { headers: { 'Cache-Control': 'public, max-age=' + ttl } })
        this.job.waitUntil(caches.open(this.text(name, nameLength)).then(cache => cache.put(url, entry)))
      },
      js_cached: (name, nameLength, key, keyLength) => {
        const url = this.text(key, keyLength)
        return this.open(caches.open(this.text(name, nameLength)).then(cache => cache.match(url)))
      },
      js_fetch: (url, urlLength, headers, headersLength, ms) => this.open(fetch(this.text(url, urlLength), {
        headers: fields(this.text(headers, headersLength)), redirect: 'manual', signal: AbortSignal.timeout(ms)
      })),
      js_post: (path, length, ms) => this.open(this.job.post(this.text(path, length), AbortSignal.timeout(ms))),
      js_visitor: () => this.open(Promise.resolve(this.job.request)),
      js_next: suspending(async () => {
        while (!this.arrived.length) await new Promise(resolve => { this.wake = resolve })
        return this.arrived.shift()
      }),
      js_head: (id, out, capacity) => {
        const { failure, response } = this.sources[id]
        if (failure || !response) return failure ?? OFFLINE
        const lines = [response.status ?? 200, ...Array.from(response.headers, pair => pair.join(': '))]
        return encoder.encodeInto(lines.join('\n'), this.bytes(out, capacity)).written
      },
      js_read: (id, out, capacity) => {
        const source = this.sources[id]
        if (source.failure) return source.failure
        if (source.chunk?.length) {
          const part = source.chunk.subarray(0, capacity)
          this.bytes(out, capacity).set(part)
          source.chunk = source.chunk.subarray(part.length)
          return part.length
        }
        source.reader ??= source.response.body?.getReader()
        if (source.ended || !source.reader) return ENDED
        this.expect(id, source.reader.read().then(({ done, value }) => ({ ended: done, chunk: value })))
        return 0
      },
      js_close: id => {
        const { reader, response } = this.sources[id]
        const body = reader ?? response?.body
        body?.cancel().catch(() => {})
      },
      js_load: suspending((paths, length) => this.job.load(this.text(paths, length).split('\n')).then(() => 1, () => 0)),
      js_part_len: part => this.job.parts[part].byteLength,
      js_part_read: (part, from, out, length) => this.bytes(out, length).set(this.job.parts[part].subarray(from, from + length)),
      js_movie: (head, headLength, slices, count) =>
        this.job.movie(this.bytes(head, headLength).slice(), new Uint32Array(this.wasm.memory.buffer, slices, count).slice())
    }
    this.wasm = new WebAssembly.Instance(module, { env }).exports
    this.wasm.__wasm_call_ctors()
  }

  bytes(at, length) { return new Uint8Array(this.wasm.memory.buffer, at >>> 0, length >>> 0) }
  text(at, length) { return decoder.decode(this.bytes(at, length)) }

  open(pending) {
    const id = this.sources.push({}) - 1
    this.expect(id, pending.then(response => ({ response })))
    return id
  }

  expect(id, pending) {
    const { sources, arrived } = this
    pending.catch(error => ({ failure: error?.name === 'TimeoutError' ? TIMED_OUT : OFFLINE })).then(news => {
      Object.assign(sources[id], news)
      arrived.push(id)
      if (arrived === this.arrived) this.wake?.()
    })
  }

  begin(input, job) {
    this.job = job
    this.sources = []
    this.arrived = []
    this.capacity = input.length * 3
    this.input = this.wasm.blood_alloc(this.capacity, 16)
    this.length = encoder.encodeInto(input, this.bytes(this.input, this.capacity)).written
    return this
  }

  end() {
    this.wasm.blood_free(this.input, this.capacity)
    const { response } = this
    this.job = this.sources = this.arrived = this.response = this.wake = null
    if (idle.reduce((sum, { size }) => sum + size, this.size) <= MOST_IDLE_BYTES) idle.push(this)
    return response
  }

  get size() { return this.wasm.memory.buffer.byteLength }

  trapped(error) {
    const at = this.wasm.__blood_last_trap_ptr() >>> 0
    const [kind, expression, name, length] = new Uint32Array(this.wasm.memory.buffer, at, 4)
    console.error('Blood trap', kind, 'in', length ? this.text(name, length) : name, 'at', expression, String(error))
  }
}

export const open = (input, job) => (idle.pop() ?? new Sandbox()).begin(input, job)

export async function run(name, sandbox) {
  try {
    const status = await WebAssembly.promising(sandbox.wasm[name])(sandbox.input, sandbox.length)
    return [sandbox.end(), status]
  } catch (error) {
    sandbox.trapped(error)
    throw error
  }
}

idle.push(new Sandbox())
export const layout = idle[0].wasm.edge_layout()
