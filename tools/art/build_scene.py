"""Builds everything the coconut game shows besides Adorninho and the people: the beach in its six
hours, the two palms and their shadows, the crate's shadow, and the sheet of things.

    python3 tools/art/build_scene.py            # everything
    python3 tools/art/build_scene.py --preview  # also writes tools/art/.cache/scene-preview.png

Writes public/assets/scenery/<hour>-{sky,clouds,sea,sand,palms}.png, public/assets/sprites/things.png
and things.json (a Phaser atlas), and src/views/scene.json, which tells the game where things go
and what colours the moving sea is painted in.
"""
import json
import os
import sys

import numpy as np
from PIL import Image, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import beach  # noqa: E402
import coco_things as T  # noqa: E402
from paint import C, ROOT  # noqa: E402

V = 240
GROUND = beach.GROUND
HZ = beach.HZ
SCENERY = os.path.join(ROOT, 'public', 'assets', 'scenery')
SPRITES = os.path.join(ROOT, 'public', 'assets', 'sprites')

# The game's hours, and the light of the beach painter that each one is.
HOURS = {'midday': 'noon', 'afternoon': 'afternoon', 'sunset': 'sunset', 'night': 'night', 'sunrise': 'sunrise', 'morning': 'morning'}
# Where the two trunks stand, how far each crown leans in, and its seed.
PALMS = {'left': (12, 30, 1), 'right': (229, -32, 2)}
PALM_H = 198
# Which way a shadow falls in each hour, for every pixel of height: across, and toward the front. And how dark it is.
SHADOWS = {
    'midday': (0.0, 0.085, 0.30),        # the sun overhead: the crown's shade under the crown
    'afternoon': (-0.26, 0.11, 0.30),    # the sun in the west, to the right: shadows to the left
    'sunset': (-0.035, 0.30, 0.34),      # low over the water: long, straight at the bottom of the view
    'night': (0.10, 0.15, 0.30),         # a high moon on the left: short, blue
    'sunrise': (0.17, 0.25, 0.26),       # low behind the hills on the left: long, and leaning right
    'morning': (0.30, 0.10, 0.26),       # climbing on the left: shadows to the right
}
# What stands on the sand behind the lane: nothing moves there. (kind, seed, x)
DECOR = {
    'midday': (('parasol', 3, 104), ('towel', 2, 58)),
    'afternoon': (('parasol', 5, 132), ('boards', 1, 74)),
    'sunset': (('closed', 1, 96),),
    'night': (('closed', 2, 128),),
    'sunrise': (('closed', 3, 70),),
    'morning': (('boards', 2, 118), ('towel', 4, 66)),
}
COAST_AT = 117
# The crate's corner in the view (FIELD.crateX and crateY in src/tuning.ts), how far back it goes and how tall it stands.
CRATE_AT = (180, GROUND + 3 - T.CRATE_H)
CRATE_DEEP = 3
CRATE_TALL = 17


def lit(im, mood):
    return im if mood == 'noon' else beach.grade(im, mood)


def palm_parts(side):
    foot_x, lean, seed = PALMS[side]
    whole, foot, top = T.palm(seed, PALM_H, lean, nuts=0)
    trunk, _, _ = T.palm(seed, PALM_H, lean, part='trunk')
    crown, _, _ = T.palm(seed, PALM_H, lean, nuts=4, part='crown')
    ox, oy = foot_x - foot[0], GROUND - 2 - foot[1]        # where the picture's corner goes in the view
    return whole, trunk, crown, (ox, oy), (ox + top[0], oy + top[1])


def shadow_of(whole, origin, foot_x, kx, ky):
    """The palm's shadow on the sand, as a mask of the view: every pixel of it thrown down by the light."""
    a = np.array(whole)[..., 3] > 100
    ys, xs = np.nonzero(a)
    base = GROUND - 2
    h = base - (origin[1] + ys)                 # height above its foot
    u = origin[0] + xs - foot_x
    X = foot_x + u * (1.0 if abs(kx) < 0.2 else 0.8) + h * kx
    Y = base + 2 + h * ky + np.abs(u) * 0.02
    mask = np.zeros((V, V), dtype=np.float32)
    for dx in (0, 0.5):
        for dy in (0, 0.5):
            xi, yi = np.round(X + dx).astype(int), np.round(Y + dy).astype(int)
            ok = (xi >= 0) & (xi < V) & (yi >= 0) & (yi < V)
            mask[yi[ok], xi[ok]] = 1.0
    return mask


