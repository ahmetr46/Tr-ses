"""Birden çok ses dosyasını tek model yüklemesiyle yazıya döker.
Kullanım: <venv>/Scripts/python.exe -I transkript_toplu.py a.wav b.wav ...   (--kelime: kelime zamanlarını JSON olarak da yaz)
"""
import json
import os
import subprocess
import sys

import numpy as np
from faster_whisper import WhisperModel

args = [a for a in sys.argv[1:] if not a.startswith('--')]
words = '--kelime' in sys.argv
m = WhisperModel('mobiuslabsgmbh/faster-whisper-large-v3-turbo', device='cpu', compute_type='int8')
for f in args:
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', '16000', '-f', 's16le', '-'],
                         capture_output=True, check=True).stdout
    a = np.frombuffer(raw, np.int16).astype(np.float32) / 32768
    segs, _ = m.transcribe(a, language='tr', beam_size=5, vad_filter=False, word_timestamps=words)
    segs = list(segs)
    print(os.path.basename(f), '|', ' '.join(s.text.strip() for s in segs), flush=True)
    if words:
        out = [[w.word.strip(), round(w.start, 2), round(w.end, 2)] for s in segs for w in s.words]
        json.dump(out, open(os.path.splitext(f)[0] + '.json', 'w', encoding='utf-8'), ensure_ascii=False)
