// Builds the "now offers computer repair" banner, 36 x 19.2 in (Staples 3' x 1.6').
// Run: node brand/sign/make_repair_sign.js
// Change the wording below and run it again to reprint.
const { chromium } = require('playwright');
const fs = require('fs');
const os = require('os');
const path = require('path');

const LINE_1 = 'Now offering';
const LINE_2 = 'Computer repair';
const BLURB = 'Won&rsquo;t charge? Cracked screen? Running slow? We fix laptops and desktops.';
const CONTACT = 'sobolak.org &nbsp;&middot;&nbsp; sobosobolak@gmail.com';

const W = 36, H = 19.2;
const NAME = 'sobolak-sign-repair-3x1.6ft-36x19.2in';

const ROOT = path.resolve(__dirname, '..', '..');
const OUT = __dirname;

const logo = fs.readFileSync(path.join(ROOT, 'brand/logo/final/sobolak-logo-dark-transparent.svg'), 'utf8')
  .replace(/<svg([^>]*?)\swidth="[^"]*"\sheight="[^"]*"/, '<svg$1');
const font = (f) => 'file://' + path.join(ROOT, 'assets/fonts', f);

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face { font-family: Michroma; src: url("${font('michroma.woff2')}") format("woff2"); }
@font-face { font-family: "Source Sans 3"; src: url("${font('source-sans-3.woff2')}") format("woff2"); font-weight: 200 900; }
@page { size: ${W}in ${H}in; margin: 0; }
* { box-sizing: border-box; margin: 0; }
html, body { width: ${W}in; height: ${H}in; }
body { --h: ${H}in; --w: ${W}in; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.sign {
  width: var(--w); height: var(--h); position: relative; overflow: hidden; color: #fff;
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  background: radial-gradient(70% 85% at 50% 40%, #1b4687 0%, #10264a 45%, #0d1620 100%);
  padding-bottom: calc(var(--h) * .05);
}
.bar { position: absolute; left: 0; right: 0; height: calc(var(--h) * .022);
  background: linear-gradient(90deg, #3a7a0c, #a8e61d 30%, #e4ff9a 50%, #a8e61d 70%, #3a7a0c); }
.bar.top { top: 0; } .bar.bottom { bottom: 0; }
.logo { width: 44%; line-height: 0; }
.logo svg { width: 100%; height: auto; display: block; }
.fit { white-space: nowrap; line-height: 1.15; }
.l1 { margin-top: calc(var(--h) * .035); font-family: Michroma, sans-serif; text-transform: uppercase; letter-spacing: .1em; color: #b8f02f; font-size: 40px; }
.l2 { font-family: Michroma, sans-serif; text-transform: uppercase; letter-spacing: .02em; color: #fff; font-size: 40px;
  text-shadow: 0 .04in .12in rgba(0,0,0,.45); }
.rule { width: 46%; height: calc(var(--h) * .006); margin: calc(var(--h) * .035) 0 calc(var(--h) * .03); border-radius: 99in;
  background: linear-gradient(90deg, rgba(255,255,255,0), #dfe5ec 30%, #ffffff 50%, #dfe5ec 70%, rgba(255,255,255,0)); }
.blurb { font-family: "Source Sans 3", sans-serif; font-weight: 600; font-size: 40px; }
.contact { position: absolute; bottom: calc(var(--h) * .06); left: 0; right: 0; text-align: center;
  font-family: Michroma, sans-serif; letter-spacing: .06em; color: #cfd9e6; font-size: calc(var(--h) * .03); }
</style></head><body>
<div class="sign">
  <div class="bar top"></div>
  <div class="logo">${logo}</div>
  <div class="l1 fit" data-fit=".44">${LINE_1}</div>
  <div class="l2 fit" data-fit=".84">${LINE_2}</div>
  <div class="rule"></div>
  <div class="blurb fit" data-fit=".6">${BLURB}</div>
  <div class="contact">${CONTACT}</div>
  <div class="bar bottom"></div>
</div>
<script>
document.fonts.ready.then(function () {
  var Wd = document.querySelector('.sign').getBoundingClientRect().width;
  document.querySelectorAll('.fit').forEach(function (el) {
    var target = Wd * parseFloat(el.dataset.fit);
    var size = parseFloat(getComputedStyle(el).fontSize);
    el.style.fontSize = (size * target / el.getBoundingClientRect().width) + 'px';
  });
  document.body.dataset.ready = '1';
});
</script></body></html>`;

(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sobolak-repair-sign-'));
  const file = path.join(tmp, 'sign.html');
  fs.writeFileSync(file, html);
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: Math.round(W * 96), height: Math.round(H * 96) } });
  await page.goto('file://' + file);
  await page.waitForFunction(() => document.body.dataset.ready === '1');
  const fit = await page.evaluate(() => {
    const r = (s) => document.querySelector(s).getBoundingClientRect();
    const sign = r('.sign');
    return {
      logoTop: Math.round(r('.logo').top - sign.top),
      blurbBottomToContactTop: Math.round(r('.contact').top - r('.blurb').bottom),
      contactBottomToBar: Math.round(r('.bar.bottom').top - r('.contact').bottom),
      widestLine: Math.round(Math.max(r('.l2').width, r('.blurb').width) / sign.width * 100) + '% of width',
    };
  });
  console.log('layout check (px at 96/in):', JSON.stringify(fit));
  await page.pdf({ path: path.join(OUT, NAME + '.pdf'), width: W + 'in', height: H + 'in', printBackground: true, pageRanges: '1' });
  await browser.close();
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log('built', NAME);
})();