def crate_shadow(n, kx, ky):
    """The shadow of the crate with n coconuts in it, as a mask of the view, thrown by the same light as the palms':
    the crate is a box, and the heap in it stands in the middle of the box."""
    x0, y0 = CRATE_AT
    foot = y0 + T.CRATE_H - 1
    empty, top = T.crate(0)
    heaped, _ = T.crate(n)
    ys, xs = np.nonzero((np.array(heaped)[..., 3] > 100) & ~(np.array(empty)[..., 3] > 100))
    gs = np.full(len(ys), CRATE_DEEP / 2.0)
    hs = foot - gs - (y0 + ys - top)
    xs = (x0 + xs).astype(np.float32)
    bx, bg, bh = np.meshgrid(np.arange(x0, x0 + T.CRATE_W), np.arange(0, CRATE_DEEP + 0.5, 0.5), np.arange(0, CRATE_TALL + 0.5, 0.5))
    xs, gs, hs = (np.concatenate((a, b.ravel())) for a, b in ((xs, bx), (gs, bg), (hs, bh)))
    X = xs + hs * kx
    Y = foot - gs + hs * ky
    mask = np.zeros((V, V), dtype=np.float32)
    for dx in (0, 0.5):
        xi, yi = np.round(X + dx).astype(int), np.round(Y).astype(int)
        ok = (xi >= 0) & (xi < V) & (yi >= 0) & (yi < V)
        mask[yi[ok], xi[ok]] = 1.0
    return mask


def steps(mask):
    """A shadow's edge in two steps, as pixel art has them."""
    soft = np.array(Image.fromarray((mask * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.7))).astype(np.float32) / 255.0
    return np.where(soft > 0.62, 1.0, np.where(soft > 0.3, 0.5, 0.0))


def crate_shadows(palms, kx, ky, dark, shade):
    """The crate's shadow for each row of coconuts heaped in it, none to all six: pictures of one size to lay on the
    sand under the crate, and where their corner goes from the crate's. Where a palm's shadow is on the sand already
    the picture adds only what is missing, so that the two are one shade and not one over the other."""
    under = steps(palms)
    out = []
    for rows in range(len(T.ROWS) + 1):
        crate = crate_shadow(sum(T.ROWS[:rows]), kx, ky)
        more = 1 - (1 - steps(np.maximum(palms, crate)) * dark) / (1 - under * dark)
        more[np.array(Image.fromarray((crate * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5))) == 0] = 0
        im = np.zeros((V, V, 4), dtype=np.uint8)
        im[..., :3] = np.round(shade)
        im[..., 3] = np.round(more.clip(0, 1) * 255)
        out.append(Image.fromarray(im, 'RGBA'))
    boxes = [im.getbbox() for im in out]
    box = (min(b[0] for b in boxes), min(b[1] for b in boxes), max(b[2] for b in boxes), max(b[3] for b in boxes))
    return [im.crop(box) for im in out], (box[0] - CRATE_AT[0], box[1] - CRATE_AT[1])


