from PIL import Image, ImageDraw
from pathlib import Path
root=Path(__file__).resolve().parent.parent
im=Image.open(root/'_art/stitch-ticket.jpg').convert('RGBA')
print(im.size)
scale=3
mask=Image.new('L',(im.width*scale,im.height*scale))
d=ImageDraw.Draw(mask)
def box(v): return tuple(round(x*scale) for x in v)
d.rounded_rectangle(box((101,219,1163,630)),radius=7*scale,fill=255)
for x,y,r in [(945,219,29),(945,630,29),(101,423,37),(1163,423,37)]:
 d.ellipse(box((x-r,y-r,x+r,y+r)),fill=0)
mask=mask.resize(im.size,Image.Resampling.LANCZOS)
im.putalpha(mask)
im=im.crop((98,216,1166,633))
im.save(root/'assets/art/opening-ticket.webp','WEBP',quality=94,method=6)
