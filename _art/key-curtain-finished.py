from pathlib import Path
from PIL import Image
import numpy as np
root=Path(__file__).resolve().parent.parent
a=np.asarray(Image.open(root/'_art/stitch-curtain-finished.jpg').convert('RGB'),dtype=np.float32)
key=np.minimum(a[:,:,0],a[:,:,2])-a[:,:,1]
alpha=np.clip((95-key)/65,0,1)
alpha=alpha*alpha*(3-2*alpha)
alpha[alpha<.02]=0
bg=np.array([245,0,245],dtype=np.float32)
rgb=np.clip((a-(1-alpha[:,:,None])*bg)/np.maximum(alpha[:,:,None],.01),0,255)
rgba=np.concatenate([rgb,alpha[:,:,None]*255],axis=2).astype('uint8')
Image.fromarray(rgba,'RGBA').save(root/'assets/art/theatre-velvet.webp','WEBP',quality=94,method=6)
