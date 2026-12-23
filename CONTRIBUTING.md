# Contributing

New games are welcome, and so are bug reports. For a bug in a game, please send the replay: "Copy replay" on the last screen gives a short text that shows exactly what happened.

Before you send a change:

1. Run `blood test`, `blood check`, `blood lint` and `tools/check.sh`. Lint may only complain about other packages.
2. Add a test that fails without your change.
3. If you change the rules of a game, give it the next version number, so that old replays are refused instead of going wrong.
4. Write docs and comments in short, plain English.

For a new game, open an issue first, so nobody builds it twice. [How it works](docs/how-it-works.md#add-a-game) says how to add one.

Everything has to be your own work: no pictures, sounds, tunes or names from existing games.

## License of your changes

bloodcade uses [MITNC-1.0](LICENSE). By sending a change, you agree that it can be released under that license and also under the plain MIT license. This lets us move to MIT later without asking everyone again.
