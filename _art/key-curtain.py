from pathlib import Path
from PIL import Image
import numpy as np
root=Path(__file__).resolve().parent.parent
im=Image.open(root/'_art/stitch-curtain.jpg').convert('RGB')
a=np.asarray(im,dtype=np.float32)
# The generated emerald backdrop is removed using its green dominance.
dominance=a[:,:,1]-np.maximum(a[:,:,0],a[:,:,2])
alpha=np.clip((11-dominance)/8,0,1)
alpha=alpha*alpha*(3-2*alpha)
alpha[alpha<.025]=0
bg=np.array([24,78,61],dtype=np.float32)
rgb=np.clip((a-(1-alpha[:,:,None])*bg)/np.maximum(alpha[:,:,None],.01),0,255)
rgba=np.concatenate([rgb,alpha[:,:,None]*255],axis=2).astype('uint8')
out=Image.fromarray(rgba,'RGBA')
out.save(root/'assets/art/velvet-curtain.webp','WEBP',quality=92,method=6)
print(out.size)

