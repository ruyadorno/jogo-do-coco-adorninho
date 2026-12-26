"""A few seconds of the coconut game as it would play, written by hand, to show the animation before the game exists.

    python3 tools/art/mock_anim.py <out.gif>

He catches two, throws one at a coconut that is going to land far away, catches both as they come down again,
and unloads at the crate. Nothing here is the game's code: where everything is at each moment is written below.
"""
import math
import os
import sys

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import coco_anims as CA  # noqa: E402
import coco_things as T  # noqa: E402
import mock_coco as M  # noqa: E402

FPS = 20
GROUND = M.GROUND
STRIDE = 50.0       # pixels to a stride of sixteen frames


def ease_in(t):
    return t * t


class Nut:
    """A coconut on a written path: from a to b between t0 and t1, falling faster as it goes."""
    def __init__(self, t0, t1, a, b, kind='green', arc=0.0):
        self.t0, self.t1, self.a, self.b, self.kind, self.arc = t0, t1, a, b, kind, arc

    def at(self, t):
        u = (t - self.t0) / (self.t1 - self.t0)
        if u < 0 or u > 1:
            return None
        if self.arc:        # thrown, or knocked back up: up first, then down
            x = self.a[0] + (self.b[0] - self.a[0]) * u
            y = self.a[1] + (self.b[1] - self.a[1]) * u - self.arc * 4 * u * (1 - u)
            return x, y
        x = self.a[0] + (self.b[0] - self.a[0]) * (1 - (1 - u) ** 2)
        return x, self.a[1] + (self.b[1] - self.a[1]) * ease_in(u)


# Where he is: (time, x). Between two times he walks; where x does not change he stands.
WAY = [(0.0, 124), (1.15, 80), (1.75, 80), (3.0, 136), (3.75, 136), (4.9, 96), (5.3, 96), (5.95, 124), (6.25, 124), (7.2, 164), (8.6, 164)]
# What he holds from each moment on.
HELD = [(0.0, 2), (1.2, 3), (3.02, 4), (3.42, 3), (4.95, 4), (6.02, 5), (7.5, 3), (7.65, 1), (7.8, 0)]
NUTS = [
    Nut(0.1, 1.2, (44, 58), (78, GROUND - 34)),                      # from the left palm, caught
    Nut(1.7, 3.02, (196, 56), (140, GROUND - 40)),                   # from the right palm, caught
    Nut(2.3, 3.62, (40, 60), (58, 124)),                             # far away on the left: this one gets a throw
    Nut(3.4, 3.62, (128, GROUND - 46), (60, 128), arc=10),           # the throw
    Nut(3.62, 4.95, (56, 122), (98, GROUND - 40), arc=46),           # both come down again, slowly
    Nut(3.62, 6.02, (62, 128), (128, GROUND - 46), arc=70),
    Nut(6.6, 8.6, (196, 56), (150, 170)),                            # and the next one is already on its way
]
CRATE = [(0.0, 9), (7.5, 11), (7.65, 13), (7.8, 14)]


def step(table, t):
    v = table[0][1]
    for t0, x in table:
        if t >= t0:
            v = x
    return v


