#!/usr/bin/env bash
# Builds the product photos the site uses from the untouched ones in
# media/products-original: raises exposure and highlights, then writes each photo
# at three widths so small screens download less. Needs ImageMagick.
set -euo pipefail
cd "$(dirname "$0")/.."

EXPOSURE=1.16   # overall gain
HIGHLIGHTS=0.07 # extra lift for the lighter areas
QUALITY=82

lut=$(mktemp --suffix=.pgm)
trap 'rm -f "$lut"' EXIT

# A 256-step tone curve. Above 0.88 it eases towards white so bright fabric keeps detail.
awk -v e="$EXPOSURE" -v h="$HIGHLIGHTS" 'BEGIN {
	print "P2\n256 1\n65535"
	for (i = 0; i < 256; i++) {
		x = i / 255
		t = (x - 0.25) / 0.5; t = t < 0 ? 0 : t > 1 ? 1 : t
		y = x * e + h * t * t * (3 - 2 * t)
		if (y > 0.88) y = 0.88 + 0.12 * (1 - exp(-(y - 0.88) / 0.12))
		printf "%d\n", y * 65535 + 0.5
	}
}' > "$lut"

out=src/lib/assets/products
mkdir -p "$out"
for src in media/products-original/*.webp; do
	name=$(basename "$src" .webp)
	# The widths here must match the ones listed in src/lib/catalog.js.
	for width in 400 640 full; do
		if [ "$width" = full ]; then resize=(); file="$name.webp"
		else resize=(-resize "${width}x"); file="$name-$width.webp"; fi
		magick "$src" "$lut" -channel RGB -clut +channel "${resize[@]}" \
			-quality "$QUALITY" -define webp:alpha-quality=90 -define webp:method=6 "$out/$file"
	done
done
