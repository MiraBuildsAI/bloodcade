# bloodcade

A pack of small classic games that run on one web page, written in [Blood](https://github.com/anomalyco/blood). The games happen inside a body: you're a drop of blood with eyes, and cells and viruses take the place of the usual things.

<p align="center">
  <img src="docs/images/vein.gif" width="288" alt="A game of Vein: a drop of blood with eyes and a long tail swims through a vessel and eats cells">
  <img src="docs/images/phone.png" width="177" alt="The same game on a phone, with a round pad below the picture">
  <img src="docs/images/menu.png" width="336" alt="The menu with the game Vein and a button to watch a replay">
</p>

The whole page is one file of 117 KB. It needs no server, loads nothing from anywhere, and works offline.

- **Vein**, our Snake: swim through a blood vessel, eat cells and grow, and don't hit the wall or yourself. A cell is fresh when it appears and worth 5 points, and it fades to 1 point if you take the long way round.
- **Clot**: shapes of blood clot fall into a vessel. A full row dissolves, and more rows at once are worth far more. Eight rows fill the heart. Then you can let it beat: every cell falls into the gaps below it, and all rows that are full now dissolve together. It gets faster until the vessel is blocked.
- **Platelet**: a platelet throws a drop of blood back up, and the drop knocks out viruses. Where it meets the platelet decides where it flies. Some viruses have a shell, swollen ones burst with everything around them, and now and then a helper falls out. After the ten levels it goes on, harder.

You can tell everything apart by its shape or brightness, not only by its color.

## Build and play

You need Blood 0.0.19, and Clang and LLD 19 or newer. Then:

    tools/build.sh

Open `build/bloodcade.html` in a browser. A double click is enough.

- **PC:** arrow keys or WASD, `P` or `Escape` to pause, `M` for sound. In Clot, up turns the shape, `Space` drops it, and `C` lets the heart beat. In Platelet, `Space` lets the drop go.
- **Phone:** Vein takes swipes anywhere or the round pad. Clot has a pad for one thumb and big buttons for the other. In Platelet, drag anywhere to move the platelet, and tap to let the drop go.
- **Gamepad:** the stick or the cross, and the lowest button for the main thing. Our tests cover it, but we haven't tried a real one.

Going by the features it uses, it should work from Chrome 103, Firefox 113 and Safari 16.4 on. We tried it in Chrome 159 and Firefox 162 on Linux, with phone sizes and touch emulated in Chrome. We haven't tried a real phone or Safari yet.

Your best scores stay in your browser.

## Replays

The same seed and the same button presses always give the same game. So a whole game fits in a short text, which you can copy when a game is over:

    bloodcade.vein.1.000007ea.1600.BJ6TKwOI7kBLpHJjiBLxYJqCK4fIzuBLxJJriBLxTJqCK5ZJiCKoCI7SLhVJ.SNVS-b

Choose "Watch a replay" in the menu and paste it there. Hold any key to watch it faster. The page first plays the replay out of sight and refuses one that doesn't end where it says.

"Save replay" puts the same text into a small file, like `bloodcade-vein-39.txt`, and "Open a file" next to the box plays it again. Nothing is sent anywhere.

## How it's built

- `kit/`: what every game needs. A steady clock of 60 steps a second, buttons and fingers, a screen of 144 by 192 pixels in ten colors, pictures and tunes written as text, sparks, scores and replays.
- `games/vein/`, `games/clot/` and `games/platelet/`: the rules, the pictures, the drawing and the sounds of each game, one file each. The levels of Platelet are small text grids in `games/platelet/levels.blood`, and the shapes of Clot are in `games/clot/shapes.blood`.
- `web/`: the page. `page.blood` does the work, `exports.blood` is what JavaScript can call, and `page/` has the HTML, the CSS and a thin script that carries pixels, sound, buttons and saved text to and from Blood.
- `tools/`: programs and scripts that build, check and measure the page.

All colors are in `kit/colors.blood`. The pictures are in the `pictures.blood` of each game, `web/icons.blood` and `kit/font.blood`: small grids of letters, where each letter is a color. A wrong letter or an uneven row stops the build and names the picture.

## Add a game

1. Make a folder `games/NAME/` with a `package.blood` like Vein's, and a type that implements `kit.Game` from `kit/game.blood`: start, step, draw, and a few words about itself. A game never asks for the time, the network or real chance.
2. Add it to the list in `web/games.blood`, and as a dependency in `web/package.blood`.

The menu, scores, sounds, replays, touch controls and the checks below then work for it too. The menu has room for three games side by side, and a fourth starts a new row. In `kit.About` a game says which directions it uses, which big buttons it needs and what they are called, or that a finger drags something. The page shows only those.

## Tests

    blood test          # the rules, the kit and the page's logic, about 15 seconds
    tools/check.sh      # the built page against the native build, about 45 seconds, needs node

`blood test` plays thousands of games with robots, 13,600 of Vein, 4,800 of Clot and 350 of Platelet, and after every step compares them with a second version of the rules that is written to be obvious instead of fast. Better robots fill the whole vessel in Vein, dissolve more than 400 rows in Clot, and clear all ten levels of Platelet. After every step in Platelet, the tests also check that no drop is inside anything or has left the vessel except at the bottom, and that each one still moves.

`tools/check.sh` plays robot games in the built page's own module, with keys and with a dragging finger. Every frame needs the same state and the same pixels as in the native build. It also plays for an hour and a half to see that memory doesn't grow, and tries 20,000 damaged replays.

## Size and speed

    tools/measure.sh    # needs node

Measured on 23 December 2026 on an Intel Core i9-14900K that was busy with other work, with node 24 and a fresh checkout:

| | Plain | gzip | Brotli |
|---|---|---|---|
| The whole page | 116.6 KB | 76.7 KB | 73.8 KB |
| Only the Blood module | 165.2 KB | 68.4 KB | 56.3 KB |

The module is packed inside the page, which is why the page is smaller.

| One frame: a step, drawing, and the pixels for the canvas | Average | 1 in 1000 is slower than |
|---|---|---|
| In V8, the engine of Chrome | 0.04 to 0.08 ms | 0.09 to 0.19 ms |
| Native | 0.02 to 0.04 ms | 0.04 to 0.10 ms |

A 60 Hz screen gives each frame 16.7 ms. The numbers are ranges over the three games, and because other programs on that PC moved them. They don't include the browser putting the canvas on the screen. While playing, a frame asks for no memory at all.

## License

[MITNC-1.0](LICENSE), by MiraBuildsAI. It gives everyone the freedoms of MIT, except Anthropic and its affiliates. Because it leaves someone out, it's "source available" and not open source by the official definition.

Every picture, letter, sound and tune in here is our own.
