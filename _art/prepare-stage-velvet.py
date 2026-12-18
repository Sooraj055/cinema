from pathlib import Path
from PIL import Image
import numpy as np
root=Path(__file__).resolve().parent.parent
a=np.asarray(Image.open(root/'_art/stitch-curtain-retry.jpg').convert('RGB'),dtype=np.float32)
key=np.minimum(a[:,:,0],a[:,:,2])-a[:,:,1]
alpha=np.clip((95-key)/65,0,1)
alpha=alpha*alpha*(3-2*alpha)
alpha[alpha<.025]=0
bg=np.array([245,0,245],dtype=np.float32)
rgb=np.clip((a-(1-alpha[:,:,None])*bg)/np.maximum(alpha[:,:,None],.01),0,255)
im=Image.fromarray(np.concatenate([rgb,alpha[:,:,None]*255],axis=2).astype('uint8'),'RGBA')
im=im.crop(im.getbbox())
im.save(root/'assets/art/stage-velvet.webp','WEBP',quality=94,method=6)
w,h=im.size
portrait=Image.new('RGBA',(600,900))
side=im.crop((0,0,int(w*.19),h)).resize((165,900),Image.Resampling.LANCZOS)
portrait.alpha_composite(side)
swag=im.crop((0,0,w,int(h*.67))).resize((600,340),Image.Resampling.LANCZOS)
portrait.alpha_composite(swag)
portrait.save(root/'assets/art/stage-velvet-portrait.webp','WEBP',quality=94,method=6)
print(im.size)
