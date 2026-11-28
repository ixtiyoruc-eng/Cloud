#!/bin/bash
# Ovoz effektlarini Google Drive'dagi «new sfx.rar» to'plamidan yuklab, kerakli 6 tasini public/sfx ga qo'yadi.
# Effektlar Epidemic Sound litsenziyali, shuning uchun repoga qo'shilmagan.
# Tarmoqda drive.google.com va drive.usercontent.google.com ochiq bo'lishi kerak.
set -e
cd "$(dirname "$0")"
ID=1jF4SRWcHMveRxdKvDkmPNixXP699ggQd
TMP=$(mktemp -d)
curl -sSL -A "Mozilla/5.0" -o "$TMP/sfx.rar" "https://drive.usercontent.google.com/download?id=$ID&export=download&confirm=t"
command -v unar >/dev/null || apt-get install -y -q unar >/dev/null
unar -q -o "$TMP/x" "$TMP/sfx.rar" || true   # arxivdagi 14 ta fayl buzilgan, bu xato normal
X="$TMP/x/new sfx"; mkdir -p public/sfx
cp "$X/click/ES_User Interface, Click, Button Press Click, Tap, Video Game, Back, Return, Negative - Epidemic Sound.mp3" public/sfx/click.mp3
cp "$X/riser/ES_Bass, Sharp Detail Riser - Epidemic Sound.mp3" public/sfx/riser.mp3
cp "$X/wood hit/ES_Thump, Hit, Hollow 02 - Epidemic Sound.mp3" public/sfx/thump.mp3
cp "$X/whosh/fast whoosh.mp3" public/sfx/whoosh_in.mp3
cp "$X/whosh/ES_Swooshes, Swish, Short, Wind Gusts, Dry - Epidemic Sound.mp3" public/sfx/whoosh_out.mp3
cp "$X/ES_Christmas, Chimes, Sparkle, Magic, Shimmer Dust 03 - Epidemic Sound.mp3" public/sfx/shimmer.mp3
echo "To'liq to'plam: $X (kerak bo'lsa boshqa effektlarni ham shu yerdan oling)"
ls -la public/sfx
