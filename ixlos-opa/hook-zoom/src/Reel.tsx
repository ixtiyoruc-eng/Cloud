// Ixlos opa — «Oyoq parvarishi» reeli (28,42 s). Boshida «hook zoom in» (retsept: hook-zoom.md),
// keyin oddiy reel matn tizimi, rasm kartochkalari, 3D ikonkalar va SFX. Videoning o'z ovozi/musiqasi tegilmaydi.
import React, {useEffect, useState} from 'react';
import {
  AbsoluteFill, Audio, Img, OffthreadVideo, Sequence, interpolate,
  useCurrentFrame, staticFile, delayRender, continueRender,
} from 'remotion';
import {CameraMotionBlur} from '@remotion/motion-blur';
import {
  TEAL, FONT, A_SCALE, B_REL, B_DX, B_DY, table, eOut, eIn, clamp, tf, textStyle, P, camZof,
  Arc, Sticker, Grid, Squares, LightStreak,
} from './Hook';

export const FPS = 30;
export const REEL_FRAMES = 853; // 28,42 s
const CORAL = '#FC6670';
const UI = 'ReelUI';
const s2f = (s: number) => Math.round(s * FPS);
const VW = 1080, VH = 1920;

// ===== O'lchangan qiymatlar =====
// Kesimlar (manba 24 fps, kadr farqi bo'yicha): 3,292 · 6,625 · 11,00 · 15,708 · 17,917 · 22,50
const CUT1 = 99;   // 3,30 s — hook kesimi (manba kadri 79 = 3,2917 s)
const CUT2 = 199;  // 6,625 s
const CUT3 = 330;  // 11,00
const CUT4 = 472;  // 15,708
const CUT5 = 538;  // 17,917
const CUT6 = 675;  // 22,50
// Bosh markazi (Haar yuz detektori, 1080×1920 da): 0–3,3 s da (516–535, 649–684), o'rtacha:
const HEAD = {x: 520, y: 665};
// Hook: referens A kadri 1,24 s. Bizda 1-kadr 3,29 s — chiqish (0–0,6 s) boshida, kirish (0,44 s) kesimdan oldin,
// orasida 100% da turish (referens f15–f19.5 ham 100%).
const IN_START = CUT1 / FPS - (31 - 19.5) / 25; // 2,832 s
const refA = (f: number) => {
  const t = f / FPS;
  return t < IN_START ? Math.min(t * 25, 19.5) : 19.5 + (t - IN_START) * 25;
};

// ===== Matn (oddiy reel tizimi) =====
const kStyle = (size: number, color: string): React.CSSProperties => ({
  fontFamily: UI, fontWeight: 900, fontSize: size, lineHeight: 0.95, color, letterSpacing: '-0.05em',
  textTransform: 'uppercase', whiteSpace: 'nowrap',
  textShadow: '0 8px 26px rgba(0,0,0,.55), 0 2px 4px rgba(0,0,0,.5)',
});
const lStyle = (size: number, w = 700): React.CSSProperties => ({
  fontFamily: UI, fontWeight: w, fontSize: size, lineHeight: 1.1, color: '#fff', letterSpacing: '-0.01em', whiteSpace: 'nowrap',
  textShadow: '0 4px 16px rgba(0,0,0,.6), 0 1px 3px rgba(0,0,0,.5)',
});
// Kirish: blur 28→0, 108→100%, 0,24 s. Chiqish: 0,2 s blur + shaffoflik.
const useEnter = (at: number, out: number, dur = 0.24) => {
  const f = useCurrentFrame();
  const p = interpolate(f, [s2f(at), s2f(at + dur)], [0, 1], {...clamp, easing: eOut});
  const q = interpolate(f, [s2f(out - 0.2), s2f(out)], [0, 1], clamp);
  return {p, q, vis: f >= s2f(at) && f < s2f(out)};
};
const Fx: React.FC<{at: number; out: number; children: React.ReactNode; style?: React.CSSProperties; blur?: number; dy?: number}> =
  ({at, out, children, style, blur = 28, dy = 0}) => {
    const {p, q, vis} = useEnter(at, out);
    if (!vis) return null;
    return <div style={{position: 'absolute', ...style, opacity: Math.min(1, p * 1.6) * (1 - q),
      filter: `blur(${(1 - p) * blur + q * 14}px)`, transform: `translateY(${(1 - p) * dy}px) scale(${1.08 - 0.08 * p - q * 0.03})`,
      transformOrigin: '0% 50%'}}>{children}</div>;
  };