def frame(t):
    s = M.Screen('noon', t=2.0 + t, drop=(-1, 3 if 1.2 < t < 1.7 or 6.1 < t < 6.6 else -1), nuts=(5, 5))
    n = step(HELD, t)
    s.crate(step(CRATE, t))
    # where he is, and which way he is going
    x, v, face = WAY[0][1], 0.0, -1
    for (t0, x0), (t1, x1) in zip(WAY, WAY[1:]):
        if x1 != x0:
            face_here = 1 if x1 > x0 else -1
        if t >= t0:
            u = min(1.0, (t - t0) / (t1 - t0))
            u = u * u * (3 - 2 * u)                 # he gets going and comes to a stop
            x = x0 + (x1 - x0) * u
            v = (x1 - x0) if t < t1 else 0.0
            if x1 != x0:
                face = face_here
                since = t - t0
    for nut in NUTS:
        p = nut.at(t)
        if p:
            land = nut.b[0] if not nut.arc or t > nut.t0 + (nut.t1 - nut.t0) * 0.5 else None
            falls = nut.b[1] >= 150
            s.falling(p[0], p[1], nut.kind, int(t * 12) % T.SPIN, land=land if (land and nut.b[1] > 100) else None,
                      mark=(nut is NUTS[2] and 2.9 < t < 3.62))
            if falls and t > nut.t1 - 0.01:
                pass
    flip = face < 0
    if 3.3 <= t < 3.75:             # the throw, to the left
        pose, flip = CA.throw(min(2, int((t - 3.3) / 0.12)), 4), True
    elif 7.35 <= t < 8.1:           # unloading
        pose, flip = CA.tip(min(2, int((t - 7.35) / 0.22)), 5), False
    elif abs(v) > 0:
        dist = abs(x - WAY[0][1]) + t * 3
        pose = CA.walk((int(x / STRIDE * 16) % 16) / 2 if face > 0 else (int((300 - x) / STRIDE * 16) % 16) / 2, n)
    else:
        # standing: just caught something, turning round, or waiting
        turning = None
        for (t0, x0), (t1, x1), (t2, x2) in zip(WAY, WAY[1:], WAY[2:]):
            if x1 == x0 and t0 <= t < t1 and (x2 - x1) * face < 0:      # the next walk goes the other way
                turning = (t - (t1 - 0.3)) / 0.3
        if turning is not None and 0 <= turning < 1:
            k = int(turning * 6)
            pose, flip = (CA.turn([1, 2, 3][k], n), face < 0) if k < 3 else (CA.turn([2, 1, 0][k - 3], n), face > 0)
        elif any(abs(t - c) < 0.14 for c, _ in HELD[1:3] + HELD[4:6]):
            pose = CA.plop(n)
        else:
            pose = CA.stand(int(t * 4.5) % 4, n)
    s.hero(pose, x, flip=flip)
    if 3.62 <= t < 3.8:
        s.put(T.bonk(), 59, 125, lit=False)
    if 3.62 <= t < 4.4:
        s.popup('+25', 60, 104 - (t - 3.62) * 16)
    if 7.8 <= t < 8.6:
        s.popup('+1000', 206, 150 - (t - 7.8) * 18)
    for k, t0 in enumerate((7.42, 7.5, 7.57, 7.65, 7.72)):            # the five that roll out of his arms
        u = (t - t0) / 0.14
        if 0 <= u < 1:
            s.put(T.coconut('green', k), 176 + u * 16, GROUND - 30 - 10 * math.sin(u * math.pi) + u * 8)
    s.chips([('b', 'LEFT'), ('y', 'THROW' if n else 'DIVE'), ('g', 'RIGHT')])
    return s.out()


if __name__ == '__main__':
    out = sys.argv[1]
    scale = int(sys.argv[2]) if len(sys.argv) > 2 else 2
    n = int(8.6 * FPS)
    if len(sys.argv) > 3:       # a strip of stills, for a look
        ts = [float(v) for v in sys.argv[3].split(',')]
        strip = Image.new('RGB', (len(ts) * 242, 240), (0, 0, 0))
        for k, t in enumerate(ts):
            strip.paste(frame(t), (k * 242, 0))
        strip.resize((strip.width * 2, strip.height * 2), Image.NEAREST).save(out)
        sys.exit(0)
    frames = [frame(k / FPS).resize((240 * scale, 240 * scale), Image.NEAREST) for k in range(n)]
    pal = frames[40].quantize(colors=255, method=Image.MEDIANCUT, dither=Image.NONE)
    q = [f.quantize(palette=pal, dither=Image.NONE) for f in frames]
    q[0].save(out, save_all=True, append_images=q[1:], duration=1000 // FPS, loop=0, optimize=False)
    print(out, len(frames), 'frames', os.path.getsize(out) // 1024, 'KB')
