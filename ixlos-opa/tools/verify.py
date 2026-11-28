import numpy as np, wave
exec(open('/tmp/claude-0/-home-user/359ed75b-feb4-52b4-8ad8-667de810636d/scratchpad/tools/match2.py').read().split("idx=dict")[0])
idx=dict(l.rstrip('\n').split('\t') for l in open(S+'sfxdrive/wav/index.tsv'))
Rh=R[:,cen>1500]
res=[]
for k,name in idx.items():
    x=load(S+f'sfxdrive/wav/{k}.wav');B=bands(x);e=B.sum(1)
    if e.max()<1e-9: continue
    a=np.where(e>e.max()*1e-3)[0];B=B[a[0]:a[-1]+1][:int(1.6*sr/H)]
    if len(B)<6: continue
    C=B[:,cen>1500]
    best=(0,0,0)
    for o in range(0,len(Rh)-4):
        L=min(len(C),len(Rh)-o)
        if L<6: continue
        r=Rh[o:o+L];c=C[:L]
        ratio=np.sort((r/(c+1e-12)).ravel())
        g=ratio[int(len(ratio)*0.05)]  # 95% of bins satisfy g*c<=r
        expl=np.minimum(g*c,r).sum()/r.sum()
        # also require candidate covers most of its own energy (not truncated)
        cov=c.sum()/C.sum()
        sc=expl*cov
        if sc>best[0]:best=(sc,o,expl)
    res.append((best[0],best[1]*H/sr,best[2],len(C)*H/sr,name))
res.sort(reverse=True)
for r in res[:20]:print(f'{r[0]:.3f} at {r[1]:.2f}s explains {r[2]*100:.0f}% len {r[3]:.2f}s {r[4]}')
