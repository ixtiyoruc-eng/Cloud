---
name: ixlos-opa-stili
description: Ixlos opa (PODO MASTER, podolog) reellari uchun hamma narsa bitta joyda — montaj uslubi, ranglar, shriftlar, animatsiyalar, «hook zoom» effekti, referenslar, ikonkalar, ovoz effektlari va tayyor loyihalar. Foydalanuvchi «Ixlos opa stili», «Ixlos opa», «PODO MASTER», «podolog videosi», «hook zoom», «hook zoom in» desa yoki Ixlos opa videosini montaj qilishni so'rasa, shu skill'ni ochib ishlashni boshlang.
---

# Ixlos opa stili (PODO MASTER)

Foydalanuvchi o'zbek tilida yozadi, javob ham o'zbekcha (lotin) bo'lsin.

**«Ixlos opa stili» desa:** shu faylni o'qing → `ixlos-opa/README.md` → foydalanuvchidan xom (yozuvsiz) videoni so'rang (yubormagan bo'lsa) → quyidagi qoidalar bo'yicha montaj qiling.
**«hook zoom» / «hook zoom in» desa:** shu papkadagi `hook-zoom.md` ni oching va aynan o'sha retsept bo'yicha qiling.

Jonli qo'llanma (hamma animatsiya demo bilan): https://claude.ai/artifact/TMusPdzStvxr8x7GnFW8LW
Manbasi: `ixlos-opa/stil-sahifa/index.html` (o'zgartirsangiz, Artifact'ni shu fayldan qayta joylang).

## Foydalanuvchi qanday ishlashni xohlaydi (muhim)
- «100% o'xshasin, chala kerak emas». Taxmin qilmang — referensni kadrma-kadr **o'lchang** (kamera zoom'i, so'z burchaklari va yoylari, vaqtlar). `ixlos-opa/tools/` skriptlari shu uchun.
- Har natijani referens bilan **yonma-yon** video qilib yuboring (`solishtirish_*.mp4`), so'ng alohida tayyor video.
- **Glitch ishlatilmaydi.** Nur izi har doim depth bilan (bosh alohida qatlamga kesiladi, iz uning orqasidan o'tadi), silliq.
- To'liq ekranli grafik sahnalarda video kadr ishlatilmaydi; mazmun internetdagi ishonchli manbalardan (AAP va h.k.) olinadi.
- Matn boshni (opaning ham, chaqaloqning ham) to'smasin.
- Trend musiqani yuklab bo'lmaydi (mualliflik huquqi). Video musiqasiz ham chiqariladi, trend qo'shiqni foydalanuvchi Instagram'da qo'shadi.
- Bir qarama-qarshilik: opa «kusachka bilan olmang» deydi, AAP esa bolalar kusachkasini xavfsiz deydi — matnda opaning fikriga amal qiling, kerak bo'lsa so'rang.

## Brend
- Firuza `#00C0C0` (videoda `#00ACC0`; hook zoom'da `#14D2CC`) — ma'lumot, yechim, asosiy kalit so'z.
- Koral `#FC6670` (muqovada `#F85868`) — muammo, xavf, «olmang», «shart emas».
- Oq matn yumshoq soya bilan. To'q fon: `#002018 → #001010` (muqova), `#06110F` (to'liq ekranli sahnalar).
- Shrift: kalit so'z — Inter Tight 900, katta harf, −5…−6% tracking; lead/sub — Inter Tight 700/600; brend — Montserrat 700, keng tracking. Hook zoom — Figtree 900.
- Logotip: «PODO MASTER / ПЕДИКЮРА И ПОДОЛОГИИ», ustida ingichka firuza chiziq.

## Matn tizimi (oddiy reellar)
- Uch qavat: kichik oq lead → katta rangli KALIT SO'Z → o'ngga tekislangan sub-qator. Har iborada bitta kalit so'z.
- Chapdan 60 px (5,5%). Yaqin planda yuqori uchdan birda, o'rta planda ko'krak sathida (45–62%).
- Lead nutqdan 0,3–0,6 s oldin; kalit so'z aynan aytilganda blur bilan kiradi (blur 28px→0, 108%→100%, 0,2–0,27 s); sub 0,5–0,8 s keyin. Blok 1,5–3,5 s.
- Urg'ular: koral halqa + «✕ …» yorliq, qaychi punktir chizig'i, tirnoq ikonka kartochkasi, ✓ belgi, kovush + koral X, «1-qadam» firuza pill, ( QAVS ) ichidagi so'z, obuna kartochkasi, PODO MASTER outro.
- O'tishlar: faqat 2 ta katta (zoom-blur yoki REC ramka), qolgani cut.
- Kesimsiz (one-take) to'liq ekranli sahnalar va absalix AE usullari (3D kamera, sahnaga sho'ng'ish, karusel, so'zma-so'z CTA): `ixlos-opa/referenslar/REFERENSLAR.md`.

## Ovoz
−14 LUFS, ovoz ≈ −16 dBFS (shovqin tozalangan), musiqa ovozdan ~7 dB past, oxirida ~2,5 s fade. Har doim musiqali va musiqasiz versiya.

## Repodagi narsalar (`ixlos-opa/`)
- `stil-sahifa/` — qo'llanma sahifasi.
- `referenslar/` — `hook_zoom_referens.mov`, `fullscreen_ref1_ai_motion.mp4`, `fullscreen_ref2_faces.mp4`, `REFERENSLAR.md`.
- `ikonkalar/3d_ikonkalar/` — 12 ta firuza 3D ikonka (oyoq izi, tirnoq, xoch, skalpel, kovush, qalqon, lupa, kalendar, joylashuv, telefon, yulduz, kamera). `ikonkalar/rasmlar/` — oq fondagi oyoq/tirnoq/asbob rasmlari (kesib olib ishlatiladi).
- `hook-zoom/` — Remotion loyihasi (retsept: `hook-zoom.md`).
- `tools/` — `track2.py` (kamera zoom/siljishni o'lchash), `match2.py`/`verify.py` (referensda qaysi SFX ishlatilganini topish), `aep4.py`/`aep5.py` (After Effects .aep ni AE'siz o'qish, `pip install py-aep`).
- `natijalar/` — tayyor hook zoom (v5 3D) va solishtirish.
- Opaning videolari: `videos/` (LFS). Yengil nusxa tarixda: `git fetch --depth=200 origin master && git show 94d2460:yuklash/Ixlos_opa_musiqasiz_yengil.mp4 > x.mp4`. Bu videoda yozuvlar yopishgan; yozuvsiz bo'laklar: 41.95–43.85 s, 69.56–70.20 s.

## Muhit
- `video-setup.sh` (repo ildizida) — Python kutubxonalar, shriftlar, Remotion.
- SFX to'plami Google Drive'da (Epidemic Sound, repoga qo'yilmagan): `ixlos-opa/hook-zoom/sfx-yukla.sh`. Tarmoqda `drive.google.com` va `drive.usercontent.google.com` ochiq bo'lishi kerak.