const fit = (txt: string, max: number, width = 960) => Math.min(max, width / (txt.length * 0.6));

type BlockT = {lead?: [string, number]; kw: [string, number]; color: string; sub?: [string, number]; out: number; y?: number};
const Block: React.FC<BlockT> = ({lead, kw: k, color, sub, out, y = 880}) => {
  const ks = fit(k[0], 132);
  return (<>
    {lead && <Fx at={lead[1]} out={out} blur={12} dy={14} style={{left: 60, top: y}}><div style={lStyle(50)}>{lead[0]}</div></Fx>}
    <Fx at={k[1]} out={out} style={{left: 56, top: y + 62}}><div style={kStyle(ks, color)}>{k[0]}</div></Fx>
    {sub && <Fx at={sub[1]} out={out} blur={14} dy={10} style={{right: 60, top: y + 70 + ks}}>
      <div style={{...lStyle(46, 600), textAlign: 'right'}}>{sub[0]}</div></Fx>}
  </>);
};

// ===== Rasm kartochkasi: o'ng-pastdan 3D burilib kiradi, boshdan pastda =====
type CardT = {src: string; at: number; out: number; pill: string; pillColor: string; ring?: [number, number, number]};
const CW = 380, CH = 680, CX = 640, CY = 1200;
const Card: React.FC<CardT> = ({src, at, out, pill, pillColor, ring}) => {
  const f = useCurrentFrame();
  if (f < s2f(at) || f >= s2f(out)) return null;
  const p = interpolate(f, [s2f(at), s2f(at + 0.35)], [0, 1], {...clamp, easing: eOut});
  const q = interpolate(f, [s2f(out - 0.2), s2f(out)], [0, 1], clamp);
  const drift = interpolate(f, [s2f(at), s2f(out)], [1, 1.02], clamp);
  const pp = interpolate(f, [s2f(at + 0.2), s2f(at + 0.45)], [0, 1], {...clamp, easing: eOut});
  const rp = ring ? interpolate(f, [s2f(at + 0.35), s2f(at + 0.75)], [0, 1], {...clamp, easing: eOut}) : 0;
  return (
    <div style={{position: 'absolute', left: CX, top: CY, width: CW, height: CH, perspective: 1400}}>
      <div style={{position: 'absolute', inset: 0, opacity: Math.min(1, p * 1.5) * (1 - q),
        filter: `blur(${(1 - p) * 18 + q * 12}px)`,
        transform: `translateX(${(1 - p) * 160}px) translateY(${(1 - p) * 60}px) rotateY(${-22 + 16 * p}deg) rotateZ(${(1 - p) * 4 + 1.5}deg) scale(${(0.86 + 0.14 * p) * drift - q * 0.04})`,
        transformOrigin: '100% 100%'}}>
        <div style={{position: 'absolute', inset: 0, borderRadius: 36, overflow: 'hidden', border: `6px solid ${TEAL}`,
          boxShadow: '0 30px 70px rgba(0,0,0,.55), 0 6px 18px rgba(0,0,0,.4)'}}>
          <Img src={staticFile(src)} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
          {ring && <svg viewBox={`0 0 ${CW} ${CH}`} style={{position: 'absolute', inset: 0}}>
            <ellipse cx={ring[0] * CW} cy={ring[1] * CH} rx={ring[2]} ry={ring[2] * 0.85} fill="none" stroke={CORAL} strokeWidth={8}
              strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - rp}
              transform={`rotate(-20 ${ring[0] * CW} ${ring[1] * CH})`} style={{filter: 'drop-shadow(0 0 6px rgba(252,102,112,.7))'}} />
          </svg>}
        </div>
        <div style={{position: 'absolute', left: 24, top: -30, padding: '12px 24px', borderRadius: 999, background: pillColor,
          fontFamily: UI, fontWeight: 900, fontSize: 34, color: '#fff', letterSpacing: '0.02em',
          transform: `scale(${pp})`, transformOrigin: '0% 50%', boxShadow: '0 8px 20px rgba(0,0,0,.35)'}}>{pill}</div>
      </div>
    </div>
  );
};

