import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import * as simpleIcons from 'simple-icons';
import subsetFont from 'subset-font';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const CONFIG_PATH = path.join(__dirname, 'config.json');
const AVATAR_PATH = path.join(__dirname, 'avatar.jpg');
const DATA_PATH = path.join(__dirname, 'data', 'github.json');
const CARDS_DIR = path.join(__dirname, 'cards');
const README_PATH = path.join(ROOT_DIR, 'README.md');
const PREVIEW_PATH = path.join(__dirname, 'preview.html');

const FONT_400_PATH = path.join(
  ROOT_DIR,
  'node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff2'
);
const FONT_700_PATH = path.join(
  ROOT_DIR,
  'node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-700-normal.woff2'
);

// 5x7 pixel font for uppercase A-Z, 0-9, and basic symbols
const PIXEL_FONT = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01111', '10000', '10000', '10000', '10000', '10000', '01111'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01111', '10000', '10000', '10111', '10001', '10001', '01110'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
  J: ['00111', '00010', '00010', '00010', '10010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  '0': ['01110', '10011', '10101', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['01110', '10000', '10000', '11110', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00001', '01110'],
  ' ': ['000', '000', '000', '000', '000', '000', '000'],
};

const ICON_ALIASES = {
  'node.js': 'nodedotjs',
  'github actions': 'githubactions',
  html5: 'html5',
  css3: 'css3',
  python: 'python',
  javascript: 'javascript',
  openai: 'openai',
  anthropic: 'anthropic',
  telegram: 'telegram',
  express: 'express',
  sqlite: 'sqlite',
  fastapi: 'fastapi',
  git: 'git',
  docker: 'docker',
  linux: 'linux',
  react: 'react',
  github: 'github',
};

const FALLBACK_LINE_ICONS = {
  globe:
    'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm7.93 9h-3.95a15.3 15.3 0 0 0-1.15-5.05A8.03 8.03 0 0 1 19.93 11zM12 4.04c.83 1.2 1.98 3.63 2.27 6.96H9.73C10.02 7.67 11.17 5.24 12 4.04zM4.07 13h3.95c.14 1.84.57 3.6 1.15 5.05A8.03 8.03 0 0 1 4.07 13zm3.95-2H4.07a8.03 8.03 0 0 1 5.1-5.05A15.3 15.3 0 0 0 8.02 11zM12 19.96c-.83-1.2-1.98-3.63-2.27-6.96h4.54c-.29 3.33-1.44 5.76-2.27 6.96zm2.83-1.91c.58-1.45 1.01-3.21 1.15-5.05h3.95a8.03 8.03 0 0 1-5.1 5.05z',
  mail:
    'M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zm0 2v.51l8 5.33 8-5.33V6H4zm16 12V8.83l-7.44 4.96a1 1 0 0 1-1.12 0L4 8.83V18h16z',
  repo:
    'M4 3a2 2 0 0 0-2 2v13a3 3 0 0 0 3 3h14a1 1 0 0 0 1-1V4a1 1 0 0 0-1-1H4zm1 2h13v11H5a3 3 0 0 0-1 .17V5a1 1 0 0 1 1-1zm0 13a1 1 0 0 1 1-1h12v2H5a1 1 0 0 1 0-2z',
  pin:
    'M12 2a7 7 0 0 0-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 0 0-7-7zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5z',
  code:
    'M8.7 16.7a1 1 0 0 1-1.4 0l-4-4a1 1 0 0 1 0-1.4l4-4a1 1 0 1 1 1.4 1.4L5.42 12l3.3 3.3a1 1 0 0 1 0 1.4zm6.6 0a1 1 0 0 1 0-1.4l3.3-3.3-3.3-3.3a1 1 0 1 1 1.4-1.4l4 4a1 1 0 0 1 0 1.4l-4 4a1 1 0 0 1-1.4 0z',
};

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getIconPath(name) {
  const normalized = String(name || '').trim().toLowerCase();
  const slug = ICON_ALIASES[normalized] || normalized.replace(/[^a-z0-9]/g, '');
  const exportName = 'si' + slug.charAt(0).toUpperCase() + slug.slice(1);
  if (simpleIcons[exportName]?.path) {
    return simpleIcons[exportName].path;
  }
  return FALLBACK_LINE_ICONS[normalized] || FALLBACK_LINE_ICONS.code;
}

function deterministicHash(text) {
  return crypto.createHash('sha1').update(text).digest('hex').slice(0, 7);
}

function seededRand(seed) {
  let x = (seed >>> 0) || 123456789;
  return () => {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    return (x >>> 0) / 4294967296;
  };
}

function buildPopKeyframes(steps = 25, holdEnd = 88, clearEnd = 96) {
  let css = '';
  for (let i = 0; i < steps; i += 1) {
    const start = (i * 1.1).toFixed(1);
    const end = (i * 1.1 + 3.2).toFixed(1);
    css += `@keyframes p${i}{0%,${start}%{opacity:0;transform:scale(0.35)}${end}%,${holdEnd}%{opacity:1;transform:scale(1)}${clearEnd}%,100%{opacity:0;transform:scale(0.35)}}\n`;
    css += `.p${i}{animation:p${i} 12s cubic-bezier(.22,.9,.32,1) infinite;transform-box:fill-box;transform-origin:center}\n`;
  }
  return css;
}

function buildFlipKeyframes(steps = 16, holdEnd = 88, clearEnd = 96) {
  let css = '';
  for (let i = 0; i < steps; i += 1) {
    const start = (i * 1.5).toFixed(1);
    const end = (i * 1.5 + 4.0).toFixed(1);
    css += `@keyframes f${i}{0%,${start}%{opacity:0;transform:scaleY(0.1)} ${end}%,${holdEnd}%{opacity:1;transform:scaleY(1)}${clearEnd}%,100%{opacity:0;transform:scaleY(0.1)}}\n`;
    css += `.f${i}{animation:f${i} 12s cubic-bezier(.22,.9,.32,1) infinite;transform-box:fill-box;transform-origin:center}\n`;
  }
  return css;
}

