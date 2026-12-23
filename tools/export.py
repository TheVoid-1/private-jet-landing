import sys
from PIL import Image, ImageEnhance
from concurrent.futures import ThreadPoolExecutor
Image.MAX_IMAGE_PIXELS=None
J=[('/tmp/wide.png','window-wide',[6490,3840,2400,1600],58),('/tmp/tall.png','window-tall',[2000,1200,800],58),
('/tmp/sky.png','sky',[5184,3200,1800],74),('/tmp/jet.png','jet',[4200,2600,1500,900],64),('src-photos/20562278.jpg','cabin',[4032,2400,1400,800],58)]
def one(a):
    im,n,w,q=a; r=im if w==im.width else im.resize((w,round(im.height*w/im.width)),Image.LANCZOS)
    r.save(f'public/img/{n}-{w}.avif',quality=q,speed=6)
    r.save(f'public/img/{n}-{w}.webp',quality=q+20,method=4)
    return n,r.size
t=[]
for p,n,ws,q in J:
    if len(sys.argv)>1 and n not in sys.argv[1:]: continue
    im=Image.open(p); im.load(); im=ImageEnhance.Color(im).enhance(.66) if n=='cabin' else im
    im=im if im.mode in('RGB','RGBA') else im.convert('RGB')
    t+=[(im,n,w,q) for w in ws]
with ThreadPoolExecutor(4) as e: print(list(e.map(one,t)))
