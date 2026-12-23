const encoder = new TextEncoder()
const decoder = new TextDecoder()
const output = 8192
let wasm

export default async function init({ module_or_path = fetch(new URL('parser.wasm', import.meta.url)) } = {}) {
  const response = await module_or_path
  const { instance } = await WebAssembly.instantiate(await response.arrayBuffer())
  wasm = instance.exports
  wasm.__wasm_call_ctors()
}

function call(name, text) {
  const size = text.length * 3 + output
  const start = wasm.blood_alloc(size, 16) >>> 0
  const { written } = encoder.encodeInto(text, new Uint8Array(wasm.memory.buffer, start, size))
  const end = start + written
  const length = wasm[name](start, written, end, output)
  const result = length ? decoder.decode(new Uint8Array(wasm.memory.buffer, end, length)) : undefined
  wasm.blood_free(start, size)
  return result
}

export const shorten = input => call('shorten', input)
export const resolve_input = input => call('resolve_input', input)
export const destination = (path, agent) => call('destination', agent + '\n' + path)
