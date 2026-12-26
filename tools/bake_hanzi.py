#!/usr/bin/env python3
"""Bake Noto Sans CJK TC Bold (SIL OFL 1.1) into apps/ted_hud/data/hanzi.pack.
Format: 'HZF1', u16 px, i16 ascent, i16 descent, u16 0, u32 count; count x 20 bytes sorted by code point:
u32 code, u32 offset, u16 length, u8 w, u8 h, i8 left, i8 top (rows from the baseline up), u16 advance*64, u16 0;
then each glyph's 4-bit rows (high nibble first, rows padded to a byte), raw-deflated on its own."""
import struct, sys, zlib
from PIL import Image, ImageDraw, ImageFont
from fontTools.ttLib import TTCollection
PX, PATH = 38, '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'
ttc = TTCollection(PATH)
idx = [i for i, f in enumerate(ttc.fonts) if f['name'].getDebugName(1) == 'Noto Sans CJK TC'][0]
cmap = ttc.fonts[idx].getBestCmap()
font = ImageFont.truetype(PATH, PX, index=idx)
want = set(range(0x20, 0x7f)) | set(range(0xa0, 0x250)) | set(range(0x370, 0x400)) | set(range(0x400, 0x460))
want |= set(range(0x1e00, 0x1f00)) | set(range(0x2010, 0x2028)) | set(range(0x2030, 0x203c)) | {0x2026, 0x2103, 0x266a, 0x266b, 0x2605, 0x2606, 0x2661, 0x2665}
want |= set(range(0x3000, 0x3100)) | set(range(0x3105, 0x3130)) | set(range(0xff01, 0xffe6))
def codec(name, r1, r2):
    for a in r1:
        for b in r2:
            try: s = bytes([a, b]).decode(name)
            except UnicodeDecodeError: continue
            if len(s) == 1: want.add(ord(s))
codec('big5hkscs', range(0x81, 0xff), list(range(0x40, 0x7f)) + list(range(0xa1, 0xff)))
codec('gb2312', range(0xa1, 0xf8), range(0xa1, 0xff))
codec('euc_kr', range(0xa1, 0xfe), range(0xa1, 0xff))
codec('shift_jis', list(range(0x81, 0xa0)) + list(range(0xe0, 0xf0)), range(0x40, 0xfd))
codes = sorted(c for c in want if c in cmap and c < 0x30000)
recs, blob, off = [], [], 0
asc, desc = font.getmetrics()
for c in codes:
    ch = chr(c); l, t, r, b = font.getbbox(ch, anchor='ls'); w, h = r - l, b - t
    z = b''
    if w > 0 and h > 0:
        im = Image.new('L', (w, h), 0); ImageDraw.Draw(im).text((-l, -t), ch, font=font, fill=255, anchor='ls')
        px, raw = im.tobytes(), bytearray()
        for y in range(h):
            q = [min(15, (v * 15 + 127) // 255) for v in px[y*w:(y+1)*w]] + ([0] if w & 1 else [])
            raw += bytes((q[i] << 4) | q[i+1] for i in range(0, len(q), 2))
        co = zlib.compressobj(9, zlib.DEFLATED, -15); z = co.compress(bytes(raw)) + co.flush()
    else: w = h = 0
    recs.append(struct.pack('<IIHBBbbHH2x', c, off, len(z), w, h, max(-128, min(127, l)), max(-128, min(127, t)), round(font.getlength(ch) * 64), 0)); blob.append(z); off += len(z)
assert len(recs[0]) == 20, len(recs[0])
open(sys.argv[1], 'wb').write(b'HZF1' + struct.pack('<HhhHI', PX, asc, desc, 0, len(recs)) + b''.join(recs) + b''.join(blob))
print(len(recs), 'glyphs', off)
