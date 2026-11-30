import sys, numpy as np, wave, torch
from transformers import pipeline
w=wave.open(sys.argv[1]); a=np.frombuffer(w.readframes(w.getnframes()),np.int16).astype(np.float32)/32768
for mid in sys.argv[2:]:
    try:
        p=pipeline("automatic-speech-recognition", model=mid, device="cpu", chunk_length_s=30)
        kw={}
        if 'whisper' in p.model.config.model_type: kw=dict(generate_kwargs={"language":"uz","task":"transcribe"}, return_timestamps=True)
        r=p({"raw":a,"sampling_rate":16000}, **kw)
        print("###",mid,"\n",r.get('text'),"\n",r.get('chunks'))
    except Exception as e: print("###",mid,"ERR",repr(e)[:300])
