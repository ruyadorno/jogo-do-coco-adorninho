# Adorninho's Coconut Game 2

Mobile browser arcade game built with Phaser 4.3, TypeScript 7 and Vite 8, on the same console as Adorninho's Escape (`ruyadorno/fuga-de-adorninho`), whose setup and rules this project mirrors. See README.md for commands and layout.

## Rules

- This is Phaser **4**, not 3. Before writing engine code, read the matching guide in `.claude/skills/` (start with `phaser4-core`). Most tutorials online describe Phaser 3 and are wrong in places.
- Intents, not buttons: game code hears `left`, `action` and `right` from `src/input/`. It never reads a key or a pointer directly.
- The row of buttons is Left, Action, Right, on blue, yellow and green (`INTENTS` in `src/input/intents.ts`, the row in `index.html`, `CHIP` in `src/views/ui.ts`), and A, S, D and the arrow keys follow it. The console (the frame, its displays, its buttons, the pause sheet) is the escape game's: a change to it is a change to both games.
- In a menu Left is up or previous, Right is down or next and Action is OK. Every screen says so in its legend along the bottom.
- Every speed, height, score and timing window lives in `src/tuning.ts`.
- The rules are `src/game/sim.ts`: a fixed step of 1/60 s, no Phaser, no clock of its own and no `Math.random` (a seed). The scene steps it and draws what it finds; whatever happens is an event (`SimEvent`) that the scene turns into a picture, a sound and maybe a sticker. A new rule gets a test in `tests/sim.test.ts`.
- Logic that can be pure goes in `src/game/` with no Phaser import, and gets a unit test in `tests/`. Tests are lightweight: they catch regressions and do not chase coverage.
- A level is one crate and one hour of the day. The hours go midday, afternoon, sunset, full moon night, sunrise, morning, and round again (`src/game/levels.ts`). Each hour has its own backdrop, its own shadows, its own tune and a challenge of its own (golden ones, wind, the gull, the crab, the tide, the boy); from the second day each borrows a second one and its tune is played faster (`songOf`).
- It says "lives", never "chances", in every language and in the code.
- At most two things are out on the water at once (`MOST_AFLOAT` in `src/views/beach.ts`). The waves do not count.
- Interface text lives in `src/strings/`, a file for each language with the same keys: English (`en.ts`), the Portuguese of Brazil (`pt.ts`) and French (`fr.ts`). Code reads it as `STR` from `src/strings.ts` and never writes a word of its own. A new or changed text goes into every language in the same change, and `tests/strings.test.ts` measures it against the room it has on screen and against the letters the pixel fonts have. Print of the game's world (postcards, the album's cover, some sticker names) stays in Portuguese in every language.
- The game's names are "Adorninho's Coconut Game 2", "Adorninho e o Jogo do Coco" and "Adorninho et le Jeu de la Noix de Coco".
- TIPS on the title (`src/scenes/TipsScene.ts`) teaches a move to a page. A tip is a few seconds of the game in `src/game/tips.ts`, coconuts written down by hand and played by the bot (`src/game/bot.ts`) with the game's own rules and pictures, and its words are `STR.tips.pages`: three lines at most. A change to the rules has to leave every tip doing what it says (`tests/tips.test.ts`).
- The story shows once, before the first game, and the title's STORY shows it again (`src/scenes/StoryScene.ts`, `storage.seenStory`).
- Any URL in the project points to ruyadorno.com. The address people read, on the title and on a postcard, is `adorninho.com` (`SHOWN_ADDRESS`): it is written, not linked, and every link and shared text carries `GAME_URL`.
- The play view is 240 by 240 game pixels. Position things in game pixels. The camera zoom handles device resolution (`src/view.ts`).
- Pictures are painted by the scripts in `tools/art/` and never by hand: change the script and run it again. Adorninho and the people are tinted with the light of the hour in the game (`tint` in `src/views/scene.json`); the scenery is painted once for each hour.
- Every action has a sound (`hear` in `src/scenes/GameScene.ts`, `tests/sfx.test.ts`), and music and effects are synthesised (`src/audio/`): no audio files.
- Sharing stays on the static page: no server, no third-party script (the visit counter is off while `COUNTER` in `src/config.ts` is empty), and a shared link is the game's own address or a sticker's page under it. A sticker is a rule in `src/game/stickers.ts`, words in `STR.stickers` and a picture in `tools/art/build_extras.py`, in the same order in all three, and a secret one never says how it is earned outside the album of whoever has it. The bot earns no stickers and signs no score.
- A game that is not over is kept in the browser (`src/game/saved.ts`, `storage.run`) and the title's RESUME goes on with it from the start of its level. It is never read from the address, and nothing in the address may start a game that counts. Opening the page again must never be a better move than playing on: a life lost since the level began stays lost.
- Licensing: the code is under the PolyForm Noncommercial License 1.0.0 and the content (art, music, texts, Adorninho) is all rights reserved, as in the escape game. `LICENSE.md` says which path is which and `REUSE.toml` says it again for tools: a path neither of them names is content. After a change to what a build carries from npm, run `node tools/licenses/notices.mjs` (`tests/licenses.test.ts` checks it).
- Before a commit: `npm run lint && npm run typecheck && npm test && npm run build`.
