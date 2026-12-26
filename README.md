# Adorninho's Coconut Game 2

A remake of the 2006 Flash game, on the console of [Adorninho's Escape](https://github.com/ruyadorno/fuga-de-adorninho): coconuts fall from two palms, Adorninho catches them, carries up to seven and fills the crate.

The game is not written yet. This first step is its art, for approval:

- `tools/art/` holds the painters, which are the escape game's with what this game adds. Python 3 with numpy and Pillow, and `npm install` for the fonts.
- `public/assets/sprites/adorninho.png` and `adorninho.json` are Adorninho's 274 frames, 64 by 80 pixels, one tag to an animation (`walk-3` is the walk with three coconuts in his arms).
- `docs/mocks/` holds the mock screens and the two sheets.

```sh
python3 tools/art/build_hero.py --sheet        # Adorninho's sprite sheet (about a quarter of an hour on 4 cores the first time)
python3 tools/art/mock_coco.py docs/mocks      # the mock screens and the sheets
python3 tools/art/mock_anim.py preview.gif     # a few seconds of the game as it would play
node tools/art/mock_frame.cjs docs/mocks out title play-noon   # the screens inside the console (needs the escape game's dev server on port 5173, and Playwright)
```

| File | What it paints |
| --- | --- |
| `coco_anims.py` | Adorninho's poses for this game, Seu Zé and the boy with the basket |
| `coco_things.py` | The coconuts, the crate, the palms, the gull, the crab |
| `mock_coco.py`, `mock_anim.py`, `mock_frame.cjs` | The mock screens |
| `adorninho.py`, `sdf.py`, `paint.py`, `beach.py`, `beach_things.py`, `anims.py`, `props.py`, `bitmap_font.py` | From the escape game. `adorninho.py` and `sdf.py` gained what a pose needs to carry coconuts |

Copyright © 2026 Ruy Adorno (https://ruyadorno.com). The art and Adorninho are all rights reserved, as in the escape game. Its license files come over with the game's code.