def build_hour(hour):
    mood = HOURS[hour]
    p = beach.PAL[mood]
    shore = beach.SHORE[mood]
    top = shore + 6
    # the sky with the coast in it: nothing there moves but the clouds
    sky = beach.sky(mood).convert('RGBA')
    coast = beach.coast(mood)
    sky.alpha_composite(coast.crop((COAST_AT, 0, COAST_AT + V, coast.height)), (0, HZ - coast.height + 1))
    sky.save(os.path.join(SCENERY, f'{hour}-sky.png'))
    beach.clouds(mood).save(os.path.join(SCENERY, f'{hour}-clouds.png'))
    sea = beach.Sea(mood)
    sea.base.save(os.path.join(SCENERY, f'{hour}-sea.png'))

    # the sand: behind the lane, what stands on it, the lane, and the palms' shadows
    sand = Image.new('RGBA', (V, V), (0, 0, 0, 0))
    sand.alpha_composite(beach.back_sand(mood), (0, top))
    for kind, seed, x in DECOR[hour]:
        g = beach.haze(beach.group(kind, seed), p['back'][1][1], 0.2 if mood in beach.HIGH else 0.0, 0.9)
        g = lit(g, mood)
        if mood not in beach.HIGH:              # against a low light they are nearly shapes
            a = np.array(g).astype(np.float32)
            a[..., :3] *= 0.6 if mood != 'night' else 0.5
            g = Image.fromarray(a.clip(0, 255).astype(np.uint8), 'RGBA')
        sand.alpha_composite(g, (x - g.width // 2, beach.FLOOR_Y + 1 - g.height))
    sand.alpha_composite(beach.lane(mood), (0, beach.FLOOR_Y))
    kx, ky, dark = SHADOWS[hour]
    mask = np.zeros((V, V), dtype=np.float32)
    palms = Image.new('RGBA', (V, V), (0, 0, 0, 0))
    crowns = {}
    for side in PALMS:
        whole, trunk, crown, origin, pivot = palm_parts(side)
        mask = np.maximum(mask, shadow_of(whole, origin, PALMS[side][0], kx, ky))
        palms.alpha_composite(lit(trunk, mood), origin)
        box = crown.getbbox()
        crowns[side] = (lit(crown.crop(box), mood), (pivot[0] - origin[0] - box[0], pivot[1] - origin[1] - box[1]), pivot)
    mask[:top + 2, :] = 0
    level = steps(mask)
    shade = np.array(C(p['shade'][0])[:3], dtype=np.float32)
    crate, crate_at = crate_shadows(mask, kx, ky, dark, shade)
    a = np.array(sand).astype(np.float32)
    k = (level * dark)[..., None]
    a[..., :3] = a[..., :3] * (1 - k) + shade * k
    # What stands on the sand is taller than the sand behind the lane is deep, and shows against the water:
    # the picture begins at its highest pixel, not where the sand does.
    sand = Image.fromarray(a.clip(0, 255).astype(np.uint8), 'RGBA')
    sand_at = min(top, sand.getbbox()[1])
    sand = sand.crop((0, sand_at, V, V))
    sand.save(os.path.join(SCENERY, f'{hour}-sand.png'))
    palms = palms.crop((0, 0, V, GROUND + 2))
    palms.save(os.path.join(SCENERY, f'{hour}-palms.png'))

    tint = p['tint'][0] if p['tint'] else (1.0, 1.0, 1.0)
    hexc = lambda v: '#%02x%02x%02x' % tuple(int(round(float(c))) for c in v[:3])   # noqa: E731
    info = {
        'shore': shore, 'sandTop': top, 'sandAt': sand_at,
        'sea': {'colours': {k2: hexc(v) for k2, v in sea.col.items()}, 'glint': round(p['glint'][1] / 255.0, 3), 'glints': 70 if mood in beach.HIGH else 150,
                **({} if mood in beach.HIGH else {'sun': beach.SUN[mood][0]})},
        'tint': hexc([c * 255 for c in tint]),
        'shadow': {'kx': kx, 'ky': ky, 'alpha': round(dark + 0.06, 2), 'colour': hexc(shade)},
        'crateShadow': {'x': crate_at[0], 'y': crate_at[1]},
        'ink': hexc(C(p['sky'][0][1])),
    }
    return info, crowns, crate


def pack(items, width=512):
    """Shelf packing: (name, image) in, a sheet and the atlas frames out."""
    x = y = row = 0
    places = []
    for name, im in items:
        if x + im.width + 1 > width:
            x, y, row = 0, y + row + 1, 0
        places.append((name, im, x, y))
        x += im.width + 1
        row = max(row, im.height)
    sheet = Image.new('RGBA', (width, y + row), (0, 0, 0, 0))
    frames = {}
    for name, im, px, py in places:
        sheet.alpha_composite(im, (px, py))
        frames[name] = {'frame': {'x': px, 'y': py, 'w': im.width, 'h': im.height}, 'rotated': False, 'trimmed': False,
                        'spriteSourceSize': {'x': 0, 'y': 0, 'w': im.width, 'h': im.height}, 'sourceSize': {'w': im.width, 'h': im.height}}
    return sheet, frames


def things():
    items = []
    for kind in ('green', 'gold', 'dry', 'ice'):
        for f in range(T.SPIN):
            items.append((f'coco-{kind}-{f}', T.coconut(kind, f)))
    for f in range(3):
        items.append((f'crack-{f}', T.crack(f)))
        items.append((f'sparkle-{f}', T.sparkle(f)))
        items.append((f'stars-{f}', T.stars(f)))
        items.append((f'splash-{f}', T.splash(f)))
    for f in range(2):
        items.append((f'gull-{f}', T.gull(f)))
        items.append((f'gull-carry-{f}', T.gull(f, True)))
        items.append((f'crab-{f}', T.crab(f)))
        items.append((f'crab-carry-{f}', T.crab(f, True)))
        items.append((f'mound-{f}', T.mound(f)))
        items.append((f'dog-sit-{f}', T.caramelo(f, 'sit')))
        items.append((f'trolley-{f}', T.trolley(f)))
        items.append((f'leaf-{f}', T.leaf(f)))
    for f in range(4):
        items.append((f'dog-trot-{f}', T.caramelo(f)))
        items.append((f'basket-{f}', T.basket(f)))
    items += [('target', T.target()), ('bonk', T.bonk()), ('gust', T.gust()), ('crate-back', T.crate_back()), ('crate-front', T.crate_front()),
              ('heart', T.heart(True)), ('heart-off', T.heart(False))]
    # who is out on the water: never more than two of them at once
    for name in ('sail-0', 'sail-1', 'traineira-0', 'traineira-2', 'sup-0', 'sit-0', 'sit-1'):
        items.append((f'sea-{name}', beach.actor_sprite(name)))
    for k in (0, 1, 2, 3):
        items.append((f'sea-ride-{k}', beach.actor_sprite(f'ride-{k}')))
    for k in (0, 1, 3, 5):
        for f in (0, 1):
            items.append((f'sea-swim-{k}-{f}', beach.actor_sprite(f'swim-{k}', f)))
    return items


if __name__ == '__main__':
    os.makedirs(SCENERY, exist_ok=True)
    os.makedirs(SPRITES, exist_ok=True)
    scene = {'hours': {}, 'crate': {'w': T.CRATE_W, 'h': T.CRATE_H, 'slots': [[round(x, 1), round(y, 1)] for x, y in T.crate_slots()],
                                    'rows': [sum(T.ROWS[:k + 1]) for k in range(len(T.ROWS))]}, 'crowns': {}}
    items = things()
    shades = []
    for hour in HOURS:
        info, crowns, shadows = build_hour(hour)
        scene['hours'][hour] = info
        shades += [(f'crate-shadow-{hour}-{rows}', im) for rows, im in enumerate(shadows)]
        for side, (im, origin, pivot) in crowns.items():
            items.append((f'crown-{hour}-{side}', im))
            scene['crowns'][side] = {'x': pivot[0], 'y': pivot[1], 'ox': origin[0], 'oy': origin[1], 'w': im.width, 'h': im.height}
        print(hour)
    sheet, frames = pack(items + shades)
    sheet.save(os.path.join(SPRITES, 'things.png'))
    with open(os.path.join(SPRITES, 'things.json'), 'w') as f:
        json.dump({'frames': frames, 'meta': {'app': 'tools/art/build_scene.py', 'image': 'things.png', 'format': 'RGBA8888', 'size': {'w': sheet.width, 'h': sheet.height}, 'scale': '1'}}, f)
    with open(os.path.join(ROOT, 'src', 'views', 'scene.json'), 'w') as f:
        json.dump(scene, f, indent=1)
    print('things', sheet.size, len(frames), 'frames')
    if '--preview' in sys.argv:
        out = Image.new('RGBA', (V * 6, V), (0, 0, 0, 255))
        for i, hour in enumerate(HOURS):
            mood = HOURS[hour]
            im = Image.new('RGBA', (V, V), (0, 0, 0, 255))
            im.alpha_composite(Image.open(os.path.join(SCENERY, f'{hour}-sky.png')).convert('RGBA'))
            im.alpha_composite(Image.open(os.path.join(SCENERY, f'{hour}-clouds.png')).convert('RGBA').crop((30, 0, 270, HZ)))
            beach.Sea(mood).draw(im, 0, 3.0)
            im.alpha_composite(Image.open(os.path.join(SCENERY, f'{hour}-sand.png')).convert('RGBA'), (0, scene['hours'][hour]['sandAt']))
            im.alpha_composite(Image.open(os.path.join(SCENERY, f'{hour}-palms.png')).convert('RGBA'))
            for side in PALMS:
                c = scene['crowns'][side]
                fr = frames[f'crown-{hour}-{side}']['frame']
                im.alpha_composite(sheet.crop((fr['x'], fr['y'], fr['x'] + fr['w'], fr['y'] + fr['h'])), (c['x'] - c['ox'], c['y'] - c['oy']))
            at = scene['hours'][hour]['crateShadow']
            fr = frames[f'crate-shadow-{hour}-1']['frame']
            im.alpha_composite(sheet.crop((fr['x'], fr['y'], fr['x'] + fr['w'], fr['y'] + fr['h'])), (CRATE_AT[0] + at['x'], CRATE_AT[1] + at['y']))
            cr, ctop = T.crate(9)
            im.alpha_composite(lit(cr, mood), (CRATE_AT[0], CRATE_AT[1] - ctop))
            out.paste(im, (V * i, 0))
        out.resize((V * 6 * 2, V * 2), Image.NEAREST).save(os.path.join(HERE, '.cache', 'scene-preview.png'))
