# How bloodcade works

## Where things are

- `kit/`: what every game needs. A steady clock of 60 steps a second, buttons and fingers, a screen of 144 by 192 pixels in ten colors, pictures and tunes written as text, sparks, scores and replays.
- `games/vein/`, `games/clot/` and `games/platelet/`: the rules, the pictures, the drawing and the sounds of each game, one file each. The levels of Platelet are small text grids in `games/platelet/levels.blood`, and the shapes of Clot are in `games/clot/shapes.blood`.
- `web/`: the page. `page.blood` does the work, `exports.blood` is what JavaScript can call, and `page/` has the HTML, the CSS and a thin script that carries pixels, sound, buttons and saved text to and from Blood.
- `tools/`: programs and scripts that build, check and measure the page.

All colors are in `kit/colors.blood`. The pictures are in the `pictures.blood` of each game, `web/icons.blood` and `kit/font.blood`: small grids of letters, where each letter is a color. A wrong letter or an uneven row stops the build and names the picture.

## Replays

The same seed and the same button presses always give the same game. So a replay is a short text: the game, the version of its rules, the seed, how many steps it took, and every press and drag. The format is described at the top of `kit/replay.blood`.

The page first plays a replay out of sight and refuses one that doesn't end where it says. When the rules of a game change, it gets the next version number, and replays of older versions are refused with a message that says so.

## Add a game

1. Make a folder `games/NAME/` with a `package.blood` like Vein's, and a type that implements `kit.Game` from `kit/game.blood`: start, step, draw, and a few words about itself. A game never asks for the time, the network or real chance.
2. Add it to the list in `web/games.blood`, and as a dependency in `web/package.blood`.

The menu, scores, sounds, replays, touch controls and the checks below then work for it too. The menu has room for three games side by side, and a fourth starts a new row. In `kit.About` a game says which directions it uses, which big buttons it needs and what they are called, or that a finger drags something. The page shows only those.

## Tests

    blood test          # the rules, the kit and the page's logic, about 15 seconds
    tools/check.sh      # the built page against the native build, about 45 seconds, needs node

`blood test` plays thousands of games with robots, 13,600 of Vein, 4,800 of Clot and 350 of Platelet, and after every step compares them with a second version of the rules that is written to be obvious instead of fast. Better robots fill the whole vessel in Vein, dissolve more than 400 rows in Clot, and clear all ten levels of Platelet. After every step in Platelet, the tests also check that no drop is inside anything or has left the vessel except at the bottom, and that each one still moves.

`tools/check.sh` plays robot games in the built page's own module, with keys and with a dragging finger. Every frame needs the same state and the same pixels as in the native build. It also plays for an hour and a half to see that memory doesn't grow, and tries 20,000 damaged replays.

## Releases

Every push to `main` and every pull request runs the tests on GitHub. Only a tag puts a version online:

    git tag v0.1.0 && git push origin v0.1.0

`.github/workflows/release.yml` then runs all tests again, puts the tested page on https://bloodcade.pages.dev, checks that it arrived unchanged, and makes a release with the page to download.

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
