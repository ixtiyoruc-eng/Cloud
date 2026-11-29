// Hook zoom — faqat referensdagi elementlar (hook_zoom_referens.mov, tinch kadr f18 1080×1920 da o'lchangan):
//  kichik oq so'z  «Shogirt»  markaz ≈(560, 900),  +14°, kenglik ≈280 px
//  o'rta oq so'z   «qilib»    markaz ≈(410, 1100), −4°,  kenglik ≈340 px
//  katta so'z      «olaman!»  markaz ≈(550, 1310), −4°, yoy, sariq-yashil, kenglik ≈920 px
//  stiker (klaperbord)        markaz ≈(740, 1040), −12°, sariq-yashil kontur, 2 yulduzcha
//  ingichka to'r, pastda zaytun-yashil kvadratlar; kesimda sariq nur izi.
// Kirish usullari referensdan: 1) aylanib tushadi, harflar ochiladi; 2) o'ng-pastdan kattadan kichrayadi; 3) chapdan sirpanadi, «!» sakraydi.
// Foydalanuvchi talabi: sekin zoom-out, so'zlar nutq bilan, yumshoq (silliq) blur. Ortiqcha element yo'q.
import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame, Easing, random} from 'remotion';
import {CameraMotionBlur} from '@remotion/motion-blur';
import {FONT, A_SCALE, table, clamp, P, camZof, Arc} from './Hook';

const FPS = 30;
export const LIME = '#D4F53C';
const SQ = '#8FA62E'; // referensdagi kvadratlar rangi (zaytun-yashil)

// Nutq (1-kadr): «oyoqlaringizni» 0,75 · «qachon» 1,82 · «parvarish» 2,18 (Whisper + ovoz energiyasi)
export const HOOK_T = {w1: 0.75, w2: 1.82, w3: 2.18, mark: 2.75, sticker: 1.28};
const OUT_END = 2.5, START = 1.42;
const ease = Easing.bezier(0.22, 1, 0.36, 1); // yumshoq ease-out

const cam = (f: number, cut: number) => {
  const t = f / FPS;
  const inStart = cut / FPS - (31 - 19.5) / 25;
  if (t >= inStart) return {s: table(A_SCALE, 19.5 + (t - inStart) * 25), k: (t - inStart) / (cut / FPS - inStart), out: 1};
  const p = interpolate(t, [0, OUT_END], [0, 1], {...clamp, easing: Easing.bezier(0.33, 0, 0.2, 1)});
  return {s: START + (1 - START) * p, k: 0, out: p};
};

// Referensdagidek: oq harflarda pastki-o'ngga ingichka kulrang qalinlik (hajm), ostida yumshoq soya
const depth = (color: string, n: number) => {
  const side = color === '#fff' ? ['#D9DEDE', '#B9C0C0', '#9AA2A2', '#7F8787', '#6A7171', '#5A6060'] : ['#B6D433', '#9DB82B', '#859C24', '#6F831E', '#5E6F19', '#4F5D15'];
  return side.slice(0, n).map((c, i) => `${(i + 1) * 0.9}px ${(i + 1) * 1.3}px 0 ${c}`).join(', ');
};
const text = (size: number, color: string): React.CSSProperties => ({
  fontFamily: FONT, fontWeight: 900, fontSize: size, lineHeight: 1, color, whiteSpace: 'nowrap', letterSpacing: '-0.03em',
  textShadow: `${depth(color, Math.round(size / 30))}, 0 12px 26px rgba(0,0,0,.45)`,
});

// 3D fazodagi so'z: markazi (x, y), z — chuqurlik (parallaks)
const W: React.FC<{head: {x: number; y: number}; x: number; y: number; z: number; tr: string; blur: number; op: number; children: React.ReactNode}> =
  ({head, x, y, z, tr, blur, op, children}) => (
    <div style={{position: 'absolute', inset: 0, transformStyle: 'preserve-3d', transformOrigin: `${head.x}px ${head.y}px`,
      transform: `translateZ(${z}px) scale(${(P - z) / P})`, opacity: op}}>
      <div style={{position: 'absolute', left: x, top: y}}>
        <div style={{transform: `translate(-50%, -50%) ${tr}`, transformOrigin: '50% 60%', filter: `blur(${blur}px)`}}>{children}</div>
      </div>
    </div>
  );

