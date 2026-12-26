"""Finds the coconuts of the tower in every frame of Adorninho's sheet, so that the game can paint a
golden or a dry one over the green one that is drawn there.

    python3 tools/art/stack_slots.py

Reads public/assets/sprites/adorninho.png and adorninho.json and writes src/views/stack.json:
for each frame, the middle of each coconut he holds, the bottom of the tower first, in pixels
of the frame. A coconut is a patch of the coconut's own greens with a dark line round it.
"""
import json
import os

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
SPRITES = os.path.join(ROOT, 'public', 'assets', 'sprites')
RAMP = ['#145028', '#1f6e2e', '#2f8c36', '#46a83c', '#6cc446', '#a4e060', '#dcf89a']


def patches(mask):
    """Connected patches of a mask, as lists of (x, y)."""
    h, w = mask.shape
    seen = np.zeros_like(mask)
    out = []
    for y0 in range(h):
        for x0 in range(w):
            if not mask[y0, x0] or seen[y0, x0]:
                continue
            todo, patch = [(x0, y0)], []
            seen[y0, x0] = True
            while todo:
                x, y = todo.pop()
                patch.append((x, y))
                for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                    if 0 <= nx < w and 0 <= ny < h and mask[ny, nx] and not seen[ny, nx]:
                        seen[ny, nx] = True
                        todo.append((nx, ny))
            out.append(patch)
    return out


def main(report=False):
    im = np.array(Image.open(os.path.join(SPRITES, 'adorninho.png')).convert('RGBA'))
    meta = json.load(open(os.path.join(SPRITES, 'adorninho.json')))
    ramp = [tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) for h in RAMP]
    slots = {}
    odd = []
    for tag in meta['meta']['frameTags']:
        base, _, n = tag['name'].rpartition('-')
        n = int(n) if n.isdigit() else 0
        for k in range(tag['from'], tag['to'] + 1):
            f = meta['frames'][k]['frame']
            a = im[f['y']:f['y'] + f['h'], f['x']:f['x'] + f['w']]
            mask = np.zeros(a.shape[:2], bool)
            for c in ramp:
                mask |= (a[..., 0] == c[0]) & (a[..., 1] == c[1]) & (a[..., 2] == c[2]) & (a[..., 3] > 0)
            found = sorted((p for p in patches(mask) if len(p) >= 10), key=lambda p: -sum(y for _, y in p) / len(p))
            mids = [[round(sum(x for x, _ in p) / len(p), 1), round(sum(y for _, y in p) / len(p), 1)] for p in found]
            if base and len(mids) != n:
                odd.append((tag['name'], k, n, [len(p) for p in found]))
            slots[str(k)] = mids
    with open(os.path.join(ROOT, 'src', 'views', 'stack.json'), 'w') as f:
        json.dump(slots, f, separators=(',', ':'))
    return odd


if __name__ == '__main__':
    odd = main()
    print(len(odd), 'frames where the count is not the tag\'s')
    for o in odd[:40]:
        print(o)
