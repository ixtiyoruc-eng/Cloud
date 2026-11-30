// Cyber Dom — kinetic captions engine v2 (shared by the preview page and the 4K renderer)
// Style follows the reference: a vertical roll. The active line is sharp; the previous
// line sits above it, the next one peeks from below, both grey and heavily blurred.
// The whole stack is pinned to the speaker's face (YuNet track, smoothed).
(function (root) {
  const RED = '#F42818';      // logo red (sampled)
  const W = 2160, H = 3840;
  const SAFE = { top: 500, bottom: H - 840, left: 120, right: W - 240 }; // IG Reels safe zone @4K

  const FONT = '"Inter","Inter Display",sans-serif';
  const SIZE = 150;          // active line
  const TRACK = -0.028;      // letter-spacing (em), SF-Pro-like tight setting
  const SPACE = 0.2;         // word gap (em)
  const STEP = SIZE * 1.22;  // distance between stacked lines

  // ---------- caption data: stacks of lines, lines of [word, start, highlight] ----------
  const S = [
    { out: 4.66, lines: [
      [['Inashunin', 0.02]],
      [['mozzila', 0.64, 1]],
      [['bilan', 1.00], ['kelib', 1.26]],
      [['kompyuter', 1.52]],
      [["o'ynayman", 2.02]],
      [['desangizlar,', 2.38]],
      [['Cyber', 2.76, 1], ["Dom'da", 3.00, 1]],
      [['inashunin', 3.26]],
      [['elite', 3.54, 1]],
      [['xonalarimiz', 3.86], ['bor!', 4.24]],
    ] },
    { out: 8.06, lines: [
      [['Karochi,', 4.74]],
      [["tog'aning", 5.30]],
      [['jiyanlari,', 5.76]],
      [["zo'r", 6.40], ['aksiya', 6.62, 1]],
      [["qo'yib", 7.28], ['beramiz!', 7.54]],
    ] },
    { out: 11.5, lines: [
      [['Ertadan,', 8.16]],
      [['dekabrning', 8.72]],
      [['biridan', 9.38]],
      [['31-dekabrgacha', 10.0, 1]],
    ] },
    { out: 15.1, lines: [
      [['50', 11.74, 1], ['→', 12.10], ['+20', 12.42, 1]],
      [['100', 13.04, 1], ['→', 13.40], ['+100', 13.70, 1]],
      [['dalshe', 14.28]],
      [['ketaveradi...', 14.62]],
    ] },
    { out: 17.96, lines: [
      [['Qanchalik', 15.16], ["ko'p", 15.42]],
      [["to'lasangiz,", 15.60]],
      [['shunchalik', 15.86]],
      [["ko'p", 16.76, 1], ['pul', 17.00, 1]],
      [['tushaveradi!', 17.10]],
    ] },
    { out: 21.7, lines: [
      [['Kelasiz', 18.10]],
      [['Cyber', 18.68, 1], ["Dom'ga,", 18.94, 1]],
      [['Bosasla,', 19.70]],
      [['account', 20.08, 1]],
      [["yo'q", 20.32], ["bo'sa", 20.46]],
      [['ochib', 20.62], ['beramiz!', 21.00]],
    ] },
    { out: 22.96, lines: [
      [['Mut', 21.78, 1], ['account', 21.92, 1], ['ochish.', 22.10]],
    ] },
  ];

  // ---------- helpers ----------
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const outExpo = x => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x));
  const outCubic = x => 1 - Math.pow(1 - x, 3);
  const inCubic = x => x * x * x;
  const outBack = x => { const c = 1.7; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
  const mix = (a, b, k) => a + (b - a) * k;
  const hex = c => [1, 3, 5].map(i => parseInt(c.substr(i, 2), 16));
  const mixRGB = (A, B, k) => A.map((v, i) => mix(v, B[i], k));
  const css = A => `rgb(${A.map(Math.round).join(',')})`;

  // face-pinned anchor ({fps, x:[], y:[]} set by the host); fallback = centre of safe area
  let TR = null;
  function anchor(t) {
    if (!TR) return [1060, 2100];
    const f = clamp(t * TR.fps, 0, TR.x.length - 1), i = Math.floor(f), k = f - i, j = Math.min(i + 1, TR.x.length - 1);
    return [mix(TR.x[i], TR.x[j], k), mix(TR.y[i], TR.y[j], k)];
  }

  let K = 1;            // device px per design px (shadowBlur & filter ignore transforms)
  let laid = false;
  function layout(ctx) {
    if (laid) return;
    ctx.save();
    ctx.font = `700 ${SIZE}px ${FONT}`;
    ctx.letterSpacing = `${TRACK * SIZE}px`;
    for (const st of S) {
      st.L = st.lines.map(ln => {
        const ws = ln.map(w => ctx.measureText(w[0]).width + TRACK * SIZE); // drop trailing tracking
        const tot = ws.reduce((a, b) => a + b, 0) + SPACE * SIZE * (ln.length - 1);
        let x = -tot / 2;
        const words = ln.map((w, i) => { const o = { text: w[0], s: w[1], hl: !!w[2], cx: x + ws[i] / 2 }; x += ws[i] + SPACE * SIZE; return o; });
        return { s: ln[0][1], words };
      });
    }
    ctx.restore();
    laid = true;
  }

  function drawText(ctx, text, x, y, scale, o) {
    if (o.a <= 0.003) return;
    ctx.save();
    ctx.translate(x, y); ctx.scale(scale, scale);
    ctx.font = `700 ${SIZE}px ${FONT}`;
    ctx.letterSpacing = `${TRACK * SIZE}px`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (o.blur > 0.4) ctx.filter = `blur(${(o.blur * K).toFixed(2)}px)`;
    // soft dark under-shadow keeps white legible on bright wood / lamp
    ctx.globalAlpha = o.a;
    ctx.shadowColor = `rgba(0,0,0,${0.5 * o.sharp})`; ctx.shadowBlur = SIZE * 0.28 * K; ctx.shadowOffsetY = SIZE * 0.04 * K;
    ctx.fillStyle = o.col; ctx.fillText(text, 0, 0);
    // subtle glow (stronger on brand-red words), boosted by the flash
    if (o.sharp > 0.05) {
      ctx.shadowOffsetY = 0;
      ctx.shadowColor = o.hl ? 'rgba(244,40,24,0.9)' : 'rgba(255,255,255,0.45)';
      ctx.shadowBlur = SIZE * (o.hl ? 0.32 : 0.18) * (1 + 1.8 * o.flash) * K;
      ctx.globalAlpha = o.a * o.sharp * (o.hl ? 0.75 : 0.45);
      ctx.fillText(text, 0, 0);
    }
    if (o.flash > 0.01) {         // flash: hot white bloom that decays
      ctx.globalCompositeOperation = 'lighter';
      ctx.shadowColor = 'rgba(255,255,255,0.95)'; ctx.shadowBlur = SIZE * 0.8 * o.flash * K;
      ctx.globalAlpha = o.a * o.flash * 0.8;
      ctx.fillStyle = '#ffffff'; ctx.fillText(text, 0, 0);
    }
    ctx.restore();
  }

  const ROLL = 0.36, WIN = 0.3, OUT = 0.24;

  function drawStack(ctx, st, t) {
    const L = st.L, n = L.length;
    if (t < L[0].s - WIN || t > st.out) return;
    let p = 0;                                                     // continuous roll position
    for (let i = 1; i < n; i++) p += outExpo(clamp((t - L[i].s + 0.05) / ROLL));
    const ex = inCubic(clamp((t - (st.out - OUT)) / OUT));       // stack exit
    const [ax, ay] = anchor(t);
    for (let i = 0; i < n; i++) {
      const d = i - p, ad = Math.abs(d);
      if (ad > 1.7) continue;
      const ln = L[i];
      // the next line peeks in (blurred) only shortly before it is spoken
      const peek = i === 0 ? outCubic(clamp((t - ln.s + WIN) / WIN)) : (d > 0 ? clamp((t - ln.s + WIN + 0.2) / (WIN + 0.2)) : 1);
      if (peek <= 0) continue;
      const act = clamp(1 - ad);                                   // 1 = active line
      const lineA = clamp(1 - ad * 0.25) * (ad > 1.2 ? clamp((1.7 - ad) / 0.5) : 1) * peek * (1 - ex);
      const lineBlur = ad * 13 + (1 - peek) * 18 + ex * 30;
      const lineScale = mix(0.84, 1, act) * (1 + ex * 0.05);
      const y = ay + d * STEP - ex * SIZE * 0.5;
      for (const w of ln.words) {
        const since = t - w.s;
        const spoken = since >= 0;
        if (!spoken && act > 0.6) continue;                       // active line builds word by word
        const k = spoken ? clamp(since / 0.32) : 0, e = outExpo(k);
        const enterA = spoken ? clamp(since / 0.14) : 0.55;
        const wBlur = spoken ? (1 - e) * 16 : 10;
        const dy = spoken ? (1 - e) * SIZE * 0.35 : 0;
        const tint = spoken ? outCubic(clamp(since / 0.45)) : 1;
        const base = hex(w.hl ? RED : '#FFFFFF');
        const settled = mixRGB(hex(w.hl ? '#FFFFFF' : RED), base, tint); // words arrive tinted, settle to final colour
        const col = css(mixRGB(hex('#D2D2D2'), settled, act));           // inactive lines go grey
        const flash = spoken ? (w.hl ? 1 : 0.35) * Math.pow(1 - clamp(since / 0.4), 2.2) * act : 0;
        const pop = w.hl && spoken ? mix(0.88, 1, outBack(k)) : mix(0.94, 1, e);
        drawText(ctx, w.text, ax + w.cx * lineScale, y + dy * act, lineScale * pop, {
          a: lineA * (spoken ? enterA : (d > 0 ? 0.9 : 0)), blur: lineBlur + wBlur * act, col, hl: w.hl,
          sharp: act * (1 - ex), flash,
        });
      }
    }
  }

  function draw(ctx, t) {
    layout(ctx);
    for (const st of S) drawStack(ctx, st, t);
  }

  // SFX cue list [time, sample, gain dB]
  function cues() {
    const out = [], pops = ['pop_04', 'pop_03', 'pop_17', 'pop_05', 'pop_16', 'pop_18'], sw = ['pop_07', 'pop_13'];
    let pi = 0, si = 0;
    for (const st of S) st.lines.forEach((ln, li) => {
      if (li > 0) out.push([ln[0][1] - 0.05, sw[si++ % 2], -10]);
      ln.forEach(w => {
        if (w[0] === '→') return;
        if (w[2]) out.push([w[1], 'pop_00', -6]);
        else out.push([w[1], pops[pi++ % pops.length], -9]);
      });
    });
    return out;
  }

  root.Captions = { draw, cues, W, H, SAFE, S, RED,
    setTrack: tr => { TR = tr; }, setScale: k => { K = k; }, resetLayout: () => { laid = false; } };
})(typeof window !== 'undefined' ? window : globalThis);