function buildDropKeyframes(steps = 12, holdEnd = 88, clearEnd = 96) {
  let css = '';
  for (let i = 0; i < steps; i += 1) {
    const start = (i * 1.8).toFixed(1);
    const end = (i * 1.8 + 4.2).toFixed(1);
    css += `@keyframes d${i}{0%,${start}%{opacity:0;transform:translateY(-14px) scale(0.7)}${end}%,${holdEnd}%{opacity:1;transform:translateY(0) scale(1)}${clearEnd}%,100%{opacity:0;transform:translateY(-10px) scale(0.7)}}\n`;
    css += `.d${i}{animation:d${i} 12s cubic-bezier(.2,.9,.3,1) infinite;transform-box:fill-box;transform-origin:center}\n`;
  }
  return css;
}

async function embedFonts(font400, font700, textContent) {
  const uniqueChars = [...new Set((textContent + ' ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789.-_/:@·()>#$+%,').split(''))].join('');
  const [sub400, sub700] = await Promise.all([
    subsetFont(font400, uniqueChars, { targetFormat: 'woff2' }),
    subsetFont(font700, uniqueChars, { targetFormat: 'woff2' }),
  ]);
  return `
@font-face{font-family:'JetBrains Mono';font-style:normal;font-weight:400;src:url('data:font/woff2;base64,${sub400.toString('base64')}') format('woff2');}
@font-face{font-family:'JetBrains Mono';font-style:normal;font-weight:700;src:url('data:font/woff2;base64,${sub700.toString('base64')}') format('woff2');}
`;
}

async function wrapSvg({ width, height, palette, extraCss, body, textForFont, font400, font700, title }) {
  const fontCss = await embedFonts(font400, font700, textForFont);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(title)}">
  <title>${esc(title)}</title>
  <style>
    ${fontCss}
    text { font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; }
    .card-bg { fill: ${palette.card}; stroke: ${palette.border}; stroke-width: 1.5; }
    .txt-main { fill: ${palette.text}; }
    .txt-sec { fill: ${palette.secondary}; }
    .badge-bg { fill: ${palette.squares[0]}; stroke: ${palette.border}; stroke-width: 1; }
    ${extraCss}
    @media (prefers-reduced-motion: reduce) {
      * { animation: none !important; opacity: 1 !important; transform: none !important; stroke-dashoffset: 0 !important; }
    }
  </style>
  <rect class="card-bg" x="1" y="1" width="${width - 2}" height="${height - 2}" rx="14"/>
  ${body}
