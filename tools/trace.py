# Finds the edge of the glass in photo 1363794: rough hand points, then snapped to the real edge.
import numpy as np, cv2
from scipy.interpolate import splprep, splev, UnivariateSpline
from scipy.ndimage import map_coordinates, gaussian_filter
S='/tmp/claude-0/s/649164153378/scratchpad/'
im=cv2.imread('src-photos/1363794.jpg').astype(np.float32); g=gaussian_filter(im.mean(-1),4)
P=np.array([(196,-20),(200,0),(207,150),(218,300),(232,450),(248,600),(265,780),(285,900),(310,1000),(350,1100),(400,1170),(470,1230),(560,1280),(650,1302),(780,1306),(900,1292),(1000,1267),(1100,1225),(1200,1170),(1300,1095),(1400,985),(1470,890),(1530,780),(1570,690),(1600,590),(1620,500),(1640,420),(1665,300),(1690,200),(1712,100),(1735,0),(1739,-20)],float)*3
tck,_=splprep(P.T,s=len(P)*30); u=np.linspace(0,1,1600); x,y=splev(u,tck); dx,dy=splev(u,tck,der=1); n=np.hypot(dx,dy); nx,ny=dy/n,-dx/n   # inward
if (nx[300]*(2700-x[300])+ny[300]*(1800-y[300]))<0: nx,ny=-nx,-ny
R=np.arange(-70,71); X=x[:,None]+nx[:,None]*R; Y=y[:,None]+ny[:,None]*R
v=map_coordinates(g,[Y,X],order=1,mode='nearest'); d=np.gradient(gaussian_filter(v,[6,5]),axis=1)   # brighter going inward
d=d-np.abs(R)*.004
# best smooth path
off=np.zeros(len(u),int); c=-d.copy(); D=np.zeros_like(c); B=np.zeros(c.shape,int); D[0]=c[0]; pen=np.abs(R[:,None]-R[None])*.12
for i in range(1,len(u)):
    q=D[i-1][None]+pen; B[i]=q.argmin(1); D[i]=c[i]+q.min(1)
k=D[-1].argmin()
for i in range(len(u)-1,-1,-1): off[i]=k; k=B[i][k]
o=UnivariateSpline(u,R[off],s=len(u)*6)(u)
x+=nx*o; y+=ny*o; np.save('/tmp/edge.npy',np.stack([x,y,nx,ny],1)); print(o.min(),o.max())
dbg=im.astype(np.uint8).copy(); cv2.polylines(dbg,[np.stack([x,y],1).astype(np.int32)],False,(0,0,255),5)
cv2.imwrite(S+'dbg.jpg',cv2.resize(dbg,(2000,1333),interpolation=cv2.INTER_AREA))
