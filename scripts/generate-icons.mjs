import sharp from 'sharp'
import { mkdirSync } from 'fs'

mkdirSync('public/icons', { recursive: true })

// Pink rounded-square with a white box icon — matches the app's MDI package icon style
const svg = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="96" fill="#F070B8"/>
  <!-- box lid top face -->
  <polygon points="256,120 420,195 256,270 92,195" fill="white" opacity="0.95"/>
  <!-- box body left face -->
  <polygon points="92,210 92,370 256,445 256,285" fill="white" opacity="0.72"/>
  <!-- box body right face -->
  <polygon points="256,285 256,445 420,370 420,210" fill="white" opacity="0.88"/>
  <!-- centre seam -->
  <line x1="256" y1="285" x2="256" y2="445" stroke="#F070B8" stroke-width="8" opacity="0.4"/>
</svg>
`

const buf = Buffer.from(svg)

await sharp(buf).resize(192, 192).png().toFile('public/icons/icon-192.png')
await sharp(buf).resize(512, 512).png().toFile('public/icons/icon-512.png')
await sharp(buf).resize(180, 180).png().toFile('public/icons/apple-touch-icon.png')
await sharp(buf).resize(32,  32 ).png().toFile('public/favicon.ico')

console.log('Icons generated ✓')
