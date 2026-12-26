"""Renders Adorninho's sprite sheet for the coconut game.

    python3 tools/art/build_hero.py          # a few minutes on 4 cores the first time
    python3 tools/art/build_hero.py --sheet  # also writes an enlarged contact sheet for review

Writes public/assets/sprites/adorninho.png and adorninho.json (Aseprite's JSON format, one tag
to an animation: "walk-3" is the walk with three coconuts in his arms). A frame is 64 by 80.
"""
import json
import os
import sys

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import adorninho as A  # noqa: E402
import coco_anims  # noqa: E402
import hero  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(HERE))
OUT = os.path.join(ROOT, 'public', 'assets', 'sprites')
PAD, COLS = 1, 16


def frame_list():
    out = []
    for name, (count, fn, ms) in coco_anims.table().items():
        for i in range(count):
            out.append((name, fn(i), ms))
    return out


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    fl = frame_list()
    ims = hero.frames([('aloha', pose) for _, pose, _ in fl])
    cw, ch = A.W + PAD * 2, A.H + PAD * 2
    rows = (len(fl) + COLS - 1) // COLS
    sheet = Image.new('RGBA', (COLS * cw, rows * ch), (0, 0, 0, 0))
    meta, tags = [], []
    for k, ((tag, _, ms), im) in enumerate(zip(fl, ims)):
        x, y = (k % COLS) * cw + PAD, (k // COLS) * ch + PAD
        sheet.alpha_composite(im, (x, y))
        meta.append({'filename': str(k), 'frame': {'x': x, 'y': y, 'w': A.W, 'h': A.H}, 'rotated': False, 'trimmed': False,
                     'spriteSourceSize': {'x': 0, 'y': 0, 'w': A.W, 'h': A.H}, 'sourceSize': {'w': A.W, 'h': A.H}, 'duration': ms})
        if tags and tags[-1]['name'] == tag:
            tags[-1]['to'] = k
        else:
            tags.append({'name': tag, 'from': k, 'to': k, 'direction': 'forward'})
    sheet.save(os.path.join(OUT, 'adorninho.png'))
    with open(os.path.join(OUT, 'adorninho.json'), 'w') as f:
        json.dump({'frames': meta, 'meta': {'app': 'tools/art/build_hero.py', 'image': 'adorninho.png', 'format': 'RGBA8888',
                                            'size': {'w': sheet.width, 'h': sheet.height}, 'scale': '1', 'frameTags': tags, 'feetRow': A.FEET_ROW}}, f, indent=1)
    print(len(fl), 'frames,', len(tags), 'tags, sheet', sheet.size)
    if '--sheet' in sys.argv:
        big = Image.new('RGBA', sheet.size, (38, 110, 120, 255))
        big.alpha_composite(sheet)
        big.resize((sheet.width * 2, sheet.height * 2), Image.NEAREST).save(os.path.join(hero.CACHE, 'contact-sheet.png'))
