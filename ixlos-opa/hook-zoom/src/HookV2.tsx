// Hook zoom v2 — foydalanuvchi talabi: sekin zoom-out, so'zlar birin-ketin qiziqtirib chiqadi, markaz — opaning yuzi.
// So'zlarning chiqish usuli va joylashuvi referensdan (hook_zoom_referens.mov, f0–f31) o'lchangan:
//  1-so'z (kichik, oq)  : chap-yuqoridan aylanib tushadi, −80°→−12°, harflar ochiladi  (ref f1–f8)  · kenglik ≈28% · y≈45%
//  2-so'z (o'rta, oq)   : o'ng-pastdan 2,6× katta va xira holda kichrayib joyiga tushadi (ref f3–f8)  · ≈45% · y≈55%
//  3-so'z (katta, rang) : chapdan sirpanib kiradi, yoy bo'ylab, «!» alohida sakraydi   (ref f5–f14, f16) · ≈85% · y≈67%
//  Kamera yaqinlashganda (ref f20–f30) yoy kuchayadi.
// Bizda tezlik sekinlashtirilgan (≈×3), joylashuv yuz markaziga nisbatan, so'zlar iyakdan pastda.
import React, {useEffect, useState} from 'react';
import {AbsoluteFill, Sequence, interpolate, useCurrentFrame, Easing, staticFile, delayRender, continueRender} from 'remotion';
import {CameraMotionBlur} from '@remotion/motion-blur';
import {FONT, TEAL, A_SCALE, table, eOut, eIn, clamp, tf, textStyle, P, camZof, Arc, Sticker, Grid, Squares} from './Hook';

const FPS = 30;
const s2f = (s: number) => Math.round(s * FPS);

export type HookV2Props = {
  head: {x: number; y: number}; // yuz markazi (1080×1920)
  cut: number;                  // kesim kadri (30 fps)
  words: [string, string, string];
  bg: React.ReactNode;          // orqa tekislik (video yoki sinov foni)
};

// Vaqtlar (soniya)
export const T = {
  outEnd: 2.4,   // zoom-out 140% -> 100% shu vaqtgacha (sekin, ease-out)
  w1: 0.2,       // 1-so'z boshlanishi
  w2: 0.7,       // 2-so'z
  w3: 1.15,      // 3-so'z
  bang: 1.95,    // «!»
  sticker: 1.55, // stiker
};
const START_SCALE = 1.4;
const eSlow = Easing.bezier(0.33, 0, 0.2, 1);

// Kamera kattalashishi: sekin chekinish -> turish -> referensdagi tezlashuvchi kirish (ref f19.5–f31, 0,46 s)
export const camScale = (f: number, cut: number) => {
  const t = f / FPS;
  const inStart = cut / FPS - (31 - 19.5) / 25;
  if (t >= inStart) return {s: table(A_SCALE, 19.5 + (t - inStart) * 25), phase: 'in' as const, k: (t - inStart) / (cut / FPS - inStart)};
  const p = interpolate(t, [0, T.outEnd], [0, 1], {...clamp, easing: eSlow});
  return {s: START_SCALE + (1 - START_SCALE) * p, phase: 'out' as const, k: p};
};

// So'z 3D fazoda, markazi (x, y) da; z — kameraga yaqinlik (parallaks)
const W3: React.FC<{head: {x: number; y: number}; x: number; y: number; z: number; rot: number; enter: string; opacity?: number; style?: React.CSSProperties; origin?: string; children: React.ReactNode}> =
  ({head, x, y, z, rot, enter, opacity = 1, style, origin = '50% 60%', children}) => (
    <div style={{position: 'absolute', inset: 0, transformStyle: 'preserve-3d', transformOrigin: `${head.x}px ${head.y}px`,
      transform: `translateZ(${z}px) scale(${(P - z) / P})`, opacity}}>
      <div style={{position: 'absolute', left: x, top: y, transformStyle: 'preserve-3d'}}>
        <div style={{transform: `translate(-50%, -50%) ${enter} rotate(${rot}deg)`, transformOrigin: origin, transformStyle: 'preserve-3d', ...style}}>{children}</div>
      </div>
    </div>
  );

const Words: React.FC<{head: {x: number; y: number}; words: [string, string, string]; lens: number}> = ({head, words, lens}) => {
  const f = useCurrentFrame();
  const t = f / FPS;
  const [a, b, c] = words;
  // 1) kichik so'z: harflar ochiladi, strelkadek buriladi, yuqoridan tushadi (0,75 s)
  const p1 = interpolate(t, [T.w1, T.w1 + 0.75], [0, 1], {...clamp, easing: eOut});
  const drop = interpolate(t, [T.w1, T.w1 + 0.45], [-460, 0], {...clamp, easing: eOut});
  const shown = Math.ceil(interpolate(t, [T.w1 + 0.05, T.w1 + 0.65], [1, a.length], clamp));
  // 2) o'rta so'z: o'ng-pastdan katta bo'lib uchib keladi (0,6 s)
  const p2 = interpolate(t, [T.w2, T.w2 + 0.6], [0, 1], {...clamp, easing: eOut});
  // 3) katta so'z: chapdan sirpanadi (0,75 s), «!» sakraydi
  const p3 = interpolate(t, [T.w3, T.w3 + 0.75], [0, 1], {...clamp, easing: eOut});
  const bang = interpolate(t, [T.bang, T.bang + 0.08, T.bang + 0.22], [0, 1.4, 1], clamp);
  // Joylashuv: yuz markazidan pastga (iyak ≈ head.y + 145)
  const cx = head.x;
  return (<>
    <W3 head={head} x={cx - 40} y={head.y + 230} z={120} rot={-12 + (1 - p1) * -68} opacity={t >= T.w1 ? 1 : 0}
      enter={`translateY(${drop}px)`} origin="0% 100%"
      style={{...textStyle(84, '#fff'), filter: `blur(${(1 - p1) * 5}px)`}}>
      <Arc text={a} c={0.3 + lens * 0.25} size={80} shown={shown} />
    </W3>
    <W3 head={head} x={cx - 90} y={head.y + 410} z={200} rot={6 + (1 - p2) * 28} opacity={t >= T.w2 ? Math.min(1, p2 * 3) : 0}
      enter={`translate(${(1 - p2) * 620}px, ${(1 - p2) * 460}px) scale(${1 + (1 - p2) * 1.6})`}
      style={{...textStyle(205, '#fff'), filter: `blur(${(1 - p2) * 9}px)`}}>
      <Arc text={b} c={0.12 + (1 - p2) * 0.2 + lens * 0.3} size={205} />
    </W3>
    <W3 head={head} x={cx} y={head.y + 620} z={300} rot={2} opacity={t >= T.w3 ? Math.min(1, p3 * 3) : 0}
      enter={`translateX(${-(1 - p3) * 1250}px)`}
      style={{...textStyle(222, TEAL), filter: `blur(${(1 - p3) * 7}px)`}}>
      <Arc text={c} c={0.42 + (1 - p3) * 0.3 + lens * 0.45} size={222} />
      <span style={{display: 'inline-block', transform: `translateY(20px) rotate(24deg) scale(${bang})`, transformOrigin: '50% 90%'}}>!</span>
    </W3>
  </>);
};

