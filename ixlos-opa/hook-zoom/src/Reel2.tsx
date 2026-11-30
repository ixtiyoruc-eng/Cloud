// Ixlos opa — «Oyoq parvarishi» reeli, v6: hook zoom'siz, Ixlos opa stilida, musiqa bitiga tushirilgan.
// • Bitlar videoning o'z musiqasidan (librosa, perkussiv qism): 152 BPM, oraliq ≈0,395 s. Har kalit so'z nutqqa eng yaqin bitda kiradi.
// • Har bitda kadr va kalit so'z yengil «puls» qiladi; kesimlarda punch-zoom + firuza chaqnash.
// • Depth: opa kesib olingan (u2net_human_seg) — rasm kartochkalari va katta sarlavhalar uning ORTIDA, bosh/yelka ularni to'sadi.
// • Instagram xavfsiz zonasi: hamma matn/rasm x 60–940, y 250–1480 ichida (yuqori 250, pastki 440, o'ng 140 px bo'sh).
// • Glow: kalit so'zlar o'z rangida porlaydi; oq matnda yumshoq oq glow. Tinch holatda blur yo'q — hammasi tiniq.
import React, {useEffect, useState} from 'react';
import {AbsoluteFill, Audio, Img, OffthreadVideo, Sequence, interpolate, useCurrentFrame, staticFile, delayRender, continueRender, Easing} from 'remotion';

export const FPS = 30;
export const REEL2_FRAMES = 853;
const TEAL = '#14D2CC';
const CORAL = '#FC6670';
const UI = 'ReelUI';
const s2f = (s: number) => Math.round(s * FPS);
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const eOut = Easing.bezier(0.16, 1, 0.3, 1);

// Instagram xavfsiz zonasi
export const SAFE = {top: 250, bottom: 1480, left: 60, right: 940};
const SAFE_W = SAFE.right - SAFE.left;

// Musiqa bitlari (o'lchangan)
const BEATS = [0.15, 0.56, 0.95, 1.34, 1.74, 2.14, 2.48, 2.83, 3.31, 3.72, 4.11, 4.50, 4.90, 5.28, 5.64, 6.08, 6.47, 6.88, 7.28, 7.67, 8.07, 8.46, 8.86, 9.25, 9.65, 10.04, 10.44, 10.83, 11.23, 11.62, 12.02, 12.42, 12.81, 13.20, 13.61, 14.00, 14.40, 14.79, 15.17, 15.58, 15.98, 16.37, 16.68, 17.07, 17.44, 17.86, 18.25, 18.66, 19.08, 19.48, 19.93, 20.33, 20.72, 21.12, 21.52, 21.92, 22.30, 22.70, 23.06, 23.50, 23.88, 24.29, 24.67, 25.08, 25.47, 25.88, 26.26, 26.61, 26.94, 27.32, 27.65, 28.05];
// Oxirgi bitdan beri o'tgan vaqt -> puls (0..1)
const beatPulse = (t: number, decay = 0.13) => {
  let last = -10;
  for (const b of BEATS) { if (b <= t) last = b; else break; }
  return Math.exp(-(t - last) / decay);
};

// Kesimlar (manba 24 fps, kadr farqi bilan o'lchangan)
const CUTS = [0, 3.292, 6.625, 11.0, 15.708, 17.917, 22.5, 28.42];
// Har kadrdagi yuz markazi (Haar detektori)
const FACE = [[520, 665], [520, 655], [547, 654], [560, 655], [530, 650], [530, 670], [500, 680]];

