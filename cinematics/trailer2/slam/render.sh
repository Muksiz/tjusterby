#!/bin/sh
# Assemble the Slam review cut in trailer2/out from local preview renders.
set -eu
here=$(cd "$(dirname "$0")" && pwd)
mkdir -p "$here/../out/slam"
cd "$here/../out/slam"
python3 -B "$here/mix.py"
python3 -B "$here/cut.py"
python3 -B "$here/picks.py"
ffmpeg -v error -i picture.mp4 -i mix.wav -i picks.srt \
  -map 0:v -map 1:a -map 2:s -c:v copy -c:a aac -b:a 256k \
  -c:s mov_text -disposition:s:0 0 -metadata:s:s:0 language=swe -metadata:s:s:0 handler_name="Nya scener" \
  -movflags +faststart -metadata title="Tjusterby Tycoon · Trailer 2 · Slam" \
  -y ../trailer2-slam.mp4