// Klaperbord stiker (referensdagi «MAKING OF» o'rnida «PODOLOG / MASLAHATI»)
const Sparkle: React.FC<{x: number; y: number; s: number; d: number}> = ({x, y, s, d}) => {
  const f = useCurrentFrame();
  return (
    <svg viewBox="-10 -10 20 20" style={{position: 'absolute', left: x, top: y, width: s, height: s, transform: `scale(${0.85 + 0.2 * Math.sin((f + d) / 2.4)})`}}>
      <path d="M0 -9 C1 -2 2 -1 9 0 C2 1 1 2 0 9 C-1 2 -2 1 -9 0 C-2 -1 -1 -2 0 -9 Z" fill="none" stroke={LIME} strokeWidth={1.7} strokeLinejoin="round" />
    </svg>
  );
};
const Clapper: React.FC = () => (
  <div style={{position: 'relative', width: 230, height: 210}}>
    <svg viewBox="0 0 330 300" style={{width: '100%', height: '100%', overflow: 'visible', filter: 'drop-shadow(0 6px 12px rgba(0,0,0,.45))'}}>
      <g fill="none" stroke={LIME} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round">
        <path d="M36 74 L292 56 L300 254 L46 266 Z" />
        <path d="M36 74 L28 26 L284 10 L292 56" />
        <path d="M70 22 L96 70 M128 18 L154 66 M186 14 L212 62 M244 12 L268 58" />
      </g>
      <text x="164" y="160" textAnchor="middle" fill={LIME} style={{fontFamily: FONT, fontWeight: 900, fontSize: 44}} transform="rotate(-4 164 160)">PODOLOG</text>
      <text x="168" y="214" textAnchor="middle" fill={LIME} style={{fontFamily: FONT, fontWeight: 900, fontSize: 40}} transform="rotate(-4 168 214)">MASLAHATI</text>
    </svg>
    <Sparkle x={250} y={-26} s={62} d={0} />
    <Sparkle x={-36} y={190} s={50} d={5} />
  </div>
);

const Grid: React.FC = () => {
  const l = [];
  for (let i = 1; i < 6; i++) l.push(<div key={'v' + i} style={{position: 'absolute', left: i * 180, top: 0, bottom: 0, width: 2, background: 'rgba(255,255,255,.08)'}} />);
  for (let j = 1; j < 11; j++) l.push(<div key={'h' + j} style={{position: 'absolute', top: j * 180, left: 0, right: 0, height: 2, background: 'rgba(255,255,255,.08)'}} />);
  return <AbsoluteFill>{l}</AbsoluteFill>;
};
// Kvadratlar — foydalanuvchi skrinshotidan o'lchangan (1080×1920): chap chetda bitta, pastki qatorda uchta; har 3 kadrda yonib-o'chadi
const RECTS: [number, number, number, number][] = [[0, 1087, 85, 249], [0, 1549, 82, 237], [310, 1549, 458, 237], [997, 1549, 83, 237], [997, 1087, 83, 249], [768, 1549, 229, 237]];
const Squares: React.FC = () => {
  const f = useCurrentFrame();
  const step = Math.floor(f / 3);
  return <AbsoluteFill>{RECTS.map(([x, y, w, h], i) => (random(`sq-${step}-${i}`) < (i < 4 ? 0.3 : 0.7) ? null :
    <div key={i} style={{position: 'absolute', left: x, top: y, width: w, height: h, background: SQ, opacity: 0.78}} />))}</AbsoluteFill>;
};

