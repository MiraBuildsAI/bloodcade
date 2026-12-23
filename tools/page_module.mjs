// Runs the Blood module out of a built page in node, without a browser.
import { readFileSync } from 'node:fs'
import { inflateRawSync } from 'node:zlib'

export const FRAME_TIME = 1000 / 60
const PIXELS = 144 * 192

/// The module inside a built page, or a .wasm file as it is.
export const readModule = path => {
  const bytes = readFileSync(path)
  if (path.endsWith('.wasm')) return bytes
  const packed = /<script id="module" type="text\/plain">([^<]+)</.exec(bytes.toString())
  if (!packed) throw Error(path + ' has no Blood module in it')
  return inflateRawSync(Buffer.from(packed[1], 'base64'))
}

export const openPage = path => {
  const blood = new WebAssembly.Instance(new WebAssembly.Module(readModule(path)), {}).exports
  blood.__wasm_call_ctors?.()
  const TEXT_BYTES = blood.bc_replay_limit() + 4
  const pixels = blood.blood_alloc(PIXELS * 4, 16) >>> 0, text = blood.blood_alloc(TEXT_BYTES, 16) >>> 0
  const page = blood.bc_open(false)
  return {
    blood, page,
    memorySize: () => blood.memory.buffer.byteLength,
    write: words => new TextEncoder().encodeInto(words, new Uint8Array(blood.memory.buffer, text, TEXT_BYTES)).written,
    read: which => new TextDecoder().decode(new Uint8Array(blood.memory.buffer, text, blood.bc_text(page, which, text, TEXT_BYTES))),
    /// Starts a replay. False when the page refuses it.
    watch(replay) { return !!blood.bc_watch(page, text, this.write(replay), 0, 0) },
    frame: time => blood.bc_frame(page, time, pixels, PIXELS),
  }
}
