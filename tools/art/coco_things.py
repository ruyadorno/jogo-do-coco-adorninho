"""What the coconut game has on its beach besides Adorninho: the coconuts, the crate that fills
up, the two palms they fall from, and the animals that want them too.

Everything is painted the way the escape game paints its props (paint.py): at four times the
size, then down to game pixels and a small palette, with a dark line round whatever is in play.
"""
import math
import random

from PIL import Image

from paint import C, Painter, mix, outline, pixels, pop, text, text_width

INK = (26, 16, 36)

# ------------------------------------------------------------------ coconuts
KINDS = {
    # body gradient (light, mid, dark), glint, cap
    'green': (('#c4ec6c', '#4cac3c', '#1f6e2e'), '#ecfbb0', '#7a5424'),
    'gold': (('#fff6a8', '#f4b81e', '#b07408'), '#ffffff', '#8a5a08'),
    'dry': (('#c89858', '#8a5a2c', '#4a2c16'), '#e8c890', '#3a2414'),
    'ice': (('#d8f4c0', '#6cc46c', '#2c8a4c'), '#ffffff', '#7a5424'),
}
SPIN = 8


def coconut(kind='green', f=0, r=4.4, line=True):
    """A coconut on its way down, turning: f is one of SPIN frames. Gold is worth more; dry is heavy and brown;
    ice is a cold one with a straw in it, and gives a chance back."""
    (hi, mid, lo), glint, cap = KINDS[kind]
    S = 13
    P = Painter(S, S + (4 if kind == 'ice' else 0))
    oy = 4 if kind == 'ice' else 0
    cx, cy = S / 2, S / 2 + oy
    P.gell((cx - r, cy - r * 1.05, cx + r, cy + r * 1.05), [(0, C(hi)), (0.5, C(mid)), (1, C(lo))])
    P.ell((cx - r * 0.62, cy - r * 0.8, cx + r * 0.1, cy - r * 0.18), C(glint, 210))
    P.ell((cx + r * 0.1, cy + r * 0.3, cx + r * 0.8, cy + r * 0.86), C(lo, 120))
    a = -math.pi / 2 + (0 if kind == 'ice' else f * 2 * math.pi / SPIN)
    kx, ky = cx + math.cos(a) * r * 0.74, cy + math.sin(a) * r * 0.78
    if kind == 'dry':
        for k in range(5):          # the husk's fibres
            t = a + k * 1.26
            P.line([(cx + math.cos(t) * r * 0.2, cy + math.sin(t) * r * 0.2), (cx + math.cos(t) * r * 0.86, cy + math.sin(t) * r * 0.9)], C('#5c3a1e', 170), 0.6)
    P.ell((kx - 1.7, ky - 1.5, kx + 1.7, ky + 1.5), C(cap))
    P.ell((kx - 0.9, ky - 1.0, kx + 0.5, ky + 0.2), mix(cap, '#ffffff', 0.35))
    if kind == 'ice':
        P.ell((cx - 2.2, cy - r - 0.6, cx + 2.2, cy - r + 1.8), C('#fff8e0'))
        P.line([(cx + 0.6, cy - r + 0.4), (cx + 3.4, cy - r - 4.6)], C('#ff4a6a'), 1.0)
        P.line([(cx + 3.4, cy - r - 4.6), (cx + 5.4, cy - r - 4.2)], C('#ff4a6a'), 1.0)
    im = pixels(P, colors=10)
    return pop(im) if line else im


def sparkle(f=0):
    """What a gold coconut leaves behind it."""
    P = Painter(7, 7)
    s = [3.2, 2.2, 1.2][f % 3]
    P.poly([(3.5, 3.5 - s), (4.1, 3.5), (3.5, 3.5 + s), (2.9, 3.5)], C('#fff8c0'))
    P.poly([(3.5 - s, 3.5), (3.5, 2.9), (3.5 + s, 3.5), (3.5, 4.1)], C('#fff8c0'))
    return pixels(P, colors=3)


