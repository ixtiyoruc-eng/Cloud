import React, {useEffect, useState} from 'react';
import {
  AbsoluteFill, Audio, OffthreadVideo, Sequence, interpolate, Easing,
  useCurrentFrame, staticFile, delayRender, continueRender, random,
} from 'remotion';
import {CameraMotionBlur} from '@remotion/motion-blur';

export const TEAL = '#14D2CC';
export const FONT = 'HookFont';
const FPS = 30;
const CUT = 37; // 1,24 s

// Referensdan o'lchangan kamera (har kadr oxirgi turg'un kadr bilan SIFT+RANSAC orqali solishtirilgan, 25 fps)
// A: zoom-out (markaz atrofida) 0–0,6 s, turish, keyin chap-o'rtaga tezlashib zoom-in
export const A_SCALE = [1.32, 1.25, 1.2, 1.17, 1.14, 1.113, 1.088, 1.068, 1.051, 1.037, 1.027, 1.018, 1.012, 1.007, 1.003, 1.0, 1.0, 1.0, 1.0, 1.0, 1.013, 1.02, 1.035, 1.06, 1.099, 1.144, 1.21, 1.283, 1.38, 1.5, 1.65];
// B: kesimdan keyin zoom-in (0,864 -> 1,0 nisbiy), keyin sekin suzish
export const B_REL = [0.864, 0.903, 0.926, 0.938, 0.942, 0.943, 0.946, 0.95, 0.956, 0.967, 0.985, 0.997, 1.0, 1.0, 1.001, 1.003, 1.007, 1.004, 1.006, 1.005, 1.007, 1.006, 1.002, 1.0, 1.01, 1.015, 1.012, 1.01, 1.01, 1.01, 1.012, 1.015, 1.018, 1.02, 1.022, 1.02, 1.02, 1.02, 1.02, 1.02, 1.02, 1.02, 1.02, 1.02, 1.02, 1.02, 1.02, 1.02, 1.02, 1.02, 1.02, 1.02, 1.02, 1.02, 1.02];
export const B_DX = [0,0,0,0,0,0,0,0,0,0,0,0,0,0,-3,-3,-4,3,9,13,19,22,9,-4,10,20,30,40,48,55,60,70,85,100,110,115,112,110,108,105,103,100,98,95,93,90,88,86,84,82,80,78,76,74,72];
export const B_DY = [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,-3,-7,-4,-7,-9,-15,-15,-6,-3,-10,-20,-30,-40,-55,-65,-75,-78,-80,-80,-80,-78,-76,-74,-72,-70,-70,-70,-70,-70,-70,-70,-70,-70,-70,-70,-70,-70,-70,-70,-70];
export const table = (arr: number[], r: number) => {
  const i = Math.max(0, Math.min(arr.length - 1, Math.floor(r)));
  const j = Math.min(arr.length - 1, i + 1);
  const k = Math.max(0, Math.min(1, r - i));
  return arr[i] + (arr[j] - arr[i]) * k;
};
const R = (f: number) => (f / FPS) * 25; // 30 fps kadr -> referensning 25 fps kadri
export const eOut = Easing.bezier(0.16, 1, 0.3, 1);
export const eIn = Easing.bezier(0.55, 0, 0.85, 0.35);
export const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
export const tf = (refFrame: number) => (refFrame / 25) * FPS; // referens kadri -> bizning kadr

export const textStyle = (size: number, color: string): React.CSSProperties => ({
  fontFamily: FONT, fontWeight: 900, fontSize: size, lineHeight: 1, color, whiteSpace: 'nowrap', letterSpacing: '-0.03em',
  textShadow: '0 10px 28px rgba(0,0,0,.55), 0 2px 5px rgba(0,0,0,.45)',
});


// ===== 3D sahna: video orqa tekislikda, so'zlar kameradan turli masofada, faqat kamera yuradi =====
export const P = 1800;           // perspektiva (px)
const HEAD = {x: 500, y: 620}; // kamera markazi — opaning boshi
// Video tekisligi uchun o'lchangan kattalashishdan kamera Z masofasi: s = P / (P - camZ)
export const camZof = (s: number) => P * (1 - 1 / s);

// Aylanasimon (yoy) harflar: tinch holatda ham yoy bo'ylab, har bir harf silindr sirtidek buriladi
export const Arc: React.FC<{text: string; c: number; size: number; shown?: number}> = ({text, c, size, shown}) => {
  const n = text.length;
  return (<>{text.split('').map((ch, i) => {
    const u = n > 1 ? (i - (n - 1) / 2) / ((n - 1) / 2) : 0;
    const dy = -c * size * 0.55 * (1 - u * u);
    const rot = c * 26 * u;
    const ry = c * 40 * u;
    const sc = 1 + c * 0.16 * Math.abs(u);
    return <span key={i} style={{display: 'inline-block', whiteSpace: 'pre', transformOrigin: '50% 100%',
      opacity: shown === undefined || i < shown ? 1 : 0,
      transform: `translateY(${dy}px) rotate(${rot}deg) rotateY(${ry}deg) scale(${sc})`}}>{ch}</span>;
  })}</>);
};

