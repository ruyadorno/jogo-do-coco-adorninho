"""Adorninho's animations for the coconut game, as lists of poses. See adorninho.py for what a pose holds.

He faces right in every frame: the game mirrors a frame for the way left, and the turn goes
round by the front (`turn`), so that he is never seen flipping over.

The coconuts he carries are part of the pose (`pile`): up to seven, stacked in his arms two,
one, two, one and one, so that a count can be read at a glance. A loaded pose leans back to
keep the stack upright, and `sway` lets the top of it lag behind his feet.
"""
import math

import anims

MAX = 7
R = 4.3     # a coconut, in game pixels

# Where each coconut sits, from the one in his arms up: forward, up, across. The stack is a zigzag, so that every
# coconut shows and a count can be read at a glance. It stands upright from his arms however he leans. Adding one never moves the others.
SLOTS = [(0.0, 0.0, 0.0), (3.4, 6.3, 1.0), (5.6, 12.8, -0.8), (3.6, 19.2, 0.8), (5.8, 25.6, -0.6), (3.6, 32.0, 0.6), (5.4, 38.4, 0.0)]


def coconut(c, r=R, mat='coco', group=None, space='body'):
    """A green coconut: a little taller than wide, with the brown cap where it grew on the palm."""
    x, y, z = c
    g = group or 'coco%.1f,%.1f,%.1f' % (x, y, z)
    return [('e', space, (x, y, z), (r, r * 1.06, r), mat, g),
            ('s', space, (x - r * 0.2, y + r * 0.98, z + r * 0.2), r * 0.4, 'stem')]


def pile(n, sway=0.0, hop=0.0, mats=None):
    """The first n coconuts of the stack. sway leans it (pixels at the top, forward positive); hop lifts the loose top ones."""
    out = []
    for k in range(n):
        x, y, z = SLOTS[k]
        t = y / SLOTS[-1][1]
        out += coconut((x + sway * t * t, y + hop * t, z), mat=(mats or {}).get(k, 'coco%d' % k), group='pile%d' % k, space='held')
    return out


def cradle(n):
    """Both arms under the stack. With one or two he holds them low and easy; a tall stack is hugged."""
    if n <= 0:
        return None, None
    if n <= 2:
        return ([(0.2, 23, 5.9), (3.2, 16.4, 8.6), (10.2, 13.6, 5.6)], [(0.2, 23, -5.9), (3.2, 16.4, -8.6), (10.2, 13.6, -5.6)])
    return ([(0.2, 23, 5.9), (4.4, 16.8, 9.0), (11.4, 14.0, 6.4)], [(0.2, 23, -5.9), (4.4, 16.8, -9.0), (11.4, 14.0, -6.4)])


def lean(n):
    """How far he leans back under n coconuts, in degrees."""
    return [0, 0, -3, -6, -9, -11, -13, -14][n]


def load(pose, n, sway=0.0, hop=0.0, mats=None):
    """A pose with n coconuts in his arms."""
    if n <= 0:
        return pose
    d = dict(pose)
    na, fa = cradle(n)
    d.update(near_arm=na, far_arm=fa, extras=list(d.get('extras', ())) + pile(n, sway, hop, mats))
    d['pitch'] = d.get('pitch', 0) * 0.3 + lean(n)
    d['head_pitch'] = lean(n) * 0.35
    if n >= 6:
        d['face'] = 'grit' if d.get('face', 'smile') == 'smile' else d['face']
    return d


# ------------------------------------------------------------------ on his feet
def stand(i, n=0, yaw_=42):
    """Waiting under the palms, three quarters on: breathing, and a blink."""
    breathe = [0.0, -0.2, -0.45, -0.2][i % 4]
    p = dict(body_yaw=yaw_, head_yaw=yaw_ + 22, root=(0, 13.5 + breathe),
             near_arm=[(0, 23, 6.0), (0.2, 18.2 + breathe * 0.4, 7.6), (1.8, 14.0 + breathe * 0.4, 7.4)],
             far_arm=[(0, 23, -6.0), (0.2, 18.2 + breathe * 0.4, -7.6), (1.8, 14.0 + breathe * 0.4, -7.4)],
             near_foot=(0.2, 2.4, -8), far_foot=(0.2, 2.4, -8), stance=3.1, face='blink' if i % 4 == 2 else 'smile')
    return load(p, n, hop=-breathe * 0.6)