// ===== Video qatlamlari: fon (bg) va kesib olingan opa (person), bir xil transform bilan =====
// Kamera: bitli puls YO'Q (kadr tebranardi). Faqat mazmunli joylarda silliq zoom-in / zoom-out.
// set — kesimda shu qiymatdan boshlanadi; to/d — t dan boshlab d soniyada silliq (ease-in-out) o'tadi.
type CamKey = {t: number; set?: number; to?: number; d?: number};
const CAM: CamKey[] = [
  {t: 0, set: 1.0}, {t: 0.2, to: 1.06, d: 3.0},                       // sekin push-in
  {t: 3.292, set: 1.1}, {t: 3.292, to: 1.0, d: 0.7},                  // kesimdan keyin silliq zoom-out
  {t: 5.1, to: 1.12, d: 0.6},                                           // «PARVARISH» — zoom-in
  {t: 6.625, set: 1.0}, {t: 7.1, to: 1.09, d: 0.55},                   // «YORILGANMI?» — zoom-in
  {t: 9.45, to: 1.0, d: 0.7},                                           // «QURUQLIK» — javob, zoom-out
  {t: 11.0, set: 1.0}, {t: 11.45, to: 1.1, d: 0.55},                   // «O'YIB OLMANG!»
  {t: 14.25, to: 1.16, d: 0.45},                                        // «YIRING»
  {t: 15.708, set: 1.08}, {t: 15.708, to: 1.0, d: 0.6},                // kesim, zoom-out
  {t: 16.5, to: 1.09, d: 0.5},                                          // «UYDA KESMANG!»
  {t: 17.917, set: 1.0}, {t: 19.3, to: 1.1, d: 0.55},                  // «ZAMBURUG'»
  {t: 20.6, to: 1.03, d: 0.5},                                          // «buni…»
  {t: 21.35, to: 1.17, d: 0.55},                                        // «QOLDIRMANG!» — kuchli urg'u
  {t: 22.5, set: 1.12}, {t: 22.5, to: 1.0, d: 0.9},                    // 2-qism: keng plan, silliq zoom-out
  {t: 26.05, to: 1.06, d: 0.6},                                         // «HAR KUNI»
  {t: 27.45, to: 1.11, d: 0.6},                                         // «PARVARISH QILING!»
];
const eCam = Easing.bezier(0.45, 0, 0.2, 1);
const camScale = (t: number) => {
  let v = 1;
  for (const k of CAM) {
    if (k.t > t) break;
    if (k.set !== undefined) v = k.set;
    if (k.to !== undefined && k.d) {
      const p = eCam(Math.min(1, (t - k.t) / k.d));
      v = v + (k.to - v) * p;
    }
  }
  return v;
};

// ===== Matn uslublari (Ixlos opa stili + glow) =====
// glow + o'qilishi uchun qora kontur va soya (oq xalat ustida ham ajralib tursin)
const glow = (c: string, k = 1) => `0 0 2px rgba(0,0,0,.9), 0 2px 3px rgba(0,0,0,.6), 0 0 ${10 * k}px ${c}aa, 0 0 ${26 * k}px ${c}55, 0 8px 22px rgba(0,0,0,.5)`;
const kStyle = (size: number, color: string, g = 1): React.CSSProperties => ({
  fontFamily: UI, fontWeight: 900, fontSize: size, lineHeight: 0.95, color, letterSpacing: '-0.035em', textTransform: 'uppercase',
  whiteSpace: 'nowrap', textShadow: glow(color, g), WebkitTextStroke: `${Math.max(1.5, size * 0.014)}px rgba(0,0,0,.35)`, paintOrder: 'stroke fill',
});
const lStyle = (size: number, w = 700): React.CSSProperties => ({
  fontFamily: UI, fontWeight: w, fontSize: size, lineHeight: 1.1, color: '#fff', letterSpacing: '-0.01em', whiteSpace: 'nowrap',
  textShadow: '0 0 2px rgba(0,0,0,.9), 0 2px 4px rgba(0,0,0,.6), 0 0 14px rgba(255,255,255,.35)',
});
const fit = (txt: string, max: number, w = SAFE_W) => Math.min(max, w / (txt.length * 0.63));