def crack(f=0):
    """A coconut that reached the sand: it splits, the water goes everywhere, and the halves lie there. Anchor: bottom centre."""
    P = Painter(30, 18)
    spread = [2.0, 5.0, 6.5][f]
    for sg in (-1, 1):
        x = 15 + sg * spread
        tilt = sg * [0.2, 0.7, 1.0][f]
        P.gell((x - 4.4, 9.4, x + 4.4, 17.6), [(0, C('#4cac3c')), (1, C('#1f6e2e'))])
        P.ell((x - 3.4 + tilt, 9.0, x + 3.4 + tilt, 14.2), C('#fffbe8'))
        P.ell((x - 2.2 + tilt, 9.8, x + 2.2 + tilt, 13.0), C('#e8e0c0'))
    if f < 2:
        r = random.Random(3)
        for k in range(9 if f == 0 else 12):
            a = -math.pi * r.uniform(0.12, 0.88)
            d = r.uniform(3, 7) * (1 if f == 0 else 1.7)
            x, y = 15 + math.cos(a) * d, 12 + math.sin(a) * d * 1.1
            P.ell((x - 0.9, y - 0.9, x + 0.9, y + 0.9), C('#e8fbff' if k % 2 else '#a8ecf4'))
    for sg in (-1, 1):          # sand thrown up at the sides
        if f < 2:
            x = 15 + sg * (8 + f * 4)
            P.ell((x - 2.4, 14.4 - f, x + 2.4, 17.6), C('#fff0c4', 220 - f * 80))
    return pop(pixels(P, colors=12))


def shadow(w=10):
    """Where a falling coconut will land. It grows as the coconut comes down."""
    P = Painter(w + 2, 4)
    P.ell((1, 0.6, w + 1, 3.4), C('#8a6040', 150))
    return pixels(P, colors=3, hard=False, alpha_steps=4)


def target():
    """The mark on whatever a throw would hit."""
    im = Image.new('RGBA', (17, 17), (0, 0, 0, 0))
    px = im.load()
    for k in range(4):
        for a, b in ((0, 1), (1, 0)):
            for sx, sy in ((1, 1), (1, -1), (-1, 1), (-1, -1)):
                x = 8 + sx * (8 - (k if a else 0))
                y = 8 + sy * (8 - (k if b else 0))
                px[x, y] = (255, 255, 255, 255)
    return outline(im, 0.0)


# ------------------------------------------------------------------ the crate
CRATE_W, CRATE_H = 56, 21
ROWS = (6, 5, 4, 3, 2, 1)
FULL = sum(ROWS)        # 21 coconuts: three armfuls of seven


def crate_slots():
    """Centre of every coconut in the crate, in the order they pile up, measured from the crate's top left corner."""
    out = []
    for row, n in enumerate(ROWS):
        y = 2.5 - row * 6.9
        for k in range(n):
            out.append((CRATE_W / 2 + (k - (n - 1) / 2) * 8.2, y))
    return out


def crate_back():
    """The far side and the inside of the crate: what is seen behind the coconuts."""
    P = Painter(CRATE_W, CRATE_H)
    P.grr((3, 0, CRATE_W - 3, 8), 0.6, [(0, C('#6a4424')), (1, C('#3a2412'))])
    for x in (3, CRATE_W - 5.4):
        P.grad(x, 0, x + 2.4, 8, [(0, C('#b88a4c')), (1, C('#8f6234'))])
    return pixels(P, colors=6)


def crate_front(word='COCO'):
    """The near side: two slats, low enough to show what is inside, with what it holds stencilled on: ÁGUA DE in small
    letters on the upper slat, which is no taller than they need, and COCO under it with the flag."""
    P = Painter(CRATE_W, CRATE_H)
    P.rect(2, 5, CRATE_W - 2, CRATE_H - 2, C('#3a2412'))          # the dark between the slats
    for y0, y1 in ((4.6, 10.6), (11.6, CRATE_H - 1.6)):
        P.grr((1, y0, CRATE_W - 1, y1), 0.7, [(0, C('#f4d898')), (0.2, C('#dcb470')), (0.85, C('#b88a4c')), (1, C('#8f6234'))])
        r = random.Random(int(y0 * 10))
        for _ in range(5):          # the grain
            x = r.uniform(4, CRATE_W - 12)
            yy = y0 + r.uniform(1.2, y1 - y0 - 1.6)
            P.rect(x, yy, x + r.uniform(4, 9), yy + 0.5, C('#8f6234', 130))
    for x in (1, CRATE_W - 5):      # the corner posts, and their nails
        P.grr((x, 3.6, x + 4, CRATE_H - 1), 0.6, [(0, C('#fbe4a8')), (0.3, C('#c89858')), (1, C('#7a5028'))], horizontal=True)
        for y in (8.8, CRATE_H - 4):
            P.ell((x + 1.3, y - 0.7, x + 2.7, y + 0.7), C('#4a3020'))
    im = pop(pixels(P, colors=14))
    ink = (112, 48, 30, 255)
    left = 22 - text_width(word, 'arcade') // 2
    text(im, left, 6, 'AGUA DE', ink, 'tiny')
    # The acute of ÁGUA, by hand: the small font's own stands too high for the slat.
    for x, y in ((left + 4, 4), (left + 3, 5)):
        im.putpixel((x, y), ink)
    text(im, left, 12, word, ink, 'arcade')
    im.alpha_composite(flag(), (40, 12))
    return im


