# Ortak ayarlar: seslendir.sh ve render.sh bunu "source" eder. Linux (bulut) ve Windows Git Bash'te çalışır.
KOK="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SK="$KOK/.claude/skills/ricks-tarzi-animasyonlu-short/scripts"
IS="$KOK/is"          # tek çalışma klasörü: her iş bunun üzerine yazar (git'e girmez)
CIKTI="$KOK/cikti"    # bitmiş videolar (git'e girmez)
mkdir -p "$IS" "$CIKTI"

if [ -x "$KOK/.venv-ses/bin/python" ]; then            # bulut: kurulum.sh repo içine kurar
  PY_SES="$KOK/.venv-ses/bin/python"; PY_W="$KOK/.venv/bin/python"; GL=swangle
else                                                    # bu bilgisayar (Windows)
  V="$HOME/.claude/skills/ricks-tarzi-animasyonlu-short"
  PY_SES="$V/.venv-ses/Scripts/python.exe"; PY_W="$V/.venv/Scripts/python.exe"; GL=angle
  if ! command -v ffmpeg >/dev/null 2>&1 && [ -n "$LOCALAPPDATA" ]; then
    FFB=$(ls -d "$LOCALAPPDATA"/Microsoft/WinGet/Packages/Gyan.FFmpeg*/ffmpeg-*/bin 2>/dev/null | head -1)
    [ -n "$FFB" ] && export PATH="$FFB:$PATH"
  fi
fi
export PYTHONUTF8=1