// ===== 3D ikonka kartochkasi: sakrab chiqadi (0→112→100%), kerak bo'lsa koral X chiziladi =====
const Icon: React.FC<{src: string; at: number; out: number; x?: number; y?: number; cross?: number}> = ({src, at, out, x = 70, y = 1560, cross}) => {
  const f = useCurrentFrame();
  if (f < s2f(at) || f >= s2f(out)) return null;
  const s = interpolate(f, [s2f(at), s2f(at + 0.18), s2f(at + 0.32)], [0, 1.12, 1], {...clamp});
  const q = interpolate(f, [s2f(out - 0.2), s2f(out)], [0, 1], clamp);
  const bob = Math.sin((f - s2f(at)) / 9) * 5;
  const cp = cross ? interpolate(f, [s2f(cross), s2f(cross + 0.25)], [0, 1], {...clamp, easing: eOut}) : 0;
  return (
    <div style={{position: 'absolute', left: x, top: y + bob, width: 190, height: 190, opacity: 1 - q,
      transform: `scale(${s * (1 - q * 0.2)}) rotate(${-6 + (1 - Math.min(s, 1)) * -14}deg)`, transformOrigin: '50% 50%'}}>
      <div style={{position: 'absolute', inset: 0, borderRadius: 40, overflow: 'hidden', border: `5px solid ${TEAL}`,
        boxShadow: '0 18px 40px rgba(0,0,0,.5)'}}>
        <Img src={staticFile(src)} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
      </div>
      {cross !== undefined && <svg viewBox="0 0 190 190" style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
        {[['M 30 30 L 160 160', 0], ['M 160 30 L 30 160', 0.5]].map(([d, o]) => (
          <path key={d as string} d={d as string} stroke={CORAL} strokeWidth={18} strokeLinecap="round" fill="none" pathLength={1}
            strokeDasharray="1 1" strokeDashoffset={1 - Math.max(0, Math.min(1, cp * 2 - (o as number) * 2))}
            style={{filter: 'drop-shadow(0 4px 8px rgba(0,0,0,.5))'}} />))}
      </svg>}
    </div>
  );
};

// So'zma-so'z ro'yxat (o'sib kirgan tirnoq oqibatlari)
const ListItem: React.FC<{txt: string; at: number; out: number; y: number; color?: string; size?: number}> = ({txt, at, out, y, color = '#fff', size = 64}) => (
  <Fx at={at} out={out} blur={18} dy={10} style={{left: 60, top: y}}>
    <div style={{display: 'flex', alignItems: 'center', gap: 18}}>
      <div style={{width: 20, height: 20, borderRadius: 10, background: CORAL, boxShadow: '0 0 12px rgba(252,102,112,.8)'}} />
      <div style={{...kStyle(size, color), letterSpacing: '-0.03em'}}>{txt}</div>
    </div>
  </Fx>
);

// Firuza ✓ (oxirida)
const Check: React.FC<{at: number; out: number; x: number; y: number}> = ({at, out, x, y}) => {
  const f = useCurrentFrame();
  if (f < s2f(at) || f >= s2f(out)) return null;
  const p = interpolate(f, [s2f(at), s2f(at + 0.3)], [0, 1], {...clamp, easing: eOut});
  return <svg viewBox="0 0 100 100" style={{position: 'absolute', left: x, top: y, width: 110, height: 110, overflow: 'visible'}}>
    <path d="M 12 54 L 40 80 L 90 18" stroke={TEAL} strokeWidth={14} fill="none" strokeLinecap="round" strokeLinejoin="round"
      pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - p} style={{filter: 'drop-shadow(0 4px 10px rgba(0,0,0,.5))'}} />
  </svg>;
};

// ===== Hook so'zlari (3D, yoy), referens vaqtlari bilan =====
const Word3D: React.FC<{x: number; y: number; z: number; rot: number; children: React.ReactNode; style?: React.CSSProperties; enter: string; opacity?: number}> =
  ({x, y, z, rot, children, style, enter, opacity = 1}) => {
    const k = (P - z) / P;
    return (
      <div style={{position: 'absolute', inset: 0, transformStyle: 'preserve-3d', transformOrigin: `${HEAD.x}px ${HEAD.y}px`,
        transform: `translateZ(${z}px) scale(${k})`, opacity}}>
        <div style={{position: 'absolute', left: x, top: y, transformStyle: 'preserve-3d', transformOrigin: '50% 60%',
          transform: `${enter} rotate(${rot}deg)`, ...style}}>{children}</div>
      </div>
    );
  };
