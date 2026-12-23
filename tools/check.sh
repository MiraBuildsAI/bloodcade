#!/bin/sh
# Builds the page and checks that it plays exactly like the native build. Needs node.
set -eu
cd "$(dirname "$0")/.."
tools/build.sh
build/tools replays build/replays.txt
node tools/check_page.mjs build/bloodcade.html build/replays.txt
