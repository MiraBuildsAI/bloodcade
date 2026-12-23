// Carries pixels, sound, buttons and saved text between the browser and Blood. Everything about
// the games themselves is in Blood.
(async () => {
'use strict'
const $ = id => document.getElementById(id)
const WIDTH = 144, HEIGHT = 192, COVER_HEIGHT = 96, SAMPLE_RATE = 24000
// The same numbers as in kit/buttons.blood.
const UP = 1, DOWN = 2, LEFT = 4, RIGHT = 8, FIRE = 16, EXTRA = 32, PAUSE = 64
const KEYS = {
  ArrowUp: UP, KeyW: UP, ArrowDown: DOWN, KeyS: DOWN, ArrowLeft: LEFT, KeyA: LEFT, ArrowRight: RIGHT, KeyD: RIGHT,
  Space: FIRE, Enter: FIRE, NumpadEnter: FIRE, KeyX: FIRE, ShiftLeft: EXTRA, ShiftRight: EXTRA, KeyC: EXTRA, KeyP: PAUSE, Escape: PAUSE,
}
// The same numbers as in web/page.blood.
const TEXT = { id: 0, title: 1, summary: 2, help: 3, replay: 4, scores: 5, resultTitle: 6, result: 7, error: 8 }
const IDLE = 0, RUNNING = 1, PAUSED = 2, OVER = 3, WATCHING = 4, CHANGED = 8

// ---- Blood ----

const packed = Uint8Array.from(atob($('module').textContent), c => c.charCodeAt(0))
const unpacked = new Response(new Blob([packed]).stream().pipeThrough(new DecompressionStream('deflate-raw')))
const blood = (await WebAssembly.instantiate(await unpacked.arrayBuffer(), {})).instance.exports
blood.__wasm_call_ctors?.()

const PIXEL_BYTES = WIDTH * HEIGHT * 4, TEXT_BYTES = 80000, SAMPLE_COUNT = 4096
const pixelsAt = blood.blood_alloc(PIXEL_BYTES, 16) >>> 0
const textAt = blood.blood_alloc(TEXT_BYTES, 16) >>> 0
const savedAt = blood.blood_alloc(256, 16) >>> 0
const samplesAt = blood.blood_alloc(SAMPLE_COUNT * 4, 16) >>> 0

const memory = (at, length) => new Uint8Array(blood.memory.buffer, at, length)
const write = (at, size, text) => new TextEncoder().encodeInto(text, memory(at, size)).written
const readText = which => new TextDecoder().decode(memory(textAt, blood.bc_text(page, which, textAt, TEXT_BYTES)))
const image = height => new ImageData(new Uint8ClampedArray(blood.memory.buffer, pixelsAt, WIDTH * height * 4), WIDTH, height)

const calm = matchMedia('(prefers-reduced-motion: reduce)')
const page = blood.bc_open(calm.matches)
calm.addEventListener('change', () => { blood.bc_set_calm(page, calm.matches); drawCovers(0, true) })

// ---- Saved text ----

const unsaved = new Map()
const load = name => { try { return localStorage.getItem('bloodcade.' + name) ?? '' } catch { return unsaved.get(name) ?? '' } }
const save = (name, text) => { try { localStorage.setItem('bloodcade.' + name, text) } catch { unsaved.set(name, text) } }

// ---- Pixel text and pictures on the page ----

/// A small canvas whose pixels are a whole number of the screen's own.
const pixelCanvas = (width, height, size) => {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  canvas.setAttribute('aria-hidden', 'true')
  canvas.dataset.size = size
  canvas.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(memory(pixelsAt, width * height * 4)), width, height), 0, 0)
  fit(canvas)
  return canvas
}
const fit = canvas => {
  const ratio = devicePixelRatio || 1
  const scale = Math.max(1, Math.round(canvas.dataset.size * ratio)) / ratio
  canvas.style.width = canvas.width * scale + 'px'
  canvas.style.height = canvas.height * scale + 'px'
}
const label = (text, size = 2, color = 7) =>
  pixelCanvas(blood.bc_label(textAt, write(textAt, 200, text), color, pixelsAt, PIXEL_BYTES / 4), 7, size)
