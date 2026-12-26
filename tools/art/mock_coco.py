"""Mock screens of the coconut game, for approving the art before the game is written.

    python3 tools/art/mock_coco.py <out dir>

Each screen is the 240 by 240 play view, put together from the game's own painters: the beach
of the escape game's last act (beach.py) in its three lights, the two palms, the crate, the
coconuts and Adorninho's frames (coco_anims.py).
"""
import math
import os
import sys

from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import adorninho as A  # noqa: E402
import beach  # noqa: E402
import coco_anims as CA  # noqa: E402
import coco_things as T  # noqa: E402
import hero  # noqa: E402
from paint import C, Painter, outline, pixels, text, text_width, ROOT  # noqa: E402

V = 240
GROUND = beach.GROUND
LEFT_PALM, RIGHT_PALM = 12, 229          # where the two trunks stand
CRATE_X = 180                            # the crate's left edge
LOB = os.path.join(ROOT, 'node_modules', '@fontsource', 'lobster', 'files', 'lobster-latin-400-normal.woff')

_beaches = {}


def the_beach(mood):
    if mood not in _beaches:
        _beaches[mood] = beach.Beach(mood, palms=False)
    return _beaches[mood]


_palms = {}


def palm(seed, h, lean, sway, drop, nuts):
    key = (seed, h, lean, round(sway, 2), drop, nuts)
    if key not in _palms:
        _palms[key] = T.palm(seed, h, lean, sway=sway, drop=drop, nuts=nuts)
    return _palms[key]


def light(im, mood, k=1.0):
    """A sprite painted for noon, in the light of another hour."""
    if mood == 'noon':
        return im
    return beach.grade(im, mood)


# A quieter beach than the one he ran along: here the eye has to follow what is falling.
beach.DENSITY = {'noon': 0.3, 'sunset': 0.0, 'dusk': 0.12}