// So'z 3D fazoda: z — kameraga yaqinlik. k bilan tinch holatdagi o'lchami saqlanadi
const Word3D: React.FC<{x: number; y: number; z: number; rot: number; children: React.ReactNode; style?: React.CSSProperties; enter: string; opacity?: number}> =
  ({x, y, z, rot, children, style, enter, opacity = 1}) => {
  const k = (P - z) / P; // bosh atrofida kichraytirib, kamera Z=0 da loyihadagi joyida ko'rinadi
  return (
    <div style={{position: 'absolute', inset: 0, transformStyle: 'preserve-3d', transformOrigin: `${HEAD.x}px ${HEAD.y}px`,
      transform: `translateZ(${z}px) scale(${k})`, opacity}}>
      <div style={{position: 'absolute', left: x, top: y, transformStyle: 'preserve-3d', transformOrigin: '50% 60%',
        transform: `${enter} rotate(${rot}deg)`, ...style}}>{children}</div>
    </div>
  );
};

const Words: React.FC<{lens: number}> = ({lens}) => {
  const f = useCurrentFrame();
  // 1) «tirnog'i»: harflar ochiladi, strelkadek buriladi (ref f1–f9)
  const p1 = interpolate(f, [tf(0.6), tf(9)], [0, 1], {...clamp, easing: eOut});
  const shown = Math.ceil(interpolate(f, [tf(1), tf(8)], [2, 8], clamp));
  const drop = interpolate(f, [tf(0), tf(3)], [-420, 0], {...clamp, easing: eOut});
  // 2) «o'sib»: o'ng pastdan katta bo'lib uchib keladi (ref f3–f8)
  const p2 = interpolate(f, [tf(3), tf(8)], [0, 1], {...clamp, easing: eOut});
  // 3) «kirmasin!»: chapdan sirpanib kiradi (ref f4–f12)
  const p3 = interpolate(f, [tf(4), tf(12)], [0, 1], {...clamp, easing: eOut});
  const bang = interpolate(f, [tf(15.5), tf(16.5), tf(18)], [0, 1.4, 1], clamp);
  return (
    <>
      <Word3D x={360} y={800} z={120} rot={-12 + (1 - p1) * -68} enter={`translate(0px, ${drop}px)`}
        style={{...textStyle(104, '#fff'), transformOrigin: '0 100%', filter: `blur(${(1 - p1) * 4}px)`}}>
        <Arc text="tirnog'i" c={0.3 + lens * 0.25} size={100} shown={shown} />
      </Word3D>
      <Word3D x={210} y={985} z={200} rot={6 + (1 - p2) * 28} opacity={f >= tf(3) ? 1 : 0}
        enter={`translate(${(1 - p2) * 560}px, ${(1 - p2) * 420}px) scale(${1 + (1 - p2) * 1.6})`}
        style={{...textStyle(190, '#fff'), filter: `blur(${(1 - p2) * 6}px)`}}>
        <Arc text="o'sib" c={0.12 + (1 - p2) * 0.2 + lens * 0.3} size={190} />
      </Word3D>
      <Word3D x={70} y={1190} z={300} rot={2} opacity={f >= tf(4) ? 1 : 0}
        enter={`translate(${-(1 - p3) * 1150}px, 0px)`}
        style={{...textStyle(196, TEAL), filter: `blur(${(1 - p3) * 5}px)`}}>
        <Arc text="kirmasin" c={0.42 + (1 - p3) * 0.3 + lens * 0.45} size={196} />
        <span style={{display: 'inline-block', transform: `translateY(${20}px) rotate(24deg) scale(${bang})`, transformOrigin: '50% 90%'}}>!</span>
      </Word3D>
    </>
  );
};

const Sparkle: React.FC<{x: number; y: number; s: number; d: number}> = ({x, y, s, d}) => {
  const f = useCurrentFrame();
  const k = 0.85 + 0.25 * Math.sin((f + d) / 2.2);
  return (
    <svg viewBox="-10 -10 20 20" style={{position: 'absolute', left: x, top: y, width: s, height: s, transform: `scale(${k}) rotate(${f * 3}deg)`}}>
      <path d="M0 -9 C1 -2 2 -1 9 0 C2 1 1 2 0 9 C-1 2 -2 1 -9 0 C-2 -1 -1 -2 0 -9 Z" fill="none" stroke={TEAL} strokeWidth={1.6} strokeLinejoin="round" />
    </svg>
  );
};