export const HookRef: React.FC<{head: {x: number; y: number}; cut: number; bg: React.ReactNode; words: [string, string, string]; mark: string}> =
  ({head, cut, bg, words, mark}) => {
    const f = useCurrentFrame();
    const t = f / FPS;
    const {s, k, out} = cam(f, cut);
    const camZ = camZof(s);
    const camRy = -4 * (1 - out) + 3 * k;
    const lens = interpolate(k, [0.15, 1], [0, 1], {...clamp, easing: Easing.bezier(0.55, 0, 0.85, 0.35)});
    const {w1, w2, w3} = HOOK_T;
    const [a, b, c] = words;
    const dx = head.x - 540; // referensdagi odam markazi x=540 — bizda yuz markaziga suriladi

    // 1) kichik so'z: harflar ochiladi, −60°→+14° aylanib, yuqoridan tushadi (0,5 s)
    const p1 = interpolate(t, [w1 - 0.1, w1 + 0.4], [0, 1], {...clamp, easing: ease});
    const shown = Math.ceil(interpolate(t, [w1 - 0.08, w1 + 0.3], [1, a.length], clamp));
    // 2) o'rta so'z: o'ng-pastdan 2,4× katta va xira holda kichrayib joyiga tushadi (0,45 s)
    const p2 = interpolate(t, [w2 - 0.1, w2 + 0.35], [0, 1], {...clamp, easing: ease});
    // 3) katta so'z: chapdan sirpanib kiradi (0,5 s); belgi alohida sakraydi
    const p3 = interpolate(t, [w3 - 0.12, w3 + 0.38], [0, 1], {...clamp, easing: ease});
    const pm = interpolate(t, [HOOK_T.mark, HOOK_T.mark + 0.08, HOOK_T.mark + 0.22], [0, 1.35, 1], clamp);
    const ps = interpolate(t, [HOOK_T.sticker, HOOK_T.sticker + 0.12, HOOK_T.sticker + 0.26], [0, 1.18, 1], clamp);

    return (
      <AbsoluteFill>
        <CameraMotionBlur shutterAngle={240} samples={14}>
          <AbsoluteFill style={{perspective: P, perspectiveOrigin: `${head.x}px ${head.y}px`, overflow: 'hidden'}}>
            <AbsoluteFill style={{transformStyle: 'preserve-3d', transformOrigin: `${head.x}px ${head.y}px`,
              transform: `translateZ(${camZ}px) rotateY(${camRy}deg)`}}>
              <AbsoluteFill>{bg}</AbsoluteFill>
              <W head={head} x={560 + dx} y={935 + (1 - p1) * -380} z={120} op={t >= w1 - 0.1 ? 1 : 0}
                tr={`rotate(${14 - (1 - p1) * 74}deg)`} blur={(1 - p1) * 10}>
                <div style={text(96, '#fff')}><Arc text={a} c={0.22 + lens * 0.25} size={96} shown={shown} /></div>
              </W>
              <W head={head} x={385 + dx + (1 - p2) * 560} y={1110 + (1 - p2) * 420} z={200} op={t >= w2 - 0.1 ? Math.min(1, p2 * 2.5) : 0}
                tr={`rotate(${-4 + (1 - p2) * 26}deg) scale(${1 + (1 - p2) * 1.4})`} blur={(1 - p2) * 14}>
                <div style={text(185, '#fff')}><Arc text={b} c={0.1 + lens * 0.3} size={185} /></div>
              </W>
              <W head={head} x={550 + dx - (1 - p3) * 1200} y={1310} z={300} op={t >= w3 - 0.12 ? Math.min(1, p3 * 2.5) : 0}
                tr={`rotate(-4deg)`} blur={(1 - p3) * 12}>
                <div style={text(190, LIME)}>
                  <Arc text={c} c={0.36 + (1 - p3) * 0.25 + lens * 0.45} size={190} />
                  <span style={{display: 'inline-block', transform: `translateY(14px) rotate(18deg) scale(${pm})`, transformOrigin: '50% 90%'}}>{mark}</span>
                </div>
              </W>
              <W head={head} x={860 + dx} y={1075} z={150} op={t >= HOOK_T.sticker ? 1 : 0} tr={`rotate(-12deg) scale(${ps * 0.88})`} blur={0}>
                <Clapper />
              </W>
            </AbsoluteFill>
          </AbsoluteFill>
        </CameraMotionBlur>
        <Grid />
        <Squares />
      </AbsoluteFill>
    );
  };
