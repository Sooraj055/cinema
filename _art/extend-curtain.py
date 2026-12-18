from pathlib import Path
from PIL import Image
root=Path(__file__).resolve().parent.parent
im=Image.open(root/'assets/art/theatre-velvet.webp').convert('RGBA')
# Extend the painted side drape for portrait screens.
out=Image.new('RGBA',(600,900))
side=im.crop((0,0,245,848)).resize((170,900),Image.Resampling.LANCZOS)
out.alpha_composite(side,(0,0))
swag=im.crop((0,0,1264,410)).resize((600,300),Image.Resampling.LANCZOS)
out.alpha_composite(swag,(0,0))
out.save(root/'assets/art/theatre-velvet-portrait.webp','WEBP',quality=93,method=6)
