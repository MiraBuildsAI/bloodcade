# bloodcade

Small classic games that happen inside a body, written in [Blood](https://github.com/anomalyco/blood). You're a drop of blood with eyes, and cells and viruses take the place of the usual things.

**Play it in your browser: [bloodcade.pages.dev](https://bloodcade.pages.dev)**

| Vein | Clot | Platelet |
|:---:|:---:|:---:|
| <img src="docs/images/vein.gif" width="240" alt="A drop of blood with a long tail swims through a vessel and eats cells"> | <img src="docs/images/clot.gif" width="240" alt="Shapes with faces fall into a vessel, and a heartbeat makes every cell fall into the gaps"> | <img src="docs/images/platelet.gif" width="240" alt="A platelet throws two drops of blood up at rows of viruses"> |
| Our Snake. Eat cells while they're fresh and grow, but don't hit the wall or yourself. | Falling shapes. Full rows dissolve and fill the heart. Let it beat, and every cell drops into the gaps below. | A brick breaker. Keep the drop in the vessel, knock out the viruses, and catch the helpers. |

The whole page is one file of 117 KB. It needs no server, loads nothing from anywhere, and works offline. Your best scores stay in your browser.

<p align="center">
  <img src="docs/images/menu.png" width="560" alt="The menu with the three games and a button to watch a replay">
  <img src="docs/images/phone.png" width="155" alt="Clot on a phone, with a round pad and three big buttons below the picture">
</p>

## Play

| | Vein | Clot | Platelet |
|---|---|---|---|
| Keyboard | Arrow keys or WASD | Left, right and down move, up turns, `Space` drops, `C` lets the heart beat | Left and right move, `Space` lets the drop go |
| Phone | Swipe anywhere, or use the pad | A pad, and buttons to turn, drop and beat | Drag anywhere, and tap to let the drop go |

`P` or `Escape` pauses, and `M` turns the sound off. A gamepad works too: the stick or the cross, and the lowest button for the main thing.

## Build it yourself

You need Blood 0.0.19, and Clang and LLD 19 or newer. Then:

    tools/build.sh

Open `build/bloodcade.html` in a browser. A double click is enough.

## Replays

When a game is over, "Copy replay" gives you the whole game as a short text, and "Save replay" puts it into a small file. To watch it, choose "Watch a replay" in the menu, then paste the text or open the file. Hold any key to go faster.

This one is a short game of Vein:

    bloodcade.vein.2.000007ee.1180.AIqOKhHJiOKoKIrNLhKJjULpXJzMLpJJqGKwcIytBKhGJjSL.sniNTj

## What we haven't tried

We played it on one real phone, and in Chrome 159 and Firefox 162 on Linux, with other phone sizes emulated in Chrome. We haven't tried Safari on a Mac or a real gamepad yet. Going by the features it uses, it should work from Chrome 103, Firefox 113 and Safari 16.4 on.

## Read more

- [How it works](docs/how-it-works.md): where things are, how to add a game, the tests, and the size and speed we measured
- [Contributing](CONTRIBUTING.md)

## License

[MITNC-1.0](LICENSE), by MiraBuildsAI. It gives everyone the freedoms of MIT, except Anthropic and its affiliates. Because it leaves someone out, it's "source available" and not open source by the official definition.

Every picture, letter, sound and tune in here is our own.
