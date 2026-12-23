// Checks one thing about a built page: node tools/check_page.mjs PAGE REPLAYS PART [GAME]
//
//     frames    every frame of every replay has the same state and pixels as in the native build
//     memory    memory doesn't grow while playing, however long
//     damaged   damaged replays are refused, and don't crash or eat memory, whichever game was played before
//
// With GAME, only its replays count. So several of these can run at the same time.
import { readFileSync } from 'node:fs'
import { FRAME_TIME, openPage } from './page_module.mjs'

const [pagePath, replaysPath, part, only] = process.argv.slice(2)
const page = openPage(pagePath), { blood } = page
const problems = []

const games = readFileSync(replaysPath, 'utf8').trim().split('\n').map(line => {
  const [replay, frames, score, all] = line.split(' ')
  return { replay, frames: +frames, score, all: BigInt(all) }
}).filter(game => !only || game.replay.split('.')[1] === only)

// The same mixing as in kit/hash.blood, eight bytes at a time.
const mix = (hash, number) => {
  number = BigInt.asUintN(64, number)
  for (let i = 0n; i < 64n; i += 8n) hash = BigInt.asUintN(64, (hash ^ (number >> i & 255n)) * 0x100000001b3n)
  return hash
}
const checkFrames = () => {
  let compared = 0
  for (const game of games) {
    if (!page.watch(game.replay)) { problems.push('refused: ' + game.replay.slice(0, 40)); continue }
    let all = 0xcbf29ce484222325n, frames = 0, time = 0, mode
    do {
      mode = page.frame(time += FRAME_TIME) & 3
      all = mix(mix(all, blood.bc_state_hash(page.page)), blood.bc_screen_hash(page.page))
      frames++
    } while (mode === 1)
    compared += frames
    if (frames !== game.frames || all !== game.all || !page.read(7).startsWith(game.score + ' point'))
      problems.push(`different: ${game.replay.slice(0, 40)} ${frames} frames, ${page.read(7)}`)
  }
  console.log(`${only ?? 'all'}: ${games.length} games, ${compared} frames compared with the native build`)
}

// Memory: play the longest replay of each game again and again. Reading a replay may ask for more, as
// long as that settles after two rounds. Playing itself may not.
const checkMemory = () => {
  const longest = new Map()
  for (const game of games) {
    const name = game.replay.split('.')[1]
    if (!(longest.get(name)?.frames >= game.frames)) longest.set(name, game)
  }
  const sizes = [page.memorySize()]
  let played = 0
  for (let i = 0; i < 4; i++) {
    for (const [name, game] of longest) {
      page.watch(game.replay)
      let time = 0
      page.frame(time += FRAME_TIME)
      const before = page.memorySize()
      do played++; while ((page.frame(time += FRAME_TIME) & 3) === 1)
      if (page.memorySize() !== before) problems.push(`memory grew while playing ${name}, from ${before} to ${page.memorySize()}`)
    }
    sizes.push(page.memorySize())
  }
  console.log(`${only ?? 'all'}: ${sizes[0]} bytes of memory at the start, ${sizes[2]} after two rounds, ${sizes.at(-1)} after ${played} frames (${(played / 3600).toFixed(0)} minutes of play)`)
  if (sizes.at(-1) !== sizes[2]) problems.push('memory goes on growing from round to round: ' + sizes)
}

// Damaged replays: one letter changed, cut short, or random.
const checkDamaged = () => {
  let random = 12345
  const below = n => { random = Math.imul(random, 1103515245) + 12345 >>> 0; return (random >>> 8) % n }
  // The short replays of every game, because a right one is played to its end.
  const short = games.filter(game => game.frames < 6000)
  let refused = 0, before = 0
  for (let i = 0; i < 20000; i++) {
    // The pieces of memory that are left between other ones fill up after a while.
    if (i === 10000) before = page.memorySize()
    const text = [...short[below(short.length)].replay]
    const kind = below(3)
    if (kind === 0) text[below(text.length)] = String.fromCharCode(33 + below(90))
    if (kind === 1) text.length = below(text.length)
    if (kind === 2) for (let k = 0; k < 9; k++) text[below(text.length)] = 'bloodcade.0é🩸'[below(12)]
    const isSame = games.some(game => game.replay === text.join(''))
    if (page.watch(text.join('')) !== isSame) problems.push('a damaged replay was played: ' + text.join('').slice(0, 60))
    else if (!isSame) refused++
  }
  console.log(`${refused} damaged replays refused`)
  if (page.memorySize() !== before) problems.push(`memory goes on growing while reading damaged replays: from ${before} to ${page.memorySize()}`)
}

({ frames: checkFrames, memory: checkMemory, damaged: checkDamaged })[part]()
for (const problem of problems.slice(0, 10)) console.log('PROBLEM ' + problem)
process.exit(problems.length ? 1 : 0)
