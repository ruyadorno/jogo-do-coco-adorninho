"""Everything the game shows that is not the game itself: the title's lettering, the pictures of
the story, the stickers and their pages, the photographs on the postcards and the key art.

    python3 tools/art/build_extras.py            # about ten seconds
    python3 tools/art/build_extras.py --preview  # and a sheet of it all in tools/art/.cache

All of it is put together from what the game already has: the beach of each hour
(build_scene.py writes its layers), and the sheets of Adorninho, of Seu Zé and the boy, and of
the things. A sprite is lit for its hour the way the game lights it, by multiplying it with the
hour's tint (src/views/scene.json).

Writes public/assets/scenery/title-logo.png (and -pt, -fr), story-1.png to story-5.png and
story-over.png; public/assets/sprites/stickers.png; and in public/assets/share the photographs
photo-<hour>.png, coconut.png, key-art.png (and -pt, -fr) and a page for each sticker.
"""
import json
import math
import os
import sys

from PIL import Image, ImageChops, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import beach  # noqa: E402
import build_scene as BS  # noqa: E402
from paint import C, Painter, outline, pixels, text, text_width, ROOT  # noqa: E402

ASSETS = os.path.join(ROOT, 'public', 'assets')
SCENERY = os.path.join(ASSETS, 'scenery')
SPRITES = os.path.join(ASSETS, 'sprites')
SHARE = os.path.join(ASSETS, 'share')
LOB = os.path.join(ROOT, 'node_modules', '@fontsource', 'lobster', 'files', 'lobster-latin-400-normal.woff')
V = 240
GROUND = 204
FEET = 77
SCENE = json.load(open(os.path.join(ROOT, 'src', 'views', 'scene.json')))
INK = (26, 16, 36, 255)
WHITE = (255, 255, 255, 255)

# ------------------------------------------------------------------ the sheets
_SHEETS = {}


def _sheet(atlas):
    if atlas not in _SHEETS:
        meta = json.load(open(os.path.join(SPRITES, f'{atlas}.json')))
        frames = meta['frames']
        if isinstance(frames, list):
            frames = {f['filename']: f for f in frames}
        _SHEETS[atlas] = (Image.open(os.path.join(SPRITES, f'{atlas}.png')).convert('RGBA'), frames, meta)
    return _SHEETS[atlas]


def thing(name):
    sheet, frames, _ = _sheet('things')
    f = frames[name]['frame']
    return sheet.crop((f['x'], f['y'], f['x'] + f['w'], f['y'] + f['h']))


def pose(atlas, tag, index=0):
    """A frame of Adorninho's sheet or of the people's, by its tag."""
    sheet, frames, meta = _sheet(atlas)
    t = next(t for t in meta['meta']['frameTags'] if t['name'] == tag)
    f = frames[str(t['from'] + index)]['frame']
    return sheet.crop((f['x'], f['y'], f['x'] + f['w'], f['y'] + f['h']))


def lit(im, hour):
    """A sprite in the light of an hour: multiplied by the hour's tint, as the game does it."""
    tint = C(SCENE['hours'][hour]['tint'])
    if tint[:3] == (255, 255, 255):
        return im
    out = ImageChops.multiply(im.convert('RGB'), Image.new('RGB', im.size, tint[:3])).convert('RGBA')
    out.putalpha(im.getchannel('A'))
    return out


