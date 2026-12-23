// Prints the sizes of a built page and the time of a frame in V8, the engine of Chrome and node:
// node tools/measure_page.mjs PAGE REPLAYS
import { readFileSync } from 'node:fs'
import { brotliCompressSync, constants, gzipSync } from 'node:zlib'
import { FRAME_TIME, openPage, readModule } from './page_module.mjs'

const [pagePath, replaysPath] = process.argv.slice(2)
const kb = bytes => (bytes / 1000).toFixed(1) + ' KB'
for (const [name, bytes] of [['page', readFileSync(pagePath)], ['Blood module', readModule(pagePath)]]) {
  const brotli = brotliCompressSync(bytes, { params: { [constants.BROTLI_PARAM_SIZE_HINT]: bytes.length } })
  console.log(`${name}: ${kb(bytes.length)}, gzip ${kb(gzipSync(bytes, { level: 9 }).length)}, brotli ${kb(brotli.length)}`)
}

const page = openPage(pagePath)
// The last replay of each game is its longest one.
const replays = new Map(readFileSync(replaysPath, 'utf8').trim().split('\n').map(line => [line.split('.')[1], line.split(' ')[0]]))
const runs = 3, us = time => time.toFixed(1) + ' us'
for (const [name, replay] of replays) {
  const times = []
  // The first run lets V8 finish compiling and isn't counted.
  for (let i = 0; i <= runs; i++) {
    page.watch(replay)
    let time = 0, last
    do {
      const start = performance.now()
      last = page.frame(time += FRAME_TIME)
      if (i > 0) times.push((performance.now() - start) * 1000)
    } while ((last & 3) === 1)
  }
  times.sort((a, b) => a - b)
  const mean = times.reduce((a, b) => a + b) / times.length
  console.log(`${name} in V8: ${times.length / runs} frames, ${runs} times. One frame takes ${us(mean)} on average, ${us(times[times.length >> 1])} in the middle, 1 in 1000 more than ${us(times[times.length - Math.ceil(times.length / 1000)])}.`)
}