// Kirish: 0,22 s blur 18→0 va 112→100%, chiqish 0,15 s. Tinch holatda blur yo'q.
const Fx: React.FC<{at: number; out: number; children: React.ReactNode; style?: React.CSSProperties; dy?: number; dx?: number; origin?: string; beat?: boolean}> =
  ({at, out, children, style, dy = 0, dx = 0, origin = '0% 50%', beat}) => {
    const f = useCurrentFrame();
    const t = f / FPS;
    if (t < at || t >= out) return null;
    const p = interpolate(t, [at, at + 0.22], [0, 1], {...clamp, easing: eOut});
    const q = interpolate(t, [out - 0.15, out], [0, 1], clamp);
    const bp = 0; // bitli puls olib tashlandi (tebranish)
    const bl = (1 - p) * 18 + q * 12;
    return <div style={{position: 'absolute', ...style, opacity: Math.min(1, p * 1.8) * (1 - q),
      filter: bl > 0.05 ? `blur(${bl}px)` : undefined,
      transform: `translate(${(1 - p) * dx}px, ${(1 - p) * dy}px) scale(${1.12 - 0.12 * p + bp - q * 0.04})`, transformOrigin: origin}}>{children}</div>;
  };

type BlockT = {lead?: [string, number]; kw: [string, number]; color: string; sub?: [string, number]; out: number; y?: number; max?: number};
const Block: React.FC<BlockT> = ({lead, kw, color, sub, out, y = 880, max = 128}) => {
  const ks = fit(kw[0], max);
  return (<>
    {lead && <Fx at={lead[1]} out={out} dy={16} style={{left: SAFE.left, top: y}}><div style={lStyle(48)}>{lead[0]}</div></Fx>}
    <Fx at={kw[1]} out={out} dx={-40} beat style={{left: SAFE.left - 4, top: y + 60}}><div style={kStyle(ks, color)}>{kw[0]}</div></Fx>
    {sub && <Fx at={sub[1]} out={out} dy={12} origin="100% 50%" style={{right: 1080 - SAFE.right, top: y + 74 + ks}}>
      <div style={{...lStyle(46, 600), textAlign: 'right'}}>{sub[0]}</div></Fx>}
  </>);
};

// So'zma-so'z ro'yxat
const ListItem: React.FC<{txt: string; at: number; out: number; y: number; color?: string; size?: number}> = ({txt, at, out, y, color = '#fff', size = 64}) => (
  <Fx at={at} out={out} dx={-30} beat style={{left: SAFE.left, top: y}}>
    <div style={{display: 'flex', alignItems: 'center', gap: 18}}>
      <div style={{width: 20, height: 20, borderRadius: 10, background: CORAL, boxShadow: `0 0 14px ${CORAL}`}} />
      <div style={{...kStyle(size, color, color === '#fff' ? 0.5 : 1), letterSpacing: '-0.03em'}}>{txt}</div>
    </div>
  </Fx>
);

