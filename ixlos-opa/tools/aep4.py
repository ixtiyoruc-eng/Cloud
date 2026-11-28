import sys, py_aep
app=py_aep.parse(sys.argv[1]); pr=app.project
def ga(o,n,d=None):
    try: return getattr(o,n)
    except Exception: return d
def walk(pg,depth,out,path):
    try: kids=list(pg.properties) if hasattr(pg,'properties') else []
    except Exception: kids=[]
    for p in kids:
        mn=ga(p,'match_name',''); nm=ga(p,'name','')
        if ga(p,'property_type') is not None and 'GROUP' in str(ga(p,'property_type')).upper() or hasattr(p,'properties') and not hasattr(p,'num_keys'):
            walk(p,depth+1,out,path+[nm or mn])
        else:
            nk=ga(p,'num_keys',0) or 0; ex=ga(p,'expression','') or ''; ee=ga(p,'expression_enabled',False)
            if nk or (ex and ee):
                rec={'p':'/'.join(path+[nm or mn]),'k':nk}
                if nk:
                    try:
                        ks=list(p.keyframes) if hasattr(p,'keyframes') else []
                        rec['t']=[round(ga(k,'time',0) or 0,2) for k in ks][:8]
                        rec['v']=[str(ga(k,'value',''))[:40] for k in ks][:4]
                        rec['i']=[str(ga(k,'out_interpolation_type',''))[-8:] for k in ks][:3]
                        e=[ga(k,'out_temporal_ease',None) for k in ks][:2]
                        rec['e']=[str([(round(ga(x,'influence',0),1),round(ga(x,'speed',0),1)) for x in (ee_ or [])]) for ee_ in e]
                    except Exception as er: rec['err']=str(er)[:60]
                if ex and ee: rec['x']=ex.strip().replace('\n',' ')[:220]
                out.append(rec)
for c in pr.compositions:
    print(f"\n### COMP '{c.name}' {c.width}x{c.height} {round(c.frame_rate,2)}fps {round(c.duration,2)}s layers={c.num_layers} mb={ga(c,'motion_blur')}")
    for l in c.layers:
        src=ga(l,'source'); st=type(src).__name__ if src else ''
        sname=ga(src,'name','') if src else ''
        flags=[f for f in ['adjustment_layer','three_d_layer','motion_blur','null_layer','guide_layer'] if ga(l,f)]
        tm=ga(l,'track_matte_type'); bm=ga(l,'blending_mode'); par=ga(l,'parent')
        line=f"  [{l.index}] {type(l).__name__} '{l.name}' src={sname} in={round(l.in_point,2)} out={round(l.out_point,2)} {flags} blend={str(bm).split('.')[-1]} matte={str(tm).split('.')[-1]} parent={ga(par,'name','') if par else ''}"
        if not ga(l,'enabled',True): line+=' (OFF)'
        print(line)
        try:
            effs=[ (ga(e,'match_name'),ga(e,'name')) for e in l.effects]
            if effs: print('     fx:',effs)
        except Exception: pass
        if type(l).__name__=='TextLayer':
            try:
                td=l.text.source_text.value
                print('     text:',repr(ga(td,'text',''))[:80],'font:',ga(ga(td,'font_object',None),'postscript_name',None) or ga(td,'font',''),'size:',ga(td,'font_size',''),'fill:',ga(td,'fill_color',''),'track:',ga(td,'tracking',''))
            except Exception as er: print('     text err',str(er)[:80])
        out=[]; walk(l,0,out,[])
        for r in out[:14]: print('     ~',r)
