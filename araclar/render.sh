#!/usr/bin/env bash
# film/src/video/ içindeki filmi render eder, sesi -14 LUFS'e getirir, cikti/<ad>.mp4 yazar.
#   bash araclar/render.sh <ad>        örn: bash araclar/render.sh enflasyon
# Aynı ad daha önce üretildiyse üzerine yazmaz: <ad>_v2.mp4, <ad>_v3.mp4 ... (her sürüm ayrı indirilir).
# Son satır çıktı dosyasının yolunu yazar.
set -euo pipefail
source "$(dirname "$0")/ortak.sh"
AD="${1:?video adı ver: bash araclar/render.sh <ad>}"
AD=$(echo "$AD" | tr ' ' '_' | LC_ALL=C tr -cd 'A-Za-z0-9_-')   # yalnız ASCII (ğ→g yazdır)
OUT="$CIKTI/$AD.mp4"; n=2
while [ -e "$OUT" ]; do OUT="$CIKTI/${AD}_v$n.mp4"; n=$((n + 1)); done

cd "$KOK/film"
npx remotion render src/index.ts Video "$IS/ham.mp4" --gl="$GL" --concurrency="${CONC:-2}" --log=error
# -crf 23: 60 sn ≈ 10-15 MB (indirme sayfasının 15 MB sınırı)
ffmpeg -v error -y -i "$IS/ham.mp4" -c:v libx264 -preset medium -crf "${CRF:-23}" -pix_fmt yuv420p \
  -af "loudnorm=I=-14:TP=-1.5:LRA=11" -ar 48000 -c:a aac -b:a 192k -movflags +faststart "$OUT"
echo "boyut: $(du -h "$OUT" | cut -f1), süre: $(ffprobe -v error -show_entries format=duration -of csv=p=0 "$OUT") sn"
echo "$OUT"