// ===== ORQA qatlam (opa ortida): rasm kartochkasi — bosh/yelka uni to'sadi =====
const CW = 340, CH = 600, CX = SAFE.right - CW, CY = 270;
const CardBack: React.FC<{src: string; at: number; out: number; pill: string; pillColor: string; ring?: [number, number, number]}> = ({src, at, out, pill, pillColor, ring}) => {
  const f = useCurrentFrame();
  const t = f / FPS;
  if (t < at || t >= out) return null;
  const p = interpolate(t, [at, at + 0.35], [0, 1], {...clamp, easing: eOut});
  const q = interpolate(t, [out - 0.18, out], [0, 1], clamp);
  const drift = interpolate(t, [at, out], [1, 1.025], clamp);
  const pp = interpolate(t, [at + 0.2, at + 0.42], [0, 1], {...clamp, easing: eOut});
  const rp = ring ? interpolate(t, [at + 0.35, at + 0.75], [0, 1], {...clamp, easing: eOut}) : 0;
  const col = pillColor;
  return (
    <div style={{position: 'absolute', left: CX, top: CY, width: CW, height: CH, perspective: 1400}}>
      <div style={{position: 'absolute', inset: 0, opacity: Math.min(1, p * 1.6) * (1 - q),
        transform: `translateY(${(1 - p) * 240}px) rotateY(${-24 + 14 * p}deg) rotateZ(${(1 - p) * 6 + 2}deg) scale(${(0.85 + 0.15 * p) * drift - q * 0.05})`,
        transformOrigin: '50% 100%'}}>
        <div style={{position: 'absolute', inset: 0, borderRadius: 34, overflow: 'hidden', border: `6px solid ${TEAL}`,
          boxShadow: `0 0 30px ${TEAL}aa, 0 0 70px ${TEAL}55, 0 30px 60px rgba(0,0,0,.5)`}}>
          <Img src={staticFile(src)} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
          {ring && <svg viewBox={`0 0 ${CW} ${CH}`} style={{position: 'absolute', inset: 0}}>
            <ellipse cx={ring[0] * CW} cy={ring[1] * CH} rx={ring[2]} ry={ring[2] * 0.85} fill="none" stroke={CORAL} strokeWidth={8}
              strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - rp}
              style={{filter: `drop-shadow(0 0 8px ${CORAL})`}} />
          </svg>}
        </div>
        <div style={{position: 'absolute', right: 16, top: 16, padding: '10px 22px', borderRadius: 999, background: col,
          fontFamily: UI, fontWeight: 900, fontSize: 32, color: '#fff', letterSpacing: '0.02em', boxShadow: `0 0 22px ${col}, 0 8px 18px rgba(0,0,0,.35)`,
          transform: `scale(${pp})`, transformOrigin: '100% 50%'}}>{pill}</div>
      </div>
    </div>
  );
};

// Katta sarlavha opaning bosh ORTIDA (depth): bosh tepasidan chiqadi, hijob harflarning pastini to'sadi
const BackTitle: React.FC<{txt: string; at: number; out: number; color: string; y?: number}> = ({txt, at, out, color, y = 395}) => {
  const f = useCurrentFrame();
  const t = f / FPS;
  if (t < at || t >= out) return null;
  const p = interpolate(t, [at, at + 0.3], [0, 1], {...clamp, easing: eOut});
  const q = interpolate(t, [out - 0.18, out], [0, 1], clamp);
  const size = fit(txt, 200, SAFE_W + 20);
  return <div style={{position: 'absolute', left: SAFE.left - 10, width: SAFE_W + 20, top: y, textAlign: 'center',
    opacity: Math.min(1, p * 1.6) * (1 - q), transform: `translateY(${(1 - p) * 120}px) scale(${1.15 - 0.15 * p})`,
    filter: p < 1 ? `blur(${(1 - p) * 14}px)` : undefined}}>
    <span style={kStyle(size, color, 1.3)}>{txt}</span></div>;
};

// 3D ikonka (chap tomonda, boshdan chapda, xavfsiz zonada) — glow ramka
const Icon: React.FC<{src: string; at: number; out: number; cross?: number}> = ({src, at, out, cross}) => {
  const f = useCurrentFrame();
  const t = f / FPS;
  if (t < at || t >= out) return null;
  const s = interpolate(t, [at, at + 0.16, at + 0.3], [0, 1.12, 1], clamp);
  const q = interpolate(t, [out - 0.15, out], [0, 1], clamp);
  const cp = cross !== undefined ? interpolate(t, [cross, cross + 0.25], [0, 1], {...clamp, easing: eOut}) : 0;
  return (
    <div style={{position: 'absolute', left: SAFE.left + 10, top: 520, width: 170, height: 170, opacity: 1 - q,
      transform: `scale(${s * (1 - q * 0.2)}) rotate(-6deg)`}}>
      <div style={{position: 'absolute', inset: 0, borderRadius: 36, overflow: 'hidden', border: `5px solid ${TEAL}`,
        boxShadow: `0 0 24px ${TEAL}aa, 0 16px 34px rgba(0,0,0,.5)`}}>
        <Img src={staticFile(src)} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
      </div>
      {cross !== undefined && <svg viewBox="0 0 170 170" style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
        {[['M 26 26 L 144 144', 0], ['M 144 26 L 26 144', 0.5]].map(([d, o]) => (
          <path key={d as string} d={d as string} stroke={CORAL} strokeWidth={16} strokeLinecap="round" fill="none" pathLength={1}
            strokeDasharray="1 1" strokeDashoffset={1 - Math.max(0, Math.min(1, cp * 2 - (o as number) * 2))} style={{filter: `drop-shadow(0 0 8px ${CORAL})`}} />))}
      </svg>}
    </div>
  );
};

