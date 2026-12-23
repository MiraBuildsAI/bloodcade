#!/bin/sh
# Builds the page into one file: build/bloodcade.html
set -eu
cd "$(dirname "$0")/.."
mkdir -p build
# `z` makes the smallest module. It runs about as fast as `2`.
blood build web --target wasm32-unknown-unknown --emit cdylib --opt z -o build/web.wasm
blood build tools -o build/tools
build/tools pack build/web.wasm build/bloodcade.html
echo "Open build/bloodcade.html in a browser."