def flag():
    """The small flag painted on the crate, as on the crate of 2006: green, the yellow lozenge and the blue of the sky."""
    im = Image.new('RGBA', (10, 7), (0, 0, 0, 0))
    rows = ('GGGGGGGGGG', 'GGGGYYGGGG', 'GGYYBBYYGG', 'GYYBBBBYYG', 'GGYYBBYYGG', 'GGGGYYGGGG', 'GGGGGGGGGG')
    col = {'G': (30, 150, 70, 255), 'Y': (255, 216, 40, 255), 'B': (36, 70, 170, 255)}
    px = im.load()
    for y, row in enumerate(rows):
        for x, ch in enumerate(row):
            px[x, y] = col[ch]
    return im


def crate(n=0, word='COCO', kinds=None):
    """The crate with n coconuts in it. Returns the picture and where the crate's top left corner is inside it."""
    top = 44
    im = Image.new('RGBA', (CRATE_W, CRATE_H + top), (0, 0, 0, 0))
    im.alpha_composite(crate_back(), (0, top))
    slots = crate_slots()
    order = sorted(range(min(n, FULL)), key=lambda k: (-slots[k][1], slots[k][0]))      # the far rows first
    for k in order:
        x, y = slots[k]
        c = coconut((kinds or {}).get(k, 'green'), (k * 3) % SPIN)
        im.alpha_composite(c, (int(round(x - c.width / 2)), int(round(top + y - c.height / 2))))
    im.alpha_composite(crate_front(word), (0, top))
    return im, top


def trolley(f=0):
    """The hand truck the crate leaves on, upright. Anchor: bottom left."""
    P = Painter(30, 46)
    P.line([(22, 2), (22, 40)], C('#c8343c'), 1.8)
    P.line([(22, 2), (27, 0.8)], C('#c8343c'), 1.8)
    P.line([(27, 0.8), (28.6, 4)], C('#2a2438'), 2.0)
    P.line([(2, 40), (23, 40)], C('#8a94a8'), 1.6)
    for y in (14, 26):
        P.line([(18, y), (22, y)], C('#a0242c'), 1.2)
    a = f * 0.9
    P.ell((17, 36, 27, 46), C('#2a2438'))
    P.ell((19.6, 38.6, 24.4, 43.4), C('#c8d0e0'))
    P.line([(22, 41), (22 + math.cos(a) * 2.6, 41 + math.sin(a) * 2.6)], C('#6a7890'), 0.7)
    return pop(pixels(P, colors=10))