const Check: React.FC<{at: number; out: number; x: number; y: number}> = ({at, out, x, y}) => {
  const f = useCurrentFrame();
  const t = f / FPS;
  if (t < at || t >= out) return null;
  const p = interpolate(t, [at, at + 0.3], [0, 1], {...clamp, easing: eOut});
  return <svg viewBox="0 0 100 100" style={{position: 'absolute', left: x, top: y, width: 110, height: 110, overflow: 'visible'}}>
    <path d="M 12 54 L 40 80 L 90 18" stroke={TEAL} strokeWidth={14} fill="none" strokeLinecap="round" strokeLinejoin="round"
      pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - p} style={{filter: `drop-shadow(0 0 10px ${TEAL})`}} /></svg>;
};

// Kesimdagi firuza chaqnash (glow)
const CutFlash: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / FPS;
  let k = 0;
  for (const c of CUTS.slice(1, -1)) k = Math.max(k, t >= c ? Math.exp(-(t - c) / 0.09) : 0);
  return <AbsoluteFill style={{background: `radial-gradient(circle at 50% 40%, ${TEAL} 0%, rgba(20,210,204,0) 70%)`, opacity: k * 0.35, mixBlendMode: 'screen'}} />;
};

// ===== Sahna qatlamlari: [orqa elementlar] fon ustida, opa ustidan to'sadi; [old elementlar] eng ustida =====
const BACK = (<>
  <BackTitle txt="oyoqlaringiz" at={0.56} out={3.25} color={TEAL} />
  <BackTitle txt="e’tiborsiz" at={21.12} out={22.45} color={TEAL} />
  <BackTitle txt="oyoqlaringiz" at={22.70} out={24.6} color={TEAL} />
  <CardBack src="rasm/r1.jpg" at={6.88} out={10.95} pill="✕ YORIQ" pillColor={CORAL} />
  <CardBack src="rasm/r2.jpg" at={11.23} out={15.65} pill="O‘SIB KIRGAN" pillColor={CORAL} ring={[0.42, 0.33, 62]} />
  <CardBack src="rasm/r3.jpg" at={15.98} out={17.88} pill="QADOQ" pillColor={CORAL} ring={[0.5, 0.48, 80]} />
  <CardBack src="rasm/r4.jpg" at={18.25} out={20.72} pill="ZAMBURUG‘" pillColor={CORAL} ring={[0.52, 0.42, 78]} />
  <CardBack src="rasm/r5.jpg" at={26.94} out={28.6} pill="✓ SOG‘LOM" pillColor={TEAL} />
</>);
const FRONT = (<>
  {/* 0–3,29: «Oyoqlaringizni qarab… qachon parvarish qildingiz?» */}
  <Block lead={['qachon', 1.74]} kw={['parvarish', 2.14]} color={TEAL} sub={['qildingiz?', 2.83]} out={3.27} />
  {/* 3,29–6,625 (takror dubl): so'zma-so'z */}
  <Block kw={['qarab qo‘ying!', 3.72]} color={TEAL} out={4.86} />
  <Block lead={['qachondan beri', 4.90]} kw={['parvarish', 5.28]} color={CORAL} sub={['qilmadingiz?', 5.64]} out={6.6} />
  {/* Tovon */}
  <Block lead={['tovoningiz', 7.28]} kw={['yorilganmi?', 7.28]} color={CORAL} sub={['achishyaptimi?', 8.07]} out={9.2} />
  <Block lead={['sababi', 9.25]} kw={['quruqlik', 9.65]} color={TEAL} out={10.95} />
  {/* Tirnoq */}
  <Block lead={['tirnog‘ingizni', 11.23]} kw={['o‘yib olmang!', 11.62]} color={CORAL} out={15.6} />
  <ListItem txt="achishadi" at={13.20} out={15.6} y={1100} />
  <ListItem txt="qizaradi" at={13.61} out={15.6} y={1190} />
  <ListItem txt="yiring" at={14.40} out={15.6} y={1280} color={CORAL} size={76} />
  {/* Qadoq */}
  <Block lead={['kichkina bo‘lsa ham', 15.98]} kw={['uyda kesmang!', 16.68]} color={CORAL} out={17.85} />
  {/* Zamburug' */}
  <Block lead={['po‘st tashlab qichishyaptimi?', 18.25]} kw={['zamburug‘', 19.48]} color={CORAL} sub={['bo‘lishi mumkin', 20.33]} out={20.72} />
  {/* E'tibor */}
  <Block lead={['buni', 20.72]} kw={['qoldirmang!', 21.52]} color={CORAL} out={22.45} />
  {/* Yakun */}
  <Block lead={['chunki', 24.67]} kw={['har kuni', 26.26]} color={TEAL} out={26.9} />
  <Block lead={['oyoqlaringizni', 26.94]} kw={['parvarish qiling!', 27.65]} color={TEAL} out={28.6} />
  <Check at={28.05} out={28.6} x={SAFE.right - 120} y={1100} />
  {/* Ikonkalar */}
  <Icon src="ikon/01_footprint.jpg" at={7.67} out={10.9} />
  <Icon src="ikon/02_nail_care.jpg" at={12.02} out={15.6} />
  <Icon src="ikon/04_scalpel.jpg" at={16.37} out={17.85} cross={17.07} />
  <Icon src="ikon/07_diagnostic_magnifier.jpg" at={18.66} out={20.7} />
  <Icon src="ikon/06_protection_shield.jpg" at={20.72} out={22.45} />
</>);