# ------------------------------------------------------------------ a moment of the game
class Shot:
    """The play view at an hour, with whatever is put on it."""

    def __init__(self, hour, t=3.0, clouds=30):
        self.hour = hour
        info = SCENE['hours'][hour]
        im = Image.new('RGBA', (V, V), (0, 0, 0, 255))
        layer = lambda part: Image.open(os.path.join(SCENERY, f'{hour}-{part}.png')).convert('RGBA')  # noqa: E731
        im.alpha_composite(layer('sky'))
        im.alpha_composite(layer('clouds').crop((clouds, 0, clouds + V, 104)))
        beach.Sea(BS.HOURS[hour]).draw(im, 0, t)
        im.alpha_composite(layer('sand'), (0, info['sandAt']))
        im.alpha_composite(layer('palms'))
        for side in ('left', 'right'):
            c = SCENE['crowns'][side]
            im.alpha_composite(thing(f'crown-{hour}-{side}'), (c['x'] - c['ox'], c['y'] - c['oy']))
        self.im = im

    def put(self, im, x, y, anchor='c', flip=False, light=True):
        """x, y is the middle of the sprite, or with anchor 'b' the middle of its foot."""
        if flip:
            im = im.transpose(Image.FLIP_LEFT_RIGHT)
        if light:
            im = lit(im, self.hour)
        px = int(round(x - im.width / 2))
        py = int(round(y - im.height)) if anchor == 'b' else int(round(y - im.height / 2))
        self.im.alpha_composite(im, (px, py))

    def shadow(self, x, w=20, h=5, y=GROUND + 1):
        s = SCENE['hours'][self.hour]['shadow']
        d = ImageDraw.Draw(self.im, 'RGBA')
        cx, cy = x + s['kx'] * 14, y + s['ky'] * 12
        w, h = w + (abs(s['kx']) + s['ky']) * 22, h + s['ky'] * 24
        d.ellipse([cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2], fill=(0, 0, 0, int(255 * s['alpha'] * 0.55)))

    def person(self, atlas, tag, x, index=0, flip=False, dy=0):
        self.shadow(x)
        im = pose(atlas, tag, index)
        if flip:
            im = im.transpose(Image.FLIP_LEFT_RIGHT)
        self.im.alpha_composite(lit(im, self.hour), (int(round(x)) - 32, GROUND - FEET + dy))

    def hero(self, tag, x, index=0, flip=False):
        self.person('adorninho', tag, x, index, flip)

    def crate(self, n, kinds=None):
        x, y = 180, GROUND + 3 - SCENE['crate']['h']
        at = SCENE['hours'][self.hour]['crateShadow']
        rows = sum(1 for whole in SCENE['crate']['rows'] if n >= whole)
        self.im.alpha_composite(thing(f'crate-shadow-{self.hour}-{rows}'), (x + at['x'], y + at['y']))
        self.im.alpha_composite(lit(thing('crate-back'), self.hour), (x, y))
        for i, (sx, sy) in enumerate(SCENE['crate']['slots'][:n]):
            self.put(thing('coco-%s-%d' % ((kinds or {}).get(i, 'green'), (i * 3) % 8)), x + sx, y + sy)
        self.im.alpha_composite(lit(thing('crate-front'), self.hour), (x, y))

    def falling(self, x, y, kind='green', f=0, land=None):
        if land is not None:
            s = SCENE['hours'][self.hour]['shadow']
            near = max(0.0, min(1.0, 1 - (GROUND - 5 - y) / 150))
            d = ImageDraw.Draw(self.im, 'RGBA')
            w, h = 6 + 8 * near, 2.5 + 2 * near
            d.ellipse([land - w / 2, GROUND + 1 - h / 2, land + w / 2, GROUND + 1 + h / 2], fill=C(s['colour'], int(255 * (0.45 + 0.5 * near))))
        self.put(thing(f'coco-{kind}-{f}'), x, y)

    def bubble(self, x, y, im):
        """What somebody says, as a picture: a white balloon with a tail, over their head."""
        w, h = im.width + 8, im.height + 6
        d = ImageDraw.Draw(self.im, 'RGBA')
        x0, y0 = int(x - w / 2), int(y - h)
        d.rounded_rectangle([x0, y0, x0 + w, y0 + h], radius=4, fill=WHITE, outline=INK)
        d.polygon([(x - 3, y0 + h), (x + 3, y0 + h), (x, y0 + h + 5)], fill=WHITE, outline=INK)
        d.line([(x - 2, y0 + h), (x + 2, y0 + h)], fill=WHITE)
        self.im.alpha_composite(im, (x0 + 4, y0 + 3))

    def cut(self, top=40):
        """The rows that go in a story picture or on a postcard: his feet and the sand stay in."""
        return self.im.crop((0, top, V, top + 176)).convert('RGB')


def words(s, col=INK, name='arcade'):
    im = Image.new('RGBA', (text_width(s, name) + 1, 9), (0, 0, 0, 0))
    text(im, 0, 0, s, col, name)
    return im


# ------------------------------------------------------------------ the story
def story_1():
    """He made it to the beach: arms up, nothing to do, a sail on the water."""
    s = Shot('midday', t=2.0)
    s.put(thing('sea-sail-0'), 150, 128, anchor='b')
    s.hero('cheer', 96, 2)
    return s.cut()


