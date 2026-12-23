import module from './sharing.wasm'

const encoder = new TextEncoder()
const decoder = new TextDecoder()
const OFFLINE = -1
const TIMED_OUT = -2
const MOST_IDLE = 16
const MOST_MEMORY = 4 * 1024 * 1024
const idle = []

const failure = error => error?.name === 'TimeoutError' ? TIMED_OUT : OFFLINE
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
      js_fetch: (url, urlLength, headers, headersLength, ms) =>
        this.track(fetch(this.text(url, urlLength), { headers: fields(this.text(headers, headersLength)), redirect: 'manual', signal: AbortSignal.timeout(ms) })),
      js_cached: (name, nameLength, key, keyLength) => {
        const url = this.text(key, keyLength)
        return this.track(caches.open(this.text(name, nameLength)).then(cache => cache.match(url)))
      },
      js_keep: (name, nameLength, key, keyLength, value, valueLength, ttl) => {
        const url = this.text(key, keyLength)
        const entry = new Response(this.bytes(value, valueLength).slice(), { headers: { 'Cache-Control': 'public, max-age=' + ttl } })
        this.job.waitUntil(caches.open(this.text(name, nameLength)).then(cache => cache.put(url, entry)))
      },
      js_post: (id, length) => this.track(this.job.post(this.text(id, length))),
      js_widget: (engine, id, length) => this.track(this.job.widget(engine, this.text(id, length))),
      js_wait: suspending(async id => {
        const source = this.sources[id]
        try {
          source.response = await source.pending
          return source.response?.status ?? OFFLINE
        } catch (error) {
          return failure(error)
        }
      }),
      js_next: suspending(ms => {
        const open = this.sources.flatMap((source, id) => source.pending && !source.taken ? [source.pending.then(() => id, () => id)] : [])
        let timer
        const late = new Promise(resolve => { timer = setTimeout(resolve, ms, -1) })
        return Promise.race([...open, late]).then(id => {
          clearTimeout(timer)
          if (id >= 0) this.sources[id].taken = true
          return id
        })
      }),
      js_headers: (id, out, capacity) => {
        const lines = Array.from(this.sources[id].response.headers, pair => pair.join(': ')).join('\n')
        return encoder.encodeInto(lines, this.bytes(out, capacity)).written
      },
      js_read: suspending(async (id, out, capacity) => {
        const source = this.sources[id]
        try {
          if (!source.chunk?.length) {
            source.reader ??= source.response.body?.getReader()
            source.chunk = (await source.reader?.read())?.value
          }
          const part = source.chunk?.subarray(0, capacity) ?? []
          this.bytes(out, capacity).set(part)
          source.chunk = source.chunk?.subarray(part.length)
          return part.length
        } catch (error) {
          return failure(error)
        }
      }),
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
  track(pending) {
    pending.catch(() => {})
    return this.sources.push({ pending }) - 1
  }

  begin(input, job) {
    this.job = job
    this.sources = [{ response: job.request }]
    this.capacity = input.length * 3
    this.input = this.wasm.blood_alloc(this.capacity, 16)
    this.length = encoder.encodeInto(input, this.bytes(this.input, this.capacity)).written
    return this
  }

  end() {
    this.wasm.blood_free(this.input, this.capacity)
    const { response } = this
    this.job = this.sources = this.response = null
    if (idle.length < MOST_IDLE && this.wasm.memory.buffer.byteLength <= MOST_MEMORY) idle.push(this)
    return response
  }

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
