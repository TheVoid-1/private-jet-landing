# Splits photo 1363794 into a frame (glass cut out) and its own sky, and removes a passenger's reflection from the rim.
import numpy as np, cv2
from scipy.spatial import cKDTree
from scipy.ndimage import map_coordinates, gaussian_filter1d
S='/tmp/claude-0/s/649164153378/scratchpad/'; rng=np.random.default_rng(5)
im=cv2.imread('src-photos/1363794.jpg').astype(np.float32); H,W=im.shape[:2]
E=np.load('/tmp/edge.npy'); poly=np.concatenate([E[:,:2],[[5217,-400],[588,-400]]]).astype(np.float32)
# signed distance to the glass edge, positive inside the glass
m=np.zeros((H+400,W),np.uint8); cv2.fillPoly(m,[np.round(poly+[0,400]).astype(np.int32)],1)
sd=(cv2.distanceTransform(m,cv2.DIST_L2,5)-cv2.distanceTransform(1-m,cv2.DIST_L2,5))[400:]
# --- reflection: rebuilt from the clean rim just above, below and to the right of it
YA,YB,OR=1205,2190,545
y0,y1,x0,x1=950,2700,4000,5700
sub=E[(E[:,0]>3800)&(E[:,1]>700)&(E[:,1]<3000)]; sub=sub[np.argsort(sub[:,1])]; T=cKDTree(sub[:,:2])
yy,xx=np.mgrid[y0:y1,x0:x1]; dd,ix=T.query(np.stack([xx,yy],-1).reshape(-1,2)); dd=dd.reshape(xx.shape)
off=np.where(sd[y0:y1,x0:x1]>0,-dd,dd); ey=sub[ix,1].reshape(xx.shape)
ey=cv2.GaussianBlur(ey.astype(np.float32),(0,0),4)
o=np.arange(-60,900); Y=np.arange(YA-60,YB+61)
P=np.stack([np.interp(Y,sub[:,1],sub[:,k]) for k in range(4)],-1)
U=cv2.remap(im,(P[:,[0]]-P[:,[2]]*o).astype(np.float32),(P[:,[1]]-P[:,[3]]*o).astype(np.float32),cv2.INTER_LINEAR)
A=gaussian_filter1d(U[30:62].mean(0),3,axis=0); B=gaussian_filter1d(U[-62:-30].mean(0),3,axis=0)
C=gaussian_filter1d(U[:,OR+60-15:OR+60+16].mean(1),14,axis=0)
s=lambda a,b,v:np.clip((v-a)/(b-a),0,1)
w=s(YA,YB,Y)[:,None,None]; F=A[None]*(1-w)+B[None]*w
r=s(150,OR,o); r=r*r*(3-2*r); F=F+(C-F[:,OR+60])[:,None]*r[None,:,None]
F=cv2.GaussianBlur(F.astype(np.float32),(0,0),2)
mxo=np.clip(off+60,0,len(o)-1).astype(np.float32); myo=np.clip(ey-Y[0],0,len(Y)-1).astype(np.float32)
fill=cv2.remap(F,mxo,myo,cv2.INTER_LINEAR)+cv2.GaussianBlur(rng.normal(0,5.5,off.shape).astype(np.float32),(0,0),.9)[...,None]
mk=s(YA,YA+22,ey)*(1-s(YB-22,YB,ey))*s(-6,10,off)*(1-s(OR-40,OR,off)); mk=cv2.GaussianBlur(mk.astype(np.float32),(0,0),5)[...,None]
im[y0:y1,x0:x1]=im[y0:y1,x0:x1]*(1-mk)+fill*mk
# --- sky plate: carry real cloud pixels a little past the edge
IN=70; near=(sd<IN)&(sd>-420); ys,xs=np.where(near); P=np.stack([xs,ys],-1)
T=cKDTree(E[:,:2]); _,i=T.query(P); n=E[i,2:4]; d=(IN-sd[ys,xs])[:,None]; q=P+2*d*n
sky=im.copy(); q[:,0]=np.clip(q[:,0],0,W-1); q[:,1]=np.abs(q[:,1]); q[:,1]=np.clip(q[:,1],0,H-1)
sky[ys,xs]=cv2.remap(im,q[:,0].astype(np.float32).reshape(-1,1)[:32000*0+len(q)].reshape(-1,1) if len(q)<32000 else np.resize(q[:,0],(len(q)//3000+1,3000)).astype(np.float32),q[:,1].astype(np.float32).reshape(-1,1) if len(q)<32000 else np.resize(q[:,1],(len(q)//3000+1,3000)).astype(np.float32),cv2.INTER_LINEAR).reshape(-1,3)[:len(q)]
# --- rim: in the soft edge the photo already mixes in its own clouds, so carry the pure rim colour across it
ys,xs=np.where((sd>-46)&(sd<40)); _,i=T.query(np.stack([xs,ys],-1))
rim=np.mean([cv2.remap(im,(E[:,0]-E[:,2]*k).astype(np.float32)[None],(E[:,1]-E[:,3]*k).astype(np.float32)[None],cv2.INTER_LINEAR)[0] for k in range(34,43)],0)
rim=gaussian_filter1d(rim,3,axis=0); fm=im.copy()
t=np.clip((sd[ys,xs]+46)/12,0,1)[:,None]
g=cv2.GaussianBlur(rng.normal(0,5.5,(H,W)).astype(np.float32),(0,0),.9)
fm[ys,xs]=im[ys,xs]*(1-t)+(rim[i]+g[ys,xs][:,None])*t
# --- grade
def sat(a,k): l=(a*[.114,.587,.299]).sum(-1,keepdims=True); return l+(a-l)*k
sk=sat(sky/255,.30)*[.95,.985,1.035]; sk=np.clip(sk,0,1)
sk=np.where(sk>.6,.6+(sk-.6)*.86,sk)                       # hold the cloud tops back from white
fr=np.clip(sat(fm/255,.30)*[.86,.965,1.06],0,1)*.94
al=1-np.clip((sd+24)/48,0,1); al=al*al*(3-2*al)
dz=lambda a:np.clip(a*255+rng.uniform(-.5,.5,a.shape),0,255).round().astype(np.uint8)
fr8,sk8=dz(fr),dz(sk); fr8[al==0]=0
cv2.imwrite('/tmp/wframe.png',np.dstack([fr8,(al*255).round().astype(np.uint8)])); cv2.imwrite('/tmp/wsky.png',sk8); cv2.imwrite('/tmp/wopen.png',sk8[:2160,780:4620])
# --- opening state: sky seen .74 as large, about a fixed point in the glass
AX,AY,K=2760,1500,.74
M=np.float32([[K,0,AX*(1-K)],[0,K,AY*(1-K)]]); far=cv2.warpAffine(sk8,M,(W,H),flags=cv2.INTER_CUBIC|cv2.WARP_INVERSE_MAP)
rest=(fr8*al[...,None]+far*(1-al[...,None])).round().clip(0,255).astype(np.uint8); cv2.imwrite('/tmp/wrest.png',rest)
cv2.imwrite(S+'wr.jpg',cv2.resize(rest,(1500,1000),interpolation=cv2.INTER_AREA)); cv2.imwrite(S+'wf.jpg',rest[1000:2700,4200:5700]); cv2.imwrite(S+'we.jpg',cv2.resize(sk8[0:2160,780:4620],(1920,1080),interpolation=cv2.INTER_AREA))