</svg>`;
}

/**
 * Quantize avatar.jpg into a 40x40 grid of 7 shade indices (0..6) for both dark and light modes.
 * Tightly crops the head/face/mug region and suppresses dark outer background edges.
 */
async function buildAvatarMatrix() {
  const meta = await sharp(AVATAR_PATH).metadata();
  const w = meta.width || 640;
  const h = meta.height || 640;
  const cropSize = Math.round(Math.min(w, h) * 0.56);
  const left = Math.max(0, Math.round((w - cropSize) * 0.35));
  const top = Math.max(0, Math.round(h * 0.135));

  const { data } = await sharp(AVATAR_PATH)
    .extract({
      left,
      top,
      width: Math.min(cropSize, w - left),
      height: Math.min(cropSize, h - top),
    })
    .resize(40, 40, { fit: 'cover' })
    .raw()
    .toBuffer({ resolveWithObject: true });

  // Compute luminance and subject-vs-background weighting
  const lum = new Float32Array(1600);
  const subjectMask = new Float32Array(1600);
  for (let y = 0; y < 40; y += 1) {
    for (let x = 0; x < 40; x += 1) {
      const idx = y * 40 + x;
      const r = data[idx * 3];
      const g = data[idx * 3 + 1];
      const b = data[idx * 3 + 2];
      // Weighted luminance emphasizing skin/mug contrast over dark red curtain
      const l = (0.25 * r + 0.55 * g + 0.20 * b) / 255;
      lum[idx] = l;

      // Elliptical subject focus centered on face & mug, trimming upper-right shelf
      const nx = (x - 18.5) / 15.5;
      const ny = (y - 21.5) / 18.0;
      const dist = Math.sqrt(nx * nx + ny * ny);
      const radial = Math.max(0, Math.min(1, 1.22 - dist * 0.78));
      const isUpperBg = y < 10 && x > 26 && dist > 0.78;
      const isCurtain = r > g * 1.9 && l < 0.16 && dist > 0.65;
      subjectMask[idx] = isCurtain || isUpperBg ? 0 : radial;
    }
  }

  // Percentile stretch over subject pixels
  const active = [];
  for (let i = 0; i < 1600; i += 1) {
    if (subjectMask[i] > 0.15) active.push(lum[i]);
  }
  active.sort((a, b) => a - b);
  const low = active[Math.floor(active.length * 0.06)] ?? 0.03;
  const high = active[Math.floor(active.length * 0.94)] ?? 0.75;
  const span = Math.max(0.15, high - low);

  const darkGrid = [];
  const lightGrid = [];
  for (let y = 0; y < 40; y += 1) {
    for (let x = 0; x < 40; x += 1) {
      const idx = y * 40 + x;
      const mask = subjectMask[idx];
      if (mask < 0.18 || (lum[idx] < 0.055 && mask < 0.45)) {
        darkGrid.push(0);
        lightGrid.push(0);
        continue;
      }
      const norm = Math.max(0, Math.min(1, (lum[idx] - low) / span));
      const curved = Math.pow(norm, 0.88);
      // Dark mode: brighter face/mug -> brighter purple shades (1..6)
      const darkShade = Math.max(1, Math.min(6, Math.round(1 + curved * 5)));
      // Light mode: flip face shading inside subject so hair/eyes/hoodie are deep purple (5..6) and lit skin/mug are lighter (2..3), keeping outer background 0
      const lightShade = Math.max(1, Math.min(6, Math.round(6 - curved * 4.2)));
      darkGrid.push(darkShade);
      lightGrid.push(lightShade);
    }
  }

  return { darkGrid, lightGrid };
}

function buildPixelNameBitmap(name) {
  const clean = String(name || 'ALI').toUpperCase().slice(0, 8);
  const letters = clean.split('').map((ch) => PIXEL_FONT[ch] || PIXEL_FONT[' ']);
  const rows = 7;
  const cols = letters.reduce((sum, g, i) => sum + g[0].length + (i > 0 ? 1 : 0), 0);
  const grid = Array.from({ length: rows }, () => Array(cols).fill(false));

  let offsetX = 0;
  letters.forEach((glyph, idx) => {
    if (idx > 0) offsetX += 1;
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < glyph[0].length; c += 1) {
        if (glyph[r][c] === '1') {
          grid[r][offsetX + c] = true;
        }
      }
    }
    offsetX += glyph[0].length;
  });

  return { grid, rows, cols };
}

function sampleFallbackData() {
  // Exact 52x7 sample grid with a deterministic pattern; clearly labeled "Sample data"
  const rand = seededRand(424242);
  const weeks = [];
  const today = new Date('2026-12-19T00:00:00Z');
  const start = new Date(today);
  start.setUTCDate(start.getUTCDate() - 52 * 7 + 1);

  let total = 0;
  for (let w = 0; w < 52; w += 1) {
    const week = [];
    for (let d = 0; d < 7; d += 1) {
      const dt = new Date(start);
      dt.setUTCDate(start.getUTCDate() + w * 7 + d);
      const inStreak = w >= 28 && w <= 31;
      const count = inStreak
        ? 3 + Math.floor(rand() * 5)
        : rand() > 0.48
          ? 1 + Math.floor(rand() * 5)
          : 0;
      total += count;
      week.push({ date: dt.toISOString().slice(0, 10), count });
    }
    weeks.push(week);
  }

  return {
    isSample: true,
    stats: { commits: 420, pullRequests: 28, issues: 19, stars: 34, repos: 12 },
    languages: [
      { name: 'Python', color: '#3572A5', pct: 48 },
      { name: 'JavaScript', color: '#F1E05A', pct: 26 },
      { name: 'HTML', color: '#E34C26', pct: 14 },
      { name: 'CSS', color: '#563D7C', pct: 8 },
      { name: 'Shell', color: '#89E051', pct: 4 },
    ],
    calendar: {
      totalContributions: total,
      weeks,
      currentStreak: { count: 7, start: '2026-12-13', end: '2026-12-19' },
      longestStreak: { count: 28, start: '2026-07-05', end: '2026-08-01' },
    },
  };
}

function sampleBadge(isSample, x, y, palette) {
  if (!isSample) return '';
  return `<g transform="translate(${x}, ${y})">
    <rect x="0" y="0" width="96" height="22" rx="6" class="badge-bg"/>
    <text x="48" y="14.5" font-size="10.5" font-weight="700" text-anchor="middle" class="txt-sec">Sample data</text>
  </g>`;
}

async function renderHeaderCard(config, palette, mode, avatarGrids, font400, font700) {
  const width = 1280;
  const height = 420;
  const grid = mode === 'dark' ? avatarGrids.darkGrid : avatarGrids.lightGrid;

  // Left: 40x40 portrait
  const cell = 7;
  const gap = 1.4;
  const step = cell + gap;
  const startX = 48;
  const startY = 42;
  let avatarSvg = '';

  for (let y = 0; y < 40; y += 1) {
    for (let x = 0; x < 40; x += 1) {
      const shade = grid[y * 40 + x];
      const rx = (startX + x * step).toFixed(1);
      const ry = (startY + y * step).toFixed(1);
      const color = palette.avatarShades[shade];
      if (shade === 0) {
        avatarSvg += `<rect x="${rx}" y="${ry}" width="${cell}" height="${cell}" rx="1.8" fill="${color}" opacity="0.55"/>`;
      } else {
        const dist = Math.hypot(x - 19.5, y - 19.5) / 28;
        const bucket = Math.min(24, Math.floor(dist * 24));
        avatarSvg += `<rect class="p${bucket}" x="${rx}" y="${ry}" width="${cell}" height="${cell}" rx="1.8" fill="${color}"/>`;
      }
    }
  }

  // Right: 5x7 pixel font name inside padded contribution grid
  const bitmap = buildPixelNameBitmap(config.name);
  const padCols = 2;
  const padRows = 1;
  const totalCols = bitmap.cols + padCols * 2;
  const totalRows = bitmap.rows + padRows * 2;
  const maxGridW = 760;
  const nStep = Math.min(24, Math.floor(maxGridW / totalCols));
  const nCell = Math.max(12, Math.round(nStep * 0.8));
  const gridOriginX = 432;
  const gridOriginY = 56;
  const rand = seededRand(9911);

  let nameGridCss = buildPopKeyframes(25);
  // Keyframes for pixel letters: start as random graph shade (0..8%), then light up left-to-right (12%..28%), sweep shimmer (34%..48%), hold until 88%, clear 96%
  for (let c = 0; c < totalCols; c += 1) {
    const tOn = (10 + (c / totalCols) * 16).toFixed(1);
    const tPeak = (13 + (c / totalCols) * 16).toFixed(1);
    const tSweep1 = (34 + (c / totalCols) * 14).toFixed(1);
    const tSweep2 = (38 + (c / totalCols) * 14).toFixed(1);
    const tSweep3 = (43 + (c / totalCols) * 14).toFixed(1);
    const randomBgColor = palette.squares[1 + Math.floor(rand() * 2)];
    nameGridCss += `@keyframes nm${c}{
      0%,4%{fill:${palette.squares[0]};opacity:0.4;transform:scale(0.5)}
      8%,${tOn}%{fill:${randomBgColor};opacity:0.75;transform:scale(1)}
      ${tPeak}%,${tSweep1}%{fill:${palette.squares[3]};opacity:1;transform:scale(1)}
      ${tSweep2}%{fill:${palette.squares[4]};opacity:1;transform:scale(1.08)}
      ${tSweep3}%,88%{fill:${palette.squares[3]};opacity:1;transform:scale(1)}
      95%,100%{fill:${palette.squares[0]};opacity:0.2;transform:scale(0.5)}
    }
    .nm${c}{animation:nm${c} 12s ease-in-out infinite;transform-box:fill-box;transform-origin:center}\n`;
  }
  nameGridCss += `@keyframes bgFade{0%,4%{opacity:0.2}10%,22%{opacity:0.85}30%,88%{opacity:0.42}95%,100%{opacity:0.2}}
  .nbg{animation:bgFade 12s ease-in-out infinite}\n`;

  let nameSvg = '';
  for (let r = 0; r < totalRows; r += 1) {
    for (let c = 0; c < totalCols; c += 1) {
      const x = gridOriginX + c * nStep;
      const y = gridOriginY + r * nStep;
      const br = r - padRows;
      const bc = c - padCols;
      const isLetter =
        br >= 0 && br < bitmap.rows && bc >= 0 && bc < bitmap.cols && bitmap.grid[br][bc];
      if (isLetter) {
        nameSvg += `<rect class="nm${c}" x="${x}" y="${y}" width="${nCell}" height="${nCell}" rx="4" fill="${palette.squares[3]}"/>`;
      } else {
        const bgShade = palette.squares[rand() > 0.68 ? 1 : 0];
        nameSvg += `<rect class="nbg" x="${x}" y="${y}" width="${nCell}" height="${nCell}" rx="4" fill="${bgShade}"/>`;
      }
    }
  }

  const infoY = gridOriginY + totalRows * nStep + 34;
  const infoSvg = `
    <g class="p6">
      <text x="${gridOriginX}" y="${infoY}" font-size="22" font-weight="700" class="txt-main">@${esc(config.username)}</text>
      <text x="${gridOriginX}" y="${infoY + 32}" font-size="16" font-weight="400" class="txt-sec">${esc(config.role)}</text>
      <g transform="translate(${gridOriginX}, ${infoY + 46})">
        <path d="${FALLBACK_LINE_ICONS.pin}" fill="${palette.squares[3]}" transform="scale(0.78)"/>
        <text x="24" y="14" font-size="14" font-weight="700" class="txt-sec">${esc(config.location)}</text>
      </g>
    </g>
  `;

  const textForFont = `${config.username}${config.role}${config.location}`;
  return wrapSvg({
    width,
    height,
    palette,
    extraCss: nameGridCss,
    body: `${avatarSvg}${nameSvg}${infoSvg}`,
    textForFont,
    font400,
    font700,
    title: `${config.name} GitHub Profile Header (${mode})`,
  });
}

async function renderAboutCard(config, palette, mode, font400, font700) {
  const commits = config.about || [];
  const rowH = 52;
  const width = 1280;
  const height = 84 + commits.length * rowH + 20;
  const lineLen = Math.max(40, (commits.length - 1) * rowH);

  let css = buildPopKeyframes(25);
  css += `@keyframes drawBranch{0%,4%{stroke-dashoffset:${lineLen}}26%,88%{stroke-dashoffset:0}95%,100%{stroke-dashoffset:${lineLen}}}
  .branch-line{stroke:${palette.squares[3]};stroke-width:3;stroke-linecap:round;stroke-dasharray:${lineLen};animation:drawBranch 12s ease-out infinite}`;

  let body = `
    <text x="42" y="44" font-size="14" font-weight="700" class="txt-sec">about · git log --graph</text>
    <line class="branch-line" x1="56" y1="88" x2="56" y2="${88 + lineLen}"/>
  `;

  let textForFont = 'about · git log --graph (HEAD -> main)';
  commits.forEach((item, idx) => {
    const y = 88 + idx * rowH;
    const hash = deterministicHash(item.message);
    const step = Math.min(24, idx * 4 + 2);
    const isHead = idx === 0;
    textForFont += `${hash}${item.message}${item.date}`;

    const headBadge = isHead
      ? `<rect x="150" y="${y - 13}" width="114" height="20" rx="5" fill="${palette.squares[3]}" opacity="0.18"/>
         <text x="207" y="${y + 1}" font-size="11.5" font-weight="700" text-anchor="middle" fill="${palette.squares[mode === 'dark' ? 4 : 3]}">(HEAD -> main)</text>`
      : '';
    const msgX = isHead ? 278 : 152;

    body += `<g class="p${step}">
      <circle cx="56" cy="${y - 3}" r="6.5" fill="${isHead ? palette.squares[3] : palette.squares[2]}" stroke="${palette.card}" stroke-width="2.5"/>
      <text x="78" y="${y + 2}" font-size="13.5" font-weight="700" fill="${palette.squares[mode === 'dark' ? 4 : 3]}">${hash}</text>
      ${headBadge}
      <text x="${msgX}" y="${y + 2}" font-size="14.5" font-weight="400" class="txt-main">${esc(item.message)}</text>
      <text x="${width - 42}" y="${y + 2}" font-size="13" font-weight="400" text-anchor="end" class="txt-sec">${esc(item.date)}</text>
    </g>`;
  });

  return wrapSvg({
    width,
    height,
    palette,
    extraCss: css,
    body,
    textForFont,
    font400,
    font700,
    title: `About git log (${mode})`,
  });
}

async function renderStackCard(config, palette, mode, font400, font700) {
  const stack = (config.stack || []).slice(0, 16);
  const cols = 8;
  const rows = Math.ceil(stack.length / cols);
  const tileW = 140;
  const tileH = 74;
  const gapX = 11;
  const gapY = 12;
  const startX = 42;
  const startY = 66;
  const width = 1280;
  const height = startY + rows * (tileH + gapY) + 22;

  const css = buildFlipKeyframes(16);
  let body = `<text x="42" y="42" font-size="14" font-weight="700" class="txt-sec">stack · ${stack.length} tools</text>`;
  let textForFont = `stack · ${stack.length} tools`;

  stack.forEach((tool, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const x = startX + col * (tileW + gapX);
    const y = startY + row * (tileH + gapY);
    const iconPath = getIconPath(tool);
    textForFont += tool;

    body += `<g class="f${idx % 16}">
      <rect x="${x}" y="${y}" width="${tileW}" height="${tileH}" rx="10" fill="${palette.squares[0]}" stroke="${palette.border}" stroke-width="1"/>
      <g transform="translate(${x + tileW / 2 - 12}, ${y + 13})">
        <path d="${iconPath}" fill="${palette.squares[mode === 'dark' ? 4 : 3]}"/>
      </g>
      <text x="${x + tileW / 2}" y="${y + 58}" font-size="11.5" font-weight="700" text-anchor="middle" class="txt-main">${esc(tool)}</text>
    </g>`;
  });

  return wrapSvg({
    width,
    height,
    palette,
    extraCss: css,
    body,
    textForFont,
    font400,
    font700,
    title: `Tech Stack (${mode})`,
  });
}

async function renderStatsCard(data, palette, mode, font400, font700) {
  const width = 630;
  const height = 310;
  const stats = [
    { label: 'Commits', val: data.stats.commits },
    { label: 'PRs', val: data.stats.pullRequests },
    { label: 'Issues', val: data.stats.issues },
    { label: 'Stars', val: data.stats.stars },
    { label: 'Repos', val: data.stats.repos },
  ];

  const maxLog = Math.max(1, ...stats.map((s) => Math.log10(Math.max(0, s.val) + 1)));
  const maxBlocks = 10;
  const colW = 102;
  const startX = 60;
  const baseLineY = 258;
  const blockW = 46;
  const blockH = 13;
  const blockGap = 4;

  const css = buildDropKeyframes(12);
  let body = `
    <text x="34" y="42" font-size="14" font-weight="700" class="txt-sec">stats</text>
    ${sampleBadge(data.isSample, width - 126, 24, palette)}
  `;
  let textForFont = 'stats Sample data';

  stats.forEach((item, colIdx) => {
    const cx = startX + colIdx * colW + 28;
    const ratio = Math.log10(Math.max(0, item.val) + 1) / maxLog;
    const blocks = item.val > 0 ? Math.max(1, Math.round(ratio * maxBlocks)) : 0;
    const valStr = String(item.val);
    textForFont += `${item.label}${valStr}`;

    // Empty shadow column slots for visual consistency
    for (let b = 0; b < maxBlocks; b += 1) {
      const by = baseLineY - (b + 1) * (blockH + blockGap);
      body += `<rect x="${cx - blockW / 2}" y="${by}" width="${blockW}" height="${blockH}" rx="3" fill="${palette.squares[0]}" opacity="0.45"/>`;
    }

    for (let b = 0; b < blocks; b += 1) {
      const by = baseLineY - (b + 1) * (blockH + blockGap);
      const shadeIdx = Math.min(4, 1 + Math.floor((b / maxBlocks) * 3.5));
      const dStep = Math.min(11, colIdx * 2 + Math.floor(b / 2));
      body += `<rect class="d${dStep}" x="${cx - blockW / 2}" y="${by}" width="${blockW}" height="${blockH}" rx="3" fill="${palette.squares[shadeIdx]}"/>`;
    }

    const topY = baseLineY - blocks * (blockH + blockGap) - 10;
    body += `<text class="d${Math.min(11, colIdx * 2 + 3)} txt-main" x="${cx}" y="${topY}" font-size="14" font-weight="700" text-anchor="middle">${esc(valStr)}</text>`;
    body += `<text x="${cx}" y="${baseLineY + 22}" font-size="12" font-weight="700" text-anchor="middle" class="txt-sec">${esc(item.label)}</text>`;
  });

  return wrapSvg({
    width,
    height,
    palette,
    extraCss: css,
    body,
    textForFont,
    font400,
    font700,
    title: `GitHub Stats (${mode})`,
  });
}

async function renderLanguagesCard(data, palette, mode, font400, font700) {
  const width = 630;
  const height = 310;
  const langs = (data.languages || []).slice(0, 6);

  // Build 100 square colors corresponding to percentages
  const squareLangs = [];
  langs.forEach((lang, lIdx) => {
    for (let i = 0; i < lang.pct && squareLangs.length < 100; i += 1) {
      squareLangs.push({ ...lang, lIdx });
    }
  });
  while (squareLangs.length < 100) {
    squareLangs.push({ name: 'Other', color: palette.squares[0], lIdx: -1 });
  }

  const css = buildPopKeyframes(25);
  let body = `
    <text x="34" y="42" font-size="14" font-weight="700" class="txt-sec">languages</text>
    ${sampleBadge(data.isSample, width - 126, 24, palette)}
  `;
  let textForFont = 'languages Sample data';

  // Left: 10x10 square grid (1% per square)
  const cell = 17;
  const gap = 3.5;
  const startX = 38;
  const startY = 72;
  const purpleRamp =
    mode === 'dark'
      ? ['#A78BFA', '#8B5CF6', '#C4B5FD', '#6D28D9', '#DDD6FE', '#4C1D95']
      : ['#7C3AED', '#6D28D9', '#9333EA', '#4C1D95', '#A855F7', '#5B21B6'];

  for (let i = 0; i < 100; i += 1) {
    const r = Math.floor(i / 10);
    const c = i % 10;
    const x = (startX + c * (cell + gap)).toFixed(1);
    const y = (startY + r * (cell + gap)).toFixed(1);
    const item = squareLangs[i];
    const fillColor = item.lIdx >= 0 ? purpleRamp[item.lIdx % purpleRamp.length] : palette.squares[0];
    const bucket = Math.min(24, Math.floor((i / 100) * 24));
    body += `<rect class="p${bucket}" x="${x}" y="${y}" width="${cell}" height="${cell}" rx="3.5" fill="${fillColor}"/>`;
  }

  // Right: Legend
  const legendX = 282;
  const legendY = 92;
  langs.forEach((lang, idx) => {
    const ly = legendY + idx * 34;
    const fillColor = purpleRamp[idx % purpleRamp.length];
    const pctStr = `${lang.pct}%`;
    textForFont += `${lang.name}${pctStr}`;
    body += `<g class="p${Math.min(24, idx * 4 + 2)}">
      <rect x="${legendX}" y="${ly - 12}" width="14" height="14" rx="3.5" fill="${fillColor}"/>
      <text x="${legendX + 24}" y="${ly}" font-size="14" font-weight="700" class="txt-main">${esc(lang.name)}</text>
      <text x="${width - 42}" y="${ly}" font-size="13.5" font-weight="400" text-anchor="end" class="txt-sec">${esc(pctStr)}</text>
    </g>`;
  });

  return wrapSvg({
    width,
    height,
    palette,
    extraCss: css,
    body,
    textForFont,
    font400,
    font700,
    title: `Languages (${mode})`,
  });
}

async function renderStreakCard(data, palette, mode, font400, font700) {
  const width = 1280;
  const height = 290;
  const weeks = data.calendar.weeks || [];
  const longest = data.calendar.longestStreak || { count: 0, start: null, end: null };
  const current = data.calendar.currentStreak || { count: 0, start: null, end: null };

  let css = buildPopKeyframes(25);
  // Highlight keyframes for longest streak days
  css += `@keyframes streakGlow{
    0%,24%{fill:${palette.squares[1]};transform:scale(0.8)}
    32%,88%{fill:${palette.squares[4]};transform:scale(1.06)}
    95%,100%{fill:${palette.squares[1]};transform:scale(0.8)}
  }`;

  const cell = 11.5;
  const gap = 3;
  const step = cell + gap;
  const startX = 42;
  const startY = 88;
  const maxWeeks = weeks.slice(-52);

  let body = `
    <text x="42" y="44" font-size="14" font-weight="700" class="txt-sec">contributions &amp; streak</text>
    ${sampleBadge(data.isSample, width - 134, 24, palette)}
  `;

  let streakIdx = 0;
  maxWeeks.forEach((week, wIdx) => {
    week.forEach((day, dIdx) => {
      const x = (startX + wIdx * step).toFixed(1);
      const y = (startY + dIdx * step).toFixed(1);
      const isLongest =
        longest.start && longest.end && day.date >= longest.start && day.date <= longest.end && day.count > 0;

      if (isLongest) {
        const delay = (0.28 * (streakIdx % 16) + 2.4).toFixed(2);
        streakIdx += 1;
        body += `<rect x="${x}" y="${y}" width="${cell}" height="${cell}" rx="2.5" fill="${palette.squares[4]}" style="animation:streakGlow 12s ease-in-out ${delay}s infinite;transform-box:fill-box;transform-origin:center"/>`;
      } else {
        const shade =
          day.count === 0 ? 0 : day.count <= 2 ? 1 : day.count <= 4 ? 2 : 3;
        const bucket = Math.min(20, Math.floor((wIdx / 52) * 20));
        body += `<rect class="p${bucket}" x="${x}" y="${y}" width="${cell}" height="${cell}" rx="2.5" fill="${palette.squares[shade]}"/>`;
      }
    });
  });

  // Right side stats panel
  const panelX = 835;
  const cards = [
    {
      title: 'Total Contributions',
      value: `${data.calendar.totalContributions}`,
      sub: 'Past 52 weeks',
    },
    {
      title: 'Longest Streak',
      value: `${longest.count} days`,
      sub: longest.start ? `${longest.start} → ${longest.end}` : 'No streak yet',
      highlight: true,
    },
    {
      title: 'Current Streak',
      value: `${current.count} days`,
      sub: current.start ? `${current.start} → ${current.end}` : 'Ready to start',
    },
  ];

  let textForFont = 'contributions & streak Sample data';
  cards.forEach((c, idx) => {
    const cy = 74 + idx * 66;
    textForFont += `${c.title}${c.value}${c.sub}`;
    body += `<g class="p${Math.min(24, idx * 4 + 4)}">
      <rect x="${panelX}" y="${cy}" width="404" height="54" rx="9" fill="${palette.squares[0]}" stroke="${c.highlight ? palette.squares[3] : palette.border}" stroke-width="1.2"/>
      <text x="${panelX + 16}" y="${cy + 22}" font-size="12" font-weight="700" class="txt-sec">${esc(c.title)}</text>
      <text x="${panelX + 16}" y="${cy + 42}" font-size="11.5" font-weight="400" class="txt-sec">${esc(c.sub)}</text>
      <text x="${panelX + 388}" y="${cy + 34}" font-size="18" font-weight="700" text-anchor="end" fill="${c.highlight ? palette.squares[mode === 'dark' ? 4 : 3] : palette.text}">${esc(c.value)}</text>
    </g>`;
  });

  return wrapSvg({
    width,
    height,
    palette,
    extraCss: css,
    body,
    textForFont,
    font400,
    font700,
    title: `Contribution Streak (${mode})`,
  });
}

async function renderProjectsHeading(palette, mode, font400, font700) {
  const width = 1280;
  const height = 66;
  const css = buildPopKeyframes(8);
  const body = `
    <g class="p2">
      <rect x="34" y="25" width="16" height="16" rx="3.5" fill="${palette.squares[3]}"/>
      <text x="62" y="38" font-size="15" font-weight="700" class="txt-main">projects · featured repositories</text>
      <text x="${width - 36}" y="38" font-size="12.5" font-weight="400" text-anchor="end" class="txt-sec">click any card to open repository →</text>
    </g>
  `;
  return wrapSvg({
    width,
    height,
    palette,
    extraCss: css,
    body,
    textForFont: 'projects · featured repositories click any card to open repository →',
    font400,
    font700,
    title: `Projects Heading (${mode})`,
  });
}

function wrapLines(text, maxLen = 54) {
  const words = String(text || '').split(/\s+/);
  const lines = [];
  let line = '';
  for (const w of words) {
    if ((line + ' ' + w).trim().length > maxLen) {
      if (line) lines.push(line);
      line = w;
    } else {
      line = (line + ' ' + w).trim();
    }
  }
  if (line) lines.push(line);
  return lines.slice(0, 2);
}

async function renderProjectCard(project, idx, palette, mode, font400, font700) {
  const width = 630;
  const height = 196;
  const css = buildPopKeyframes(12);
  const descLines = wrapLines(project.description, 54);
  const tags = (project.tags || []).slice(0, 3);
  let textForFont = `${project.name}${project.description}${project.language}${tags.join('')}`;

  let tagsSvg = '';
  let tx = 34;
  tags.forEach((tag) => {
    const tw = Math.max(58, tag.length * 8 + 20);
    tagsSvg += `<g>
      <rect x="${tx}" y="142" width="${tw}" height="24" rx="6" fill="${palette.squares[0]}" stroke="${palette.border}" stroke-width="1"/>
      <text x="${tx + tw / 2}" y="158" font-size="11.5" font-weight="700" text-anchor="middle" class="txt-sec">${esc(tag)}</text>
    </g>`;
    tx += tw + 8;
  });

  const body = `<g class="p${(idx * 2 + 2) % 12}">
    <g transform="translate(34, 30)">
      <path d="${FALLBACK_LINE_ICONS.repo}" fill="${palette.squares[mode === 'dark' ? 4 : 3]}"/>
    </g>
    <text x="68" y="47" font-size="17" font-weight="700" class="txt-main">${esc(project.name)}</text>
    <text x="34" y="84" font-size="13.5" font-weight="400" class="txt-sec">${esc(descLines[0] || '')}</text>
    <text x="34" y="106" font-size="13.5" font-weight="400" class="txt-sec">${esc(descLines[1] || '')}</text>
    ${tagsSvg}
    <g transform="translate(${width - 130}, 148)">
      <circle cx="8" cy="6" r="6" fill="${project.languageColor || palette.squares[3]}"/>
      <text x="20" y="10" font-size="12.5" font-weight="700" class="txt-sec">${esc(project.language)}</text>
    </g>
  </g>`;

  return wrapSvg({
    width,
    height,
    palette,
    extraCss: css,
    body,
    textForFont,
    font400,
    font700,
    title: `${project.name} (${mode})`,
  });
}

async function renderLinkCard(link, idx, palette, mode, font400, font700) {
  const width = 295;
  const height = 96;
  const css = buildPopKeyframes(12);
  const iconPath = getIconPath(link.icon || link.label);
  const accent = palette.squares[mode === 'dark' ? 4 : 3];

  const body = `<g class="p${(idx * 2 + 2) % 12}">
    <rect x="22" y="24" width="48" height="48" rx="11" fill="${palette.squares[0]}" stroke="${palette.border}" stroke-width="1"/>
    <g transform="translate(34, 36)">
      <path d="${iconPath}" fill="${accent}"/>
    </g>
    <text x="86" y="44" font-size="16" font-weight="700" class="txt-main">${esc(link.label)}</text>
    <text x="86" y="66" font-size="12.5" font-weight="400" class="txt-sec">${esc(link.handle)}</text>
  </g>`;

  return wrapSvg({
    width,
    height,
    palette,
    extraCss: css,
    body,
    textForFont: `${link.label}${link.handle}`,
    font400,
    font700,
    title: `${link.label} link (${mode})`,
  });
}

async function renderFooterCard(palette, mode, font400, font700) {
  const width = 1280;
  const height = 104;
  const css = buildPopKeyframes(25);
  const bars = 28;
  const barStartX = 290;
  const barW = 18;
  const barGap = 5;

  let barsSvg = '';
  for (let i = 0; i < bars; i += 1) {
    const bx = barStartX + i * (barW + barGap);
    const shade = Math.min(4, 1 + Math.floor((i / bars) * 3.5));
    const bucket = Math.min(24, Math.floor((i / bars) * 20) + 1);
    barsSvg += `<rect x="${bx}" y="43" width="${barW}" height="18" rx="4" fill="${palette.squares[0]}" opacity="0.5"/>`;
    barsSvg += `<rect class="p${bucket}" x="${bx}" y="43" width="${barW}" height="18" rx="4" fill="${palette.squares[shade]}"/>`;
  }

  const body = `
    <text x="42" y="57" font-size="14.5" font-weight="700" fill="${palette.squares[mode === 'dark' ? 4 : 3]}">$ git push origin main</text>
    ${barsSvg}
    <g class="p23">
      <rect x="${width - 252}" y="36" width="210" height="32" rx="8" fill="${palette.squares[0]}" stroke="${palette.squares[3]}" stroke-width="1"/>
      <text x="${width - 147}" y="57" font-size="13.5" font-weight="700" text-anchor="middle" class="txt-main">Everything up-to-date</text>
    </g>
  `;

  return wrapSvg({
    width,
    height,
    palette,
    extraCss: css,
    body,
    textForFont: '$ git push origin main Everything up-to-date',
    font400,
    font700,
    title: `Footer (${mode})`,
  });
}

function pictureTag(name, alt, widthAttr) {
  return `<picture><source media="(prefers-color-scheme: dark)" srcset="profile/cards/${name}-dark.svg"><source media="(prefers-color-scheme: light)" srcset="profile/cards/${name}-light.svg"><img alt="${esc(alt)}" src="profile/cards/${name}-dark.svg" width="${widthAttr}"></picture>`;
}

function buildReadme(config) {
  const projects = (config.projects || []).slice(0, 4);
  const links = (config.links || []).slice(0, 4);

  const projectPair1 = projects
    .slice(0, 2)
    .map((p, i) => `<a href="${esc(p.url)}">${pictureTag(`project-${i}`, `${p.name} repository card`, '49%')}</a>`)
    .join('&nbsp;');
  const projectPair2 = projects
    .slice(2, 4)
    .map((p, i) => `<a href="${esc(p.url)}">${pictureTag(`project-${i + 2}`, `${p.name} repository card`, '49%')}</a>`)
    .join('&nbsp;');

  const linksRow = links
    .map((l, i) => `<a href="${esc(l.url)}">${pictureTag(`link-${i}`, `${l.label} profile link`, '23%')}</a>`)
    .join('&nbsp;');

  return `<div align="center">

