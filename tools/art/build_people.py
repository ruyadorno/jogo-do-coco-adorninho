"""Renders the people of the coconut game who are built like Adorninho: Seu Zé and the boy with the basket.

    python3 tools/art/build_people.py

Writes public/assets/sprites/people.png and people.json (Aseprite's JSON format). A frame is 64 by 80.
"""
import json
import os
import sys

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import adorninho as A  # noqa: E402
import coco_anims as CA  # noqa: E402
import hero  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(HERE))
OUT = os.path.join(ROOT, 'public', 'assets', 'sprites')
PAD, COLS = 1, 8


def table():
    return {
        'ze-push': (8, lambda i: CA.vendor(i, True), 90),
        'ze-stand': (2, lambda i: CA.vendor(i * 2, False), 400),
        'boy-run': (8, lambda i: CA.rival(i), 70),
    }


if __name__ == '__main__':
    fl = [(name, fn(i), ms) for name, (count, fn, ms) in table().items() for i in range(count)]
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
    sheet.save(os.path.join(OUT, 'people.png'))
    with open(os.path.join(OUT, 'people.json'), 'w') as f:
        json.dump({'frames': meta, 'meta': {'app': 'tools/art/build_people.py', 'image': 'people.png', 'format': 'RGBA8888',
                                            'size': {'w': sheet.width, 'h': sheet.height}, 'scale': '1', 'frameTags': tags, 'feetRow': A.FEET_ROW}}, f, indent=1)
    print(len(fl), 'frames, sheet', sheet.size)
