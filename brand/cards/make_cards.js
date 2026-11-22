// Business cards for Staples Heavyweight Business Cards ST12520:
// 3.5 x 2 in, 10 per letter sheet (2 across, 5 down, no gaps).
// Run: node brand/cards/make_cards.js
// Change the details below and run it again to reprint.
const { chromium } = require('playwright');
const fs = require('fs');
const os = require('os');
const path = require('path');

const PHONE = '(805) 865-0967';
const EMAIL = 'sobosobolak@gmail.com';
const WEB = 'sobolak.org';
const TAGLINE = 'Refurbished laptops &middot; desktops &middot; repair';

const ROOT = path.resolve(__dirname, '..', '..');
const OUT = __dirname;

// Standard 10-up layout: 0.75 in side margins, 0.5 in top and bottom margins.
const CARD_W = 3.5, CARD_H = 2, LEFT = 0.75, TOP = 0.5, COLS = 2, ROWS = 5;

const logo = fs.readFileSync(path.join(ROOT, 'brand/logo/final/sobolak-logo-light-transparent.svg'), 'utf8')
  .replace(/<svg([^>]*?)\swidth="[^"]*"\sheight="[^"]*"/, '<svg$1');
const qr = fs.readFileSync(path.join(ROOT, 'brand/flyer/qr-sobolak-org.svg'), 'utf8');
const font = (f) => 'file://' + path.join(ROOT, 'assets/fonts', f);

const card = `
<div class="card">
  <div class="logo">${logo}</div>
  <div class="tag">${TAGLINE}</div>
  <div class="rule"></div>
  <div class="row">
    <div class="info">
      <div class="phone">${PHONE}</div>
      <div class="line">${EMAIL}</div>
      <div class="line">${WEB}</div>
    </div>
    <div class="qr">${qr}</div>
  </div>
</div>`;

function page(mode) {
  let cards = '';
  if (mode === 'single') {
    cards = card.replace('class="card"', 'class="card" style="left:0;top:0"');
  } else {
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      cards += card.replace('class="card"', `class="card" style="left:${LEFT + c * CARD_W}in;top:${TOP + r * CARD_H}in"`);
    }
  }
  const size = mode === 'single' ? [CARD_W, CARD_H] : [8.5, 11];
  return `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face { font-family: Michroma; src: url("${font('michroma.woff2')}") format("woff2"); }
@font-face { font-family: "Source Sans 3"; src: url("${font('source-sans-3.woff2')}") format("woff2"); font-weight: 200 900; }
@page { size: ${size[0]}in ${size[1]}in; margin: 0; }
* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { width: ${size[0]}in; height: ${size[1]}in; background: #fff; }
body { position: relative; font-family: "Source Sans 3", sans-serif; color: #0d1620;
  -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.card { position: absolute; width: ${CARD_W}in; height: ${CARD_H}in; padding: .17in .2in .15in; background: #fff; overflow: hidden;
  display: flex; flex-direction: column; ${mode === 'test' ? 'outline: 1px solid #d33; outline-offset: -1px;' : ''} }
.logo { width: 2.1in; margin-left: -.15in; line-height: 0; }
.logo svg { width: 100%; height: auto; display: block; }
.tag { margin-top: .02in; font: 400 5.6pt/1.2 Michroma, sans-serif; letter-spacing: .06em; text-transform: uppercase; color: #2f6b08; white-space: nowrap; }
.rule { height: .028in; margin: .1in 0 .09in; border-radius: 1in;
  background: linear-gradient(90deg, #3a7a0c, #7fc41a 35%, #a8e61d 55%, rgba(168,230,29,0)); }
.row { flex: 1; display: flex; align-items: flex-end; justify-content: space-between; }
.phone { font: 700 15pt/1.1 "Source Sans 3", sans-serif; letter-spacing: .01em; color: #0d1b30; }
.line { margin-top: .03in; font: 600 8.8pt/1.15 "Source Sans 3", sans-serif; color: #3d4a61; }
.qr { width: .74in; height: .74in; margin: 0 -.02in -.02in 0; }
.qr svg { width: 100%; height: 100%; display: block; }
.note { position: absolute; left: ${LEFT}in; top: .12in; font: 600 8pt "Source Sans 3", sans-serif; color: #d33; }
.note2 { position: absolute; left: ${LEFT}in; bottom: .12in; font: 600 8pt "Source Sans 3", sans-serif; color: #d33; }
</style></head><body>
${mode === 'test' ? '<div class="note">ALIGNMENT TEST. Print at 100% / Actual size on plain paper. Hold it over a real card sheet against a window: red boxes should sit on the card edges.</div><div class="note2">Do not use this page for the real cards.</div>' : ''}
${cards}
<script>document.fonts.ready.then(function () { document.body.dataset.ready = '1'; });</script>
</body></html>`;
}

(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sobolak-cards-'));
  const browser = await chromium.launch();
  const jobs = [
    ['sheet', 'sobolak-business-cards-staples-ST12520-sheet', 8.5, 11],
    ['test', 'sobolak-business-cards-ALIGNMENT-TEST', 8.5, 11],
    ['single', 'sobolak-business-card-single-3.5x2in', CARD_W, CARD_H],
  ];
  for (const [mode, name, w, h] of jobs) {
    const file = path.join(tmp, name + '.html');
    fs.writeFileSync(file, page(mode));
    const ctx = await browser.newContext({ viewport: { width: Math.round(w * 96), height: Math.round(h * 96) }, deviceScaleFactor: mode === 'single' ? 600 / 96 : 1 });
    const p = await ctx.newPage();
    await p.goto('file://' + file);
    await p.waitForFunction(() => document.body.dataset.ready === '1');
    if (mode === 'single') {
      const fit = await p.evaluate(() => {
        const c = document.querySelector('.card').getBoundingClientRect();
        const inset = (sel) => { const r = document.querySelector(sel).getBoundingClientRect(); return { left: +(r.left - c.left).toFixed(1), right: +(c.right - r.right).toFixed(1), top: +(r.top - c.top).toFixed(1), bottom: +(c.bottom - r.bottom).toFixed(1) }; };
        return { logo: inset('.logo svg'), tag: inset('.tag'), phone: inset('.phone'), qr: inset('.qr'), tagWidthOverflow: document.querySelector('.tag').scrollWidth > document.querySelector('.tag').clientWidth };
      });
      console.log('inset from card edge (px at 96/in):', JSON.stringify(fit));
      await p.screenshot({ path: path.join(OUT, name + '.png') });
    }
    await p.pdf({ path: path.join(OUT, name + '.pdf'), width: w + 'in', height: h + 'in', printBackground: true, pageRanges: '1' });
    await ctx.close();
    console.log('built', name);
  }
  await browser.close();
  fs.rmSync(tmp, { recursive: true, force: true });
})();
