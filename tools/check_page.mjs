// Checks a built page against the native build: node tools/check_page.mjs PAGE REPLAYS
//
// Every frame of every replay has to have the same state and the same pixels. Memory must not grow
// while playing, however long. And damaged replays must be refused, not crash.
import { readFileSync } from 'node:fs'
import { FRAME_TIME, openPage } from './page_module.mjs'

const [pagePath, replaysPath] = process.argv.slice(2)
const page = openPage(pagePath), { blood } = page
const problems = []

const games = readFileSync(replaysPath, 'utf8').trim().split('\n').map(line => {
  const [replay, frames, score, all] = line.split(' ')
  return { replay, frames: +frames, score, all: BigInt(all) }
})

// The same mixing as in kit/hash.blood, eight bytes at a time.
const mix = (hash, number) => {
  number = BigInt.asUintN(64, number)
  for (let i = 0n; i < 64n; i += 8n) hash = BigInt.asUintN(64, (hash ^ (number >> i & 255n)) * 0x100000001b3n)
  return hash
}
let compared = 0
for (const game of games) {
  if (!page.watch(game.replay)) { problems.push('refused: ' + game.replay.slice(0, 40)); continue }
  let all = 0xcbf29ce484222325n, frames = 0, time = 0
  while (((frames ? 0 : 1) || (page.last & 3) === 1) && frames < 500000) {
    page.last = page.frame(time += FRAME_TIME)
    all = mix(mix(all, blood.bc_state_hash(page.page)), blood.bc_screen_hash(page.page))
    frames++
  }
  compared += frames
  if (frames !== game.frames || all !== game.all || !page.read(7).startsWith(game.score + ' point'))
    problems.push(`different: ${game.replay.slice(0, 40)} ${frames} frames, ${page.read(7)}`)
}
console.log(`${games.length} games, ${compared} frames compared with the native build`)

// Memory: play the longest game again and again.
const longest = games.reduce((a, b) => a.frames > b.frames ? a : b)
const sizes = []
let played = 0
for (let i = 0; i < 12; i++) {
  page.watch(longest.replay)
  let time = 0
  do { page.last = page.frame(time += FRAME_TIME); played++ } while ((page.last & 3) === 1)
  sizes.push(page.memorySize())
}
console.log(`memory: ${sizes[0]} bytes, and ${sizes.at(-1)} after ${played} more frames (${(played / 3600).toFixed(0)} minutes of play)`)
if (sizes.at(-1) !== sizes[0]) problems.push('memory grew: ' + sizes)

// Damaged replays: one letter changed, cut short, or random.
let random = 12345
const below = n => { random = Math.imul(random, 1103515245) + 12345 >>> 0; return (random >>> 8) % n }
let refused = 0
const before = page.memorySize()
for (let i = 0; i < 20000; i++) {
  const text = [...games[below(3)].replay]
  const kind = below(3)
  if (kind === 0) text[below(text.length)] = String.fromCharCode(33 + below(90))
  if (kind === 1) text.length = below(text.length)
  if (kind === 2) for (let k = 0; k < 9; k++) text[below(text.length)] = 'bloodcade.0é🩸'[below(12)]
  const isSame = games.some(game => game.replay === text.join(''))
  if (page.watch(text.join('')) !== isSame) problems.push('a damaged replay was played: ' + text.join('').slice(0, 60))
  else if (!isSame) refused++
}
console.log(`${refused} damaged replays refused`)
if (page.memorySize() !== before) problems.push('memory grew while reading damaged replays')

for (const problem of problems.slice(0, 10)) console.log('PROBLEM ' + problem)
process.exit(problems.length ? 1 : 0)