def turn(i, n=0):
    """From the way right round to the front. Mirrored and played backwards, it goes on to the way left."""
    yaw_ = [30, 52, 72, 90][i]
    p = stand(0, 0, yaw_)
    p['head_yaw'] = [60, 74, 84, 90][i]
    p['root'] = (0, 13.5 - [0, 0.5, 0.8, 0.4][i])        # a small dip through the turn
    return load(p, n, sway=[0, -1.5, -2.2, 0][i])


# One stride as anims.STRIDE has it, with the foot's angle unwound so that the frames between two of its poses can be worked out.
_ANG = [-14, 0, -8, -55, -236, -160, -30, 8]


def _stride(t, reach=1.0, lift=1.0):
    t %= 8.0
    i = int(t)
    f = t - i
    x0, y0, _ = anims.STRIDE[i]
    x1, y1, _ = anims.STRIDE[(i + 1) % 8]
    a0, a1 = _ANG[i], _ANG[(i + 1) % 8] + (-360 if i == 7 else 0) * 0
    if i == 7:
        a1 = -14
    return ((x0 + (x1 - x0) * f) * reach, 2.4 + (y0 + (y1 - y0) * f - 2.4) * lift, a0 + (a1 - a0) * f)


def walk(t, n=0, sway=0.0):
    """A stride, at any moment t of its eight beats: the game plays sixteen frames of it. Light, he runs as he did on the
    way here, shoulders swinging; loaded, the steps get short, the knees soft, and the stack lags behind his feet."""
    heavy = n / MAX
    reach = 1.0 - 0.34 * heavy
    lift = 1.0 - 0.3 * heavy
    c = math.cos(2 * math.pi * t / 8)
    near = -3.5 - 44 * c
    far = -3.5 + 44 * c
    na, fa = (near, near + 80 - (12 if near < 0 else 0)), (far, far + 80 - (12 if far < 0 else 0))
    bob = -math.cos(2 * math.pi * t / 4 + 0.9) * (1 + heavy * 0.6)
    p = dict(pitch=7.0, head_tilt=-0.04, root=(0, 13.5 + bob - heavy * 0.7), near_foot=_stride(t, reach, lift), far_foot=_stride(t + 4, reach, lift),
             near_arm=na, far_arm=fa, body_yaw=30 + 7 * c * (1 - heavy * 0.5), head_yaw=60 + 2 * c)
    return load(p, n, sway=sway - math.sin(2 * math.pi * t / 4) * 0.5 * n / 3.0, hop=max(0.0, -bob) * 0.5)


def brake(n=0):
    """Heels in the sand: the stop before he turns back. The stack keeps going."""
    p = dict(pitch=-16, head_pitch=-6, root=(-2.0, 12.4), near_foot=(8.6, 2.6, 22), far_foot=(3.6, 2.4, 6),
             near_arm=(-70, -30), far_arm=(60, 110), face='grit')
    d = load(p, n, sway=5.0, hop=1.2)
    if n:
        d['pitch'] = -16
    return d


def push(n=0):
    """The first step from a stand: low and leaning into it."""
    p = dict(pitch=20, head_pitch=6, root=(0.5, 12.2), near_foot=(-6.5, 3.4, -46), far_foot=(5.0, 2.4, 0),
             near_arm=(60, 120), far_arm=(-50, 10), face='grit')
    d = load(p, n, sway=-4.0)
    if n:
        d['pitch'] = 6
    return d


