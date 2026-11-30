import os
import cv2, numpy as np, json, subprocess
W,H=540,960
p=subprocess.Popen(['ffmpeg','-v','error','-i',os.environ['SRC'],'-vf',f'scale={W}:{H}','-f','rawvideo','-pix_fmt','bgr24','-'],stdout=subprocess.PIPE)
det=cv2.FaceDetectorYN.create(os.path.join(os.path.dirname(os.path.abspath(__file__)),'yunet.onnx'),'',(W,H),0.6)
out=[]
while True:
    b=p.stdout.read(W*H*3)
    if len(b)<W*H*3: break
    f=np.frombuffer(b,np.uint8).reshape(H,W,3)
    _,faces=det.detect(f)
    if faces is None: out.append(None); continue
    # choose the man: largest face in lower/left? pick face with largest area*... prefer the seated man (lower face)
    fs=sorted(faces.tolist(), key=lambda r:-(r[1]))  # lowest face first
    x,y,w,h=fs[0][:4]; out.append([ (x+w/2)*4, (y+h/2)*4, w*4, h*4, len(faces)])
json.dump(out,open(os.environ['WORK']+'/faces.json','w'))
n=sum(o is None for o in out); print('frames',len(out),'missing',n)
for i in range(0,len(out),25): print(i, out[i])