const icon = (number, size = 2) => {
  const measures = blood.bc_icon(number, pixelsAt, PIXEL_BYTES / 4)
  return pixelCanvas(measures >> 8, measures & 255, size)
}
/// Shows text in the pixel font, and the same text to screen readers.
const setLabel = (element, text, size, color) => {
  const spoken = document.createElement('span')
  spoken.className = 'spoken'
  spoken.textContent = text
  element.replaceChildren(label(text, size, color), spoken)
}

for (const element of document.querySelectorAll('[data-label]')) setLabel(element, element.dataset.label)
for (const element of document.querySelectorAll('[data-icon]')) element.append(icon(+element.dataset.icon))
document.querySelector('h1').append(icon(0, 4), label('bloodcade', innerWidth < 480 ? 4 : 6))
$('pad').append(icon(6, 5))

// ---- The menu ----

const games = []
while (blood.bc_find_game(page, games.length)) {
  const game = { number: games.length, id: readText(TEXT.id), title: readText(TEXT.title), help: readText(TEXT.help), buttons: blood.bc_game_buttons(page) }
  const card = document.createElement('button')
  card.type = 'button'
  card.className = 'card'
  const cover = document.createElement('canvas')
  cover.className = 'cover'
  cover.width = WIDTH
  cover.height = COVER_HEIGHT
  cover.setAttribute('aria-hidden', 'true')
  const title = document.createElement('span')
  setLabel(title, game.title, 3)
  const summary = document.createElement('p')
  summary.textContent = readText(TEXT.summary)
  const best = document.createElement('p')
  best.className = 'best'
  card.append(cover, title, summary, best)
  card.addEventListener('click', () => start(game))
  const item = document.createElement('li')
  item.append(card)
  $('games').append(item)
  games.push(Object.assign(game, { card, cover: cover.getContext('2d'), best }))
}

const showBest = () => {
  for (const game of games) {
    const best = blood.bc_best_score(textAt, write(textAt, 200, load('scores.' + game.id)))
    game.best.textContent = best ? 'Best: ' + best : ''
  }
}
let coverTick = -1
const drawCovers = (tick, isForced) => {
  if (calm.matches) tick = 0
  if (tick === coverTick && !isForced) return
  coverTick = tick
  for (const game of games) {
    blood.bc_cover(page, game.number, tick, pixelsAt, PIXEL_BYTES / 4)
    game.cover.putImageData(image(COVER_HEIGHT), 0, 0)
  }
}

// ---- Sound ----

let audio, volume, music, tunes, isMuted = load('muted') === '1'

/// Browsers allow sound only after the player has pressed something.
const wakeAudio = () => {
  if (!audio) {
    try { audio = new AudioContext() } catch { return }
    volume = audio.createGain()
    volume.gain.value = isMuted ? 0 : 0.8
    volume.connect(audio.destination)
  }
  if (audio.state !== 'running' && !document.hidden) audio.resume().catch(() => {})
}

const makeSound = async (game, number) => {
  const count = blood.bc_load_tune(page, game.number, number)
  if (!count) return
  const buffer = audio.createBuffer(1, count, SAMPLE_RATE), samples = buffer.getChannelData(0)
  for (let at = 0; at < count; at += SAMPLE_COUNT) {
    const length = Math.min(SAMPLE_COUNT, count - at)
    blood.bc_fill_samples(page, samplesAt, length)
    samples.set(new Float32Array(blood.memory.buffer, samplesAt, length), at)
  }
  return buffer
}
/// Makes all sounds of a game once. Only one can be made at a time, and nothing waits in between.
const makeTunes = async game => {
  if (!audio || tunes?.game === game) return
  tunes = { game, sounds: [] }
  for (let i = 0, sound; (sound = await makeSound(game, i)); i++) tunes.sounds.push(sound)
  tunes.music = await makeSound(game, -1)
}
const playBuffer = (buffer, loop) => {
  const source = audio.createBufferSource()
  source.buffer = buffer
  source.loop = loop
  source.connect(volume)
  source.start()
  return source
}
const playSounds = bits => {
  if (audio?.state !== 'running' || !tunes) return
  for (let i = 0; bits >>> i; i++) if (bits >>> i & 1 && tunes.sounds[i]) playBuffer(tunes.sounds[i], false)
}
const setMusic = isOn => {
  if (isOn && !music && audio && tunes?.music) music = playBuffer(tunes.music, true)
  if (!isOn && music) { music.stop(); music = undefined }
}
const showMute = () => {
  $('mute').replaceChildren(icon(isMuted ? 5 : 4))
  $('mute').setAttribute('aria-pressed', !isMuted)
}
const toggleMute = () => {
  isMuted = !isMuted
  save('muted', isMuted ? '1' : '0')
  if (volume) volume.gain.value = isMuted ? 0 : 0.8
  showMute()
}