// Stiker: ref f5–f6 da sakrab chiqadi (klik ovozi bilan)
export const Sticker: React.FC = () => {
  const f = useCurrentFrame();
  const p = interpolate(f, [tf(5.2), tf(6.2), tf(7.4)], [0, 1.2, 1], clamp);
  const out = 0;
  const wob = Math.sin(f / 3) * 2;
  return (
    <div style={{position: 'absolute', left: 720, top: 610, width: 240, height: 218, opacity: f >= tf(5.2) ? 1 : 0,
      transform: `translate(${out * 90}px, ${out * 60}px) rotate(${8 + wob + out * 12}deg) scale(${p * (1 + out * 0.15)})`, transformOrigin: '30% 60%'}}>
      <svg viewBox="0 0 330 300" style={{width: '100%', height: '100%', overflow: 'visible', filter: 'drop-shadow(0 6px 14px rgba(0,0,0,.5))'}}>
        <g fill="none" stroke={TEAL} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round">
          <path d="M36 70 L292 52 L300 250 L46 262 Z" />
          <path d="M36 70 L28 22 L284 6 L292 52" />
          <path d="M70 18 L96 66 M128 14 L154 62 M186 10 L212 58 M244 8 L268 54" />
          <path d="M98 150 C 96 118 112 104 132 106 C 156 108 160 128 158 160 C 156 196 140 226 118 226 C 98 226 96 196 98 150 Z" />
          <circle cx="104" cy="92" r="9" /><circle cx="128" cy="86" r="7" /><circle cx="148" cy="90" r="6" />
        </g>
        <text x="185" y="140" fill={TEAL} style={{fontFamily: FONT, fontWeight: 900, fontSize: 40}} transform="rotate(-4 185 140)">PODOLOG</text>
        <text x="185" y="192" fill={TEAL} style={{fontFamily: FONT, fontWeight: 900, fontSize: 32}} transform="rotate(-4 185 192)">MASLAHATI</text>
      </svg>
      <Sparkle x={300} y={-10} s={70} d={0} />
      <Sparkle x={-40} y={235} s={56} d={4} />
      <Sparkle x={250} y={262} s={40} d={8} />
    </div>
  );
};

export const Grid: React.FC = () => {
  const lines = [];
  for (let i = 1; i < 6; i++) lines.push(<div key={'v' + i} style={{position: 'absolute', left: i * 180, top: 0, bottom: 0, width: 2, background: 'rgba(255,255,255,.10)'}} />);
  for (let j = 1; j < 11; j++) lines.push(<div key={'h' + j} style={{position: 'absolute', top: j * 180, left: 0, right: 0, height: 2, background: 'rgba(255,255,255,.10)'}} />);
  return <AbsoluteFill>{lines}</AbsoluteFill>;
};

export const Squares: React.FC = () => {
  const f = useCurrentFrame();
  const step = Math.floor(f / 3);
  const cells = [];
  for (let r = 1; r < 3; r++) for (let c = 0; c < 6; c++) {
    if (random(`sq-${step}-${r}-${c}`) <= (r === 2 ? 0.5 : 0.82)) continue;
    cells.push(<div key={`${r}-${c}`} style={{position: 'absolute', left: c * 180, top: 1380 + r * 180, width: 180, height: 180, background: TEAL, opacity: 0.22 + 0.2 * random(`o-${step}-${r}-${c}`)}} />);
  }
  return <AbsoluteFill style={{mixBlendMode: 'screen'}}>{cells}</AbsoluteFill>;
};

export const LightStreak: React.FC = () => {
  const f = useCurrentFrame();
  const draw = interpolate(f, [0, 14], [1, 0], {extrapolateRight: 'clamp', easing: eOut});
  const op = interpolate(f, [0, 3, 12, 20], [0, 1, 0.75, 0], clamp);
  const rot = interpolate(f, [0, 20], [-8, 6]);
  const arc = (d: string, w: number, o: number) => (
    <path d={d} fill="none" stroke={TEAL} strokeWidth={w} strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={draw} opacity={o} />
  );
  return (
    <AbsoluteFill style={{opacity: op, mixBlendMode: 'screen', transform: `rotate(${rot}deg)`, transformOrigin: '55% 45%'}}>
      <svg viewBox="0 0 1080 1920" style={{width: '100%', height: '100%'}}>
        <defs><filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="26" /></filter>
          <filter id="glow2" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="7" /></filter></defs>
        <g filter="url(#glow)">{arc('M -80 520 C 160 160 760 140 980 520 C 1160 840 900 1260 520 1420', 120, 0.9)}{arc('M 1120 1700 C 820 1500 380 1640 160 1300', 90, 0.7)}</g>
        <g filter="url(#glow2)">{arc('M -80 520 C 160 160 760 140 980 520 C 1160 840 900 1260 520 1420', 22, 1)}{arc('M 1120 1700 C 820 1500 380 1640 160 1300', 16, 0.9)}</g>
      </svg>
    </AbsoluteFill>
  );
};

