# Ícone do app do aluno (Rizer Fit): azulejo preto, halter branco (o mesmo do icones.js) e o ponto azul do "R." do painel.
import sys
from PIL import Image, ImageDraw
OUT = sys.argv[1]
SS = 4  # supersampling
def icone(size, bleed, pad):
    W = 512 * SS
    im = Image.new('RGBA', (W, W), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    if bleed: d.rectangle([0, 0, W, W], fill='#0B0D0F')
    else: d.rounded_rectangle([0, 0, W - 1, W - 1], radius=112 * SS, fill='#0B0D0F')
    s = 0.8 if pad else 1.0
    P = lambda x, y: ((256 + (x - 256) * s) * SS, (256 + (y - 256) * s) * SS)
    g = lambda x, y: P(80 + x * 13, 100 + y * 13)
    lw = 2.9 * 13 * s * SS
    for (x1, y1, x2, y2) in [(6.5, 6, 6.5, 18), (17.5, 6, 17.5, 18), (3.5, 9, 3.5, 15), (20.5, 9, 20.5, 15), (6.5, 12, 17.5, 12)]:
        a, b = g(x1, y1), g(x2, y2)
        d.line([a, b], fill='white', width=round(lw))
        for (cx, cy) in (a, b): d.ellipse([cx - lw / 2, cy - lw / 2, cx + lw / 2, cy + lw / 2], fill='white')
    cx, cy = P(412, 324); r = 32 * s * SS
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill='#2340F5')
    out = im.resize((size, size), Image.LANCZOS)
    if bleed: out = out.convert('RGB')
    return out
icone(512, False, False).save(OUT + '/aluno-512.png', optimize=True)
icone(192, False, False).save(OUT + '/aluno-192.png', optimize=True)
icone(512, True, True).save(OUT + '/aluno-maskable.png', optimize=True)
icone(180, True, False).save(OUT + '/aluno-apple.png', optimize=True)
icone(48, False, False).save(OUT + '/aluno-48.png', optimize=True)
print('ok')
