// Muqova — Ixlos opa stili (oldingi muqova: videos/Ixlos_opa_bodik_muqova.jpg uslubida):
// tepada oq lead + katta koral KALIT SO'Z, pastda firuza «PODOLOG MASLAHATI» pill, sub-qator + katta firuza ibora, PODO MASTER logotipi.
// Depth: kalit so'z opaning bosh ORTIDA (kesib olingan odam ustidan qo'yiladi). Kadr: 12,6 s (ko'z ochiq, og'iz yopiq).
// Profil to'ri (3:4, y 240–1680) va Reels xavfsiz zonasi ichida.
import React, {useEffect, useState} from 'react';
import {AbsoluteFill, Img, staticFile, delayRender, continueRender} from 'remotion';

const TEAL = '#14D2CC', CORAL = '#FC6670', UI = 'CoverUI', BR = 'CoverBrand';
const SHIFT = 120; // kadrni pastga surib, sarlavhaga joy
const glow = (c: string) => `0 0 2px rgba(0,0,0,.9), 0 2px 3px rgba(0,0,0,.6), 0 0 10px ${c}aa, 0 0 26px ${c}55, 0 8px 22px rgba(0,0,0,.5)`;
const key = (size: number, c: string): React.CSSProperties => ({fontFamily: UI, fontWeight: 900, fontSize: size, lineHeight: 0.92, color: c,
  letterSpacing: '-0.05em', textTransform: 'uppercase', whiteSpace: 'nowrap', textShadow: glow(c)});
const lead = (size: number): React.CSSProperties => ({fontFamily: UI, fontWeight: 700, fontSize: size, lineHeight: 1.05, color: '#fff',
  letterSpacing: '-0.03em', whiteSpace: 'nowrap', textShadow: '0 0 2px rgba(0,0,0,.8), 0 4px 18px rgba(0,0,0,.6)'});

export const Cover: React.FC = () => {
  const [h] = useState(() => delayRender('fonts'));
  useEffect(() => {
    Promise.all([
      new FontFace(UI, `url(${staticFile('intertight700.woff2')})`, {weight: '700'}).load(),
      new FontFace(UI, `url(${staticFile('intertight900.woff2')})`, {weight: '900'}).load(),
      new FontFace(BR, `url(${staticFile('montserrat700.woff2')})`, {weight: '700'}).load(),
      new FontFace(BR, `url(${staticFile('montserrat700cyr.woff2')})`, {weight: '700', unicodeRange: 'U+0400-04FF'}).load(),
    ]).then((l) => { l.forEach((x) => document.fonts.add(x)); continueRender(h); }).catch(() => continueRender(h));
  }, [h]);
  const img: React.CSSProperties = {position: 'absolute', left: 0, top: SHIFT, width: 1080, height: 1920};
  return (
    <AbsoluteFill style={{background: '#001410', overflow: 'hidden'}}>
      <Img src={staticFile('muqova/kadr4k.png')} style={{...img, filter: 'contrast(1.06) saturate(1.06)'}} />
      {/* yuqori va pastki to'q gradient (#002018 → #001010) */}
      <AbsoluteFill style={{background: 'linear-gradient(180deg, #002018 0%, rgba(0,32,24,.92) 12%, rgba(0,32,24,.35) 30%, rgba(0,0,0,0) 40%, rgba(0,0,0,0) 58%, rgba(0,16,16,.55) 72%, rgba(0,16,16,.92) 100%)'}} />
      {/* opa ortida yumshoq firuza nur — fondan ajralib tursin */}
      <div style={{position: 'absolute', left: 540 - 520, top: SHIFT + 640 - 520, width: 1040, height: 1040, borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(20,210,204,.28) 0%, rgba(20,210,204,.10) 40%, rgba(20,210,204,0) 68%)'}} />
      {/* sarlavha — kalit so'z bosh ORTIDA (depth): hijab harflarning pastini yopadi */}
      <div style={{position: 'absolute', left: 70, top: 398}}><div style={lead(76)}>Oyoqlaringizni qachon</div></div>
      <div style={{position: 'absolute', left: 64, top: 500}}><div style={key(178, CORAL)}>parvarish</div></div>
      <Img src={staticFile('muqova/odam4k.png')} style={img} />
      <div style={{position: 'absolute', right: 80, top: 700}}><div style={{...lead(64), textAlign: 'right'}}>qildingiz?</div></div>
      {/* pastki blok */}
      <div style={{position: 'absolute', left: 70, top: 1255, padding: '14px 32px', borderRadius: 999, background: TEAL,
        fontFamily: UI, fontWeight: 900, fontSize: 40, color: '#fff', letterSpacing: '0.01em', boxShadow: `0 0 26px ${TEAL}88`}}>• PODOLOG MASLAHATI</div>
      <div style={{position: 'absolute', left: 70, top: 1345}}><div style={lead(60)}>yoriq · tirnoq · qadoq · zamburug‘ —</div></div>
      <div style={{position: 'absolute', left: 64, top: 1420}}><div style={key(170, TEAL)}>4 ta belgi</div></div>
      {/* logotip */}
      <div style={{position: 'absolute', left: 0, right: 0, top: 1600, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
        <div style={{width: 240, height: 4, background: TEAL, borderRadius: 2, marginBottom: 22, boxShadow: `0 0 12px ${TEAL}`}} />
        <div style={{fontFamily: BR, fontWeight: 700, fontSize: 50, letterSpacing: '0.18em', color: '#fff', textShadow: '0 3px 14px rgba(0,0,0,.6)'}}>PODO MASTER</div>
        <div style={{fontFamily: BR, fontWeight: 700, fontSize: 22, letterSpacing: '0.42em', color: 'rgba(255,255,255,.85)', marginTop: 10}}>ПЕДИКЮРА И ПОДОЛОГИИ</div>
      </div>
    </AbsoluteFill>
  );
};
