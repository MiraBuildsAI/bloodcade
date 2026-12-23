# bloodcade

A pack of small classic games that run on one web page, written in [Blood](https://github.com/anomalyco/blood). The games happen inside a body: you're a drop of blood with eyes, and cells and viruses take the place of the usual things.

<p align="center">
  <img src="docs/images/vein.gif" width="288" alt="A game of Vein: a drop of blood with eyes and a long tail swims through a vessel and eats cells">
  <img src="docs/images/phone.png" width="177" alt="The same game on a phone, with a round pad below the picture">
  <img src="docs/images/menu.png" width="336" alt="The menu with the game Vein and a button to watch a replay">
</p>

The whole page is one file of 76 KB. It needs no server, loads nothing from anywhere, and works offline.

The first game is **Vein**, our Snake: swim through a blood vessel, eat cells and grow, and don't hit the wall or yourself. A cell is fresh when it appears and worth 5 points, and it fades to 1 point if you take the long way round.

This is version one, with one game.

## Build and play

You need Blood 0.0.19, and Clang and LLD 19 or newer. Then:

    tools/build.sh

Open `build/bloodcade.html` in a browser. A double click is enough.

- **PC:** arrow keys or WASD, `P` or `Escape` to pause, `M` for sound. A gamepad works too.
- **Phone:** swipe anywhere on the game, or use the round pad.

Going by the features it uses, it should work from Chrome 103, Firefox 113 and Safari 16.4 on. We tried it in Chrome 159 and Firefox 162 on Linux, with phone sizes and touch emulated in Chrome. We haven't tried a real phone or Safari yet.

Your best scores stay in your browser.

## Replays

The same seed and the same button presses always give the same game. So a whole game fits in a short text, which you can copy when a game is over:

    bloodcade.vein.1.000007ea.1600.BJ6TKwOI7kBLpHJjiBLxYJqCK4fIzuBLxJJriBLxTJqCK5ZJiCKoCI7SLhVJ.SNVS-b

Choose "Watch a replay" in the menu and paste it there. Hold any key to watch it faster. The page first plays the replay out of sight and refuses one that doesn't end where it says.

## How it's built

- `kit/`: what every game needs. A steady clock of 60 steps a second, buttons, a screen of 144 by 192 pixels in ten colors, pictures and tunes written as text, sparks, scores and replays.
- `games/vein/`: the rules, the pictures, the drawing and the sounds of Vein, one file each.
- `web/`: the page. `page.blood` does the work, `exports.blood` is what JavaScript can call, and `page/` has the HTML, the CSS and a thin script that carries pixels, sound, buttons and saved text to and from Blood.
- `tools/`: programs and scripts that build, check and measure the page.

All colors are in `kit/colors.blood`. The pictures are in `games/vein/pictures.blood`, `web/icons.blood` and `kit/font.blood`: small grids of letters, where each letter is a color. A wrong letter or an uneven row stops the build and names the picture.

## Add a game

1. Make a folder `games/NAME/` with a `package.blood` like Vein's, and a type that implements `kit.Game` from `kit/game.blood`: start, step, draw, and a few words about itself. A game never asks for the time, the network or real chance.
2. Add it to the list in `web/games.blood`, and as a dependency in `web/package.blood`.

The menu, scores, sounds, replays, touch pad and the checks below then work for it too. The touch pad only has the four directions so far. A game that needs an action button gets it from a tap on the picture.

## Tests

    blood test          # the rules, the kit and the page's logic, about 8 seconds
    tools/check.sh      # the built page against the native build, about 15 seconds, needs node

`blood test` plays 13,600 games of Vein with robots, and after every step compares them with a second version of the rules that is written to be obvious instead of fast. Another robot fills the whole vessel.

`tools/check.sh` plays robot games in the built page's own module. Every frame needs the same state and the same pixels as in the native build. It also plays for an hour to see that memory doesn't grow, and tries 20,000 damaged replays.

## Size and speed

    tools/measure.sh    # needs node

Measured on 23 December 2026 on an Intel Core i9-14900K that was busy with other work, with node 24 and a fresh checkout:

| | Plain | gzip | Brotli |
|---|---|---|---|
| The whole page | 76.0 KB | 48.5 KB | 46.1 KB |
| Only the Blood module | 94.1 KB | 40.9 KB | 35.2 KB |

The module is packed inside the page, which is why the page is smaller.

| One frame: a step, drawing, and the pixels for the canvas | Average | 1 in 1000 is slower than |
|---|---|---|
| In V8, the engine of Chrome | 0.06 to 0.09 ms | 0.08 to 0.45 ms |
| Native | 0.02 to 0.05 ms | 0.04 to 0.10 ms |

A 60 Hz screen gives each frame 16.7 ms. The numbers are ranges because other programs on that PC moved them that much. They don't include the browser putting the canvas on the screen. While playing, a frame asks for no memory at all.

## License

[MITNC-1.0](LICENSE), by MiraBuildsAI. It gives everyone the freedoms of MIT, except Anthropic and its affiliates. Because it leaves someone out, it's "source available" and not open source by the official definition.

Every picture, letter, sound and tune in here is our own.