# ------------------------------------------------------------------ the palms
def palm(seed=1, h=196, lean=34, crown=1.0, nuts=5, sway=0.0, drop=-1, part='all'):
    """A coconut palm that leans in over the sand from the edge of the view. Anchor: the foot of the trunk, which is at
    (foot_x, h) in the picture. lean is how far the crown stands in from the foot; sway bends the fronds in the wind;
    drop is the coconut of the bunch that is about to fall (it hangs lower, and the bunch is one short after)."""
    r = random.Random(seed)
    W = 230
    P = Painter(W, h + 4)
    fx = 80 if lean >= 0 else W - 80
    pts = []
    for k in range(13):
        t = k / 12
        pts.append((fx + lean * (t ** 1.7) + sway * 2 * t * t, h + 2 - (h - 34) * t))
    top = pts[-1]
    # the trunk, widest at the foot, in rings. `part` paints the trunk or the crown alone, for a crown that sways by itself.
    for k in range(12 if part != 'crown' else 0):
        (x0, y0), (x1, y1) = pts[k], pts[k + 1]
        w0, w1 = 5.4 - 2.6 * k / 12, 5.4 - 2.6 * (k + 1) / 12
        P.gpoly([(x0 - w0, y0), (x0 + w0, y0), (x1 + w1, y1), (x1 - w1, y1)], [(0, C('#d8b480')), (0.35, C('#a47c50')), (1, C('#5c3c2a'))], horizontal=True)
    for k in range(1, 40 if part != 'crown' else 1):
        t = k / 40
        i = min(int(t * 12), 11)
        f = t * 12 - i
        x, y = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f
        w = 5.4 - 2.6 * t
        P.line([(x - w, y + 0.6), (x, y - 0.4), (x + w, y + 0.8)], C('#4a3024', 200), 0.7)
    P.gell((top[0] - 6.4, top[1] - 5, top[0] + 6.4, top[1] + 6), [(0, C('#a47c50')), (1, C('#4a3024'))])
    dark, midc, lit, rim = '#0f5238', '#1f8a44', '#62c84e', '#c8f47a'
    fronds = [(-172, 62), (-148, 74), (-122, 70), (-98, 58), (-78, 60), (-56, 72), (-32, 74), (-8, 62), (-196, 48), (16, 48),
              (-135, 50), (-45, 50), (-110, 42), (-70, 42)]
    order = [k for k in range(len(fronds)) if k >= 10] + sorted(range(10), key=lambda k: -abs(fronds[k][0] + 90))
    if part == 'trunk':
        order, nuts = [], 0
    for n in order:
        ang, ln = fronds[n]
        ln *= crown
        a = math.radians(ang + r.uniform(-5, 5) + sway * 3)
        rib = []
        for k in range(15):
            t = k / 14
            rib.append((top[0] + math.cos(a) * ln * t + sway * 5 * t * t, top[1] - 2 + math.sin(a) * ln * t * 0.72 + (t ** 2) * ln * 0.62))
        back = n >= 10
        d0, m0, l0 = (mix(dark, '#000000', 0.25), mix(midc, '#000000', 0.2), mix(lit, '#000000', 0.2)) if back else (C(dark), C(midc), C(lit))
        for k in range(1, 15):                      # leaflets hang from the rib, longest in its middle
            x, y = rib[k]
            d = (13.0 * math.sin(k / 14 * math.pi) + 4.0) * crown
            side = 1.6 if math.cos(a) > 0 else -1.6
            P.poly([(x - 2.2, y), (x + 2.2, y), (x + side + sway * 1.5, y + d)], d0)
            P.poly([(x - 3.2, y - 0.5), (x + 0.6, y - 0.5), (x - 1.2 + sway * 1.5, y + d * 0.62)], m0)
        P.line(rib, m0, 2.0)
        P.line([(x, y - 0.8) for x, y in rib], l0 if back else C(rim), 0.9)
    # the bunch under the crown
    spots = [(-7, 9), (5, 10), (-1, 15), (-12, 15), (10, 16), (3, 21)][:nuts]
    im = outline(pixels(P, colors=40), 0.45)
    for k, (dx, dy) in enumerate(spots):
        c = coconut('green', (k * 3) % SPIN, r=4.2)
        if k == drop:
            dy += 4
        im.alpha_composite(c, (int(top[0] + dx - c.width / 2), int(top[1] + dy - c.height / 2)))
    return im, (int(round(fx)), h), (int(round(top[0])), int(round(top[1])))


def leaf(f=0):
    """A bit of frond torn off by the wind."""
    P = Painter(9, 5)
    a = f * 0.8
    P.poly([(0.5, 2.5 + math.sin(a)), (4.5, 0.8), (8.5, 2.5 - math.sin(a)), (4.5, 3.6)], C('#3cae50'))
    P.line([(1, 2.5 + math.sin(a)), (8, 2.5 - math.sin(a))], C('#c8f47a'), 0.6)
    return pixels(P, colors=4)


