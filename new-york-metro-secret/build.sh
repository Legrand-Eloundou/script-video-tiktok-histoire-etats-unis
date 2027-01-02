#!/bin/sh
# Refait la vidéo de bout en bout. LIB = bibliothèque de rendu ; machine sans carte graphique : LEMO_ANGLE=swiftshader
set -e
LIB="${LIB:-$HOME/lemo-opuscar}"
P="$(cd "$(dirname "$0")" && pwd)"; O="$P/out"; mkdir -p "$O"; cd "$LIB"
[ "$1" = son ] || node core/render/video.mjs "$P" --fps 24 --workers 4 --size 1080x1920 --out "$O/video.mp4"
node core/render/events.mjs "$P"
.venv/bin/python "$P/mix.py" "$LIB" "$P/../audio/new_york_voix_off.mp3" "$O/mix.wav"
node "$P/cues.mjs" "$O/cues.json" && .venv/bin/python core/render/srt.py "$O/cues.json" "$P/subtitles_fr.srt"
# assemblage : −14 LUFS en deux passes, crête sous −1 dBTP, H.264 yuv420p BT.709
J=$(ffmpeg -hide_banner -nostats -i "$O/mix.wav" -af loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')
v() { printf '%s' "$J" | sed -n "s/.*\"$1\" : \"\([^\"]*\)\".*/\1/p"; }
G=$(LC_ALL=C awk "BEGIN{printf \"%.2f\", -14 - ($(v input_i))}")
ffmpeg -v error -y -i "$O/video.mp4" -i "$O/mix.wav" -map 0:v -map 1:a \
  -vf "scale=in_range=tv:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p" -c:v libx264 -preset medium -crf 23 -color_primaries bt709 -color_trc bt709 -colorspace bt709 -color_range tv \
  -af "volume=${G}dB,aresample=192000,alimiter=limit=0.8:attack=2:release=60:level=false:latency=true,aresample=48000" -c:a aac -b:a 256k -t 105.5 -movflags +faststart "$P/new-york-metro-secret.mp4"
echo "$P/new-york-metro-secret.mp4"
