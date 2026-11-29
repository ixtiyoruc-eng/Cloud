// Hook zoom PRO — asl video ustida, 3D kinetik tipografiya odam ATROFIDA.
// Referens tahlili (hook_zoom_referens.mov, 25 fps):
//  • So'zlar odam atrofida ixcham to'plam: kichik oq (≈28% kenglik), o'rta oq (≈45%), katta rangli (≈85%); har biri boshqa tomondan kiradi
//    (chap-yuqoridan aylanib f1–8, o'ng-pastdan kattadan kichrayib f3–8, chapdan sirpanib f5–14), «!» alohida sakraydi f16.
//  • Odam ortida katta grafik (devordagi logotip), ustida to'r va pastda kvadratlar, sariq-yashil nur izi kesimda.
//  • Kamera faqat Z bo'yicha yuradi (parallaks), oxirida tezlashib yaqinlashadi va so'zlar yoy bo'lib egiladi.
// Foydalanuvchi talabi: sekin zoom-out, so'zlar nutq bilan sinxron, hajmli (extruded) oq/firuza harflar, doodle va texnik grafika,
//  sariq-yashil hajmli nurlar, old va orqa qatlamlar (so'z odam ortidan o'tadi), After Effects darajasi.
import React from 'react';
import {AbsoluteFill, OffthreadVideo, Sequence, interpolate, spring, useCurrentFrame, staticFile, Easing, random} from 'remotion';
import {CameraMotionBlur} from '@remotion/motion-blur';
import {FONT, TEAL, A_SCALE, table, eOut, eIn, clamp, tf, P, camZof, Sticker} from './Hook';

const FPS = 30;
const s2f = (s: number) => Math.round(s * FPS);
export const LIME = '#D4F53C';
const CYAN = '#19E0DA';

// ---- Nutq (birinchi kadr 0–3,29 s, Whisper so'z vaqtlari + ovoz energiyasi; nutq 0,75 s da boshlanadi)
export const SPEECH = {w1: 0.75, w2: 1.28, w3: 1.82, w4: 2.18, w5: 2.7};
const OUT_END = 2.5;          // sekin zoom-out tugashi
const START_SCALE = 1.42;

export const camScale = (f: number, cut: number) => {
  const t = f / FPS;
  const inStart = cut / FPS - (31 - 19.5) / 25; // referensdagi tezlashuvchi kirish 0,46 s
  if (t >= inStart) return {s: table(A_SCALE, 19.5 + (t - inStart) * 25), inK: (t - inStart) / (cut / FPS - inStart), outK: 1};
  const p = interpolate(t, [0, OUT_END], [0, 1], {...clamp, easing: Easing.bezier(0.3, 0, 0.18, 1)});
  return {s: START_SCALE + (1 - START_SCALE) * p, inK: 0, outK: p};
};

// ---- Yoy bo'ylab harflar (har bir harf silindr sirtidek)
const ArcLetters: React.FC<{text: string; c: number; size: number; shown?: number; letter: (i: number) => React.CSSProperties}> = ({text, c, size, shown, letter}) => {
  const n = text.length;
  return (<>{text.split('').map((ch, i) => {
    const u = n > 1 ? (i - (n - 1) / 2) / ((n - 1) / 2) : 0;
    return <span key={i} style={{display: 'inline-block', whiteSpace: 'pre', transformOrigin: '50% 100%',
      opacity: shown === undefined || i < shown ? 1 : 0,
      transform: `translateY(${-c * size * 0.55 * (1 - u * u)}px) rotate(${c * 26 * u}deg) rotateY(${c * 40 * u}deg) scale(${1 + c * 0.16 * Math.abs(u)})`,
      ...letter(i)}}>{ch}</span>;
  })}</>);
};