// ---- Playing ----

const screen = $('screen').getContext('2d', { alpha: false })
let current, frame = IDLE, shownMode = IDLE, shownPanel = '', lastReplay = ''
const seed = () => crypto.getRandomValues(new Uint32Array(1))[0]

const enter = (game, isReplay) => {
  current = game
  wakeAudio()
  makeTunes(game).catch(() => {})
  setLabel($('title'), isReplay ? 'Replay' : game.title)
  $('stage').setAttribute('aria-label', game.title + '. ' + (isReplay ? 'A replay is playing. Hold any key to go faster.' : game.help))
  $('pad').hidden = !(game.buttons & 15)
  $('menu').hidden = true
  $('play').hidden = false
  layout()
  hidePanel()
}
const start = game => {
  enter(game, false)
  blood.bc_start(page, game.number, seed(), savedAt, write(savedAt, 256, load('scores.' + game.id)))
}
/// False when the text isn't a replay we can play. Then the error says why.
const watch = text => {
  const length = write(textAt, TEXT_BYTES, text)
  const number = blood.bc_replay_game(page, textAt, length)
  const saved = number < 0 ? '' : load('scores.' + games[number].id)
  if (!blood.bc_watch(page, textAt, length, savedAt, write(savedAt, 256, saved))) return false
  enter(games[number], true)
  return true
}
const leave = () => {
  blood.bc_close(page)
  const game = current
  current = undefined
  setMusic(false)
  hidePanel()
  $('play').hidden = true
  $('menu').hidden = false
  showBest()
  game?.card.focus()
}

const hidePanel = () => {
  shownPanel = ''
  $('panel').hidden = true
  $('stage').focus({ preventScroll: true })
}
const showPanel = (name, title, text, buttons) => {
  if (shownPanel === name) return
  shownPanel = name
  setLabel($('panel-title'), title, 3)
  $('panel-text').textContent = text
  $('scores').replaceChildren()
  for (const id of ['resume', 'again', 'watch', 'copy', 'leave']) $(id).hidden = !buttons.includes(id)
  setLabel($('copy'), 'Copy replay')
  setLabel($('again'), name === 'over' ? 'Play again' : name === 'paused' ? 'Start over' : 'Play')
  setLabel($('watch'), name === 'watched' ? 'Watch again' : 'Watch replay')
  $('panel').hidden = false
  $(buttons[0]).focus({ preventScroll: true })
}
const showOver = isWatching => {
  if (isWatching) return showPanel('watched', readText(TEXT.resultTitle), readText(TEXT.result), ['watch', 'again', 'leave'])
  if (shownPanel === 'over') return
  const scores = readText(TEXT.scores)
  save('scores.' + current.id, scores)
  lastReplay = readText(TEXT.replay)
  showPanel('over', readText(TEXT.resultTitle), readText(TEXT.result), ['again', ...(lastReplay ? ['watch', 'copy'] : []), 'leave'])
  const list = scores.split(' ').slice(1)
  if (list.length > 1) for (const score of list) {
    const item = document.createElement('li')
    item.textContent = score
    $('scores').append(item)
  }
}

