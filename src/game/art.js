// Original pixel art in C64 "multicolour" style: 8 logical pixels wide x 16 tall,
// each logical pixel drawn 2x1 so every tile/sprite is 16x16 screen pixels.
import { PAL } from './palette.js';

export const TILE = 16;

const ART = {
  tree: [
    '..0000..', '.0ddd50.', '0dd5dd50', '0d5dd550', '0dd55d50', '05d5d550', '0d55d550', '05d55550',
    '0555d550', '.055550.', '..0000..', '...980..', '...980..', '...980..', '..09880.', '.bbbbbb.',
  ],
  sapling: [
    '........', '........', '........', '...00...', '..0dd0..', '.0d77d0.', '.0dd7d0.', '..0dd0..',
    '.0d7dd0.', '0dd7dd70', '.00d000.', '...90...', '...90...', '...90...', '..b99b..', '........',
  ],
  deadtree: [
    '0c0..0c0', '.0c00c0.', '..0cc0..', '0c0cf0c0', '.0ccfc0.', '..0cf0..', '..0cc0..', '..0cf0..',
    '..0cc0..', '..0cf0..', '..0cc0..', '..0cf0..', '.0ccfc0.', '0cc00cc0', '.bbbbbb.', '........',
  ],
  bush: [
    '........', '........', '........', '........', '..0000..', '.0d5a50.', '0d5255d0', '05d5a5d0',
    '0a5d5520', '05525d50', '.0d55a0.', '..0000..', '.bbbbbb.', '........', '........', '........',
  ],
  vines: [
    '..0000..', '.0ddd50.', '0dd5dd50', '0d5dd550', '0dd55d50', '07d7d750', '0757d750', '0757d770',
    '07.7..7.', '.7.7..7.', '.7.70.7.', '...970..', '..7980..', '...980..', '..09880.', '.bbbbbb.',
  ],
  stump: [
    '........', '........', '........', '........', '........', '........', '........', '........',
    '........', '..0000..', '.078870.', '.088880.', '.099890.', '09999890', '.bbbbbb.', '........',
  ],
  rock: [
    '........', '........', '........', '........', '........', '........', '........', '..bccc..',
    '.bccfcc.', 'bcccfccc', 'bcfccccb', 'bccccccb', 'bbccccbb', '.bbbbbb.', '........', '........',
  ],
  wreck: [
    '........', '........', '........', '........', '........', '9.......', '98....8.', '988..98.',
    '89988998', '98877988', '89977898', '98898989', '.9.987..', '..9..9..', '........', '........',
  ],
  firepit: [
    '........', '........', '........', '........', '........', '........', '........', '........',
    '........', '...98...', '..9..9..', '.c9889c.', 'cfc98cfc', 'bcfcfcfb', '.bcbcbc.', '........',
  ],
  flame1: [
    '........', '........', '........', '...2....', '...22...', '..272...', '..2722..', '.27772..',
    '.27172..', '..2772..', '...98...', '..9..9..', '.c9889c.', 'cfc98cfc', 'bcfcfcfb', '.bcbcbc.',
  ],
  flame2: [
    '........', '........', '........', '....2...', '...22...', '..2722..', '.22772..', '.27772..',
    '..2717..', '..2772..', '...98...', '..9..9..', '.c9889c.', 'cfc98cfc', 'bcfcfcfb', '.bcbcbc.',
  ],
  chest: [
    '........', '........', '........', '........', '........', '........', '.999999.', '98888889',
    '98888889', '99977999', '98878889', '98888889', '98888889', '99999999', '........', '........',
  ],
  chestopen: [
    '........', '........', '........', '.999999.', '98888889', '98888889', '99999999', '90000009',
    '90000009', '99977999', '98888889', '98888889', '98888889', '99999999', '........', '........',
  ],
  stake: [
    '........', '...22...', '...222..', '...2222.', '...2....', '...9....', '...9....', '...9....',
    '...9....', '...9....', '...9....', '...9....', '..898...', '........', '........', '........',
  ],
  raft: [
    '........', '........', '........', '........', '98989898', '88888888', '97979797', '89898989',
    '88888888', '97979797', '98989898', '88888888', '97979797', '89898989', '........', '........',
  ],
  // the hero: a castaway in a red shirt and blue shorts
  heroDown1: [
    '..99....', '.9999...', '.9aa9...', '.aaaa...', '..aa....', '.2222...', '222222..', 'a2222a..',
    'a2222a..', '.6666...', '.6..6...', '.a..a...', '.a..a...', '.0..0...', '........', '........',
  ],
  heroDown2: [
    '..99....', '.9999...', '.9aa9...', '.aaaa...', '..aa....', '.2222...', '222222..', 'a2222a..',
    'a2222a..', '.6666...', '.6..6...', '.a..a...', '.a...a..', '.0...0..', '........', '........',
  ],
  heroUp1: [
    '..99....', '.9999...', '.9999...', '.9999...', '..aa....', '.2222...', '222222..', 'a2222a..',
    'a2222a..', '.6666...', '.6..6...', '.a..a...', '.a..a...', '.0..0...', '........', '........',
  ],
  heroUp2: [
    '..99....', '.9999...', '.9999...', '.9999...', '..aa....', '.2222...', '222222..', 'a2222a..',
    'a2222a..', '.6666...', '.6..6...', '.a..a...', 'a...a...', '0...0...', '........', '........',
  ],
  heroSide1: [
    '..99....', '.9999...', '.99aa...', '.9aa0...', '..aa....', '..222...', '.2222...', '.2a22...',
    '.2a22...', '..666...', '..6.6...', '..a.a...', '..a.a...', '..0.0...', '........', '........',
  ],
  heroSide2: [
    '..99....', '.9999...', '.99aa...', '.9aa0...', '..aa....', '..222...', '.2222...', '.22a2...',
    '.22a2...', '..666...', '..66....', '..aa....', '..aa....', '..00....', '........', '........',
  ],
  heroRaft: [
    '........', '...99...', '..9999..', '..9aa9..', '..aaaa..', '.122221.', '.c2222c.', '..6666..',
    '98989898', '88888888', '97979797', '89898989', '88888888', '97979797', '98989898', '........',
  ],
  heroRaftL: [
    '........', '...99...', '..9999..', '..9aa9..', '..aaaa..', 'c.2222..', '.c2222..', '..c666..',
    '98989898', '88888888', '97979797', '89898989', '88888888', '97979797', '98989898', '........',
  ],
  heroRaftR: [
    '........', '...99...', '..9999..', '..9aa9..', '..aaaa..', '..2222.c', '..2222c.', '..666c..',
    '98989898', '88888888', '97979797', '89898989', '88888888', '97979797', '98989898', '........',
  ],
  looselogs: [
    '........', '........', '........', '.999999.', '98888889', '97888789', '.999999.', '........',
    '........', '..999999', '.9888888', '.9878887', '..999999', '........', '........', '........',
  ],
  floatlog: [
    '........', '........', '........', '........', '........', '.999999.', '98888889', '98778879',
    '98888889', '.999999.', '........', '........', '........', '........', '........', '........',
  ],
  bat1: [
    '........', '........', '........', '........', '0......0', '00....00', '000bb000', '.00b100.',
    '..0000..', '........', '........', '........', '........', '........', '........', '........',
  ],
  bat2: [
    '........', '........', '........', '........', '........', '........', '..0bb0..', '.00b100.',
    '00.00.00', '0......0', '........', '........', '........', '........', '........', '........',
  ],
  dock: [
    '89898989', '99999999', '89898989', '99999999', '89898989', '99999999', '89898989', '99999999',
    '9......9', '9......9', '9......9', '9......9', '9......9', '9......9', '........', '........',
  ],
  hut: [
    '...77...', '..7887..', '.788887.', '78888887', '88888888', '.999999.', '.988889.', '.980089.',
    '.980089.', '.980089.', '.999999.', '........', '........', '........', '........', '........',
  ],
};