const HookWords: React.FC<{lens: number}> = ({lens}) => {
  const f = useCurrentFrame();
  const W1 = 'oyoqlaringizni';
  const p1 = interpolate(f, [tf(0.6), tf(9)], [0, 1], {...clamp, easing: eOut});
  const shown = Math.ceil(interpolate(f, [tf(1), tf(8)], [2, W1.length], clamp));
  const drop = interpolate(f, [tf(0), tf(3)], [-420, 0], {...clamp, easing: eOut});
  const p2 = interpolate(f, [tf(3), tf(8)], [0, 1], {...clamp, easing: eOut});
  const p3 = interpolate(f, [tf(4), tf(12)], [0, 1], {...clamp, easing: eOut});
  const bang = interpolate(f, [tf(15.5), tf(16.5), tf(18)], [0, 1.4, 1], clamp);
  // Joylashuv: iyak ≈ y 810 (yuz qutisi 665±135), hamma so'z undan pastda
  return (<>
    <Word3D x={150} y={940} z={120} rot={-12 + (1 - p1) * -68} enter={`translate(0px, ${drop}px)`}
      style={{...textStyle(100, '#fff'), transformOrigin: '0 100%', filter: `blur(${(1 - p1) * 4}px)`}}>
      <Arc text={W1} c={0.3 + lens * 0.25} size={96} shown={shown} />
    </Word3D>
    <Word3D x={260} y={1080} z={200} rot={6 + (1 - p2) * 28} opacity={f >= tf(3) ? 1 : 0}
      enter={`translate(${(1 - p2) * 560}px, ${(1 - p2) * 420}px) scale(${1 + (1 - p2) * 1.6})`}
      style={{...textStyle(190, '#fff'), filter: `blur(${(1 - p2) * 6}px)`}}>
      <Arc text="qarab" c={0.12 + (1 - p2) * 0.2 + lens * 0.3} size={190} />
    </Word3D>
    <Word3D x={90} y={1280} z={300} rot={2} opacity={f >= tf(4) ? 1 : 0}
      enter={`translate(${-(1 - p3) * 1150}px, 0px)`}
      style={{...textStyle(196, TEAL), filter: `blur(${(1 - p3) * 5}px)`}}>
      <Arc text="qo‘ying" c={0.42 + (1 - p3) * 0.3 + lens * 0.45} size={196} />
      <span style={{display: 'inline-block', transform: `translateY(20px) rotate(24deg) scale(${bang})`, transformOrigin: '50% 90%'}}>!</span>
    </Word3D>
  </>);
};

// Asosiy video (1620×2880 proksi) — kadr segmenti ichida, segment boshidan davom etadi
// Manba 24 fps -> 30 fps ga harakat interpolatsiyasi (minterpolate mci) bilan o'tkazilgan, aks holda har 4-kadr takrorlanib «tutiladi».
// main30.mp4 — 1080×1920 (butun video); mainHi.mp4 — 1620×2880, 0–6,9 s (hook A va B: 132–174% zoomda ham tiniq)
const Vid: React.FC<{from: number; hi?: boolean}> = ({from, hi}) => (
  <OffthreadVideo src={staticFile(hi ? 'mainHi.mp4' : 'main30.mp4')} startFrom={from} muted style={{width: VW, height: VH}} />
);
// Oddiy segment: yuz atrofida sekin push-in (+3%)
const Plain: React.FC<{from: number; len: number; cx?: number; cy?: number; push?: number}> = ({from, len, cx = HEAD.x, cy = HEAD.y, push = 0.03}) => {
  const f = useCurrentFrame();
  const s = 1 + push * interpolate(f, [0, len], [0, 1], {...clamp, easing: (x) => x});
  return <AbsoluteFill style={{transform: `scale(${s})`, transformOrigin: `${cx}px ${cy}px`}}><Vid from={from} /></AbsoluteFill>;
};

// SFX umumiy darajasi: asl video −24 LUFS, effektlar nutqdan ~8 dB past turishi uchun (o'lchangan)
const SFX_GAIN = 0.3;
const S: React.FC<{at: number; file: string; vol?: number; from?: number; len?: number}> = ({at, file, vol = 0.7, from = 0, len}) => (
  <Sequence from={Math.max(0, Math.round(at * FPS))} durationInFrames={len ? Math.round(len * FPS) : undefined}>
    <Audio src={staticFile(`sfx/${file}.mp3`)} startFrom={Math.round(from * FPS)} volume={vol * SFX_GAIN} />
  </Sequence>
);