/// Makes each pixel of the game as big as fits, as a whole number of the screen's own pixels.
const layout = () => {
  for (const canvas of document.querySelectorAll('canvas[data-size]')) fit(canvas)
  if ($('play').hidden) return
  const ratio = devicePixelRatio || 1, box = $('play').getBoundingClientRect(), style = getComputedStyle($('play'))
  const width = box.width - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)
  const height = box.height - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom)
  const isTouch = matchMedia('(any-pointer: coarse)').matches, needsPad = isTouch && !!(current?.buttons & 15)
  const isWide = isTouch && width > height, bar = isWide ? 0 : 52, below = isTouch ? 0 : 44
  const scaleIn = (w, h) => Math.max(1, Math.floor(Math.min(w / WIDTH, h / HEIGHT) * ratio))
  let scale = scaleIn(isWide ? width - 2 * 60 : width, height - bar - below), hasPad = needsPad
  if (needsPad) {
    // The pad may make the picture a little smaller, but not much. Swiping works without it.
    const smaller = isWide ? scaleIn(width - 2 * 150, height) : scaleIn(width, height - bar - 150)
    if (smaller >= scale * 0.75) scale = smaller
    else hasPad = false
  }
  $('play').dataset.layout = isWide ? 'wide' : 'tall'
  $('play').dataset.pad = hasPad ? 'yes' : 'no'
  $('play').style.setProperty('--stage-width', WIDTH * scale / ratio + 'px')
  $('pad').hidden = !hasPad
  $('keys').hidden = isTouch
  $('stage').style.width = $('screen').style.width = WIDTH * scale / ratio + 'px'
  $('stage').style.height = $('screen').style.height = HEIGHT * scale / ratio + 'px'
}

// ---- Buttons ----

const showPauseButton = mode => {
  if (mode === shownMode) return
  shownMode = mode
  $('pause').replaceChildren(icon(mode === PAUSED ? 3 : 2))
  $('pause').setAttribute('aria-label', mode === PAUSED ? 'Go on' : 'Pause')
  $('pause').disabled = mode === OVER
}
const isPlaying = () => current && (frame & 3) === RUNNING
const moveFocus = by => {
  const root = current ? $('panel') : $('menu')
  const buttons = [...root.querySelectorAll('button')].filter(button => button.offsetParent)
  const at = buttons.indexOf(document.activeElement)
  buttons[at < 0 ? 0 : (at + by + buttons.length) % buttons.length]?.focus()
}
addEventListener('keydown', event => {
  wakeAudio()
  if ($('replay-dialog').open || event.ctrlKey || event.metaKey || event.altKey) return
  const button = KEYS[event.code]
  if (event.code === 'KeyM' && current && !event.repeat) toggleMute()
  if (!button) return
  // Outside a game, Enter and Space press the button that has the focus, as on any page.
  const isOnControl = event.target.closest?.('header button')
  if (button === FIRE && (!isPlaying() || isOnControl)) return
  event.preventDefault()
  if (event.code === 'Escape' && current && (frame & 3) === OVER) return leave()
  if (!event.repeat) blood.bc_key(page, button, true)
})
addEventListener('keyup', event => { if (KEYS[event.code]) blood.bc_key(page, KEYS[event.code], false) })

let finger
const isControl = target => target.closest('button, #pad, #panel')
$('play').addEventListener('pointerdown', event => {
  if (finger !== undefined || isControl(event.target)) return
  finger = event.pointerId
  blood.bc_finger(page, 0, event.clientX, event.clientY)
})
addEventListener('pointermove', event => { if (event.pointerId === finger) blood.bc_finger(page, 1, event.clientX, event.clientY) })
for (const name of ['pointerup', 'pointercancel']) addEventListener(name, event => {
  if (event.pointerId !== finger) return
  finger = undefined
  blood.bc_finger(page, 2, event.clientX, event.clientY)
})

