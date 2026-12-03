// LEVEL 6 — the Festival of the Sun. A Mesoamerican-inspired hill village
// in a drought: water the terraces, earn cacao at the market, win the ball
// game, set the calendar stone at noon - and race a canoe to the coast.
// Everything here is drawn/written for this game.
import { PAL, C } from './palette.js';
import { drawText } from './font.js';
import { sprite, groundTile, hash, TILE } from './art.js';
import { sfx } from './audio.js';

//  #  jungle          .  ,  grass        :  dirt path      ~  stream / river
//  c  canal           G  sluice gate     k  rockfall       = plank footbridge
//  y  terrace field   w  terrace wall    x  broken wall
//  W  water wheel     m  grindstone      K  cacao tree     f  papaya tree
//  b  fallen branch   r  loose stone     H  hut wall       z  sleeping mat
//  Y  coffee bush     u  pickers' basket
//  p  plaza           V  cistern         1 2 3  market stalls
//  E  the elders      P  ball captain    Q  court wall     R  stone ring
//  B  ball court      ^  pyramid         O  calendar stone L  landing   U  canoe
export const MAP6 = [
  '#~########################',
  '#~ccckcccc:::::::::::.####',
  '#~,...b..Gcyyyyyyyyy:.K###',
  '#~.r,....cwwwwwwwwww:.####',
  '#~....r..Gcyyyyyyyyy:.####',
  '#~.......kwwwwwwwwww:.K###',
  '#~f....,.Gcyyyyyyyyy:.####',
  '#~..r....cwwwwwwwwwx:.####',
  '#~.b.....Gcyyyyyyyyy:.K###',
  '#~...,.r.cwwwwwwwwww:.####',
  '#~.r.....c:::::::::::.f###',
  '#~ccc=cccWm:::::::::::####',
  '#~:::::::::::::::::::::::#',
  '#~HHH..p1pp2pp3p...^^^^^##',
  '#~HzH..ppppppppp...^^^^^##',
  '#~H.H..ppppppppE.O.^^^^^##',
  '#~.....ppppVpppp...^^^^^##',
  '#~#u.,.ppppppppp...^^^^^##',
  '#~..,..ppppppppp........##',
  '#~Y.Y..pppppppppQQQQRQQQQ#',
  '#~....f.........PBBBBBBBQ#',
  '#~.Y.#..........QQQQQQQQQ#',
  '#~:::::::::::::::::::::::#',
  '~~~~~~~~~~~L~~~~~~~~~~~~~~',
  '~~~~~~~~~~~~~~~~~~~~~~~~~~',
  '~~~~~~~~~~~~~~~~~~~~~~~~~~'

];

export const L6 = {
  START: { x: 4, y: 6 },
  HUT: { x: 3, y: 15 },
  LANDING: { x: 11, y: 22 },
  CANOE: { x: 12, y: 23 },
  TERRACE_ROWS: [2, 4, 6, 8],
  SOAK: 6, OVER: 6, DAY_LEN: 170,
  GLYPHS: ['SUN', 'MOON', 'SERPENT', 'JAGUAR'],
  RINGS: ['OUTER', 'MIDDLE', 'INNER'],
  ANSWER: [0, 1, 3],          // sun, moon, jaguar
  START_RINGS: [2, 3, 1],
  BRANCHES: [[6, 2], [3, 8]],
  COFFEE: [[2, 19], [4, 19], [3, 21]], COFFEE_MAX: 3, COFFEE_REGROW: 30, BASKET_MAX: 12,
  STONES: [[3, 3], [6, 4], [4, 7], [7, 9], [3, 10]],
};

export const L6_NAMES = {
  '#': 'THICK JUNGLE', '.': 'GRASS', ',': 'GRASS', ':': 'A DUSTY PATH', '~': 'THE STREAM - COOL AND CLEAR',
  c: 'AN IRRIGATION CANAL', G: 'A WOODEN SLUICE GATE', k: 'A ROCKFALL BLOCKING THE CANAL', '=': 'A PLANK FOOTBRIDGE',
  y: 'A TERRACE OF MAIZE', w: 'A STONE TERRACE WALL', x: 'A BURST TERRACE WALL', W: 'THE VILLAGE WATER WHEEL', m: 'THE GRINDSTONE',
  K: 'A CACAO TREE', Y: 'A COFFEE BUSH', u: "THE COFFEE PICKERS' BASKET", f: 'A PAPAYA TREE', b: 'A FALLEN BRANCH', r: 'A LOOSE STONE', H: 'A THATCHED HUT', z: 'A SLEEPING MAT IN THE GUEST HUT',
  p: 'THE MARKET PLAZA', V: 'THE VILLAGE CISTERN', 1: 'THE FOOD STALL', 2: "THE WEAVER'S STALL", 3: "THE POTTER'S STALL",
  E: 'THE VILLAGE ELDERS', P: 'THE BALL-GAME CAPTAIN', Q: 'THE BALL COURT WALL', R: 'A STONE RING HIGH ON THE COURT WALL', B: 'THE BALL COURT',
  '^': 'THE GREAT PYRAMID', O: 'THE GREAT CALENDAR STONE', L: 'THE RIVER LANDING', U: 'A DUGOUT CANOE',
};

const WALK = new Set(['.', ',', ':', 'p', '=', 'L', 'B']);
export function isWalk6(t) { return WALK.has(t); }

