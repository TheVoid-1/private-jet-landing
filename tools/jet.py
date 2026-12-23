import numpy as np, cv2
from scipy.ndimage import label
im=cv2.imread('src-photos/37748845.jpg').astype(np.float32)
Y0,Y1,X0,X1=1450,3080,1200,6860
# smooth sky model fitted on clean sky only
sm=cv2.resize(im,None,fx=.1,fy=.1,interpolation=cv2.INTER_AREA); h,w=sm.shape[:2]
yy,xx=np.mgrid[0:h,0:w]; u=xx/w*2-1; v=yy/h*2-1
mask=np.ones((h,w),bool); mask[130:320,110:690]=False
B=lambda u,v:np.stack([np.ones_like(u),u,v,u*u,v*v,u*v,u**3,v**3,u*u*v,u*v*v],-1)
C=np.linalg.lstsq(B(u[mask],v[mask]),sm[mask],rcond=None)[0]
c=im[Y0:Y1,X0:X1]; Hh,Ww=c.shape[:2]
yy,xx=np.mgrid[Y0:Y1,X0:X1]; sky=(B(xx/im.shape[1]*2-1,yy/im.shape[0]*2-1)@C).astype(np.float32)
d=cv2.GaussianBlur(c-sky,(0,0),.9); dist=np.sqrt((d**2*[1,1,1.2]).sum(-1))
print('sky noise p99.9',np.percentile(np.sqrt((cv2.GaussianBlur(c-sky,(0,0),.9)[:200,:1500]**2).sum(-1)),99.9))
core=dist>26
near=dist<15
lab,n=label(near); sizes=np.bincount(lab.ravel()); border=set(np.unique(np.concatenate([lab[0],lab[-1],lab[:,0],lab[:,-1]])))-{0}
keep=np.zeros(n+1,bool)
for i in border: keep[i]=sizes[i]>5000
import json
cand=[]
for i in np.argsort(-sizes[1:])[:60]+1:
    if keep[i] or sizes[i]<120: continue
    ys,xs=np.where(lab==i); cand.append((int(sizes[i]),int(xs.mean()),int(ys.mean()),round(float(dist[ys,xs].mean()),1)))
print('enclosed',cand)
np.savez('/tmp/jet.npz',dist=dist.astype(np.float32),sky=sky,lab=lab,keep=keep)
vis=c.copy(); 
for s,x,y,_ in cand: cv2.circle(vis,(x,y),26,(0,0,255),5)
cv2.imwrite('/tmp/claude-0/s/649164153378/scratchpad/jd.jpg',cv2.resize(vis,None,fx=.42,fy=.42,interpolation=cv2.INTER_AREA))
# --- matte
from scipy.ndimage import distance_transform_edt as edt
bg=keep[lab]
for s,x,y,_ in cand:
    if s>1000 or (abs(x-1831)<20 and abs(y-1313)<20): bg|=lab==lab[y,x] if lab[y,x] else False
bg=cv2.dilate(bg.astype(np.uint8),np.ones((3,3),np.uint8)).astype(bool)&(dist<22)
fgl,k=label(~bg); fs=np.bincount(fgl.ravel()); fs[0]=0; main=fgl==np.argmax(fs)
main=cv2.dilate(main.astype(np.uint8),np.ones((9,9),np.uint8)).astype(bool)&~bg | main
di=edt(main)
sure=main&((di>5)|(dist>150)&(di>2.2))
ii=edt(~sure,return_distances=False,return_indices=True)
sm3=cv2.GaussianBlur(c,(0,0),1.0)
F=sm3[ii[0],ii[1]]; B0=sky
v=F-B0; al=((c-B0)*v).sum(-1)/np.maximum((v*v).sum(-1),400)
far=np.sqrt(((np.stack(ii)-np.indices(main.shape))**2).sum(0))>7   # hair-thin probes: fall back to contrast
al=np.where(far,np.clip((dist-9)/70,0,1),al)
al=np.clip((al-.06)/.88,0,1); al[di>5]=1; al[~cv2.dilate(main.astype(np.uint8),np.ones((3,3),np.uint8)).astype(bool)]=0
rec=(c-(1-al[...,None])*B0)/np.maximum(al,.25)[...,None]
col=np.where((di>5)[...,None],c,np.clip(rec,0,255)); band=(di<=3.2)&~far; col[band]=.35*col[band]+.65*F[band]
# --- registration off the nacelle
x0,x1,y0,y1=3190,3420,770,925
roi=np.clip(col[y0:y1,x0:x1],0,255).astype(np.uint8); g=cv2.cvtColor(roi,cv2.COLOR_BGR2GRAY)
bgk=cv2.morphologyEx(g,cv2.MORPH_CLOSE,np.ones((61,61),np.uint8)); m=((bgk.astype(int)-g)>16).astype(np.uint8)
wing=np.zeros_like(m); 
cv2.imwrite('/tmp/roi0.png',roi); cv2.imwrite('/tmp/m0.png',m*255)
np.savez('/tmp/roi.npz',m=m)
cv2.imwrite('/tmp/jet_raw.png',np.dstack([np.clip(col,0,255),al*255]).round().astype(np.uint8))
j=cv2.imread('/tmp/jet_raw.png',-1); r=j[y0:y1,x0:x1,:3].copy(); g=cv2.cvtColor(r,cv2.COLOR_BGR2GRAY)
m=np.zeros_like(g); m[22:136,45:176]=(g[22:136,45:176]<178)*255
sat=r.max(-1).astype(int)-r.min(-1); m[22:136,45:176][sat[22:136,45:176]>38]=255
m=cv2.dilate(m,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(13,13))); m[136:]=0
f=cv2.inpaint(r,m,9,cv2.INPAINT_NS).astype(np.float32)
sf=cv2.GaussianBlur(f,(0,0),5); wgt=cv2.GaussianBlur((m>0).astype(np.float32),(0,0),1.5)[...,None]
rng=np.random.default_rng(1); gr=cv2.GaussianBlur(rng.normal(0,3,g.shape).astype(np.float32),(0,0),.8)[...,None]
f=f*(1-wgt)+(sf+gr)*wgt; f[136:]=r[136:]
j[y0:y1,x0:x1,:3]=np.clip(f,0,255)
# --- grade: quieter blues, warm whites
p=j[...,:3].astype(np.float32)/255; l=(p*[.114,.587,.299]).sum(-1,keepdims=True); p=l+(p-l)*.72; p=p*[.96,1.0,1.02]
j[...,:3]=np.clip(p*255,0,255).round()
ys,xs=np.where(j[...,3]>8); print('bbox',xs.min(),xs.max(),ys.min(),ys.max())
j=j[max(0,ys.min()-6):ys.max()+7,max(0,xs.min()-6):xs.max()+7]; j[j[...,3]==0]=0
cv2.imwrite('/tmp/jet.png',j); print(j.shape)
# proof on a mid grey and on a pale tone
for nme,bgc in(('a',(150,146,142)),):
    A=j[...,3:]/255.; q=(j[...,:3]*A+np.array(bgc)*(1-A)).astype(np.uint8); cv2.imwrite('/tmp/proof.png',q)