def gust(w=46):
    """The wind, drawn: three streaks that curl at the end."""
    P = Painter(w, 14)
    for k, (y, ln) in enumerate(((3, w - 10), (7.4, w - 4), (11, w - 16))):
        x0 = (w - ln) / 2 + k * 2
        pts = [(x0 + ln * t / 10, y + math.sin(t / 10 * math.pi) * 1.2) for t in range(11)]
        pts += [(x0 + ln + 1.6, y - 1.4), (x0 + ln + 0.2, y - 2.6), (x0 + ln - 1.6, y - 1.6)]
        P.line(pts, C('#ffffff', 215), 0.9)
    return pixels(P, colors=3, hard=False, alpha_steps=4)


# ------------------------------------------------------------------ who else wants the coconuts
def gull(f=0, carrying=False):
    """A gull that comes in over the sea for a coconut in mid air. Bigger and nearer than the ones in the sky."""
    P = Painter(34, 30)
    by = 12
    P.gell((9, by - 1, 26, by + 6), [(0, C('#ffffff')), (1, C('#c0c8dc'))])
    P.ell((4, by - 2.4, 12.4, by + 4.6), C('#ffffff'))
    P.poly([(4.6, by + 0.4), (0, by + 1.8), (4.6, by + 2.8)], C('#ffb020'))
    P.poly([(2.2, by + 1.6), (0, by + 1.8), (2.4, by + 2.4)], C('#e8303c'))
    P.rect(6.4, by - 0.6, 7.6, by + 0.6, C('#20141c'))
    P.poly([(25, by + 0.6), (33, by - 0.8), (32.4, by + 3.2), (25.4, by + 4)], C('#8a94a8'))
    P.poly([(30, by - 0.4), (33, by - 0.8), (32.4, by + 3.2), (30.4, by + 3.4)], C('#3c3448'))
    wing = [[(11, by), (17, by - 11), (25, by - 9.4), (22, by + 1)], [(11, by + 1), (19, by - 4), (27, by - 1), (22, by + 2.6)], [(11, by + 3), (16, by + 11), (23.6, by + 9.6), (22, by + 3)]][f % 3]
    P.gpoly(wing, [(0, C('#dce2f0')), (1, C('#8a94a8'))])
    tip = wing[1]
    P.poly([tip, wing[2], ((wing[2][0] + tip[0]) / 2 + 1, (wing[2][1] + tip[1]) / 2 + (2 if f % 3 == 0 else -1))], C('#3c3448'))
    if carrying:
        for x in (15, 18.6):
            P.line([(x, by + 5), (x + 0.4, by + 9)], C('#ffb020'), 1.0)
    else:
        P.line([(20, by + 5.4), (24, by + 7)], C('#ffb020'), 1.0)
    im = pop(pixels(P, colors=12))
    if carrying:
        c = coconut('green', 1)
        im.alpha_composite(c, (10, by + 6))
    return im