// a fresh festival date every time the level starts: three different glyphs, and every ring starts wrong
function newCalendar() {
  const pool = [0, 1, 2, 3];
  for (let i = 3; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  const answer = pool.slice(0, 3);
  const rings = answer.map(a => (a + 1 + Math.floor(Math.random() * 3)) % 4);
  return { answer, rings };
}
const ans6 = (g) => (g.flags && g.flags.answer) || L6.ANSWER;
const dateText = (g) => ans6(g).map((a, i) => 'THE ' + L6.RINGS[i] + ' RING TO THE ' + L6.GLYPHS[a]).join(', ').replace(/, ([^,]*)$/, ' AND $1');

export function setup6(g) {
  g.flags = {
    stage: 1, clock: 0.12, intake: false, canalClear: false,
    gates: [0, 0, 0, 0], soak: [0, 0, 0, 0], soaked: [false, false, false, false], broken: [false, false, true, false], over: [0, 0, 0, 0],
    millFixed: false, marketDay: 0, picked: [], fruit: [], taken: [], captainPaid: false, blade: false,
    ...newCalendar(), coffee: [3, 3, 3], coffeeT: 0, festival: false, fireworks: 0, canoeFree: false, heatWarned: 0, duskWarned: 0, drainWarned: false,
  };
  g.wet = new Set(); g.wheel = false;
}

const priceUp = (g) => (g.flags.marketDay ? Math.min(2, Math.max(0, Math.floor((g.day - g.flags.marketDay) / 2))) : 0);
export function price(g, base) { return base + priceUp(g); }
const timeName = (c) => (c < 0.3 ? 'MORNING' : c < 0.45 ? 'LATE MORNING' : c < 0.55 ? 'NOON' : c < 0.8 ? 'AFTERNOON' : c < 0.9 ? 'EVENING' : 'DUSK');
export const isNoon = (g) => g.flags.clock >= 0.45 && g.flags.clock < 0.55;
const terraceDone = (f, i) => f.soaked[i] && !f.broken[i];

// follow the water from the stream through the gates
function flow(g) {
  const f = g.flags, wet = new Set(), add = (x, y) => wet.add(x + ',' + y);
  let target = -1, wheel = false;
  for (let x = 2; x <= 9; x++) {
    if (x === 5 && !f.intake) break;
    add(x, 1);
    if (x === 9) {
      let ok = true;
      for (let i = 0; i < 4 && ok; i++) {
        const r = L6.TERRACE_ROWS[i];
        add(9, r);
        if (f.gates[i]) { add(10, r); target = i; ok = false; break; }
        if (r + 1 === 5 && !f.canalClear) { ok = false; break; }
        add(9, r + 1);
      }
      if (ok) { add(9, 10); wheel = true; for (let xx = 2; xx <= 8; xx++) add(xx, 11); }
    }
  }
  return { wet, target, wheel };
}

export function update6(g, dt) {
  const f = g.flags;
  // the sun crosses the sky; it waits at dusk until you sleep
  const before = f.clock;
  f.clock = Math.min(0.95, f.clock + dt / L6.DAY_LEN);
  if (before < 0.9 && f.clock >= 0.9 && f.duskWarned !== g.day) { f.duskWarned = g.day; g.say('THE SUN SINKS BEHIND THE JUNGLE. TIME TO SLEEP IN THE GUEST HUT.'); }
  // midday heat dries you out
  if (f.clock > 0.35 && f.clock < 0.65) {
    g.energy = Math.max(1, g.energy - dt * 0.1);
    if (f.heatWarned !== g.day) { f.heatWarned = g.day; g.say('THE MIDDAY SUN BEATS DOWN. YOU ARE PARCHED - DRINK OFTEN!'); }
  }
  if (f.fireworks > 0) f.fireworks -= dt;
  if (!f.coffee) { f.coffee = [3, 3, 3]; f.coffeeT = 0; }
  if (f.coffee.some(n => n < L6.COFFEE_MAX)) {
    f.coffeeT += dt;
    if (f.coffeeT >= L6.COFFEE_REGROW) { f.coffeeT = 0; f.coffee = f.coffee.map(n => Math.min(L6.COFFEE_MAX, n + 1)); }
  } else f.coffeeT = 0;
  const fl = flow(g);
  g.wet = fl.wet; g.wheel = fl.wheel;
  for (let i = 0; i < 4; i++) if (i !== fl.target) f.over[i] = 0;
  const i = fl.target;
  if (i >= 0) {
    if (f.broken[i]) {
      if (!f.drainWarned) { f.drainWarned = true; g.say('THE WATER POURS STRAIGHT OUT THROUGH THE BURST WALL. REBUILD IT FIRST!'); }
    } else if (!f.soaked[i]) {
      f.soak[i] += dt;
      if (f.soak[i] >= L6.SOAK) {
        f.soaked[i] = true; sfx.fanfare();
        g.say('TERRACE ' + (i + 1) + ' IS SOAKED - THE MAIZE PERKS UP! TURN THE GATE BEFORE IT OVERFLOWS.');
        checkStage1(g);
        g.save();
      }
    } else {
      f.over[i] += dt;
      if (f.over[i] >= L6.OVER) {
        f.over[i] = 0; f.broken[i] = true; f.drainWarned = false;
        g.world[L6.TERRACE_ROWS[i] + 1][19] = 'x';
        sfx.crash(); g.shake = 0.5;
        g.say('TOO MUCH WATER! TERRACE ' + (i + 1) + ' OVERFLOWS AND ITS WALL BURSTS. YOU WILL HAVE TO REBUILD IT WITH STONES.');
        g.save();
      }
    }
  }
}

function checkStage1(g) {
  const f = g.flags;
  if (f.stage === 1 && [0, 1, 2, 3].every(i => terraceDone(f, i))) {
    f.stage = 2; f.marketDay = g.day; sfx.fanfare(); g.shake = 0.3;
    g.say('ALL FOUR TERRACES ARE GREEN AGAIN! THE VILLAGERS CHEER. THE ELDERS NOD - YOU MAY TRADE IN THE MARKET.');
    g.say('SEND THE WATER DOWN THE CANAL TO TURN THE WHEEL - THE MILL CAN EARN YOU CACAO BEANS.');
  }
}

export function onRest6(g) {
  const f = g.flags;
  f.clock = 0.05;
  f.picked = []; f.fruit = []; f.coffee = [3, 3, 3]; f.coffeeT = 0;
  for (const [x, y] of f.taken) if (g.world[y][x] === '.') g.world[y][x] = L6.BRANCHES.some(([bx, by]) => bx === x && by === y) ? 'b' : 'r';
  f.taken = [];
  if (!g.count('BLANKET')) {
    g.stamina = Math.min(g.stamina, 70);
    g.say('THE MOUNTAIN NIGHT IS COLD ON A BARE MAT. YOU SHIVER AND WAKE STIFF. A BLANKET WOULD HELP.');
  } else g.say('WRAPPED IN YOUR WOVEN BLANKET YOU SLEEP DEEPLY.');
  if (f.stage >= 2 && priceUp(g) > 0) g.say('THE FESTIVAL IS NEARER - THE MARKET TRADERS HAVE PUT THEIR PRICES UP.');
}

export function place6(g) {
  const p = g.player, x = p.x, y = p.y;
  if (y <= 11) return 'THE TERRACES';
  if (x <= 5 && y >= 13 && y <= 16) return 'THE GUEST HUT';
  if (y >= 22) return 'THE RIVER LANDING';
  if (x >= 16 && y >= 18) return 'THE BALL COURT';
  if (x >= 16) return 'THE PYRAMID';
  if (x >= 6 && y >= 13) return 'THE MARKET';
  return 'THE VILLAGE';
}

// ---------------------------------------------------------------- actions
export function actions6(g) {
  const acts = [], labels = new Set(), f = g.flags;
  const push = (a) => { if (!labels.has(a.label)) { labels.add(a.label); acts.push(a); } };
  const work = (cost, fn) => () => { g.actions++; fn(); g.tire(cost * (1 + g.load() * 0.06)); g.save(); };
  const heavy = (a) => (g.tooTired() ? { ...a, enabled: false, why: 'TOO TIRED FOR HEAVY WORK. SLEEP IN THE GUEST HUT FIRST.' } : a);
  const after = (stage, a, why) => (f.stage >= stage ? a : { ...a, enabled: false, why });
  const beans = g.count('CACAO BEANS');
  const buy = (item, base, msg) => {
    const n = price(g, base);
    push({ label: 'BUY ' + item + ' (' + n + (n === 1 ? ' BEAN)' : ' BEANS)'), enabled: beans >= n, why: 'YOU NEED ' + n + ' CACAO BEANS. YOU HAVE ' + beans + '.',
      fn: () => { g.actions++; g.give('CACAO BEANS', -n); g.give(item); sfx.pickup(); g.say(msg); g.save(); } });
  };
  const closed = 'THE TRADER WAVES YOU AWAY. NO TRADING WITH STRANGERS WHILE THE CROPS ARE DYING.';
  const p = g.player;
  const spots = [[p.x, p.y], [p.x + 1, p.y], [p.x - 1, p.y], [p.x, p.y + 1], [p.x, p.y - 1]];
  for (const [x, y] of spots) {
    const t = (g.world[y] || [])[x];
    switch (t) {
      case 'k': {
        const intake = y === 1;
        push(heavy({ label: 'DIG OUT THE ROCKFALL', enabled: g.count('DIGGING STICK') > 0, why: 'THE ROCKS ARE WEDGED TIGHT. YOU NEED A DIGGING STICK - A BRANCH WITH A STONE TIP.',
          fn: work(8, () => { g.world[y][x] = 'c'; if (intake) f.intake = true; else f.canalClear = true; sfx.crash(); g.shake = 0.3;
            g.say(intake ? 'YOU LEVER THE ROCKS AWAY. THE STREAM GURGLES INTO THE CANAL!' : 'THE LAST ROCK ROLLS ASIDE. WATER CAN REACH THE LOWER TERRACES NOW.'); }) }));
        break;
      }
      case 'G': {
        const i = (y - 2) / 2;
        push({ label: f.gates[i] ? 'GATE: SEND DOWN CANAL' : 'GATE: SEND TO TERRACE ' + (i + 1),
          fn: () => { g.actions++; f.gates[i] = f.gates[i] ? 0 : 1; f.drainWarned = false; sfx.chop();
            g.say(f.gates[i] ? 'THE GATE SWINGS ACROSS THE CANAL. WATER WILL TURN INTO TERRACE ' + (i + 1) + '.' : 'THE GATE SWINGS BACK. WATER WILL RUN ON DOWN THE CANAL.'); g.save(); } });
        break;
      }
      case 'x': {
        const i = L6.TERRACE_ROWS.indexOf(y - 1);
        push(heavy({ label: 'REBUILD WALL (2 STONES)', enabled: g.count('STONE') >= 2, why: 'YOU NEED 2 STONES. LOOSE ONES LIE ON THE WEST SLOPE.',
          fn: work(8, () => { g.give('STONE', -2); g.world[y][x] = 'w'; if (i >= 0) f.broken[i] = false; f.drainWarned = false; sfx.build();
            g.say('YOU STACK THE STONES TIGHT AND PACK THEM WITH MUD. THE TERRACE WALL IS WHOLE AGAIN.'); checkStage1(g); }) }));
        break;
      }
      case 'b':
        push({ label: 'PICK UP THE BRANCH', fn: work(1, () => { g.world[y][x] = '.'; f.taken.push([x, y]); g.give('BRANCH'); sfx.pickup(); g.say('A STRAIGHT, HARD BRANCH. ANOTHER WILL FALL OVERNIGHT.'); }) });
        break;
      case 'r':
        push({ label: 'PICK UP THE STONE', fn: work(2, () => { g.world[y][x] = '.'; f.taken.push([x, y]); g.give('STONE'); sfx.pickup(); g.say('A FLAT STONE. YOU HAVE ' + g.count('STONE') + '.'); }) });
        break;
      case '~':
        push({ label: 'DRINK (+' + g.drinkGain + ')', fn: () => g.drink() });
        if (g.count('CLAY JAR')) push({ label: 'FILL YOUR JAR', fn: () => { g.actions++; g.give('CLAY JAR', -1); g.give('FULL JAR'); sfx.splash(); g.say('YOU FILL YOUR JAR WITH COOL STREAM WATER.'); g.save(); } });
        if (f.stage >= 2 && !g.count('VILLAGE JAR')) push({ label: 'FILL A VILLAGE JAR', fn: work(2, () => { g.give('VILLAGE JAR'); sfx.splash(); g.say('A HEAVY JAR OF WATER. CARRY IT TO THE CISTERN IN THE PLAZA.'); }) });
        break;
      case 'V':
        push(after(2, { label: 'POUR IN THE CISTERN (+1)', enabled: g.count('VILLAGE JAR') > 0, why: 'FILL A JAR AT THE STREAM FIRST.',
          fn: work(1, () => { g.give('VILLAGE JAR', -1); g.give('CACAO BEANS'); sfx.splash(); g.say('THE WATER CARRIER PRESSES A CACAO BEAN INTO YOUR HAND. YOU HAVE ' + g.count('CACAO BEANS') + '.'); }) }, 'THE VILLAGERS GUARD THEIR WATER WARILY. HELP THE CROPS FIRST.'));
        break;
      case 'K':
        if (!f.picked.some(([a, b]) => a === x && b === y)) push(after(2, { label: 'PICK CACAO PODS (+1)', fn: work(3, () => { f.picked.push([x, y]); g.give('CACAO BEANS'); sfx.pickup(); g.say('YOU SPLIT THE POD AND SAVE THE BEANS. YOU HAVE ' + g.count('CACAO BEANS') + '. MORE WILL RIPEN BY TOMORROW.'); }) },
          'THESE ARE THE VILLAGE CACAO TREES. YOU HAVE NOT EARNED THE RIGHT TO PICK THEM YET.'));
        break;
      case 'u':
        if (!g.count('BASKET')) push(after(2, { label: 'TAKE THE COFFEE BASKET', fn: work(1, () => { g.world[y][x] = '.'; g.give('BASKET'); sfx.pickup(); g.say("THE PICKERS LEND YOU A WOVEN BASKET. FILL IT WITH RED COFFEE FRUIT AND SELL IT AT THE FOOD STALL - A BEAN EACH."); }) },
          "THE COFFEE PICKERS' BASKET. THEY WON'T LEND IT TO A STRANGER WHILE THE CROPS ARE DYING."));
        break;
      case 'Y': {
        const ci = L6.COFFEE.findIndex(([a, c]) => a === x && c === y), ripe = (f.coffee || [3, 3, 3])[ci] || 0;
        const room = L6.BASKET_MAX - g.count('COFFEE FRUIT'), n = Math.min(ripe, room);
        push(after(2, { label: ripe ? 'PICK COFFEE FRUIT (' + ripe + ')' : 'NO RIPE COFFEE YET', enabled: g.count('BASKET') > 0 && n > 0,
          why: !g.count('BASKET') ? "YOU NEED THE PICKERS' BASKET - IT SITS BY THE COFFEE BUSHES." : !ripe ? 'ALL PICKED. MORE FRUIT RIPENS EVERY FEW MOMENTS.' : 'YOUR BASKET IS FULL. SELL THE FRUIT AT THE FOOD STALL.',
          fn: work(1, () => { f.coffee[ci] -= n; g.give('COFFEE FRUIT', n); sfx.pickup();
            g.say('YOU PICK ' + n + ' RED COFFEE FRUIT INTO YOUR BASKET (' + g.count('COFFEE FRUIT') + '/' + L6.BASKET_MAX + ').'); }) },
          'THESE ARE THE VILLAGE COFFEE BUSHES. HELP THE CROPS FIRST.'));
        break;
      }
      case 'f':
        if (!f.fruit.some(([a, b]) => a === x && b === y)) push({ label: 'PICK A PAPAYA', fn: work(1, () => { f.fruit.push([x, y]); g.give('PAPAYA'); sfx.pickup(); g.say('A RIPE ORANGE PAPAYA. ANOTHER WILL RIPEN TOMORROW.'); }) });
        break;
      case 'W':
        push({ label: g.wheel ? 'WATCH THE WHEEL TURN' : 'LOOK AT THE WATER WHEEL', fn: () => g.say(g.wheel ? 'THE WHEEL CREAKS ROUND, DRIVING THE GRINDSTONE.' : 'THE WHEEL IS STILL. IT TURNS WHEN WATER RUNS ALL THE WAY DOWN THE CANAL.') });
        break;
      case 'm':
        if (!f.millFixed) push(after(2, { label: 'FIT A NEW PEG TO THE MILL', enabled: g.count('WOODEN PEG') > 0, why: 'THE GRINDSTONE HAS SLIPPED OFF ITS AXLE - THE OLD PEG SNAPPED. CARVE A NEW ONE FROM A BRANCH.',
          fn: work(3, () => { g.give('WOODEN PEG', -1); f.millFixed = true; sfx.build(); g.say('YOU HAMMER THE NEW PEG HOME. THE GRINDSTONE SITS TRUE ON ITS AXLE AGAIN.'); }) }, 'THE MILLER SHOOS YOU AWAY. THE MILL IS NO USE WITHOUT MAIZE ANYWAY.'));
        else push(heavy({ label: 'GRIND MAIZE (+2)', enabled: g.wheel, why: 'THE WHEEL IS STILL. SET ALL THE GATES TO SEND THE WATER DOWN THE CANAL.',
          fn: work(7, () => { g.give('CACAO BEANS', 2); sfx.chop(); g.say('YOU FEED MAIZE UNDER THE TURNING STONE UNTIL THE SACK IS FULL OF FLOUR. +2 BEANS. YOU HAVE ' + g.count('CACAO BEANS') + '.'); }) }));
        break;
      case 'z':
        push({ label: 'SLEEP IN THE GUEST HUT', fn: () => g.rest() });
        break;
      case '1':
        if (f.stage < 2) push({ label: 'TALK TO THE COOK', enabled: false, why: closed, fn: () => {} });
        else {
          const cf = g.count('COFFEE FRUIT');
          if (cf) push({ label: 'SELL COFFEE FRUIT (+' + cf + ')', fn: () => { g.actions++; g.give('COFFEE FRUIT', -cf); g.give('CACAO BEANS', cf); sfx.select(); g.say('THE COOK TIPS YOUR BASKET INTO HER ROASTING PAN AND COUNTS OUT ' + cf + ' CACAO BEANS. YOU HAVE ' + g.count('CACAO BEANS') + '.'); g.save(); } });
          buy('PAPAYA', 1, 'A FAT RIPE PAPAYA.'); buy('TAMALES', 3, 'STEAMING TAMALES WRAPPED IN MAIZE LEAVES.'); }
        break;
      case '2':
        if (f.stage < 2) push({ label: 'TALK TO THE WEAVER', enabled: false, why: closed, fn: () => {} });
        else { if (!g.count('BLANKET')) buy('BLANKET', 4, 'A THICK WOVEN BLANKET IN RED AND YELLOW STRIPES.');
          if (!g.count('HEADDRESS') && !f.captainPaid) buy('HEADDRESS', 10, 'A SPLENDID HEADDRESS OF GREEN QUETZAL FEATHERS - A GIFT FIT FOR A CHAMPION.'); }
        break;
      case '3':
        if (f.stage < 2) push({ label: 'TALK TO THE POTTER', enabled: false, why: closed, fn: () => {} });
        else { if (!g.count('CLAY JAR') && !g.count('FULL JAR')) buy('CLAY JAR', 2, 'A SMALL CLAY JAR WITH A STOPPER. FILL IT AT THE STREAM.');
          if (!g.count('ROPE')) buy('ROPE', 3, 'A COIL OF STRONG AGAVE-FIBRE ROPE.'); }
        break;
      case 'E':
        push({ label: 'TALK TO THE ELDERS', fn: () => { g.actions++; if (f.stage >= 4) f.heardDate = true; g.say(elders(g)); } });
        break;
      case 'P':
        if (f.stage < 2) push({ label: 'TALK TO THE CAPTAIN', fn: () => g.say('"A STRANGER FROM THE VOLCANO? HA! SAVE OUR CROPS FIRST, SPIRIT, THEN WE WILL TALK."') });
        else if (f.stage === 2) {
          push({ label: 'TALK TO THE CAPTAIN', fn: () => g.say('"YOU WANT TO PLAY ON MY COURT? BRING ME A GIFT FIT FOR A CHAMPION - A QUETZAL HEADDRESS."') });
          push({ label: 'OFFER THE HEADDRESS', enabled: g.count('HEADDRESS') > 0, why: 'THE WEAVER SELLS FEATHER HEADDRESSES. THEY ARE NOT CHEAP.',
            fn: () => { g.actions++; g.give('HEADDRESS', -1); f.captainPaid = true; f.stage = 3; sfx.fanfare();
              g.say('THE CAPTAIN TRIES ON THE HEADDRESS AND GRINS. "VERY WELL! FIRST TO THREE THROUGH THE RING. HIPS ONLY - NO HANDS!"'); g.save(); } });
        } else if (f.stage === 3) {
          push({ label: 'PLAY THE BALL GAME!', enabled: g.stamina >= 25, why: 'YOU ARE TOO TIRED TO PLAY. SLEEP FIRST.', fn: () => startBall(g) });
        } else push({ label: 'TALK TO THE CAPTAIN', fn: () => g.say('"THE STRANGER WHO BEAT ME! KEEP THAT BLADE SHARP, FRIEND."') });
        break;
      case 'O':
        if (f.stage < 4) push({ label: 'LOOK AT THE CALENDAR', fn: () => g.say('THE GREAT CALENDAR STONE. THE EARTHQUAKE HAS KNOCKED ITS RINGS CROOKED. THE ELDERS WATCH IT ANXIOUSLY.') });
        else if (!f.festival) {
          for (let r = 0; r < 3; r++) push({ label: 'TURN ' + L6.RINGS[r] + ' RING: ' + L6.GLYPHS[f.rings[r]], enabled: g.count('ROPE') > 0,
            why: 'THE STONE RINGS ARE FAR TOO HEAVY TO SHIFT BY HAND. LOOP A ROPE AROUND THEM AND HAUL.',
            fn: work(3, () => { f.rings[r] = (f.rings[r] + 1) % 4; sfx.chop(); g.shake = 0.15; g.say('YOU HAUL ON THE ROPE... GRIND! THE ' + L6.RINGS[r] + ' RING NOW SHOWS THE ' + L6.GLYPHS[f.rings[r]] + '.'); }) });
          if (isNoon(g)) push({ label: 'WATCH THE NOON SHADOW', fn: () => noonCheck(g) });
          else if (f.clock < 0.45) push({ label: 'WAIT UNTIL NOON', fn: () => { g.actions++; const dtt = (0.46 - f.clock) * L6.DAY_LEN; f.clock = 0.46; g.energy = Math.max(1, g.energy - dtt * 0.03); g.fade = 0.8; g.say('YOU SIT IN THE SHADE OF THE PYRAMID AND WATCH ITS SHADOW CREEP ACROSS THE STONE...'); } });
          else push({ label: 'WATCH THE SHADOW', enabled: false, why: 'NOON HAS PASSED. THE SHADOW ONLY FALLS ACROSS THE STONE AT MIDDAY - TRY TOMORROW.', fn: () => {} });
        }
        break;
      case 'U':
        if (!f.canoeFree) push({ label: 'CUT THE CANOE FREE', enabled: g.count('OBSIDIAN BLADE') > 0, why: 'IT IS TIED WITH KNOTTED VINE ROPE, SOAKED HARD AS WOOD. YOU NEED SOMETHING VERY SHARP.',
          fn: work(2, () => { f.canoeFree = true; sfx.chop(); g.say('THE OBSIDIAN BLADE SLICES THROUGH THE VINE. THE CANOE BOBS FREE!'); }) });
        else push({ label: 'PADDLE FOR THE COAST!', fn: () => g.startCanoe() });
        break;
      default: break;
    }
  }
  // crafting, anywhere
  if (g.count('HATCHET') && g.count('BRANCH') && g.count('STONE') && !g.count('DIGGING STICK') && (!f.intake || !f.canalClear))
    push({ label: 'MAKE A DIGGING STICK', fn: work(3, () => { g.give('BRANCH', -1); g.give('STONE', -1); g.give('DIGGING STICK'); sfx.chop(); g.say('YOU SHARPEN THE BRANCH AND LASH A STONE TIP TO IT. A DIGGING STICK!'); }) });
  if (g.count('HATCHET') && g.count('BRANCH') && f.stage >= 2 && !f.millFixed && !g.count('WOODEN PEG'))
    push({ label: 'CARVE A WOODEN PEG', fn: work(2, () => { g.give('BRANCH', -1); g.give('WOODEN PEG'); sfx.chop(); g.say('YOU WHITTLE A STOUT WOODEN PEG.'); }) });
  if (g.count('FULL JAR')) push({ label: 'DRINK FROM YOUR JAR', fn: () => { g.give('FULL JAR', -1); g.give('CLAY JAR'); g.drink(); } });
  const eat = (item, gain, msg) => { if (g.count(item)) push({ label: 'EAT ' + item, fn: () => { g.actions++; g.give(item, -1); g.feed(gain); sfx.eat(); g.say(msg); g.save(); } }); };
  eat('TAMALES', 35, 'SOFT, SPICY AND FILLING. DELICIOUS!');
  eat('PAPAYA', 14, 'SWEET AND JUICY.');
  eat('COOKED FISH', 40, 'A HOT MEAL! YOUR HEALTH SOARS.');
  eat('RAW FISH', 8, 'CHEWY AND COLD.');
  return acts;
}

function elders(g) {
  const f = g.flags;
  if (f.stage === 1) return '"A SPIRIT FROM THE MOUNTAIN? THEN SHOW US YOUR POWER. OUR CANALS ARE BLOCKED AND THE TERRACES ARE DYING. BRING THE WATER BACK TO ALL FOUR."';
  if (f.stage === 2) return '"THE MAIZE LIVES! YOU ARE WELCOME TO TRADE. EARN CACAO AT THE MILL, THE CISTERN, THE CACAO TREES AND THE COFFEE BUSHES. THE CAPTAIN WILL WANT A GIFT BEFORE HE PLAYS YOU."';
  if (f.stage === 3) return '"BEAT OUR CAPTAIN ON THE BALL COURT AND THE WHOLE VILLAGE WILL RESPECT YOU."';
  if (!f.festival) return '"THE EARTHQUAKE KNOCKED OUR CALENDAR CROOKED. SET ' + dateText(g) + ' - THAT IS THIS YEAR\'S FESTIVAL DAY. AT NOON THE PYRAMID\'S SHADOW WILL TELL US IF THE DAY HAS COME."';
  return '"THE FESTIVAL HAS BEGUN! TAKE OUR CANOE TO THE COAST, FRIEND. A TRADING BOAT WAITS THERE - BUT THE BALL TEAM MEANS TO RACE YOU!"';
}

function noonCheck(g) {
  const f = g.flags;
  g.actions++;
  const ok = f.rings.every((v, i) => v === ans6(g)[i]);
  if (!ok) {
    sfx.error();
    const wrong = f.rings.findIndex((v, i) => v !== ans6(g)[i]);
    g.say('THE SHADOW OF THE PYRAMID CREEPS ACROSS THE STONE... AND STOPS ON THE ' + L6.GLYPHS[f.rings[wrong]] + '. THE ELDERS SHAKE THEIR HEADS. NOT TODAY.');
    return;
  }
  f.festival = true; f.fireworks = 9; g.world[L6.CANOE.y][L6.CANOE.x] = 'U';
  sfx.fanfare(); g.shake = 0.5; g.flash = 0.2;
  g.say('AT THE STROKE OF NOON THE SHADOW SLICES THROUGH THE SUN, THE MOON AND THE JAGUAR. THE DRUMS BOOM - THE FESTIVAL OF THE SUN HAS BEGUN!');
  g.say('THE ELDERS GIFT YOU A DUGOUT CANOE. IT WAITS AT THE RIVER LANDING.');
  g.save();
}

export function hint6(g) {
  const f = g.flags, n = (i) => g.count(i);
  if (g.energy < 30) return 'YOUR HEALTH IS LOW. EAT - PAPAYAS GROW BY THE STREAM AND IN THE VILLAGE, AND THE MARKET SELLS TAMALES.';
  if (g.stamina < 32) return 'YOUR ENERGY IS LOW. SLEEP ON THE MAT IN THE GUEST HUT.';
  if (f.stage === 1) {
    if (!f.intake || !f.canalClear) {
      if (!n('DIGGING STICK')) return 'ROCKFALLS BLOCK THE CANAL. MAKE A DIGGING STICK FROM A BRANCH AND A STONE (YOU HAVE A HATCHET).';
      return !f.intake ? 'DIG OUT THE ROCKFALL AT THE CANAL INTAKE, BY THE STREAM.' : 'DIG OUT THE ROCKFALL HALFWAY DOWN THE MAIN CANAL.';
    }
    const brokenDry = [0, 1, 2, 3].find(i => f.broken[i]);
    if (brokenDry !== undefined) return 'TERRACE ' + (brokenDry + 1) + "'S WALL IS BURST. REBUILD IT WITH 2 STONES FROM THE EAST PATH.";
    const next = [0, 1, 2, 3].find(i => !f.soaked[i]);
    return 'SET THE SLUICE GATE BY TERRACE ' + (next + 1) + ' TO SEND WATER IN. THE GATES ABOVE IT MUST SEND WATER DOWN. TURN IT BACK ONCE IT IS SOAKED!';
  }
  if (f.stage === 2) {
    if (n('HEADDRESS')) return 'OFFER THE HEADDRESS TO THE BALL-GAME CAPTAIN.';
    if (!f.millFixed) return 'EARN CACAO BEANS. THE MILL NEEDS A NEW WOODEN PEG - CARVE ONE FROM A BRANCH. THE CACAO TREES AND THE CISTERN PAY TOO.';
    if (!g.wheel) return 'SET ALL FOUR GATES TO SEND WATER DOWN THE CANAL - THE WHEEL MUST TURN FOR THE MILL TO WORK.';
    return 'EARN CACAO BEANS AND BUY THE QUETZAL HEADDRESS FROM THE WEAVER. COFFEE BY THE GUEST HUT IS EASY WORK: PICK IT INTO THE BASKET AND SELL IT AT THE FOOD STALL.';
  }
  if (f.stage === 3) return 'PLAY THE BALL GAME. TAP HIT JUST AS THE BALL REACHES YOUR HIP - THE MARKER IN THE GREEN ZONE SENDS IT THROUGH THE RING.';
  if (!f.festival) {
    if (!n('ROPE')) return 'THE CALENDAR RINGS ARE TOO HEAVY TO TURN BY HAND. BUY ROPE FROM THE POTTER.';
    if (!f.heardDate) return 'ASK THE ELDERS WHAT DAY THE FESTIVAL FALLS ON THIS YEAR.';
    return 'SET ' + dateText(g) + '. THEN WATCH THE SHADOW AT NOON.';
  }
  if (!f.canoeFree) return 'CUT THE CANOE FREE AT THE RIVER LANDING WITH YOUR OBSIDIAN BLADE.';
  return 'PADDLE FOR THE COAST - AND BEAT THE BALL TEAM TO THE SEA!';
}

// ---------------------------------------------------------------- the ball game
export function startBall(g) {
  g.ball = { you: 0, them: 0, phase: 'serve', t: 0, mark: 0, res: null, speed: 1.25, msgT: 0 };
  g.say('THE CROWD ROARS. THE HEAVY RUBBER BALL COMES BOUNCING YOUR WAY... TAP HIT AS IT REACHES YOUR HIP!');
  g.setMode('ballgame');
}

const SWEET = 0.8;
function zone(bl) { return 0.07 - bl.you * 0.012; }

export function hitBall(g) {
  const bl = g.ball;
  if (bl.phase !== 'approach' || bl.res) return;
  g.tire(2);
  const d = Math.abs(bl.mark - SWEET), z = zone(bl);
  bl.res = d < z ? 'ring' : d < z + 0.13 ? 'wall' : 'miss';
  bl.hitAt = bl.mark;
  bl.phase = 'shot'; bl.t = 0;
  if (bl.res === 'ring') sfx.fanfare(); else if (bl.res === 'wall') sfx.chop(); else sfx.error();
}

export function updateBall(g, dt) {
  const bl = g.ball;
  bl.t += dt;
  if (bl.phase === 'serve' && bl.t > 1.0) { bl.phase = 'approach'; bl.t = 0; bl.res = null; }
  else if (bl.phase === 'approach') {
    bl.mark = bl.t / bl.speed;
    if (bl.mark >= 1.02) { bl.res = 'miss'; bl.hitAt = 1; bl.phase = 'shot'; bl.t = 0; sfx.error(); }
  } else if (bl.phase === 'shot' && bl.t > 1.1) {
    if (bl.res === 'ring') { bl.you++; g.shake = 0.3; g.say(['THROUGH THE RING! THE CROWD GOES WILD!', 'ANOTHER ONE! STRAIGHT THROUGH THE STONE RING!', 'GOAL!'][bl.you - 1] || 'GOAL!'); bl.phase = 'point'; }
    else if (bl.res === 'miss') { bl.them++; g.say('YOU MISS - THE BALL THUDS PAST YOU. A POINT TO THE CAPTAIN.'); bl.phase = 'point'; }
    else { g.say('THE BALL SMACKS THE WALL AND BOUNCES BACK TO THE CAPTAIN...'); bl.phase = 'rival'; }
    bl.t = 0;
  } else if (bl.phase === 'rival' && bl.t > 1.2) {
    if (Math.random() < 0.4) { bl.them++; bl.rivalGoal = true; g.say('THE CAPTAIN FLICKS IT UP OFF HIS HIP... THROUGH THE RING! A POINT TO HIM.'); bl.phase = 'point'; }
    else { bl.rivalGoal = false; g.say('THE CAPTAIN RETURNS IT. HERE IT COMES AGAIN!'); bl.phase = 'approach'; bl.res = null; }
    bl.t = 0;
  } else if (bl.phase === 'point' && bl.t > 1.4) {
    if (bl.you >= 3 || bl.them >= 3) { endBall(g, bl.you >= 3); return; }
    bl.speed = Math.max(0.8, 1.25 - bl.you * 0.12);
    bl.phase = 'serve'; bl.t = 0; bl.res = null; bl.rivalGoal = false;
  }
}

function endBall(g, won) {
  const f = g.flags;
  g.ball = null;
  g.setMode('play');
  if (won) {
    f.stage = 4; f.blade = true; g.give('OBSIDIAN BLADE'); sfx.fanfare();
    g.say('YOU WIN! THE CAPTAIN BOWS AND HANDS YOU HIS OBSIDIAN BLADE, RAZOR-SHARP. THE ELDERS WANT TO SPEAK WITH YOU.');
  } else {
    g.say('THE CAPTAIN WINS THIS TIME. BRUISED AND EXHAUSTED, YOU LIMP BACK TO THE GUEST HUT...');
    g.player = g.makePlayer('world', L6.HUT.x, L6.HUT.y);
    g.rest();
    g.say('"AGAIN TOMORROW, STRANGER?" CALLS THE CAPTAIN.');
  }
  g.save();
}

export function renderBall(g) {
  const b = g.b, bl = g.ball, VY = 0, W = 320, VH = 320;
  g.statusBar();
  b.save();
  b.beginPath(); b.rect(0, VY, W, VH); b.clip();
  b.translate(g.shake > 0 ? Math.round((Math.random() - 0.5) * 5) : 0, VY);
  const f = (c, x, y, w, h) => { b.fillStyle = PAL[c]; b.fillRect(Math.round(x), Math.round(y), w, h); };
  // sky, jungle, the court seen side-on: sloped walls and the stone ring
  f(C.cyan, 0, 0, W, 120);
  for (let x = 0; x < W; x += 8) f(hash(x, 1, 41) < 0.5 ? C.green : C.lgreen, x, 96 + hash(x, 2, 42) * 10, 8, 30);
  for (let x = 0; x < W; x += 2) for (let y = 120; y < 200; y += 4) if (hash(x >> 1, y, 43) < 0.25) f(C.lgrey, x, y, 2, 2);
  f(C.grey, 0, 120, W, 80);
  for (let y = 120; y < 200; y += 8) for (let x = ((y >> 3) % 2) * 8; x < W; x += 16) f(C.dgrey, x, y, 2, 8);
  for (let y = 124; y < 200; y += 8) f(C.dgrey, 0, y, W, 1);
  // the ring
  const rx = 160, ry = 136;
  for (let a = 0; a < 24; a++) { const an = (a / 24) * Math.PI * 2; f(C.lgrey, rx + Math.cos(an) * 12 - 2, ry + Math.sin(an) * 12 - 2, 4, 4); }
  f(C.black, rx - 6, ry - 8, 12, 16);
  // crowd along the top of the wall
  for (let k = 0; k < 20; k++) {
    const x = 6 + k * 16, jump = (Math.floor(g.time * 4 + k) % 3 === 0) ? 2 : 0;
    f([C.red, C.yellow, C.white, C.orange][k % 4], x, 112 - jump, 8, 8); f(C.lred, x + 2, 106 - jump, 4, 5); f(C.black, x + 2, 104 - jump, 4, 2);
  }
  // sloped side walls and the floor
  f(C.lgrey, 0, 200, W, 40); for (let x = 0; x < W; x += 2) if (hash(x, 9, 53) < 0.2) f(C.grey, x, 200 + hash(x, 3, 54) * 38, 2, 2);
  for (let y = 0; y < 40; y += 2) { f(C.grey, 0, 200 + y, 30 - y * 0.6, 2); f(C.grey, W - 30 + y * 0.6, 200 + y, 30, 2); }
  f(C.orange, 0, 240, W, 80);
  for (let y = 244; y < 320; y += 6) for (let x = (y % 12) ? 0 : 8; x < W; x += 16) f(C.brown, x, y, 10, 1);
  // the players
  const px = 236, rx2 = 70, fy = 232;
  b.drawImage(sprite(bl && bl.phase === 'shot' && bl.t < 0.3 ? 'heroSide2L' : 'heroSide1L'), px - 8, fy - 8);
  drawVillager(b, rx2 - 8, fy - 8, 2, g.time);
  f(C.yellow, rx2 - 6, fy - 12, 12, 3); f(C.lgreen, rx2 - 2, fy - 18, 4, 6);
  // the ball
  let bx = rx2 + 10, by = fy;
  if (bl) {
    if (bl.phase === 'approach') { const k = Math.min(1, bl.mark / SWEET); bx = rx2 + 10 + (px - 10 - rx2 - 10) * k; by = fy + 4 - Math.abs(Math.sin(k * Math.PI * 2.5)) * 40 * (1 - k * 0.4); if (bl.mark > SWEET) { bx = px - 10 + (bl.mark - SWEET) * 80; by = fy + 4; } }
    else if (bl.phase === 'shot') {
      const k = Math.min(1, bl.t / 1.0);
      const sx = px - 10, sy = fy + 2;
      if (bl.res === 'ring') { bx = sx + (rx - sx) * k; by = sy + (ry - sy) * k - Math.sin(k * Math.PI) * 40; if (k >= 1) { bx = rx - 20; by = ry + 20; } }
      else if (bl.res === 'wall') { bx = sx + (rx + 30 - sx) * k; by = sy + (ry + 40 - sy) * k - Math.sin(k * Math.PI) * 30; }
      else { bx = sx + 40 * k; by = sy + 6; }
    } else if (bl.phase === 'rival') { const k = Math.min(1, bl.t / 1.2); bx = rx + 30 + (rx2 + 12 - rx - 30) * k; by = ry + 40 + (fy - ry - 40) * k - Math.sin(k * Math.PI) * 20; }
    else if (bl.phase === 'point' && bl.rivalGoal) { const k = Math.min(1, bl.t / 0.8); bx = rx2 + 12 + (rx - rx2 - 12) * k; by = fy + (ry - fy) * k - Math.sin(k * Math.PI) * 30; }
  }
  f(C.black, bx - 4, by - 4, 8, 8); f(C.dgrey, bx - 2, by - 3, 3, 2);
  b.restore();
  g.messagePanel();
  // score and timing bar
  const y = g.INV_Y, X = g.PX;
  drawText(b, 'YOU ' + (bl ? bl.you : 0) + ' - ' + (bl ? bl.them : 0) + ' CAPTAIN', X + 4, y, PAL[C.white], 2);
  if (bl) {
    const bx0 = X + 4, bw = 312, by0 = g.BTN_Y + 4;
    f(C.dgrey, bx0, by0, bw, 12);
    const z = zone(bl);
    f(C.yellow, bx0 + (SWEET - z - 0.13) * bw, by0 + 2, (z * 2 + 0.26) * bw, 8);
    f(C.lgreen, bx0 + (SWEET - z) * bw, by0 + 2, z * 2 * bw, 8);
    const m = bl.phase === 'approach' ? bl.mark : bl.phase === 'shot' ? bl.hitAt : 0;
    f(C.white, bx0 + Math.min(1, m) * bw - 1, by0 - 2, 3, 16);
  }
  const Y0 = g.BTN_Y + 24, h = Math.max(56, g.H - Y0 - 8);
  g.buttons.push({ label: 'HIT', x: X + 4, y: Y0, w: 312, h, fn: () => hitBall(g) });
  const pressed = g.pressedT > 0 && g.pressed === 'HIT';
  f(pressed ? C.lblue : C.blue, X + 4, Y0, 312, h);
  f(C.lblue, X + 4, Y0, 312, 2); f(C.lblue, X + 4, Y0 + h - 2, 312, 2); f(C.lblue, X + 4, Y0, 2, h); f(C.lblue, X + 314, Y0, 2, h);
  const lbl = 'HIT WITH YOUR HIP!';
  drawText(b, lbl, X + 4 + Math.floor((312 - lbl.length * 12) / 2), Y0 + Math.floor(h / 2) - 7, PAL[pressed ? C.blue : C.white], 2);
}

// ---------------------------------------------------------------- drawing
export function drawVillager(b, x, y, v, t) {
  const f = (c, xx, yy, w, h) => { b.fillStyle = PAL[c]; b.fillRect(x + xx, y + yy, w, h); };
  const bob = Math.floor(t * 2 + v) % 2;
  const cloth = [C.white, C.yellow, C.red, C.orange, C.lblue][v % 5];
  f(C.black, 5, 1 + bob, 6, 3);            // hair
  f(C.lred, 5, 3 + bob, 6, 4);             // face
  f(C.black, 6, 4 + bob, 1, 1); f(C.black, 9, 4 + bob, 1, 1);
  f(cloth, 4, 7 + bob, 8, 6);              // tunic
  f([C.red, C.green, C.blue, C.purple, C.orange][(v + 2) % 5], 4, 9 + bob, 8, 1);
  f(C.lred, 2, 8 + bob, 2, 4); f(C.lred, 12, 8 + bob, 2, 4);
  f(C.lred, 5, 13, 2, 3); f(C.lred, 9, 13, 2, 3);
}

function glyph(b, gi, x, y) {
  const f = (c, xx, yy, w, h) => { b.fillStyle = PAL[c]; b.fillRect(x + xx, y + yy, w, h); };
  if (gi === 0) { f(C.yellow, 1, 1, 2, 2); f(C.yellow, 0, 1, 1, 2); f(C.yellow, 3, 1, 1, 2); f(C.yellow, 1, 0, 2, 1); f(C.yellow, 1, 3, 2, 1); }
  else if (gi === 1) { f(C.white, 1, 0, 2, 1); f(C.white, 0, 1, 1, 2); f(C.white, 1, 3, 2, 1); }
  else if (gi === 2) { f(C.lgreen, 0, 0, 4, 1); f(C.lgreen, 0, 1, 1, 1); f(C.lgreen, 0, 2, 3, 1); f(C.lgreen, 3, 3, 1, 1); f(C.lgreen, 0, 3, 3, 1); }
  else { f(C.orange, 0, 0, 4, 4); f(C.black, 1, 1, 1, 1); f(C.black, 2, 2, 1, 1); }
}

function terraceOf(wy) { return L6.TERRACE_ROWS.indexOf(wy); }

export function drawTile6(g, t, wx, wy, x, y, wf) {
  const b = g.b, fl = g.flags;
  const G = (type) => b.drawImage(groundTile(type, wx, wy, wf), x, y);
  const S = (name, dx = 0, dy = 0) => b.drawImage(sprite(name), x + dx, y + dy);
  const f = (c, xx, yy, w, h) => { b.fillStyle = PAL[c]; b.fillRect(x + xx, y + yy, w, h); };
  const wet = g.wet && g.wet.has(wx + ',' + wy);
  const CAN = 'cGk=W~';
  const canal = () => {
    G('grass');
    const at = (dx, dy) => CAN.includes((g.world[wy + dy] || [])[wx + dx] || '#') || ((g.world[wy + dy] || [])[wx + dx] === 'y' && dx === 1);
    const l = at(-1, 0) ? 0 : 3, r = at(1, 0) ? 16 : 13, u = at(0, -1) ? 0 : 3, d = at(0, 1) ? 16 : 13;
    f(C.brown, l, 3, r - l, 10); f(C.brown, 3, u, 10, d - u);
    if (wet) {
      f(C.blue, l, 4, r - l, 8); f(C.blue, 4, u, 8, d - u);
      const o = Math.floor(g.time * 8 + wx * 3 + wy * 5) % 8;
      f(C.lblue, 4 + o, 6, 2, 1); f(C.lblue, 6, 4 + ((o + 3) % 8), 1, 2);
    } else { f(C.orange, 5, 6, 3, 1); f(C.orange, 9, 9, 2, 1); }
  };
  switch (t) {
    case '#': G('grass'); S(hash(wx, wy, 44) < 0.3 ? 'palm' : 'tree'); break;
    case '.': G('grass'); break;
    case ',': G('tall'); break;
    case ':': G('sand'); break;
    case '~': G('w'); break;
    case 'c': canal(); break;
    case '=': canal(); f(C.orange, 0, 4, 16, 8); for (let k = 0; k < 16; k += 4) f(C.brown, k, 4, 1, 8); break;
    case 'k': canal(); S('rock', 0, -2); b.drawImage(sprite('rock'), x + 4, y + 1); break;
    case 'G': {
      canal();
      const i = (wy - 2) / 2, toTerrace = fl.gates[i];
      f(C.brown, 1, 0, 2, 16); f(C.brown, 13, 0, 2, 16);
      if (toTerrace) { f(C.orange, 2, 10, 12, 4); f(C.yellow, 2, 10, 12, 1); f(C.lgreen, 13, 5, 3, 3); }
      else { f(C.orange, 11, 2, 4, 12); f(C.yellow, 11, 2, 1, 12); }
      break;
    }
    case 'y': {
      const i = terraceOf(wy), green = fl.soaked[i] && !fl.broken[i];
      f(green ? C.brown : C.orange, 0, 0, 16, 16);
      for (let k = 0; k < 16; k += 4) f(green ? C.black : C.brown, k + 1, 0, 1, 16);
      if (!green && fl.soak[i] > 0) { const wl = Math.min(1, fl.soak[i] / L6.SOAK); f(C.brown, 0, 16 - wl * 16, 16, wl * 16); }
      for (let k = 0; k < 4; k++) {
        const sx = k * 4 + 2, sway = green ? Math.round(Math.sin(g.time * 2 + wx + k)) : 0;
        if (green) { f(C.green, sx + sway, 2, 1, 12); f(C.lgreen, sx - 1 + sway, 4, 1, 3); f(C.lgreen, sx + 1 + sway, 7, 1, 3); if ((wx + k) % 3 === 0) f(C.yellow, sx + 1 + sway, 5, 1, 3); }
        else { f(C.yellow, sx, 8, 1, 6); f(C.brown, sx - 1, 9, 1, 2); f(C.brown, sx + 1, 11, 1, 2); }
      }
      break;
    }
    case 'w': G('cliff'); break;
    case 'x': {
      G('cliff'); f(C.brown, 3, 0, 10, 16); S('rock', 0, 2);
      if (g.wet && L6.TERRACE_ROWS.indexOf(wy - 1) >= 0 && g.wet.has('10,' + (wy - 1))) { const o = Math.floor(g.time * 10) % 4; f(C.lblue, 6, o * 4, 2, 3); f(C.blue, 8, (o * 4 + 6) % 16, 2, 3); }
      break;
    }
    case 'W': {
      G('grass'); f(C.blue, 0, 10, 16, 6);
      const turning = g.wheel, a0 = turning ? g.time * 3 : 0.3;
      b.fillStyle = PAL[C.brown];
      for (let k = 0; k < 8; k++) { const an = a0 + (k * Math.PI) / 4; for (let s = 0; s < 7; s += 1) b.fillRect(Math.round(x + 8 + Math.cos(an) * s - 1), Math.round(y + 8 + Math.sin(an) * s - 1), 2, 2); }
      f(C.orange, 7, 7, 2, 2);
      if (turning) { const o = Math.floor(g.time * 10) % 2; f(C.white, 2 + o * 2, 12, 2, 1); f(C.white, 10 - o * 2, 13, 2, 1); }
      break;
    }
    case 'm': {
      G('sand');
      f(C.dgrey, 2, 4, 12, 10); f(C.grey, 3, 5, 10, 8); f(C.lgrey, 4, 6, 8, 2);
      if (fl.millFixed) { f(C.brown, 7, 2, 2, 12); if (g.wheel) { const o = Math.floor(g.time * 6) % 4; f(C.white, 4 + o * 2, 10, 2, 2); } }
      else { f(C.brown, 12, 1, 2, 6); f(C.black, 6, 7, 4, 1); }
      break;
    }
    case 'K': {
      G('grass'); S('tree');
      if (!fl.picked.some(([a, c]) => a === wx && c === wy)) { f(C.orange, 4, 6, 3, 4); f(C.yellow, 10, 4, 3, 4); f(C.orange, 8, 9, 3, 3); }
      break;
    }
    case 'Y': {
      G('grass');
      f(C.brown, 1, 12, 14, 4); f(C.orange, 3, 13, 10, 1);
      f(C.black, 3, 1, 10, 1); f(C.black, 1, 3, 1, 9); f(C.black, 14, 3, 1, 9); f(C.black, 2, 2, 1, 1); f(C.black, 13, 2, 1, 1); f(C.black, 2, 12, 12, 1);
      f(C.green, 2, 2, 12, 10); f(C.lgreen, 3, 3, 4, 2); f(C.lgreen, 9, 5, 4, 2); f(C.lgreen, 4, 8, 3, 2); f(C.brown, 7, 12, 2, 3);
      const ci = L6.COFFEE.findIndex(([a, c]) => a === wx && c === wy), ripe = fl.coffee ? fl.coffee[ci] : 3;
      const spots = [[4, 5], [10, 3], [8, 8]];
      for (let k = 0; k < ripe; k++) { f(C.red, spots[k][0], spots[k][1], 3, 3); f(C.lred, spots[k][0], spots[k][1], 1, 1); f(C.red, spots[k][0] + 3, spots[k][1] + 1, 2, 2); }
      break;
    }
    case 'u': G('sand'); S('basket'); break;
    case 'f': {
      G('grass'); S('palm');
      if (!fl.fruit.some(([a, c]) => a === wx && c === wy)) { f(C.orange, 6, 5, 3, 3); f(C.yellow, 9, 6, 2, 3); }
      break;
    }
    case 'b': G('grass'); f(C.brown, 2, 9, 12, 2); f(C.orange, 3, 9, 10, 1); f(C.brown, 9, 6, 2, 3); break;
    case 'r': G('grass'); S('rock'); break;
    case 'H': {
      G('grass');
      f(C.yellow, 0, 0, 16, 16);
      for (let yy = 1; yy < 16; yy += 3) for (let xx = (yy % 2) * 2; xx < 16; xx += 4) f(C.orange, xx, yy, 2, 2);
      f(C.brown, 0, 15, 16, 1);
      break;
    }
    case 'z': G('tfloor'); S('bedroll'); if (g.count && g.count('BLANKET')) { f(C.red, 3, 6, 10, 4); f(C.yellow, 3, 7, 10, 1); } break;
    case 'p': case 'B': G('tfloor'); break;
    case 'V': {
      G('tfloor');
      f(C.lgrey, 1, 2, 14, 13); f(C.grey, 2, 3, 12, 11); f(C.blue, 3, 4, 10, 9);
      const o = Math.floor(g.time * 3) % 3; f(C.lblue, 4 + o * 2, 6, 3, 1);
      break;
    }
    case '1': case '2': case '3': {
      G('tfloor');
      const awn = [[C.red, C.yellow], [C.lgreen, C.white], [C.orange, C.brown]][Number(t) - 1];
      for (let k = 0; k < 16; k += 4) { f(awn[0], k, 0, 2, 4); f(awn[1], k + 2, 0, 2, 4); }
      f(C.brown, 0, 4, 1, 8); f(C.brown, 15, 4, 1, 8);
      drawVillager(b, x, y + 1, Number(t) + 2, g.time);
      f(C.brown, 0, 12, 16, 4);
      if (t === '1') { f(C.yellow, 2, 11, 3, 2); f(C.lgreen, 6, 11, 3, 2); f(C.orange, 10, 11, 3, 2); }
      if (t === '2') { f(C.red, 1, 11, 5, 2); f(C.yellow, 1, 12, 5, 1); f(C.green, 10, 10, 4, 3); }
      if (t === '3') { f(C.orange, 2, 10, 3, 3); f(C.brown, 7, 10, 3, 3); f(C.yellow, 11, 11, 3, 2); }
      break;
    }
    case 'E': G('tfloor'); drawVillager(b, x - 3, y, 0, g.time * 0.5); drawVillager(b, x + 4, y + 1, 4, g.time * 0.5); f(C.white, 2, 0, 4, 1); break;
    case 'P': {
      G('tfloor'); drawVillager(b, x, y, 2, g.time);
      if (!fl.captainPaid) f(C.yellow, 4, 0, 8, 2); else { f(C.lgreen, 4, -4, 2, 5); f(C.green, 7, -6, 2, 7); f(C.lgreen, 10, -4, 2, 5); f(C.yellow, 4, 0, 8, 2); }
      break;
    }
    case 'Q': G('cliff'); break;
    case 'R': G('cliff'); f(C.lgrey, 3, 3, 10, 10); f(C.black, 6, 6, 4, 4); break;
    case '^': {
      // the stepped pyramid, with a stair up the middle and a shrine on top
      G('twall');
      const top = wy === 13, mid = wx === 21;
      if (mid) { f(C.orange, 3, 0, 10, 16); for (let k = 1; k < 16; k += 3) f(C.brown, 3, k, 10, 1); }
      if (top && mid) { f(C.white, 2, 0, 12, 6); f(C.red, 2, 0, 12, 2); f(C.black, 6, 3, 4, 3); }
      if (top && !mid) f(C.yellow, 0, 0, 16, 1);
      break;
    }
    case 'O': {
      G('tfloor');
      f(C.dgrey, 0, 0, 16, 16); f(C.grey, 1, 1, 14, 14); f(C.lgrey, 3, 3, 10, 10); f(C.grey, 5, 5, 6, 6);
      glyph(b, fl.rings[0], x + 1, y + 6); glyph(b, fl.rings[1], x + 4, y + 1); glyph(b, fl.rings[2], x + 6, y + 6);
      break;
    }
    case 'L': G('w'); S('dock'); break;
    case 'U': {
      G('w');
      const bob = Math.round(Math.sin(g.time * 3));
      f(C.brown, 1, 6 + bob, 14, 5); f(C.orange, 2, 6 + bob, 12, 2); f(C.black, 3, 8 + bob, 10, 1);
      if (!fl.canoeFree) f(C.green, 0, 7 + bob, 2, 1);
      f(C.orange, 6, 3 + bob, 1, 8);
      break;
    }
    default: G('grass');
  }
}

// daylight, the noon shadow and the festival fireworks
export function drawExtras6(g) {
  const b = g.b, f = g.flags, H = g.world.length, Wd = g.world[0].length;
  // the pyramid's shadow swings across the plaza as the sun moves
  const c = f.clock, ang = (c - 0.5) * Math.PI * 1.2;
  const sx = 19 * TILE, sy = 15 * TILE + 8, len = 34 + Math.abs(c - 0.5) * 80;
  b.fillStyle = PAL[C.black]; b.globalAlpha = 0.35;
  for (let s = 0; s < len; s += 2) b.fillRect(Math.round(sx - Math.cos(ang) * s), Math.round(sy - Math.sin(ang) * s * 0.6) - 6, 2, 12);
  b.globalAlpha = 1;
  // dusk
  if (c > 0.8) {
    const k = Math.min(1, (c - 0.8) / 0.15);
    b.fillStyle = PAL[C.blue]; b.globalAlpha = 0.18 + k * 0.32; b.fillRect(0, 0, Wd * TILE, H * TILE); b.globalAlpha = 1;
  }
  // fireworks over the plaza once the festival starts
  if (f.festival) {
    const n = f.fireworks > 0 ? 6 : 2;
    for (let k = 0; k < n; k++) {
      const cyc = (g.time * 0.7 + k * 0.37) % 1, cx = (8 + hash(k, Math.floor(g.time * 0.7 + k * 0.37), 45) * 10) * TILE, cy = (13 + hash(k, Math.floor(g.time * 0.7 + k * 0.37), 46) * 4) * TILE;
      const col = [C.yellow, C.lred, C.lgreen, C.white, C.cyan, C.orange][k % 6];
      b.fillStyle = PAL[col];
      if (cyc < 0.3) b.fillRect(Math.round(cx), Math.round(cy + (0.3 - cyc) * 120), 2, 4);
      else { const r = (cyc - 0.3) * 40; for (let a = 0; a < 12; a++) { const an = (a / 12) * Math.PI * 2; b.fillRect(Math.round(cx + Math.cos(an) * r), Math.round(cy + Math.sin(an) * r + (cyc - 0.3) * 10), 2, 2); } }
    }
  }
  const done = [0, 1, 2, 3].filter(i => terraceDone(f, i)).length;
  g.rightCaption = f.stage === 1 ? { txt: 'TERRACES: ' + done + '/4', col: done ? C.yellow : C.lgrey }
    : { txt: (g.count('CACAO BEANS') || 0) + ' BEANS  ' + timeName(c), col: isNoon(g) ? C.yellow : C.lgrey };
}

// ---------------------------------------------------------------- cutscenes
// out of the boulder tunnel, tumbling down to the terraces; faces peep out of the maize
export function drawVillageScene(g, t) {
  const b = g.b, W = 320, VH = 320;
  const f = (c, x, y, w, h) => { b.fillStyle = PAL[c]; b.fillRect(Math.round(x), Math.round(y), w, h); };
  const sm = (a, z) => { const k = Math.max(0, Math.min(1, (t - a) / (z - a))); return k * k * (3 - 2 * k); };
  f(C.cyan, 0, 0, W, VH);
  for (let k = 0; k < 3; k++) { const x = (k * 120 + g.time * 5) % (W + 60) - 60; f(C.white, x, 24 + k * 16, 40, 6); f(C.white, x + 8, 18 + k * 16, 22, 6); }
  // the volcano behind, still smoking
  for (let y = 40; y < 150; y += 2) { const half = 10 + (y - 40) * 0.8; f(y < 70 ? C.dgrey : C.brown, 60 - half, y, half * 2, 2); }
  for (let k = 0; k < 5; k++) { const a = (g.time * 0.5 + k / 5) % 1; f(C.grey, 54 + a * 20 + Math.sin(k + g.time) * 4, 34 - a * 40, 8 + a * 10, 6); }
  // the hillside
  for (let y = 120; y < VH; y += 2) { const edge = 120 + (y - 120) * 0.2; f(C.green, 0, y, W, 2); if (y < 150) f(C.cyan, edge + 120, y, W, 2); }
  for (let y = 120; y < VH; y += 6) for (let x = (y % 12) * 2; x < W; x += 24) if (hash(x, y, 47) < 0.4) f(C.lgreen, x, y, 2, 2);
  // the tunnel mouth in a rock face, dust still pouring out
  f(C.dgrey, 0, 110, 70, 60); f(C.grey, 4, 114, 62, 52); f(C.black, 20, 130, 30, 36); f(C.black, 24, 126, 22, 4);
  if (t < 3) for (let k = 0; k < 10; k++) { const a = (g.time * 2 + k / 10) % 1; f(C.lgrey, 40 + a * 60, 150 - a * 30 + hash(k, 3, 48) * 20, 4, 4); }
  // distant village roofs and the pyramid
  for (let k = 0; k < 4; k++) b.drawImage(sprite('hut'), 200 + k * 26, 140 + (k % 2) * 6);
  for (let s = 0; s < 5; s++) f(s % 2 ? C.orange : C.brown, 270 - s * 6 + 24, 100 + s * 8, 30 - (4 - s) * 0 + (4 - s) * 0 + 12 + s * 12 - 12, 8);
  // maize terraces
  for (let row = 0; row < 3; row++) {
    const ty = 220 + row * 34;
    f(C.cliff || C.grey, 100, ty + 24, W - 100, 4);
    for (let x = 110; x < W - 6; x += 8) { f(C.green, x, ty, 2, 22); f(C.lgreen, x - 2, ty + 6, 2, 4); f(C.yellow, x + 2, ty + 10, 2, 4); }
  }
  // you tumble out and roll down the slope
  const roll = sm(0.4, 3.0);
  const hx = 40 + roll * 120, hy = 150 + roll * 80 - Math.abs(Math.sin(roll * Math.PI * 3)) * 18 * (1 - roll);
  if (t < 3.0) {
    b.save(); b.translate(hx, hy); b.rotate(roll * Math.PI * 6); b.drawImage(sprite('heroDown1'), -8, -8); b.restore();
  } else b.drawImage(sprite(t > 5.2 ? 'heroDown2' : 'heroDown1'), Math.round(hx - 8), Math.round(hy - 8));
  // faces peep out of the maize, one by one
  const faces = [[150, 214], [190, 248], [230, 214], [270, 248], [210, 282]];
  faces.forEach(([fx, fy], i) => {
    const up = sm(3.4 + i * 0.35, 3.8 + i * 0.35);
    if (up <= 0) return;
    const yy = fy - up * 10;
    f(C.black, fx, yy, 8, 3); f(C.lred, fx, yy + 3, 8, 6); f(C.black, fx + 2, yy + 5, 1, 1); f(C.black, fx + 5, yy + 5, 1, 1);
    for (let x = fx - 4; x < fx + 12; x += 4) f(C.green, x, fy + 2, 2, 10);
  });
}

// the trading boat sails away as fireworks burst over the village
export function drawTraderScene(g, t, drawShip) {
  const b = g.b, W = 320, VH = 320, seaY = 190;
  const f = (c, x, y, w, h) => { b.fillStyle = PAL[c]; b.fillRect(Math.round(x), Math.round(y), w, h); };
  const sm = (a, z) => { const k = Math.max(0, Math.min(1, (t - a) / (z - a))); return k * k * (3 - 2 * k); };
  // an evening sky in bands
  const bands = [C.blue, C.purple, C.lblue, C.lred, C.orange, C.yellow];
  for (let i = 0; i < bands.length; i++) f(bands[i], 0, i * (seaY / bands.length), W, seaY / bands.length + 1);
  f(C.yellow, 250, seaY - 18, 30, 18); f(C.white, 258, seaY - 14, 14, 10);
  // the coast and the village behind, with the pyramid
  f(C.green, 0, seaY - 40, 130, 40); for (let x = 0; x < 130; x += 10) f(C.lgreen, x, seaY - 44 + hash(x, 1, 49) * 6, 8, 6);
  for (let s = 0; s < 5; s++) f(s % 2 ? C.orange : C.brown, 40 + s * 5, seaY - 80 + s * 8, 50 - s * 10 + s * 20 - s * 10, 8);
  b.drawImage(sprite('hut'), 10, seaY - 52); b.drawImage(sprite('hut'), 96, seaY - 50);
  f(C.blue, 0, seaY, W, VH - seaY);
  for (let y = seaY + 2; y < VH; y += 4) { const x = Math.floor((hash(y, 2, 50) * W + g.time * 14) % W); f(C.lblue, x, y, 10, 2); f(C.orange, (x + 120) % W, y, 4, 2); }
  // the boat sails out towards the sunset
  const sail = sm(0.5, 7.5);
  drawShip(Math.round(120 + sail * 150), Math.round(seaY - 22 - sail * 6), true);
  // fireworks
  for (let k = 0; k < 6; k++) {
    const cyc = (g.time * 0.6 + k * 0.29) % 1, seed = Math.floor(g.time * 0.6 + k * 0.29);
    const cx = 20 + hash(k, seed, 51) * 140, cy = 30 + hash(k, seed, 52) * 70;
    b.fillStyle = PAL[[C.yellow, C.lred, C.lgreen, C.white, C.cyan, C.orange][k]];
    if (cyc < 0.25) b.fillRect(Math.round(cx), Math.round(cy + (0.25 - cyc) * 300), 2, 4);
    else { const r = (cyc - 0.25) * 36; for (let a = 0; a < 14; a++) { const an = (a / 14) * Math.PI * 2; b.fillRect(Math.round(cx + Math.cos(an) * r), Math.round(cy + Math.sin(an) * r + (cyc - 0.25) * 12), 2, 2); } }
  }
}
