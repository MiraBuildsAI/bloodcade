#!/bin/sh
# Builds the page and prints its size and how long a frame takes. Needs node.
set -eu
cd "$(dirname "$0")/.."
tools/build.sh
build/tools replays build/replays.txt
node tools/measure_page.mjs build/bloodcade.html build/replays.txt
build/tools measure