const sprites = {};

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

function renderArt(rows) {
  const c = makeCanvas(16, 16);
  const g = c.getContext('2d');
  for (let y = 0; y < 16; y++) {
    const row = rows[y] || '';
    for (let x = 0; x < 8; x++) {
      const ch = row[x];
      if (!ch || ch === '.') continue;
      g.fillStyle = PAL[parseInt(ch, 16)];
      g.fillRect(x * 2, y, 2, 1);
    }
  }
  return c;
}

function flipH(src) {
  const c = makeCanvas(16, 16);
  const g = c.getContext('2d');
  g.translate(16, 0); g.scale(-1, 1); g.drawImage(src, 0, 0);
  return c;
}

export function initArt() {
  for (const k in ART) sprites[k] = renderArt(ART[k]);
 // vine lashings: green bands across the raft (one or two vines)
  const lash = (cols) => ART.raft.map((r, y) => (y >= 4 && y <= 13) ? r.split('').map((c, x) => cols.includes(x) ? 'd' : c).join('') : r);
  sprites.raft1 = renderArt(lash([2]));
  sprites.raft2 = renderArt(lash([2, 5]));
  sprites.bushEmpty = renderArt(ART.bush.map(r => r.replace(/[2a]/g, '5')));
  sprites.heroSide1L = flipH(sprites.heroSide1);
  sprites.heroSide2L = flipH(sprites.heroSide2);
}

export function sprite(name) { return sprites[name]; }

