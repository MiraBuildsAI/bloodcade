// Carries pixels, sound, buttons and saved text between the browser and Blood. Everything about
// the games themselves is in Blood.
(async () => {
'use strict'
const $ = id => document.getElementById(id)
const WIDTH = 144, HEIGHT = 192, COVER_HEIGHT = 96, CONTROL_SIZE = 29, SAMPLE_RATE = 24000
// The same numbers as in kit/buttons.blood.
const UP = 1, DOWN = 2, LEFT = 4, RIGHT = 8, FIRE = 16, EXTRA = 32, PAUSE = 64
// A and D are the same as the arrows, except in a game for two. There they are the second player's.
const SECOND = 128
const KEYS = {
  ArrowUp: UP, KeyW: UP, ArrowDown: DOWN, KeyS: DOWN, ArrowLeft: LEFT, KeyA: LEFT | SECOND, ArrowRight: RIGHT, KeyD: RIGHT | SECOND,
  Space: FIRE, Enter: FIRE, NumpadEnter: FIRE, KeyX: FIRE, ShiftLeft: EXTRA, ShiftRight: EXTRA, KeyC: EXTRA, KeyZ: EXTRA, KeyP: PAUSE, Escape: PAUSE,
}
// The same numbers as in web/page.blood.
const TEXT = { id: 0, title: 1, summary: 2, help: 3, replay: 4, scores: 5, resultTitle: 6, result: 7, error: 8, keys: 9, fileName: 10 }
const IDLE = 0, RUNNING = 1, PAUSED = 2, OVER = 3, WATCHING = 4, CHANGED = 8, LONG_PRESS = 16

// ---- Blood ----

const packed = Uint8Array.from(atob($('module').textContent), c => c.charCodeAt(0))
const unpacked = new Response(new Blob([packed]).stream().pipeThrough(new DecompressionStream('deflate-raw')))
const blood = (await WebAssembly.instantiate(await unpacked.arrayBuffer(), {})).instance.exports
blood.__wasm_call_ctors?.()

const PIXEL_BYTES = WIDTH * HEIGHT * 4, SAMPLE_COUNT = 4096
// With room for one more letter, a text that is cut off is still too long to be a replay.
const REPLAY_LIMIT = blood.bc_replay_limit(), TEXT_BYTES = REPLAY_LIMIT + 4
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
calm.addEventListener('change', () => blood.bc_set_calm(page, calm.matches))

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
/// The round pad, or one of the big buttons, of the game that was found last. See web/icons.blood.
const control = (number, size) => {
  if (blood.bc_draw_control(page, number, pixelsAt, PIXEL_BYTES / 4)) {
    const all = new Uint32Array(blood.memory.buffer, pixelsAt, WIDTH * CONTROL_SIZE)
    for (let y = 1; y < CONTROL_SIZE; y++) all.copyWithin(y * CONTROL_SIZE, y * WIDTH, y * WIDTH + CONTROL_SIZE)
    return pixelCanvas(CONTROL_SIZE, CONTROL_SIZE, size)
  }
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

// ---- The menu ----

const games = []
while (blood.bc_find_game(page, games.length)) {
  const game = { number: games.length, id: readText(TEXT.id), title: readText(TEXT.title), help: readText(TEXT.help), keys: readText(TEXT.keys), needsNoRoom: blood.bc_needs_no_room(page) }
  const card = document.createElement('button')
  card.type = 'button'
  card.className = 'card'
  const cover = document.createElement('canvas')
  cover.className = 'cover'
  cover.width = WIDTH
  cover.height = COVER_HEIGHT
  cover.setAttribute('aria-hidden', 'true')
  cover.dataset.game = game.number
  const title = document.createElement('span')
  title.className = 'name'
  setLabel(title, game.title, 3)
  const summary = document.createElement('span')
  summary.className = 'summary'
  summary.textContent = readText(TEXT.summary)
  const best = document.createElement('span')
  best.className = 'best'
  card.append(cover, title, summary, best)
  card.addEventListener('click', () => start(game))
  const item = document.createElement('li')
  item.append(card)
  $('games').append(item)
  games.push(Object.assign(game, { card, cover, best }))
}

const showBest = () => {
  for (const game of games) {
    const best = blood.bc_best_score(textAt, write(textAt, 200, load('scores.' + game.id)))
    game.best.textContent = best ? 'Best ' + best : 'Not played yet'
    game.best.classList.toggle('none', !best)
  }
}

/// The games whose pictures are on the screen, or nearly. Only those move. Until the browser has looked,
/// these are the first ones.
const shown = new Set(games.slice(0, 8))
const lookout = new IntersectionObserver(entries => {
  for (const { target, isIntersecting } of entries) {
    const game = games[target.dataset.game]
    if (isIntersecting) shown.add(game); else shown.delete(game)
  }
}, { rootMargin: '60px' })
for (const game of games) lookout.observe(game.cover)

/// After this long without a touch or a key, the pictures rest, so a forgotten phone stays cool.
const REST_AFTER = 60000
let touchedAt = 0, coverTime = 0, lastTime = 0
for (const name of ['pointermove', 'pointerdown', 'keydown', 'wheel', 'scroll']) addEventListener(name, () => { touchedAt = performance.now() }, { passive: true, capture: true })
const drawCovers = time => {
  if (time - touchedAt < REST_AFTER) coverTime += Math.min(time - lastTime, 100)
  lastTime = time
  const tick = calm.matches ? 0 : Math.floor(coverTime * 0.06)
  for (const game of shown) {
    // Each moves 30 times a second, half of them in one frame and the others in the next.
    const wanted = calm.matches ? 0 : tick + (tick + game.number) % 2
    if (game.tick === wanted) continue
    game.tick = wanted
    blood.bc_cover(page, game.number, wanted, pixelsAt, PIXEL_BYTES / 4)
    game.cover.getContext('2d').putImageData(image(COVER_HEIGHT), 0, 0)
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
let current, frame = IDLE, shownMode = IDLE, shownPanel = '', shownAt = 0, lastReplay = ''
const seed = () => crypto.getRandomValues(new Uint32Array(1))[0]

/// Draws the round pad and the big buttons of a game, the first time it is played.
const addControls = game => {
  blood.bc_find_game(page, game.number)
  game.pad = control(0, 4.5)
  game.actions = []
  for (let button; (button = blood.bc_action_button(page, game.actions.length)); ) {
    const canvas = control(game.actions.length + 1, 2.5)
    game.actions.push({ button, canvas })
  }
}
const enter = (game, isReplay) => {
  current = game
  if (!game.actions) addControls(game)
  wakeAudio()
  makeTunes(game).catch(() => {})
  setLabel($('title'), isReplay ? 'Replay' : game.title)
  $('stage').setAttribute('aria-label', game.title + '. ' + (isReplay ? 'A replay is playing. Hold any key or the picture to go faster.' : game.help))
  $('pad').replaceChildren(...(game.pad ? [game.pad] : []))
  $('actions').replaceChildren(...game.actions.map(action => action.canvas))
  $('keys').textContent = game.keys + ', P pauses, M mutes.'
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
  shownAt = name === 'paused' ? 0 : performance.now()
  setLabel($('panel-title'), title, 3)
  $('panel-text').textContent = text
  $('scores').replaceChildren()
  for (const id of ['resume', 'again', 'watch', 'copy', 'save', 'leave']) $(id).hidden = !buttons.includes(id)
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
  showPanel('over', readText(TEXT.resultTitle), readText(TEXT.result), ['again', ...(lastReplay ? ['watch', 'copy', 'save'] : []), 'leave'])
  const list = scores.split(' ').slice(1)
  if (list.length > 1) for (const score of list) {
    const item = document.createElement('li')
    item.textContent = score
    $('scores').append(item)
  }
}

/// Makes each pixel of the game as big as fits, as a whole number of the screen's own pixels, and
/// leaves room for thumbs on a touch screen: below the picture, or beside it when the screen is wide.
const layout = () => {
  if ($('play').hidden) { for (const canvas of document.querySelectorAll('canvas[data-size]')) fit(canvas); return }
  const ratio = devicePixelRatio || 1, box = $('play').getBoundingClientRect(), style = getComputedStyle($('play'))
  const width = box.width - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)
  const height = box.height - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom)
  const isTouch = matchMedia('(any-pointer: coarse)').matches, isWide = isTouch && width > height
  const count = isTouch ? current.actions.length : 0, bar = isWide ? 0 : 52
  const scaleIn = (w, h) => Math.max(1, Math.floor(Math.min(w / WIDTH, h / HEIGHT) * ratio))
  // The room that thumbs need: two rows of buttons, or one, or only the pad.
  const below = !isTouch ? 44 : count > 1 ? 117 : count ? 92 : 150
  let scale = isWide ? scaleIn(width - 2 * 150, height) : scaleIn(width, height - bar - below), hasPad = isTouch && !!current.pad
  if (isTouch && !count) {
    // Without big buttons, swiping is enough. The pad may make the picture a little smaller, but not much.
    // Whoever does everything on the picture needs no other room.
    const larger = isWide ? scaleIn(width - 2 * 60, height) : scaleIn(width, height - bar)
    if (current.needsNoRoom || scale < larger * 0.75) { scale = larger; hasPad = false }
  }
  const room = isWide ? Math.min((width - WIDTH * scale / ratio) / 2, height - 100) : height - bar - HEIGHT * scale / ratio
  for (const { canvas } of current.actions) canvas.dataset.size = count > 1 ? (room > 190 ? 3 : room > 165 ? 2.7 : room > 138 ? 2.2 : 2) : room > 110 ? 3.3 : 2.7
  if (current.pad) current.pad.dataset.size = count && room < 165 ? 4 : 4.5
  $('play').dataset.layout = isWide ? 'wide' : 'tall'
  $('play').dataset.thumbs = hasPad || count ? 'yes' : 'no'
  $('play').style.setProperty('--stage-width', WIDTH * scale / ratio + 'px')
  $('pad').hidden = !hasPad
  $('actions').hidden = !count
  $('keys').hidden = isTouch
  $('panel').classList.toggle('small', HEIGHT * scale / ratio < 340)
  $('stage').style.width = $('screen').style.width = WIDTH * scale / ratio + 'px'
  $('stage').style.height = $('screen').style.height = HEIGHT * scale / ratio + 'px'
  for (const canvas of document.querySelectorAll('canvas[data-size]')) fit(canvas)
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
/// Moves the focus to the button beside this one, or up or down to the nearest one in the next row.
const moveFocus = direction => {
  const root = $('replay-dialog').open ? $('replay-dialog') : current ? $('panel') : $('menu')
  const buttons = [...root.querySelectorAll('button')].filter(button => button.offsetParent)
  const at = buttons.indexOf(document.activeElement), by = direction & (DOWN | RIGHT) ? 1 : -1
  let next = buttons[at < 0 ? 0 : (at + by + buttons.length) % buttons.length]
  if (at >= 0 && root === $('menu') && direction & (UP | DOWN)) {
    next = buttons.at(by < 0 ? -1 : 0)
    const place = button => { const box = button.getBoundingClientRect(); return [box.x + box.width / 2, box.y] }
    const [x, y] = place(buttons[at])
    let least = Infinity
    for (const button of buttons) {
      const [otherX, otherY] = place(button), rows = (otherY - y) * by
      const distance = rows * 100 + Math.abs(otherX - x)
      if (rows > 10 && distance < least) { least = distance; next = button }
    }
  }
  next?.focus({ focusVisible: true })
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

// What a finger does, with the same numbers as in web/page.blood.
const LANDS = 0, MOVES = 1, LIFTS = 2, LEAVES = 3, RIGHT_BUTTON = 4
const isControl = target => target.closest('button, #pad, #actions, #panel')
const moveFinger = (phase, event) => {
  const box = $('screen').getBoundingClientRect()
  blood.bc_finger(page, event.pointerId, phase, event.clientX - box.x, event.clientY - box.y, box.width / WIDTH)
}
$('play').addEventListener('pointerdown', event => {
  // On a Mac, a click with Control is a right click.
  if (!isControl(event.target)) moveFinger(event.button === 2 || event.ctrlKey ? RIGHT_BUTTON : LANDS, event)
})
// Which fingers count is up to `Page.move_finger`. It doesn't know those that landed on a control.
addEventListener('pointermove', event => { if (current) moveFinger(MOVES, event) })
addEventListener('pointerup', event => moveFinger(LIFTS, event))
addEventListener('pointercancel', event => moveFinger(LEAVES, event))

/// Calls `move` for each thumb on a control: when it lands, moves and lifts.
const watchThumbs = (element, move) => {
  for (const name of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel']) element.addEventListener(name, event => {
    if (name === 'pointerdown') { element.setPointerCapture(event.pointerId); navigator.vibrate?.(8) }
    if (name === 'pointermove' && !element.hasPointerCapture(event.pointerId)) return
    move(event, name === 'pointerdown', name === 'pointerdown' || name === 'pointermove')
  })
}
watchThumbs($('pad'), (event, isNew, isDown) => {
  const box = current.pad.getBoundingClientRect()
  blood.bc_pad(page, (event.clientX - box.x) / box.width * 2 - 1, (event.clientY - box.y) / box.height * 2 - 1, isDown)
})
/// Which big button each thumb holds. A thumb beside them means the nearest one, and it stays with
/// that one until it lifts.
const thumbs = new Map()
watchThumbs($('actions'), (event, isNew, isDown) => {
  if (isNew) {
    const distance = ({ canvas }) => {
      const box = canvas.getBoundingClientRect()
      return Math.hypot(event.clientX - box.x - box.width / 2, event.clientY - box.y - box.height / 2)
    }
    thumbs.set(event.pointerId, current.actions.reduce((a, b) => distance(b) < distance(a) ? b : a))
  } else if (isDown) return
  const action = thumbs.get(event.pointerId)
  if (!action) return
  if (!isDown) thumbs.delete(event.pointerId)
  const isHeld = [...thumbs.values()].includes(action)
  action.canvas.classList.toggle('down', isHeld)
  blood.bc_action(page, action.button, isHeld)
})
// Some phones still scroll or zoom unless these are stopped too.
$('play').addEventListener('touchmove', event => event.preventDefault(), { passive: false })
$('play').addEventListener('gesturestart', event => event.preventDefault())
$('play').addEventListener('contextmenu', event => event.preventDefault())

let gamepadCount = 0
const readGamepads = () => {
  const found = navigator.getGamepads?.().filter(gamepad => gamepad?.connected).slice(0, 2) ?? []
  // One that was just taken away lets go of everything.
  for (let player = 0; player < Math.max(found.length, gamepadCount); player++) {
    const { buttons = [], axes = [] } = found[player] ?? {}
    const down = buttons.slice(0, 16).reduce((bits, button, i) => bits | button.pressed << i, 0)
    blood.bc_gamepad(page, player, down, axes[0] ?? 0, axes[1] ?? 0)
  }
  gamepadCount = found.length
}

// Whoever still hammers a button when the game ends doesn't mean the button that just appeared.
$('panel').addEventListener('click', event => { if (performance.now() - shownAt < 600) event.stopPropagation() }, true)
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
$('save').addEventListener('click', () => {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([lastReplay], { type: 'text/plain' }))
  link.download = readText(TEXT.fileName)
  link.click()
  // The browser may take a moment to read it.
  setTimeout(() => URL.revokeObjectURL(link.href), 60000)
  $('news').textContent = 'Saving the replay as ' + link.download
})

const openReplay = text => {
  $('replay-text').value = text
  $('replay-error').textContent = ''
  $('replay-dialog').showModal()
  if (text) $('replay-text').select()
}
$('open-replay').addEventListener('click', () => openReplay(''))
const playReplay = text => {
  if (!watch(text)) { $('replay-error').textContent = readText(TEXT.error); return }
  lastReplay = text
  $('replay-dialog').close()
  $('stage').focus({ preventScroll: true })
}
$('replay-play').addEventListener('click', () => playReplay($('replay-text').value))
$('replay-open').addEventListener('click', () => {
  // Without this, choosing the same file again would do nothing.
  $('replay-file').value = ''
  try { $('replay-file').showPicker() } catch { $('replay-error').textContent = 'Your browser needs a click, a tap or a key to open files.' }
})
$('replay-file').addEventListener('change', async () => {
  const file = $('replay-file').files[0]
  if (!file) return
  // A file that is too big isn't read. Any other text of that length gets the same answer.
  const isTooBig = file.size > REPLAY_LIMIT
  const text = isTooBig ? '' : await file.text().catch(() => undefined)
  // By now the dialog may be closed, or another file chosen.
  if (!$('replay-dialog').open || $('replay-file').files[0] !== file) return
  $('replay-text').value = text ?? ''
  if (text === undefined) $('replay-error').textContent = "This file can't be read."
  else playReplay(isTooBig ? ' '.repeat(TEXT_BYTES) : $('replay-text').value)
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
addEventListener('pointerup', wakeAudio)

// ---- Every frame ----

const showFrame = time => {
  readGamepads()
  frame = blood.bc_frame(page, time, pixelsAt, PIXEL_BYTES / 4)
  const mode = frame & 3
  if (frame & CHANGED) screen.putImageData(image(HEIGHT), 0, 0)
  if (!current) drawCovers(time)
  if (frame & LONG_PRESS) navigator.vibrate?.(15)
  playSounds(blood.bc_sounds(page) >>> 0)
  setMusic(mode === RUNNING)
  showPauseButton(mode)
  if (mode === PAUSED) showPanel('paused', 'Paused', frame & WATCHING ? 'Hold any key or the picture to go faster.' : current.help, ['resume', ...(frame & WATCHING ? [] : ['again']), 'leave'])
  else if (mode === OVER) showOver(!!(frame & WATCHING))
  else if (shownPanel) hidePanel()
  const pressed = blood.bc_menu_buttons(page)
  if (pressed) touchedAt = time
  for (const direction of [UP, DOWN, LEFT, RIGHT]) if (pressed & direction) moveFocus(direction)
  if (pressed & FIRE) document.activeElement?.click()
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
