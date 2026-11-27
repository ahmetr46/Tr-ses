"""Kelime zamanlı transkript (faster-whisper large-v3-turbo, CPU int8). PyAV yerine ffmpeg ile okur.
Kullanım: <venv>/Scripts/python.exe -I transkript.py ses.(wav|mp4) cikti.json"""
import json, subprocess, sys
import numpy as np
from faster_whisper import WhisperModel
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', sys.argv[1], '-ac', '1', '-ar', '16000', '-f', 's16le', '-'], capture_output=True, check=True).stdout
a = np.frombuffer(raw, np.int16).astype(np.float32) / 32768
m = WhisperModel('mobiuslabsgmbh/faster-whisper-large-v3-turbo', device='cpu', compute_type='int8')
segs, _ = m.transcribe(a, language='tr', word_timestamps=True, beam_size=5, vad_filter=False)
out = [[w.word.strip(), round(w.start, 2), round(w.end, 2)] for s in segs for w in s.words]
json.dump(out, open(sys.argv[2], 'w', encoding='utf-8'), ensure_ascii=False)
print(' '.join(w[0] for w in out))
