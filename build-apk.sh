#!/bin/bash

# ============================================================
#  BookInShorts — APK Builder
#  Run: bash build-apk.sh
# ============================================================

set -e

# ── Colors ──────────────────────────────────────────────────
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
BOLD='\033[1m'
RESET='\033[0m'

info()    { echo -e "${BLUE}[INFO]${RESET}  $1"; }
success() { echo -e "${GREEN}[OK]${RESET}    $1"; }
warn()    { echo -e "${YELLOW}[WARN]${RESET}  $1"; }
error()   { echo -e "${RED}[ERROR]${RESET} $1"; exit 1; }
step()    { echo -e "\n${BOLD}▶ $1${RESET}"; }

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
OUTPUT_DIR="$SCRIPT_DIR/output"
APK_NAME="BookInShorts.apk"

echo -e "${BOLD}"
echo "  ╔══════════════════════════════════╗"
echo "  ║   BookInShorts APK Builder       ║"
echo "  ╚══════════════════════════════════╝"
echo -e "${RESET}"

cd "$SCRIPT_DIR"

# ── 1. Check prerequisites ───────────────────────────────────
step "Checking prerequisites"

# Node
if ! command -v node &>/dev/null; then
  error "Node.js not found. Install from https://nodejs.org"
fi
success "Node $(node -v)"

# Java (required for Gradle — must be 17 or 21, NOT 22+)
# Auto-select Java 17 if available via macOS java_home
if /usr/libexec/java_home -v 17 &>/dev/null 2>&1; then
  export JAVA_HOME=$(/usr/libexec/java_home -v 17)
  export PATH="$JAVA_HOME/bin:$PATH"
  info "Auto-selected Java 17 at $JAVA_HOME"
elif /usr/libexec/java_home -v 21 &>/dev/null 2>&1; then
  export JAVA_HOME=$(/usr/libexec/java_home -v 21)
  export PATH="$JAVA_HOME/bin:$PATH"
  info "Auto-selected Java 21 at $JAVA_HOME"
elif ! command -v java &>/dev/null; then
  error "Java not found.\n\n  Run: brew install --cask temurin@17"