class Screen:
    def __init__(self, mood='noon', cam=1460, t=2.0, wind=0.0, drop=(-1, -1), nuts=(5, 5), veil=0.0):
        self.mood = mood
        b = the_beach(mood)
        self.im = b.view(cam, t)
        self.wind = wind
        self.veil = veil
        # the two palms, behind everything that is in play
        for foot_x, lean, seed, d, n in ((LEFT_PALM, 30, 1, drop[0], nuts[0]), (RIGHT_PALM, -32, 2, drop[1], nuts[1])):
            p, foot, top = palm(seed, 198, lean, wind, d, n)
            self.im.alpha_composite(light(p, mood), (foot_x - foot[0], GROUND - 2 - foot[1]))
        if veil:        # the title: the beach steps back behind the name and the menu
            self.im = Image.blend(self.im, Image.new('RGBA', self.im.size, (30, 18, 70, 255)), veil)

    def trail(self, a, b, lift=18, n=7):
        """The way a thrown coconut went: a few dots along its arc."""
        d = ImageDraw.Draw(self.im, 'RGBA')
        for k in range(1, n):
            t = k / n
            x = a[0] + (b[0] - a[0]) * t
            y = a[1] + (b[1] - a[1]) * t - math.sin(t * math.pi) * lift * 0.3
            d.rectangle([int(x), int(y), int(x) + 1, int(y) + 1], fill=(255, 255, 255, int(70 + 150 * t)))

    def put(self, im, x, y, anchor='c', lit=True):
        """x, y is the centre of the sprite, or with anchor 'b' the middle of its foot."""
        im = light(im, self.mood) if lit else im
        px = int(round(x - im.width / 2))
        py = int(round(y - im.height)) if anchor == 'b' else int(round(y - im.height / 2))
        self.im.alpha_composite(im, (px, py))

    def shadow(self, x, w=12, y=None):
        self.put(T.shadow(w), x, (y or GROUND) + 1, lit=False)

    def hero(self, pose, x, flip=False, outfit='aloha', shadow=True):
        im = hero.frames([(outfit, pose)])[0]
        if flip:
            im = im.transpose(Image.FLIP_LEFT_RIGHT)
        if shadow:
            self.shadow(x, 18)
        self.im.alpha_composite(light(im, self.mood), (int(round(x)) - A.W // 2, GROUND - A.FEET_ROW))

    def crate(self, n, kinds=None, x=CRATE_X, count=True, full=T.FULL):
        im, top = T.crate(n, kinds=kinds)
        y = GROUND + 3 - T.CRATE_H
        self.put(T.shadow(T.CRATE_W + 4), x + T.CRATE_W / 2, GROUND + 3, lit=False)
        self.im.alpha_composite(light(im, self.mood), (x, y - top))
        if count:
            self.popup('%d/%d' % (n, full), x + T.CRATE_W // 2, GROUND + 6, (255, 255, 255, 255), 'tiny')
        return x, y

    def falling(self, x, y, kind='green', f=0, land=None, mark=False):
        """A coconut in the air, and its shadow where it will come down."""
        if land is not None:
            self.shadow(land, int(5 + 8 * max(0.0, min(1.0, y / 190.0))))
        self.put(T.coconut(kind, f), x, y)
        if mark:
            self.put(T.target(), x, y, lit=False)

    def label(self, s, x, y, font='arcade', col=(255, 255, 255, 255), shadow=(40, 20, 60, 255), scale=1):
        text(self.im, x, y, s, col, font, shadow=shadow, center=True, scale=scale, tall=True)

    def popup(self, s, x, y, col=(255, 232, 90, 255), font='arcade'):
        w = text_width(s, font)
        d = Image.new('RGBA', (w + 4, 12), (0, 0, 0, 0))
        text(d, 2, 2, s, col, font)
        self.im.alpha_composite(outline(d, 0.0), (int(x - w / 2 - 2), int(y)))

    def gusts(self):
        for x, y in ((70, 60), (150, 96), (96, 132)):
            g = T.gust()
            self.put(g if self.wind > 0 else g.transpose(Image.FLIP_LEFT_RIGHT), x, y, lit=False)
        for k, (x, y) in enumerate(((60, 78), (128, 50), (170, 120), (100, 150))):
            self.put(T.leaf(k), x, y)

    def banner(self, title, sub=None):
        """The board that comes down between two levels."""
        d = ImageDraw.Draw(self.im, 'RGBA')
        d.rectangle([0, 64, V, 64 + (40 if sub else 26)], fill=(24, 14, 52, 215))
        d.rectangle([0, 64, V, 64], fill=(255, 210, 58, 255))
        d.rectangle([0, 64 + (40 if sub else 26), V, 64 + (40 if sub else 26)], fill=(255, 210, 58, 255))
        self.label(title, V // 2, 72, 'arcade', (255, 232, 90, 255), scale=1)
        if sub:
            self.label(sub, V // 2, 88, 'arcade', (255, 255, 255, 255))

    def chips(self, items):
        """The strip at the foot of the view that says what the buttons do now, as the escape game's title has it."""
        d = ImageDraw.Draw(self.im, 'RGBA')
        d.rectangle([0, V - 13, V, V], fill=(16, 10, 36, 200))
        cols = {'b': (58, 120, 232, 255), 'y': (250, 200, 40, 255), 'g': (52, 176, 88, 255)}
        total = sum(len(keys) * 7 + 3 + text_width(word, 'arcade') + 12 for keys, word in items) - 12
        x = (V - total) // 2
        for keys, word in items:
            for k in keys:
                d.rectangle([x, V - 10, x + 5, V - 5], fill=cols[k])
                x += 7
            x += 3
            text(self.im, x, V - 11, word, (255, 255, 255, 255), 'arcade', tall=True)
            x += text_width(word, 'arcade') + 12

    def out(self):
        return self.im.convert('RGB')


# ------------------------------------------------------------------ the title's lettering
TITLES = {
    'en': ("Adorninho's", 'COCONUT GAME', 'under'),
    'pt': ('Adorninho', 'E O JOGO DO COCO', 'under'),
    'fr': ('Adorninho', 'ET LE JEU DE COCO', 'under'),
}


def logo(lang='en', two=True):
    """The name in the escape game's fat script, the rest of it in small capitals, and a 2 on a coconut."""
    txt, word, where = TITLES[lang]
    S = 4
    f = ImageFont.truetype(LOB, 40 * S)
    box = f.getbbox(txt)
    w, h = (box[2] - box[0]) // S + 12, 80
    mask = Image.new('L', (w * S, h * S), 0)
    ImageDraw.Draw(mask).text((6 * S - box[0], 4 * S - box[1]), txt, font=f, fill=255)
    P = Painter(w, h)
    P.grad(0, 2, w, 46, [(0, C('#fffbd0')), (0.45, C('#ffd23a')), (0.8, C('#ff7a2a')), (1, C('#e2386a'))], mask=mask)
    letters = pixels(P, colors=16)
    fat = outline(outline(letters, 0.0), 0.0).copy()
    a = fat.load()
    for y in range(fat.height):
        for x in range(fat.width):
            if a[x, y][3] and not letters.getpixel((x, y))[3]:
                a[x, y] = (58, 16, 56, 255)
    out = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    sh = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    sh.paste((30, 8, 40, 150), (0, 0), fat.getchannel('A'))
    out.alpha_composite(sh, (2, 3))
    out.alpha_composite(fat)
    room = w - (34 if two else 0)
    step = min(12, (room - 2) // len(word))
    dashes = room - len(word) * step >= 30          # a long name takes the whole line, and goes without its dashes
    x = room // 2 - (len(word) * step) // 2 + (step - 8) // 2
    top = 56
    for i, ch in enumerate(word):
        text(out, x + i * step, top, ch, (255, 255, 255, 255), 'arcade', shadow=(58, 16, 56, 255), tall=True)
    d = ImageDraw.Draw(out)
    for sx in (x - 12, x + len(word) * step - (step - 8) + 8) if dashes else ():
        d.rectangle([sx - (8 if sx < x else 0), top + 3, sx + (0 if sx < x else 8), top + 4], fill=(255, 210, 58, 255))
    if two:     # the 2: a big coconut with the number on it
        big = Painter(30, 30)
        big.gell((2, 2, 28, 29), [(0, C('#c4ec6c')), (0.5, C('#4cac3c')), (1, C('#1f6e2e'))])
        big.ell((6, 5, 17, 13), C('#ecfbb0', 200))
        big.ell((11, 0.6, 19, 5.6), C('#7a5424'))
        c = outline(outline(pixels(big, colors=10), 0.0), 0.0).copy()
        px = c.load()
        for yy in range(c.height):
            for xx in range(c.width):
                if px[xx, yy][3] and px[xx, yy][:3] == (0, 0, 0):
                    px[xx, yy] = (58, 16, 56, 255)
        f2 = ImageFont.truetype(LOB, 26 * S)
        m2 = Image.new('L', (30 * S, 30 * S), 0)
        b2 = f2.getbbox('2')
        ImageDraw.Draw(m2).text((15 * S - (b2[0] + b2[2]) / 2, 16.5 * S - (b2[1] + b2[3]) / 2), '2', font=f2, fill=255)
        N = Painter(30, 30)
        N.fill(m2, C('#fffbe0'))
        n = outline(pixels(N, colors=4), 0.0).copy()
        px = n.load()
        for yy in range(n.height):
            for xx in range(n.width):
                if px[xx, yy][3] and px[xx, yy][:3] == (0, 0, 0):
                    px[xx, yy] = (58, 16, 56, 255)
        c.alpha_composite(n)
        out.alpha_composite(c, (w - 32, 46))
    return out


def menu(im, items, sel=0, x0=62, y0=112, w=116, foot='adorninho.com'):
    """The title's menu, as the escape game draws it."""
    d = ImageDraw.Draw(im, 'RGBA')
    h = len(items) * 12 + 26
    d.rectangle([x0, y0, x0 + w, y0 + h], fill=(22, 14, 58, 222))
    d.rectangle([x0, y0, x0 + w, y0 + h], outline=(126, 104, 232, 255))
    for i, s in enumerate(items):
        y = y0 + 8 + i * 12
        col = (255, 226, 80, 255) if i == sel else (255, 255, 255, 255)
        if i == sel:
            text(im, x0 + 8, y, '>', (255, 226, 80, 255), 'arcade')
        text(im, x0 + 20, y, s, col, 'arcade', tall=True)
    text(im, x0 + w // 2, y0 + h - 11, foot, (190, 180, 255, 255), 'tiny', center=True)


# ------------------------------------------------------------------ the screens
def shot_play_noon():
    """Level 1, midday: three in his arms, one coming down, a few in the crate."""
    s = Screen('noon', drop=(-1, 3))
    s.crate(5)
    s.falling(118, 92, f=3, land=126, mark=True)
    s.falling(196, 44, f=6)
    s.hero(CA.walk(3, 3), 86)
    return s.out()


def shot_throw_sunset():
    """Sunset: he has just thrown one at a coconut that was going to land far from him. A gull is on its way for another."""
    s = Screen('sunset', nuts=(4, 5))
    s.crate(12)
    s.put(T.gull(0), 196, 84)
    s.falling(152, 112, f=2, land=158, mark=True)
    s.trail((104, 150), (74, 104))
    s.put(T.bonk(), 71, 100, lit=False)
    s.falling(65, 95, f=5)
    s.falling(77, 106, f=1)
    s.popup('+25', 72, 80)
    s.falling(30, 150, 'gold', f=1, land=34)
    for k, (dx, dy) in enumerate(((-9, -10), (9, -6), (-4, 9))):
        s.put(T.sparkle(k), 30 + dx, 150 + dy, lit=False)
    s.hero(CA.throw(1, 4), 118, flip=True)
    return s.out()


def shot_full_dusk():
    """Last light: seven in his arms, braking at the crate, the wind up, a crab leaving with one and the boy after another."""
    s = Screen('dusk', cam=1900, wind=1.0, drop=(2, -1), nuts=(5, 3))
    s.gusts()
    s.crate(15, kinds={7: 'gold'})
    s.put(T.crab(1, True), 164, GROUND + 4, anchor='b')
    s.falling(104, 86, 'dry', f=2, land=112)
    s.falling(76, 122, 'ice', land=84)
    s.hero(CA.rival(5), 56, outfit='aloha')
    s.put(T.basket(2), 68, GROUND - 22)
    s.hero(CA.brake(7), 130)
    s.popup('7/7', 146, 122, (255, 120, 90, 255))
    return s.out()


def shot_clear():
    """The crate is full: Seu Zé wheels it off to the kiosk and leaves an empty one."""
    s = Screen('noon', nuts=(3, 2))
    s.crate(0, count=False)
    im, top = T.crate(21)
    tilted = im.rotate(-12, resample=Image.NEAREST, expand=True)
    s.put(T.shadow(60), 120, GROUND + 2, lit=False)
    s.im.alpha_composite(tilted, (120 - tilted.width // 2 + 14, GROUND - tilted.height + 6))
    s.put(T.trolley(), 100, GROUND + 2, anchor='b')
    s.hero(CA.vendor(2), 78, outfit='aloha')
    s.hero(CA.cheer(3), 40)
    s.banner('LEVEL 3 CLEAR!', 'BONUS  +3000')
    return s.out()


def shot_title(lang='en'):
    s = Screen('noon', nuts=(5, 5), veil=0.42)
    s.crate(21, kinds={4: 'gold'}, count=False)
    s.falling(52, 126, f=2)
    s.hero(CA.stand(0, 5), 34)
    lg = logo(lang)
    s.im.alpha_composite(lg, ((V - lg.width) // 2, 14))
    words = {'en': ['PLAY', 'TIPS', 'BEST RUNS', 'ALBUM 0/20', 'SHARE'], 'pt': ['JOGAR', 'DICAS', 'RECORDES', 'ÁLBUM 0/20', 'COMPARTILHAR'],
             'fr': ['JOUER', 'ASTUCES', 'RECORDS', 'ALBUM 0/20', 'PARTAGER']}[lang]
    menu(s.im, words, x0=66, y0=106, w=122 if lang == 'pt' else 108)
    s.chips([('bg', {'en': 'CHOOSE', 'pt': 'ESCOLHER', 'fr': 'CHOISIR'}[lang]), ('y', 'OK')])
    return s.out()


def _board(rows, cols=16, cw=64, ch=80, bg=(46, 124, 150, 255)):
    """Rows of (label, [images]) on one board, labelled, for looking at."""
    H = sum(ch + 16 for _ in rows) + 4
    S = Image.new('RGBA', (cols * cw, H), bg)
    y = 2
    for label, ims in rows:
        ImageDraw.Draw(S).rectangle([0, y, S.width, y + 12], fill=(24, 78, 100, 255))
        text(S, 4, y + 3, label, (255, 255, 255, 255), 'arcade')
        y += 4
        x = 0
        for im in ims:
            if im is None:
                x += cw
                continue
            S.alpha_composite(im, (x + (cw - im.width) // 2 if im.width <= cw else x, y + 12 + ch - im.height))
            x += max(cw, im.width + 4)
        y += ch + 12
    return S


def sheet_hero():
    """Adorninho's frames, a row to an animation."""
    def fr(poses, flip=False, outfit='aloha'):
        ims = hero.frames([(outfit, p) for p in poses])
        return [im.transpose(Image.FLIP_LEFT_RIGHT) for im in ims] if flip else ims
    rows = [
        ('THE STACK IN HIS ARMS, NONE TO SEVEN  /  THE TURN, ROUND BY THE FRONT', fr([CA.stand(0, n) for n in range(8)]) + fr([CA.turn(i) for i in range(4)]) + fr([CA.turn(i) for i in (2, 1, 0)], True)),
        ('THE WALK: 16 FRAMES, SHOULDERS SWINGING', fr([CA.walk(i / 2, 0) for i in range(16)])),
        ('THE WALK WITH FOUR: SHORTER STEPS, LEANING BACK', fr([CA.walk(i / 2, 4) for i in range(16)])),
        ('THE WALK WITH SEVEN: SLOW, TEETH GRITTED, THE STACK SWAYING', fr([CA.walk(i / 2, 7) for i in range(16)])),
        ('THE CATCH  /  ONE MORE ON THE STACK  /  ONE TOO MANY  /  THE THROW  /  UNLOADING AT THE CRATE', fr([CA.reach_up(i) for i in range(3)] + [CA.plop(4)] + [CA.full(i) for i in range(2)]
         + [CA.throw(i, 4) for i in range(3)] + [CA.throw(i, 1) for i in range(3)] + [CA.tip(i, 5) for i in range(3)])),
        ('THE BRAKE  /  THE FIRST STEP  /  THE DIVE  /  A BUMP  /  LEVEL CLEAR  /  OUT OF CHANCES', fr([CA.brake(0), CA.brake(6), CA.push(0), CA.push(5)] + [CA.dive(i) for i in range(3)] + [CA.bump(i) for i in range(2)]
         + [CA.cheer(i) for i in range(6)] + [CA.sunk()])),
        ('SEU ZE, WHO TAKES THE FULL CRATE AWAY  /  THE BOY WITH THE BASKET', fr([CA.vendor(i) for i in (0, 2, 4, 6)] + [CA.vendor(0, False)]) + [None] + fr([CA.rival(i) for i in (0, 2, 4, 6)])),
    ]
    return _board(rows)


def sheet_things():
    """Everything else that is in play."""
    def row(ims, gap=4):
        w = sum(i.width + gap for i in ims)
        h = max(i.height for i in ims)
        S = Image.new('RGBA', (w, h), (0, 0, 0, 0))
        x = 0
        for i in ims:
            S.alpha_composite(i, (x, h - i.height))
            x += i.width + gap
        return S
    nuts = row([T.coconut('green', f) for f in range(8)] + [T.coconut(k, 0) for k in ('gold', 'dry', 'ice')] + [T.crack(f) for f in range(3)] + [T.bonk(), T.target()], 5)
    crates = row([T.crate(n, kinds={4: 'gold'} if n > 6 else None)[0] for n in (0, 2, 5, 9, 14, 18, 21)], 8)
    beasts = row([T.gull(f) for f in range(3)] + [T.gull(1, True)] + [T.crab(f) for f in range(2)] + [T.crab(f, True) for f in range(2)] + [T.basket(2), T.trolley(), T.gust(), T.stars(0), T.heart(), T.heart(False)], 8)
    rows = [('COCONUTS: GREEN TURNING AS IT FALLS, GOLD, DRY, COLD  /  ON THE SAND  /  A HIT IN MID AIR  /  THE TARGET', [nuts]),
            ('THE CRATE FILLING UP: 0, 2, 5, 9, 14, 18 AND 21, ONE COCONUT AT A TIME IN THE GAME', [crates]),
            ('THE GULL  /  THE CRAB  /  THE BASKET  /  THE HAND TRUCK  /  THE WIND', [beasts])]
    W = max(max(r[1][0].width, text_width(r[0], 'tiny')) for r in rows) + 12
    H = sum(r[1][0].height + 26 for r in rows) + 4
    S = Image.new('RGBA', (W, H), (120, 190, 228, 255))
    y = 2
    for label, (im,) in rows:
        ImageDraw.Draw(S).rectangle([0, y, W, y + 11], fill=(52, 110, 160, 255))
        text(S, 4, y + 3, label, (255, 255, 255, 255), 'tiny')
        S.alpha_composite(im, (6, y + 18))
        y += im.height + 26
    return S


SHOTS = {
    'play-noon': shot_play_noon,
    'throw-sunset': shot_throw_sunset,
    'full-dusk': shot_full_dusk,
    'clear': shot_clear,
    'title': shot_title,
    'title-pt': lambda: shot_title('pt'),
}


if __name__ == '__main__':
    out = sys.argv[1]
    os.makedirs(out, exist_ok=True)
    for name in sys.argv[2:] or SHOTS:
        im = SHOTS[name]()
        im.save(os.path.join(out, name + '.png'))
        im.resize((V * 3, V * 3), Image.NEAREST).save(os.path.join(out, name + '@3x.png'))
        print(name)
    if len(sys.argv) < 3:
        for name, fn in (('sheet-adorninho', sheet_hero), ('sheet-things', sheet_things)):
            im = fn()
            im.resize((im.width * 2, im.height * 2), Image.NEAREST).convert('RGB').save(os.path.join(out, name + '.png'))
            print(name, im.size)
