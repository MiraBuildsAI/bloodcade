#!/bin/sh
# Builds the page and checks that it plays exactly like the native build. Needs node.
set -eu
cd "$(dirname "$0")/.."
tools/build.sh
build/tools replays build/replays.txt
node tools/check_page.mjs build/bloodcade.html build/replays.txt frames & frames=$!
node tools/check_page.mjs build/bloodcade.html build/replays.txt memory & memory=$!
node tools/check_page.mjs build/bloodcade.html build/replays.txt damaged & damaged=$!
failed=0
for part in $frames $memory $damaged; do wait $part || failed=1; done
exit $failed