export const Hook: React.FC = () => {
  const f = useCurrentFrame();
  const [handle] = useState(() => delayRender('font'));
  useEffect(() => {
    const ff = new FontFace(FONT, `url(${staticFile('figtree900.woff2')})`, {weight: '900'});
    ff.load().then((x) => { document.fonts.add(x); continueRender(handle); }).catch(() => continueRender(handle));
  }, [handle]);

  const rA = R(f);
  const aScale = table(A_SCALE, rA);
  // zoom nuqtasi: chiqishda markaz, kirishda chap-o'rta (referensdagi kabi)
  const camZ = camZof(aScale);
  const camRy = rA < 19.5 ? interpolate(rA, [0, 15], [-4, 0], clamp) : interpolate(rA, [19.5, 30], [0, 3], clamp);
  const lens = rA < 19.5 ? 0 : interpolate(rA, [22, 30], [0, 1], {...clamp, easing: eIn}); // kamera yaqinlashganda yoy kuchayadi
  const rb = R(f - CUT);
  const bRel = table(B_REL, rb);
  const bScale = 1.5 * bRel / 0.864;
  const bx = 560, by = 640; // yuz atrofiga yaqinlashadi
  const bT = `translate(${bx * (1 - bScale) + table(B_DX, rb) * 1.5}px, ${by * (1 - bScale) + table(B_DY, rb) * 1.5}px) scale(${bScale})`;
  const flash = interpolate(f, [CUT, CUT + 4], [0.45, 0], clamp);

  return (
    <AbsoluteFill style={{background: '#000'}}>
      <Sequence durationInFrames={CUT}>
        <CameraMotionBlur shutterAngle={220} samples={14}>
          <AbsoluteFill style={{perspective: P, perspectiveOrigin: `${HEAD.x}px ${HEAD.y}px`, overflow: 'hidden'}}>
            <AbsoluteFill style={{transformStyle: 'preserve-3d', transformOrigin: `${HEAD.x}px ${HEAD.y}px`,
              transform: `translateZ(${camZ}px) rotateY(${camRy}deg)`}}>
              <AbsoluteFill style={{filter: 'brightness(.78) contrast(1.06)'}}>
                <OffthreadVideo src={staticFile('clipA.mp4')} playbackRate={0.5} muted />
              </AbsoluteFill>
              <Words lens={lens} />
              <div style={{position: 'absolute', inset: 0, transformStyle: 'preserve-3d', transform: `translateZ(150px) scale(${(P - 150) / P})`, transformOrigin: `${HEAD.x}px ${HEAD.y}px`}}>
                <Sticker />
              </div>
            </AbsoluteFill>
          </AbsoluteFill>
        </CameraMotionBlur>
        <Grid />
        <Squares />
      </Sequence>

      <Sequence from={CUT}>
        <CameraMotionBlur shutterAngle={180} samples={8}>
          <AbsoluteFill style={{transform: bT, transformOrigin: '0 0'}}>
            <OffthreadVideo src={staticFile('clipB.mp4')} />
          </AbsoluteFill>
        </CameraMotionBlur>
        <LightStreak />
        <AbsoluteFill style={{background: TEAL, opacity: flash, mixBlendMode: 'screen'}} />
      </Sequence>

      <Sequence from={0}><Audio src={staticFile('sfx/whoosh_in.mp3')} startFrom={18} volume={0.8} /></Sequence>
      <Sequence from={Math.round(tf(5.5))}><Audio src={staticFile('sfx/click.mp3')} volume={0.9} /></Sequence>
      <Sequence from={15}><Audio src={staticFile('sfx/riser.mp3')} volume={0.7} /></Sequence>
      <Sequence from={24}><Audio src={staticFile('sfx/whoosh_out.mp3')} startFrom={27} volume={0.55} /></Sequence>
      <Sequence from={CUT}><Audio src={staticFile('sfx/thump.mp3')} volume={0.9} /></Sequence>
      <Sequence from={CUT}><Audio src={staticFile('sfx/shimmer.mp3')} startFrom={48} volume={0.3} /></Sequence>
    </AbsoluteFill>
  );
};