def story_2():
    """But the beach is not free: Seu Zé, and what a day under his palms costs."""
    s = Shot('midday', t=4.0, clouds=120)
    s.hero('bump', 92, 0)
    s.person('people', 'ze-stand', 136, 0, flip=True)
    s.bubble(140, 148, words('$$$', (200, 40, 60, 255)))
    return s.cut()


def story_3():
    """He has a job for him: an empty crate, and two palms full of coconuts."""
    s = Shot('afternoon', t=1.0, clouds=200)
    s.crate(0)
    s.hero('stand-0', 84, 1)
    s.person('people', 'ze-stand', 138, 1)
    coconut = thing('coco-green-0')
    ask = Image.new('RGBA', (coconut.width + 12, coconut.height), (0, 0, 0, 0))
    ask.alpha_composite(coconut)
    text(ask, coconut.width + 3, 3, '?', INK, 'arcade')
    s.bubble(142, 148, ask)
    return s.cut()


def story_4():
    """Catch every one before it hits the sand."""
    s = Shot('afternoon', t=3.0, clouds=260)
    s.crate(4)
    s.falling(70, 96, f=2, land=76)
    s.falling(128, 132, f=5, land=132)
    s.falling(158, 70, 'gold', f=1)
    s.hero('walk-2', 96, 3)
    return s.cut()


def story_5():
    """Fill the crate, and mind your head: seven in his arms and an eighth on its way."""
    s = Shot('sunset', t=2.5)
    s.crate(17, kinds={6: 'gold'})
    s.put(thing('dog-sit-0'), 58, GROUND + 2, anchor='b', flip=True)
    s.hero('full', 122, 0)
    top = GROUND - FEET + pose('adorninho', 'full').getbbox()[1]
    s.put(thing('bonk'), 132, top - 2, light=False)
    s.put(thing('coco-green-3'), 138, top - 11)
    return s.cut()


def story_over():
    """The last one on the sand. Seu Zé does not mind."""
    s = Shot('sunset', t=5.0, clouds=150)
    s.crate(9)
    for x, f in ((54, 2), (92, 2), (150, 1)):
        s.put(thing(f'crack-{f}'), x, GROUND + 3, anchor='b')
    s.hero('sunk', 118)
    s.person('people', 'ze-stand', 152, 0, flip=True)
    return s.cut()


# ------------------------------------------------------------------ the postcards
def photo(hour):
    """A moment of each hour, with what that hour has of its own."""
    s = Shot(hour, t=3.0 + len(hour))
    if hour == 'midday':
        s.crate(5)
        s.falling(118, 92, 'gold', f=3, land=126)
        s.falling(64, 130, f=6, land=70)
        s.hero('walk-3', 92, 3)
    elif hour == 'afternoon':
        s.crate(9)
        for x, y in ((60, 70), (150, 104), (96, 140)):
            s.put(thing('gust'), x, y, light=False)
        s.put(thing('leaf-0'), 124, 82)
        s.put(thing('leaf-1'), 80, 118)
        s.falling(112, 112, f=2, land=146)
        s.hero('walk-4', 118, 5)
    elif hour == 'sunset':
        s.crate(12, kinds={3: 'gold'})
        s.put(thing('gull-carry-0'), 150, 96)
        s.falling(76, 120, f=4, land=80)
        s.put(thing('target'), 150, 104, light=False)
        s.hero('throw-3', 104, 1)
    elif hour == 'night':
        s.crate(14)
        s.put(thing('crab-carry-0'), 150, GROUND + 4, anchor='b')
        s.falling(60, 100, f=1, land=64)
        s.hero('walk-5', 108, 9)
    elif hour == 'sunrise':
        s.crate(8)
        s.falling(96, 110, 'ice', f=2, land=100)
        s.falling(150, 70, f=5)
        s.put(thing('dog-trot-1'), 140, GROUND + 2, anchor='b', flip=True)
        s.hero('walk-2', 70, 12)
    else:
        s.crate(16, kinds={9: 'dry'})
        s.person('people', 'boy-run', 58, 3)
        s.put(thing('basket-2'), 70, GROUND - 9, anchor='b')
        s.falling(64, 118, f=3, land=66)
        s.falling(120, 86, 'dry', f=6, land=124)
        s.hero('stand-7', 132, 0)
    return s


