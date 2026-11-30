---
name: cyberdom-captions
description: Cyber Dom (kompyuter klubi) reellari uchun kinetik captions uslubi — referensdagi vertikal «blur roll» (faol qator aniq, oldingi/keyingi qator kulrang va blur), so'zma-so'z chiqish, logo ranglari (oq + qizil #F42818), yengil glow va flash, yuzga tracking, referensdan olingan sound effectlar, Instagram safe zone, render oldidan preview artifact va muqova. Foydalanuvchi «Cyber Dom», «CyberDom», «kiberdom», «Cyber Dom stili», «shu captions stili», «blur roll captions» desa yoki Cyber Dom videosiga captions qo'yishni so'rasa, shu skill'ni oching.
---

# Cyber Dom captions stili

Javoblar o'zbek tilida (lotin). Barcha fayllar: `cyberdom/` (repo ildizida). Tafsilotlar: `cyberdom/README.md`.

## Foydalanuvchi qanday ishlashni xohlaydi (muhim)
- **Videoning boshqa joyiga tegilmaydi**: rang berilmaydi, kesilmaydi, ovoz balansi o'zgarmaydi — faqat captions + SFX qo'shiladi.
- **Sifat tushmasin**: asl o'lcham/fps (masalan 2160×3840, 25 fps), H.265 CRF 12 (manbadan yuqori bitrate), AAC 320k.
- **Render oldidan preview artifact** ko'rsatiladi (video + jonli captions canvas'da + SFX ovozi). Foydalanuvchi matnni tasdiqlagach render qilinadi.
- **Logo videoga qo'yilmaydi** — faqat ranglari ishlatiladi.
- Tayyor fayl to'liq sifatda: shu repo'ga (`videos/`, Git LFS) push qilib, `https://github.com/ixtiyoruc-eng/Cloud/raw/<branch>/videos/<fayl>` link beriladi + SendUserFile.
- Tezkor so'rovlarda («faqat ovozi kerak») — past sifatda tez eksport qiling, 4K ni kutmang.
- Muqova ham shu uslubda (1080×1920 + 4K), matn 3:4 grid ichida.

## Uslub (referens: `cyberdom/referenslar/referens_captions.mp4`)
- **Shrift**: referensda SF Pro Display Bold; o'rniga **Inter Bold 700**, tracking −0.028em, so'z oralig'i 0.2em (zich!). Kenglikni `letterSpacing` bilan o'lchang — aks holda oralar ochilib ketadi.
- **Ranglar**: oq `#FFFFFF`, logo qizili `#F42818` — kalit so'zlar (brend nomi, aksiya, raqamlar, «ko'p pul»).
- **Vertikal blur roll**: har bir qator 1–2 so'z; faol qator o'rtada aniq (150px @4K); oldingisi tepada, keyingisi pastda — kulrang `#D2D2D2`, blur ~13px, 84% o'lcham, ~75% ko'rinish. Roll 0.36s outExpo. Keyingi qator gapirilishidan ~0.5s oldin blur bo'lib ko'rinadi.
- **So'z chiqishi**: aytilgan paytda pastdan (0.35em) blur 16→0, 0.32s outExpo; qizil tusdan oqqa o'tadi (kalit so'z oqdan qizilga) + outBack «pop».
- **Glow/flash**: oddiy so'zda yengil oq glow, kalit so'zda qizil glow; chiqishda oq flash 0.4s so'nadi. Ostida yumshoq qora soya (o'qilishi uchun).
- **Stack**: gap tugaganda butun blok blur bilan yuqoriga chiqib yo'qoladi (0.24s).
- **Joy**: yuzga tracking (YuNet), blok markazi = yuz markazi + 1.25×yuz balandligi (ko'krak), x 900–1180, y 1750–2650 (@4K). IG safe zone @4K: tepa 500, past 840, chap 120, o'ng 240.

## SFX (referensdan, shovqini tozalangan: `cyberdom/sfx/`)
- Har so'zga yumshoq pop (`pop_03/04/05/16/17/18`, −9 dB), kalit so'zga zarba `pop_00` (−6 dB), har roll o'tishida swish (`pop_07`/`pop_13`, −10 dB). Umumiy master **−12 dB** (foydalanuvchi «azgina pasaytir» degan daraja).
- «Faqat SFX» versiyasi: asl ovozsiz, SFX peak −6 dBFS ga normallashtiriladi (`SFX_ONLY=1`).

## Ish tartibi (qisqa)
1. Fayllarni yuklab olish (Drive: `drive.usercontent.google.com/download?id=..&export=download&confirm=t`).
2. Transkripsiya: o'zbekcha nutq uchun `AlexAnoshka/fast-whisper-uz-rubaistt-v2-medium-ct2` (eng yaxshi so'z vaqtlari) + `Kotib/uzbek_stt_v1`, `hostmepanda/whisper-large-v3-turbo-uzbek-ct2` bilan solishtiring. Noaniq qatorlarni preview'da «tekshiring» deb belgilab, foydalanuvchidan so'rang. Jargon/sleng aynan foydalanuvchi yozgandek («inashunin», «mozzila», «dalshe», «bosasla», «karochi»).
3. `engine/captions.js` dagi `S` (stack → qator → [so'z, vaqt, kalit]) ni yangilang.
4. Yuz: `tools/face.py` → `tools/track.py <cut_kadr>`.
5. Preview: `preview/template.html` (fontlar base64, engine va track ichiga qo'yiladi) + 540×960 preview.mp4 → Artifact.
6. Render: `tools/render.js` (2 parallel jarayon) → PNG overlay → ffmpeg overlay + `tools/mix.py` ovozi → H.265.
7. Muqova: `muqova/cover_template.html` (Playwright, deviceScaleFactor 2).
