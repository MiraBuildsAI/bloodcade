# bloodcade

Small classic games that happen inside a body, written in [Blood](https://github.com/anomalyco/blood). You're a drop of blood with eyes, and cells and viruses take the place of the usual things.

**Play it in your browser: [bloodcade.pages.dev](https://bloodcade.pages.dev)**

| Vein | Clot | Platelet |
|:---:|:---:|:---:|
| <img src="docs/images/vein.gif" width="240" alt="A drop of blood with a long tail swims through a vessel and eats cells"> | <img src="docs/images/clot.gif" width="240" alt="Shapes with faces fall into a vessel, and a heartbeat makes every cell fall into the gaps"> | <img src="docs/images/platelet.gif" width="240" alt="A platelet throws two drops of blood up at rows of viruses"> |
| Our Snake. Eat cells while they're fresh and grow, but don't hit the wall or yourself. | Falling shapes. Full rows dissolve and fill the heart. Let it beat, and every cell drops into the gaps below. | A brick breaker. Keep the drop in the vessel, knock out the viruses, and catch the helpers. |

| Scan | Swarm | Artery |
|:---:|:---:|:---:|
| <img src="docs/images/scan.gif" width="240" alt="White cells eat viruses hidden in a piece of tissue, and the cells around them open in waves"> | <img src="docs/images/swarm.gif" width="240" alt="A drop of blood throws antibodies up at rows of germs, and some of the germs divide"> | <img src="docs/images/artery.gif" width="240" alt="Two viruses follow a drop of blood through vessels, valves shut behind it, and white cells eat them"> |
| Hidden mines. Find the viruses by their numbers and send white cells to eat them. The numbers go down, and what reaches 0 opens in a chain. You never have to guess. | Rows of germs come closer. Dodge what they drop, hide behind the rafts, and hit a germ that swells before it's two. | A chase through the vessels of a body. Valves open and close with the heartbeat. Slip out just in time, and the viruses behind you are locked in. |

| Mitosis | Pulse |
|:---:|:---:|
| <img src="docs/images/mitosis.gif" width="240" alt="Cells with numbers slide over a small board, two of the same size join, and a white cell eats a virus beside them"> | <img src="docs/images/pulse.gif" width="240" alt="Two plasters play a blood cell to each other, and a beating heart in the middle catches it and throws it away"> |
| Sliding and joining. All cells slide at once, and two of the same size become one. Viruses get in the way, and joining two cells beside one gets it eaten. | Two paddles and a ball. The heart in the middle beats faster with every hit, and on each beat it throws away a ball that touches it. Play alone, or put the phone between the two of you. |

The whole page is one file of 190 KB. It needs no server, loads nothing from anywhere, and works offline. Your best scores stay in your browser.

<p align="center">
  <img src="docs/images/menu.png" width="560" alt="The menu with the eight games and a button to watch a replay">
  <img src="docs/images/phone.png" width="155" alt="Clot on a phone, with a round pad and three big buttons below the picture">
</p>

## Play

| | Keyboard | Phone |
|---|---|---|
| Vein | Arrow keys or WASD | Swipe anywhere, or use the pad |
| Clot | Left, right and down move, up turns, `Space` drops, `C` lets the heart beat | A pad, and buttons to turn, drop and beat |
| Platelet | Left and right move, `Space` lets the drop go | Drag anywhere, and tap to let the drop go |
| Scan | Arrow keys move, `Space` opens a cell, `C` sends a white cell | Tap to open a cell, hold it to send a white cell |
| Swarm | Left and right move, and the drop shoots by itself | Drag anywhere |
| Artery | Arrow keys or WASD | Swipe anywhere, or use the pad |
| Mitosis | Arrow keys or WASD | Swipe anywhere, or use the pad |
| Pulse | Left and right move. The second player has A and D | Drag in the lower half. The second player drags in the upper half |

With a mouse, a click in Scan opens a cell and a right click sends a white cell.

`P` or `Escape` pauses, and `M` turns the sound off. A gamepad works too: the stick or the cross, and the lowest button for the main thing. In Pulse, a second gamepad is for the second player.

## Build it yourself

You need Blood 0.0.22, and Clang and LLD 19 or newer. Then:

    tools/build.sh

Open `build/bloodcade.html` in a browser. A double click is enough.

## Replays

When a game is over, "Copy replay" gives you the whole game as a short text, and "Save replay" puts it into a small file. To watch it, choose "Watch a replay" in the menu, then paste the text or open the file. Hold any key to go faster.

This one is a short game of Vein:

    bloodcade.vein.2.000007ee.1180.AIqOKhHJiOKoKIrNLhKJjULpXJzMLpJJqGKwcIytBKhGJjSL.sniNTj

## What we haven't tried

We played it on one real phone, and in Chrome 159 and Firefox 162 on Linux, with other phone sizes emulated in Chrome. We haven't tried Safari on a Mac or a real gamepad yet, and two fingers at once in Pulse only with touches simulated in Chrome. Going by the features it uses, it should work from Chrome 103, Firefox 113 and Safari 16.4 on.

## Read more

- [How it works](docs/how-it-works.md): where things are, how to add a game, the tests, and the size and speed we measured
- [Contributing](CONTRIBUTING.md)

## License

[MITNC-1.0](LICENSE), by MiraBuildsAI. It gives everyone the freedoms of MIT, except Anthropic and its affiliates. Because it leaves someone out, it's "source available" and not open source by the official definition.

Every picture, letter, sound and tune in here is our own.
