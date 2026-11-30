import os
import numpy as np, wave, sys
w=wave.open(os.environ['WORK']+'/ref_audio.wav'); x=np.frombuffer(w.readframes(w.getnframes()),np.int16)/32768; sr=44100
# stereo copy for output
import subprocess
st=subprocess.run(['ffmpeg','-v','error','-i',os.environ['REF'],'-vn','-f','f32le','-ac','2','-ar','44100','-'],capture_output=True).stdout
X=np.frombuffer(st,np.float32).reshape(-1,2).copy()
n=2048;h=512;win=np.hanning(n)
def stft(a): return np.array([np.fft.rfft(a[i:i+n]*win) for i in range(0,len(a)-n,h)])
def istft(S,L):
    out=np.zeros(L);ws=np.zeros(L)
    for k,i in enumerate(range(0,L-n,h)):
        out[i:i+n]+=np.fft.irfft(S[k])*win; ws[i:i+n]+=win**2
    return out/np.maximum(ws,1e-6)
quiet=[(1.0,1.35),(1.62,1.88),(2.1,2.45),(2.62,2.78),(3.75,4.15)]
res=[]
for c in range(2):
    a=X[:,c].astype(np.float64); S=stft(a); mag=np.abs(S)
    t=np.arange(len(S))*h/sr
    m=np.zeros(len(S),bool)
    for q0,q1 in quiet: m|=(t>=q0)&(t<q1)
    prof=np.mean(mag[m],0)
    g=np.clip(1-2.0*prof/(mag+1e-9),0.0,1)  # oversubtract
    # smooth gains
    res.append(istft(S*g,len(a)))
Y=np.stack(res,1)
# onset detection on denoised
mono=Y.mean(1); hop=220
env=np.array([np.sqrt(np.mean(mono[i:i+hop]**2)) for i in range(0,len(mono)-hop,hop)])
db=20*np.log10(env+1e-9)
print('peak denoised dB',db.max())
on=[];last=-1
for i in range(2,len(db)):
    if db[i]>-24 and db[i]-db[i-2]>5 and (i-last)*hop/sr>0.06: on.append(i*hop/sr); last=i
print('onsets',[round(o,3) for o in on])
np.save(''+os.environ['WORK']+'/sfx/den.npy',Y)
def write(fn,a):
    a=np.clip(a,-1,1); ww=wave.open(fn,'w'); ww.setnchannels(2); ww.setsampwidth(2); ww.setframerate(sr); ww.writeframes((a*32767).astype(np.int16).tobytes()); ww.close()
write(''+os.environ['WORK']+'/sfx/ref_denoised.wav',Y)
for k,o in enumerate([o for o in on if o<4.1]):
    s=int((o-0.015)*sr); e=int((o+0.22)*sr); seg=Y[s:e].copy()
    f=np.ones(len(seg)); fo=int(0.08*sr); f[-fo:]=np.linspace(1,0,fo)**2; f[:int(0.004*sr)]=np.linspace(0,1,int(0.004*sr))
    seg*=f[:,None]; write(f''+os.environ['WORK']+'/sfx/pop_{k:02d}_{o:.2f}.wav',seg)
