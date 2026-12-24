# How bloodcade works

## Where things are

- `kit/`: what every game needs. A steady clock of 60 steps a second, buttons, fingers and taps, a screen of 144 by 192 pixels in ten colors, pictures and tunes written as text, sparks, scores and replays.
- `games/`: a folder for each game, with the rules, the pictures, the drawing and the sounds in one file each. The shapes of Clot are in `games/clot/shapes.blood`. The levels of Platelet and Artery and the waves of Swarm are small text grids, in `games/platelet/levels.blood`, `games/artery/levels.blood` and `games/swarm/waves.blood`. `games/scan/boards.blood` hides the viruses of Scan.
- `web/`: the page. `page.blood` does the work, `exports.blood` is what JavaScript can call, and `page/` has the HTML, the CSS and a thin script that carries pixels, sound, buttons and saved text to and from Blood.
- `tools/`: programs and scripts that build, check and measure the page.

All colors are in `kit/colors.blood`. The pictures are in the `pictures.blood` of each game, `web/icons.blood` and `kit/font.blood`: small grids of letters, where each letter is a color. A wrong letter or an uneven row stops the build and names the picture.

## Replays

The same seed and the same button presses always give the same game. So a replay is a short text: the game, the version of its rules, the seed, how many steps it took, and every press, drag and tap. The format is described at the top of `kit/replay.blood`.

The page first plays a replay out of sight and refuses one that doesn't end where it says. When the rules of a game change, it gets the next version number, and replays of older versions are refused with a message that says so.

## Add a game

1. Make a folder `games/NAME/` with a `package.blood` like Vein's, and a type that implements `kit.Game` from `kit/game.blood`: start, step, draw, and a few words about itself. A game never asks for the time, the network or real chance.
2. Add it to the list in `web/games.blood`, and as a dependency in `web/package.blood`.

The menu, scores, sounds, replays, touch controls and the checks below then work for it too. In `kit.About` a game says which directions it uses, which big buttons it needs and what they are called, or that a finger drags something or taps places. The page shows only those. A long swipe counts again and again, which helps in Clot. With `has_single_swipes` it counts once, as in Mitosis, where each one is a move.

The menu shows up to five games beside each other on a wide screen, three on a smaller one and two on a phone. We tried it with 20 entries. Only the pictures on the screen move, and they rest after a minute without a touch or a key.

## Tap places

A game that sets `has_taps` gets each tap as a place on its own screen of 144 by 192 pixels, and whether it was a long press:

- A finger that lifts within about 0.2 seconds taps the place where it landed.
- One that stays for 0.3 seconds is a long press. It counts while the finger is still down, and a phone buzzes if it can.
- One that lifts in between does nothing, and so does one that slips away. In Scan the wrong one of the two can cost a drop.
- The right button of a mouse is a long press at once.

Keys and gamepads can't tap. So the game shows a cursor for them: the directions move it, `FIRE` taps and `EXTRA` presses long. In `games/scan/rules.blood`, `Game.move_cursor` does that.

## For two

A game that sets `has_second` can be played by two people on one phone, as in Pulse:

- Each half of the picture has a finger of its own. A finger stays with the player in whose half it landed, wherever it slides, and a third one does nothing.
- A finger that lands in the upper half presses `SECOND_LANDS`. The second player's keys, A and D, and a second gamepad press `SECOND_LEFT` and `SECOND_RIGHT`. `Input.second` turns them into left and right, so both players can use the same rules.
- `Screen.turn` draws upside down what the player at the top has to read.
- `second_score` tells the page that two are playing. Then the game gives no best score, the page says who won, and the next one is for two again.

In a replay, only the steps in which the second finger drags get longer.

## Tests

    blood test          # the rules, the kit and the page's logic, about a minute on four cores
    tools/check.sh      # the built page against the native build, about a minute, needs node

`blood test` plays thousands of games with robots, 13,600 of Vein, 4,800 of Clot, 350 of Platelet, 900 of Scan, 50 long ones of Swarm, 560 of Artery, 800 of Mitosis and 190 of Pulse, and after every step compares them with a second version of the rules that is written to be obvious instead of fast. Better robots fill the whole vessel in Vein, dissolve more than 400 rows in Clot, clear all ten levels of Platelet, win every game of Scan, get past all ten waves of Swarm, get through the first six levels of Artery, and make a cell of 512 in most games of Mitosis.

Some games need more:

- **Platelet**: after every step, no drop is inside anything or has left the vessel except at the bottom, and each one still moves.
- **Scan**: a second solver, which tries every way the viruses could lie, solves 1,920 boards in each run without a guess. And wherever the first tap goes, it opens 12 of the 64 cells at most.
- **Swarm**: each shot is looked at in 21 moments of each step, also at speeds the game never reaches. Nothing may be more than a pixel deep in anything it should have hit.
- **Artery**: in every level, all oxygen can be reached from every place at every moment of the heartbeat, no part stays closed for two beats, and the viruses start at least eight places away. A robot gets through each of the ten levels.
- **Mitosis**: a virus never takes the last free place and never ends the game by itself, and 30 swipes in a second are 30 moves.
- **Pulse**: whatever the heart throws, somebody who sees it a quarter of a second late, stands at the far wall and has only keys still gets it. That's tried for more than 50,000 throws at all speeds, and for the cells that come from the other paddle. Simulated people play whole games: an attentive one about two and a half minutes, a careless one less than one and a half, and two of them against each other a bit under four.

`tools/check.sh` plays robot games in the built page's own module, with keys, with one or two dragging fingers and with taps. Every frame needs the same state and the same pixels as in the native build. It also plays each game again and again to see that memory doesn't grow, more than four hours in all, and tries 20,000 damaged replays.

## Releases

Every push to `main` and every pull request runs the tests on GitHub. Only a tag puts a version online:

    git tag v0.1.0 && git push origin v0.1.0

`.github/workflows/release.yml` then runs all tests again, puts the tested page on https://bloodcade.pages.dev, checks that it arrived unchanged, and makes a release with the page to download.

## Size and speed

    tools/measure.sh    # needs node

Measured on 24 December 2026 on an Intel Core i9-14900K that was also doing other work, with Blood 0.0.22, node 24 and a fresh checkout. The time until the menu is there is from 23 December:

| | Plain | gzip | Brotli |
|---|---|---|---|
| The whole page | 190.2 KB | 131.2 KB | 128.0 KB |
| Only the Blood module | 353.8 KB | 123.7 KB | 101.3 KB |

The module is packed inside the page, which is why the page is smaller.

| One frame: a step, drawing, and the pixels for the canvas | Average | 1 in 1000 is slower than |
|---|---|---|
| In V8, the engine of Chrome | 0.03 to 0.07 ms | 0.06 to 0.13 ms |
| Native | 0.01 to 0.05 ms | 0.03 to 0.12 ms |

A 60 Hz screen gives each frame 16.7 ms. The numbers are ranges over the eight games. When that PC was busier, some of them were three to four times as high. They don't include the browser putting the canvas on the screen. While playing, a frame asks for no memory at all.

| From opening the page to the first picture of the menu, in Chrome, with five games | Middle of 13 | Lowest to highest |
|---|---|---|
| On that PC | 64 ms | 42 to 74 ms |
| Slowed down 4 times | 177 ms | 132 to 271 ms |
| Slowed down 6 times | 334 ms | 290 to 486 ms |

At 6 times slower, about 110 ms of that is what Chrome needs for an empty page too. The page starts by unpacking the module, and draws only the pictures that are on the screen.