# ------------------------------------------------------------------ catching
def reach_up(i):
    """Empty hands: both arms up for it, then it lands in them and he hugs it."""
    if i == 0:      # eyes on it, arms going up
        return dict(body_yaw=48, head_yaw=66, head_tilt=0.26, pitch=-4, root=(0, 13.9), near_foot=(1.0, 2.6, -18), far_foot=(-1.0, 2.4, 0), stance=3.6,
                    near_arm=[(0.2, 23, 5.9), (5.0, 26.5, 8.8), (10.4, 30.0, 7.4)], far_arm=[(0.2, 23, -5.9), (5.0, 26.5, -8.8), (10.4, 30.0, -7.4)])
    if i == 1:      # in his hands, out in front, and his knees give
        return dict(body_yaw=48, head_yaw=66, head_tilt=0.1, pitch=3, root=(0, 12.2), near_foot=(1.6, 2.4, 0), far_foot=(-1.4, 2.4, 0), stance=3.8,
                    near_arm=[(0.2, 23, 5.9), (5.4, 20.0, 9.0), (11.6, 20.4, 5.2)], far_arm=[(0.2, 23, -5.9), (5.4, 20.0, -9.0), (11.6, 20.4, -5.2)],
                    extras=coconut((13.0, 23.4, 0.0)), face='blink')
    return load(dict(body_yaw=48, head_yaw=66, root=(0, 13.2), near_foot=(1.0, 2.4, 0), far_foot=(-1.0, 2.4, 0), stance=3.8), 1)   # got it


def plop(n):
    """Loaded: one more lands on the stack, and his knees take it."""
    p = dict(body_yaw=36, head_yaw=62, root=(0, 12.2), near_foot=(2.2, 2.4, 0), far_foot=(-2.0, 2.4, 0), stance=3.8, face='blink')
    return load(p, n, hop=-1.6)


def full(i):
    """Seven in his arms and another one comes down on his head."""
    p = dict(body_yaw=36, head_yaw=62, root=(0, [11.6, 12.6][i]), near_foot=(2.2, 2.4, 0), far_foot=(-2.0, 2.4, 0), stance=3.8, face='ouch', head_tilt=-0.1)
    return load(p, 7, sway=[3.0, -2.0][i], hop=[3.0, 0.5][i])


# ------------------------------------------------------------------ throwing
def throw(i, n=3):
    """Winds up with the top coconut, and sends it up at the one that is falling. n is what he held before."""
    rest = n - 1
    hold_far = [(0.2, 23, -5.9), (4.4, 16.8, -9.0), (11.4, 14.0, -5.4)]
    if i == 0:      # wind-up: the arm goes down and back, the body coils
        p = dict(body_yaw=40, head_yaw=66, head_tilt=0.22, pitch=-10, root=(-0.8, 12.6), near_foot=(3.4, 2.4, 0), far_foot=(-3.6, 2.6, -16), stance=3.8, face='grit')
        hand = (-6.4, 12.6, 9.4)
        arm = [(0.2, 23, 5.9), (-3.6, 17.6, 9.2), hand]
        ex = coconut((hand[0] - 1.6, hand[1] - 3.4, hand[2] + 0.6), group='thrown')
    elif i == 1:    # the swing: everything stretches up after it
        p = dict(body_yaw=40, head_yaw=66, head_tilt=0.3, pitch=-3, root=(0.4, 14.6), near_foot=(1.6, 3.0, -40), far_foot=(-2.4, 2.4, 0), stance=3.8, face='grit')
        hand = (8.2, 30.4, 7.0)
        arm = [(0.2, 23, 5.9), (4.6, 26.4, 8.6), hand]
        ex = []     # it has left his hand: from here on the game draws it
    else:           # it is gone: the hand stays up, and he watches it fly
        p = dict(body_yaw=40, head_yaw=66, head_tilt=0.3, pitch=2, root=(0.6, 13.9), near_foot=(1.4, 2.4, 0), far_foot=(-2.4, 2.4, -8), stance=3.8, face='smile')
        hand = (10.2, 27.4, 7.0)
        arm = [(0.2, 23, 5.9), (5.4, 24.6, 9.0), hand]
        ex = []
    p['near_arm'] = arm
    if rest > 0:
        p['far_arm'] = hold_far
        ex = ex + pile(rest, sway=[-2.0, 1.0, 0.0][i])
    else:
        p['far_arm'] = (-30, 20) if i == 0 else (40, 90)
    p['extras'] = ex
    return p


