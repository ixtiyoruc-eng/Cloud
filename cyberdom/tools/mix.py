import os
import json, numpy as np, wave, subprocess, sys
sr=int(sys.argv[3]) if len(sys.argv)>3 else 48000
src=subprocess.run(['ffmpeg','-v','error','-i',os.environ['SRC'],'-vn','-f','f32le','-ac','2','-ar',str(sr),'-'],capture_output=True).stdout
A=np.frombuffer(src,np.float32).reshape(-1,2).astype(np.float64)
def load(n):
    raw=subprocess.run(['ffmpeg','-v','error','-i',os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','sfx',f'{n}.wav'),'-f','f32le','-ac','2','-ar',str(sr),'-'],capture_output=True).stdout
    return np.frombuffer(raw,np.float32).reshape(-1,2).astype(np.float64)
cues=json.load(open(os.environ['WORK']+'/cues.json'))
S=np.zeros_like(A); cache={}
master=float(sys.argv[2]) if len(sys.argv)>2 else -10  # dB applied to all SFX
for t,n,g in cues:
    if n not in cache: cache[n]=load(n)
    x=cache[n]; s=max(0,int(t*sr)); e=min(len(S),s+len(x))
    S[s:e]+=x[:e-s]*10**((g+master)/20)
import os
Y=S if os.environ.get('SFX_ONLY') else A+S
if os.environ.get('SFX_ONLY'):
    g=10**(-6/20)/np.abs(S).max(); Y=S*g; print('sfx-only gain dB',20*np.log10(g))
pk=np.abs(Y).max(); print('sfx peak dB',20*np.log10(np.abs(S).max()),'mix peak dB',20*np.log10(pk))
if pk>0.98: Y*=0.98/pk; print('scaled to avoid clipping')
w=wave.open(sys.argv[1],'w'); w.setnchannels(2); w.setsampwidth(3); w.setframerate(sr)
b=(np.clip(Y,-1,1)*8388607).astype(np.int32)
w.writeframes(np.stack([(b>>s)&255 for s in (0,8,16)],-1).astype(np.uint8).tobytes()); w.close()