${pictureTag('header', `${config.name} animated contribution-square profile header`, '100%')}

${pictureTag('about', 'About git log graph card', '100%')}

${pictureTag('stack', 'Tech stack grid card', '100%')}

${pictureTag('stats', 'GitHub stats card', '49%')}&nbsp;${pictureTag('languages', 'Top languages card', '49%')}

${pictureTag('streak', 'Contribution graph and streak card', '100%')}

${pictureTag('projects-heading', 'Featured projects heading', '100%')}

${projectPair1}

${projectPair2}

${linksRow}

${pictureTag('footer', 'git push origin main footer card', '100%')}

</div>
`;
}

function buildPreviewHtml(config) {
  const renderSection = (mode) => {
    const bg = mode === 'dark' ? '#0D1117' : '#FFFFFF';
    const fg = mode === 'dark' ? '#E6EDF3' : '#1F2328';
    const p1 = (config.projects || []).slice(0, 2).map((p, i) => `<a href="${esc(p.url)}"><img src="cards/project-${i}-${mode}.svg" style="width:49%"></a>`).join(' ');
    const p2 = (config.projects || []).slice(2, 4).map((p, i) => `<a href="${esc(p.url)}"><img src="cards/project-${i + 2}-${mode}.svg" style="width:49%"></a>`).join(' ');
    const lr = (config.links || []).slice(0, 4).map((l, i) => `<a href="${esc(l.url)}"><img src="cards/link-${i}-${mode}.svg" style="width:23.5%"></a>`).join(' ');
    return `<section style="background:${bg};color:${fg};padding:24px;border-radius:16px;border:1px solid #30363d;margin-bottom:32px;max-width:920px;margin-inline:auto">
      <h2 style="font-family:monospace;margin:0 0 16px">${mode.toUpperCase()} MODE PREVIEW</h2>
      <div style="display:flex;flex-direction:column;gap:10px;align-items:center">
        <img src="cards/header-${mode}.svg" style="width:100%">
        <img src="cards/about-${mode}.svg" style="width:100%">
        <img src="cards/stack-${mode}.svg" style="width:100%">
        <div style="display:flex;justify-content:space-between;width:100%">
          <img src="cards/stats-${mode}.svg" style="width:49%">
          <img src="cards/languages-${mode}.svg" style="width:49%">
        </div>
        <img src="cards/streak-${mode}.svg" style="width:100%">
        <img src="cards/projects-heading-${mode}.svg" style="width:100%">
        <div style="display:flex;justify-content:space-between;width:100%">${p1}</div>
        <div style="display:flex;justify-content:space-between;width:100%">${p2}</div>
        <div style="display:flex;justify-content:space-between;width:100%">${lr}</div>
        <img src="cards/footer-${mode}.svg" style="width:100%">
      </div>
    </section>`;
  };

  return `<!doctype html><html><head><meta charset="utf-8"><title>${esc(config.username)} README Preview</title></head>
  <body style="background:#06070a;padding:24px;font-family:sans-serif">
    ${renderSection('dark')}
    ${renderSection('light')}
  </body></html>`;
}

async function main() {
  const config = JSON.parse(await fs.readFile(CONFIG_PATH, 'utf8'));
  const [font400, font700, avatarGrids] = await Promise.all([
    fs.readFile(FONT_400_PATH),
    fs.readFile(FONT_700_PATH),
    buildAvatarMatrix(),
  ]);

  let data;
  try {
    const raw = JSON.parse(await fs.readFile(DATA_PATH, 'utf8'));
    data = { ...raw, isSample: false };
  } catch {
    data = sampleFallbackData();
  }

  await fs.mkdir(CARDS_DIR, { recursive: true });

  const writes = [];
  for (const mode of ['light', 'dark']) {
    const palette = config.theme[mode];
    const outputs = [
      ['header', renderHeaderCard(config, palette, mode, avatarGrids, font400, font700)],
      ['about', renderAboutCard(config, palette, mode, font400, font700)],
      ['stack', renderStackCard(config, palette, mode, font400, font700)],
      ['stats', renderStatsCard(data, palette, mode, font400, font700)],
      ['languages', renderLanguagesCard(data, palette, mode, font400, font700)],
      ['streak', renderStreakCard(data, palette, mode, font400, font700)],
      ['projects-heading', renderProjectsHeading(palette, mode, font400, font700)],
      ['footer', renderFooterCard(palette, mode, font400, font700)],
    ];

    (config.projects || []).slice(0, 4).forEach((proj, idx) => {
      outputs.push([`project-${idx}`, renderProjectCard(proj, idx, palette, mode, font400, font700)]);
    });
    (config.links || []).slice(0, 4).forEach((lnk, idx) => {
      outputs.push([`link-${idx}`, renderLinkCard(lnk, idx, palette, mode, font400, font700)]);
    });

    for (const [name, svgPromise] of outputs) {
      writes.push(
        svgPromise.then((svg) =>
          fs.writeFile(path.join(CARDS_DIR, `${name}-${mode}.svg`), svg, 'utf8')
        )
      );
    }
  }

  await Promise.all(writes);
  await fs.writeFile(README_PATH, buildReadme(config), 'utf8');
  await fs.writeFile(PREVIEW_PATH, buildPreviewHtml(config), 'utf8');
  console.log(`Rendered ${writes.length} SVG cards, README.md, and profile/preview.html (sample=${data.isSample}).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
