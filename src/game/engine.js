import { PAL, C } from './palette.js';
import { drawText, wrap, CHAR_W } from './font.js';
import { initArt, sprite, groundTile, hash, TILE } from './art.js';
import {
  buildWorld, SW, SH, START, CAVE_INSIDE, CAVE_OUTSIDE, DEAD_TREE,
  BRIDGE_ROW, BRIDGE_X0, BRIDGE_X1, CROSSING_ROW, CROSSING_X0, CROSSING_X1, LAUNCH_SHORE, walkable, CAVE_TILES, NAMES,
} from './map.js';
import { unlockAudio, sfx, playMusic, stopMusic, setMuted, isMuted, suspendAudio, resumeAudio } from './audio.js';

const W = 320;
const VIEW_Y = 16, VIEW_H = SH * TILE; // 176
const SAVE_KEY = 'driftwood-river-v5';
const MAX_LIVES = 3;
const DRINK_MAX = 6;          // energy from the first drink
const DRINK_STEPS = [6, 4, 2, 1, 0];
const DRINK_RESET = 40;
const DROWN_CHANCE = 0.3;
const TIRED_LIMIT = 20;       // below this ENERGY, heavy work is impossible
const TIRED_WARN = 32;        // warn the player when energy drops below this
const HEAVY = ['CHOP TREE FOR A LOG', 'CHOP THE DEAD TREE', 'GO FISHING', 'PLACE A LOG', 'LAY A LOG', 'LAY ANOTHER LOG', 'CARVE A PADDLE', 'REPAIR RAFT'];
const RAFT_LOGS = 6;
const FIRE_LIGHT = 150;       // seconds of play a fresh fire burns
const FIRE_STICK = 90;        // fuel from one stick
const FIRE_LOG = 240;         // fuel from one log
const FIRE_MAX = 300;
const FIRE_NIGHT = 70;        // fuel a night's sleep uses up
const FIRE_LOW = 25;          // warn when fuel drops below this
// how heavy each item is to carry (logs dominate)
const WEIGHT = { LOG: 1, VINES: 0.3, PADDLE: 0.4, 'RAW FISH': 0.1, 'COOKED FISH': 0.1, ROPE: 0.2 };     // chance a failed run costs a life instead of a day       // seconds of play before water satisfies again
const BORDER = PAL[C.lblue];
const COLS2 = 25; // characters per line at 2x

