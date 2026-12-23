#!/bin/sh
set -eu
cd "$(dirname "$0")"
most=2300000

mkdir -p build
rm -f build/sharing.wasm assets/parser.wasm
BLOOD_WASM_LD="$PWD/worker/wasm-ld" blood build worker --target wasm32-unknown-unknown --emit cdylib --opt s -o build/sharing.wasm
blood build browser --target wasm32-unknown-unknown --emit cdylib --opt z -o assets/parser.wasm
cp worker/*.js build/

size=$(wc -c < build/sharing.wasm)
echo "sharing.wasm has $size of $most bytes"
[ "$size" -le "$most" ]
