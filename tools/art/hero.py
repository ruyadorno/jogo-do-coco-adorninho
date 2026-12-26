"""Renders frames of Adorninho (and of the people built like him) for the coconut game, with a cache.

    frames(jobs) -> list of 64x64 images, rendered on every core.

A job is (outfit, pose). Rendered frames are kept in tools/art/.cache, keyed by the model and the pose.
"""
import hashlib
import json
import os
import sys
from multiprocessing import Pool

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import adorninho as A  # noqa: E402

# A frame is 64 wide and 80 high: room over his head for seven coconuts.
A.H = 80
A.FEET_ROW = A.H + A.Y0
CACHE = os.path.join(HERE, '.cache')
SS = int(os.environ.get('HERO_SS', '4'))


def _model():
    h = hashlib.sha1()
    for name in ('adorninho.py', 'sdf.py'):
        with open(os.path.join(HERE, name), 'rb') as f:
            h.update(f.read())
    return h.hexdigest()


def _path(job, model):
    outfit, pose = job
    key = hashlib.sha1(json.dumps([model, SS, A.H, outfit, pose], sort_keys=True, default=str).encode()).hexdigest()[:16]
    return os.path.join(CACHE, key + '.png')


def _render(args):
    job, path = args
    if not os.path.exists(path):
        outfit, pose = job
        A.sprite(outfit, pose, ss=SS).save(path)
    return path


def frames(jobs):
    os.makedirs(CACHE, exist_ok=True)
    model = _model()
    todo = [(job, _path(job, model)) for job in jobs]
    missing = [t for t in todo if not os.path.exists(t[1])]
    if missing:
        with Pool(os.cpu_count()) as pool:
            pool.map(_render, missing, chunksize=1)
    return [Image.open(p).convert('RGBA') for _, p in todo]