const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.buf = document.createElement('canvas');
    this.b = this.buf.getContext('2d');
    initArt();
    this.mode = 'loading';
    this.modeT = 0;
    this.time = 0;
    this.frame = 0;
    this.buttons = [];
    this.pressed = null; // label of a button flashed as pressed
    this.pressedT = 0;
    this.pointers = new Map();
    this.messages = [];
    this.shake = 0;
    this.paused = false;
    this.helpPage = -1;
    this.resize();
    this.bindInput();
  }

  // ---------------------------------------------------------------- setup
  resize() {
    const parent = this.canvas.parentElement;
    const cs = getComputedStyle(parent);
    const aw = parent.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const ah = parent.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    // landscape: map on the left, messages/bag/buttons in a panel on the right
    this.landscape = aw > ah * 1.15;
    if (this.landscape) {
      this.CW = W * 2;                       // map (320) + side panel (320)
      this.H = VIEW_Y + VIEW_H;              // 336
      this.PX = W;                           // panel x
    } else {
      this.CW = W;
      this.H = clamp(Math.round((W * ah) / aw), 520, 760);
      this.PX = 0;
    }
    this.scale = Math.min(aw / this.CW, ah / this.H);
    const dpr = window.devicePixelRatio || 1;
    this.buf.width = this.CW; this.buf.height = this.H;
    this.canvas.style.width = Math.floor(this.CW * this.scale) + 'px';
    this.canvas.style.height = Math.floor(this.H * this.scale) + 'px';
    this.canvas.width = Math.floor(this.CW * this.scale * dpr);
    this.canvas.height = Math.floor(this.H * this.scale * dpr);
    this.layout();
  }

  layout() {
    // square map on top, then 3 message lines, a one-line bag and the action buttons
    this.msgLines = this.landscape ? 5 : this.H >= 600 ? 4 : 3;
    this.MSG_Y = this.landscape ? VIEW_Y + 4 : VIEW_Y + VIEW_H + 4;
    this.INV_Y = this.MSG_Y + this.msgLines * 16 + 4;
    this.BTN_Y = this.INV_Y + 16 + 4;
    const room = this.H - this.BTN_Y - 4;
    this.BTN_H = clamp(Math.floor(room / 5) - 4, 26, 40);
    this.maxButtons = Math.max(3, Math.floor(room / (this.BTN_H + 4)));
  }

  bindInput() {
    const toLogical = (e) => {
      const r = this.canvas.getBoundingClientRect();
      return { x: ((e.clientX - r.left) / r.width) * this.CW, y: ((e.clientY - r.top) / r.height) * this.H };
    };
    this.onDown = (e) => {
      e.preventDefault();
      unlockAudio();
      const p = toLogical(e);
      this.pointers.set(e.pointerId, p);
      this.handleTap(p.x, p.y, e.pointerId);
    };
    this.onMove = (e) => {
      if (!this.pointers.has(e.pointerId)) return;
      e.preventDefault();
      this.pointers.set(e.pointerId, toLogical(e));
    };
    this.onUp = (e) => { this.pointers.delete(e.pointerId); };
    this.canvas.addEventListener('pointerdown', this.onDown);
    this.canvas.addEventListener('pointermove', this.onMove);
    window.addEventListener('pointerup', this.onUp);
    window.addEventListener('pointercancel', this.onUp);
    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  start() {
    this.running = true;
    this.last = performance.now();
    const loop = (t) => {
      if (!this.running) return;
      const dt = Math.min(0.05, (t - this.last) / 1000);
      this.last = t;
      if (!this.paused) this.update(dt);
      this.render();
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }
  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
    this.canvas.removeEventListener('pointerdown', this.onDown);
    this.canvas.removeEventListener('pointermove', this.onMove);
    window.removeEventListener('pointerup', this.onUp);
    window.removeEventListener('pointercancel', this.onUp);
    document.body.style.background = '';
  }
  setPaused(p) {
    this.paused = p;
    if (p) { suspendAudio(); this.pointers.clear(); this.save && this.player && this.mode === 'play' && this.save(); }
    else { resumeAudio(); this.last = performance.now(); }
  }

  // ---------------------------------------------------------------- state
  newGame() {
    this.world = buildWorld();
    this.inv = {};
    this.flags = { wreck: false, fire: false, chest: false, bridge: false, crossing: 0, crossingLogs: 0 };
    this.raft = { logCount: 0, logs: false, vines: 0, warned: false, damaged: false, repairLogs: 0 };
    this.emptyBushes = {};
    this.day = 1;
    this.energy = 100;   // HEALTH: restored by food (and a little water)
    this.stamina = 100;  // ENERGY: drained by work, restored by sleep
    this.tiredWarned = false;
    this.fireFuel = 0;
    this.fireWarned = false;
    this.snapped = [];
    this.lives = MAX_LIVES;
    this.drinkGain = DRINK_MAX;
    this.lastDrink = -999;
    this.actions = 0;
    this.player = this.makePlayer('world', START.x, START.y);
    this.messages = [];
    this.focus = null;
    this.say('CRUNCH! YOUR RAFT SMASHED ON THE ISLAND ROCKS.');
    this.say('YOU SWAM TO THE WEST BANK - NOW YOU ARE STRANDED.');
    this.say('BUILD A NEW RAFT AND ESCAPE DOWNRIVER. TAP TO MOVE.');
    this.setMode('play');
    this.save();
  }

  makePlayer(map, x, y) {
    return { map, x, y, px: x * TILE, py: y * TILE, path: [], dir: 'down', walkT: 0, stepFrom: null, stepT: 0 };
  }

  save() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({
        world: this.world.map(r => r.join('')),
        inv: this.inv, flags: this.flags, raft: this.raft, bushes: this.emptyBushes, day: this.day, energy: this.energy, stamina: this.stamina, fireFuel: this.fireFuel, snapped: this.snapped, lives: this.lives,
        actions: this.actions, p: { map: this.player.map, x: this.player.x, y: this.player.y },
      }));
    } catch (e) { /* storage unavailable */ }
  }
  hasSave() { try { return !!localStorage.getItem(SAVE_KEY); } catch (e) { return false; } }
  clearSave() { try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* ignore */ } }
  load() {
    try {
      const d = JSON.parse(localStorage.getItem(SAVE_KEY));
      this.world = d.world.map(r => r.split(''));
      this.inv = d.inv; this.flags = d.flags; this.raft = Object.assign({ logCount: 0, logs: false, vines: 0, warned: false, damaged: false, repairLogs: 0 }, d.raft || {});
      if (this.raft.logs) this.raft.logCount = RAFT_LOGS;
      this.flags.crossingLogs = this.flags.crossingLogs ?? (this.flags.crossing ? 2 : 0); this.emptyBushes = d.bushes || {};
      this.day = d.day; this.energy = d.energy; this.stamina = d.stamina ?? 100; this.tiredWarned = false;
      this.fireFuel = d.fireFuel ?? (d.flags.fire ? FIRE_LIGHT : 0); this.fireWarned = false; this.snapped = d.snapped || []; this.actions = d.actions || 0; this.lives = d.lives || MAX_LIVES;
      this.drinkGain = DRINK_MAX; this.lastDrink = -999;
      this.player = this.makePlayer(d.p.map, d.p.x, d.p.y);
      this.messages = [];
      this.focus = null;
      this.say('WELCOME BACK. DAY ' + this.day + '.');
      this.setMode('play');
      return true;
    } catch (e) { return false; }
  }

  setMode(m) {
    this.mode = m;
    this.modeT = 0;
    if (m === 'title') playMusic('title');
    else if (m === 'play') playMusic('explore');
    else if (m === 'rapids') playMusic('rapids');
    else if (m === 'win') { playMusic('title'); }
    else if (m === 'over') stopMusic();
  }

  say(text) {
    for (const line of wrap(text, COLS2)) this.messages.push({ text: line, t: this.time });
    while (this.messages.length > 12) this.messages.shift();
  }

  grid() { return this.world; }
  isWalk(t) { return walkable(t) || (t === 'c' && this.count('TORCH') > 0); }
  inCave() { const t = this.tileAt(this.player.x, this.player.y); return t === 'k' || t === 'c'; }
  tileAt(x, y, g = this.grid()) { return (y >= 0 && y < g.length && x >= 0 && x < g[0].length) ? g[y][x] : null; }
  count(item) { return this.inv[item] || 0; }
  give(item, n = 1) { this.inv[item] = this.count(item) + n; if (this.inv[item] <= 0) delete this.inv[item]; }
  // effort costs ENERGY in full and HEALTH (hunger) at a lower rate
  tire(n) {
    const before = this.stamina;
    this.stamina = clamp(this.stamina - n, 0, 100);
    this.energy = clamp(this.energy - n * 0.6, 0, 100);
    if (this.energy <= 0 || this.stamina <= 0) { this.collapse(); return; }
    if (this.stamina > TIRED_WARN + 8) this.tiredWarned = false;
    if (before >= TIRED_LIMIT && this.stamina < TIRED_LIMIT) {
      sfx.error();
      this.say('YOU ARE TOO TIRED FOR HEAVY WORK. SLEEP AT THE FIRE TO GET YOUR ENERGY BACK.');
    } else if (!this.tiredWarned && this.stamina < TIRED_WARN) {
      this.tiredWarned = true;
      sfx.error();
      this.say('YOU ARE GROWING WEARY. SOON YOU WILL BE TOO TIRED TO CHOP OR FISH.');
    }
  }
  load() { let w = 0; for (const k in this.inv) w += (WEIGHT[k] || 0) * this.inv[k]; return w; }
  loadFactor() { return 1 + this.load() * 0.25; }
  rested(n) { this.stamina = clamp(this.stamina + n, 0, 100); }
  tooTired() { return this.stamina < TIRED_LIMIT; }
  feed(n) { this.energy = clamp(this.energy + n, 0, 100); }

  collapse() {
    sfx.collapse();
    this.lives--;
    this.shake = 0.5;
    if (this.lives <= 0) {
      this.player.path = [];
      this.say('EXHAUSTED AND STARVING, YOU COLLAPSE FOR THE LAST TIME...');
      this.gameOver('ALL 3 LIVES LOST');
      return;
    }
    this.say((this.stamina <= 0 ? 'WORN OUT' : 'WEAK WITH HUNGER') + ', YOU COLLAPSE... YOU WAKE AT CAMP THE NEXT DAY. '
      + (this.lives === 1 ? 'LAST LIFE - EAT WELL!' : this.lives + ' LIVES LEFT.'));
    this.day++;
    this.energy = Math.max(this.energy, 50);
    this.stamina = 70;
    this.emptyBushes = {};
    this.player = this.makePlayer('world', START.x, START.y);
    this.save();
  }

  // ---------------------------------------------------------------- input
  handleTap(x, y) {
    // status bar sound toggle (top-right corner)
    if (y < VIEW_Y && x >= 290 && x < W) { setMuted(!isMuted()); sfx.blip(); return; }
    if (y < VIEW_Y && x >= 262 && x < W && this.mode === 'play') { this.pressed = '?'; this.pressedT = 0.15; sfx.select(); this.say(this.hint()); return; }

    for (const b of this.buttons) {
      if (x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h) {
        this.pressed = b.label; this.pressedT = 0.15;
        if (b.hold) return; // hold buttons are polled each frame
        if (b.enabled === false) { sfx.error(); if (b.why) this.say(b.why); return; }
        sfx.select();
        b.fn();
        return;
      }
    }

    if (this.mode === 'loading') { this.setMode('title'); return; }
    if (this.mode === 'title') return;
    if (this.mode === 'play' && y >= VIEW_Y && y < VIEW_Y + VIEW_H && x < W) this.tapView(x, y - VIEW_Y);
  }

  tapView(vx, vy) {
    const p = this.player;
    const tx = Math.floor(vx / TILE), ty = Math.floor(vy / TILE);
    const t = this.tileAt(tx, ty);
    if (t === null) return;
    if (CAVE_TILES.has(t) && !this.count('TORCH')) { sfx.error(); this.say("IT'S PITCH BLACK IN THERE."); return; }

    if (this.isWalk(t)) {
      this.focus = null;
      const path = this.findPath(p.x, p.y, (x, y) => x === tx && y === ty);
      if (path) { p.path = path; sfx.blip(); } else { sfx.error(); this.say("YOU CAN'T GET THERE FROM HERE."); }
      return;
    }

    // tapped an object: walk next to it, then look at it
    this.focus = { x: tx, y: ty };
    const adjacent = (x, y) => Math.abs(x - tx) + Math.abs(y - ty) === 1;
    if (adjacent(p.x, p.y)) { this.faceToward(tx, ty); this.describe(t); return; }
    const path = this.findPath(p.x, p.y, adjacent);
    if (path) { p.path = path; p.onArrive = () => { this.faceToward(tx, ty); this.describe(t); }; sfx.blip(); }
    else { this.say('THAT IS ' + (NAMES[t] || 'SOMETHING') + '. YOU CANNOT REACH IT.'); sfx.error(); this.focus = null; }
  }

  describe(t) {
    let d = 'YOU SEE ' + (NAMES[t] || 'SOMETHING ODD') + '.';
    if (t === 'B' && this.emptyBushes[this.focusKey()]) d = 'THE BUSH IS PICKED BARE. BERRIES REGROW OVERNIGHT.';
    if (t === 'W' && this.flags.wreck) d = 'THE WRECK IS PICKED CLEAN.';
    if (t === 'F' && this.flags.fire) d = this.fireFuel < FIRE_LOW ? 'THE FIRE IS DOWN TO EMBERS.' : this.fireFuel < 90 ? 'THE FIRE IS BURNING STEADILY BUT WILL NEED FUEL SOON.' : 'THE FIRE CRACKLES WARMLY.';
    if (t === 'F' && !this.flags.fire && this.flags.everLit) d = 'COLD ASH. RELIGHT IT WITH A STICK AND YOUR FLINT.';
    if (t === 'H' && this.flags.chest) d = 'THE CHEST IS EMPTY NOW.';
    this.say(d);
  }
  focusKey() { return this.focus ? this.player.map + this.focus.x + ',' + this.focus.y : ''; }

  faceToward(tx, ty) {
    const p = this.player, dx = tx - p.x, dy = ty - p.y;
    p.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
  }

  findPath(sx, sy, isGoal) {
    const g = this.grid(), H = g.length, Wd = g[0].length;
    if (isGoal(sx, sy)) return [];
    const prev = new Map(), key = (x, y) => y * Wd + x;
    const q = [[sx, sy]]; prev.set(key(sx, sy), null);
    while (q.length) {
      const [x, y] = q.shift();
      for (const [dx, dy] of DIRS) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= Wd || ny >= H) continue;
        const k = key(nx, ny);
        if (prev.has(k) || !this.isWalk(g[ny][nx])) continue;
        prev.set(k, [x, y]);
        if (isGoal(nx, ny)) {
          const path = [[nx, ny]];
          let c = [x, y];
          while (c && !(c[0] === sx && c[1] === sy)) { path.unshift(c); c = prev.get(key(c[0], c[1])); }
          return path;
        }
        q.push([nx, ny]);
      }
    }
    return null;
  }

  screenOf() { return { sx: 0, sy: 0 }; } // the whole world is one screen

  // ---------------------------------------------------------------- context actions
  neighbourhood() {
    const p = this.player, out = [];
    const seen = new Set();
    const add = (x, y) => {
      const k = x + ',' + y;
      if (seen.has(k)) return;
      seen.add(k);
      const t = this.tileAt(x, y);
      if (t !== null) out.push({ x, y, t });
    };
    if (this.focus && Math.abs(this.focus.x - p.x) + Math.abs(this.focus.y - p.y) === 1) add(this.focus.x, this.focus.y);
    add(p.x, p.y);
    const order = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[p.dir];
    add(p.x + order[0], p.y + order[1]);
    for (const [dx, dy] of DIRS) add(p.x + dx, p.y + dy);
    return out;
  }

  contextActions() {
    const acts = [];
    const labels = new Set();
    const push = (a) => { if (!labels.has(a.label)) { labels.add(a.label); acts.push(a); } };
    const p = this.player;
    if (p.path.length) return [{ label: 'STOP', fn: () => { p.path = []; } }];
    const work = (cost, fn) => () => { this.actions++; fn(); this.tire(cost * (1 + this.load() * 0.06)); this.save(); };
    const hatchet = this.count('HATCHET') > 0;

    for (const { x, y, t } of this.neighbourhood()) {
      const k = p.map + x + ',' + y;
      switch (t) {
        case 'W':
          if (!this.flags.wreck) push({ label: 'SEARCH THE WRECK', fn: work(3, () => {
            this.flags.wreck = true; this.give('ROPE'); sfx.pickup();
            this.say('TANGLED IN THE BROKEN LOGS YOU FIND A COIL OF ROPE.');
          }) });
          break;
        case 'Y':
          push({ label: 'SNAP OFF A BRANCH', fn: work(3, () => {
            this.give('STICK'); this.world[y][x] = ','; this.snapped.push([x, y]); sfx.chop();
            this.say('SNAP! YOU TAKE A DRY BRANCH. A NEW ONE WILL SPROUT OVERNIGHT.');
          }) });
          break;
        case 'p':
          if (!this.count('FLINT')) push({ label: 'SEARCH THE PEBBLES', fn: work(4, () => {
            if (Math.random() < 0.4) { this.give('FLINT'); sfx.pickup(); this.say('A SHARP, GLASSY STONE... FLINT! IT SPARKS WHEN STRUCK.'); }
            else { sfx.step(); this.say('JUST ROUND RIVER STONES. KEEP LOOKING.'); }
          }) });
          break;
        case 'F':
          if (!this.flags.fire) {
            const ok = this.count('STICK') && this.count('FLINT');
            push({ label: 'LIGHT A FIRE', enabled: !!ok,
              why: 'YOU NEED A DRY STICK AND SOMETHING TO MAKE A SPARK.',
              fn: work(2, () => {
                const relight = this.flags.everLit;
                this.flags.fire = true; this.flags.everLit = true; this.fireFuel = FIRE_LIGHT; this.fireWarned = false;
                this.give('STICK', -1); sfx.fire();
                this.say(relight ? 'SPARKS CATCH THE KINDLING. THE FIRE CRACKLES BACK TO LIFE.' : 'YOU STRIKE THE FLINT. THE KINDLING CATCHES - A FIRE!');
              }) });
          } else {
            if (this.count('STICK') && this.fireFuel < FIRE_MAX - 20) push({ label: 'ADD A STICK TO THE FIRE', fn: work(1, () => {
              this.give('STICK', -1); this.fireFuel = Math.min(FIRE_MAX, this.fireFuel + FIRE_STICK); this.fireWarned = false; sfx.fire();
              this.say('THE FLAMES LEAP UP AROUND THE STICK.');
            }) });
            if (this.count('LOG') && this.fireFuel < FIRE_MAX - 60) push({ label: 'ADD A LOG TO THE FIRE', fn: work(2, () => {
              this.give('LOG', -1); this.fireFuel = Math.min(FIRE_MAX, this.fireFuel + FIRE_LOG); this.fireWarned = false; sfx.fire();
              this.say('A BIG LOG WILL BURN FOR A LONG TIME - BUT IT IS ONE LESS FOR YOUR RAFT.');
            }) });
            if (!this.count('TORCH')) push({ label: 'MAKE A TORCH', enabled: this.count('STICK') > 0,
              why: 'YOU NEED ANOTHER STICK TO MAKE A TORCH.',
              fn: work(1, () => { this.give('STICK', -1); this.give('TORCH'); sfx.fire(); this.say('YOU WRAP A STICK WITH DRY GRASS AND LIGHT IT. A TORCH!'); }) });
            if (this.count('RAW FISH')) push({ label: 'COOK FISH', fn: work(1, () => {
              const n = this.count('RAW FISH'); this.give('RAW FISH', -n); this.give('COOKED FISH', n); sfx.fire(); this.say('THE FISH SIZZLES OVER THE COALS. DELICIOUS.');
            }) });
            push({ label: 'REST UNTIL MORNING', fn: () => this.rest() });
          }
          break;
        case 'c':
          if (!this.inCave()) push({ label: 'ENTER THE CAVE', enabled: this.count('TORCH') > 0, why: "IT'S PITCH BLACK INSIDE. YOU NEED SOME LIGHT.",
            fn: () => { this.walkTo(CAVE_INSIDE.x, CAVE_INSIDE.y); this.say('YOUR TORCH FLICKERS ON THE DRIPPING WALLS.'); } });
          break;
        case 'H':
          if (!this.flags.chest) push({ label: 'OPEN THE OLD CHEST', fn: work(2, () => {
            this.flags.chest = true; this.give('HATCHET'); this.give('LINE'); sfx.pickup();
            this.say('INSIDE: A RUSTY HATCHET AND A FISHING LINE! SOMEONE WAS STRANDED HERE BEFORE YOU.');
          }) });
          break;
        case 'D':
          push({ label: 'CHOP THE DEAD TREE', enabled: hatchet, why: 'YOU NEED SOMETHING TO CHOP WITH.',
            fn: work(12, () => this.fellDeadTree()) });
          break;
        case 'T':
          push({ label: 'CHOP TREE FOR A LOG', enabled: hatchet, why: 'YOU NEED SOMETHING TO CHOP WITH.',
            fn: work(9, () => { this.world[y][x] = 'u'; this.give('LOG'); sfx.chop(); this.shake = 0.2;
              this.say('THWACK! YOU HAVE ' + this.count('LOG') + (this.count('LOG') === 1 ? ' LOG.' : ' LOGS.')); }) });
          break;
        case 'V':
          push({ label: 'CUT THE VINES', enabled: hatchet, why: 'THE VINES ARE TOO TOUGH TO TEAR BY HAND.',
            fn: work(4, () => { this.world[y][x] = 'T'; this.give('VINES'); sfx.chop(); this.say('YOU HACK DOWN A LENGTH OF TOUGH VINE. GOOD FOR LASHING.'); }) });
          break;
        case 'B':
          if (!this.emptyBushes[k]) push({ label: 'EAT BERRIES', fn: () => {
            this.actions++; this.emptyBushes[k] = true; this.feed(25); sfx.eat(); this.say('SWEET AND JUICY. YOU FEEL STRONGER.'); this.save();
          } });
          break;
        case 'L': {
          const raft = this.raft;
          if (!raft.logs) {
            push({ label: 'PLACE A LOG (' + raft.logCount + '/' + RAFT_LOGS + ')', enabled: this.count('LOG') > 0,
              why: 'YOU HAVE NO LOGS. THE RAFT NEEDS ' + (RAFT_LOGS - raft.logCount) + ' MORE.',
              fn: work(3, () => {
                this.give('LOG', -1); raft.logCount++; sfx.build();
                if (raft.logCount >= RAFT_LOGS) {
                  raft.logs = true; raft.vines = 0; raft.warned = false; this.shake = 0.3;
                  this.say('THE SIXTH LOG ROLLS INTO PLACE. THE RAFT IS LAID OUT - NOW LASH IT WITH VINES.');
                } else this.say('YOU ROLL A LOG INTO PLACE. ' + raft.logCount + ' OF ' + RAFT_LOGS + ' DONE.');
              }) });
          } else {
            if (raft.vines < 2) push({ label: raft.vines ? 'LASH ON ANOTHER VINE' : 'LASH ON A VINE', enabled: this.count('VINES') > 0,
              why: 'YOU NEED VINES TO LASH THE LOGS TOGETHER.',
              fn: work(5, () => {
                this.give('VINES', -1); raft.vines++; sfx.build();
                this.say(raft.vines === 1
                  ? 'ONE VINE BINDS THE LOGS... LOOSELY. ANOTHER WOULD MAKE IT SAFER.'
                  : 'A SECOND VINE PULLS THE LOGS TIGHT. A STURDY RAFT!');
              }) });
            if (raft.damaged) push({ label: 'REPAIR RAFT (' + raft.repairLogs + (raft.repairLogs === 1 ? ' LOG)' : ' LOGS)'),
              enabled: this.count('LOG') >= raft.repairLogs,
              why: 'THE BATTERED RAFT NEEDS ' + raft.repairLogs + (raft.repairLogs === 1 ? ' NEW LOG' : ' NEW LOGS') + '. YOU HAVE ' + this.count('LOG') + '.',
              fn: work(8, () => {
                this.give('LOG', -raft.repairLogs); raft.damaged = false; raft.repairLogs = 0; sfx.build(); this.shake = 0.2;
                this.say('YOU REPLACE THE SPLIT TIMBERS. THE RAFT IS SEAWORTHY AGAIN.');
              }) });
            const anyway = raft.vines === 0 && raft.warned;
            push({ label: anyway ? 'LAUNCH ANYWAY!' : 'LAUNCH THE RAFT!', enabled: !raft.damaged,
              why: 'THE RAFT IS BROKEN. REPAIR IT BEFORE YOU LAUNCH.',
              fn: () => {
                if (raft.vines === 0 && !raft.warned) {
                  raft.warned = true; sfx.error();
                  this.say("THE LOGS AREN'T TIED TOGETHER - THIS RAFT ISN'T STURDY! LASH IT WITH VINES FIRST.");
                  return;
                }
                this.startRapids();
              } });
          }
          break;
        }
        case '_':
          if (this.flags.crossingLogs < 2) {
            push({ label: 'LAY ANOTHER LOG (1/2)', enabled: this.count('LOG') > 0, why: 'YOU NEED ONE MORE LOG TO REACH THE FAR BANK.',
              fn: work(4, () => {
                this.world[CROSSING_ROW][CROSSING_X1] = '_'; this.give('LOG', -1); this.flags.crossingLogs = 2; this.flags.crossing = 1;
                sfx.splash(); this.shake = 0.2;
                this.say('A SECOND LOG REACHES THE FAR BANK, BUT THEY ROLL AND WOBBLE. THEY NEED TYING TOGETHER.');
              }) });
            break;
          }
          push({ label: 'TIE THE LOGS WITH ROPE', enabled: this.count('ROPE') > 0, why: 'THE LOGS ROLL UNDERFOOT. YOU NEED SOMETHING TO TIE THEM.',
            fn: work(6, () => {
              for (let i = CROSSING_X0; i <= CROSSING_X1; i++) this.world[CROSSING_ROW][i] = '=';
              this.give('ROPE', -1); this.flags.crossing = 2; sfx.build();
              this.say('YOU LASH THE LOGS TIGHT WITH THE ROPE. A SAFE CROSSING TO THE EAST BANK!');
            }) });
          break;
        case 'w': case 's': case 'g':
          if (y === CROSSING_ROW && x === CROSSING_X0 && !this.flags.crossingLogs) {
            push({ label: 'LAY A LOG (0/2)', enabled: this.count('LOG') > 0, why: 'YOU NEED LOGS TO SPAN THE CHANNEL. THE ISLAND HAS A COUPLE OF TREES.',
              fn: work(4, () => {
                this.world[CROSSING_ROW][CROSSING_X0] = '_'; this.give('LOG', -1); this.flags.crossingLogs = 1;
                sfx.splash(); this.shake = 0.2;
                this.say('SPLASH! THE FIRST LOG REACHES HALFWAY ACROSS. ONE MORE WILL SPAN THE CHANNEL.');
              }) });
          }
          push({ label: 'DRINK (+' + this.drinkGain + ')', fn: () => this.drink() });
          if (this.count('LINE')) push({ label: 'GO FISHING', fn: work(4, () => {
            sfx.splash();
            if (Math.random() < 0.45) { this.give('RAW FISH'); sfx.pickup(); this.say('A TUG ON THE LINE... YOU LAND A SILVER FISH!'); }
            else this.say('NOTHING BITES. THE RIVER RUSHES PAST.');
          }) });
          break;
        default: break;
      }
    }

    if (this.inCave()) push({ label: 'LEAVE THE CAVE', fn: () => this.leaveCave() });
    if (this.count('COOKED FISH')) push({ label: 'EAT COOKED FISH', fn: () => { this.actions++; this.give('COOKED FISH', -1); this.feed(40); sfx.eat(); this.say('A HOT MEAL! YOUR ENERGY SOARS.'); this.save(); } });
    if (this.count('RAW FISH') && !labels.has('COOK FISH')) push({ label: 'EAT RAW FISH', fn: () => { this.actions++; this.give('RAW FISH', -1); this.feed(8); sfx.eat(); this.say('CHEWY AND COLD. BETTER COOKED.'); this.save(); } });
    // only on the east bank: carving one of the island's two logs would strand you
    if (hatchet && this.count('LOG') && !this.count('PADDLE') && this.player.x >= 14) push({ label: 'CARVE A PADDLE', fn: work(5, () => { this.give('LOG', -1); this.give('PADDLE'); sfx.chop(); this.say('YOU SHAPE A LOG INTO A ROUGH PADDLE.'); }) });
    if (this.tooTired()) for (const a of acts) {
      if (HEAVY.some(h => a.label.startsWith(h))) { a.enabled = false; a.why = 'TOO TIRED FOR HEAVY WORK. SLEEP AT THE FIRE FIRST.'; }
    }
    return acts;
  }

  drink() {
    this.actions++;
    const gain = this.drinkGain;
    this.feed(gain);
    if (gain > 0) this.rested(2);
    this.lastDrink = this.time;
    const i = DRINK_STEPS.indexOf(gain);
    this.drinkGain = DRINK_STEPS[Math.min(DRINK_STEPS.length - 1, i + 1)];
    sfx.splash();
    if (gain >= 4) this.say('COLD, CLEAR RIVER WATER. REFRESHING!');
    else if (gain > 0) this.say('YOU SIP A LITTLE MORE. IT HELPS LESS EACH TIME.');
    else this.say("YOU'VE DRUNK YOUR FILL. WATER WON'T HELP UNTIL LATER - FIND FOOD.");
    this.save();
  }

  rest() {
    this.actions++;
    this.day++;
    // a hungry body doesn't sleep well: below half health, energy only partly returns
    const hungry = this.energy < 50;
    this.stamina = hungry ? Math.round(clamp(40 + this.energy * 1.2, 40, 100)) : 100;
    this.tiredWarned = false;
    this.emptyBushes = {};
    this.drinkGain = DRINK_MAX;
    for (const [x, y] of this.snapped) if (this.world[y][x] === ',') this.world[y][x] = 'Y';
    this.snapped = [];
    this.fireFuel = Math.max(0, this.fireFuel - FIRE_NIGHT);
    const burntOut = this.fireFuel <= 0;
    if (burntOut) this.flags.fire = false;
    sfx.rest();
    this.fade = 1.6;
    this.say(hungry
      ? 'HUNGER KEEPS YOU TOSSING ALL NIGHT. YOU WAKE ONLY PARTLY RESTED. EAT BEFORE YOU SLEEP! DAY ' + this.day + '.'
      : 'YOU SLEEP BY THE FIRE AND WAKE FULL OF ENERGY. DAY ' + this.day + ' DAWNS. BERRIES HAVE RIPENED.');
    if (burntOut) this.say('BY MORNING THE FIRE HAS BURNT DOWN TO COLD ASH.');
    this.save();
  }

  walkTo(x, y) {
    this.focus = null;
    const path = this.findPath(this.player.x, this.player.y, (px, py) => px === x && py === y);
    if (path) this.player.path = path;
  }

  leaveCave() {
    this.walkTo(CAVE_OUTSIDE.x, CAVE_OUTSIDE.y);
    this.say('YOU HEAD BACK OUT INTO THE DAYLIGHT.');
  }

  fellDeadTree() {
    this.world[DEAD_TREE.y][DEAD_TREE.x] = 'u';
    for (let x = BRIDGE_X0; x <= BRIDGE_X1; x++) this.world[BRIDGE_ROW][x] = '=';
    this.flags.bridge = true;
    this.give('STICK', 2);
    sfx.timber();
    this.shake = 0.9;
    this.say('CRACK... TIMBER! THE DEAD TREE CRASHES ACROSS THE WATER ONTO THE ISLAND!');
  }

  hint() {
    const f = this.flags, n = (i) => this.count(i), raft = this.raft;
    if (this.energy < 30) return 'YOUR HEALTH IS LOW. EAT ISLAND BERRIES OR COOKED FISH. WATER ONLY HELPS A LITTLE.';
    if (this.stamina < TIRED_WARN) return 'YOUR ENERGY IS LOW. SLEEP AT THE CAMP FIRE BEFORE ANY MORE HEAVY WORK.';
    if (!f.fire && f.everLit && this.stamina < TIRED_WARN) return 'YOUR FIRE HAS GONE OUT. RELIGHT IT WITH A STICK AND FLINT SO YOU CAN SLEEP.';
    if (!f.fire && !f.everLit) return 'A FIRE WOULD HELP. SNAP A BRANCH OFF A SAPLING AND LOOK FOR FLINT AMONG THE PEBBLES BY THE RIVER.';
    if (!n('HATCHET') && !n('TORCH')) return 'THE CAVE IN THE NORTHERN CLIFFS IS DARK. MAKE A TORCH AT THE FIRE WITH ANOTHER BRANCH.';
    if (!n('HATCHET')) return 'EXPLORE THE CAVE IN THE NORTHERN CLIFFS WITH YOUR TORCH.';
    if (!f.bridge) return 'THERE ISN\'T ENOUGH TIMBER OVER HERE. THE DEAD TREE LEANING OVER THE WATER COULD BE FELLED ONTO THE ISLAND...';
    if (!f.wreck) return 'YOUR OLD RAFT WASHED UP ON THE ISLAND. SEARCH THE WRECK - SOMETHING MAY BE SALVAGEABLE.';
    if (f.crossing === 0 && n('LOG') < 2 - (f.crossingLogs || 0)) return 'THE ISLAND HAS BERRIES AND TWO TREES. CHOP THEM FOR LOGS TO BRIDGE THE EAST CHANNEL.';
    if (f.crossing === 0) return 'STAND ON THE ISLAND\'S EAST EDGE AND LAY LOGS ACROSS THE CHANNEL, ONE AT A TIME.';
    if (f.crossing === 1) return 'THE LOGS ROLL UNDERFOOT. TIE THEM TOGETHER WITH THE ROPE FROM THE WRECK ON THE ISLAND.';
    if (!raft.logs && raft.logCount === 0 && n('LOG') === 0) return 'CHOP 6 LOGS ON THE EAST BANK, PLUS 1 FOR A PADDLE, AND CUT 2 VINES. LOGS ARE HEAVY - CARRY A FEW AT A TIME.';
    if (!raft.logs) return 'PLACE LOGS AT THE RED-FLAGGED STAKE ON THE EAST SHORE. ' + raft.logCount + ' OF ' + RAFT_LOGS + ' DONE.';
    if (raft.vines < 2) return 'LASH THE RAFT WITH 2 VINES. ONE VINE IS RISKY, NONE IS FOOLHARDY.';
    if (raft.damaged) return 'THE RAFT NEEDS ' + raft.repairLogs + ' LOG(S) TO REPAIR. TIMBER IS RUNNING OUT - CHOOSE YOUR RUNS CAREFULLY.';
    if (!n('PADDLE')) return 'CARVE A PADDLE FROM A LOG ON THE EAST BANK. WITHOUT ONE YOU CANNOT STEER IN THE RAPIDS.';
    return 'EVERYTHING IS READY. LAUNCH THE RAFT FROM THE EAST SHORE!';
  }

  // ---------------------------------------------------------------- rapids
  startRapids() {
    this.actions++;
    sfx.splash();
    const len = 5600, v = this.raft.vines;
    const maxHp = v >= 2 ? 3 : 1;
    // no vines: one hit, and it WILL come apart. one vine: one hit, and a 50% chance it drifts apart
    let breakAt = null;
    if (v === 0) breakAt = len * (0.15 + Math.random() * 0.15);
    else if (v === 1 && Math.random() < 0.5) breakAt = len * (0.2 + Math.random() * 0.6);
    const noPaddle = !this.count('PADDLE');
    this.r = { dist: 0, len, x: 160, vx: 0, hp: maxHp, maxHp, breakAt, noPaddle, drift: Math.random() * 6, inv: 0, obs: [], nextSpawn: 220, tilt: 0, done: 0 };
    if (v === 0) this.say('YOU SHOVE THE LOOSE LOGS INTO THE CURRENT AND HOPE FOR THE BEST...');
    else if (v === 1) this.say('ONE VINE WILL HAVE TO DO. ONE KNOCK COULD FINISH IT - STEER CAREFULLY!');
    else this.say('YOU PUSH OFF INTO THE CURRENT. HOLD LEFT OR RIGHT, OR DRAG ON THE RIVER TO STEER!');
    if (noPaddle) this.say('NO PADDLE! YOU CAN ONLY HOLD ON AS THE CURRENT TAKES YOU...');
    this.setMode('rapids');
  }

  river(wy) {
    const cx = 160 + 52 * Math.sin(wy / 310) + 22 * Math.sin(wy / 97 + 1.3);
    const half = 76 + 18 * Math.sin(wy / 233) - Math.min(18, wy / 400);
    return { cx, half };
  }

  updateRapids(dt) {
    const r = this.r;
    if (r.done) {
      r.done += dt;
      if (r.done > 2.5) { if (r.hp > 0) this.win(); else this.wreckRaft(); }
      return;
    }
    if (r.breakAt && r.dist >= r.breakAt) {
      r.hp = 0; r.done = 0.001; this.shake = 0.6; this.flash = 0.3;
      sfx.crash();
      this.say(this.raft.vines ? 'THE LONE VINE SNAPS! THE LOGS DRIFT APART BENEATH YOU!' : 'THE UNTIED LOGS ROLL APART BENEATH YOU!');
      return;
    }
    const speed = 60 + Math.min(45, r.dist / 110);
    r.dist += speed * dt;

    // steering: hold buttons or drag on the view
    let steer = 0;
    if (r.noPaddle) {
      // helpless: the current swings the raft from bank to bank
      const want = this.river(r.dist).cx + Math.sin(this.time * 0.9 + r.drift) * this.river(r.dist).half * 1.1;
      steer = clamp((want - r.x) / 40, -1, 1) * 0.7;
    } else for (const p of this.pointers.values()) {
      if (p.y >= VIEW_Y && p.y < VIEW_Y + VIEW_H && p.x < W) steer = clamp((p.x - r.x) / 30, -1, 1);
      for (const b of this.buttons) if (b.hold && p.x >= b.x && p.x < b.x + b.w && p.y >= b.y && p.y < b.y + b.h) steer = b.hold;
    }
    r.vx += (steer * 140 - r.vx) * Math.min(1, dt * 8);
    r.x += r.vx * dt;
    r.tilt = steer;
    if (r.inv > 0) r.inv -= dt;

    const RY = VIEW_H - 64; // raft screen y
    const here = this.river(r.dist);
    if (Math.abs(r.x - here.cx) > here.half - 10) {
      r.x = here.cx + Math.sign(r.x - here.cx) * (here.half - 10);
      r.vx *= -0.4;
      this.hit('YOU SCRAPE THE ROCKY BANK!');
    }

    // spawn obstacles ahead
    while (r.nextSpawn < r.dist + 260 && r.nextSpawn < r.len - 200) {
      const rv = this.river(r.nextSpawn);
      const kind = Math.random() < 0.65 ? 'rock' : 'log';
      r.obs.push({ kind, wy: r.nextSpawn, x: rv.cx + (Math.random() * 2 - 1) * (rv.half - 16), vx: kind === 'log' ? (Math.random() < 0.5 ? -20 : 20) : 0 });
      r.nextSpawn += Math.max(58, 110 - r.dist / 90) + Math.random() * 45;
    }
    for (const o of r.obs) {
      if (o.vx) {
        o.x += o.vx * dt;
        const rv = this.river(o.wy);
        if (Math.abs(o.x - rv.cx) > rv.half - 14) o.vx = -o.vx;
      }
      const sy = RY - (o.wy - r.dist);
      if (!o.hit && Math.abs(sy - RY) < 11 && Math.abs(o.x - r.x) < (o.kind === 'log' ? 14 : 10)) {
        o.hit = true;
        this.hit(o.kind === 'rock' ? 'CRUNCH! YOU HIT A ROCK!' : 'THUD! A FLOATING LOG SLAMS THE RAFT!');
      }
    }
    r.obs = r.obs.filter(o => o.wy > r.dist - 60);
    if (r.dist >= r.len) {
      r.done = 0.001;
      sfx.fanfare();
      this.say('CALM WATER... A JETTY AND HUTS! THE RIVER SETTLEMENT!');
    }
  }

  hit(msg) {
    const r = this.r;
    if (r.inv > 0 || r.done) return;
    r.hp--; r.inv = 1.8; this.shake = 0.4; this.flash = 0.25;
    sfx.crash();
    this.say(msg + (r.hp > 0 ? ' THE RAFT HOLDS... BARELY.' : ''));
    if (r.hp <= 0) { r.done = 0.001; this.say('THE RAFT BREAKS APART! YOU CLING TO A LOG...'); }
  }

  wreckRaft() {
    const raft = this.raft;
    raft.damaged = true;
    raft.repairLogs = 1 + Math.floor(Math.random() * 2); // 1-2 logs
    this.player = this.makePlayer('world', LAUNCH_SHORE.x, LAUNCH_SHORE.y);
    this.setMode('play');
    // the river may pull you under: that costs a life rather than a day
    if (Math.random() < DROWN_CHANCE) {
      this.lives--;
      sfx.collapse();
      this.shake = 0.5;
      if (this.lives <= 0) {
        this.say('THE CURRENT DRAGS YOU UNDER... YOU NEVER SURFACE.');
        this.gameOver('DROWNED');
        return;
      }
      this.energy = Math.min(this.energy, 40);
      this.stamina = Math.min(this.stamina, 30);
      this.say('THE CURRENT DRAGS YOU UNDER! YOU NEARLY DROWN BEFORE WASHING ASHORE. '
        + (this.lives === 1 ? 'LAST LIFE!' : this.lives + ' LIVES LEFT.'));
    } else {
      this.day++;
      this.energy = Math.min(this.energy, 60);
      this.stamina = Math.min(this.stamina, 50);
    }
    const timber = this.count('LOG') + this.choppableTrees();
    if (timber < raft.repairLogs) {
      this.say('YOU DRAG THE WRECKAGE ASHORE... BUT THERE IS NO TIMBER LEFT TO MEND IT.');
      this.gameOver('NO TIMBER LEFT');
      return;
    }
    this.say('THE BATTERED RAFT IS ASHORE. IT NEEDS ' + raft.repairLogs
      + (raft.repairLogs === 1 ? ' NEW LOG' : ' NEW LOGS') + ' BEFORE IT WILL FLOAT AGAIN. ' + timber + ' LEFT ON THE ISLAND AND BANK.');
    this.save();
  }

  // trees you can still reach and chop
  choppableTrees() {
    const g = this.world, seen = new Set([this.player.y * SW + this.player.x]), q = [[this.player.x, this.player.y]];
    let n = 0;
    const counted = new Set();
    while (q.length) {
      const [x, y] = q.shift();
      for (const [dx, dy] of DIRS) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= SW || ny >= SH) continue;
        const k = ny * SW + nx, t = g[ny][nx];
        if ((t === 'T' || t === 'V') && !counted.has(k)) { counted.add(k); n++; }
        if (seen.has(k) || !this.isWalk(t)) continue;
        seen.add(k); q.push([nx, ny]);
      }
    }
    return n;
  }

  gameOver(reason) {
    this.overReason = reason;
    this.player.path = [];
    this.clearSave();
    this.setMode('over');
  }


  win() {
    this.clearSave();
    this.setMode('win');
  }

  // ---------------------------------------------------------------- update
  update(dt) {
    this.time += dt;
    this.modeT += dt;
    this.frame = Math.floor(this.time * 4);
    if (this.pressedT > 0) this.pressedT -= dt;
    if (this.shake > 0) this.shake -= dt;
    if (this.flash > 0) this.flash -= dt;
    if (this.fade > 0) this.fade -= dt;

    if (this.mode === 'loading') {
      // tape-loading border stripes, then the title screen
      const cols = [2, 7, 6, 3, 8, 5, 14, 4];
      document.body.style.background = this.modeT < 2.2 ? PAL[cols[Math.floor(Math.random() * cols.length)]] : BORDER;
      if (this.modeT > 2.6) this.setMode('title');
      return;
    }
    if (this.flash > 0) document.body.style.background = PAL[C.red];
    else if (document.body.style.background !== BORDER) document.body.style.background = BORDER;

    if (this.mode === 'play') {
      if (this.drinkGain < DRINK_MAX && this.time - this.lastDrink > DRINK_RESET) this.drinkGain = DRINK_MAX;
      if (this.flags.fire) {
        this.fireFuel -= dt;
        if (!this.fireWarned && this.fireFuel < FIRE_LOW) {
          this.fireWarned = true;
          this.say('YOUR CAMP FIRE IS BURNING LOW. FEED IT A STICK OR A LOG.');
        }
        if (this.fireFuel <= 0) {
          this.fireFuel = 0; this.flags.fire = false;
          sfx.splash();
          this.say('YOUR CAMP FIRE HAS GONE OUT. RELIGHT IT WITH A STICK AND YOUR FLINT.');
          this.save();
        }
      }
      this.updatePlayer(dt);
    }
    else if (this.mode === 'rapids') this.updateRapids(dt);
  }

  updatePlayer(dt) {
    const p = this.player;
    const SPEED = 7; // tiles per second
    if (p.stepFrom) {
      p.stepT += dt * SPEED;
      const [fx, fy] = p.stepFrom;
      const t = Math.min(1, p.stepT);
      p.px = (fx + (p.x - fx) * t) * TILE;
      p.py = (fy + (p.y - fy) * t) * TILE;
      p.walkT += dt;
      if (t >= 1) {
        p.stepFrom = null;
        this.tire(0.2 * this.loadFactor());
        if (this.mode !== 'play' || p !== this.player) return;
        if (!p.path.length) this.save();
      }
    }
    if (!p.stepFrom && p.path.length) {
      const [nx, ny] = p.path.shift();
      if (!this.isWalk(this.tileAt(nx, ny))) { p.path = []; return; }
      p.stepFrom = [p.x, p.y];
      p.stepT = 0;
      p.dir = nx > p.x ? 'right' : nx < p.x ? 'left' : ny > p.y ? 'down' : 'up';
      p.x = nx; p.y = ny;
      if ((p.x + p.y) % 2 === 0) sfx.step();
      if (!p.path.length && p.onArrive) { const f = p.onArrive; p.onArrive = null; setTimeout(f, 150); }
    }
  }

  // ---------------------------------------------------------------- render
  render() {
    const b = this.b;
    b.imageSmoothingEnabled = false;
    b.fillStyle = PAL[C.blue];
    b.fillRect(0, 0, this.CW, this.H);
    this.buttons = [];

    if (this.mode === 'loading') this.renderLoading();
    else if (this.mode === 'title') this.renderTitle();
    else if (this.mode === 'play') this.renderPlay();
    else if (this.mode === 'rapids') this.renderRapids();
    else if (this.mode === 'win') this.renderWin();
    else if (this.mode === 'over') this.renderOver();

    const ctx = this.ctx;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this.buf, 0, 0, this.canvas.width, this.canvas.height);
  }

  renderLoading() {
    const b = this.b;
    drawText(b, 'SEARCHING FOR DRIFTWOOD', 8, 24, PAL[C.lblue], 2);
    if (this.modeT > 0.7) drawText(b, 'FOUND DRIFTWOOD RIVER', 8, 48, PAL[C.lblue], 2);
    if (this.modeT > 1.2) drawText(b, 'LOADING', 8, 72, PAL[C.lblue], 2);
    if (this.modeT > 2.2) drawText(b, 'READY.', 8, 96, PAL[C.lblue], 2);
    if (Math.floor(this.time * 3) % 2) { b.fillStyle = PAL[C.lblue]; b.fillRect(8, this.modeT > 2.2 ? 116 : 96, 10, 14); }
  }

  statusBar() {
    const b = this.b;
    b.fillStyle = PAL[C.black];
    b.fillRect(0, 0, this.CW, VIEW_Y);
    if (this.mode === 'play' || this.mode === 'rapids') {
      drawText(b, 'DAY ' + this.day, 4, 1, PAL[C.white], 2);
      if (this.mode === 'play') {
        for (let i = 0; i < MAX_LIVES; i++) drawText(b, '♥', 80 + i * 12, 1, PAL[i < this.lives ? C.lred : C.dgrey], 2);
        const blink = Math.floor(this.time * 4) % 2;
        const bar = (label, v, y, low, cols) => {
          drawText(b, label, 120, y, PAL[v < low && blink ? C.lred : C.lgrey], 1);
          b.fillStyle = PAL[C.dgrey]; b.fillRect(158, y, 104, 7);
          b.fillStyle = PAL[v > 60 ? cols[0] : v > low ? cols[1] : C.lred];
          if (v >= low || blink) b.fillRect(160, y + 1, Math.round(v), 5);
        };
        bar('HEALTH', this.energy, 0, 25, [C.lgreen, C.yellow]);
        bar('ENERGY', this.stamina, 8, TIRED_WARN, [C.cyan, C.yellow]);
        const hp = this.pressedT > 0 && this.pressed === '?';
        drawText(b, '?', 272, 1, PAL[hp ? C.white : C.yellow], 2);
      } else {
        let s = '';
        for (let i = 0; i < this.r.maxHp; i++) s += i < this.r.hp ? '♥' : ' ';
        drawText(b, 'RAFT', 100, 1, PAL[C.lgrey], 2);
        drawText(b, s, 154, 1, PAL[C.lred], 2);
      }
    } else {
      drawText(b, 'DRIFTWOOD RIVER', 4, 1, PAL[C.lblue], 2);
    }
    drawText(b, isMuted() ? 'x' : '♪', W - 22, 1, PAL[isMuted() ? C.dgrey : C.yellow], 2);
  }

  messagePanel() {
    const b = this.b;
    const y0 = this.MSG_Y;
    b.fillStyle = PAL[C.black]; b.fillRect(this.PX, y0 - 2, W, this.msgLines * 16 + 4);
    const lines = this.messages.slice(-this.msgLines);
    lines.forEach((m, i) => {
      const newest = i === lines.length - 1;
      const age = this.time - m.t;
      const chars = Math.floor(age * 60);
      drawText(b, m.text.slice(0, Math.max(0, chars)), this.PX + 4, y0 + i * 16 + 1, PAL[newest ? C.white : C.lblue], 2);
    });
  }

  inventoryPanel() {
    const b = this.b;
    const items = Object.keys(this.inv).filter(k => this.inv[k] > 0).map(k => (this.inv[k] > 1 ? k + 'x' + this.inv[k] : k));
    const text = items.length ? items.join(', ') : 'NOTHING';
    const load = this.load();
    const label = load >= 6 ? 'VERY HEAVY: ' : load >= 3 ? 'HEAVY: ' : 'BAG: ';
    const col = load >= 6 ? C.lred : load >= 3 ? C.yellow : C.lgrey;
    let line = label + text;
    if (line.length > COLS2) {
      // squeeze onto one line: drop items from the end and show how many are hidden
      let shownItems = items.slice();
      while (shownItems.length > 1 && (label + shownItems.join(', ') + ' +' + (items.length - shownItems.length)).length > COLS2) shownItems.pop();
      line = label + shownItems.join(', ') + ' +' + (items.length - shownItems.length);
      if (line.length > COLS2) line = line.slice(0, COLS2);
    }
    drawText(b, line, this.PX + 4, this.INV_Y, PAL[col], 2);
  }

  drawButtons(list) {
    const b = this.b;
    let shown = list;
    if (list.length > this.maxButtons) {
      // more actions than rows: page through them with a MORE button
      const key = list.map(a => a.label).join('|');
      if (key !== this.btnKey) { this.btnKey = key; this.btnPage = 0; }
      const per = this.maxButtons - 1, pages = Math.ceil(list.length / per);
      this.btnPage %= pages;
      shown = list.slice(this.btnPage * per, this.btnPage * per + per);
      shown.push({ label: 'MORE... (' + (this.btnPage + 1) + '/' + pages + ')', more: true, fn: () => { this.btnPage++; } });
    }
    shown.forEach((a, i) => {
      const x = this.PX + 4, y = this.BTN_Y + i * (this.BTN_H + 4), w = W - 8, h = this.BTN_H;
      const pressed = this.pressedT > 0 && this.pressed === a.label;
      const enabled = a.enabled !== false;
      b.fillStyle = PAL[pressed ? C.lblue : C.blue]; b.fillRect(x, y, w, h);
      b.fillStyle = PAL[enabled ? C.lblue : C.dgrey];
      b.fillRect(x, y, w, 2); b.fillRect(x, y + h - 2, w, 2); b.fillRect(x, y, 2, h); b.fillRect(x + w - 2, y, 2, h);
      const col = pressed ? C.blue : enabled ? (a.more ? C.yellow : C.white) : C.grey;
      drawText(b, a.label, x + Math.floor((w - a.label.length * CHAR_W * 2) / 2), y + Math.floor((h - 14) / 2), PAL[col], 2);
      this.buttons.push({ ...a, x, y, w, h });
    });
  }

  // ---------- title
  renderTitle() {
    const b = this.b;
    this.statusBar();
    // animated river backdrop
    b.save();
    b.beginPath(); b.rect(0, VIEW_Y, W, VIEW_H); b.clip();
    const fake = { dist: this.time * 40, x: 160 };
    this.drawRiverScene(fake, false);
    b.restore();
    // title lettering with a raster colour cycle
    const ramp = [C.blue, C.lblue, C.cyan, C.white, C.cyan, C.lblue];
    const t1 = 'DRIFTWOOD', t2 = 'RIVER';
    b.fillStyle = PAL[C.black]; b.fillRect(36, 34, 248, 82);
    b.fillStyle = PAL[C.lblue]; b.fillRect(36, 34, 248, 2); b.fillRect(36, 114, 248, 2);
    for (let i = 0; i < t1.length; i++) {
      const col = PAL[ramp[(i + Math.floor(this.time * 8)) % ramp.length]];
      drawText(b, t1[i], 52 + i * 24 + 2, 42 + 2, PAL[C.black], 4);
      drawText(b, t1[i], 52 + i * 24, 42, col, 4);
    }
    drawText(b, t2, 100 + 2, 80 + 2, PAL[C.black], 4);
    drawText(b, t2, 100, 80, PAL[C.yellow], 4);
    b.fillStyle = PAL[C.black]; b.fillRect(0, VIEW_Y + VIEW_H - 22, W, 22);
    drawText(b, 'A STRANDED-CASTAWAY ADVENTURE', 74, VIEW_Y + VIEW_H - 15, PAL[C.lgrey], 1);

    if (this.helpPage >= 0) {
      const pages = [
        'TAP THE MAP TO WALK. TAP A TREE, BUSH OR OTHER THING TO WALK UP TO IT.',
        'BUTTONS BELOW CHANGE WITH WHERE YOU STAND - THEY ARE YOUR ACTIONS.',
        'WATCH YOUR ENERGY. EAT, AND REST AT A FIRE. STUCK? TAP HINT.',
      ];
      this.messages = wrap(pages[this.helpPage], COLS2).map(t => ({ text: t, t: -99 }));
    } else {
      this.messages = [
        { text: 'BUILD A RAFT. ESCAPE THE', t: -99 },
        { text: 'RIVER. TAP TO PLAY.', t: -99 },
      ];
    }
    this.messagePanel();
    const list = [];
    if (this.helpPage >= 0) {
      list.push({ label: this.helpPage < 2 ? 'NEXT' : 'GOT IT', fn: () => { this.helpPage = this.helpPage < 2 ? this.helpPage + 1 : -1; } });
    } else {
      if (this.hasSave()) list.push({ label: 'CONTINUE', fn: () => { if (!this.load()) this.newGame(); } });
      list.push({ label: 'NEW GAME', fn: () => this.newGame() });
      list.push({ label: 'HOW TO PLAY', fn: () => { this.helpPage = 0; } });
      list.push({ label: isMuted() ? 'SOUND: OFF' : 'SOUND: ON', fn: () => setMuted(!isMuted()) });
    }
    this.drawButtons(list);
  }

  // ---------- play
  renderPlay() {
    const b = this.b;
    this.statusBar();
    const { sx, sy } = this.screenOf();
    const g = this.grid();
    const ox0 = sx * SW, oy0 = sy * SH;
    const shx = this.shake > 0 ? Math.round((Math.random() - 0.5) * 6) : 0;
    const shy = this.shake > 0 ? Math.round((Math.random() - 0.5) * 4) : 0;
    b.save();
    b.beginPath(); b.rect(0, VIEW_Y, W, VIEW_H); b.clip();
    b.translate(shx, VIEW_Y + shy);
    const wf = this.frame % 8;
    for (let ty = 0; ty < SH; ty++) {
      for (let tx = 0; tx < SW; tx++) {
        const wx = ox0 + tx, wy = oy0 + ty;
        const t = g[wy][wx];
        this.drawTile(t, wx, wy, tx * TILE, ty * TILE, wf);
      }
    }
    // focus marker
    if (this.focus) {
      const fx = (this.focus.x - ox0) * TILE, fy = (this.focus.y - oy0) * TILE;
      if (Math.floor(this.time * 4) % 2) {
        b.fillStyle = PAL[C.white];
        b.fillRect(fx, fy, 4, 1); b.fillRect(fx, fy, 1, 4);
        b.fillRect(fx + 12, fy, 4, 1); b.fillRect(fx + 15, fy, 1, 4);
        b.fillRect(fx, fy + 15, 4, 1); b.fillRect(fx, fy + 12, 1, 4);
        b.fillRect(fx + 12, fy + 15, 4, 1); b.fillRect(fx + 15, fy + 12, 1, 4);
      }
    }
    // path target marker
    const p = this.player;
    if (p.path.length) {
      const [lx, ly] = p.path[p.path.length - 1];
      const mx = (lx - ox0) * TILE, my = (ly - oy0) * TILE;
      b.fillStyle = PAL[C.yellow];
      b.fillRect(mx + 6, my + 7, 4, 2); b.fillRect(mx + 7, my + 6, 2, 4);
    }
    // the hero
    const moving = !!p.stepFrom || p.path.length > 0;
    const f2 = moving && Math.floor(p.walkT * 8) % 2;
    let name = { down: 'heroDown', up: 'heroUp', right: 'heroSide', left: 'heroSide' }[p.dir] + (f2 ? '2' : '1');
    if (p.dir === 'left') name += 'L';
    b.drawImage(sprite(name), Math.round(p.px - ox0 * TILE) + 4, Math.round(p.py - oy0 * TILE) - 1);

    this.caveDarkness(p.px + 8, p.py + 8);
    b.restore();

    // dawn fade after resting
    if (this.fade > 0) {
      b.globalAlpha = clamp(this.fade / 1.6, 0, 1);
      b.fillStyle = PAL[C.black]; b.fillRect(0, VIEW_Y, W, VIEW_H);
      b.globalAlpha = 1;
    }
    // location caption
    const where = this.placeName();
    b.fillStyle = PAL[C.black]; b.fillRect(0, VIEW_Y + VIEW_H - 9, where.length * CHAR_W + 6, 9);
    drawText(b, where, 3, VIEW_Y + VIEW_H - 8, PAL[C.yellow], 1);

    this.messagePanel();
    this.inventoryPanel();
    this.drawButtons(this.contextActions());
  }

  placeName() {
    const p = this.player;
    if (this.inCave()) return 'THE CAVE';
    if (this.tileAt(p.x, p.y) === '=') return 'LOG BRIDGE';
    if (p.x <= 5) return 'WEST BANK';
    if (p.x >= 14) return 'EAST BANK';
    if (p.x >= 7 && p.x <= 11) return 'THE ISLAND';
    return 'THE RIVER';
  }

  drawTile(t, wx, wy, x, y, wf) {
    const b = this.b;
    const G = (type) => b.drawImage(groundTile(type, wx, wy, wf), x, y);
    const S = (name) => b.drawImage(sprite(name), x, y);
    switch (t) {
      case '.': G('grass'); break;
      case ',': G('tall'); break;
      case 'f': G('flowers'); break;
      case 'b': G('sand'); break;
      case 'p': G('pebbles'); break;
      case 'w': case 'g': case 's': G(t); break;
      case 'C': G('cliff'); break;
      case 'c': {
        G('cliff');
        b.fillStyle = PAL[C.black];
        b.fillRect(x + 4, y + 4, 8, 12); b.fillRect(x + 2, y + 7, 12, 9); b.fillRect(x + 6, y + 2, 4, 2);
        break;
      }
      case 'K': G('cavewall'); break;
      case 'k': G('cavefloor'); break;
      case '=': G('bridge'); break;
      case 'u': G('grass'); S('stump'); break;
      case 'T': G('grass'); S('tree'); break;
      case 'Y': G('grass'); S('sapling'); break;
      case 'V': G('grass'); S('vines'); break;
      case 'D': G('grass'); S('deadtree'); break;
      case 'B': G('grass'); S(this.emptyBushes[this.player.map + wx + ',' + wy] ? 'bushEmpty' : 'bush'); break;
      case 'r': G('cavefloor'); S('rock'); break;
      case 'W': G('sand'); S('wreck'); break;
      case 'F': {
        G('grass');
        if (!this.flags.fire) { S('firepit'); break; }
        const f = Math.floor(this.time * 6) % 2;
        if (this.fireFuel < FIRE_LOW) S(f && Math.floor(this.time * 2) % 2 ? 'flame2' : 'firepit');
        else S(f ? 'flame1' : 'flame2');
        break;
      }
      case 'L': {
        G('sand');
        const raft = this.raft;
        if (raft.logs) S(['raft', 'raft1', 'raft2'][raft.vines]);
        else if (raft.logCount) {
          // logs laid side by side, left to right
          const wpx = Math.round(16 * raft.logCount / RAFT_LOGS);
          b.drawImage(sprite('raft'), 0, 0, wpx, 16, x, y, wpx, 16);
        }
        S('stake');
        break;
      }
      case '_': G('w'); S('looselogs'); break;
      case 'H': G('cavefloor'); S(this.flags.chest ? 'chestopen' : 'chest'); break;
      default: G('grass');
    }
  }

  caveDarkness(cx, cy) {
    // the cave tunnel stays black until your torch is close enough to light it
    const b = this.b;
    const torch = this.count('TORCH') > 0;
    const flick = Math.sin(this.time * 13) * 2 + Math.sin(this.time * 7.3) * 2;
    const r1 = 22 + flick, r2 = 38 + flick;
    b.fillStyle = PAL[C.black];
    for (let ty = 0; ty < SH; ty++) for (let tx = 0; tx < SW; tx++) {
      if (!CAVE_TILES.has(this.world[ty][tx])) continue;
      for (let y = ty * TILE; y < ty * TILE + TILE; y += 2) for (let x = tx * TILE; x < tx * TILE + TILE; x += 2) {
        if (torch) {
          const d = Math.hypot(x + 1 - cx, y + 1 - cy);
          if (d < r1) continue;
          if (d < r2 && (d - r1) / (r2 - r1) < (((x >> 1) + (y >> 1)) % 2 === 0 ? 0.33 : 0.66)) continue;
        }
        b.fillRect(x, y, 2, 2);
      }
    }
  }

  // ---------- rapids
  drawRiverScene(r, withRaft) {
    const b = this.b;
    const RY = VIEW_H - 64;
    // draw in 2px rows (fat pixels)
    for (let sy = 0; sy < VIEW_H; sy += 2) {
      const wy = r.dist + (RY - sy);
      const { cx, half } = this.river(wy);
      const l = Math.round(cx - half), rr = Math.round(cx + half);
      const yy = VIEW_Y + sy;
      // banks
      const row = Math.floor(wy / 2);
      b.fillStyle = PAL[C.green]; b.fillRect(0, yy, l - 6, 2); b.fillRect(rr + 6, yy, W - rr - 6, 2);
      b.fillStyle = PAL[C.yellow]; b.fillRect(l - 6, yy, 6, 2); b.fillRect(rr, yy, 6, 2);
      b.fillStyle = PAL[C.blue]; b.fillRect(l, yy, rr - l, 2);
      // bank texture
      for (let k = 0; k < 4; k++) {
        const h1 = hash(row, k, 11);
        if (h1 < 0.5) {
          b.fillStyle = PAL[h1 < 0.15 ? C.lgreen : h1 < 0.3 ? C.dgrey : C.lgreen];
          const side = k % 2 ? hash(row, k, 12) * (l - 8) : rr + 8 + hash(row, k, 12) * (W - rr - 8);
          b.fillRect(Math.floor(side / 2) * 2, yy, 2, 2);
        }
      }
      // water streaks
      for (let k = 0; k < 3; k++) {
        const h2 = hash(row, k, 21);
        if (h2 < 0.25) {
          const sxp = l + 4 + hash(row, k, 22) * (rr - l - 12);
          b.fillStyle = PAL[h2 < 0.06 ? C.white : C.lblue];
          b.fillRect(Math.floor(sxp / 2) * 2, yy, 6, 2);
        }
      }
      b.fillStyle = PAL[C.lblue]; b.fillRect(l, yy, 2, 2); b.fillRect(rr - 2, yy, 2, 2);
    }
    // trees along banks every so often
    const step = 48;
    const base = Math.floor((r.dist - 40) / step);
    for (let i = base; i < base + 6; i++) {
      const wy = i * step;
      const sy = RY - (wy - r.dist);
      const { cx, half } = this.river(wy);
      for (const side of [-1, 1]) {
        const off = 16 + hash(i, side + 5, 31) * 50;
        const tx = side < 0 ? cx - half - 6 - off : cx + half + 6 + off - 16;
        if (hash(i, side, 32) < 0.7) this.b.drawImage(sprite('tree'), Math.round(tx), Math.round(VIEW_Y + sy - 16));
      }
    }
    if (!withRaft) return;
    // obstacles
    for (const o of r.obs) {
      const sy = RY - (o.wy - r.dist);
      if (sy < -20 || sy > VIEW_H + 10) continue;
      if (o.kind === 'rock') {
        b.fillStyle = PAL[C.white];
        const foam = Math.floor(this.time * 8) % 2;
        b.fillRect(Math.round(o.x) - 9, VIEW_Y + sy + 3 + foam, 4, 2); b.fillRect(Math.round(o.x) + 5, VIEW_Y + sy + 3 + (1 - foam), 4, 2);
        b.drawImage(sprite('rock'), Math.round(o.x - 8), Math.round(VIEW_Y + sy - 12));
      } else {
        b.drawImage(sprite('floatlog'), Math.round(o.x - 8), Math.round(VIEW_Y + sy - 8));
        b.drawImage(sprite('floatlog'), Math.round(o.x), Math.round(VIEW_Y + sy - 8));
      }
    }
    // the settlement at the finish
    const finishSy = RY - (r.len - r.dist);
    if (finishSy > -40) {
      const { cx, half } = this.river(r.len);
      const dx = Math.round(cx + half - 30);
      for (let i = 0; i < 3; i++) b.drawImage(sprite('dock'), dx + i * 16 - 16, Math.round(VIEW_Y + finishSy - 8));
      b.drawImage(sprite('hut'), Math.round(cx + half + 12), Math.round(VIEW_Y + finishSy - 30));
      b.drawImage(sprite('hut'), Math.round(cx + half + 32), Math.round(VIEW_Y + finishSy - 6));
      b.drawImage(sprite('hut'), Math.round(cx - half - 40), Math.round(VIEW_Y + finishSy - 20));
    }
    // raft + hero
    const blink = r.inv > 0 && Math.floor(this.time * 12) % 2;
    if (!blink) {
      const nm = r.tilt < -0.3 ? 'heroRaftL' : r.tilt > 0.3 ? 'heroRaftR' : 'heroRaft';
      const bob = Math.round(Math.sin(this.time * 6));
      b.fillStyle = PAL[C.white];
      if (Math.floor(this.time * 10) % 2) b.fillRect(Math.round(r.x) - 8, VIEW_Y + RY + 7, 16, 2);
      b.drawImage(sprite(nm), Math.round(r.x - 8), VIEW_Y + RY - 8 + bob);
    }
  }

  renderRapids() {
    const b = this.b;
    this.statusBar();
    const r = this.r;
    b.save();
    b.beginPath(); b.rect(0, VIEW_Y, W, VIEW_H); b.clip();
    if (this.shake > 0) b.translate(Math.round((Math.random() - 0.5) * 6), 0);
    this.drawRiverScene(r, true);
    b.restore();

    this.messagePanel();
    // progress bar in place of the bag
    const pct = clamp(r.dist / r.len, 0, 1);
    drawText(b, 'DOWNRIVER', this.PX + 4, this.INV_Y, PAL[C.lgrey], 2);
    b.fillStyle = PAL[C.dgrey]; b.fillRect(this.PX + 118, this.INV_Y, 196, 14);
    b.fillStyle = PAL[C.cyan]; b.fillRect(this.PX + 120, this.INV_Y + 2, Math.round(192 * pct), 10);

    // two big hold-to-steer buttons
    const y = this.BTN_Y, h = Math.max(60, this.H - this.BTN_Y - 8);
    for (const [label, dir, x] of [['◀ LEFT', -1, this.PX + 4], ['RIGHT ▶', 1, this.PX + 164]]) {
      let held = false;
      for (const p of this.pointers.values()) if (p.x >= x && p.x < x + 152 && p.y >= y && p.y < y + h) held = true;
      b.fillStyle = PAL[held ? C.lblue : C.blue]; b.fillRect(x, y, 152, h);
      b.fillStyle = PAL[C.lblue];
      b.fillRect(x, y, 152, 2); b.fillRect(x, y + h - 2, 152, 2); b.fillRect(x, y, 2, h); b.fillRect(x + 150, y, 2, h);
      if (r.noPaddle) {
        drawText(b, 'NO PADDLE', x + Math.floor((152 - 9 * 12) / 2), y + Math.floor(h / 2) - 7, PAL[C.grey], 2);
        continue;
      }
      drawText(b, label, x + Math.floor((152 - label.length * 12) / 2), y + Math.floor(h / 2) - 7, PAL[held ? C.blue : C.white], 2);
      this.buttons.push({ label, hold: dir, x, y, w: 152, h, fn: () => {} });
    }
  }

  // ---------- game over
  renderOver() {
    const b = this.b;
    this.statusBar();
    b.save();
    b.beginPath(); b.rect(0, VIEW_Y, W, VIEW_H); b.clip();
    this.drawRiverScene({ dist: this.time * 4, x: 160 }, false);
    b.restore();
    b.fillStyle = PAL[C.black]; b.fillRect(20, VIEW_Y + 24, 280, 128);
    b.fillStyle = PAL[C.red]; b.fillRect(20, VIEW_Y + 24, 280, 2); b.fillRect(20, VIEW_Y + 150, 280, 2);
    const flash = Math.floor(this.time * 3) % 2 ? C.lred : C.red;
    drawText(b, 'GAME OVER', 106, VIEW_Y + 36, PAL[flash], 2);
    const why = this.overReason || 'ALL 3 LIVES LOST';
    drawText(b, why, Math.floor((W - why.length * 12) / 2), VIEW_Y + 66, PAL[C.white], 2);
    drawText(b, 'DAYS SURVIVED: ' + this.day, 64, VIEW_Y + 90, PAL[C.white], 2);
    drawText(b, 'THE RIVER WINS... THIS TIME.', 76, VIEW_Y + 124, PAL[C.lgrey], 1);
    this.messagePanel();
    this.drawButtons([{ label: 'TRY AGAIN', fn: () => this.newGame() }, { label: 'TITLE SCREEN', fn: () => { this.messages = []; this.setMode('title'); } }]);
  }

  // ---------- win
  renderWin() {
    const b = this.b;
    this.statusBar();
    b.save();
    b.beginPath(); b.rect(0, VIEW_Y, W, VIEW_H); b.clip();
    this.drawRiverScene({ dist: this.time * 8, x: 160 }, false);
    b.restore();
    b.fillStyle = PAL[C.black]; b.fillRect(20, VIEW_Y + 24, 280, 128);
    b.fillStyle = PAL[C.yellow]; b.fillRect(20, VIEW_Y + 24, 280, 2); b.fillRect(20, VIEW_Y + 150, 280, 2);
    const ramp = [C.yellow, C.white, C.cyan, C.lgreen];
    drawText(b, 'YOU ESCAPED!', 88, VIEW_Y + 36, PAL[ramp[Math.floor(this.time * 6) % ramp.length]], 2);
    drawText(b, 'DAYS ON THE RIVER: ' + this.day, 52, VIEW_Y + 66, PAL[C.white], 2);
    drawText(b, 'ACTIONS TAKEN: ' + this.actions, 52, VIEW_Y + 86, PAL[C.white], 2);
    const rank = this.day <= 2 ? 'MASTER RAFTER' : this.day <= 4 ? 'RIVER GUIDE' : this.day <= 7 ? 'SURVIVOR' : 'CASTAWAY';
    drawText(b, 'RANK: ' + rank, 52, VIEW_Y + 116, PAL[C.yellow], 2);
    this.messagePanel();
    this.drawButtons([{ label: 'PLAY AGAIN', fn: () => this.newGame() }, { label: 'TITLE SCREEN', fn: () => { this.messages = []; this.setMode('title'); } }]);
  }
}