# ------------------------------------------------------------------ the title's lettering
# The name in script, and the rest of it in small capitals under it, a line or two.
TITLES = {
    'en': ("Adorninho's", ('COCONUT GAME',), '2'),
    'pt': ('Adorninho', ('E O JOGO DO COCO',), None),
    'fr': ('Adorninho', ('ET LE JEU DE LA', 'NOIX DE COCO'), None),
}
PLUM = (58, 16, 56, 255)


def _plum(im):
    """An outline drawn black, in the title's own dark colour."""
    im = im.copy()
    px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            if px[x, y][3] and px[x, y][:3] == (0, 0, 0):
                px[x, y] = PLUM
    return im


def logo(lang='en'):
    """The name in the escape game's fat script, the rest of it in small capitals, and a coconut: with a 2 on it where the name has one."""
    name, lines, digit = TITLES[lang]
    S = 4
    f = ImageFont.truetype(LOB, 40 * S)
    box = f.getbbox(name)
    w, h = (box[2] - box[0]) // S + 12, 80
    mask = Image.new('L', (w * S, h * S), 0)
    ImageDraw.Draw(mask).text((6 * S - box[0], 4 * S - box[1]), name, font=f, fill=255)
    P = Painter(w, h)
    P.grad(0, 2, w, 46, [(0, C('#fffbd0')), (0.45, C('#ffd23a')), (0.8, C('#ff7a2a')), (1, C('#e2386a'))], mask=mask)
    letters = pixels(P, colors=16)
    fat = outline(outline(letters, 0.0), 0.0).copy()
    a = fat.load()
    for y in range(fat.height):
        for x in range(fat.width):
            if a[x, y][3] and not letters.getpixel((x, y))[3]:
                a[x, y] = PLUM
    out = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    sh = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    sh.paste((30, 8, 40, 150), (0, 0), fat.getchannel('A'))
    out.alpha_composite(sh, (2, 3))
    out.alpha_composite(fat)
    room = w - 34
    d = ImageDraw.Draw(out)
    for row, word in enumerate(lines):
        step = min(12, (room - 2) // len(word))
        top = (56 if len(lines) == 1 else 51) + row * 13
        x = room // 2 - (len(word) * step) // 2 + (step - 8) // 2
        for i, ch in enumerate(word):
            text(out, x + i * step, top, ch, WHITE, 'arcade', shadow=PLUM, tall=True)
        if room - len(word) * step >= 30:           # a short line has a dash at each end
            for sx in (x - 12, x + len(word) * step - (step - 8) + 8):
                d.rectangle([sx - (8 if sx < x else 0), top + 3, sx + (0 if sx < x else 8), top + 4], fill=(255, 210, 58, 255))
    big = Painter(30, 30)
    big.gell((2, 2, 28, 29), [(0, C('#c4ec6c')), (0.5, C('#4cac3c')), (1, C('#1f6e2e'))])
    big.ell((6, 5, 17, 13), C('#ecfbb0', 200))
    big.ell((11, 0.6, 19, 5.6), C('#7a5424'))
    nut = _plum(outline(outline(pixels(big, colors=10), 0.0), 0.0))
    if digit:
        f2 = ImageFont.truetype(LOB, 26 * S)
        m2 = Image.new('L', (30 * S, 30 * S), 0)
        b2 = f2.getbbox(digit)
        ImageDraw.Draw(m2).text((15 * S - (b2[0] + b2[2]) / 2, 16.5 * S - (b2[1] + b2[3]) / 2), digit, font=f2, fill=255)
        N = Painter(30, 30)
        N.fill(m2, C('#fffbe0'))
        nut.alpha_composite(_plum(outline(pixels(N, colors=4), 0.0)))
    out.alpha_composite(nut, (w - 32, 46))
    return out.crop(out.getbbox())


# ------------------------------------------------------------------ the stickers
SIDE = 38
FIELD = 32
COLUMNS = 5
# The album's order. Keep it the same as STICKERS in src/game/stickers.ts.
ORDER = ['first', 'moon', 'day', 'two', 'figures', 'clean', 'seven', 'hit', 'juggler', 'dive',
         'gold', 'ice', 'gull', 'crab', 'caramelo', 'hundred', 'bonk', 'sunk', 'boy', 'thread']
# The field of each kind, top colour and bottom colour.
KIND = {
    'journey': ((112, 198, 244), (214, 240, 252)),
    'skill': ((255, 222, 110), (255, 160, 64)),
    'collection': ((255, 150, 190), (255, 214, 228)),
    'secret': ((138, 122, 216), (70, 54, 150)),
}
KINDS = {'first': 'journey', 'moon': 'journey', 'day': 'journey', 'two': 'journey',
         'figures': 'skill', 'clean': 'skill', 'seven': 'skill', 'hit': 'skill', 'juggler': 'skill', 'dive': 'skill',
         'gold': 'collection', 'ice': 'collection', 'gull': 'collection', 'crab': 'collection', 'caramelo': 'collection', 'hundred': 'collection',
         'bonk': 'secret', 'sunk': 'secret', 'boy': 'secret', 'thread': 'secret'}
SAND = (246, 220, 154, 255)


def grad(top, bottom, w=FIELD, h=FIELD):
    im = Image.new('RGBA', (w, h))
    px = im.load()
    for y in range(h):
        t = y / (h - 1)
        row = tuple(int(round(top[i] + (bottom[i] - top[i]) * t)) for i in range(3)) + (255,)
        for x in range(w):
            px[x, y] = row
    return im


def put(field, im, x, y):
    """Pastes a picture on a field, whatever of it falls outside left off."""
    layer = Image.new('RGBA', field.size, (0, 0, 0, 0))
    layer.paste(im, (x, y))
    field.alpha_composite(layer)


def twice(im):
    return im.resize((im.width * 2, im.height * 2), Image.NEAREST)


def sparkle(d, x, y, col=WHITE):
    d.point([(x, y - 1), (x, y + 1), (x - 1, y), (x + 1, y), (x, y)], fill=col)


def band(d, y0, y1, col):
    d.rectangle((0, y0, FIELD - 1, y1), fill=col)


def sun(d, x, y, r, col=(255, 226, 90, 255)):
    for k in range(8):
        a = k * math.pi / 4
        d.line((x + math.cos(a) * (r + 2), y + math.sin(a) * (r + 2), x + math.cos(a) * (r + 4), y + math.sin(a) * (r + 4)), fill=col)
    d.ellipse((x - r, y - r, x + r, y + r), fill=col, outline=(232, 150, 40, 255))


def window(field, im, top=True, dx=0, dy=0):
    """A figure on a field: in the middle across, and with its head (or its feet) just inside."""
    x0, y0, x1, y1 = im.getbbox()
    x = (FIELD - (x1 - x0)) // 2 - x0 + dx
    y = (2 - y0 if top else FIELD - 2 - y1) + dy
    put(field, im, x, y)


def nut(kind='green', f=0):
    return thing(f'coco-{kind}-{f}')


def first(f):
    d = ImageDraw.Draw(f)
    band(d, 24, 31, SAND)
    put(f, nut(f=0), 4, 15)
    put(f, nut(f=3), 15, 15)
    put(f, nut(f=5), 9, 5)
    sparkle(d, 26, 6)
    sparkle(d, 4, 8)


def moon(f):
    d = ImageDraw.Draw(f)
    band(d, 0, 31, (28, 30, 84, 255))
    band(d, 22, 31, (20, 44, 110, 255))
    d.ellipse((13, 2, 29, 18), fill=(250, 246, 214, 255), outline=(190, 190, 230, 255))
    for x, y in ((4, 5), (9, 13), (3, 18)):
        d.point((x, y), fill=WHITE)
    d.line((14, 24, 26, 24), fill=(190, 200, 250, 255))
    d.line((17, 27, 23, 27), fill=(190, 200, 250, 255))
    put(f, nut(f=2), 2, 18)


def day(f):
    d = ImageDraw.Draw(f)
    sun(d, 16, 14, 7)
    band(d, 26, 31, (47, 159, 224, 255))
    band(d, 26, 26, WHITE)


def two(f):
    d = ImageDraw.Draw(f)
    sun(d, 9, 11, 4)
    sun(d, 23, 20, 4, (255, 170, 70, 255))


def figures(f):
    d = ImageDraw.Draw(f)
    d.rectangle((1, 5, 30, 26), fill=(24, 18, 14, 255), outline=INK)
    amber = (255, 176, 40, 255)
    text(f, 16, 8, '100', amber, 'arcade', center=True)
    text(f, 16, 17, '000', amber, 'arcade', center=True)


def clean(f):
    d = ImageDraw.Draw(f)
    heart = twice(thing('heart'))
    put(f, heart, (FIELD - heart.width) // 2, 8)
    for x, y in ((5, 6), (26, 5), (27, 25), (4, 24)):
        sparkle(d, x, y)


def seven(f):
    window(f, pose('adorninho', 'stand-7'), dx=-3)


def hit(f):
    put(f, thing('bonk'), 6, 5)
    put(f, nut(f=1), 2, 14)
    put(f, nut(f=6), 17, 3)


def juggler(f):
    d = ImageDraw.Draw(f)
    for k in range(9):
        a = math.pi * (0.15 + 0.7 * k / 8)
        d.point((16 - math.cos(a) * 12, 24 - math.sin(a) * 16), fill=WHITE)
    put(f, nut(f=1), 0, 13)
    put(f, nut(f=4), 9, 2)
    put(f, nut(f=7), 19, 13)
    sparkle(d, 27, 5)


def dive(f):
    d = ImageDraw.Draw(f)
    band(d, 26, 31, SAND)
    window(f, pose('adorninho', 'dive', 1), top=False, dx=4)


def gold(f):
    d = ImageDraw.Draw(f)
    put(f, twice(nut('gold')), 3, 3)
    sparkle(d, 5, 5)
    sparkle(d, 27, 25)


def ice(f):
    d = ImageDraw.Draw(f)
    put(f, twice(nut('ice')), 3, 3)
    sparkle(d, 26, 6)
    sparkle(d, 5, 26)


def gull(f):
    put(f, thing('gull-carry-0'), -2, 1)


def crab(f):
    """On its back, legs in the air, with the coconut that did it going up again."""
    d = ImageDraw.Draw(f)
    band(d, 25, 31, SAND)
    put(f, thing('crab-0').transpose(Image.FLIP_TOP_BOTTOM), 3, 12)
    put(f, thing('bonk'), 12, 3)
    put(f, nut(f=3), 19, -2)


def caramelo(f):
    d = ImageDraw.Draw(f)
    band(d, 25, 31, SAND)
    dog = thing('dog-sit-0')
    put(f, dog, 0, 27 - dog.height)
    put(f, nut(f=2), 19, 14)


def hundred(f):
    put(f, nut(f=0), 9, 2)
    text(f, 16, 18, '100', INK, 'arcade', center=True)


def bonk(f):
    window(f, pose('adorninho', 'full', 1), dy=7, dx=-4)
    put(f, thing('bonk'), 12, -7)
    put(f, nut(f=3), 19, -3)


def sunk(f):
    d = ImageDraw.Draw(f)
    band(d, 26, 31, (96, 80, 170, 255))
    window(f, pose('adorninho', 'sunk'), top=False)


def boy(f):
    d = ImageDraw.Draw(f)
    band(d, 27, 31, (96, 80, 170, 255))
    window(f, pose('people', 'boy-run', 2), top=False, dx=-6)
    put(f, thing('basket-3'), 13, 9)


def thread(f):
    heart, gone = thing('heart'), thing('heart-off')
    put(f, twice(heart), 7, 3)
    for k in range(4):
        put(f, gone, 1 + k * 8, 22)


PICTURES = {'first': first, 'moon': moon, 'day': day, 'two': two, 'figures': figures, 'clean': clean, 'seven': seven, 'hit': hit,
            'juggler': juggler, 'dive': dive, 'gold': gold, 'ice': ice, 'gull': gull, 'crab': crab, 'caramelo': caramelo,
            'hundred': hundred, 'bonk': bonk, 'sunk': sunk, 'boy': boy, 'thread': thread}


def sticker(name):
    field = grad(*KIND[KINDS[name]])
    PICTURES[name](field)
    out = Image.new('RGBA', (SIDE, SIDE), (0, 0, 0, 0))
    d = ImageDraw.Draw(out)
    d.rounded_rectangle((0, 0, SIDE - 1, SIDE - 1), radius=5, fill=INK)
    d.rounded_rectangle((1, 1, SIDE - 2, SIDE - 2), radius=4, fill=WHITE)
    out.paste(field, (3, 3))
    return out


def sticker_sheet():
    rows = math.ceil(len(ORDER) / COLUMNS)
    out = Image.new('RGBA', (COLUMNS * SIDE, rows * SIDE), (0, 0, 0, 0))
    for i, name in enumerate(ORDER):
        out.alpha_composite(sticker(name), ((i % COLUMNS) * SIDE, (i // COLUMNS) * SIDE))
    out.save(os.path.join(SPRITES, 'stickers.png'))
    return out


# The words on a sticker's page and under the key art, in each language the game speaks (src/strings/).
PAGE_WORDS = {
    'en': ('PLAY FREE IN YOUR BROWSER', 'STICKER ALBUM'),
    'pt': ('JOGUE GRÁTIS NO NAVEGADOR', 'ÁLBUM DE FIGURINHAS'),
    'fr': ('JOUE GRATUITEMENT DANS TON NAVIGATEUR', 'ALBUM DE VIGNETTES'),
}
KEY_W, KEY_H, KEY_SCALE = 400, 210, 3
BAND = 20
DARK = (20, 12, 44, 255)


def sticker_page(name, lang, title):
    """What a shared sticker shows in a chat: the sticker on a page of the album, beside the title."""
    w, h = KEY_W, KEY_H
    play, album = PAGE_WORDS[lang]
    tail = '' if lang == 'en' else '-' + lang
    paper = Image.new('RGBA', (w, h), (36, 26, 80, 255))          # the cover of the album
    d = ImageDraw.Draw(paper)
    for y in range(10, h, 12):
        for x in range(10, w, 12):
            d.point((x, y), fill=(58, 46, 112, 255))
    d.rectangle((0, h - BAND, w, h), fill=DARK)
    text(paper, w // 2, h - 14, play, (255, 210, 58, 255), 'arcade', center=True, tall=True)
    big = sticker(name).resize((SIDE * 4, SIDE * 4), Image.NEAREST).rotate(4, Image.NEAREST, expand=True)
    shadow = Image.new('RGBA', big.size, (10, 6, 24, 120))
    paper.paste(shadow, (22, 22), big)
    paper.alpha_composite(big, (18, 16))
    middle = 188 + 203 // 2
    paper.alpha_composite(title, (middle - title.width // 2, 36))
    text(paper, middle, 138, album, (255, 122, 176, 255), 'arcade', center=True, tall=True)
    paper.resize((w * KEY_SCALE, h * KEY_SCALE), Image.NEAREST).convert('RGB').save(os.path.join(SHARE, f'sticker-{name}{tail}.png'))


def key_art(lang, title, shots):
    """Three hours of the one beach side by side under the title: midday on the left, the full moon on the right."""
    art = Image.new('RGBA', (KEY_W, KEY_H), DARK)
    out = art.load()
    slice_w = KEY_W / len(shots)
    slant = 26
    # Each slice looks at its own third of the beach, so that the three make one beach: a palm at each end.
    starts = [0, (V - slice_w) / 2, V - slice_w]
    for y in range(KEY_H - BAND):
        lean = slant * (1 - y / (KEY_H - BAND)) - slant / 2
        for x in range(KEY_W):
            at = x - lean
            k = min(len(shots) - 1, max(0, int(at // slice_w)))
            if k > 0 and at - k * slice_w < 2:
                out[x, y] = WHITE                       # a white cut between two hours
                continue
            sx = min(V - 1, max(0, int(at - k * slice_w + starts[k])))
            out[x, y] = shots[k].getpixel((sx, y + 30))
    # The beach steps back behind the name, as it does on the title.
    veil = Image.new('RGBA', (KEY_W, title.height + 18), (0, 0, 0, 0))
    vd = ImageDraw.Draw(veil)
    for y in range(veil.height):
        vd.line((0, y, KEY_W, y), fill=(24, 12, 52, int(150 * min(1, (veil.height - y) / 22))))
    art.alpha_composite(veil)
    art.alpha_composite(title, ((KEY_W - title.width) // 2, 6))
    text(art, KEY_W // 2, KEY_H - BAND + 6, PAGE_WORDS[lang][0], (255, 210, 58, 255), 'arcade', center=True, tall=True)
    tail = '' if lang == 'en' else '-' + lang
    art.resize((KEY_W * KEY_SCALE, KEY_H * KEY_SCALE), Image.NEAREST).convert('RGB').save(os.path.join(SHARE, f'key-art{tail}.png'))
    return art


# ------------------------------------------------------------------ the page's icons
APP = 64


def app_icon():
    """
    The app's icon, 64 pixels square: Adorninho on the beach at midday with as many coconuts in his
    arms as fit in the square, and one more on its way down. Sky, sea and sand are the game's own,
    drawn close so that all three are behind him.
    """
    def layer(part):
        return Image.open(os.path.join(SCENERY, f'midday-{part}.png')).convert('RGBA')

    left = 96
    sky, sea, sand = layer('sky'), layer('sea'), layer('sand')
    icon = Image.new('RGBA', (APP, APP))
    icon.alpha_composite(sky.crop((left, sky.height - 26, left + APP, sky.height)), (0, 0))
    for y in range(14):
        row = int(y * (sea.height - 14) / 14)
        icon.alpha_composite(sea.crop((left, row, left + APP, row + 1)), (0, 26 + y))
    icon.alpha_composite(sand.crop((left, sand.height - 24, left + APP, sand.height)), (0, 40))
    # The tallest tower that leaves a little sky over it.
    for n in range(7, 0, -1):
        hero = pose('adorninho', f'walk-{n}', 2)
        x0, y0, x1, y1 = hero.getbbox()
        if y1 - y0 <= APP - 6:
            break
    d = ImageDraw.Draw(icon)
    d.ellipse((20, 57, 44, 61), fill=(150, 110, 70, 255))
    icon.alpha_composite(hero, ((APP - (x1 - x0)) // 2 - x0 - 4, APP - 4 - y1))
    icon.alpha_composite(nut('green', 3), (47, 7))
    return icon


def favicon():
    """A green coconut at twice its size on the sky of midday, 32 pixels square: what a browser tab has room for."""
    sky = Image.open(os.path.join(SCENERY, 'midday-sky.png')).convert('RGBA')
    icon = sky.crop((100, 40, 132, 72))
    coconut = twice(nut('green', 1))
    icon.alpha_composite(coconut, ((32 - coconut.width) // 2, (32 - coconut.height) // 2))
    return icon


def icons():
    public = os.path.join(ROOT, 'public')
    app = app_icon()
    favicon().save(os.path.join(public, 'favicon.png'))
    for name, side in (('apple-touch-icon', 180), ('icon-192', 192), ('icon-512', 512)):
        app.resize((side, side), Image.NEAREST).convert('RGB').save(os.path.join(public, f'{name}.png'))
    return app


if __name__ == '__main__':
    assert set(ORDER) == set(PICTURES) == set(KINDS)
    os.makedirs(SHARE, exist_ok=True)
    titles = {lang: logo(lang) for lang in TITLES}
    for lang, im in titles.items():
        im.save(os.path.join(SCENERY, 'title-logo.png' if lang == 'en' else f'title-logo-{lang}.png'))
    stories = {'story-1': story_1(), 'story-2': story_2(), 'story-3': story_3(), 'story-4': story_4(), 'story-5': story_5(), 'story-over': story_over()}
    for name, im in stories.items():
        im.save(os.path.join(SCENERY, f'{name}.png'))
    photos = {hour: photo(hour) for hour in BS.HOURS}
    for hour, s in photos.items():
        s.cut().save(os.path.join(SHARE, f'photo-{hour}.png'))
    thing('coco-green-0').save(os.path.join(SHARE, 'coconut.png'))
    app = icons()
    stickers = sticker_sheet()
    arts = {}
    for lang in TITLES:
        arts[lang] = key_art(lang, titles[lang], [photos[h].im for h in ('midday', 'sunset', 'night')])
        for name in ORDER:
            sticker_page(name, lang, titles[lang])
    print('titles', {k: v.size for k, v in titles.items()}, '| story', len(stories), '| photos', len(photos), '| stickers', stickers.size)
    if '--preview' in sys.argv:
        tiles = list(stories.values()) + [s.cut() for s in photos.values()]
        sheet = Image.new('RGB', (V * 4, 176 * 3 + KEY_H + 80 + SIDE * 4 * 2), (40, 40, 60))
        for i, im in enumerate(tiles):
            sheet.paste(im, ((i % 4) * V, (i // 4) * 176))
        sheet.paste(arts['en'].convert('RGB'), (0, 176 * 3))
        sheet.paste(arts['fr'].convert('RGB'), (KEY_W, 176 * 3))
        x = 0
        for lang, im in titles.items():
            sheet.paste(im, (x, 176 * 3 + KEY_H), im)
            x += im.width + 10
        big = stickers.resize((stickers.width * 2, stickers.height * 2), Image.NEAREST)
        sheet.paste(big, (0, 176 * 3 + KEY_H + 80), big)
        sheet.save(os.path.join(HERE, '.cache', 'extras-preview.png'))
