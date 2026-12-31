"""The promo videos: 1080 by 1920 for Instagram's Reels and Stories, and 1920 by 1080 for YouTube, cut to the bars of the title tune.

    node tools/promo/film.cjs                                   # the game, filmed in each language (needs `npm run dev`)
    node tools/promo/tune.cjs                                   # the title tune, as a sound file (needs `npm run dev`)
    node tools/promo/kit.cjs <out dir>                          # the still layers, in <out dir>/reel
    python3 tools/promo/reel.py <out dir> [music file] [version ...]   # writes the .mp4 files in <out dir>

A version is an entry of `reels` in words.json (all of them when none is named): the files it
makes, its language and its words. The cut is the same for all of them, `cut` in words.json: a
list of shots of shots.json, each with the words over it, the ground behind it and how many
bars of the tune it lasts (`skip` is how many of its frames are passed over first). In the tall
video the play view is as wide as the screen, with the logo over it and the address under it,
and the words lie over its top. In the wide one the play view is in the middle and as tall as
the screen: name a version `<version>:wide` or `<version>:tall` to make only that one. The last
entry of the cut is the closing card, and its `top` is the line of the play view, in game
pixels, that the card's smaller view begins at.

The music is the title tune as tune.cjs renders it (.cache/tune.wav when no file is named),
"Jogo do Coco", played so that a bar is fifty-eight frames.

Every frame is put together here and handed straight to ffmpeg, which must be installed.
"""
import json
import math
import os
import subprocess
import sys

from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
FILM = os.path.join(HERE, '.cache', 'film')
TUNE = os.path.join(HERE, '.cache', 'tune.wav')
FPS = 30
BAR = 58          # frames in a bar of the tune, as tune.cjs plays it
POP = 9           # frames a caption takes to arrive
LOUD = -14        # LUFS, what Instagram and YouTube play at
VIEW = 240        # the play view, in game pixels


def rounded(w, h, r):
    """A mask with round corners, smooth at its edge."""
    big = Image.new('L', (w * 4, h * 4), 0)
    ImageDraw.Draw(big).rounded_rectangle((0, 0, w * 4 - 1, h * 4 - 1), r * 4, fill=255)
    return big.resize((w, h), Image.LANCZOS)


def pop(t):
    """How big a thing that pops in is at `t` of its way, from 0 to 1: past its size, then back."""
    if t >= 1:
        return 1.0
    return 0.55 + 0.45 * (1 - (1 - t) ** 3) + 0.1 * (4 * t * (1 - t)) * (t > 0.4)


def scaled(layer, k):
    if k == 1:
        return layer
    w, h = layer.size
    return layer.resize((max(1, round(w * k)), max(1, round(h * k))), Image.BILINEAR)


def resized(film, side):
    """The film's frame at `side` pixels a side. Each of its pixels is spread over its true share
    of the new ones, first across and then down, so the game's pixels keep their hard edges at a
    size that is not a whole number of them."""
    if film.width == side:
        return film
    g = math.gcd(film.width, side)
    up, down = side // g, film.width // g
    across = film.resize((film.width * up, film.height), Image.NEAREST).reduce((down, 1))
    return across.resize((side, film.height * up), Image.NEAREST).reduce((1, down))


def centred(canvas, layer, box):
    x, y, w, h = box
    canvas.paste(layer, (x + (w - layer.width) // 2, y + (h - layer.height) // 2), layer)


def make(out, music, lay, version, wide=False):
    reel = os.path.join(out, 'reel')
    cuts = lay['cut']
    name = lay['reels'][version]['wide' if wide else 'file']
    film_of = os.path.join(FILM, lay['reels'][version]['lang'])
    if wide:
        lay = lay['wide']
        reel = os.path.join(reel, 'wide')
    own = lambda f: Image.open(os.path.join(reel, version, f)).convert('RGBA')  # noqa: E731
    W, H = lay['size']
    vx, vy, vw, vh = lay['view']
    ex, ey, ew, eh = lay['end']['view']
    grounds = {}
    captions = {}
    end_mask = rounded(ew, eh, lay['end']['radius'])
    pill = own('pill.png')

    total = round(sum(c['bars'] for c in cuts) * BAR)
    video = os.path.join(out, f'{name}.mp4')
    fade = 0.8
    ff = subprocess.Popen(
        ['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
         '-i', music, '-map', '0:v', '-map', '1:a',
         '-af', f'atrim=0:{total / FPS + 1},loudnorm=I={LOUD}:TP=-1.5:LRA=11,afade=t=out:st={total / FPS - fade}:d={fade}',
         '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-profile:v', 'high', '-pix_fmt', 'yuv420p',
         '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709',
         '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2', '-t', f'{total / FPS:.3f}', '-movflags', '+faststart', video],
        stdin=subprocess.PIPE)

    said = None
    for cut in cuts:
        shot = cut['shot']
        folder = os.path.join(film_of, shot)
        if not os.path.isdir(folder):
            sys.exit(f'{shot} is not filmed in {os.path.basename(film_of)}: node tools/promo/film.cjs {shot} lang={os.path.basename(film_of)}')
        frames = sorted(f for f in os.listdir(folder) if f.startswith('frame-'))
        count = round(cut['bars'] * BAR)
        skip = cut.get('skip', 0)
        if skip + count > len(frames):
            sys.exit(f'{shot}: {len(frames)} frames filmed, the cut wants {skip + count}')
        if cut.get('end'):
            plate = own('end.png').convert('RGB')
        else:
            g = cut['ground']
            if g not in grounds:
                grounds[g] = Image.open(os.path.join(reel, f'ground-{g}.png')).convert('RGB')
            plate = grounds[g]
            key = cut['caption']
            if key not in captions:
                captions[key] = own(f'caption-{key}.png')
            fresh = key != said
            said = key
        for i in range(count):
            im = plate.copy()
            film = Image.open(os.path.join(folder, frames[skip + i])).convert('RGB')
            if cut.get('end'):
                small = resized(film, ew)
                top = round(cut.get('top', 0) * ew / VIEW)
                im.paste(small.crop((0, top, ew, top + eh)), (ex, ey), end_mask)
                at = i - 12
                if at >= 0:
                    px, py, pw = lay['end']['pill']
                    centred(im, scaled(pill, pop(at / POP)), (px, py, pw, pill.height))
            else:
                im.paste(resized(film, vw), (vx, vy))
                # The words go on last: they lie over the top of the play view.
                centred(im, scaled(captions[key], pop(i / POP) if fresh else 1), lay['caption'])
            ff.stdin.write(im.tobytes())
    ff.stdin.close()
    if ff.wait() != 0:
        sys.exit('ffmpeg failed')
    print(f'{video}: {total} frames, {total / FPS:.1f} s')


def main():
    out = os.path.abspath(sys.argv[1])
    rest = sys.argv[2:]
    music = TUNE
    if rest and os.path.isfile(rest[0]):
        music = rest.pop(0)
    lay = json.load(open(os.path.join(out, 'reel', 'layout.json')))
    for asked in rest or list(lay['reels']):
        version, _, shape = asked.partition(':')
        if version not in lay['reels'] or shape not in ('', 'wide', 'tall'):
            sys.exit(f'No version called {asked} in words.json')
        if shape != 'wide':
            make(out, music, lay, version)
        if shape != 'tall':
            make(out, music, lay, version, True)


main()
