"""Kullanıcının kendi sesini referans alıp Türkçe metni o sesle okutur (Chatterbox Multilingual, CPU).

Kullanım:
  <venv-ses>/Scripts/python.exe -I ses_klon.py --ref referans.wav --metin metin.txt --cikti cikti.wav
      [--abarti 0.5] [--cfg 0.5] [--tohum 7]

- Metin cümlelere bölünür; her cümle ayrı üretilir (uzun metinde kalite düşmesin), aralarına 0,32 sn nefes
  (virgülde model kendi durur). Her cümle ayrıca <cikti>_parcalar/ altına NN.wav + NN.txt (cümle) olarak yazılır.
- Önbellek cümle metnine bakar: metin değişince yalnız değişen cümleler yeniden üretilir, fazla parçalar silinir.
  Beğenilmeyen cümle (metni aynı olsa da) --sadece N --tohum 101 ile yeniden üretilir.
- Sadece kullanıcının KENDİ sesi ve izniyle kullanılır.
"""
import argparse
import re
import sys
from pathlib import Path

import torch
import torchaudio as ta
from chatterbox.mtl_tts import ChatterboxMultilingualTTS

ap = argparse.ArgumentParser()
ap.add_argument('--ref', required=True)
ap.add_argument('--metin', required=True)
ap.add_argument('--cikti', required=True)
ap.add_argument('--abarti', type=float, default=0.5, help='duygu/vurgu (0.25-0.9)')
ap.add_argument('--cfg', type=float, default=0.5, help='tempo/sadakat (düşük = daha yavaş, sakin)')
ap.add_argument('--tohum', type=int, default=7)
ap.add_argument('--sadece', default=None, help='sadece bu cümleleri (1den, virgülle: 6,9,16) yeniden üret')
a = ap.parse_args()
only = {int(x) for x in a.sadece.split(',')} if a.sadece else None

text = Path(a.metin).read_text(encoding='utf-8').strip()
text = re.sub(r'["“”]', '', text)  # tırnaklar okunmaz; diyalog cümleleri ayrı bölünsün
sents = [s.strip() for s in re.split(r'(?<=[.!?…])\s+', text) if s.strip()]
out = Path(a.cikti)
parts = out.with_name(out.stem + '_parcalar')
parts.mkdir(parents=True, exist_ok=True)


def ayni(i, s):  # parça var ve aynı cümleden üretilmiş mi (NN.txt cümleyi saklar)
    p, t = parts / f'{i:02d}.wav', parts / f'{i:02d}.txt'
    return p.exists() and t.exists() and t.read_text(encoding='utf-8') == s


# önceki işten kalan fazla parçaları sil (ses_bitir klasördeki bütün parçaları birleştirir)
for f in parts.glob('[0-9][0-9].*'):
    if int(f.stem) > len(sents):
        f.unlink()
todo = [i for i, s in enumerate(sents, 1) if (i in only if only is not None else not ayni(i, s))]
for i, s in enumerate(sents, 1):
    if i not in todo:
        print(f'[{i}/{len(sents)}] aynı, atlandı: {s}', flush=True)
if todo:
    torch.manual_seed(a.tohum)
    model = ChatterboxMultilingualTTS.from_pretrained(device='cuda' if torch.cuda.is_available() else 'cpu')
    sr = model.sr
else:
    sr = ta.info(str(parts / '01.wav')).sample_rate
for i, s in enumerate(sents, 1):
    p = parts / f'{i:02d}.wav'
    if i not in todo:
        continue
    (parts / f'{i:02d}.json').unlink(missing_ok=True)  # eski kelime zamanları geçersiz
    torch.manual_seed(a.tohum + i)
    wav = model.generate(s, language_id='tr', audio_prompt_path=a.ref, exaggeration=a.abarti, cfg_weight=a.cfg)
    ta.save(str(p), wav, sr)
    (parts / f'{i:02d}.txt').write_text(s, encoding='utf-8')
    print(f'[{i}/{len(sents)}] {wav.shape[-1] / sr:.1f} sn: {s}', flush=True)

gap = torch.zeros(1, int(sr * 0.32))
chunks = []
for i in range(1, len(sents) + 1):
    w, r = ta.load(str(parts / f'{i:02d}.wav'))
    if r != sr:
        w = ta.functional.resample(w, r, sr)
    chunks += [w, gap]
ta.save(str(out), torch.cat(chunks[:-1], dim=1), sr)
print('bitti:', out, f'{sum(c.shape[-1] for c in chunks[:-1]) / sr:.1f} sn', file=sys.stderr)
