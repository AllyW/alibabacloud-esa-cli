#!/bin/bash
# Build standalone binary for esa-cli using bun

set -e

echo "🚀 Building esa-cli standalone binaries..."

# Color output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Get version from package.json
VERSION=$(node -p "require('./package.json').version")

# Generate version.ts file
echo -e "${YELLOW}Generating version.ts...${NC}"
cat > ./src/libs/version.ts << EOF
/**
 * Auto-generated version file - do not edit manually
 * Generated at build time from package.json
 */
export const VERSION = '${VERSION}';
EOF

# Create build directory
mkdir -p ./build

# Patch less package to fix binary bundling issue
# less uses require/import '../../package.json' which fails when bundled
echo -e "${YELLOW}Patching less package for binary bundling...${NC}"
node ./scripts/patch-less.cjs

# Sign macOS binaries with ad-hoc signature (required for macOS to run them)
sign_macos() {
    local file=$1
    if command -v codesign &> /dev/null; then
        echo -e "${YELLOW}Signing $file...${NC}"
        codesign --force --sign - "$file"
    fi
}

# Build binaries - all dependencies will be bundled

# Build for macOS arm64
echo -e "${YELLOW}Building for macOS arm64...${NC}"
bun build ./src/index.ts --compile --outfile ./build/esa-cli-darwin-arm64 --target=bun-darwin-arm64

# Build for Linux arm64
echo -e "${YELLOW}Building for Linux arm64...${NC}"
bun build ./src/index.ts --compile --outfile ./build/esa-cli-linux-arm64 --target=bun-linux-arm64

# Build for Windows x64
echo -e "${YELLOW}Building for Windows x64...${NC}"
bun build ./src/index.ts --compile --outfile ./build/esa-cli-windows-x64.exe --target=bun-windows-x64

echo -e "${GREEN}✅ Build complete!${NC}"
echo ""
echo "Binaries created in ./build/:"
ls -lh ./build/
