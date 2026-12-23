# Cuts the glass out of the window photograph and extends the real cabin wall sideways.
import numpy as np, cv2, sys
from scipy.ndimage import gaussian_filter1d, gaussian_filter
im=cv2.imread('src-photos/38480772.jpg').astype(np.float32)
H,W=im.shape[:2]
cx,cy=int(533/1100*W),int(1027/1955*H)
b,g,r=cv2.split(cv2.GaussianBlur(im,(0,0),2))
n=1440; rad=np.zeros(n)
for i in range(n):
    t=2*np.pi*i/n; rs=np.arange(500,1500)
    x=(cx+rs*np.cos(t)); y=(cy+rs*np.sin(t))
    ok=(x>0)&(x<W-1)&(y>0)&(y<H-1); rs=rs[ok]; x=x[ok].astype(int); y=y[ok].astype(int)
    s=(r[y,x]-b[y,x])         # rim is warm, sky is blue
    # biggest rise in warmth over a 12px step = the rim edge
    d=s[12:]-s[:-12]; lo=np.abs(rs[6:-6]-0)>0
    rad[i]=rs[6+int(np.argmax(d*lo))]
# robust Fourier fit: a moulded rim is a smooth closed curve
t=2*np.pi*np.arange(n)/n; K=14
A=np.column_stack([np.ones(n)]+[f(k*t) for k in range(1,K+1) for f in (np.cos,np.sin)])
w=np.ones(n,bool)
for _ in range(12):
    c=np.linalg.lstsq(A[w],rad[w],rcond=None)[0]; e=np.abs(A@c-rad); w=e<max(4,np.percentile(e,80)*.7 if e.max()>30 else 4)
fit=A@c; print('inliers',w.mean(),'resid',np.abs(fit-rad)[w].mean(),fit.min(),fit.max())
np.save('/tmp/fit.npy',fit)
fit=fit+3  # sit a hair inside the rim so no blue fringe survives
pts=np.stack([cx+fit*np.cos(t),cy+fit*np.sin(t)],1)
S=4; m=np.zeros((H,W),np.uint8)
cv2.fillPoly(m,[np.round(pts*16).astype(np.int32)],255,cv2.LINE_AA,4)
hole=cv2.GaussianBlur(m.astype(np.float32)/255,(0,0),1.3)
dbg=im.copy(); cv2.polylines(dbg,[pts.astype(np.int32)],True,(0,0,255),6)
cv2.imwrite('/tmp/claude-0/s/649164153378/scratchpad/dbg.jpg',cv2.resize(dbg[1900:4900],None,fx=.35,fy=.35,interpolation=cv2.INTER_AREA))
np.save('/tmp/hole.npy',hole); print(cx,cy,pts.min(0),pts.max(0))
