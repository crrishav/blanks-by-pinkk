#!/usr/bin/env bash
# Builds the background video from media/background-original.mp4. Needs ffmpeg and
# ImageMagick. Writes a wide copy, a 9:16 copy for phones (turned 90 degrees
# counter-clockwise), each as AV1 (smallest) and H.264 (plays everywhere), plus the
# still image shown while the video loads.
set -euo pipefail
cd "$(dirname "$0")/.."

src=media/background-original.mp4
out=src/lib/assets/video
frames=264 # the two frames after these repeat the first, which would stall the loop
mkdir -p "$out"

for name in background background-phone; do
	filter=null
	[ "$name" = background-phone ] && filter=transpose=2
	ffmpeg -v error -y -i "$src" -frames:v $frames -vf "$filter" -an -map_metadata -1 \
		-c:v libsvtav1 -preset 4 -crf 48 -g 132 -pix_fmt yuv420p -movflags +faststart \
		-svtav1-params log=1 "$out/$name-av1.mp4"
	ffmpeg -v error -y -i "$src" -frames:v $frames -vf "$filter" -an -map_metadata -1 \
		-c:v libx264 -preset veryslow -crf 30 -pix_fmt yuv420p -movflags +faststart "$out/$name.mp4"
	still=$(mktemp --suffix=.png)
	ffmpeg -v error -y -i "$out/$name.mp4" -frames:v 1 "$still"
	magick "$still" -quality 62 "$out/$name.webp"
	rm -f "$still"
done
