import numpy as np, wave
S='/tmp/claude-0/-home-user/359ed75b-feb4-52b4-8ad8-667de810636d/scratchpad/'
def load(p):
    w=wave.open(p);return np.frombuffer(w.readframes(w.getnframes()),np.int16).astype(np.float32)/32768
N=1024;H=256;sr=22050
edges=np.unique(np.geomspace(4,N//2,57).astype(int));cen=np.array([(a+b)/2*sr/N for a,b in zip(edges[:-1],edges[1:])])
def bands(x):
    if len(x)<N:x=np.pad(x,(0,N-len(x)))
    fr=np.lib.stride_tricks.sliding_window_view(x,N)[::H]*np.hanning(N)
    M=np.abs(np.fft.rfft(fr,axis=1))**2
    return np.stack([M[:,a:b].sum(1) for a,b in zip(edges[:-1],edges[1:])],1)
R=bands(load(S+'ref3/ref.wav'))[:int(1.7*sr/H)]
hi=cen>2200
Rl=np.log10(R[:,hi]+1e-9)
idx=dict(l.rstrip('\n').split('\t') for l in open(S+'sfxdrive/wav/index.tsv'))
out=[]
for k,name in idx.items():
    x=load(S+f'sfxdrive/wav/{k}.wav')
    B=bands(x); e=B.sum(1)
    if e.max()<1e-9: continue
    a=np.where(e>e.max()*1e-3)[0]; B=B[a[0]:a[-1]+1][:int(1.6*sr/H)]
    if len(B)<12: continue
    Tl=np.log10(B[:,hi]+1e-9)
    best=(-9,0)
    for o in range(-len(B)//2, len(Rl)-len(B)//2):
        s0=max(0,o); s1=min(len(Rl),o+len(B))
        if s1-s0<12: continue
        r=Rl[s0:s1]; t=Tl[s0-o:s1-o]
        # spectro-temporal correlation over full overlap
        rn=(r-r.mean())/(r.std()+1e-6); tn=(t-t.mean())/(t.std()+1e-6)
        c=(rn*tn).mean()*min(1,(s1-s0)/len(B))
        if c>best[0]:best=(c,o)
    out.append((best[0],best[1]*H/sr,len(B)*H/sr,name))
out.sort(reverse=True)
for r in out[:25]:print(f'{r[0]:.3f} start {r[1]:+.2f}s len {r[2]:.2f}s {r[3]}')
