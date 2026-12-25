import sys, os, random, math
from PIL import Image, ImageDraw, ImageFilter

out = sys.argv[1] if len(sys.argv) > 1 else 'dist/icons'
os.makedirs(out, exist_ok=True)
S = 1024
base = Image.new('RGB', (1, S))
for y in range(S):
    t = y / S
    base.putpixel((0, y), (int(8 + 18 * (1 - t)), int(22 + 46 * (1 - t)), int(30 + 58 * (1 - t))))
img = base.resize((S, S)).convert('RGBA')
band = Image.new('RGBA', (S, S), (0, 0, 0, 0))
bd = ImageDraw.Draw(band)
bd.polygon([(0, 150), (S, 20), (S, 300), (0, 430)], fill=(45, 205, 170, 110))
bd.polygon([(0, 90), (S, -40), (S, 150), (0, 270)], fill=(90, 150, 230, 70))
img.alpha_composite(band.filter(ImageFilter.GaussianBlur(60)))
d = ImageDraw.Draw(img, 'RGBA')
random.seed(11)
for _ in range(110):
    x = random.randint(0, S)
    y = random.randint(0, S)
    r = random.choice([1, 1, 2, 2, 3])
    d.ellipse([x - r, y - r, x + r, y + r], fill=(255, 255, 255, random.randint(45, 130)))

def tier(cy, half, h, col):
    d.polygon([(S / 2 - half, cy + h), (S / 2 + half, cy + h), (S / 2, cy - h)], fill=col)

tier(430, 292, 200, (13, 78, 50, 255))
tier(565, 246, 185, (15, 96, 60, 255))
tier(692, 192, 168, (17, 116, 72, 255))
d.rectangle([S / 2 - 33, 856, S / 2 + 33, 928], fill=(74, 46, 28, 255))

def star(cx, cy, R, r, col):
    pts = []
    for k in range(10):
        ang = -math.pi / 2 + k * math.pi / 5
        rr = R if k % 2 == 0 else r
        pts.append((cx + rr * math.cos(ang), cy + rr * math.sin(ang)))
    d.polygon(pts, fill=col)

star(S / 2, 268, 84, 35, (255, 213, 120, 255))
star(S / 2, 268, 50, 21, (255, 246, 210, 255))
for x, y, r, c in [(432, 622, 21, (225, 70, 70)), (602, 700, 19, (255, 214, 128)), (500, 782, 17, (236, 236, 226)), (402, 762, 15, (255, 199, 88)), (638, 612, 15, (230, 60, 80)), (546, 562, 13, (255, 236, 170))]:
    d.ellipse([x - r, y - r, x + r, y + r], fill=c + (255,))
    d.ellipse([x - r // 2, y - r // 2, x - r // 6, y - r // 6], fill=(255, 255, 255, 120))
for x, y, w, h, c in [(298, 880, 92, 72, (198, 52, 52)), (382, 902, 72, 60, (240, 214, 148)), (642, 890, 82, 66, (78, 148, 98))]:
    d.rectangle([x, y, x + w, y + h], fill=c + (255,))
    d.rectangle([x + w // 2 - 7, y, x + w // 2 + 7, y + h], fill=(255, 255, 255, 125))
for size in (512, 192, 180):
    im = img.resize((size, size), Image.LANCZOS).convert('RGB').quantize(colors=128, method=Image.MEDIANCUT)
    im.save(os.path.join(out, 'icon-%d.png' % size), optimize=True)
print('icons written to', out)
