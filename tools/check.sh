#!/bin/sh
# Builds the page and checks that it plays exactly like the native build. Needs node.
set -eu
cd "$(dirname "$0")/.."
tools/build.sh
build/tools replays build/replays.txt
parts=
check() { node tools/check_page.mjs build/bloodcade.html build/replays.txt "$@" & parts="$parts $!"; }
for game in $(cut -d. -f2 build/replays.txt | sort -u); do
  check frames "$game"
  check memory "$game"
done
check damaged
failed=0
for part in $parts; do wait "$part" || failed=1; done
exit $failed
