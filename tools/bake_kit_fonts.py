#!/usr/bin/env python3
"""Bake the kit's own letters (kit/runtime/fonts/*.json) from Noto Sans CJK TC (SIL OFL 1.1), so the project ships
one font family under one licence. Same families, sizes and format as the kit's; cjk.json holds every Chinese
character of the app's manifest and the kit's pages. Usage: bake_kit_fonts.py <repo>"""
import base64, glob, json, re, sys, zlib
from PIL import Image, ImageDraw, ImageFont
from fontTools.ttLib import TTCollection
R = sys.argv[1]; D = R + '/kit/runtime/fonts/'; P = '/usr/share/fonts/opentype/noto/NotoSansCJK-%s.ttc'
WEIGHT = {'label': 'Regular', 'bold': 'Bold', 'light': 'Light', 'num': 'Medium', 'gear': 'Bold', 'cjk': 'Medium'}
def index(path):
    c = TTCollection(path); i = [k for k, f in enumerate(c.fonts) if f['name'].getDebugName(1).startswith('Noto Sans CJK TC')][0]
    return i, c.fonts[i].getBestCmap()
used = set()
for p in glob.glob(R + '/apps/*/*.json') + glob.glob(R + '/apps/**/*.js', recursive=True) + glob.glob(R + '/kit/runtime/*.js') + glob.glob(R + '/kit/runtime/locale*'):
    try: used |= set(re.findall('[\u3000-\u9fff\uff00-\uffef]', open(p, encoding='utf-8').read()))
    except (IsADirectoryError, UnicodeDecodeError): pass
for name, w in WEIGHT.items():
    old = json.load(open(D + name + '.json')); path = P % w; idx, cmap = index(path); sizes = []
    for s in old['sizes']:
        codes = {int(c) for c in s['glyphs']} | ({ord(c) for c in used} if name == 'cjk' else set())
        font = ImageFont.truetype(path, s['size'], index=idx); W = s['atlasW']; x = y = row = 0; g = {}; put = []
        for c in sorted(codes):
            if c not in cmap: continue
            ch = chr(c); l, t, r, b = font.getbbox(ch, anchor='ls'); gw, gh = r - l, b - t
            if c in (32, 160, 0x3000) or gw <= 0 or gh <= 0: g[str(c)] = [0, 0, 0, 0, 0, 0, round(font.getlength(ch), 2)]; continue
            if x + gw + 1 > W: x, y, row = 0, y + row + 1, 0
            g[str(c)] = [x, y, gw, gh, l, t, round(font.getlength(ch), 2)]; put.append((ch, x - l, y - t)); x += gw + 1; row = max(row, gh)
        H = y + row + 1; im = Image.new('L', (W, H), 0); d = ImageDraw.Draw(im)
        for ch, px, py in put: d.text((px, py), ch, font=font, fill=255, anchor='ls')
        a, de = font.getmetrics()
        sizes.append({'size': s['size'], 'ascent': a, 'descent': de, 'atlasW': W, 'atlasH': H, 'alpha': base64.b64encode(zlib.compress(im.tobytes(), 9)).decode(), 'glyphs': g})
    json.dump({'family': name, 'source': 'Noto Sans CJK TC ' + w + ' (SIL OFL 1.1)', 'cacheKey': 'tedhud1', 'sizes': sizes}, open(D + name + '.json', 'w'), separators=(',', ':'))
    print(name, w, [(s['size'], s['atlasH'], len(s['glyphs'])) for s in sizes])
