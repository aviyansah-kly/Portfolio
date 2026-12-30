#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p .work public/{map,moves}
python3 tools/fetch.py
python3 tools/sculpt.py 2
node tools/pack.mjs 98000
node tools/render.mjs map
poses=(knee press machine front lateral bird row curl triceps crunch plank bridge kick squat legpress)
python3 tools/pose.py "${poses[@]}"
node tools/render.mjs moves "${poses[@]}"