// ---- Hajmli (extruded) 3D matn: orqaga N qatlam, old yuz gradient + yorug'lik chizig'i, pastda yumshoq soya
type Pal = {face: string; face2: string; side: string; side2: string; rim: string};
export const WHITE: Pal = {face: '#FFFFFF', face2: '#DCE9E8', side: '#9FB3B1', side2: '#2E3E3C', rim: 'rgba(255,255,255,.9)'};
export const CYANP: Pal = {face: '#7FFFF9', face2: CYAN, side: '#0B9E99', side2: '#033B39', rim: 'rgba(220,255,253,.9)'};
const Extrude: React.FC<{text: string; size: number; pal: Pal; c: number; depth?: number; layers?: number; shown?: number; fake?: boolean}> =
  ({text, size, pal, c, depth = 46, layers = 16, shown, fake}) => {
    const base: React.CSSProperties = {fontFamily: FONT, fontWeight: 900, fontSize: size, lineHeight: 1, letterSpacing: '-0.035em', whiteSpace: 'nowrap'};
    const stack = [];
    for (let i = layers; i >= 1; i--) {
      const k = i / layers;
      const col = mix(pal.side, pal.side2, k);
      // fake: orqa qatlamdagi so'z uchun 2D uzun soya (video tekisligi orqasiga chiqmasligi uchun)
      const tr = fake ? `translate(${k * depth * 0.35}px, ${k * depth * 0.5}px)` : `translateZ(${-k * depth}px)`;
      stack.push(<div key={i} style={{...base, position: 'absolute', left: 0, top: 0, transform: tr, color: col}}>
        <ArcLetters text={text} c={c} size={size} shown={shown} letter={() => ({})} /></div>);
    }
    return (
      <div style={{position: 'relative', transformStyle: 'preserve-3d'}}>
        {/* soya: video tekisligiga tushgan yumshoq soya */}
        <div style={{...base, position: 'absolute', left: 0, top: 0, color: 'rgba(0,0,0,.55)', filter: `blur(${size * 0.09}px)`,
          transform: fake ? `translate(${depth * 0.5}px, ${depth * 0.9}px)` : `translateZ(${-depth - 60}px) translate(${size * 0.08}px, ${size * 0.16}px)`}}>
          <ArcLetters text={text} c={c} size={size} shown={shown} letter={() => ({})} /></div>
        {stack}
        <div style={{...base, position: 'relative'}}>
          <ArcLetters text={text} c={c} size={size} shown={shown} letter={() => ({
            backgroundImage: `linear-gradient(175deg, ${pal.face} 0%, ${pal.face} 38%, ${pal.face2} 100%)`,
            WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent',
            WebkitTextStroke: `${Math.max(1.5, size * 0.012)}px ${pal.rim}`,
          })} />
        </div>
      </div>
    );
  };
