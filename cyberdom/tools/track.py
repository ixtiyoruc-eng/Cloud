# faces.json (face.py natijasi) -> engine/track.json: captions bloki yuzga bog'lanadi
# ishlatish: WORK=... python3 track.py <cut_kadrlar, masalan 118> [chiqish.json]
import json, sys, os, numpy as np
f=json.load(open(os.environ['WORK']+'/faces.json'))
f=[v if (v and v[3]>300) else None for v in f]          # mayda (qo'l va h.k.) aniqlanishlarni tashlash
n=len(f); idx=[i for i,v in enumerate(f) if v]
X=np.interp(range(n),idx,[f[i][0] for i in idx]); Y=np.interp(range(n),idx,[f[i][1] for i in idx]); Hh=np.interp(range(n),idx,[f[i][3] for i in idx])
cuts=[0]+[int(c) for c in sys.argv[1].split(',') if c]+[n] if len(sys.argv)>1 else [0,n]
def sm(a,s=4):
    out=a.copy()
    for a0,a1 in zip(cuts[:-1],cuts[1:]):
        seg=a[a0:a1]; k=np.exp(-0.5*(np.arange(-3*s,3*s+1)/s)**2); k/=k.sum()
        out[a0:a1]=np.convolve(np.pad(seg,3*s,mode='edge'),k,'valid')
    return out
cx=np.clip(sm(X),900,1180); cy=np.clip(sm(Y+1.25*Hh),1750,2650)   # ko'krak sathi, IG safe zone ichida
out=sys.argv[2] if len(sys.argv)>2 else os.environ['WORK']+'/track.json'
json.dump({'fps':25,'x':[round(v,1) for v in cx],'y':[round(v,1) for v in cy]},open(out,'w'))
print('saqlandi',out)