export const Reel: React.FC = () => {
  const f = useCurrentFrame();
  const [handle] = useState(() => delayRender('fonts'));
  useEffect(() => {
    const faces = [
      new FontFace(FONT, `url(${staticFile('figtree900.woff2')})`, {weight: '900'}),
      new FontFace(UI, `url(${staticFile('intertight600.woff2')})`, {weight: '600'}),
      new FontFace(UI, `url(${staticFile('intertight700.woff2')})`, {weight: '700'}),
      new FontFace(UI, `url(${staticFile('intertight900.woff2')})`, {weight: '900'}),
    ];
    Promise.all(faces.map((x) => x.load())).then((l) => { l.forEach((x) => document.fonts.add(x)); continueRender(handle); })
      .catch(() => continueRender(handle));
  }, [handle]);

  // --- Hook A kamerasi
  const rA = refA(f);
  const camZ = camZof(table(A_SCALE, rA));
  const camRy = rA < 19.5 ? interpolate(rA, [0, 15], [-4, 0], clamp) : interpolate(rA, [19.5, 30], [0, 3], clamp);
  const lens = rA < 19.5 ? 0 : interpolate(rA, [22, 30], [0, 1], {...clamp, easing: eIn});
  // --- B (yaqin plan) — referens jadvallari
  const rb = ((f - CUT1) / FPS) * 25;
  // Referens B: yuz kengligi ≈392 px, markazi y≈735 (o'lchangan). Bizning yuz manbada ≈270 px → asos 1.2×
  const bScale = 1.2 * table(B_REL, rb) / 0.864;
  const bx = 520, by = 660; // 3,4–5,5 s da yuz markazi (544,641)…(495,650)
  const bT = `translate(${bx * (1 - bScale) + table(B_DX, rb) * 1.5}px, ${by * (1 - bScale) + 85 + table(B_DY, rb) * 1.5}px) scale(${bScale})`;
  const flash = interpolate(f, [CUT1, CUT1 + 4], [0.45, 0], clamp);
  // --- 22,5 s zoom-blur o'tishi
  const zb = interpolate(f, [CUT6, CUT6 + 8], [1, 0], {...clamp, easing: eOut});

  return (
    <AbsoluteFill style={{background: '#000'}}>
      {/* ===== 1. HOOK ZOOM (A) 0 – 3,30 s ===== */}
      <Sequence durationInFrames={CUT1}>
        <CameraMotionBlur shutterAngle={220} samples={14}>
          <AbsoluteFill style={{perspective: P, perspectiveOrigin: `${HEAD.x}px ${HEAD.y}px`, overflow: 'hidden'}}>
            <AbsoluteFill style={{transformStyle: 'preserve-3d', transformOrigin: `${HEAD.x}px ${HEAD.y}px`,
              transform: `translateZ(${camZ}px) rotateY(${camRy}deg)`}}>
              <AbsoluteFill><Vid from={0} hi /></AbsoluteFill>
              <HookWords lens={lens} />
              <div style={{position: 'absolute', inset: 0, transformStyle: 'preserve-3d', transform: `translateZ(150px) scale(${(P - 150) / P})`, transformOrigin: `${HEAD.x}px ${HEAD.y}px`}}>
                <Sticker />
              </div>
            </AbsoluteFill>
          </AbsoluteFill>
        </CameraMotionBlur>
        <Grid />
        <Squares />
      </Sequence>

      {/* ===== 2. B yaqin plan 3,30 – 6,625 ===== */}
      <Sequence from={CUT1} durationInFrames={CUT2 - CUT1}>
        <CameraMotionBlur shutterAngle={180} samples={8}>
          <AbsoluteFill style={{transform: bT, transformOrigin: '0 0'}}><Vid from={CUT1} hi /></AbsoluteFill>
        </CameraMotionBlur>
        <LightStreak />
        <AbsoluteFill style={{background: TEAL, opacity: flash, mixBlendMode: 'screen'}} />
      </Sequence>

      {/* ===== 3–7. Oddiy kadrlar ===== */}
      <Sequence from={CUT2} durationInFrames={CUT3 - CUT2}><Plain from={CUT2} len={CUT3 - CUT2} cx={547} cy={654} /></Sequence>
      <Sequence from={CUT3} durationInFrames={CUT4 - CUT3}><Plain from={CUT3} len={CUT4 - CUT3} cx={560} cy={655} /></Sequence>
      <Sequence from={CUT4} durationInFrames={CUT5 - CUT4}><Plain from={CUT4} len={CUT5 - CUT4} cx={530} cy={650} /></Sequence>
      <Sequence from={CUT5} durationInFrames={CUT6 - CUT5}><Plain from={CUT5} len={CUT6 - CUT5} cx={530} cy={670} /></Sequence>
      {/* ===== 8. 22,5 s — 2-katta o'tish: zoom-blur (glitch yo'q) ===== */}
      <Sequence from={CUT6}>
        <AbsoluteFill style={{transform: `scale(${1 + 0.12 * zb})`, transformOrigin: `${HEAD.x}px ${HEAD.y}px`, filter: `blur(${zb * 10}px)`}}>
          <Plain from={CUT6} len={REEL_FRAMES - CUT6} cx={500} cy={680} push={0.035} />
        </AbsoluteFill>
        {[1.04, 1.08].map((k, i) => (
          <AbsoluteFill key={k} style={{opacity: zb * (0.35 - i * 0.12), transform: `scale(${k + 0.1 * zb})`, transformOrigin: `${HEAD.x}px ${HEAD.y}px`, filter: `blur(${6 + zb * 10}px)`}}>
            <Vid from={CUT6} />
          </AbsoluteFill>))}
        <AbsoluteFill style={{background: TEAL, opacity: zb * 0.25, mixBlendMode: 'screen'}} />
      </Sequence>

      {/* ===== Matn, rasmlar, ikonkalar (ekran sathida) ===== */}
      {/* B: «…qachondan beri parvarish qilmadingizlar?» — yaqin planda iyak ≈ y 955, matn 1060 dan pastda */}
      <Block y={1080} lead={['qachondan beri', 4.95]} kw={['parvarish', 5.5]} color={TEAL} sub={['qilmadingiz?', 6.2]} out={6.62} />

      {/* Tovon: «Tovoningiz yorilib, achishib turibdimi?» */}
      <Block lead={['tovoningiz', 7.0]} kw={['yorilganmi?', 7.34]} color={CORAL} sub={['sabab — quruqlik', 9.5]} out={10.85} />
      <Card src="rasm/r1.jpg" at={7.25} out={10.9} pill="✕ YORIQ" pillColor={CORAL} />
      <Icon src="ikon/01_footprint.jpg" at={7.45} out={10.85} />

      {/* Tirnoq: «Tirnog'ingizni o'yib olmanglar. Keyin achishib, qizarib, yiring paydo bo'ladi.» */}
      <Block lead={['tirnog‘ingizni', 11.1]} kw={['o‘yib olmang', 11.82]} color={CORAL} out={15.6} />
      <ListItem txt="achishadi" at={13.24} out={15.6} y={1090} />
      <ListItem txt="qizaradi" at={13.82} out={15.6} y={1180} />
      <ListItem txt="yiring" at={14.52} out={15.6} y={1270} color={CORAL} size={76} />
      <Card src="rasm/r2.jpg" at={11.05} out={15.65} pill="O‘SIB KIRGAN" pillColor={CORAL} ring={[0.42, 0.33, 70]} />
      <Icon src="ikon/02_nail_care.jpg" at={11.5} out={15.6} />

      {/* Qadoq: «…kichkina bo'lsa ham, uyda o'zingiz kesmanglar.» */}
      <Block lead={['kichkina bo‘lsa ham', 15.85]} kw={['uyda kesmang', 16.7]} color={CORAL} out={17.85} />
      <Card src="rasm/r3.jpg" at={15.75} out={17.88} pill="QADOQ" pillColor={CORAL} ring={[0.5, 0.48, 95]} />
      <Icon src="ikon/04_scalpel.jpg" at={15.95} out={17.85} cross={16.9} />

      {/* Zamburug': «Po'st tashlab, qichishib turibdimi? Zamburug' bo'lishi mumkin.» */}
      <Block lead={['po‘st tashlab qichishyaptimi?', 17.95]} kw={['zamburug‘', 19.48]} color={CORAL} sub={['bo‘lishi mumkin', 20.02]} out={20.72} />
      <Card src="rasm/r4.jpg" at={17.98} out={20.75} pill="ZAMBURUG‘" pillColor={CORAL} ring={[0.52, 0.42, 90]} />
      <Icon src="ikon/07_diagnostic_magnifier.jpg" at={18.3} out={20.72} />

      {/* «Buni siz e'tiborsiz qoldirmang.» */}
      <Block lead={['buni', 20.85]} kw={['e’tiborsiz', 21.2]} color={TEAL} sub={['qoldirmang!', 21.76]} out={22.45} />
      <Icon src="ikon/06_protection_shield.jpg" at={20.95} out={22.45} x={820} y={1520} />

      {/* Yakun: «…chunki oyoqlaringiz… oyoqlaringizni parvarish qiling.» */}
      <Block lead={['chunki', 24.72]} kw={['oyoqlaringiz', 25.44]} color={TEAL} out={26.85} />
      <Block lead={['oyoqlaringizni', 26.95]} kw={['parvarish', 27.76]} color={TEAL} sub={['qiling', 28.05]} out={28.6} />
      <Card src="rasm/r5.jpg" at={27.05} out={28.6} pill="✓ SOG‘LOM" pillColor={TEAL} />
      <Check at={27.76} out={28.6} x={640} y={890} />

      {/* ===== Ovoz: videoning o'z ovozi (musiqa bilan) — o'zgarishsiz ===== */}
      <Audio src={staticFile('main.mp4')} volume={1} />
      {/* Hook (retsept vaqtlari; zoom-in va kesimga bog'langanlari +2,05 s suriladi) */}
      <S at={0} file="whoosh_in" from={0.6} vol={0.8} />
      <S at={0.22} file="click" vol={0.9} />
      <S at={IN_START - 0.3} file="riser" vol={0.7} />
      <S at={IN_START} file="whoosh_out" from={0.9} vol={0.55} />
      <S at={CUT1 / FPS} file="thump" vol={0.9} />
      <S at={CUT1 / FPS} file="shimmer" from={1.6} vol={0.3} />
      {/* Matn va kartochkalar */}
      <S at={5.5 - 0.45} file="deep_hit" vol={0.45} len={1.3} />
      <S at={6.625} file="soft_whoosh" vol={0.4} len={0.9} />
      <S at={7.25} file="soft_whoosh" vol={0.6} len={0.9} />
      <S at={7.34 - 0.45} file="deep_hit" vol={0.7} len={1.3} />
      <S at={7.45} file="popup" vol={0.35} len={0.6} />
      <S at={9.5} file="marker" from={0.8} vol={0.5} len={0.45} />
      <S at={11.05} file="soft_whoosh" vol={0.6} len={0.9} />
      <S at={11.5} file="popup" vol={0.35} len={0.6} />
      <S at={11.82 - 0.45} file="deep_hit" vol={0.7} len={1.3} />
      <S at={13.24} file="pops" from={0.03} vol={0.6} len={0.12} />
      <S at={13.82} file="pops" from={0.28} vol={0.6} len={0.14} />
      <S at={14.52} file="pops" from={0.47} vol={0.7} len={0.15} />
      <S at={15.75} file="soft_whoosh" vol={0.6} len={0.9} />
      <S at={15.95} file="popup" vol={0.35} len={0.6} />
      <S at={16.7 - 0.45} file="deep_hit" vol={0.7} len={1.3} />
      <S at={16.9} file="metal_click" vol={0.6} len={0.5} />
      <S at={17.98} file="soft_whoosh" vol={0.6} len={0.9} />
      <S at={18.3} file="popup" vol={0.35} len={0.6} />
      <S at={19.48 - 0.45} file="deep_hit" vol={0.7} len={1.3} />
      <S at={20.95} file="popup" vol={0.35} len={0.6} />
      <S at={21.2 - 0.45} file="deep_hit" vol={0.45} len={1.3} />
      {/* 2-katta o'tish: suckback riser kesimda tugaydi + whoosh impact cho'qqisi aynan 22,5 da */}
      <S at={22.5 - 1.35} file="suckback" from={1.2} vol={0.55} len={1.4} />
      <S at={22.5 - 0.58} file="whoosh_impact" from={1.2} vol={0.7} len={1.4} />
      <S at={25.44 - 0.45} file="deep_hit" vol={0.4} len={1.3} />
      <S at={27.05} file="soft_whoosh" vol={0.55} len={0.9} />
      <S at={27.76} file="confirm" vol={0.55} />
    </AbsoluteFill>
  );
};