def crab(f=0, carrying=False):
    """A red crab that comes for the crate. It runs sideways, takes a coconut over its head and makes for the water."""
    P = Painter(26, 26)
    base = 25
    up = 1.0 if f % 2 else 0
    cy = base - 7 - up
    for sg in (-1, 1):
        for k in range(3):
            x = 13 + sg * (4 + k * 2.2)
            P.line([(x, cy + 1.6), (x + sg * (3.0 + ((f + k) % 2) * 1.4), cy + 3.2), (x + sg * 4.2, base)], C('#b02818'), 1.2)
        if carrying:        # claws up, round the coconut
            P.line([(13 + sg * 5.4, cy - 1), (13 + sg * 7.6, cy - 7)], C('#e04428'), 1.7)
            P.ell((13 + sg * 6.4 - 2.4, cy - 11.4, 13 + sg * 6.4 + 2.4, cy - 6.4), C('#ff6a3c'))
        else:
            P.line([(13 + sg * 5.4, cy), (13 + sg * 9.4, cy - 3 + f % 2)], C('#e04428'), 1.7)
            P.ell((13 + sg * 10 - 2.6, cy - 6.6 + f % 2, 13 + sg * 10 + 2.6, cy - 1.4 + f % 2), C('#ff6a3c'))
            P.poly([(13 + sg * 10, cy - 4.4 + f % 2), (13 + sg * 12.8, cy - 6.4 + f % 2), (13 + sg * 12.4, cy - 3.6 + f % 2)], C('#8a1810'))
        P.rect(13 + sg * 2.6 - 0.5, cy - 6.4, 13 + sg * 2.6 + 0.5, cy - 2, C('#b02818'))                     # eyes on stalks
        P.ell((13 + sg * 2.6 - 1.4, cy - 8, 13 + sg * 2.6 + 1.4, cy - 5.2), C('#ffffff'))
        P.ell((13 + sg * 2.6 - 0.2, cy - 7.4, 13 + sg * 2.6 + 1.0, cy - 6.0), C('#20141c'))
    P.gell((6, cy - 4, 20, cy + 4.4), [(0, C('#ff8a5a')), (0.5, C('#e8402c')), (1, C('#a02018'))])
    P.ell((8, cy - 3.2, 13, cy - 0.6), C('#ffb890', 200))
    im = pop(pixels(P, colors=12))
    if carrying:
        c = coconut('green', 2)
        out = Image.new('RGBA', im.size, (0, 0, 0, 0))
        out.alpha_composite(c, (13 - c.width // 2, int(cy - 15)))
        out.alpha_composite(im)
        return out
    return im


def stars(f=0):
    """Round his head when a coconut lands on it."""
    P = Painter(24, 10)
    for k in range(3):
        a = f * 1.1 + k * 2.1
        x, y = 12 + math.cos(a) * 9, 5 + math.sin(a) * 3
        s = 2.2
        P.poly([(x, y - s), (x + 0.7, y - 0.7), (x + s, y), (x + 0.7, y + 0.7), (x, y + s), (x - 0.7, y + 0.7), (x - s, y), (x - 0.7, y - 0.7)], C('#ffe45a'))
    return pop(pixels(P, colors=3))


def bonk():
    """One coconut hits another in mid air."""
    P = Painter(21, 21)
    for k in range(8):
        a = k * math.pi / 4 + 0.2
        P.poly([(10.5 + math.cos(a - 0.3) * 3.6, 10.5 + math.sin(a - 0.3) * 3.6), (10.5 + math.cos(a) * (10 if k % 2 == 0 else 7), 10.5 + math.sin(a) * (10 if k % 2 == 0 else 7)),
                (10.5 + math.cos(a + 0.3) * 3.6, 10.5 + math.sin(a + 0.3) * 3.6)], C('#fff8c0'))
    P.ell((6, 6, 15, 15), C('#ffffff'))
    return outline(pixels(P, colors=4), 0.0) if False else pixels(P, colors=4)


def heart(on=True):
    """A chance, as the escape game draws a life: small, for the corner of the view."""
    P = Painter(9, 8)
    col = ('#ff5a6e', '#c8203c') if on else ('#5a4a6a', '#3a2c4a')
    P.ell((0.6, 0.6, 4.9, 4.9), C(col[0]))
    P.ell((4.1, 0.6, 8.4, 4.9), C(col[0]))
    P.poly([(0.9, 3.6), (8.1, 3.6), (4.5, 7.6)], C(col[0]))
    P.poly([(4.5, 4.4), (8.1, 3.6), (4.5, 7.6)], C(col[1]))
    if on:
        P.rect(1.8, 1.6, 3.0, 2.8, C('#ffd0d8'))
    return pop(pixels(P, colors=4))


def basket(n=0):
    """The rival's basket, with what he has caught so far showing over its rim. Anchor: centre of the rim."""
    P = Painter(20, 22)
    P.gpoly([(2, 10), (18, 10), (16, 21), (4, 21)], [(0, C('#e8c070')), (0.5, C('#c8964a')), (1, C('#8a5c2c'))])
    for y in (13, 16, 19):
        P.rect(3, y, 17, y + 0.7, C('#7a5028', 190))
    for x in (6, 10, 14):
        P.rect(x, 10.6, x + 0.7, 20.6, C('#7a5028', 130))
    P.grr((1, 8.6, 19, 11.4), 1.2, [(0, C('#fbe0a0')), (1, C('#b88440'))])
    im = pop(pixels(P, colors=10))
    out = Image.new('RGBA', im.size, (0, 0, 0, 0))
    for k in range(min(n, 3)):
        c = coconut('green', k * 2)
        out.alpha_composite(c, ((3, 9, 6)[k] - 2, (1, 1, -4)[k]))
    out.alpha_composite(im)
    return out


# ------------------------------------------------------------------ Caramelo, the dog of the escape game, on the right side this time
DOG_SIZE = 0.86


def caramelo(i=0, pose='trot'):
    """The caramel street dog, facing left. 'trot' has four frames, 'sit' two (his tail wags).

    He is modelled like the people and lined like them: a dark tone of his own fur round him, and no ink.
    What says dog: a long pale muzzle with a big nose at the end of it, an ear that folds over, a deep chest,
    legs that are long enough to see between (the far pair in shade), white socks and a tail that curls up."""
    from sdf import Scene, finish
    S = Scene()
    S.mat('fur', ['#8a4a14', '#b06a1e', '#d08a34', '#e8aa50', '#f8c878'], gamma=0.95, outline='#5e3010')
    S.mat('far', ['#8a4a14', '#a05e1c', '#b87428'], outline='#5e3010')
    S.mat('light', ['#d09a54', '#f0c888', '#fff0d0'], outline='#7a4a1c')
    S.mat('ear', ['#5e3010', '#7e4614', '#a0601e'], outline='#3e1e08')
    S.mat('dark', ['#1a1010', '#3a2420'], outline='#1a1010')
    S.mat('tongue', ['#e05a6a', '#ff8a9a'], outline='#8a2a3a')
    K = DOG_SIZE

    def ball(c, r, *rest):
        S.sphere([v * K for v in c], r * K, *rest)

    def limb(a, b, r1, r2, *rest):
        S.cone([v * K for v in a], [v * K for v in b], r1 * K, r2 * K, *rest)

    def head(hx, hy, pant, flap=0.0):
        """The skull, the muzzle, the nose, the near ear and maybe the tongue. Gives back where the eye goes."""
        ball((hx, hy, 0), 3.9, 'fur', 'b', 1.4)
        limb((hx - 2.2, hy - 1.2, 0), (hx - 6.6, hy - 2.0, 0), 2.3, 1.6, 'light', 'm', 0.5)
        ball((hx - 7.6, hy - 1.3, 0), 1.25, 'dark')
        limb((hx + 1.3, hy + 2.3, 3.0), (hx + 2.5, hy - 2.4 + flap, 3.5), 1.7, 1.1, 'ear', 'ear', 0.4)
        if pant:
            limb((hx - 4.6, hy - 3.0, 0.6), (hx - 5.0, hy - 5.2, 0.9), 1.0, 0.8, 'tongue')
        return hx - 1.9, hy + 0.6

    if pose == 'sit':
        w, h, x0 = 27, 23, -15
        wag = [-1.0, 1.0][i % 2]
        limb((-3.4, 13.6, 0), (3.6, 5.2, 0), 3.9, 4.2, 'fur', 'b', 1.6)         # the back slopes down to the haunches
        ball((4.2, 4.6, 0), 4.2, 'fur', 'b', 1.6)
        limb((-4.2, 14.8, 0), (-5.6, 18.2, 0), 3.0, 2.8, 'fur', 'b', 1.6)
        limb((-5.6, 13.6, 0.6), (-4.6, 7.4, 0.6), 2.5, 2.0, 'light', 'chest', 0.5)
        eye = head(-6.6, 20.8, i % 2 == 0)
        tip = (10.6, 4.4 + wag * 1.6, 0)
        limb((7.4, 3.2, 0), tip, 1.3, 0.9, 'fur', 'tail', 0.6)
        limb(tip, (11.6, 7.0 + wag * 2.2, 0), 0.9, 0.6, 'light', 'tailtip', 0.3)
        for z in (1.8, -1.8):
            fur, paw, back = ('fur', 'light', 0.0) if z > 0 else ('far', 'light', 1.6)
            limb((-4.0 - back, 11.6, z), (-4.8 - back, 2.4, z), 1.6, 1.2, fur, 'fl%s' % z, 0.4)
            ball((-5.4 - back, 1.8, z), 1.5, paw, 'fp%s' % z)
            limb((4.4, 3.2, z), (0.6, 1.8, z), 2.2, 1.4, fur, 'hl%s' % z, 0.5)
            ball((-0.2, 1.8, z), 1.5, paw, 'hp%s' % z)
    else:
        w, h, x0 = 32, 24, -19
        ph = i * math.pi / 2 + math.pi / 4          # an eighth of a step on, so that no frame has him standing square
        y = 3.4 + [0.0, 0.6, 0.0, 0.6][i % 4]
        limb((-5.4, 9.4 + y, 0), (5.0, 10.2 + y, 0), 3.9, 2.8, 'fur', 'b', 1.6)   # a deep chest, and a waist that tucks up behind it
        ball((5.4, 10.0 + y, 0), 3.3, 'fur', 'b', 1.6)
        limb((-6.6, 11.6 + y, 0), (-9.8, 15.6 + y, 0), 3.0, 2.7, 'fur', 'b', 1.6)
        ball((-7.0, 8.6 + y, 0.8), 2.8, 'light', 'chest', 0.5)
        eye = head(-11.4, 17.0 + y, i % 2 == 0, math.sin(ph) * 0.9)
        wag = math.sin(ph)
        bend = (11.0, 16.0 + y + wag * 0.4, 0)
        limb((7.6, 12.0 + y, 0), bend, 1.4, 1.0, 'fur', 'tail', 0.7)             # the tail goes up and curls over his back
        limb(bend, (9.4, 19.4 + y + wag, 0), 1.0, 0.7, 'fur', 'tail', 0.7)
        ball((9.0, 19.8 + y + wag, 0), 0.9, 'light', 'tailtip')
        for hip, z, off, hind in ((-6.0, 1.8, 0, False), (5.0, 1.8, math.pi, True), (-5.4, -1.8, math.pi, False), (5.6, -1.8, 0, True)):
            sw = math.sin(ph + off)
            lift = max(0.0, math.cos(ph + off)) * 2.0
            fur = 'fur' if z > 0 else 'far'
            foot = (hip - sw * 3.6, 1.9 + lift, z)
            name = 'leg%s%s' % (hip, z)
            if hind:        # a thigh, and a hock that bends backwards
                hock = (hip + 1.4 - sw * 1.8, 6.6 + lift * 0.6, z)
                limb((hip, 9.6 + y, z), hock, 2.3, 1.3, fur, name, 0.5)
                limb(hock, foot, 1.3, 1.1, fur, name, 0.5)
            else:
                limb((hip, 8.4 + y, z), foot, 1.7, 1.2, fur, name, 0.5)
            if z > 0:
                ball((foot[0] - 0.5, foot[1] - 0.3, z), 1.35, 'light', 'paw%s' % hip)
    out, m, d = S.render(w, h, x0, 0, ss=4)
    im = finish(S, out, m, d)
    px = im.load()
    ex, ey = int(math.floor(eye[0] * K - x0)), h - 1 - int(math.floor(eye[1] * K))
    px[ex, ey] = px[ex, ey + 1] = (26, 16, 16, 255)
    return im


def mound(f=0):
    """The heap of sand a crab pushes up before it comes out: smaller, then bigger, with a few grains flying."""
    P = Painter(18, 9)
    w = (5.0, 7.5)[f % 2]
    P.gell((9 - w, 8.6 - w * 0.55, 9 + w, 8.6 + w * 0.5), [(0, C('#f0d090')), (0.5, C('#c89858')), (1, C('#8c6038'))])
    P.rect(0, 8, 18, 9, C('#000000', 0))
    for k in range(4 + f * 3):
        x = 9 + math.cos(k * 2.3 + f) * (w + 1.5)
        y = 5.5 - abs(math.sin(k * 1.7 + f)) * (3 + f * 2)
        P.rect(x, y, x + 1, y + 1, C('#c89858'))
    return outline(pixels(P, colors=6), 0.9)


def splash(f=0):
    """Sand thrown up where something small goes under: three frames."""
    P = Painter(20, 10)
    for k in range(7):
        a = math.pi * (0.12 + 0.76 * k / 6)
        d = 3.0 + f * 2.6
        x, y = 10 + math.cos(a) * d * 1.3, 9 - math.sin(a) * d
        P.rect(x - 0.6, y - 0.6, x + 0.7, y + 0.7, C('#f4dca0', 255 - f * 60))
    return pixels(P, colors=4, hard=False, alpha_steps=3)
