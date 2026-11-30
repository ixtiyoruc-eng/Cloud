// usage: node render.js <outdir> <fps> <from> <to> [times...]
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
(async () => {
  const [outdir, fps, from, to, ...times] = process.argv.slice(2);
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 400, height: 400 } });
  const eng = fs.readFileSync(require('path').join(__dirname,'..','engine','captions.js'), 'utf8');
  await p.setContent(`<html><body style="margin:0;background:transparent"><canvas id=c width=2160 height=3840></canvas><div style="font:700 20px 'Inter'">x</div><script>${eng}</script><script>Captions.setTrack(${fs.readFileSync(process.env.TRACK || require('path').join(__dirname,'..','engine','track.json'),'utf8')})</script></body></html>`);
  await p.evaluate(() => document.fonts.ready);
  await p.evaluate(() => document.fonts.load("700 150px 'Inter'"));
  const list = times.length ? times.map(Number) : [];
  if (!list.length) for (let i = +from; i < +to; i++) list.push(i);
  fs.mkdirSync(outdir, { recursive: true });
  let k = 0;
  for (const item of list) {
    const t = times.length ? item : item / +fps;
    const name = times.length ? `t_${t.toFixed(2)}.png` : `f_${String(item).padStart(4, '0')}.png`;
    const data = await p.evaluate((t) => {
      const c = document.getElementById('c'), x = c.getContext('2d');
      x.clearRect(0, 0, c.width, c.height); Captions.draw(x, t);
      return c.toDataURL('image/png');
    }, t);
    fs.writeFileSync(path.join(outdir, name), Buffer.from(data.split(',')[1], 'base64'));
    if (++k % 50 === 0) console.log('frame', k);
  }
  await b.close();
})();