function mix(a: string, b: string, k: number) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((v, i) => Math.round(v + (pb[i] - v) * k)).join(',')})`;
}

// ---- 3D fazodagi joy: (x,y) markaz, z kameraga yaqinlik; tinch holatda (kamera 100%) aynan (x,y) da ko'rinadi
const At: React.FC<{head: {x: number; y: number}; x: number; y: number; z: number; tr?: string; opacity?: number; filter?: string; children: React.ReactNode}> =
  ({head, x, y, z, tr = '', opacity = 1, filter, children}) => (
    <div style={{position: 'absolute', inset: 0, transformStyle: 'preserve-3d', transformOrigin: `${head.x}px ${head.y}px`,
      transform: `translateZ(${z}px) scale(${(P - z) / P})`, opacity, pointerEvents: 'none'}}>
      <div style={{position: 'absolute', left: x, top: y, transformStyle: 'preserve-3d'}}>
        <div style={{transform: `translate(-50%, -50%) ${tr}`, transformStyle: 'preserve-3d', transformOrigin: '50% 60%', filter}}>{children}</div>
      </div>
    </div>
  );

// Overshoot bilan kirish (spring)
const useSpring = (at: number, damping = 11, stiffness = 120, mass = 0.9) => {
  const f = useCurrentFrame();
  return spring({frame: f - s2f(at), fps: FPS, config: {damping, stiffness, mass}});
};

// ---- Sariq-yashil hajmli nurlar (odam ortida, bosh ortidan taraladi)
const Rays: React.FC<{head: {x: number; y: number}; at: number}> = ({head, at}) => {
  const f = useCurrentFrame();
  const t = f / FPS;
  const a = interpolate(t, [at, at + 0.6], [0, 1], {...clamp, easing: eOut});
  const beams = [];
  for (let i = 0; i < 14; i++) {
    const ang = i * (360 / 14) + random(`ra${i}`) * 18 + t * 9;
    const w = 40 + random(`rw${i}`) * 90;
    const len = 900 + random(`rl${i}`) * 700;
    const fl = 0.55 + 0.45 * Math.sin(t * (2 + random(`rf${i}`) * 3) + i);
    beams.push(<div key={i} style={{position: 'absolute', left: head.x - w / 2, top: head.y - 40, width: w, height: len, transformOrigin: '50% 0%',
      transform: `rotate(${ang}deg)`, opacity: fl * 0.38,
      background: `linear-gradient(180deg, rgba(232,255,120,.95) 0%, rgba(212,245,60,.55) 22%, rgba(212,245,60,0) 100%)`,
      clipPath: 'polygon(42% 0, 58% 0, 100% 100%, 0 100%)'}} />);
  }
  return (
    <AbsoluteFill style={{opacity: a, mixBlendMode: 'screen'}}>
      <AbsoluteFill style={{filter: 'blur(22px)'}}>{beams}</AbsoluteFill>
      {/* bosh ortidagi halo */}
      <div style={{position: 'absolute', left: head.x - 420, top: head.y - 460, width: 840, height: 840, borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(220,255,90,.38) 0%, rgba(212,245,60,.12) 40%, rgba(212,245,60,0) 70%)'}} />
    </AbsoluteFill>
  );
};

// ---- Orqa fon grafikasi: aylanuvchi halqa + doira bo'ylab yozuv (referensdagi devor logotipi o'rnida)
const BackRing: React.FC<{head: {x: number; y: number}; at: number}> = ({head, at}) => {
  const f = useCurrentFrame();
  const p = spring({frame: f - s2f(at), fps: FPS, config: {damping: 14, stiffness: 90}});
  const R = 330;
  const txt = 'PODO MASTER • PODOLOG • OYOQ PARVARISHI •';
  return (
    <div style={{position: 'absolute', left: head.x - R - 60, top: head.y - R - 80, width: 2 * R + 120, height: 2 * R + 120,
      transform: `scale(${p}) rotate(${f * 0.6}deg)`, opacity: 0.85}}>
      <svg viewBox="0 0 780 780" style={{width: '100%', height: '100%', overflow: 'visible'}}>
        <defs><path id="ringp" d="M 390 390 m -300 0 a 300 300 0 1 1 600 0 a 300 300 0 1 1 -600 0" /></defs>
        <circle cx="390" cy="390" r="345" fill="none" stroke={LIME} strokeWidth="3" strokeDasharray="4 14" opacity=".8" />
        <circle cx="390" cy="390" r="262" fill="none" stroke={CYAN} strokeWidth="2" opacity=".55" />
        <text style={{fontFamily: FONT, fontWeight: 900, fontSize: 36}} fill="rgba(212,245,60,.7)">
          <textPath href="#ringp" textLength={1870} lengthAdjust="spacing">{txt}</textPath></text>
      </svg>
    </div>
  );
};

// ---- Doodle'lar (qo'lda chizilgandek: chiziq chiziladi)
const Draw: React.FC<{d: string; at: number; dur?: number; color?: string; w?: number}> = ({d, at, dur = 0.35, color = '#fff', w = 9}) => {
  const f = useCurrentFrame();
  const p = interpolate(f, [s2f(at), s2f(at + dur)], [0, 1], {...clamp, easing: Easing.bezier(0.5, 0, 0.3, 1)});
  if (p <= 0) return null;
  return <path d={d} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" pathLength={1}
    strokeDasharray="1 1" strokeDashoffset={1 - p} style={{filter: 'drop-shadow(0 4px 6px rgba(0,0,0,.45))'}} />;
};
const Star: React.FC<{x: number; y: number; s: number; at: number; color?: string}> = ({x, y, s, at, color = LIME}) => {
  const f = useCurrentFrame();
  const p = spring({frame: f - s2f(at), fps: FPS, config: {damping: 8, stiffness: 180}});
  if (f < s2f(at)) return null;
  const tw = 0.85 + 0.2 * Math.sin((f - s2f(at)) / 2.5);
  return <path transform={`translate(${x} ${y}) scale(${p * tw * s / 20}) rotate(${(f - s2f(at)) * 4})`}
    d="M0 -10 C1.2 -2.5 2.5 -1.2 10 0 C2.5 1.2 1.2 2.5 0 10 C-1.2 2.5 -2.5 1.2 -10 0 C-2.5 -1.2 -1.2 -2.5 0 -10 Z"
    fill="none" stroke={color} strokeWidth={2.2 * 20 / s} strokeLinejoin="round" style={{filter: 'drop-shadow(0 3px 5px rgba(0,0,0,.5))'}} />;
};

// ---- Texnik grafika: yuz atrofida fokus ramkasi, o'lchov chizg'ichi, REC, yorliqlar
const Tech: React.FC<{head: {x: number; y: number}; at: number}> = ({head, at}) => {
  const f = useCurrentFrame();
  const t = f / FPS;
  const p = interpolate(t, [at, at + 0.4], [0, 1], {...clamp, easing: eOut});
  if (p <= 0) return null;
  const W = 400, H = 470, x0 = head.x - W / 2, y0 = head.y - H / 2 - 30;
  const g = 1.25 - 0.25 * p; // ramka kattadan yopiladi
  const c = (dx: number, dy: number, sx: number, sy: number) =>
    <path d={`M ${dx + sx * 60} ${dy} L ${dx} ${dy} L ${dx} ${dy + sy * 60}`} fill="none" stroke="#fff" strokeWidth={5} strokeLinecap="round" />;
  const blink = Math.floor(t * 2.5) % 2 === 0 ? 1 : 0.25;
  return (
    <svg viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0, width: 1080, height: 1920, overflow: 'visible', opacity: p}}>
      <g transform={`translate(${head.x} ${head.y - 30}) scale(${g}) translate(${-head.x} ${-(head.y - 30)})`} style={{filter: 'drop-shadow(0 2px 4px rgba(0,0,0,.6))'}}>
        {c(x0, y0, 1, 1)}{c(x0 + W, y0, -1, 1)}{c(x0, y0 + H, 1, -1)}{c(x0 + W, y0 + H, -1, -1)}
        <line x1={head.x - 14} y1={head.y - 30} x2={head.x + 14} y2={head.y - 30} stroke={LIME} strokeWidth={3} opacity={0.0} />
      </g>
      {/* yorliqlar */}
      <g style={{fontFamily: FONT, fontWeight: 900}} opacity={p}>
        <rect x={x0 - 250} y={y0 + 60} width={220} height={44} rx={22} fill="rgba(0,0,0,.45)" stroke={LIME} strokeWidth={2} />
        <circle cx={x0 - 222} cy={y0 + 82} r={9} fill="#FF4D4D" opacity={blink} />
        <text x={x0 - 202} y={y0 + 92} fill="#fff" fontSize={26} letterSpacing={2}>REC · PODOLOG</text>
        <text x={x0 + W + 18} y={y0 + H + 8} fill={LIME} fontSize={22} letterSpacing={3}>FOCUS 01</text>
      </g>
      {/* o'ng tomonda o'lchov chizg'ichi */}
      <g opacity={p * 0.85}>
        {Array.from({length: 17}).map((_, i) => (
          <line key={i} x1={x0 + W + 22} x2={x0 + W + 22 + (i % 4 === 0 ? 30 : 16)} y1={y0 + 50 + i * 24} y2={y0 + 50 + i * 24}
            stroke="#fff" strokeWidth={i % 4 === 0 ? 3 : 2} opacity={interpolate(t, [at + i * 0.02, at + 0.2 + i * 0.02], [0, 1], clamp)} />))}
      </g>
    </svg>
  );
};

// ---- Old qatlam: kameraga yaqin xira zarrachalar (chuqurlik)
const Bokeh: React.FC<{head: {x: number; y: number}}> = ({head}) => {
  const f = useCurrentFrame();
  const items = [];
  for (let i = 0; i < 9; i++) {
    const z = 520 + random(`bz${i}`) * 520;
    const x = random(`bx${i}`) * 1080;
    const y = 200 + random(`by${i}`) * 1600;
    const s = 26 + random(`bs${i}`) * 60;
    const col = i % 3 === 0 ? CYAN : LIME;
    items.push(<At key={i} head={head} x={x + Math.sin(f / 30 + i) * 30} y={y - f * (0.6 + random(`bv${i}`))} z={z}
      opacity={0.5} filter={`blur(${8 + s / 6}px)`}>
      <div style={{width: s, height: s, borderRadius: '50%', background: col}} /></At>);
  }
  return <>{items}</>;
};

// ---- Ref kvadratlari (sariq-yashil) va to'r — ekran sathida
const LimeSquares: React.FC = () => {
  const f = useCurrentFrame();
  const step = Math.floor(f / 3);
  const cells = [];
  for (let r = 1; r < 3; r++) for (let c = 0; c < 6; c++) {
    if (random(`lq-${step}-${r}-${c}`) <= (r === 2 ? 0.55 : 0.85)) continue;
    cells.push(<div key={`${r}-${c}`} style={{position: 'absolute', left: c * 180, top: 1380 + r * 180, width: 180, height: 180, background: LIME,
      opacity: 0.16 + 0.14 * random(`lo-${step}-${r}-${c}`)}} />);
  }
  return <AbsoluteFill style={{mixBlendMode: 'screen'}}>{cells}</AbsoluteFill>;
};
const FineGrid: React.FC = () => {
  const l = [];
  for (let i = 1; i < 6; i++) l.push(<div key={'v' + i} style={{position: 'absolute', left: i * 180, top: 0, bottom: 0, width: 2, background: 'rgba(255,255,255,.07)'}} />);
  for (let j = 1; j < 11; j++) l.push(<div key={'h' + j} style={{position: 'absolute', top: j * 180, left: 0, right: 0, height: 2, background: 'rgba(255,255,255,.07)'}} />);
  return <AbsoluteFill>{l}</AbsoluteFill>;
};

// ===================== HOOK SAHNASI =====================
export const HookPro: React.FC<{head: {x: number; y: number}; cut: number; bg: React.ReactNode; person: React.ReactNode}> = ({head, cut, bg, person}) => {
  const f = useCurrentFrame();
  const t = f / FPS;
  const {s, inK} = camScale(f, cut);
  const camZ = camZof(s);
  const camRy = interpolate(t, [0, OUT_END], [-5, 0], {...clamp, easing: eOut}) + 3.5 * inK;
  const camRx = interpolate(t, [0, OUT_END], [3, 0], {...clamp, easing: eOut});
  const lens = interpolate(inK, [0.15, 1], [0, 1], {...clamp, easing: eIn});
  const {w1, w2, w3, w4, w5} = SPEECH;

  // --- so'zlar animatsiyasi (spring overshoot)
  const s1 = useSpring(w1 - 0.12, 10, 110);
  const s2 = useSpring(w2 - 0.12, 12, 120);
  const s3 = useSpring(w3 - 0.1, 9, 170);
  const s4 = useSpring(w4 - 0.12, 11, 105);
  const s5 = useSpring(w5 - 0.1, 9, 150);
  const W1 = 'oyoqlaringizni';
  const shown1 = Math.ceil(interpolate(t, [w1 - 0.1, w1 + 0.35], [1, W1.length], clamp));
  const vis = (at: number) => (t >= at - 0.12 ? 1 : 0);
  const bl = (sp: number, k = 10) => `blur(${Math.max(0, 1 - sp) * k}px)`;

  return (
    <AbsoluteFill>
      <CameraMotionBlur shutterAngle={210} samples={10}>
        <AbsoluteFill style={{perspective: P, perspectiveOrigin: `${head.x}px ${head.y}px`, overflow: 'hidden'}}>
          <AbsoluteFill style={{transformStyle: 'preserve-3d', transformOrigin: `${head.x}px ${head.y}px`,
            transform: `translateZ(${camZ}px) rotateY(${camRy}deg) rotateX(${camRx}deg)`}}>
            {/* 1. fon video */}
            <AbsoluteFill style={{filter: 'contrast(1.06) saturate(1.06)'}}>{bg}</AbsoluteFill>
            {/* 2. orqa grafika va 3. nurlar — odam ortida */}
            <div style={{position: 'absolute', inset: 0, transform: `translateZ(2px) scale(${(P - 2) / P})`, transformOrigin: `${head.x}px ${head.y}px`}}><BackRing head={head} at={0.15} /></div>
            <div style={{position: 'absolute', inset: 0, transform: 'translateZ(3px)'}}><Rays head={head} at={0.05} /></div>
            {/* 4. orqa so'z: «qarab» — chap qismi opaning ortida qoladi */}
            <At head={head} x={head.x + 30 + (1 - s2) * 700} y={head.y - 245 + (1 - s2) * 380} z={5}
              tr={`rotate(${4 + (1 - s2) * 30}deg) scale(${1 + (1 - s2) * 1.4})`} opacity={vis(w2)} filter={bl(s2, 14)}>
              <Extrude text="qarab" size={250} pal={WHITE} c={0.1 + lens * 0.3} fake depth={40} layers={12} />
            </At>
            {/* 5. odam (kesib olingan) — orqa qatlamlarni to'sadi */}
            <div style={{position: 'absolute', inset: 0, transform: `translateZ(8px) scale(${(P - 8) / P})`, transformOrigin: `${head.x}px ${head.y}px`}}>{person}</div>
            {/* 6. old so'zlar — hajmli */}
            <At head={head} x={head.x - 60} y={head.y + 240 + (1 - Math.min(s1, 1)) * -520} z={150}
              tr={`rotate(${-11 + (1 - s1) * -75}deg) rotateY(${(1 - s1) * -50}deg)`} opacity={vis(w1)} filter={bl(s1, 8)}>
              <Extrude text={W1} size={92} pal={WHITE} c={0.3 + lens * 0.25} shown={shown1} depth={22} layers={10} />
            </At>
            <At head={head} x={head.x - 250 + (1 - s3) * 520} y={head.y + 610} z={190}
              tr={`rotate(${-7 + (1 - s3) * 40}deg) scale(${0.4 + 0.6 * s3})`} opacity={vis(w3)} filter={bl(s3, 8)}>
              <div style={{padding: '6px 26px 14px', borderRadius: 999, background: 'rgba(5,20,19,.55)', border: `4px solid ${LIME}`, boxShadow: '0 12px 30px rgba(0,0,0,.5)'}}>
                <Extrude text="qachon" size={86} pal={CYANP} c={0} depth={14} layers={8} />
              </div>
            </At>
            <At head={head} x={head.x + 10 - (1 - s4) * 1300} y={head.y + 830} z={300}
              tr={`rotate(${2 - (1 - s4) * 8}deg) rotateY(${(1 - s4) * 70}deg)`} opacity={vis(w4)} filter={bl(s4, 12)}>
              <Extrude text="PARVARISH" size={158} pal={CYANP} c={0.4 + (1 - s4) * 0.3 + lens * 0.45} depth={60} layers={18} />
            </At>
            <At head={head} x={head.x + 120} y={head.y + 1045 + (1 - s5) * 420} z={230}
              tr={`rotateX(${(1 - s5) * -80}deg) rotate(${-4 + (1 - s5) * -10}deg)`} opacity={vis(w5)} filter={bl(s5, 10)}>
              <Extrude text="qildingiz?" size={128} pal={WHITE} c={0.18 + lens * 0.35} depth={34} layers={12} />
            </At>
            {/* 7. doodle'lar va texnik grafika */}
            <At head={head} x={540} y={960} z={110}>
              <svg viewBox="0 0 1080 1920" style={{width: 1080, height: 1920, overflow: 'visible'}}>
                {/* «qachon» dan yuzga qarab egri strelka */}
                <Draw at={w3 + 0.15} dur={0.4} color={LIME} w={8} d={`M ${head.x - 370} ${head.y + 540} C ${head.x - 470} ${head.y + 360}, ${head.x - 420} ${head.y + 160}, ${head.x - 230} ${head.y + 60}`} />
                <Draw at={w3 + 0.5} dur={0.15} color={LIME} w={8} d={`M ${head.x - 290} ${head.y + 40} L ${head.x - 230} ${head.y + 60} L ${head.x - 262} ${head.y + 115}`} />
                {/* PARVARISH tagiga qo'lda chizilgan chiziq */}
                <Draw at={w4 + 0.45} dur={0.4} color={LIME} w={10} d={`M ${head.x - 420} ${head.y + 925} C ${head.x - 150} ${head.y + 900}, ${head.x + 150} ${head.y + 945}, ${head.x + 430} ${head.y + 910}`} />
                {/* diqqat chiziqchalari (bosh yonida, yuzni to'smaydi) */}
                <Draw at={w2 + 0.05} dur={0.2} color="#fff" w={7} d={`M ${head.x + 225} ${head.y - 150} L ${head.x + 275} ${head.y - 205}`} />
                <Draw at={w2 + 0.1} dur={0.2} color="#fff" w={7} d={`M ${head.x + 240} ${head.y - 90} L ${head.x + 310} ${head.y - 110}`} />
                <Draw at={w2 + 0.15} dur={0.2} color="#fff" w={7} d={`M ${head.x + 190} ${head.y - 200} L ${head.x + 205} ${head.y - 265}`} />
                {/* «?» ni aylantirib olgan qo'lda chizilgan doira */}
                <Draw at={w5 + 0.25} dur={0.35} color={CYAN} w={7} d={`M ${head.x + 470} ${head.y + 1005} C ${head.x + 560} ${head.y + 1015}, ${head.x + 560} ${head.y + 1115}, ${head.x + 470} ${head.y + 1125} C ${head.x + 390} ${head.y + 1130}, ${head.x + 380} ${head.y + 1020}, ${head.x + 480} ${head.y + 1000}`} />
                <Star x={head.x - 470} y={head.y + 230} s={46} at={w1 + 0.25} />
                <Star x={head.x + 440} y={head.y + 470} s={36} at={w2 + 0.3} color="#fff" />
                <Star x={head.x - 430} y={head.y + 760} s={54} at={w4 + 0.35} color={CYAN} />
                <Star x={head.x + 430} y={head.y + 735} s={30} at={w4 + 0.5} />
              </svg>
            </At>
            <At head={head} x={540} y={960} z={40}><div style={{position: 'relative', width: 1080, height: 1920}}><Tech head={head} at={0.1} /></div></At>
            {/* klaperbord stiker — yuzning o'ng yonida */}
            <div style={{position: 'absolute', inset: 0, transformStyle: 'preserve-3d', transform: `translateZ(170px) scale(${(P - 170) / P})`, transformOrigin: `${head.x}px ${head.y}px`}}>
              <Sequence from={s2f(w2 + 0.35) - Math.round(tf(5.2))} layout="none">
                <div style={{position: 'absolute', left: head.x + 215 - 720, top: head.y - 10 - 610, width: 1080, height: 1920}}><Sticker /></div>
              </Sequence>
            </div>
            {/* 8. old qatlam zarrachalari */}
            <Bokeh head={head} />
          </AbsoluteFill>
        </AbsoluteFill>
      </CameraMotionBlur>
      <FineGrid />
      <LimeSquares />
      {/* kinematik vinyetka */}
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 42%, rgba(0,0,0,0) 55%, rgba(0,0,0,.45) 100%)'}} />
    </AbsoluteFill>
  );
};

// Fon videosi va kesib olingan odam (mainHi.mp4 / personHi.webm, 30 fps, 0–6,8 s)
export const HiBg: React.FC<{from?: number}> = ({from = 0}) => (
  <OffthreadVideo src={staticFile('mainHi.mp4')} startFrom={from} muted style={{width: 1080, height: 1920}} />
);
export const HiPerson: React.FC<{from?: number}> = ({from = 0}) => (
  <OffthreadVideo src={staticFile('personHi.webm')} startFrom={from} muted transparent style={{width: 1080, height: 1920}} />
);
