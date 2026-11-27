#!/usr/bin/env bash
# Senaryoyu kullanıcının sesiyle okutur ve filme bağlar.
#   bash araclar/seslendir.sh [--tempo 1.0] [--sadece "2,3"] [--tohum 101]
# Girdi : is/metin.txt (rakamlar yazıyla: "yüz lira")
# Çıktı : is/ses.wav + is/ses.json, film/public/ses.wav, film/src/video/kelimeler.ts
# Önbellek cümle metnine bakar: metin değişince yalnız değişen cümleler yeniden üretilir.
set -euo pipefail
source "$(dirname "$0")/ortak.sh"
TEMPO=1.0; SADECE=""; TOHUM=7
while [ $# -gt 0 ]; do
  case "$1" in
    --tempo) TEMPO="$2"; shift 2 ;;
    --sadece) SADECE="$2"; shift 2 ;;
    --tohum) TOHUM="$2"; shift 2 ;;
    *) echo "bilinmeyen: $1"; exit 1 ;;
  esac
done
[ -s "$IS/metin.txt" ] || { echo "is/metin.txt yok"; exit 1; }

ARGS=(--ref "$KOK/ses/referans.wav" --metin "$IS/metin.txt" --cikti "$IS/ses_ham.wav" --tohum "$TOHUM")
[ -n "$SADECE" ] && ARGS+=(--sadece "$SADECE")
"$PY_SES" -I "$SK/ses_klon.py" "${ARGS[@]}"

P="$IS/ses_ham_parcalar"
eksik=()
for w in "$P"/[0-9][0-9].wav; do [ -f "${w%.wav}.json" ] || eksik+=("$w"); done
echo "== parçaların yazıya dökümü (kontrol et: metinle aynı mı?)"
[ ${#eksik[@]} -gt 0 ] && "$PY_W" -I "$SK/transkript_toplu.py" "${eksik[@]}" --kelime
for t in "$P"/[0-9][0-9].txt; do
  n=$(basename "$t" .txt); echo "$n METİN : $(cat "$t")"
  echo "$n DUYULAN: $("$PY_W" -I -c "import json,sys;print(' '.join(w[0] for w in json.load(open(sys.argv[1],encoding='utf-8'))))" "$P/$n.json")"
done

"$PY_W" -I "$SK/ses_bitir.py" "$P" "$IS/ses.wav" --tempo "$TEMPO" --nefes 0.3 --kuyruk 0.25
"$PY_W" -I "$SK/transkript_toplu.py" "$IS/ses.wav" --kelime >/dev/null
"$PY_W" -I "$SK/zaman_hizala.py" "$IS/metin.txt" "$IS/ses.json" "$KOK/film/src/video/kelimeler.ts"
cp "$IS/ses.wav" "$KOK/film/public/ses.wav"
echo "== hazır: is/ses.wav ($(ffprobe -v error -show_entries format=duration -of csv=p=0 "$IS/ses.wav") sn) → film/public/ses.wav, film/src/video/kelimeler.ts"
