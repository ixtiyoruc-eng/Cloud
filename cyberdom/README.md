# Cyber Dom — captions loyihasi

Skill: `.claude/skills/cyberdom-captions/SKILL.md` (uslub qoidalari shu yerda).

## Papkalar
| Papka | Nima bor |
|---|---|
| `engine/captions.js` | Captions engine (preview va 4K render uchun bitta kod). `S` — matn va vaqtlar. |
| `engine/track.json` | Yuz tracking yo'li (birinchi video uchun namuna). |
| `engine/captions_v1_eski.js` | Birinchi (rad etilgan) variant — tarix uchun. |
| `tools/` | Skriptlar (pastda). `yunet.onnx` — yuz aniqlash modeli. |
| `sfx/` | Referens videodan kesilgan, shovqini tozalangan SFX (`pop_00` zarba, `pop_07/13` swish, qolganlari pop). |
| `referenslar/` | Captions referens videosi, logo (rang manbai), referens kadrlari. |
| `preview/template.html` | Render oldidan ko'rsatiladigan artifact shabloni (`__FONT__`, `__FONT2__`, `__ENGINE__`, `__TRACK__`). |
| `muqova/cover_template.html` | Muqova shabloni (`__F__` = Inter Bold base64, `frame.jpg` yonida). |
| `fonts/` | Inter Bold va Inter Display Bold (lotin subset, woff2). |

## Muhit o'zgaruvchilari
`WORK` — ish papkasi, `SRC` — xom video, `REF` — referens video.

## Buyruqlar
```bash
pip install faster-whisper opencv-python-headless fonttools brotli
# 1) Transkripsiya (so'z vaqtlari bilan)
ffmpeg -i "$SRC" -vn -ac 1 -ar 16000 $WORK/main16k.wav
WORK=$WORK python3 tools/asr.py $WORK/main16k.wav AlexAnoshka/fast-whisper-uz-rubaistt-v2-medium-ct2 uz
# 2) Yuz tracking
WORK=$WORK SRC=$SRC python3 tools/face.py
WORK=$WORK python3 tools/track.py 118 engine/track.json   # 118 = sahna kesimi kadri (bo'lmasa bo'sh qoldiring)
# 3) SFX (faqat yangi referens bo'lsa): ffmpeg -i "$REF" -vn -ac 1 -ar 44100 $WORK/ref_audio.wav
#    WORK=$WORK REF=$REF python3 tools/sfx.py  — sokin joylar ro'yxatini (quiet) referensga moslang
# 4) Ovoz: cue'lar engine'dan olinadi
WORK=$WORK node tools/mix.js > $WORK/cues.json
WORK=$WORK SRC=$SRC python3 tools/mix.py $WORK/mix44.wav -12 44100              # ovoz + SFX
WORK=$WORK SRC=$SRC SFX_ONLY=1 python3 tools/mix.py $WORK/sfx_only.wav -12 44100 # faqat SFX
# 5) Overlay kadrlar (574 kadr ≈ 10 daqiqa, 2 jarayon)
node tools/render.js $WORK/frames 25 0 290 & node tools/render.js $WORK/frames 25 290 574 & wait
# 6) Yakuniy video (sifat saqlanadi)
ffmpeg -i "$SRC" -framerate 25 -i $WORK/frames/f_%04d.png -i $WORK/mix44.wav \
  -filter_complex "[0:v][1:v]overlay=0:0:format=auto,format=yuv420p[v]" -map "[v]" -map 2:a \
  -c:v libx265 -preset medium -crf 12 -tag:v hvc1 -color_primaries bt709 -color_trc bt709 -colorspace bt709 \
  -c:a aac -b:a 320k -movflags +faststart out.mp4
```

## Birinchi loyiha
`videos/CyberDom_captions_4K.mp4`, muqova `videos/CyberDom_muqova.jpg` (+ `_4K`).
Preview artifact: https://claude.ai/artifact/SeXhPx9j6DGRYHqWm3kVUb
