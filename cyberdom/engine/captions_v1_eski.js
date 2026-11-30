// Cyber Dom — kinetic captions engine (shared by the preview page and the 4K renderer)
// Coordinates are in a 2160x3840 design space; the caller scales the context.
(function (root) {
  const RED = '#F42818';      // logo red (sampled)
  const WHITE = '#FFFFFF';    // logo white
  const W = 2160, H = 3840;

  // Instagram Reels safe zone (1080x1920 spec x2): top 500, bottom 840, left 120, right 240
  const SAFE = { top: 500, bottom: H - 840, left: 120, right: W - 240 };
  const CX = (SAFE.left + SAFE.right) / 2 + 20; // block centre, nudged off the right-hand buttons
  const CY = 2600;                                // block centre (below face, above IG caption area)

  const FONT = '"Inter Display","Inter",sans-serif';
  const SIZE = 132, ROLL_SIZE = 176, LINE = 1.12;

  // ---------- caption data (word start times from ASR, seconds) ----------
  // h:1 = brand-red highlight. Groups leave at `out`.
  const G = [
    { out: 1.24, lines: [[['Mana', 0.02], ['shunaqa', 0.30]], [['mozzila', 0.64, 1], ['bilan', 1.00]]] },
    { out: 2.72, lines: [[['kelib', 1.26], ['kompyuter', 1.52]], [["o'ynayman", 2.02], ['desangizlar,', 2.38]]] },
    { out: 3.24, lines: [[['Cyber', 2.76, 1], ["Dom'da", 3.00, 1]]] },
    { out: 4.66, lines: [[['mana', 3.26], ['shunaqa', 3.40]], [['elite', 3.54, 1], ['xonalarimiz', 3.86], ['bor!', 4.24]]] },
    { out: 6.36, lines: [[['Karochi,', 4.74]], [["tog'aning", 5.30], ['jiyanlari,', 5.76]]] },
    { out: 8.06, lines: [[["zo'r", 6.40], ['aksiya', 6.62, 1]], [["qo'yib", 7.28], ['beramiz!', 7.54]]] },
    { out: 9.96, lines: [[['Ertadan,', 8.16]], [['dekabrning', 8.72], ['biridan', 9.38]]] },
    { roll: true, out: 14.22, items: [['31-dekabrgacha', 10.0, 1], ['50 → +20', 11.74], ['100 → +100', 13.04]] },
    { out: 15.12, lines: [[['dalshe', 14.28]], [['ketaveradi...', 14.62]]] },
    { out: 15.84, lines: [[['Qanchalik', 15.16], ["ko'p", 15.42]], [["to'lasangiz,", 15.60]]] },
    { out: 17.96, lines: [[['shunchalik', 15.86]], [["ko'p", 16.76, 1], ['pul', 17.00, 1], ['tushaveradi!', 17.10]]] },
    { out: 19.64, lines: [[['Kelasiz', 18.10]], [['Cyber', 18.68, 1], ["Dom'ga,", 18.94, 1]]] },
    { out: 21.70, lines: [[['masalan,', 19.70]], [['olib', 20.62], ['chiqib', 21.00], ["ko'ramiz", 21.22]]] },
    { out: 22.96, lines: [[['Mutlaqo', 21.78, 1]], [['aldovsiz!', 22.04, 1]]] },
  ];

  // ---------- easing ----------
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const outExpo = x => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x));
  const outCubic = x => 1 - Math.pow(1 - x, 3);
  const inCubic = x => x * x * x;
  const outBack = x => { const c = 1.9; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
  const mix = (a, b, k) => a + (b - a) * k;
  function mixColor(c1, c2, k) {
    const p = c => [1, 3, 5].map(i => parseInt(c.substr(i, 2), 16));
    const A = p(c1), B = p(c2);
    return `rgb(${A.map((v, i) => Math.round(mix(v, B[i], k))).join(',')})`;
  }

  const IN = 0.34;    // word entry duration
  const OUT = 0.22;   // group exit duration

  let layoutCache = null;
  let K = 1; // device px per design px (shadowBlur & filter ignore transforms)
  function layout(ctx) {
    if (layoutCache) return layoutCache;
    const L = [];
    ctx.save();
    for (const g of G) {
      if (g.roll) {
        ctx.font = `700 ${ROLL_SIZE}px ${FONT}`;
        g.items.forEach(it => { it.w = ctx.measureText(it[0]).width; });
        L.push(g); continue;
      }
      ctx.font = `700 ${SIZE}px ${FONT}`;
      const space = SIZE * 0.24;
      const lh = SIZE * LINE;
      const top = CY - (g.lines.length * lh) / 2 + lh / 2;
      g.words = [];
      g.lines.forEach((ln, li) => {
        const ws = ln.map(w => ctx.measureText(w[0]).width);
        const tot = ws.reduce((a, b) => a + b, 0) + space * (ln.length - 1);
        let x = CX - tot / 2;
        ln.forEach((w, wi) => {
          g.words.push({ text: w[0], s: w[1], hl: !!w[2], x: x + ws[wi] / 2, y: top + li * lh, w: ws[wi] });
          x += ws[wi] + space;
        });
      });
      L.push(g);
    }
    ctx.restore();
    layoutCache = L; return L;
  }

  // draw one word with glow / flash. a = alpha, blur in px, col = fill
  function drawWord(ctx, text, x, y, size, opt) {
    const { a, blur, col, scale, glowCol, glow, flash } = opt;
    if (a <= 0.003) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.font = `700 ${size}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.letterSpacing = `${-0.02 * size}px`;
    if (blur > 0.4) ctx.filter = `blur(${(blur * K).toFixed(2)}px)`;
    ctx.globalAlpha = a;
    // 1) soft dark shadow for legibility on bright areas
    ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = size * 0.32 * K; ctx.shadowOffsetY = size * 0.05 * K;
    ctx.fillStyle = col; ctx.fillText(text, 0, 0);
    // 2) subtle glow
    ctx.shadowOffsetY = 0;
    ctx.shadowColor = glowCol; ctx.shadowBlur = size * (0.22 + 0.6 * flash) * glow * K;
    ctx.globalAlpha = a * (0.55 + 0.45 * flash);
    ctx.fillText(text, 0, 0);
    // 3) flash: white hot core that decays
    if (flash > 0.01) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.shadowColor = 'rgba(255,255,255,0.9)'; ctx.shadowBlur = size * 0.9 * flash * K;
      ctx.globalAlpha = a * flash * 0.85;
      ctx.fillStyle = '#ffffff'; ctx.fillText(text, 0, 0);
    }
    ctx.restore();
  }

  function wordState(t, s, hl) {
    const k = clamp((t - s) / IN);
    const e = outExpo(k);
    const tintK = outCubic(clamp((t - s) / (IN * 1.6)));
    const flashK = clamp((t - s) / 0.42);
    return {
      a: clamp((t - s) / (IN * 0.55)),
      dy: (1 - e) * SIZE * 0.55,
      dx: (1 - e) * SIZE * 0.10,
      blur: (1 - e) * 26,
      scale: hl ? mix(0.82, 1, outBack(k)) : mix(0.9, 1, e),
      col: hl ? mixColor('#FFFFFF', RED, tintK) : mixColor(RED, WHITE, tintK),
      flash: t >= s ? (hl ? 1 : 0.45) * Math.pow(1 - flashK, 2.2) : 0,
      on: t >= s - 0.001,
    };
  }

  function exitState(t, out) {
    const k = clamp((t - (out - OUT)) / OUT);
    const e = inCubic(k);
    return { a: 1 - e, blur: e * 30, dy: -e * SIZE * 0.45, scale: mix(1, 1.04, e) };
  }

  function draw(ctx, t) {
    const L = layout(ctx);
    for (const g of L) {
      if (g.roll) { drawRoll(ctx, g, t); continue; }
      const first = g.words[0].s;
      if (t < first - 0.01 || t > g.out) continue;
      const ex = exitState(t, g.out);
      for (const w of g.words) {
        if (t < w.s) continue;
        const st = wordState(t, w.s, w.hl);
        drawWord(ctx, w.text, w.x + st.dx, w.y + st.dy + ex.dy, SIZE, {
          a: st.a * ex.a, blur: st.blur + ex.blur, col: st.col, scale: st.scale * ex.scale,
          glowCol: w.hl ? 'rgba(244,40,24,0.95)' : 'rgba(255,255,255,0.55)', glow: w.hl ? 1.3 : 0.8,
          flash: st.flash,
        });
      }
    }
  }

  // Vertical roll (reference "Motion / Design / Ideas"): active item sharp in the centre,
  // previous slides up and blurs, next peeks from below blurred.
  function drawRoll(ctx, g, t) {
    const items = g.items, n = items.length;
    if (t < items[0][1] - 0.25 || t > g.out) return;
    const step = ROLL_SIZE * 1.25;
    // continuous position p: index of active item, eased between switch times
    let p = 0;
    for (let i = 1; i < n; i++) p += outExpo(clamp((t - items[i][1] + 0.04) / 0.38));
    const ex = exitState(t, g.out);
    const enter = outExpo(clamp((t - items[0][1] + 0.12) / 0.42));
    for (let i = 0; i < n; i++) {
      const d = i - p;                  // 0 active, -1 above, +1 below
      const ad = Math.abs(d);
      if (ad > 1.6) continue;
      const it = items[i];
      const y = CY + d * step + (1 - enter) * ROLL_SIZE * 0.6 + ex.dy;
      const activeK = clamp(1 - ad);
      const a = clamp(1 - ad * 0.62) * (i === 0 ? enter : 1) * ex.a * (ad > 1.15 ? clamp((1.6 - ad) / 0.45) : 1);
      const hl = !!it[2];
      const since = t - it[1];
      const fl = since >= 0 ? Math.pow(1 - clamp(since / 0.45), 2.2) * (hl ? 1 : 0.6) : 0;
      const size = ROLL_SIZE * mix(0.74, 1, activeK);
      drawWord(ctx, it[0], CX, y, size, {
        a, blur: ad * 16 + (1 - enter) * 24 + ex.blur, scale: (hl && since >= 0 ? mix(0.86, 1, outBack(clamp(since / IN))) : 1) * ex.scale,
        col: hl ? mixColor('#FFFFFF', RED, clamp(activeK * 1.2)) : mixColor('#BBBBBB', WHITE, activeK),
        glowCol: hl ? 'rgba(244,40,24,0.95)' : 'rgba(255,255,255,0.55)', glow: hl ? 1.3 : 0.8, flash: fl * activeK,
      });
    }
  }

  // SFX cue list (time, sample, gain dB) — derived from the same timings
  function cues() {
    const out = [];
    const pops = ['pop_04', 'pop_03', 'pop_17', 'pop_05', 'pop_16', 'pop_18'];
    let pi = 0;
    for (const g of G) {
      if (g.roll) {
        g.items.forEach((it, i) => {
          out.push([it[1] - 0.06, i === 0 ? 'pop_07' : 'pop_13', -6]);
          if (it[2]) out.push([it[1], 'pop_00', -4]);
        });
        continue;
      }
      g.lines.flat().forEach((w, i) => {
        if (w[2]) out.push([w[1], 'pop_00', -4]);
        else out.push([w[1], pops[pi++ % pops.length], i === 0 ? -5 : -8]);
      });
    }
    return out;
  }

  root.Captions = { draw, cues, W, H, SAFE, G, RED, resetLayout: () => { layoutCache = null; }, setScale: k => { K = k; } };
})(typeof window !== 'undefined' ? window : globalThis);
