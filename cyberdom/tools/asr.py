import os
import sys, json
from faster_whisper import WhisperModel
import numpy as np, wave
w=wave.open(sys.argv[1]); audio=np.frombuffer(w.readframes(w.getnframes()),np.int16).astype(np.float32)/32768
m=WhisperModel(sys.argv[2], device="cpu", compute_type="int8", cpu_threads=4)
for lang in sys.argv[3].split(','):
    segs,info=m.transcribe(audio, language=lang if lang!='auto' else None, word_timestamps=True, beam_size=5, vad_filter=False)
    out=[]
    for s in segs:
        out.append({'start':s.start,'end':s.end,'text':s.text,'words':[{'w':w.word,'s':w.start,'e':w.end,'p':w.probability} for w in s.words]})
    print("LANG",lang,info.language,info.language_probability)
    for s in out: print(f"{s['start']:.2f}-{s['end']:.2f} {s['text']}")
    json.dump(out,open(os.environ["WORK"]+f"/asr_{lang}.json","w"),ensure_ascii=False,indent=1)