# ------------------------------------------------------------------ at the crate
def tip(i, n=4):
    """Over the crate: he bends and lets them roll out of his arms. The game draws the ones that are falling."""
    left = [n, max(n - 2, 0), 0][i]
    p = dict(body_yaw=34, head_yaw=58, head_pitch=[10, 16, 8][i], pitch=[22, 34, 18][i], root=(-1.0, [12.6, 11.8, 12.8][i]),
             near_foot=(3.0, 2.4, 0), far_foot=(-3.4, 2.4, 0), stance=3.8, face='smile' if i < 2 else 'blink')
    if left:
        na, fa = cradle(3)
        p.update(near_arm=na, far_arm=fa, extras=pile(left, sway=1.5 * i))
    else:
        p.update(near_arm=[(0.2, 23, 5.9), (5.0, 18.0, 9.0), (11.0, 16.0, 7.6)], far_arm=[(0.2, 23, -5.9), (5.0, 18.0, -9.0), (11.0, 16.0, -7.6)])
    return p


# ------------------------------------------------------------------ the dive, the bump, the end
def dive(i):
    """Empty hands and a coconut too far away: he throws himself along the sand for it."""
    if i == 0:
        return dict(pitch=38, head_pitch=10, root=(1.0, 11.0), near_foot=(-7.0, 3.6, -50), far_foot=(-2.0, 2.4, -10),
                    near_arm=[(0.2, 23, 5.9), (5.6, 21.0, 8.6), (11.0, 20.4, 7.0)], far_arm=[(0.2, 23, -5.9), (5.6, 21.0, -8.6), (11.0, 20.4, -7.0)], face='grit')
    return dict(pitch=78, head_pitch=34, head_tilt=0.1, root=(-2.0, 8.0), near_foot=(-11.0, 4.4, -80), far_foot=(-9.0, 3.2, -70),
                near_arm=[(0.2, 23, 5.9), (5.6, 23.6, 8.2), (11.4, 24.4, 6.6)], far_arm=[(0.2, 23, -5.9), (5.6, 23.6, -8.2), (11.4, 24.4, -6.6)],
                face='grit' if i == 1 else 'smile', extras=coconut((12.2, 27.6, 0.0)) if i == 2 else [])


def bump(i):
    """A coconut on the head with nothing in his hands to blame."""
    return dict(anims.HIT[i], tie='none')


def cheer(i):
    return dict(anims.celebrate(i), tie='none')


def sunk():
    """Out of chances: sitting in the sand, looking at the last one."""
    return dict(body_yaw=58, head_yaw=70, pitch=-8, head_pitch=14, root=(-1.0, 6.8), near_foot=(10.6, 3.0, 40), far_foot=(8.8, 2.8, 30), stance=4.6,
                near_arm=[(0.2, 23, 5.9), (2.0, 17.0, 9.6), (5.0, 12.6, 10.6)], far_arm=[(0.2, 23, -5.9), (2.0, 17.0, -9.6), (5.0, 12.6, -10.6)], face='sad')


# ------------------------------------------------------------------ the other people on the sand
def _hat(col='straw'):
    return [('e', 'head', (-1.2, 9.6, 0.0), (15.5, 1.3, 14.8), col, 'hat', 0.6), ('e', 'head', (-1.6, 12.4, 0.0), (9.2, 5.6, 8.8), col, 'hat', 0.6),
            ('e', 'head', (-1.6, 10.9, 0.0), (9.6, 1.5, 9.2), 'band')]


