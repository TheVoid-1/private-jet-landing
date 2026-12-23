import numpy as np, cv2
rng=np.random.default_rng(3)
im=cv2.imread('src-photos/38480772.jpg').astype(np.float32)/255
hole=np.load('/tmp/hole.npy')
H,W=im.shape[:2]
# push warm rim colour under the soft edge so no blue sky bleeds into it
solid=(hole<.004).astype(np.float32)
num=cv2.GaussianBlur(im*solid[...,None],(0,0),7); den=cv2.GaussianBlur(solid,(0,0),7)
im=np.where((hole>=.004)[...,None]&(den>1e-3)[...,None],num/np.maximum(den,1e-3)[...,None],im)
def grade(a,sat):
    l=(a*[.114,.587,.299]).sum(-1,keepdims=True)
    o=l+(a-l)*sat
    # turn the yellow of the low sun towards a quiet warm grey-sand
    k=np.clip((a[...,2:3]-a[...,0:1])*1.6,0,1)
    o=o*(1+k*np.array([.075,-.004,-.004],np.float32))
    return np.clip(o,0,1)
g=grade(im,.43).astype(np.float32)
# --- wide plate
Y0,PH,PW=1580,3650,6490; X0=(PW//2)-1766     # opening centre in the middle
crop=g[Y0:Y0+PH]; h=hole[Y0:Y0+PH]
# real wall weave from the top strip of the same photo
tex=g[60:1120]; low=cv2.GaussianBlur(tex,(0,0),45); det=tex/np.maximum(low,1e-3)
row=np.concatenate([det,det[::-1]],0); row=np.concatenate([row,row],0)[:PH]
strip=np.concatenate([row[:,::-1],row,row[:,::-1]],1)
s0=(strip.shape[1]-PW)//2; strip=strip[:,s0:s0+PW]
def edge(col): return cv2.GaussianBlur(np.repeat(col.mean(1,keepdims=True),3,1),(0,0),sigmaX=.1,sigmaY=140)[:,1:2]
L=edge(crop[:,2:40]); R=edge(crop[:,-160:-10])
base=np.zeros((PH,PW,3),np.float32)
x=np.arange(PW)
floor=np.array([20,24,29],np.float32)/255*.86
def fall(d): return np.exp(-(d/900.)**1.25)[None,:,None]
lx=x<X0+W//2
fl=fall(np.clip(X0-x,0,None)); fr=fall(np.clip(x-(X0+W),0,None))
base[:,lx]=(L*fl+floor*(1-fl))[:,lx]; base[:,~lx]=(R*fr+floor*(1-fr))[:,~lx]
wall=base*(1+(strip-1)*.9)
a=np.zeros((PH,PW),np.float32); f=np.clip(np.minimum(np.arange(W)/60.,(W-1-np.arange(W))/220.),0,1); f=f*f*(3-2*f)
a[:,X0:X0+W]=f
full=np.zeros((PH,PW,3),np.float32); full[:,X0:X0+W]=crop
plate=full*a[...,None]+wall*(1-a[...,None])
al=np.ones((PH,PW),np.float32); al[:,X0:X0+W]=1-h
# settle the outer wall so type reads
xx=np.abs(x-PW/2)/(PW/2); v=1-.35*np.clip((xx-.55)/.45,0,1)**1.5
plate*=v[None,:,None]
def out(n,p,a): cv2.imwrite(n,np.dstack([np.clip(p*255+rng.uniform(-.5,.5,p.shape),0,255),a*255]).round().astype(np.uint8))
out('/tmp/wide.png',plate,al)
# --- tall plate, full photo height, native pixels
tx0,tw=1766-1500,3000; out('/tmp/tall.png',g[600:6208,max(0,tx0):tx0+tw],1-hole[600:6208,max(0,tx0):tx0+tw])
# --- sky
s0_=cv2.imread('src-photos/258149.jpg'); s=cv2.fastNlMeansDenoisingColored(s0_,None,7,12,5,15).astype(np.float32)/255
l=(s*[.09,.55,.36]).sum(-1,keepdims=True)
o=l+(s-l)*.125; o=o*np.array([.925,.98,1.035]); o=np.clip(o,0,1)**.93
cv2.imwrite('/tmp/sky.png',(np.clip(o,0,1)*255+rng.uniform(-.5,.5,o.shape)).round().clip(0,255).astype(np.uint8))
# preview
sk=cv2.imread('/tmp/sky.png'); p=cv2.resize(cv2.imread('/tmp/wide.png',-1),(1920,1080),interpolation=cv2.INTER_AREA).astype(np.float32)
k=cv2.resize(sk[270:270+2916],(1920,1080),interpolation=cv2.INTER_AREA); A=p[...,3:]/255
cv2.imwrite('/tmp/claude-0/s/649164153378/scratchpad/hero.jpg',p[...,:3]*A+k*(1-A))