// Bitta kadr segmenti: fon -> orqa elementlar -> opa -> (old elementlar keyin)
const Shot: React.FC<{i: number}> = ({i}) => {
  const f = useCurrentFrame(); // Sequence ichida: segment boshidan
  const from = s2f(CUTS[i]);
  const t = (f + from) / FPS;
  const s = camScale(t);
  const [cx, cy] = FACE[i];
  const tr: React.CSSProperties = {transform: `scale(${s})`, transformOrigin: `${cx}px ${cy}px`};
  return (
    <AbsoluteFill>
      <AbsoluteFill style={tr}><OffthreadVideo src={staticFile('main30.mp4')} startFrom={from} muted style={{width: 1080, height: 1920}} /></AbsoluteFill>
      <Sequence from={-from} layout="none">{BACK}</Sequence>
      <AbsoluteFill style={tr}><OffthreadVideo src={staticFile('personAll.webm')} startFrom={from} muted transparent style={{width: 1080, height: 1920}} /></AbsoluteFill>
    </AbsoluteFill>
  );
};

const S: React.FC<{at: number; file: string; vol?: number; from?: number; len?: number}> = ({at, file, vol = 0.7, from = 0, len}) => (
  <Sequence from={Math.max(0, Math.round(at * FPS))} durationInFrames={len ? Math.round(len * FPS) : undefined}>
    <Audio src={staticFile(`sfx/${file}.mp3`)} startFrom={Math.round(from * FPS)} volume={vol * 0.3} />
  </Sequence>
);

