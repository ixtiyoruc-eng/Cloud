import sys, numpy as np, wave
from faster_whisper import WhisperModel
w=wave.open(sys.argv[1]); A=np.frombuffer(w.readframes(w.getnframes()),np.int16).astype(np.float32)/32768
clips=[(0,4.6),(4.6,8.0),(8.0,11.5),(11.6,15.1),(15.1,17.8),(17.9,22.5)]
for mid in sys.argv[2:]:
    m=WhisperModel(mid, device="cpu", compute_type="int8", cpu_threads=4)
    for lang in (['uz','ru'] if 'large-v3'==mid else ['uz']):
        for a,b in clips:
            segs,_=m.transcribe(A[int(a*16000):int(b*16000)], language=lang, beam_size=10, best_of=5, temperature=0)
            print(mid[-20:],lang,a,'|',' '.join(s.text for s in segs))