const pad = event => {
  const box = $('pad').getBoundingClientRect(), isDown = event.type === 'pointerdown' || event.type === 'pointermove'
  if (event.type === 'pointerdown') { $('pad').setPointerCapture(event.pointerId); navigator.vibrate?.(8) }
  if (event.type === 'pointermove' && !$('pad').hasPointerCapture(event.pointerId)) return
  blood.bc_pad(page, (event.clientX - box.x) / box.width * 2 - 1, (event.clientY - box.y) / box.height * 2 - 1, isDown)
}
for (const name of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel']) $('pad').addEventListener(name, pad)
// Some phones still scroll or zoom unless these are stopped too.
$('play').addEventListener('touchmove', event => event.preventDefault(), { passive: false })
$('play').addEventListener('gesturestart', event => event.preventDefault())
$('play').addEventListener('contextmenu', event => event.preventDefault())

let hadGamepad = false
const readGamepad = () => {
  const found = navigator.getGamepads?.().find(gamepad => gamepad?.connected)
  if (!found && !hadGamepad) return
  hadGamepad = !!found
  const down = found ? found.buttons.slice(0, 16).reduce((bits, button, i) => bits | button.pressed << i, 0) : 0
  blood.bc_gamepad(page, down, found?.axes[0] ?? 0, found?.axes[1] ?? 0)
}

$('back').addEventListener('click', leave)
$('leave').addEventListener('click', leave)
$('mute').addEventListener('click', toggleMute)
$('pause').addEventListener('click', () => { blood.bc_pause(page, isPlaying()); $('stage').focus() })
$('resume').addEventListener('click', () => { blood.bc_pause(page, false); wakeAudio() })
$('again').addEventListener('click', () => start(current))
$('watch').addEventListener('click', () => watch(lastReplay))
$('copy').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(lastReplay)
    setLabel($('copy'), 'Copied!')
    $('news').textContent = 'The replay is copied.'
  } catch { openReplay(lastReplay) }
})

const openReplay = text => {
  $('replay-text').value = text
  $('replay-error').textContent = ''
  $('replay-dialog').showModal()
  if (text) $('replay-text').select()
}
$('open-replay').addEventListener('click', () => openReplay(''))
$('replay-play').addEventListener('click', () => {
  const text = $('replay-text').value
  if (!watch(text)) { $('replay-error').textContent = readText(TEXT.error); return }
  lastReplay = text
  $('replay-dialog').close()
  $('stage').focus({ preventScroll: true })
})

const rest = () => {
  blood.bc_release_all(page)
  if (isPlaying()) blood.bc_pause(page, true)
}
addEventListener('blur', rest)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { rest(); audio?.suspend() } else if (audio) wakeAudio()
})
addEventListener('resize', layout)
addEventListener('pointerdown', wakeAudio)

// ---- Every frame ----

const showFrame = time => {
  readGamepad()
  frame = blood.bc_frame(page, time, pixelsAt, PIXEL_BYTES / 4)
  const mode = frame & 3
  if (frame & CHANGED) screen.putImageData(image(HEIGHT), 0, 0)
  if (!current) drawCovers(Math.floor(time * 0.06))
  playSounds(blood.bc_sounds(page) >>> 0)
  setMusic(mode === RUNNING)
  showPauseButton(mode)
  if (mode === PAUSED) showPanel('paused', 'Paused', frame & WATCHING ? 'Hold any key to go faster.' : current.help, ['resume', ...(frame & WATCHING ? [] : ['again']), 'leave'])
  else if (mode === OVER) showOver(!!(frame & WATCHING))
  else if (shownPanel) hidePanel()
  const pressed = blood.bc_menu_buttons(page)
  if (!$('replay-dialog').open) {
    if (pressed & (UP | LEFT)) moveFocus(-1)
    if (pressed & (DOWN | RIGHT)) moveFocus(1)
    if (pressed & FIRE) document.activeElement?.click()
  }
}
const run = time => {
  try { showFrame(time) } catch (error) {
    console.error(error)
    document.body.textContent = 'Something in the game broke. Please load the page again.'
    return
  }
  requestAnimationFrame(run)
}
showMute()
showBest()
requestAnimationFrame(run)
})()
