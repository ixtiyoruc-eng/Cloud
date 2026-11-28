import cv2, numpy as np, sys
cap=cv2.VideoCapture(sys.argv[1]); fr=[]
while True:
    ok,f=cap.read()
    if not ok: break
    fr.append(cv2.cvtColor(f,cv2.COLOR_BGR2GRAY))
H,W=fr[0].shape
sift=cv2.SIFT_create(4000)
def reg(a,b,mask):
    ka,da=sift.detectAndCompute(a,mask); kb,db=sift.detectAndCompute(b,mask)
    m=cv2.BFMatcher().knnMatch(da,db,k=2); g=[x for x,y in m if x.distance<0.75*y.distance]
    pa=np.float32([ka[x.queryIdx].pt for x in g]); pb=np.float32([kb[x.trainIdx].pt for x in g])
    M,inl=cv2.estimateAffinePartial2D(pb,pa,method=cv2.RANSAC,ransacReprojThreshold=3)  # maps ref(b)->frame(a)
    return np.hypot(M[0,0],M[1,0]),M[0,2],M[1,2],int(inl.sum()),len(g)
# mask: exclude text zone (center/lower middle) — keep top band and side walls & floor edges
mask=np.zeros((H,W),np.uint8); mask[:int(H*0.22)]=255; mask[:, :int(W*0.12)]=255; mask[:, int(W*0.9):]=255; mask[int(H*0.62):int(H*0.75)]=255
base=int(sys.argv[2]); rng=range(int(sys.argv[3]),int(sys.argv[4]))
for k in rng:
    try:
        s,tx,ty,n,g=reg(fr[k],fr[base],mask)
        # fixed point of zoom
        print(f'f{k} t={k/25:.2f} scale_vs_f{base}={s:.3f} tx={tx:+.0f} ty={ty:+.0f} inl={n}/{g}')
    except Exception as e: print(k,'err',e)
