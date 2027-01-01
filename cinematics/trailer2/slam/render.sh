#!/bin/sh
# Assemble the Slam review cut in trailer2/out from local preview renders.
set -eu
here=$(cd "$(dirname "$0")" && pwd)
mkdir -p "$here/../out/slam"
cd "$here/../out/slam"
python3 -B "$here/mix.py"
python3 -B "$here/cut.py"
ffmpeg -v error -i picture.mp4 -i mix.wav -c:v copy -c:a aac -b:a 256k \
  -movflags +faststart -metadata title="Tjusterby Tycoon · Trailer 2 · Slam" \
  -y ../trailer2-slam.mp4