else
  # Check version — warn if too new
  JAVA_MAJOR=$(java -version 2>&1 | awk -F[\"_] '/version/ {print $2}' | cut -d. -f1)
  if [ "$JAVA_MAJOR" -gt 21 ] 2>/dev/null; then
    error "Java $JAVA_MAJOR is too new for Gradle. Install Java 17:\n\n  brew install --cask temurin@17\n\n  Then re-run this script — it will auto-detect Java 17."
  fi
fi
JAVA_VER=$(java -version 2>&1 | head -1)
success "Java: $JAVA_VER"

# Android SDK / ANDROID_HOME
if [ -z "$ANDROID_HOME" ]; then
  # Common locations
  CANDIDATES=(
    "$HOME/Library/Android/sdk"
    "$HOME/Android/Sdk"
    "/usr/local/lib/android/sdk"
  )
  for c in "${CANDIDATES[@]}"; do
    if [ -d "$c" ]; then
      export ANDROID_HOME="$c"
      break
    fi
  done
fi

if [ -z "$ANDROID_HOME" ] || [ ! -d "$ANDROID_HOME" ]; then
  error "Android SDK not found.\n\n  Install Android Studio from https://developer.android.com/studio\n  Then set ANDROID_HOME in your shell:\n    export ANDROID_HOME=\$HOME/Library/Android/sdk\n\n  Or install via Homebrew:\n    brew install --cask android-studio"
fi
success "Android SDK: $ANDROID_HOME"

# Add platform-tools to PATH if needed
export PATH="$PATH:$ANDROID_HOME/platform-tools:$ANDROID_HOME/cmdline-tools/latest/bin"

# Check for build-tools
BUILD_TOOLS_DIR="$ANDROID_HOME/build-tools"
if [ ! -d "$BUILD_TOOLS_DIR" ] || [ -z "$(ls -A "$BUILD_TOOLS_DIR" 2>/dev/null)" ]; then
  warn "Android build-tools not found. Open Android Studio → SDK Manager → SDK Tools and install Build Tools."
fi

# ── 2. Install node_modules if missing ──────────────────────
step "Installing dependencies"

if [ ! -d "node_modules" ]; then
  info "node_modules not found — running npm install..."
  npm install --legacy-peer-deps
else
  success "node_modules present"
fi

# ── 3. Expo prebuild (generates android/ native project) ────
step "Running Expo prebuild"

if [ -d "android" ]; then
  info "android/ directory already exists — skipping prebuild"
  info "(Delete android/ and re-run to regenerate from scratch)"
else
  info "Generating native Android project..."
  npx expo prebuild --platform android --no-install
  success "Prebuild complete"
fi

# ── 4. Build APK with Gradle ────────────────────────────────
step "Building APK (this takes 2–5 minutes on first build)"

cd android

# Make gradlew executable
chmod +x gradlew

# Remove stale CMake cache (causes externalNativeBuildClean to fail when codegen dirs are absent)
info "Clearing CMake cache..."
rm -rf app/.cxx

# Clean previous build artifacts
info "Cleaning previous builds..."
./gradlew clean --quiet

# Assemble debug APK
info "Assembling debug APK..."
./gradlew assembleDebug \
  --warning-mode none \
  --quiet \
  -Dorg.gradle.daemon=false \
  -Dorg.gradle.jvmargs="-Xmx4g -XX:MaxMetaspaceSize=512m"

cd "$SCRIPT_DIR"

# ── 5. Copy APK to output/ ───────────────────────────────────
step "Locating APK"

APK_SOURCE="android/app/build/outputs/apk/debug/app-debug.apk"

if [ ! -f "$APK_SOURCE" ]; then
  error "APK not found at $APK_SOURCE — build may have failed"
fi

mkdir -p "$OUTPUT_DIR"
cp "$APK_SOURCE" "$OUTPUT_DIR/$APK_NAME"

APK_SIZE=$(du -sh "$OUTPUT_DIR/$APK_NAME" | cut -f1)
success "APK built: $OUTPUT_DIR/$APK_NAME ($APK_SIZE)"

# ── 6. Optional: Install via ADB ────────────────────────────
step "Installing on device"

ADB="$ANDROID_HOME/platform-tools/adb"

if [ ! -f "$ADB" ]; then
  warn "adb not found at $ADB"
  info "Skipping auto-install. Transfer the APK manually:"
  echo ""
  echo "  📁  $OUTPUT_DIR/$APK_NAME"
  echo ""
  echo "  → Copy to phone via USB / AirDrop / Google Drive"
  echo "  → Tap the APK on your phone to install"
  echo "  → Allow 'Install from Unknown Sources' when prompted"
else
  DEVICES=$("$ADB" devices | grep -v "List of devices" | grep "device$" | wc -l | tr -d ' ')

  if [ "$DEVICES" -eq 0 ]; then
    warn "No Android device connected via USB."
    info "To install automatically next time:"
    echo "  1. Connect your phone via USB"
    echo "  2. Enable USB Debugging (Settings → Developer Options → USB Debugging)"
    echo "  3. Re-run this script"
    echo ""
    info "APK is ready at:"
    echo "  📁  $OUTPUT_DIR/$APK_NAME"
  else
    info "Found $DEVICES device(s). Installing..."
    "$ADB" install -r "$OUTPUT_DIR/$APK_NAME"
    success "BookInShorts installed on your device!"
    info "Look for the BookInShorts icon in your app drawer."
  fi
fi

# ── Done ─────────────────────────────────────────────────────
echo ""
echo -e "${GREEN}${BOLD}══════════════════════════════════════${RESET}"
echo -e "${GREEN}${BOLD}  ✅  Build complete!${RESET}"
echo -e "${GREEN}${BOLD}══════════════════════════════════════${RESET}"
echo ""
echo -e "  APK location:"
echo -e "  ${BOLD}$OUTPUT_DIR/$APK_NAME${RESET}"
echo ""
echo -e "  To install manually:"
echo -e "  ${BOLD}adb install -r $OUTPUT_DIR/$APK_NAME${RESET}"
echo ""
