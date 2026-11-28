# «Hook zoom in» — retsept

Foydalanuvchi «hook zoom qil» desa — shu montaj. Referens: `ixlos-opa/referenslar/hook_zoom_referens.mov` (3,4 s, 25 fps, «Shogirt qilib olaman!»).
Tayyor namuna: `ixlos-opa/natijalar/Ixlos_hook_v5_3D.mp4`, solishtirish: `solishtirish_v5_3D.mp4`. Loyiha: `ixlos-opa/hook-zoom/` (Remotion, `src/Hook.tsx`).

## Effektning mohiyati (o'lchangan, taxmin emas)
1. **Haqiqiy 3D sahna.** Video — orqa tekislik. So'zlar 3D fazoda **joyida turadi**, faqat **kamera yuradi** (Z bo'yicha dolly, perspektiva 1800 px). So'zlar kameradan har xil masofada: kichik so'z z=120, o'rta z=200, katta urg'u so'z z=300, stiker z=150 → zoom'da yaqindagisi tezroq o'sadi (parallaks).
2. **Kamera markazi — boshning markazi** (`HEAD` koordinatasi, 1080×1920 da opaning boshi ≈ 500,620).
3. **Kamera (A kadr, 0–1,24 s)**, video tekisligining kattalashishi (25 fps kadrlar):
   `1.32 1.25 1.20 1.17 1.14 1.113 1.088 1.068 1.051 1.037 1.027 1.018 1.012 1.007 1.003 1.0 1.0 1.0 1.0 1.0 1.013 1.02 1.035 1.06 1.099 1.144 1.21 1.283 1.38 1.5 1.65`
   = zoom-out 132%→100% (0–0,6 s, ease-out), turish (0,6–0,8 s), tezlashuvchi zoom-in 100%→165% (0,8–1,24 s). Kamera Z = P·(1−1/s). Kamera biroz aylanadi: rotateY −4°→0 (chiqish), 0→+3° (kirish).
4. **Kesim 1,24 s** → yaqin plan (B kadr): nisbiy zoom-in 0.864→1.0 (0,5 s, ease-out), so'ng sekin suzish (+2%, x +110 px, y −80 px). Kesimda firuza chaqnash (0,45→0, 4 kadr) va **firuza nur izi** (2 yoy, glow, 0,7 s da so'nadi).
5. **So'zlar** (3 ta: kichik / o'rta / ENG KATTA urg'u, masalan «tirnog'i / o'sib / kirmasin!»):
   - kichik (Figtree 900, 104 px, oq): harflar ochiladi va strelkadek −80° → **−12°** buriladi, ref f0.6–f9, yuqoridan tushadi.
   - o'rta (190 px, oq): o'ng pastdan 2,6× kattalikdan uchib keladi, ref f3–f8, burchak **+2…+6°** (deyarli tekis).
   - urg'u (196 px, firuza): chapdan sirpanib kiradi, ref f4–f12, burchak **+2°**, «!» f16 da alohida sakraydi.
   - Hammasi **aylanasimon (yoy)**: harflar kamalakdek — chetlari past, o'rtasi baland, har harf yoy bo'yicha buriladi va rotateY bilan silindr sirtidek. Yoy kuchi: kichik 0.30, o'rta 0.12, urg'u 0.42. Kamera yaqinlashganda yoy kuchayadi (+0.25…+0.45) va harflar cho'ziladi — referensdagi «oval» o'tish.
   - Kirishda blur (4–6 px → 0) + CameraMotionBlur (shutter 220°, 14 sample).
   - Joylashuv: so'zlar gavda sathida, boshni to'smaydi (kichik so'z iyakdan pastda).
6. **Stiker** (ref «MAKING OF» o'rniga): qo'lda chizilgan oyoq + «PODOLOG MASLAHATI», firuza konturli, 3 ta yulduzcha; f5.2 da 0→120%→100% sakraydi. Boshning yonida, yuzni to'smaydi.
7. **To'r va kvadratlar**: ekran ustida ingichka to'r (180 px, oq 10%), pastda har 3 kadrda almashuvchi firuza kvadratlar (screen, 22–42%). Kamera bilan harakatlanmaydi.
8. **Ovoz effektlari** (Drive to'plamidan, `sfx-yukla.sh`): whoosh_in (0 s, startFrom 0,6 s), **click 0,22 s** (stiker), **bass riser 0,5 s**, whoosh_out 0,8 s, **thump 1,24 s** (kesim), shimmer 1,24 s (0,3 hajm). Referensda aniqlangani: click (aniq), riser (ehtimol), kesimdagi zarba (turi aniq, fayli taxminiy). Oxirida `loudnorm=I=-14`.

## Yangi video bilan qilish tartibi
1. Foydalanuvchidan **xom, yozuvsiz, o'tirib gapirgan** video so'rang (ideal: umumiy plan ≥1,3 s + yaqin plan ≥2 s; bitta kameradan crop ham bo'ladi).
2. `cd ixlos-opa/hook-zoom && npm i && ./sfx-yukla.sh`
3. `public/clipA.mp4` (umumiy plan) va `public/clipB.mp4` (yaqin plan) ni almashtiring: `ffmpeg -ss START -t DUR -i video.mp4 -c:v libx264 -crf 16 public/clipA.mp4`. clipA uzunligi ≥1,24 s bo'lsa `playbackRate` ni 1 ga qo'ying (`src/Hook.tsx`).
4. `src/Hook.tsx` da: `HEAD` (bosh markazi), so'zlar matni va x/y, stiker joyi, B kadr `bx/by` (yuz) ni yangi kadrga moslang. So'zlar boshni to'smasin.
5. `node render.mjs stills 6,16,23,30,35,40` → referensning shu vaqtdagi kadrlari bilan yonma-yon tekshiring (ref kadr = bizning kadr × 25/30).
6. `node render.mjs video` → `ffmpeg -i out/hook.mp4 -c:v copy -af loudnorm=I=-14:TP=-1.5:LRA=7 hook_final.mp4`.
7. Solishtirish: `ffmpeg -i referens.mov -i hook_final.mp4 -filter_complex "[0:v]fps=30,scale=540:960[a];[1:v]scale=540:960[b];[a][b]hstack=shortest=1" -map 1:a ...`.
8. Ikkalasini foydalanuvchiga yuboring.

## Yangi referensni o'lchash (xuddi shu aniqlikda)
- Kamera: `python3 tools/track2.py ref.mov BAZA_KADR BOSH OXIR` — har kadrni turg'un kadr bilan SIFT+RANSAC solishtiradi (zanjir qilib hisoblamang — xato yig'iladi). Matn o'tadigan joyni niqobdan chiqaring.
- So'z burchagi va yoyi: har harf markazini topib, chiziqli (burchak) va kvadratik (yoy) moslash.
- SFX: `match2.py` / `verify.py` — faqat yuqori chastotalarda (gap ovozi bosib ketmasin).