export const Reel2: React.FC<{safeGuide?: boolean}> = ({safeGuide}) => {
  const [handle] = useState(() => delayRender('fonts'));
  useEffect(() => {
    const faces = [600, 700, 900].map((w) => new FontFace(UI, `url(${staticFile(`intertight${w}.woff2`)})`, {weight: String(w)}));
    Promise.all(faces.map((x) => x.load())).then((l) => { l.forEach((x) => document.fonts.add(x)); continueRender(handle); })
      .catch(() => continueRender(handle));
  }, [handle]);
  return (
    <AbsoluteFill style={{background: '#000'}}>
      {CUTS.slice(0, -1).map((c, i) => (
        <Sequence key={i} from={s2f(c)} durationInFrames={s2f(CUTS[i + 1]) - s2f(c) + (i === CUTS.length - 2 ? 10 : 0)}><Shot i={i} /></Sequence>
      ))}
      {FRONT}
      <CutFlash />
      {safeGuide && <div style={{position: 'absolute', left: SAFE.left, top: SAFE.top, width: SAFE_W, height: SAFE.bottom - SAFE.top, border: '4px dashed #ff0'}} />}

      {/* Ovoz: videoning o'z ovozi va musiqasi o'zgarishsiz + SFX bitlarda */}
      <Audio src={staticFile('main.mp4')} />
      <S at={0.56} file="soft_whoosh" vol={0.6} len={0.9} />
      <S at={2.14 - 0.45} file="deep_hit" vol={0.6} len={1.3} />
      <S at={3.292} file="whoosh_impact" from={1.6} vol={0.6} len={1.0} />
      <S at={3.72} file="pops" from={0.28} vol={0.7} len={0.14} />
      <S at={5.28 - 0.45} file="deep_hit" vol={0.6} len={1.3} />
      <S at={6.625} file="soft_whoosh" vol={0.5} len={0.9} />
      <S at={6.88} file="soft_whoosh" vol={0.6} len={0.9} />
      <S at={7.28 - 0.45} file="deep_hit" vol={0.7} len={1.3} />
      <S at={7.67} file="popup" vol={0.35} len={0.6} />
      <S at={9.65} file="marker" from={0.8} vol={0.5} len={0.45} />
      <S at={11.0} file="soft_whoosh" vol={0.5} len={0.9} />
      <S at={11.62 - 0.45} file="deep_hit" vol={0.7} len={1.3} />
      <S at={12.02} file="popup" vol={0.35} len={0.6} />
      <S at={13.20} file="pops" from={0.03} vol={0.6} len={0.12} />
      <S at={13.61} file="pops" from={0.28} vol={0.6} len={0.14} />
      <S at={14.40} file="pops" from={0.47} vol={0.7} len={0.15} />
      <S at={15.708} file="soft_whoosh" vol={0.5} len={0.9} />
      <S at={16.68 - 0.45} file="deep_hit" vol={0.7} len={1.3} />
      <S at={17.07} file="metal_click" vol={0.6} len={0.5} />
      <S at={17.917} file="soft_whoosh" vol={0.5} len={0.9} />
      <S at={18.66} file="popup" vol={0.35} len={0.6} />
      <S at={19.48 - 0.45} file="deep_hit" vol={0.7} len={1.3} />
      <S at={21.12} file="soft_whoosh" vol={0.5} len={0.9} />
      <S at={21.52 - 0.45} file="deep_hit" vol={0.6} len={1.3} />
      <S at={22.5 - 1.35} file="suckback" from={1.2} vol={0.55} len={1.4} />
      <S at={22.5 - 0.58} file="whoosh_impact" from={1.2} vol={0.7} len={1.4} />
      <S at={26.26 - 0.45} file="deep_hit" vol={0.5} len={1.3} />
      <S at={26.94} file="soft_whoosh" vol={0.55} len={0.9} />
      <S at={28.05} file="confirm" vol={0.55} />
    </AbsoluteFill>
  );
};
