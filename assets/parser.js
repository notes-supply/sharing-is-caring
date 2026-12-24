import packed from './parser.wasm.js'

const encoder = new TextEncoder()
const decoder = new TextDecoder()
const answer = 8192

async function start() {
  const bytes = Uint8Array.from(atob(packed), letter => letter.charCodeAt(0))
  const unpacked = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
  const { instance } = await WebAssembly.instantiate(await new Response(unpacked).arrayBuffer())
  instance.exports.__wasm_call_ctors()
  return instance.exports
}

const parser = start()

async function call(name, input) {
  const wasm = await parser
  const size = input.length * 3 + answer
  const start = wasm.blood_alloc(size, 16) >>> 0
  const { written } = encoder.encodeInto(input, new Uint8Array(wasm.memory.buffer, start, size))
  const length = wasm[name](start, written, start + written, answer)
  const result = decoder.decode(new Uint8Array(wasm.memory.buffer, start + written, length))
  wasm.blood_free(start, size)
  return result || undefined
}

export const shorten = link => call('shorten', link)
export const resolve_input = link => call('resolve_input', link)
export const destination = (path, agent) => call('destination', agent + '\n' + path)
