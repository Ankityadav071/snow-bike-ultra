#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SDK_DIR="${ANDROID_SDK_ROOT:-${ANDROID_HOME:-/opt/android-sdk}}"
ANDROID_JAR="${SDK_DIR}/platforms/android-35/android.jar"
BT_DIR="${SDK_DIR}/build-tools/35.0.0"

AAPT2="${BT_DIR}/aapt2"
ZIPALIGN="${BT_DIR}/zipalign"
APKSIGNER="${BT_DIR}/apksigner"
D8="${BT_DIR}/d8"
if [ ! -x "$D8" ]; then
  D8="${SDK_DIR}/cmdline-tools/latest/bin/d8"
fi

BUILD_DIR="${ROOT}/android/build"
WWW_DIR="${ROOT}/android/assets/www"
OUT_DIR="${ROOT}/dist-android"
KEYSTORE="${ROOT}/android/debug.keystore"
APK_OUT="${OUT_DIR}/dilli-to-himalaya-heroes.apk"

echo "[1/7] Building production web bundle..."
cd "$ROOT"
npm run build

echo "[2/7] Generating Android launcher icons..."
python3 "${ROOT}/scripts/generate_android_icons.py"

echo "[3/7] Staging and optimizing web assets into android/assets/www..."
rm -rf "$BUILD_DIR" "$WWW_DIR"
mkdir -p "$BUILD_DIR/compiled" "$BUILD_DIR/gen" "$BUILD_DIR/classes" "$BUILD_DIR/dex" "$WWW_DIR" "$OUT_DIR"
cp -R "${ROOT}/dist/." "$WWW_DIR/"
python3 - <<'PY' "$WWW_DIR/textures"
import sys
from pathlib import Path
from PIL import Image

tex_dir = Path(sys.argv[1])
if tex_dir.exists():
    before = sum(p.stat().st_size for p in tex_dir.rglob("*.png"))
    for p in tex_dir.rglob("*.png"):
        im = Image.open(p)
        if max(im.size) > 512:
            im.thumbnail((512, 512), Image.Resampling.LANCZOS)
        if "normal" not in p.name and im.mode == "RGB":
            im = im.quantize(colors=256, method=Image.Quantize.FASTOCTREE)
        elif "normal" not in p.name and im.mode == "RGBA" and "rgba" not in p.name and "puff" not in p.name:
            im = im.convert("RGB").quantize(colors=256, method=Image.Quantize.FASTOCTREE)
        im.save(p, format="PNG", optimize=True)
    after = sum(p.stat().st_size for p in tex_dir.rglob("*.png"))
    print(f"Optimized Android textures: {before/1024/1024:.2f}MB -> {after/1024/1024:.2f}MB")
PY

echo "[4/7] Compiling resources and linking APK shell with aapt2..."
"$AAPT2" compile --dir "${ROOT}/android/res" -o "$BUILD_DIR/compiled/res.zip"
"$AAPT2" link \
  -o "$BUILD_DIR/base.apk" \
  -I "$ANDROID_JAR" \
  --manifest "${ROOT}/android/AndroidManifest.xml" \
  --java "$BUILD_DIR/gen" \
  -A "${ROOT}/android/assets" \
  --auto-add-overlay \
  "$BUILD_DIR/compiled/res.zip"

echo "[5/7] Compiling Java sources and dexing with d8..."
JAVA_FILES=$(find "${ROOT}/android/src" "$BUILD_DIR/gen" -name "*.java")
javac --release 11 -cp "$ANDROID_JAR" -d "$BUILD_DIR/classes" $JAVA_FILES
CLASS_FILES=$(find "$BUILD_DIR/classes" -name "*.class")
"$D8" --lib "$ANDROID_JAR" --min-api 26 --output "$BUILD_DIR/dex" $CLASS_FILES

echo "[6/7] Packaging classes.dex and aligning APK..."
cp "$BUILD_DIR/base.apk" "$BUILD_DIR/unsigned.apk"
(cd "$BUILD_DIR/dex" && zip -u "$BUILD_DIR/unsigned.apk" classes.dex)
"$ZIPALIGN" -f -p 4 "$BUILD_DIR/unsigned.apk" "$BUILD_DIR/aligned.apk"

echo "[7/7] Signing and verifying APK..."
if [ ! -f "$KEYSTORE" ]; then
  keytool -genkeypair -v \
    -keystore "$KEYSTORE" \
    -storepass android \
    -alias dilliheroes \
    -keypass android \
    -keyalg RSA \
    -keysize 2048 \
    -validity 10000 \
    -dname "CN=Dilli to Himalaya Heroes,O=Indie,C=IN" >/dev/null 2>&1
fi

"$APKSIGNER" sign \
  --ks "$KEYSTORE" \
  --ks-pass pass:android \
  --ks-key-alias dilliheroes \
  --key-pass pass:android \
  --out "$APK_OUT" \
  "$BUILD_DIR/aligned.apk"

"$APKSIGNER" verify --verbose "$APK_OUT" | sed -n '1,10p'
BADGING=$("$AAPT2" dump badging "$APK_OUT")
printf '%s\n' "$BADGING" | sed -n '1,6p'
ls -lh "$APK_OUT"
echo "APK READY: $APK_OUT"
