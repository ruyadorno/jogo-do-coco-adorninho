# Adorninho's Coconut Game 2

A remake of the 2006 Flash game, on the console of [Adorninho's Escape](https://github.com/ruyadorno/fuga-de-adorninho): coconuts fall from two palms, Adorninho catches them, carries up to seven and fills the crate. In Portuguese it is "Adorninho e o Jogo do Coco" and in French "Adorninho et le Jeu de la Noix de Coco".

Phaser 4.3, TypeScript 7, Vite 8, Vitest. No server and no audio files: the page is static and the music is synthesised.

```sh
npm install
npm run dev          # http://localhost:5173
npm run lint && npm run typecheck && npm test && npm run build
```

## How it plays

Three buttons: **Left**, **Action**, **Right** (A, S, D or the arrow keys and Space).

- Walk under a coconut to catch it. Its shadow on the sand shows where it will land. One on the sand is a life lost, and there are five.
- He carries seven at most. Walk into the crate and they go in one at a time; each one of the same visit pays more than the one before (100, 150, 200 and so on), so a tall tower is worth the risk. A tall tower also walks more slowly, and an eighth coconut bounces off the top.
- **Action** throws the top coconut at one he cannot reach: both pop up and come down again, and each hit before anything touches the sand pays double the last. With empty hands Action is a dive along the sand.
- Action picks what to throw at by itself: the crab first, because it is the one that can hurt him, then what a gull took, then a coconut that falls.
- A level is one crate (14 coconuts the first time, 21 after that). Seu Zé wheels the full crate away and leaves an empty one. What was still in the air when the crate filled does not fall: it goes off in sparkles, for half of what the crate pays for it. A level with no life lost doubles its bonus and brings Caramelo, the dog, to the next one: he saves a few that would have hit the sand.
- Golden coconuts pay five times. A dry one takes two places in his arms. A cold one, when a life is missing, gives it back.

A level is also an hour of the day, each with its own light, shadows, tune and trouble:

| Level | Hour | Its own challenge | From the second day also | Tune |
| --- | --- | --- | --- | --- |
| 1 | Midday | Golden coconuts | The crab, and both palms at once | Coco |
| 2 | Afternoon | Wind that pushes what falls | The tide | Xote |
| 3 | Sunset | A gull that takes one in the air | The boy | Bossa nova |
| 4 | Full moon night | A crab that pinches: a life, and the top coconut of his tower | Both palms at once | Ciranda |
| 5 | Sunrise | The tide: wading is slow | Wind | Baião |
| 6 | Morning | A boy with a basket who wants them too, and dry coconuts | The gull | Frevo |

The crab is an enemy and not a thief: it leaves the crate alone. A heap of sand shows where it will come up, then it walks the sand for a few seconds and digs itself in again. A throw knocks it on its back, and so does a dive that meets it head on. It never comes as far as the crate.

After the morning it is midday again: less time between coconuts, a second challenge in each hour, and the hour's tune a little faster each day.

Around the game: a short story (once before the first game, and from the title), TIPS that show each move being played, BEST RUNS with three-letter names, a sticker ALBUM of twenty (four of them secret), and SHARE, which makes a postcard of a run with a link that dares a friend to beat it.

## Layout

| Path | What is there |
| --- | --- |
| `src/game/` | The rules, with no Phaser: `sim.ts` (the game itself, a fixed step and a seed), `levels.ts` (what each hour brings), `bot.ts` (a player made of rules, for the tips and the tests), `tips.ts`, `stickers.ts`, `saved.ts`, `share.ts`, `leaderboard.ts` |
| `src/scenes/` | Boot, Title, Story, Game, Initials, Scores, Album, Tips |
| `src/views/` | What draws: `beach.ts` (sky, sea, sand, palms and what floats), `hero.ts`, `play.ts` (coconuts, crate, the gull, the crab and the boy, Seu Zé, Caramelo), `ui.ts` |
| `src/audio/` | The synthesiser, the sound effects (`sfx.ts`) and the seven tunes (`songs/day.ts`) |
| `src/strings/` | Every text, in English, Portuguese and French |
| `src/ui/` | The console outside the canvas: displays, pause sheet, share sheet, postcard |
| `src/tuning.ts` | Every speed, score and timing |
| `tests/` | Unit tests of the rules, the words, the music and the pictures |
| `tools/art/` | The painters. Python 3 with numpy and Pillow |
| `public/assets/` | What the painters write |

## Trying things

Addresses for testing. None of them makes a game that counts for the board or the album.

| Address | What it does |
| --- | --- |
| `?debug` | Straight into a game, with the reach and landing marks drawn (`?debug=quiet` without them) |
| `?level=9` | Start at a level. `&fill` fills the crate but for three, `&dog` brings Caramelo |
| `?debug&bot` | The bot plays |
| `?debug&title` | The title, with debugging on |
| `?lang=pt`, `?lang=fr` | A language other than the browser's |

## Art

Every picture is painted by a script, so a change is a change to the script.

```sh
python3 tools/art/build_hero.py --sheet   # Adorninho's 274 frames (about a quarter of an hour on 4 cores the first time)
python3 tools/art/stack_slots.py          # where each coconut of his tower is in each frame
python3 tools/art/build_people.py         # Seu Zé and the boy
python3 tools/art/build_scene.py          # the beach at six hours, the things, src/views/scene.json
python3 tools/art/build_extras.py         # logos, story, stickers, postcards, share pictures, icons
```

`docs/mocks/` holds the mock screens the art direction was approved from.

## Promo videos

`tools/promo/` makes the videos that go on Instagram (1080 by 1920, for Reels and Stories) and on YouTube (1920 by 1080), from the game as it is, in English, Portuguese and French. Nothing of it is in the game or on the site: it is made on a computer and posted by hand. It needs Playwright (`npm i -g playwright`), Pillow and ffmpeg.

```sh
sh tools/promo/fonts.sh                 # once: the two open fonts of the captions, into tools/promo/.cache
npm run dev                             # in another terminal
node tools/promo/film.cjs               # films the shots of shots.json as the bot plays them, in each language (about fifteen minutes)
node tools/promo/tune.cjs               # the title tune as a sound file, a bar to fifty-eight frames
node tools/promo/kit.cjs <out dir>      # the still layers: grounds, captions and closing cards, in <out dir>/reel
python3 tools/promo/reel.py <out dir>   # the videos, cut to the bars of the tune: all of them, or only the versions named after
```

What is filmed is `shots.json`: a level, a seed and the seconds of the bot's game, and for a moment that has to be staged, coconuts written down by hand and how the bot plays them (a `Script` and a `BotStyle`, as in the tips). A shot with `levels` is the same game filmed at each of those hours. Every word and the cut (which shot, for how many bars, under which words) are in `words.json`. `film.cjs` writes `events.json` beside the frames, which says what happened in the rules and when: that is how a moment is found.

## License

Copyright © 2026 Ruy Adorno (https://ruyadorno.com). Source-available, not open source: the code is under the PolyForm Noncommercial License 1.0.0, and the art, the music, the words and Adorninho are all rights reserved. [LICENSE.md](LICENSE.md) says which path is which.
