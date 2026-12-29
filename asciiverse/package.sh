#!/bin/sh
# Packs dist/mirror-maze-<target>.tar.gz (.zip for Windows) for av: the program,
# README.md, PATCHES.md and the licenses of the game and of QuickJS-ng.
#
#   asciiverse/package.sh x86_64-unknown-linux-musl
set -eu
cd "$(dirname "$0")/.."
target="$1"
case "$target" in *windows*) exe=.exe ;; *) exe= ;; esac
stage=stage/mirror-maze
rm -rf "$stage" && mkdir -p "$stage" dist-av
cp "out/mirror-maze$exe" LICENSE README.md PATCHES.md "$stage/"
cp asciiverse/quickjs/LICENSE "$stage/QUICKJS-LICENSE"
if [ -n "$exe" ]; then
  (cd "$stage" && zip -qr "../../dist-av/mirror-maze-$target.zip" .)
else
  tar -czf "dist-av/mirror-maze-$target.tar.gz" -C "$stage" .
fi
ls -l dist-av
