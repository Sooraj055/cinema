"""Cuts and grades the hero layers: scenery, palms, couple and the loose end of the saree."""
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter
H=Path(__file__).resolve().parent; A=H.parent.parent/'assets/art'
rng=np.random.default_rng(4)
def key(name,shrink=0):
    a=np.asarray(Image.open(H/f'{name}.png').convert('RGB')).astype(np.float32)
    r,g,b=a[...,0],a[...,1],a[...,2]
    al=1-np.clip((np.minimum(r,b)-g-.5*np.abs(r-b)-25)/95,0,1)
    m=Image.fromarray((al*255).astype(np.uint8))
    if shrink: m=m.filter(ImageFilter.MinFilter(shrink)).filter(ImageFilter.GaussianBlur(.8))
    ring=np.asarray(Image.fromarray(((al<.99)*255).astype(np.uint8)).filter(ImageFilter.MaxFilter(9)))>0
    sp=np.clip(np.minimum(r,b)-g,0,None)*ring
    a[...,0]-=sp; a[...,2]-=sp
    return a,np.asarray(m).astype(np.float32)
def pack(a,al): return Image.fromarray(np.dstack([a,al]).clip(0,255).astype(np.uint8),'RGBA')
# scenery: lifted a little, enlarged with fresh paint grain so it stays crisp
for n,w in (('tall',1152),('wide',2064)):
    im=Image.open(H/f'scene-{n}.png').convert('RGB')
    im=im.resize((w,round(im.height*w/im.width)),Image.LANCZOS).filter(ImageFilter.UnsharpMask(2.2,70,2))
    a=(np.asarray(im)/255.)**.86; l=a.mean(2,keepdims=True); a=l+(a-l)*1.1
    g=np.asarray(Image.fromarray((rng.normal(128,34,a.shape[:2])).clip(0,255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(.7)))/255.-.5
    a=a+g[...,None]*.07
    Image.fromarray((a.clip(0,1)*255).astype(np.uint8)).save(A/f'hero-scene-{n}.webp',quality=76,method=6)
# palms
a,al=key('palms',5)
# no pink in the rim light, and less of it
a[...,2]=np.minimum(a[...,2],a[...,1]*.62)
hot=np.clip((a[...,0]-a[...,1]-18)/70,0,1)[...,None]
a=a*(1-hot)+a*np.array([.74,.80,.8])*hot
for s,x0,x1 in (('left',0,688),('right',688,1376)):
    im=pack(a[:,x0:x1],al[:,x0:x1]); im=im.crop(im.getchannel('A').point(lambda v:255*(v>40)).getbbox()); im=im.resize((im.width*3//2,im.height*3//2),Image.LANCZOS).filter(ImageFilter.UnsharpMask(2,60,2)); im.save(A/f'hero-palm-{s}.webp',quality=84,method=6); print(s,im.size)
# couple: outline trimmed, then settled into the dusk
a,al=key('couple',7)
t=np.linspace(0,1,a.shape[0])[:,None,None]
a=a*np.array([.93,.84,.80])*(1.0-.30*np.clip((t-.35)/.5,0,1))
inner=np.asarray(Image.fromarray(al.astype(np.uint8)).filter(ImageFilter.MinFilter(15)).filter(ImageFilter.GaussianBlur(3)))/255.
low=np.clip((np.linspace(0,1,al.shape[0])[:,None]-.42)/.16,0,1)   # the sun rims shoulders, not wheels
low=low*np.clip((.74-np.linspace(0,1,al.shape[1])[None,:])/.04,0,1)
a=a*(1-(1-inner)*low*.8)[...,None]
h,w=al.shape; bb=pack(a,al).getchannel('A').point(lambda v:255*(v>40)).getbbox(); print('couple',bb)
yy,xx=np.mgrid[0:h,0:w]; u,v=xx/w,yy/h
zone=((v>.36)&(v<.60)).astype(float)
end=np.clip((u-.700)/.012,0,1)*zone; body=1-np.clip((u-.716)/.010,0,1)*zone
pack(a,al*body).crop(bb).save(A/'hero-couple.webp',quality=88,method=6)
pack(a,al*end).crop(bb).save(A/'hero-saree.webp',quality=88,method=6)
print('join %.3f %.3f'%((.705*w-bb[0])/(bb[2]-bb[0]),(.40*h-bb[1])/(bb[3]-bb[1])), 'ratio',(bb[2]-bb[0]),(bb[3]-bb[1]))
