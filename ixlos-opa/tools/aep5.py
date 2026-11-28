import sys, py_aep
app=py_aep.parse(sys.argv[1]); pr=app.project
want=sys.argv[2:]
def ga(o,n,d=None):
    try: return getattr(o,n)
    except Exception: return d
for c in pr.compositions:
    if want and c.name not in want: continue
    print(f"\n### {c.name} {c.width}x{c.height}")
    for l in list(c.layers)[:40]:
        tr=ga(l,'transform'); 
        if tr is None: continue
        out=[]
        for pn in ['anchor_point','position','scale','rotation','x_rotation','y_rotation','orientation','opacity','point_of_interest','zoom']:
            p=ga(tr,pn)
            if p is None: continue
            ks=[]
            try: ks=list(p.keyframes)
            except Exception: pass
            if ks:
                out.append(f"{pn}: KEYS {[(round(ga(k,'time',0),2),str(ga(k,'value',''))[:30]) for k in ks][:6]}")
            else:
                v=ga(p,'value'); out.append(f"{pn}={str(v)[:34]}")
        print(f"  [{l.index}] {l.name}: "+' | '.join(out))
