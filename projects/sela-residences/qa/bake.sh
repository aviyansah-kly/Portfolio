#!/usr/bin/env bash
set -eu
# The live application and its normal build use the checked-in output.
# This offline task is only needed for changes to room geometry or lights.
command -v g++ >/dev/null
stage=$(mktemp -d)
trap 'rm -rf "$stage"' EXIT
export SELA_BAKE="$stage"
mkdir -p public/light
node_modules/.bin/esbuild qa/bake.ts --bundle --platform=node --outfile="$stage/geometry.cjs"
node "$stage/geometry.cjs"
g++ -O3 -march=native -std=c++17 -fopenmp qa/light.cpp -lembree4 -lwebp -o "$stage/illuminate"
for mesh in 04B-inside 04B-cut 07A-inside 07A-cut 10A-inside 10A-cut; do
  "$stage/illuminate" "$mesh" 44
done