# Seu Zé, who sells them cold at the kiosk: he comes for the full crate with his hand truck and leaves an empty one.
VENDOR = dict(
    mats={'skin': ['#4a2418', '#6e3a24', '#8f5234', '#b06e46', '#c98858', '#e0a878'], 'aloha': ['#7a98b8', '#b0c8e0', '#dce8f4', '#ffffff', '#ffffff'],
          'shorts': ['#3a4a1e', '#566a2a', '#74883a', '#98a850', '#c0cc78'], 'tee': ['#1a8a8a', '#28b4a8', '#58dcc8', '#a8f4e0'],
          'bead': ['#b07a10', '#f0c030', '#fff0a0']},
    hair='slick', moustache=True, plain=True, cheek=0.0)

# The boy who wants them for himself: he runs in with a basket and catches what he can.
RIVAL = dict(
    mats={'skin': ['#5a2c1c', '#84482c', '#a8643c', '#c88450', '#e0a468', '#f4c488'], 'aloha': ['#b07a10', '#e0a818', '#ffd030', '#ffe868', '#fff8b0'],
          'shorts': ['#0c4a2c', '#147040', '#1f9a54', '#3cc470', '#84e8a0'], 'hair': ['#1c0e08', '#2c1810', '#40241a', '#5a3626', '#7a4c36', '#a06c4c'],
          'tee': ['#147040', '#1f9a54', '#3cc470', '#84e8a0']},
    hair='curly', plain=True)


def vendor(i, pushing=True):
    """Walking with the hand truck in front of him, or standing with his hands on it."""
    p = walk(i, 0) if pushing else stand(i)
    p = dict(p, **VENDOR)
    p['body_yaw'] = 30
    p['head_yaw'] = 58
    if pushing:
        p['pitch'] = 12
    p['near_arm'] = [(0.2, 23, 5.9), (5.4, 19.4, 8.4), (11.0, 20.6, 6.6)]
    p['far_arm'] = [(0.2, 23, -5.9), (5.4, 19.4, -8.4), (11.0, 20.6, -6.6)]
    p['extras'] = _hat()
    return p


def rival(i):
    """Running with his basket held out for whatever comes down."""
    p = dict(walk(i, 0), **RIVAL)
    p['head_tilt'] = 0.2
    p['near_arm'] = [(0.2, 23, 5.9), (5.0, 18.4, 8.6), (11.0, 17.6, 6.8)]
    p['far_arm'] = [(0.2, 23, -5.9), (5.0, 18.4, -8.6), (11.0, 17.6, -6.8)]
    return p


# name -> (frame count, pose function of the frame, frame duration in ms). `{n}` in a name is how many coconuts he holds.
def table():
    t = {}
    for n in range(MAX + 1):
        t['stand-%d' % n] = (4, lambda i, n=n: stand(i, n), 220)
        t['walk-%d' % n] = (16, lambda i, n=n: walk(i / 2, n), 42 + 3 * n)
        t['turn-%d' % n] = (4, lambda i, n=n: turn(i, n), 55)
        t['brake-%d' % n] = (1, lambda i, n=n: brake(n), 90)
        t['push-%d' % n] = (1, lambda i, n=n: push(n), 70)
        if n:
            t['plop-%d' % n] = (1, lambda i, n=n: plop(n), 110)
            t['throw-%d' % n] = (3, lambda i, n=n: throw(i, n), 70)
            t['tip-%d' % n] = (3, lambda i, n=n: tip(i, n), 80)
    t['reach'] = (3, reach_up, 80)
    t['full'] = (2, full, 120)
    t['dive'] = (3, dive, 90)
    t['bump'] = (2, bump, 110)
    t['cheer'] = (6, cheer, 95)
    t['sunk'] = (1, lambda i: sunk(), 300)
    return t