// ---------- procedural ground tiles ----------
// deterministic hash so the speckle pattern is stable per tile
export function hash(x, y, s = 0) {
  let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0;
  h = (h ^ (h >>> 13)) * 1274126177;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function fat(g, x, y, col) { g.fillStyle = PAL[col]; g.fillRect(x * 2, y, 2, 1); }

function speckle(g, tx, ty, base, specks) {
  g.fillStyle = PAL[base]; g.fillRect(0, 0, 16, 16);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 8; x++) {
    const r = hash(tx * 8 + x, ty * 16 + y, 7);
    let acc = 0;
    for (const [col, p] of specks) { acc += p; if (r < acc) { fat(g, x, y, col); break; } }
  }
}

const groundCache = new Map();
// Ground tiles vary per position, so cache by type + small position variant.
export function groundTile(type, tx, ty, frame = 0) {
  const variant = (tx * 7 + ty * 13) % 4;
  const key = type + variant + (type === 'w' || type === 'g' || type === 's' ? '_' + frame : '');
  let c = groundCache.get(key);
  if (c) return c;
  c = makeCanvas(16, 16);
  const g = c.getContext('2d');
  const vx = variant, vy = variant * 3;
  switch (type) {
    case 'grass': speckle(g, vx, vy, 5, [[13, 0.035], [9, 0.015]]); break;
    case 'tall':
      speckle(g, vx, vy, 5, [[13, 0.05]]);
      for (let i = 0; i < 4; i++) {
        const x = Math.floor(hash(vx, i, 3) * 7), y = 4 + Math.floor(hash(vy, i, 4) * 9);
        fat(g, x, y, 13); fat(g, x, y + 1, 13); fat(g, x + 1, y + 2, 13); fat(g, x, y + 2, 9);
      }
      break;
    case 'flowers':
      speckle(g, vx, vy, 5, [[13, 0.06]]);
      for (let i = 0; i < 3; i++) {
        const x = 1 + Math.floor(hash(vx, i, 5) * 6), y = 2 + Math.floor(hash(vy, i, 6) * 12);
        const col = [7, 1, 10][i];
        fat(g, x, y, col); fat(g, x, y + 1, 13);
      }
      break;
    case 'sand': speckle(g, vx, vy, 7, [[8, 0.06], [15, 0.03]]); break;
    case 'pebbles': speckle(g, vx, vy, 7, [[12, 0.12], [15, 0.1], [11, 0.06], [8, 0.04]]); break;
    case 'cliff': {
      g.fillStyle = PAL[12]; g.fillRect(0, 0, 16, 16);
      for (let y = 0; y < 16; y++) for (let x = 0; x < 8; x++) {
        const brick = ((y >> 2) & 1) ? (x + 2) % 4 === 0 : x % 4 === 0;
        if (y % 4 === 0 || brick) fat(g, x, y, 11);
        else if (hash(x + vx * 8, y + vy, 9) < 0.12) fat(g, x, y, 15);
      }
      break;
    }
    case 'cavewall': speckle(g, vx, vy, 0, [[9, 0.12], [11, 0.08]]); break;
    case 'cavefloor': speckle(g, vx, vy, 11, [[12, 0.07], [0, 0.07], [9, 0.04]]); break;
    case 'w': case 'g': case 's': {
      const base = type === 's' ? 14 : 6;
      const hi = type === 's' ? 3 : 14;
      g.fillStyle = PAL[base]; g.fillRect(0, 0, 16, 16);
      const speed = type === 'g' ? 3 : 1;
      for (let y = 0; y < 16; y += 4) {
        const off = Math.floor(hash(vx, y, 2) * 8);
        const x0 = (off + frame * speed + (y >> 2)) % 8;
        fat(g, x0, y + 1, hi); fat(g, (x0 + 1) % 8, y + 1, hi);
        if (type === 'g') { fat(g, (x0 + 4) % 8, y + 2, 1); fat(g, (x0 + 5) % 8, y + 2, 3); }
      }
      break;
    }
    case 'bridge': {
      // fallen dead tree spanning the gorge, water visible above/below
      g.drawImage(groundTile('w', tx, ty, frame), 0, 0);
      for (let x = 0; x < 8; x++) {
        fat(g, x, 4, 11); fat(g, x, 5, 12); fat(g, x, 6, 15); fat(g, x, 7, 12);
        fat(g, x, 8, 12); fat(g, x, 9, 11); fat(g, x, 10, 11); fat(g, x, 11, 0);
        if (hash(x, vx, 1) < 0.3) fat(g, x, 7, 11);
      }
      break;
    }
    default: g.fillStyle = PAL[4]; g.fillRect(0, 0, 16, 16);
  }
  groundCache.set(key, c);
  return c;
}