export const HookV2: React.FC<HookV2Props> = ({head, cut, words, bg}) => {
  const f = useCurrentFrame();
  const {s, phase, k} = camScale(f, cut);
  const camZ = camZof(s);
  const camRy = phase === 'out' ? -4 * (1 - k) : 3 * k;
  const lens = phase === 'in' ? interpolate(k, [0.2, 1], [0, 1], {...clamp, easing: eIn}) : 0;
  return (
    <AbsoluteFill>
      <CameraMotionBlur shutterAngle={200} samples={10}>
        <AbsoluteFill style={{perspective: P, perspectiveOrigin: `${head.x}px ${head.y}px`, overflow: 'hidden'}}>
          <AbsoluteFill style={{transformStyle: 'preserve-3d', transformOrigin: `${head.x}px ${head.y}px`,
            transform: `translateZ(${camZ}px) rotateY(${camRy}deg)`}}>
            <AbsoluteFill>{bg}</AbsoluteFill>
            <Words head={head} words={words} lens={lens} />
            {/* stiker: yuzning o'ng yonida, z=150; Sticker ichidagi vaqt (ref f5.2) T.sticker ga suriladi */}
            <div style={{position: 'absolute', inset: 0, transformStyle: 'preserve-3d', transform: `translateZ(150px) scale(${(P - 150) / P})`, transformOrigin: `${head.x}px ${head.y}px`}}>
              <Sequence from={s2f(T.sticker) - Math.round(tf(5.2))} layout="none">
                <div style={{position: 'absolute', left: head.x + 200 - 720, top: head.y - 60 - 610, width: 1080, height: 1920}}><Sticker /></div>
              </Sequence>
            </div>
          </AbsoluteFill>
        </AbsoluteFill>
      </CameraMotionBlur>
      <Grid />
      <Squares />
    </AbsoluteFill>
  );
};

// Sinov: opasiz, qorong'i studiya foni + yuz joyi belgisi
const TEST_HEAD = {x: 520, y: 665};
const TestBg: React.FC = () => (
  <AbsoluteFill style={{background: `radial-gradient(circle at ${TEST_HEAD.x}px ${TEST_HEAD.y + 120}px, #1F3A36 0%, #0B1A18 45%, #050C0B 100%)`}}>
    <div style={{position: 'absolute', left: TEST_HEAD.x - 135, top: TEST_HEAD.y - 170, width: 270, height: 340, borderRadius: '50%',
      border: '4px dashed rgba(255,255,255,.35)'}} />
    <div style={{position: 'absolute', left: TEST_HEAD.x - 60, top: TEST_HEAD.y - 18, width: 120, textAlign: 'center', color: 'rgba(255,255,255,.45)',
      fontFamily: 'sans-serif', fontWeight: 700, fontSize: 30, letterSpacing: 4}}>YUZ</div>
    <div style={{position: 'absolute', left: TEST_HEAD.x - 260, top: TEST_HEAD.y + 170, width: 520, height: 900, borderRadius: '45% 45% 0 0',
      background: 'rgba(255,255,255,.05)'}} />
  </AbsoluteFill>
);
export const HOOK_TEST_CUT = 99;
export const HookTest: React.FC = () => {
  const f = useCurrentFrame();
  const [handle] = useState(() => delayRender('font'));
  useEffect(() => {
    new FontFace(FONT, `url(${staticFile('figtree900.woff2')})`, {weight: '900'}).load()
      .then((x) => { document.fonts.add(x); continueRender(handle); }).catch(() => continueRender(handle));
  }, [handle]);
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <Sequence durationInFrames={HOOK_TEST_CUT}>
        <HookV2 head={TEST_HEAD} cut={HOOK_TEST_CUT} words={['oyoqlaringizni', 'qarab', 'qo‘ying']} bg={<TestBg />} />
      </Sequence>
      <Sequence from={HOOK_TEST_CUT}>
        <AbsoluteFill style={{background: '#0B1A18'}} />
        <AbsoluteFill style={{background: TEAL, opacity: interpolate(f, [HOOK_TEST_CUT, HOOK_TEST_CUT + 4], [0.45, 0], clamp)}} />
      </Sequence>
    </AbsoluteFill>
  );
};
