"""Senaryo kelimelerini Whisper kelime zamanlarıyla hizalar ve plan için kelimeler.ts yazar.
Altyazı senaryodaki yazımı kullanır (rakam, kesme işareti, noktalama); zamanlar Whisper'dan.
Kullanım: python -I zaman_hizala.py metin.txt whisper.json cikti.ts
"""
import difflib
import json
import re
import sys

metin, wjson, out = sys.argv[1:4]
script = open(metin, encoding='utf-8').read().split()
wh = json.load(open(wjson, encoding='utf-8'))


def norm(w):
    w = w.replace('İ', 'i').replace('I', 'ı').lower()
    return re.sub(r"[^\w']", '', w)


a = [norm(w) for w in script]
b = [norm(w[0]) for w in wh]
times = [None] * len(script)
sm = difflib.SequenceMatcher(a=a, b=b, autojunk=False)
for tag, i1, i2, j1, j2 in sm.get_opcodes():
    if tag == 'equal':
        for k in range(i2 - i1):
            times[i1 + k] = (wh[j1 + k][1], wh[j1 + k][2])
    elif tag == 'replace':
        # aynı sayıda kelimeyse birebir; değilse aralığı orantılı böl
        s, e = wh[j1][1], wh[j2 - 1][2]
        n = i2 - i1
        for k in range(n):
            times[i1 + k] = (round(s + (e - s) * k / n, 2), round(s + (e - s) * (k + 1) / n, 2))
matched = sum(t is not None for t in times)
# eksikleri komşulardan doldur
for i, t in enumerate(times):
    if t is None:
        prev = next((times[j][1] for j in range(i - 1, -1, -1) if times[j]), 0.0)
        nxt = next((times[j][0] for j in range(i + 1, len(times)) if times[j]), prev + 0.3)
        times[i] = (round(prev, 2), round(max(prev + 0.1, nxt), 2))
miss = [script[i] for i, t in enumerate(times) if t is None]
src = ('// Whisper large-v3-turbo kelime zamanları senaryoya hizalandı (zaman_hizala.py).\n'
       f'// {matched}/{len(script)} kelime birebir eşleşti; kalanlar komşulardan.\n'
       'export const WORD_TIMES: [string, number, number][] = [\n')
src += ''.join(f'  [{json.dumps(w, ensure_ascii=False)}, {s:.2f}, {e:.2f}],\n' for w, (s, e) in zip(script, times)) + '];\n'
open(out, 'w', encoding='utf-8').write(src)
print(f'{matched}/{len(script)} eşleşti; son kelime {script[-1]} {times[-1]}')
for tag, i1, i2, j1, j2 in sm.get_opcodes():
    if tag != 'equal':
        print(tag, ' '.join(script[i1:i2]), '<->', ' '.join(w[0] for w in wh[j1:j2]))
