# Tr-ses

Senaryo ver → kendi sesimle (klon) okunur → sese bağlı animasyonlu dikey video (1080x1920) → indirme linki.

Claude Code ile çalışır; ayrıntılı akış `CLAUDE.md`'de.

## Bulutta (claude.ai/code)
1. Ortam ayarlarında bu repoyu seç, ağ erişimi: pypi, npm, huggingface.co, download.pytorch.org açık olmalı
   (en kolayı "Full").
2. Setup script: `bash kurulum.sh` (ilk sefer ~10-15 dk).
3. Oturumda senaryoyu yaz: "Bu senaryoyla video yap: ..." → Claude sesi üretir, filmi render eder, linki verir.
   Güncelleme: "2. cümleyi şöyle değiştir" → yalnız değişen cümle yeniden okunur, yeni sürüm ayrı link.

## Bu bilgisayarda
Git Bash'te aynı komutlar: `bash araclar/seslendir.sh`, `bash araclar/render.sh <ad>`
(Python ortamları `~/.claude/skills/ricks-tarzi-animasyonlu-short/.venv*`).

## Süreler (CPU)
Ses: 1 sn ≈ 40 sn üretim (10 sn video ≈ 7 dk, 60 sn ≈ 40 dk). Render: 10 sn ≈ 2-4 dk.

Ses dosyası (`ses/referans.wav`) repo sahibinin kendi sesidir; başkasının sesiyle kullanılmaz.
