"""Klon parçalarını yayına hazır tek sese çevirir (ses_klon.py'nin _parcalar/ klasöründen).

Her parça: baştaki/sondaki sessizlik kırpılır, cümle içi uzun duraklar kısaltılır. Parçalar arasına kısa nefes
konur, tempo (atempo, perde bozulmaz), hafif EQ + kompresör, -14 LUFS.

Klon her cümlenin sonuna 0,3-2 sn kuyruk (garip nefes/uğultu) ekler. Parçanın yanında Whisper kelime JSON'u
(NN.json, transkript_toplu.py --kelime) varsa parça son kelimeden sonraki ilk sessizlik çukurunda (en geç --kuyruk sn sonra) kesilip söndürülür.
Klon sesi gerçek sese göre koyu (3-12 kHz ~10 dB düşük, "buğuk"): --tiz ile 3,5 kHz üstü yükseltilir.

Kullanım: python -I ses_bitir.py <parcalar_klasoru> <cikti.wav> [--tempo 1.15] [--nefes 0.25] [--durak 0.15] [--kuyruk 0.15]
ffmpeg PATH'te olmalı.
"""
import argparse
import json
import subprocess
import tempfile
from pathlib import Path

ap = argparse.ArgumentParser()
ap.add_argument('parcalar')
ap.add_argument('cikti')
ap.add_argument('--tempo', type=float, default=1.15, help='konuşma hızı çarpanı (1 = klonun kendi hızı)')
ap.add_argument('--nefes', type=float, default=0.25, help='cümleler arası boşluk (sn, tempodan önce)')
ap.add_argument('--durak', type=float, default=0.15, help='cümle içi durakların kısaltılacağı en uzun süre (sn)')
ap.add_argument('--kuyruk', type=float, default=0.15, help='son kelimeden sonra bırakılan süre (sn)')
ap.add_argument('--tiz', type=float, default=6.0, help='3,5 kHz üstü yükseltme (dB); klon gerçek sesten ~10 dB koyu (buğuk)')
a = ap.parse_args()

parts = sorted(Path(a.parcalar).glob('[0-9][0-9].wav'))
if not parts:
    raise SystemExit(f'parça yok: {a.parcalar}')
tmp = Path(tempfile.mkdtemp(prefix='ses_bitir_'))
trim = (f'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.03,'
        f'silenceremove=stop_periods=-1:stop_duration={a.durak}:stop_threshold=-45dB:stop_silence={a.durak}')


def kuyruk_sonu(p, son, pay):
    """Son kelimeden sonra [son, son+pay] aralığının en sessiz noktasında (20 ms RMS) kes.
    Sabit pay kuyruk gürültüsünün başını ("mikrofon düşmesi") bırakabiliyor; ilk kısa çukurda kesmek ise
    sondaki yumuşak sesliyi yutuyor ("artması" → "artmas"), bu yüzden en derin çukur."""
    import numpy as np
    sr = 24000
    x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', str(p), '-ac', '1', '-ar', str(sr), '-f', 'f32le', '-'],
                                     capture_output=True, check=True).stdout, np.float32)
    h = 240  # 10 ms adım, 20 ms pencere
    ts = range(int(son * sr), min(len(x) - 2 * h, int((son + pay) * sr)), h)
    if not ts:
        return son + pay
    ref = np.abs(x).max() + 1e-9
    rms = [20 * np.log10(np.sqrt(np.mean(x[t:t + 2 * h] ** 2)) / ref + 1e-12) for t in ts]
    for t, r in zip(ts, rms):  # ilk gerçek sessizlik (kısa çukurlar -50'ye inmiyor)
        if r < -50:
            return t / sr + 0.01
    return ts[int(np.argmin(rms))] / sr + 0.01


lst = []
for i, p in enumerate(parts):
    q = tmp / f'{i:02d}.wav'
    cut = ''
    js = p.with_suffix('.json')
    if js.exists():
        words = json.loads(js.read_text(encoding='utf-8'))
        if words:
            end = kuyruk_sonu(p, words[-1][2], a.kuyruk)
            cut = f'atrim=end={end:.3f},afade=t=out:st={max(0, end - 0.06):.3f}:d=0.06,'
            print(f'{p.name}: son kelimeden sonra kesildi ({end:.2f} sn)')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(p), '-af', f'pan=mono|c0=c0,{cut}{trim}', '-ar', '44100', str(q)], check=True)
    lst.append(q)
gap = tmp / 'nefes.wav'
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'lavfi', '-i', f'anullsrc=r=44100:cl=mono', '-t', str(a.nefes), str(gap)], check=True)
txt = tmp / 'liste.txt'
txt.write_text(''.join(f"file '{q.as_posix()}'\nfile '{gap.as_posix()}'\n" for q in lst), encoding='utf-8')
chain = (f'atempo={a.tempo},highpass=f=90,equalizer=f=250:t=q:w=1:g=-5,highshelf=f=3500:g={a.tiz},'
         'equalizer=f=7000:t=q:w=1:g=2,'
         'acompressor=threshold=-20dB:ratio=3:attack=8:release=120,loudnorm=I=-14:TP=-1.5:LRA=9')
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', str(txt), '-af', chain,
                '-ar', '48000', '-ac', '1', a.cikti], check=True)
d = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', a.cikti],
                   capture_output=True, text=True).stdout.strip()
print(f'bitti: {a.cikti} ({float(d):.1f} sn, -14 LUFS)')
