// Puts each 240x240 mock inside the escape game's own console frame (its page, served by its dev server),
// with the displays, legends and button glyphs the coconut game would have.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const [, , dir, out, ...names] = process.argv;
const HUD = {
  'play-noon': { score: '000485', lives: '05', stage: ' 01', coins: '3-7', lang: 'en' },
  'throw-sunset': { score: '012730', lives: '04', stage: ' 05', coins: '3-7', lang: 'en' },
  'full-dusk': { score: '031915', lives: '02', stage: ' 08', coins: '7-7', lang: 'en' },
  'clear': { score: '009260', lives: '05', stage: ' 03', coins: '0-7', lang: 'en' },
  'title': { score: '000000', lives: '05', stage: ' 01', coins: '0-7', lang: 'en' },
  'title-pt': { score: '000000', lives: '05', stage: ' 01', coins: '0-7', lang: 'pt' },
};
const LEG = { en: ['SCORE', 'CHANCES', 'LEVEL', 'CARRY'], pt: ['PONTOS', 'CHANCES', 'NÍVEL', 'COCOS'], fr: ['SCORE', 'CHANCES', 'NIVEAU', 'COCOS'] };
(async () => {
  const b = await chromium.launch();
  for (const wide of [false, true]) {
    const ctx = await b.newContext(wide ? { viewport: { width: 1280, height: 760 }, deviceScaleFactor: 1 } : { viewport: { width: 430, height: 860 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
    for (const name of names) {
      if (wide && name !== 'play-noon') continue;
      const h = HUD[name] || HUD['play-noon'];
      const p = await ctx.newPage();
      await p.goto('http://localhost:5173/?lang=' + h.lang);
      await p.waitForTimeout(2500);
      const data = 'data:image/png;base64,' + fs.readFileSync(path.join(dir, name + '.png')).toString('base64');
      await p.evaluate(async ({ data, h, leg }) => {
        const view = document.querySelector('#view');
        for (const c of Array.from(view.children)) c.style.display = 'none';
        const img = document.createElement('img');
        img.src = data;
        img.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;image-rendering:pixelated;display:block';
        view.style.position = 'relative';
        view.appendChild(img);
        const m = await import('/src/ui/hud.ts');
        const d = m.hud.displays;
        d.score.set(h.score); d.lives.set(h.lives); d.stage.set(h.stage); d.coins.set(h.coins);
        m.hud.render = () => {};
        const ids = ['score', 'lives', 'stage', 'coins'];
        ids.forEach((id, i) => { document.querySelector(`#d-${id} .legend`).textContent = leg[i]; });
        const paths = ['M22 -40 L-18 0 L22 40', 'M-27 0 a27 27 0 1 0 54 0 a27 27 0 1 0 -54 0', 'M-22 -40 L18 0 L-22 40'];
        document.querySelectorAll('#actions .act').forEach((btn, i) => { btn.querySelectorAll('path').forEach((q) => q.setAttribute('d', paths[i])); });
      }, { data, h, leg: LEG[h.lang] });
      await p.waitForTimeout(400);
      await p.screenshot({ path: path.join(out, (wide ? 'wide-' : 'console-') + name + '.png') });
      await p.close();
    }
  }
  await b.close();
})();
