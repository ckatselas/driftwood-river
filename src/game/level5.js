// LEVEL 5 — inside the volcano. Bounce the sunlight from mirror to mirror to
// light the caves, burn through roots, wake the temple and reveal the way out.
// Everything here is drawn/written for this game.
import { PAL, C } from './palette.js';
import { drawText, CHAR_W } from './font.js';
import { sprite, groundTile, hash, TILE } from './art.js';
import { sfx } from './audio.js';

//  #  volcanic rock    .  ,  cave floor        L  lava (impassable, glows)
//  =  lowered stone bridge                    o  gap in a wall (light only)
//  M  mirror           W  counterweight basket r  loose rock
//  w  dripping water   m  glowing mushrooms   b  dry ledge (sleep)
//  g  crevice (magnifying glass)  d  dry moss  R  wall of dry roots
//  T  temple floor     Z  temple wall         1-4 glyph statues
//  A  altar            D  temple door         G  gem pedestal
//  O  carved sun disk  X  the way out
export const MAP5 = [
  '##############################',
  '##########LLZZZZZZZZZZZZZZZZ##',
  '##########LLZT1TT2TTTATT3T4Z##',
  '##########LLZTTTTTTTTTTTTTTZ##',
  '##########LLZTTTMTTTTMTTTTTZ##',
  '##########LLZTTTTTTTTTTTTTTZ##',
  '##########LLZZZZRZZZZoZZDZZZ##',
  '##########LL#.,.....#...,...,#',
  '##########LL#......g#..,.,...#',
  '#......,..LL#.......#........#',
  '#.r,....,.LL#..,....#M..G..,M#',
  '#.......r,LL#.......#........#',
  '#.w.......LL#.......#........#',
  '#.........LL#.,.....#........#',
  '#,..,M....LLo...M...#..LLLL..#',
  '#...,.,..,LL#.......#.,LLLL..#',
  '#r..,,....LL........#..LLLL..#',
  '#......,..LL#.....m.#..LLLL..#',
  '#.,.,....WLL#..,....#..LLLL..#',
  '#....,....LL#.d,..r.#,.LLLL..#',
  '#b.r...m..LL#...,...#.......,#',
  '#,.,......LL#########.....,m.#',
  '##########LL#########....w...#',
  '##########LL#########...,....#',
  '##########LL################O#',
  '##########LL##################',
  '##########LL##################',
  '##########LL##################',
  '##########LL##################',
  '##############################',
];

export const L5 = {
  START: { x: 5, y: 15 },
  SUN: { x: 5, y: 14 },
  BRIDGE_ROW: 16, BRIDGE_X: [10, 11],
  ROOTS: { x: 16, y: 6 }, DOOR: { x: 24, y: 6 }, DISK: { x: 28, y: 24 },
  ROCKS_NEEDED: 3,
  // starting mirror orientations (k * 45 degrees) and their troubles
  MIRRORS: {
    '5,14': { k: 5, state: 'ash', sun: true },
    '16,14': { k: 0, state: 'ok' },
    '16,4': { k: 2, state: 'crust' },
    '21,4': { k: 0, state: 'rubble' },
    '21,10': { k: 6, state: 'stuck' },
    '28,10': { k: 0, state: 'ok' },
  },
  REGIONS: [
    { name: 'THE LANDING CAVE', x0: 1, y0: 9, x1: 9, y1: 21 },
    { name: 'THE GROTTO', x0: 13, y0: 7, x1: 19, y1: 20 },
    { name: 'THE TEMPLE', x0: 13, y0: 2, x1: 26, y1: 5 },
    { name: 'THE SUN CHAMBER', x0: 21, y0: 7, x1: 28, y1: 23 },
  ],
  GLYPHS: ['SUN', 'MOON', 'SERPENT', 'JAGUAR'],
  ANSWER: [1, 2, 0, 3],
};

export const L5_NAMES = {
  '#': 'HOT VOLCANIC ROCK', '.': 'THE CAVE FLOOR', ',': 'THE CAVE FLOOR', L: 'A RIVER OF LAVA - FAR TOO HOT TO CROSS',
  '=': 'A STONE BRIDGE OVER THE LAVA', o: 'A GAP IN THE WALL - TOO SMALL TO SQUEEZE THROUGH', M: 'A TALL BRONZE MIRROR ON A PIVOT',
  W: 'A BASKET HANGING FROM A ROPE - A COUNTERWEIGHT', r: 'A LOOSE ROCK', w: 'A POOL OF DRIPPING WATER', m: 'GLOWING CAVE MUSHROOMS',
  b: 'A DRY LEDGE', g: 'A NARROW CREVICE', d: 'A TUFT OF DRY MOSS', R: 'A WALL OF DRY, TANGLED ROOTS',
  T: 'CARVED TEMPLE STONES', Z: 'A TEMPLE WALL COVERED IN GLYPHS', 1: 'A STONE STATUE', 2: 'A STONE STATUE', 3: 'A STONE STATUE', 4: 'A STONE STATUE',
  A: 'AN ANCIENT ALTAR', D: 'A HUGE CARVED STONE DOOR', G: 'A STONE PEDESTAL WITH AN EMPTY SETTING', O: 'A CARVED SUN WITH A GLASS EYE', X: 'A TUNNEL OUT OF THE VOLCANO',
};

