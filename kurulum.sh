#!/usr/bin/env bash
# Bulut (claude.ai/code, Linux) kurulumu. Ortamın "Setup script" alanına şunu yaz:  bash kurulum.sh
# Tekrar çalıştırmak güvenli: kurulu olanı atlar. İlk kurulum ~10-15 dk (torch + modeller ~5 GB).
set -euo pipefail
cd "$(dirname "$0")"

if ! command -v ffmpeg >/dev/null 2>&1; then
  (sudo -n true 2>/dev/null && S=sudo || S="")
  $S apt-get update -qq && $S apt-get install -y -qq ffmpeg fonts-dejavu-core >/dev/null
fi

PY=$(command -v python3.12 || command -v python3)
if [ ! -x .venv-ses/bin/python ]; then
  "$PY" -m venv .venv-ses
  .venv-ses/bin/pip install -q --upgrade pip
  .venv-ses/bin/pip install -q torch==2.6.0 torchaudio==2.6.0 --index-url https://download.pytorch.org/whl/cpu
  .venv-ses/bin/pip install -q -r araclar/gereksinim_ses.txt
fi
if [ ! -x .venv/bin/python ]; then
  "$PY" -m venv .venv
  .venv/bin/pip install -q --upgrade pip
  .venv/bin/pip install -q -r araclar/gereksinim_whisper.txt
fi

# modelleri önceden indir (ilk seslendirmede beklemeyelim)
.venv-ses/bin/python -I -c "from chatterbox.mtl_tts import ChatterboxMultilingualTTS as M; M.from_pretrained(device='cpu')" >/dev/null 2>&1 || true
.venv/bin/python -I -c "from faster_whisper import WhisperModel as W; W('mobiuslabsgmbh/faster-whisper-large-v3-turbo', device='cpu', compute_type='int8')" >/dev/null 2>&1 || true

(cd film && [ -d node_modules ] || npm ci --no-audit --no-fund)
(cd film && npx remotion browser ensure >/dev/null 2>&1 || true)
echo "kurulum tamam"
