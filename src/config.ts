/** Sizes of the play view. The whole game is laid out in these game pixels. */
export const TILE = 16;
export const VIEW_TILES = 15;
export const VIEW = TILE * VIEW_TILES; // 240 game pixels, a square

export const GAME_TITLE = "Adorninho's Coconut Game 2";
export const HOME_URL = 'https://ruyadorno.com';
/** Where the game lives. Every shared link points here, wherever the game was played. */
export const GAME_URL = 'https://ruyadorno.com/jogo-do-coco-adorninho/';
/**
 * The address people read and type: on the title, on a postcard. It is Adorninho's own site,
 * which leads to his games. It is only ever written, never a link: a link is `GAME_URL`, where
 * the scores and stickers of whoever plays are.
 */
export const SHOWN_ADDRESS = 'adorninho.com';
/**
 * The visit counter's address, `https://<code>.goatcounter.com/count`, where <code> is the one
 * chosen when the GoatCounter account was opened. Empty counts nothing and asks nothing of
 * anybody, and it is empty until Ruy says which account counts this game (src/counter.ts).
 * It would be the one address in the project that is not on ruyadorno.com.
 */
export const COUNTER: string = '';