const WALK = new Set(['.', ',', '=', 'T', 'X']);
export function isWalk5(t) { return WALK.has(t); }

// 8 directions, k * 45 degrees, y pointing down
const DIRS8 = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
// things that stop light
const BLOCK = new Set(['#', 'Z', 'D', 'W', 'b', 'r', 'w', 'm', 'g', 'd', '1', '2', '3', '4']);

// the glyph order is shuffled every time the level starts, so it can only be learned from the ghost
function shuffled(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const ans5 = (g) => (g.flags && g.flags.answer) || L5.ANSWER;

export function setup5(g) {
  g.flags = {
    mirrors: JSON.parse(JSON.stringify(L5.MIRRORS)),
    rocksLoaded: 0, bridge: false, glass: false, mossPlaced: false, roots: false,
    statues: [0, 0, 0, 0], answer: shuffled([0, 1, 2, 3]), templeOpen: false, gemTaken: false, gemPlaced: false, exit: false,
    altarSeen: false, diskTried: false, shrooms: [],
  };
  g.whisperT = 18;
}

// follow the sunbeam from the sun mirror; returns the path and what it touched
export function traceBeam(g) {
  const f = g.flags, w = g.world, H = w.length, Wd = w[0].length;
  const pts = [], tiles = new Set(), hits = {};
  const m1 = f.mirrors[L5.SUN.x + ',' + L5.SUN.y];
  if (m1.state === 'ash' || m1.k % 2) return { pts, tiles, hits, splash: true };
  let x = L5.SUN.x, y = L5.SUN.y, d = DIRS8[m1.k], color = 'y';
  pts.push({ x, y, color });
  tiles.add(x + ',' + y);
  const seen = new Set();
  for (let i = 0; i < 400; i++) {
    x += d[0]; y += d[1];
    if (x < 0 || y < 0 || x >= Wd || y >= H) break;
    const t = w[y][x], key = x + ',' + y;
    if (t === 'M') {
      tiles.add(key);
      const m = f.mirrors[key];
      pts.push({ x, y, color });
      if (m.state === 'rubble' || m.state === 'ash') { hits.blocked = key; break; }
      const n = DIRS8[m.k], dot = d[0] * n[0] + d[1] * n[1];
      if (dot >= 0) break; // hit the back of the mirror
      const nn = n[0] * n[0] + n[1] * n[1];
      d = [Math.round(d[0] - (2 * dot * n[0]) / nn), Math.round(d[1] - (2 * dot * n[1]) / nn)];
      const sk = key + ':' + d;
      if (seen.has(sk)) break;
      seen.add(sk);
      continue;
    }
    if (t === 'G' && f.gemPlaced) { tiles.add(key); pts.push({ x, y, color }); color = 'r'; continue; }
    if (t === 'A') { tiles.add(key); hits.altar = true; pts.push({ x, y, color }); break; }
    if (t === 'R') { hits.roots = true; pts.push({ x, y, color }); break; }
    if (t === 'O') { hits.disk = color; pts.push({ x, y, color }); break; }
    if (BLOCK.has(t)) { pts.push({ x: x - d[0] * 0.5, y: y - d[1] * 0.5, color }); break; }
    tiles.add(key);
  }
  const last = pts[pts.length - 1];
  if (!last || last.x !== x || last.y !== y) pts.push({ x, y, color });
  return { pts, tiles, hits };
}

function regionOf(x, y) {
  return L5.REGIONS.findIndex(r => x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1);
}

export function update5(g, dt) {
  const f = g.flags;
  g.beam = traceBeam(g);
  const lit = new Set();
  for (const k of g.beam.tiles) { const [x, y] = k.split(',').map(Number); const r = regionOf(x, y); if (r >= 0) lit.add(r); }
  g.litRegions = lit;
  // the altar wakes the first time sunlight touches it
  if (g.beam.hits.altar && !f.altarSeen) {
    f.altarSeen = true; sfx.collapse(); g.shake = 0.3;
    g.say('SUNLIGHT FLOODS THE ALTAR... A PALE, GHOSTLY PRIEST RISES ABOVE IT! FOUR GLYPHS BURN IN THE AIR: ' + ans5(g).map(i => L5.GLYPHS[i]).join(', ') + '.');
    g.save();
  }
  // red light on the carved sun opens the way out
  if (g.beam.hits.disk && !f.exit) {
    if (g.beam.hits.disk === 'r') {
      f.exit = true; g.world[L5.DISK.y][L5.DISK.x] = 'X';
      sfx.timber(); g.shake = 0.8;
      g.say('THE RED LIGHT STRIKES THE CARVED SUN... ITS GLASS EYE BLAZES AND THE WALL GRINDS APART. A TUNNEL OUT!');
      g.save();
    } else if (!f.diskTried) {
      f.diskTried = true;
      g.say('THE CARVED SUN GLOWS FAINTLY... BUT NOTHING HAPPENS. ITS EYE IS RED GLASS - PERHAPS IT WANTS RED LIGHT.');
    }
  }
  // the temple whispers to you in the dark
  const p = g.player;
  if (regionOf(p.x, p.y) === 2 && !f.templeOpen) {
    g.whisperT -= dt;
    if (g.whisperT <= 0) {
      g.whisperT = 22 + Math.random() * 14;
      const lines = ['YOU HEAR WHISPERING IN A LANGUAGE YOU DO NOT KNOW...', 'A COLD BREATH BRUSHES THE BACK OF YOUR NECK.', "THE STATUES' STONE EYES SEEM TO FOLLOW YOU.", 'SOMEWHERE IN THE DARK, SOMETHING SIGHS.'];
      sfx.error(); g.say(lines[Math.floor(Math.random() * lines.length)]);
    }
  }
}

export function onRest5(g) {
  // mushrooms grow back overnight
  for (const [x, y] of g.flags.shrooms) if (g.world[y][x] === '.') g.world[y][x] = 'm';
  g.flags.shrooms = [];
}

export function onStep5(g) {
  const p = g.player;
  if (g.world[p.y][p.x] === 'X') g.finishLevel5();
}

export function nearLava(g, x, y) {
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((g.world[y + dy] || [])[x + dx] === 'L') return true;
  return false;
}

export function place5(g) {
  const p = g.player, r = regionOf(p.x, p.y);
  if (r >= 0) return L5.REGIONS[r].name;
  if (g.world[p.y][p.x] === '=') return 'THE LAVA BRIDGE';
  return 'THE TUNNELS';
}

// ---------------------------------------------------------------- actions
export function actions5(g) {
  const acts = [], labels = new Set(), f = g.flags;
  const push = (a) => { if (!labels.has(a.label)) { labels.add(a.label); acts.push(a); } };
  const work = (cost, fn) => () => { g.actions++; fn(); g.tire(cost * (1 + g.load() * 0.06)); g.save(); };
  const heavy = (a) => (g.tooTired() ? { ...a, enabled: false, why: 'TOO TIRED FOR HEAVY WORK. SLEEP ON THE DRY LEDGE FIRST.' } : a);
  const p = g.player;
  const spots = [[p.x, p.y], [p.x + 1, p.y], [p.x - 1, p.y], [p.x, p.y + 1], [p.x, p.y - 1]];
  for (const [x, y] of spots) {
    const t = (g.world[y] || [])[x];
    const key = x + ',' + y;
    switch (t) {
      case 'M': {
        const m = f.mirrors[key];
        if (m.state === 'ash') push({ label: 'WIPE THE ASH OFF THE MIRROR', fn: work(2, () => { m.state = 'ok'; sfx.select(); g.say('YOU WIPE AWAY THE GREY ASH. THE BRONZE GLEAMS!'); }) });
        if (m.state === 'crust') push(heavy({ label: 'CHIP OFF THE LAVA CRUST', enabled: g.count('HATCHET') > 0, why: 'COOLED LAVA HAS SET HARD AROUND THE PIVOT. YOU NEED A TOOL.',
          fn: work(8, () => { m.state = 'ok'; sfx.chop(); g.shake = 0.2; g.say('CHIP, CHIP... THE CRUST CRACKS AWAY. THE MIRROR TURNS FREELY NOW.'); }) }));
        if (m.state === 'rubble') push(heavy({ label: 'CLEAR THE RUBBLE', fn: work(10, () => { m.state = 'ok'; sfx.crash(); g.shake = 0.3; g.say('YOU HEAVE THE FALLEN ROCKS ASIDE. THE MIRROR IS UNDAMAGED!'); }) }));
        if (m.state === 'stuck') push({ label: 'KNOCK THE PIVOT LOOSE', enabled: g.count('ROCK') > 0, why: 'THE PIVOT IS SEIZED. SOMETHING HARD TO KNOCK IT WITH...',
          fn: work(4, () => { m.state = 'ok'; sfx.chop(); g.say('CLANG! CLANG! THE PIVOT JOLTS FREE.'); }) });
        const canTurn = m.state === 'ok' || m.state === 'ash';
        push({ label: 'ROTATE THE MIRROR', enabled: canTurn,
          why: m.state === 'crust' ? 'IT IS STUCK FAST IN COOLED LAVA.' : m.state === 'rubble' ? 'IT IS PINNED UNDER RUBBLE.' : 'THE PIVOT IS SEIZED SOLID.',
          fn: () => { g.actions++; m.k = (m.k + 1) % 8; sfx.blip(); g.save(); } });
        break;
      }
      case 'r':
        push({ label: 'PICK UP THE ROCK', fn: work(2, () => { g.world[y][x] = '.'; g.give('ROCK'); sfx.pickup(); g.say('A HEAVY CHUNK OF BASALT. YOU HAVE ' + g.count('ROCK') + '.'); }) });
        break;
      case 'W':
        if (!f.bridge) push({ label: 'LOAD A ROCK (' + f.rocksLoaded + '/' + L5.ROCKS_NEEDED + ')', enabled: g.count('ROCK') > 0, why: 'THE BASKET NEEDS WEIGHING DOWN. LOOK FOR LOOSE ROCKS.',
          fn: work(3, () => {
            g.give('ROCK', -1); f.rocksLoaded++; sfx.build();
            if (f.rocksLoaded >= L5.ROCKS_NEEDED) {
              f.bridge = true; for (const bx of L5.BRIDGE_X) g.world[L5.BRIDGE_ROW][bx] = '=';
              sfx.timber(); g.shake = 0.7;
              g.say('THE BASKET SINKS, THE ROPE RUNS... AND A GREAT STONE SLAB SWINGS DOWN ACROSS THE LAVA. A BRIDGE!');
            } else g.say('THE BASKET DIPS. ' + (L5.ROCKS_NEEDED - f.rocksLoaded) + ' MORE ROCKS.');
          }) });
        break;
      case 'w':
        push({ label: 'DRINK (+' + g.drinkGain + ')', fn: () => g.drink() });
        break;
      case 'm':
        push({ label: 'PICK MUSHROOMS', fn: work(1, () => { g.world[y][x] = '.'; f.shrooms.push([x, y]); g.give('RAW MUSHROOM', 2); sfx.pickup(); g.say('TWO GLOWING MUSHROOMS. EDIBLE - BUT MUCH BETTER ROASTED.'); }) });
        break;
      case 'b':
        push({ label: 'SLEEP ON THE LEDGE', fn: () => g.rest() });
        break;
      case 'g':
        if (!f.glass) push({ label: 'REACH INTO THE CREVICE', fn: work(1, () => { f.glass = true; g.give('MAGNIFYING GLASS'); sfx.pickup(); g.say('YOUR FINGERS CLOSE ON SOMETHING SMOOTH... AN OLD BRASS MAGNIFYING GLASS!'); }) });
        break;
      case 'd':
        push({ label: 'GATHER DRY MOSS', fn: work(1, () => { g.world[y][x] = '.'; g.give('DRY MOSS'); sfx.pickup(); g.say('A HANDFUL OF BONE-DRY MOSS. IT WOULD CATCH IN AN INSTANT.'); }) });
        break;
      case 'R':
        if (!f.mossPlaced) push({ label: 'STUFF MOSS INTO THE ROOTS', enabled: g.count('DRY MOSS') > 0, why: 'THE ROOTS ARE TOO TOUGH TO PULL. IF ONLY YOU COULD BURN THEM...',
          fn: work(2, () => { g.give('DRY MOSS', -1); f.mossPlaced = true; sfx.select(); g.say('YOU STUFF THE DRY MOSS DEEP INTO THE TANGLE.'); }) });
        else push({ label: 'FOCUS THE SUNBEAM', enabled: !!(g.count('MAGNIFYING GLASS') && g.beam && g.beam.hits.roots),
          why: !g.count('MAGNIFYING GLASS') ? 'YOU NEED SOMETHING TO FOCUS THE LIGHT.' : 'THE ROOTS ARE IN SHADOW. BOUNCE THE SUNLIGHT ONTO THEM FIRST.',
          fn: work(3, () => {
            f.roots = true; g.world[L5.ROOTS.y][L5.ROOTS.x] = 'T'; sfx.fire(); g.shake = 0.3; g.flash = 0.2;
            g.say('YOU HOLD THE GLASS IN THE BEAM... A WISP OF SMOKE... THE MOSS CATCHES AND THE ROOTS CRACKLE AWAY TO ASH!');
          }) });
        break;
      case '1': case '2': case '3': case '4': {
        const i = Number(t) - 1;
        push({ label: 'TURN THE STATUE (' + L5.GLYPHS[f.statues[i]] + ')', enabled: !f.templeOpen, why: 'THE STATUES ARE LOCKED IN PLACE NOW.',
          fn: () => { g.actions++; f.statues[i] = (f.statues[i] + 1) % 4; sfx.chop(); g.say('GRIND... THE STATUE NOW SHOWS THE ' + L5.GLYPHS[f.statues[i]] + '.'); g.save(); } });
        break;
      }
      case 'A':
        if (!f.templeOpen) push({ label: 'PLACE YOUR HANDS ON THE ALTAR', fn: work(2, () => {
          const ok = f.statues.every((v, i) => v === ans5(g)[i]);
          if (ok) {
            f.templeOpen = true; g.world[L5.DOOR.y][L5.DOOR.x] = 'T'; sfx.fanfare(); g.shake = 0.6;
            g.say('THE GHOST BOWS ITS HEAD AND FADES... THE TEMPLE DOOR GRINDS OPEN, AND A RED GEMSTONE GLOWS ON THE ALTAR.');
          } else {
            f.statues = [0, 0, 0, 0]; g.energy = Math.max(1, g.energy - 12); g.stamina = Math.max(1, g.stamina - 10);
            sfx.collapse(); g.flash = 0.3; g.shake = 0.6;
            g.say('A SHRIEK ECHOES THROUGH THE TEMPLE! AN ICY WIND HURLS YOU BACK AND THE STATUES GRIND BACK TO THE SUN.');
          }
        }) });
        else if (!f.gemTaken) push({ label: 'TAKE THE GEMSTONE', fn: work(1, () => { f.gemTaken = true; g.give('RED GEM'); sfx.pickup(); g.say('THE GEM IS WARM IN YOUR HAND. LIGHT THROUGH IT TURNS BLOOD RED.'); }) });
        break;
      case 'G':
        if (!f.gemPlaced) push({ label: 'SET THE GEM IN THE PEDESTAL', enabled: g.count('RED GEM') > 0, why: 'THE SETTING IS EMPTY. A GEM WOULD FIT PERFECTLY.',
          fn: work(1, () => { g.give('RED GEM', -1); f.gemPlaced = true; sfx.build(); g.say('THE GEM CLICKS INTO ITS SETTING.'); }) });
        break;
      default: break;
    }
  }
  // roasting in the focused sunbeam (no flames down here)
  const onBeam = g.beam && g.beam.tiles.has(p.x + ',' + p.y);
  if (g.count('MAGNIFYING GLASS') && (g.count('RAW FISH') || g.count('RAW MUSHROOM'))) push({ label: 'ROAST FOOD IN THE SUNBEAM', enabled: !!onBeam,
    why: 'STAND IN THE BEAM OF SUNLIGHT AND FOCUS IT WITH THE GLASS.',
    fn: work(1, () => {
      for (const [raw, done] of [['RAW FISH', 'COOKED FISH'], ['RAW MUSHROOM', 'ROAST MUSHROOM']]) { const n = g.count(raw); if (n) { g.give(raw, -n); g.give(done, n); } }
      sfx.fire(); g.say('YOU FOCUS THE SUNBEAM THROUGH THE GLASS. IT SIZZLES AND SMOKES - DELICIOUS.');
    }) });
  const eat = (item, gain, msg) => { if (g.count(item)) push({ label: 'EAT ' + item, fn: () => { g.actions++; g.give(item, -1); g.feed(gain); sfx.eat(); g.say(msg); g.save(); } }); };
  eat('ROAST MUSHROOM', 22, 'NUTTY AND RICH. YOU FEEL STRONGER.');
  eat('COOKED FISH', 40, 'A HOT MEAL! YOUR HEALTH SOARS.');
  eat("SHIP'S BISCUITS", 35, 'ROCK HARD, BUT FILLING.');
  eat('RAW MUSHROOM', 5, 'CHEWY AND A LITTLE BITTER.');
  eat('RAW FISH', 8, 'CHEWY AND COLD. BETTER COOKED.');
  return acts;
}

export function hint5(g) {
  const f = g.flags, n = (i) => g.count(i), m = f.mirrors, b = g.beam || { hits: {}, tiles: new Set() };
  if (g.energy < 30) return 'YOUR HEALTH IS LOW. PICK GLOWING MUSHROOMS AND ROAST THEM IN THE SUNBEAM WITH THE MAGNIFYING GLASS.';
  if (g.stamina < 32) return 'YOUR ENERGY IS LOW, AND THE HEAT IS DRAINING. SLEEP ON THE DRY LEDGE IN THE LANDING CAVE.';
  const sun = m['5,14'];
  if (sun.state === 'ash') return 'THE MIRROR IN THE SHAFT OF SUNLIGHT IS CAKED IN ASH. WIPE IT CLEAN.';
  if (!b.tiles.has('16,14')) return 'ROTATE THE SUNLIT MIRROR UNTIL ITS BEAM SHINES EAST, OVER THE LAVA AND THROUGH THE GAP IN THE FAR WALL.';
  if (!f.bridge) return 'THE LAVA BLOCKS THE WAY EAST. A STONE BRIDGE HANGS ON A COUNTERWEIGHT - LOAD ITS BASKET WITH 3 ROCKS.';
  if (!f.roots) {
    if (!n('MAGNIFYING GLASS') && !f.glass) return 'SEARCH THE GROTTO. SOMETHING GLINTS IN A CREVICE...';
    if (!f.mossPlaced && !n('DRY MOSS')) return 'THE ROOTS NORTH OF THE GROTTO WOULD BURN - IF YOU HAD SOME TINDER. LOOK FOR DRY MOSS.';
    if (!f.mossPlaced) return 'STUFF THE DRY MOSS INTO THE ROOTS.';
    if (!b.hits.roots) return 'TURN THE GROTTO MIRROR SO THE BEAM SHINES NORTH ONTO THE ROOTS.';
    return 'STAND BY THE ROOTS AND FOCUS THE SUNBEAM WITH THE MAGNIFYING GLASS.';
  }
  if (!f.templeOpen) {
    if (m['16,4'].state === 'crust') return 'THE TEMPLE MIRROR IS LOCKED IN COOLED LAVA. CHIP IT FREE WITH YOUR HATCHET.';
    if (m['21,4'].state === 'rubble') return 'ANOTHER MIRROR IS BURIED UNDER RUBBLE. CLEAR IT.';
    if (!f.altarSeen) return 'BOUNCE THE LIGHT ACROSS THE TEMPLE AND UP ONTO THE ALTAR. SOMETHING IS WAITING THERE...';
    return 'SET THE FOUR STATUES TO THE GLYPHS THE GHOST SHOWED (LEFT TO RIGHT): ' + ans5(g).map(i => L5.GLYPHS[i]).join(', ') + '. THEN TOUCH THE ALTAR.';
  }
  if (!f.gemTaken) return 'TAKE THE RED GEM FROM THE ALTAR.';
  if (!f.gemPlaced) return 'CARRY THE GEM DOWN TO THE SUN CHAMBER AND SET IT IN THE PEDESTAL.';
  if (m['21,10'].state === 'stuck') return 'A MIRROR IN THE SUN CHAMBER HAS A SEIZED PIVOT. KNOCK IT LOOSE WITH A ROCK.';
  if (!f.exit) return 'SEND THE LIGHT DOWN THROUGH THE GAP IN THE TEMPLE FLOOR, THROUGH THE GEM, AND ONTO THE CARVED SUN.';
  return 'THE WAY OUT IS OPEN - WALK INTO THE TUNNEL BEHIND THE CARVED SUN!';
}

// ---------------------------------------------------------------- drawing
function drawGlyph(b, gi, x, y) {
  const f = (c, xx, yy, w, h) => { b.fillStyle = PAL[c]; b.fillRect(x + xx, y + yy, w, h); };
  if (gi === 0) { f(C.yellow, 2, 2, 4, 4); f(C.yellow, 0, 3, 2, 2); f(C.yellow, 6, 3, 2, 2); f(C.yellow, 3, 0, 2, 2); f(C.yellow, 3, 6, 2, 2); }
  else if (gi === 1) { f(C.white, 2, 0, 4, 2); f(C.white, 0, 2, 2, 4); f(C.white, 2, 6, 4, 2); }
  else if (gi === 2) { f(C.lgreen, 2, 0, 6, 2); f(C.lgreen, 0, 2, 2, 2); f(C.lgreen, 2, 4, 4, 2); f(C.lgreen, 6, 6, 2, 2); f(C.lgreen, 0, 6, 6, 2); }
  else { f(C.orange, 0, 0, 8, 8); f(C.black, 1, 1, 2, 2); f(C.black, 5, 2, 2, 2); f(C.black, 2, 5, 2, 2); f(C.black, 5, 5, 2, 2); }
}

export function drawTile5(g, t, wx, wy, x, y, wf) {
  const b = g.b, f = g.flags;
  const G = (type) => b.drawImage(groundTile(type, wx, wy, wf), x, y);
  const S = (name) => b.drawImage(sprite(name), x, y);
  switch (t) {
    case '#': G('cavewall'); break;
    case '.': G('cavefloor'); break;
    case ',': G('cavefloor'); b.fillStyle = PAL[C.grey]; b.fillRect(x + 3, y + 10, 2, 2); b.fillRect(x + 10, y + 5, 2, 2); b.fillRect(x + 12, y + 12, 2, 1); break;
    case 'L': G('lava'); break;
    case '=': G('cliff'); b.fillStyle = PAL[C.black]; b.fillRect(x, y, 16, 1); b.fillRect(x, y + 15, 16, 1); break;
    case 'o': G('cavewall'); b.fillStyle = PAL[C.black]; b.fillRect(x + 4, y + 4, 8, 8); b.fillStyle = PAL[C.dgrey]; b.fillRect(x + 4, y + 4, 8, 1); break;
    case 'T': G('tfloor'); break;
    case 'Z': G('twall'); break;
    case 'M': {
      G(regionOf(wx, wy) === 2 ? 'tfloor' : 'cavefloor');
      const m = f.mirrors[wx + ',' + wy];
      // stand
      b.fillStyle = PAL[C.dgrey]; b.fillRect(x + 5, y + 12, 6, 3); b.fillStyle = PAL[C.grey]; b.fillRect(x + 7, y + 8, 2, 5);
      if (m.sun) { b.fillStyle = PAL[C.yellow]; b.fillRect(x + 4, y + 14, 8, 1); }
      // the mirror face: a line across the tile, perpendicular to the way it faces
      const n = DIRS8[m.k], len = Math.hypot(n[0], n[1]), nx = n[0] / len, ny = n[1] / len, sx = -ny, sy = nx;
      for (let i = -5; i <= 5; i++) {
        b.fillStyle = PAL[Math.abs(i) < 2 ? C.white : C.lblue];
        b.fillRect(Math.round(x + 7 + sx * i), Math.round(y + 7 + sy * i), 2, 2);
        b.fillStyle = PAL[C.orange];
        b.fillRect(Math.round(x + 7 + sx * i - nx * 2), Math.round(y + 7 + sy * i - ny * 2), 1, 1);
      }
      // a little glint on the shiny side
      b.fillStyle = PAL[C.cyan]; b.fillRect(Math.round(x + 7 + nx * 3), Math.round(y + 7 + ny * 3), 2, 2);
      if (m.state === 'ash') { b.fillStyle = PAL[C.grey]; for (let k = 0; k < 7; k++) b.fillRect(x + 3 + ((k * 5) % 10), y + 3 + ((k * 3) % 9), 2, 2); }
      if (m.state === 'crust') { for (let k = 0; k < 6; k++) { b.fillStyle = PAL[k % 2 ? C.black : C.orange]; b.fillRect(x + 4 + ((k * 4) % 8), y + 6 + ((k * 3) % 6), 3, 2); } }
      if (m.state === 'rubble') { S('rock'); b.drawImage(sprite('rock'), x + 4, y - 3); }
      if (m.state === 'stuck') { b.fillStyle = PAL[C.lred]; b.fillRect(x + 6, y + 10, 1, 1); b.fillRect(x + 9, y + 11, 1, 1); b.fillRect(x + 7, y + 12, 2, 1); }
      break;
    }
    case 'r': G('cavefloor'); S('rock'); break;
    case 'W': G('cavefloor'); S('basket'); for (let k = 0; k < f.rocksLoaded; k++) { b.fillStyle = PAL[C.grey]; b.fillRect(x + 4 + k * 3, y + 7, 2, 2); } break;
    case 'w': {
      G('cavefloor');
      b.fillStyle = PAL[C.blue]; b.fillRect(x + 3, y + 8, 10, 6); b.fillStyle = PAL[C.cyan]; b.fillRect(x + 4, y + 9, 8, 2);
      const dy = Math.floor(g.time * 6) % 8; b.fillStyle = PAL[C.white]; b.fillRect(x + 8, y + dy, 1, 2);
      break;
    }
    case 'm': G('cavefloor'); S('shrooms'); break;
    case 'b': G('cavefloor'); S('bedroll'); break;
    case 'g': G('cavefloor'); b.fillStyle = PAL[C.black]; b.fillRect(x + 6, y + 3, 4, 11); if (!f.glass && Math.floor(g.time * 2) % 2) { b.fillStyle = PAL[C.yellow]; b.fillRect(x + 7, y + 8, 2, 1); } break;
    case 'd': G('cavefloor'); S('moss'); break;
    case 'R': G('twall'); S('roots'); if (f.mossPlaced) { b.fillStyle = PAL[C.lgreen]; b.fillRect(x + 4, y + 10, 8, 3); } break;
    case '1': case '2': case '3': case '4': G('tfloor'); S('idol'); drawGlyph(b, f.statues[Number(t) - 1], x + 4, y + 6); break;
    case 'A': {
      G('tfloor'); S('altar');
      if (f.templeOpen && !f.gemTaken) { b.fillStyle = PAL[Math.floor(g.time * 4) % 2 ? C.lred : C.red]; b.fillRect(x + 6, y + 2, 4, 4); b.fillStyle = PAL[C.white]; b.fillRect(x + 7, y + 3, 1, 1); }
      break;
    }
    case 'D': G('twall'); b.fillStyle = PAL[C.dgrey]; b.fillRect(x + 1, y, 14, 16); b.fillStyle = PAL[C.grey]; b.fillRect(x + 2, y + 1, 12, 14); drawGlyph(b, 0, x + 4, y + 4); break;
    case 'G': G('cavefloor'); S('pedestal'); if (f.gemPlaced) { b.fillStyle = PAL[C.lred]; b.fillRect(x + 6, y + 5, 4, 3); b.fillStyle = PAL[C.white]; b.fillRect(x + 7, y + 5, 1, 1); } break;
    case 'O': {
      G('cavewall');
      b.fillStyle = PAL[C.orange]; b.fillRect(x + 3, y + 3, 10, 10); b.fillStyle = PAL[C.yellow]; b.fillRect(x + 5, y + 1, 6, 2); b.fillRect(x + 5, y + 13, 6, 2); b.fillRect(x + 1, y + 5, 2, 6); b.fillRect(x + 13, y + 5, 2, 6);
      b.fillStyle = PAL[C.red]; b.fillRect(x + 6, y + 6, 4, 4);
      break;
    }
    case 'X': {
      G('cavefloor');
      const fl = Math.floor(g.time * 4) % 2;
      b.fillStyle = PAL[fl ? C.white : C.yellow]; b.fillRect(x + 3, y + 2, 10, 13); b.fillStyle = PAL[C.lgreen]; b.fillRect(x + 5, y + 2, 6, 4);
      break;
    }
    default: G('cavefloor');
  }
}

// beam, light and darkness, spirits - drawn into the map buffer after the tiles
export function drawExtras5(g) {
  const b = g.b, f = g.flags, w = g.world, H = w.length, Wd = w[0].length;
  const beam = g.beam || traceBeam(g);
  const p = g.player;
  // the shaft of sunlight from the hole you fell through
  const sx = L5.SUN.x * TILE + 8, sy = L5.SUN.y * TILE + 8;
  b.fillStyle = PAL[C.yellow];
  for (let yy = -22; yy <= 22; yy += 2) for (let xx = -22; xx <= 22; xx += 2) {
    const d = Math.hypot(xx, yy);
    if (d < 22 && ((xx + yy) >> 1) % 3 === 0 && hash(xx, yy, 71) < 0.5) b.fillRect(sx + xx, sy + yy, 1, 1);
  }
  for (let k = 0; k < 6; k++) { b.fillStyle = PAL[C.white]; b.fillRect(sx - 16 + hash(k, 1, 72) * 32, sy - 20 + ((g.time * 12 + k * 7) % 36), 1, 1); }
  // the beam itself
  const flick = Math.floor(g.time * 10) % 2;
  for (let i = 1; i < beam.pts.length; i++) {
    const a = beam.pts[i - 1], z = beam.pts[i];
    const x0 = a.x * TILE + 8, y0 = a.y * TILE + 8, x1 = z.x * TILE + 8, y1 = z.y * TILE + 8;
    const core = a.color === 'r' ? C.lred : C.yellow;
    const lx = Math.min(x0, x1), ly = Math.min(y0, y1), lw = Math.abs(x1 - x0), lh = Math.abs(y1 - y0);
    b.fillStyle = PAL[core]; b.fillRect(lx - 1, ly - 1, lw + 2 + flick, lh + 2 + flick);
    b.fillStyle = PAL[C.white]; b.fillRect(lx, ly, Math.max(1, lw), Math.max(1, lh));
  }
  if (beam.splash) { // dirty or badly tilted sun mirror: the light just pools on the floor
    b.fillStyle = PAL[C.yellow]; b.fillRect(sx - 4, sy + 4, 8, 2);
  }
  // light levels per tile: 2 = lit, 1 = dim, 0 = dark
  const light = [];
  for (let y = 0; y < H; y++) light.push(new Array(Wd).fill(0));
  const lift = (x, y, v) => { if (y >= 0 && y < H && x >= 0 && x < Wd && light[y][x] < v) light[y][x] = v; };
  for (let y = 0; y < H; y++) for (let x = 0; x < Wd; x++) {
    const d = Math.hypot(x - L5.SUN.x, y - L5.SUN.y);
    if (d <= 2.2) lift(x, y, 2); else if (d <= 3.3) lift(x, y, 1);
    const r = regionOf(x, y);
    if (r >= 0 && g.litRegions && g.litRegions.has(r)) lift(x, y, 2);
    if (w[y][x] === 'L') { lift(x, y, 2); for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) lift(x + dx, y + dy, 1); }
    if (w[y][x] === 'X') lift(x, y, 2);
    const pd = Math.hypot(x - (p.px + 8) / TILE + 0.5, y - (p.py + 8) / TILE + 0.5);
    if (pd <= 1.6) lift(x, y, 2); else if (pd <= 2.6) lift(x, y, 1);
  }
  for (const k of beam.tiles) { const [x, y] = k.split(',').map(Number); lift(x, y, 2); for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) lift(x + dx, y + dy, 1); }
  b.fillStyle = PAL[C.black];
  for (let y = 0; y < H; y++) for (let x = 0; x < Wd; x++) {
    const v = light[y][x];
    if (v === 2) continue;
    if (v === 0) { b.fillRect(x * TILE, y * TILE, TILE, TILE); continue; }
    for (let yy = 0; yy < TILE; yy += 2) for (let xx = (yy >> 1) % 2 ? 0 : 2; xx < TILE; xx += 4) b.fillRect(x * TILE + xx, y * TILE + yy, 2, 2);
  }
  // spirit lights drifting through the temple - visible even in the dark
  if (!f.templeOpen) for (let k = 0; k < 4; k++) {
    const wx = (13 + 6.5 + Math.sin(g.time * (0.4 + k * 0.13) + k * 2) * 6.5) * TILE, wy = (2 + 1.8 + Math.cos(g.time * (0.5 + k * 0.1) + k) * 1.6) * TILE;
    b.fillStyle = PAL[Math.floor(g.time * 5 + k) % 2 ? C.cyan : C.lgreen]; b.fillRect(Math.round(wx), Math.round(wy), 2, 2);
    b.fillStyle = PAL[C.lblue]; b.fillRect(Math.round(wx) - 2, Math.round(wy) + 1, 1, 1);
  }
  // the ghost priest above the altar, while sunlight touches it
  if (beam.hits.altar && !f.templeOpen) {
    const ax = 21 * TILE + 8, ay = 2 * TILE - 14 + Math.round(Math.sin(g.time * 2) * 3);
    for (let yy = 0; yy < 20; yy += 2) {
      const half = yy < 6 ? 3 : 3 + (yy - 6) / 2.5;
      for (let xx = -half; xx <= half; xx += 2) if (((xx + yy) >> 1) % 2 === 0 || yy < 6) { b.fillStyle = PAL[yy < 6 ? C.white : C.lblue]; b.fillRect(Math.round(ax + xx), ay + yy, 2, 2); }
    }
    b.fillStyle = PAL[C.black]; b.fillRect(ax - 2, ay + 2, 1, 1); b.fillRect(ax + 2, ay + 2, 1, 1);
    // the clue: four glyphs hanging in the air
    for (let i = 0; i < 4; i++) drawGlyph(b, ans5(g)[i], 17 * TILE + i * 22, TILE - 6);
  }
  // caption: how many caves the light reaches
  const n = g.litRegions ? g.litRegions.size : 0;
  g.rightCaption = { txt: 'CAVES LIT: ' + n + '/4', col: n === 4 ? C.lgreen : n ? C.yellow : C.lgrey };
}
