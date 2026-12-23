#!/bin/sh
set -eu
cd "$(dirname "$0")"
mkdir -p build assets/pkg
BLOOD_WASM_LD="$PWD/worker/wasm-ld" blood build worker --target wasm32-unknown-unknown --emit cdylib --opt s -o build/sharing.wasm
cp worker/*.js build/
