import sharp from 'sharp';
import { createRequire } from 'module';
import { fileURLToPath } from 'url';
import path from 'path';
import { existsSync } from 'fs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

const SOURCE = '/Users/mac/Downloads/airforce base ks.jpg';
const OUT_DIR = path.join(root, 'public/icons');
const SIZES = [72, 96, 128, 144, 152, 192, 384, 512];

function overlay(size) {
  const bandH   = Math.round(size * 0.30);
  const nafSize  = Math.round(size * 0.20);
  const subSize  = Math.round(size * 0.09);
  const nafY     = size - bandH + Math.round(bandH * 0.56);
  const subY     = size - Math.round(bandH * 0.10);

  return Buffer.from(`
<svg width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">
  <!-- dark navy band -->
  <rect x="0" y="${size - bandH}" width="${size}" height="${bandH}"
        fill="rgba(14,32,56,0.85)"/>
  <!-- thin gold accent line -->
  <rect x="0" y="${size - bandH}" width="${size}" height="${Math.max(2, Math.round(size * 0.012))}"
        fill="#c9a84c"/>
  <!-- NAF -->
  <text x="${size / 2}" y="${nafY}"
        font-family="Arial Black,Impact,sans-serif"
        font-size="${nafSize}" font-weight="900"
        fill="white" text-anchor="middle" letter-spacing="${Math.round(size * 0.03)}">NAF</text>
  <!-- PERMIT SYSTEM -->
  <text x="${size / 2}" y="${subY}"
        font-family="Arial,sans-serif"
        font-size="${subSize}" font-weight="bold"
        fill="#93c5fd" text-anchor="middle" letter-spacing="${Math.round(size * 0.01)}">PERMIT SYSTEM</text>
</svg>`);
}

console.log('Generating NAF gate icons…');
for (const size of SIZES) {
  await sharp(SOURCE)
    .resize(size, size, { fit: 'cover', position: 'centre' })
    .composite([{ input: overlay(size), top: 0, left: 0 }])
    .png()
    .toFile(`${OUT_DIR}/icon-${size}x${size}.png`);
  console.log(`  ✓ ${size}×${size}`);
}

// Also write the Next.js app icon (192 → icon.png)
const appIconPath = path.join(root, 'src/app/icon.png');
await sharp(SOURCE)
  .resize(192, 192, { fit: 'cover', position: 'centre' })
  .composite([{ input: overlay(192), top: 0, left: 0 }])
  .png()
  .toFile(appIconPath);
console.log(`  ✓ src/app/icon.png (browser tab / favicon)`);

console.log('\nDone.');
