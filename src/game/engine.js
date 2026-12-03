import { PAL, C } from './palette.js';
import { drawText, wrap, CHAR_W } from './font.js';
import { initArt, sprite, groundTile, hash, TILE } from './art.js';
import {
  buildWorld, SW, SH, START, CAVE_INSIDE, CAVE_OUTSIDE, DEAD_TREE,
  BRIDGE_ROW, BRIDGE_X0, BRIDGE_X1, CROSSING_ROW, CROSSING_X0, CROSSING_X1, LAUNCH_SHORE, walkable, CAVE_TILES, NAMES,
  buildWorld2, L2, L2_NAMES, buildWorld3, L3, L3_NAMES, buildWorld4, L4, L4_NAMES,
} from './map.js';
import { MAP6, L6, L6_NAMES, isWalk6, setup6, update6, actions6, hint6, place6, drawTile6, drawExtras6, onRest6, updateBall, renderBall, drawVillageScene, drawTraderScene } from './level6.js';
import { MAP5, L5, L5_NAMES, isWalk5, setup5, update5, actions5, hint5, place5, drawTile5, drawExtras5, onRest5, onStep5, nearLava } from './level5.js';
import { unlockAudio, sfx, playMusic, stopMusic, setMuted, isMuted, suspendAudio, resumeAudio } from './audio.js';

const W = 320;
const VIEW_Y = 0, VIEW_H = SH * TILE; // map at the very top (320 tall)
// the status bar sits UNDER the map, clear of the iPhone's notch and status bar
const STATUS_Y = VIEW_Y + VIEW_H, STATUS_H = 16;
// the map view is zoomed: it shows ZOOM_SRC world pixels across, scaled up 1.5x.
// The internal buffer is drawn at 2x, so 1.5x lands on exact whole pixels (3 per world pixel).
const ZOOM = 1.5;
const ZOOM_SRC = 213;                 // world pixels visible across (and down)
const ZOOM_DST = ZOOM_SRC * ZOOM;     // 319.5 logical pixels on screen
const RES = 2;                        // internal resolution multiplier
const SAVE_KEY = 'driftwood-river-v6';
const MAX_LIVES = 3;
const PROGRESS_KEY = 'driftwood-river-progress'; // highest level completed (kept across new games)
const DRINK_MAX = 6;          // energy from the first drink
const DRINK_STEPS = [6, 4, 2, 1, 0];
const DRINK_RESET = 40;
const DROWN_CHANCE = 0.3;
const TIRED_LIMIT = 20;       // below this ENERGY, heavy work is impossible
const TIRED_WARN = 32;        // warn the player when energy drops below this
const HEAVY = ['CHOP TREE FOR A LOG', 'CHOP THE DEAD TREE', 'GO FISHING', 'PLACE A LOG', 'LAY A LOG', 'LAY ANOTHER LOG', 'CARVE A PADDLE', 'REPAIR RAFT', 'PRY OFF PLANKS', 'REPAIR A STAIR', 'CARVE OARS', 'PATCH THE DINGHY', 'PRY NAILS', 'PATCH THE LEAK', 'WORK THE PUMP', 'SPLICE THE ROPE', 'RAISE THE STORM SAIL', 'WEDGE A SPAR', 'LAY A SPAR', 'LASH THE FRAME', 'CARVE AND FIT', 'REPAIR THE GLIDER'];
const RAFT_LOGS = 6;
const POISON_CHANCE = 0.8;    // level 2 island berries
const POISON_TICKS = 5;       // how many times the poison bites
const POISON_EVERY = 4;       // seconds between bites
const POISON_DMG = 4;         // health lost per bite
const RIVER_LEN = 4200;       // rapids length (shorter than before)
const SEA_LEN = 3400;
const STORM_LEN = 3800;
const SKY_LEN = 3200;
const TUNNEL_LEN = 3600;
const READ_TIME = 1.8;
const CANOE_LEN = 3400;      // fleeing the boulder         // gliding down to the shore
const GULP_EVERY = 40;        // seconds between the whale's gulps
const GULP_FAST = 20;         // ...once the glider is built, the whale gets restless
const GULP_WARN = 8;       // steering the ship home
const FLOOD_RATE = 0.9;       // % per second while the leak is open
const PUMP_AMOUNT = 18;       // % removed per pump         // rowing out to the ship
// tide cycle (seconds of play): low -> rising -> high -> falling
const TIDE_LOW = 45, TIDE_RISE = 10, TIDE_HIGH = 35, TIDE_FALL = 10;
const TIDE_CYCLE = TIDE_LOW + TIDE_RISE + TIDE_HIGH + TIDE_FALL;
const FIRE_LIGHT = 150;       // seconds of play a fresh fire burns
const FIRE_STICK = 90;        // fuel from one stick
const FIRE_LOG = 240;         // fuel from one log
const FIRE_MAX = 300;
const FIRE_NIGHT = 70;        // fuel a night's sleep uses up
const FIRE_LOW = 25;          // warn when fuel drops below this
// how heavy each item is to carry (logs dominate)
const WEIGHT = { 'COFFEE FRUIT': 0.05, BASKET: 0.2, STONE: 0.8, BRANCH: 0.3, 'DIGGING STICK': 0.3, 'WOODEN PEG': 0.05, 'VILLAGE JAR': 1.6, 'CLAY JAR': 0.2, 'FULL JAR': 0.5, BLANKET: 0.3, HEADDRESS: 0.2, 'OBSIDIAN BLADE': 0.1, TAMALES: 0.1, PAPAYA: 0.1, ROCK: 0.8, 'RED GEM': 0.1, 'MAGNIFYING GLASS': 0.1, 'DRY MOSS': 0.05, 'RAW MUSHROOM': 0.05, 'ROAST MUSHROOM': 0.05, FEATHER: 0, SPAR: 1, LANTERN: 0.3, 'LIT LANTERN': 0.3, JAR: 0.1, 'GLOW JAR': 0.2, PEPPER: 0.05, 'FRAYED ROPE': 0.2, CANVAS: 0.4, HAMMER: 0.3, NAILS: 0.05, 'ROPE COIL': 0.4, 'OIL FLASK': 0.3, KNIFE: 0.1, PLANK: 0.8, DRIFTWOOD: 0.4, 'OIL CAN': 0.5, 'RAW SHELLFISH': 0.1, 'COOKED SHELLFISH': 0.1, LOG: 1, VINES: 0.3, PADDLE: 0.4, 'RAW FISH': 0.1, 'COOKED FISH': 0.1, ROPE: 0.2 };     // chance a failed run costs a life instead of a day       // seconds of play before water satisfies again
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
    this.mapBuf = document.createElement('canvas');
    this.mapBuf.width = SW * TILE; this.mapBuf.height = SH * TILE;
    this.mapCtx = this.mapBuf.getContext('2d');
    this.camX = 0; this.camY = 0; this.panX = 0; this.panY = 0; this.drag = null;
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
      this.H = STATUS_Y + STATUS_H;          // 336
      this.PX = W;                           // panel x
    } else {
      this.CW = W;
      this.H = clamp(Math.round((W * ah) / aw), 520, 760);
      this.PX = 0;
    }
    this.scale = Math.min(aw / this.CW, ah / this.H);
    const dpr = window.devicePixelRatio || 1;
    this.buf.width = this.CW * RES; this.buf.height = this.H * RES;
    this.canvas.style.width = Math.floor(this.CW * this.scale) + 'px';
    this.canvas.style.height = Math.floor(this.H * this.scale) + 'px';
    this.canvas.width = Math.floor(this.CW * this.scale * dpr);
    this.canvas.height = Math.floor(this.H * this.scale * dpr);
    this.layout();
  }

  layout() {
    // square map on top, then 3 message lines, a one-line bag and the action buttons
    // as many message lines as fit while leaving room for five action buttons
    const top = this.landscape ? 4 : STATUS_Y + STATUS_H + 4;
    this.msgLines = clamp(Math.floor((this.H - 4 - top - 24 - 150) / 16), 3, 6);
    this.MSG_Y = this.landscape ? 4 : STATUS_Y + STATUS_H + 4;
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
      if (this.mode === 'play' && !this.drag && p.x < W && p.y >= VIEW_Y && p.y < VIEW_Y + VIEW_H) {
        // could be a tap (walk) or a drag (look around) - decide on release
        this.drag = { id: e.pointerId, x: p.x, y: p.y, panX: this.panX, panY: this.panY, moved: false };
        return;
      }
      this.handleTap(p.x, p.y, e.pointerId);
    };
    this.onMove = (e) => {
      if (!this.pointers.has(e.pointerId)) return;
      e.preventDefault();
      const p = toLogical(e);
      this.pointers.set(e.pointerId, p);
      const d = this.drag;
      if (d && d.id === e.pointerId) {
        const dx = p.x - d.x, dy = p.y - d.y;
        if (!d.moved && Math.hypot(dx, dy) > 6) d.moved = true;
        if (d.moved) { this.panX = d.panX - dx / ZOOM; this.panY = d.panY - dy / ZOOM; }
      }
    };
    this.onUp = (e) => {
      this.pointers.delete(e.pointerId);
      const d = this.drag;
      if (d && d.id === e.pointerId) {
        this.drag = null;
        if (!d.moved && this.mode === 'play') this.handleTap(d.x, d.y, e.pointerId);
      }
    };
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
    this.level = 1;
    this.tideT = 0;
    this.poison = 0; this.poisonT = 0;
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
    this.player = this.makePlayer('world', this.startPos().x, this.startPos().y);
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
        inv: this.inv, flags: this.flags, raft: this.raft, bushes: this.emptyBushes, day: this.day, energy: this.energy, stamina: this.stamina, fireFuel: this.fireFuel, snapped: this.snapped, lives: this.lives, poison: this.poison, flood: this.flood, level: this.level, tideT: this.tideT, driftSpots: this.driftSpots,
        actions: this.actions, p: { map: this.player.map, x: this.player.x, y: this.player.y },
      }));
    } catch (e) { /* storage unavailable */ }
  }
  completedLevel() { try { return parseInt(localStorage.getItem(PROGRESS_KEY) || '0', 10) || 0; } catch (e) { return 0; } }
  markCompleted(level) { try { if (level > this.completedLevel()) localStorage.setItem(PROGRESS_KEY, String(level)); } catch (e) { /* ignore */ } }
  // first level not yet completed (there are 2 levels, so at most 2)
  firstOpenLevel() {
    // preview builds can unlock a level straight away
    const preview = typeof __START_LEVEL__ !== 'undefined' ? __START_LEVEL__ : 0;
    return Math.min(6, Math.max(preview, this.completedLevel() + 1));
  }
  startPos() { return this.level === 6 ? L6.START : this.level === 5 ? L5.START : this.level === 4 ? L4.CHEEK : this.level === 3 ? L3.RESPAWN : this.level === 2 ? L2.START : START; }
  // start a brand new game at a given level
  startAt(level) {
    this.newGame();
    if (level >= 2) {
      this.inv = { HATCHET: 1, FLINT: 1, LINE: 1 }; // the tools you'd have carried this far
      this.day = 0;                                 // levelComplete() moves it to day 1
      this.levelComplete(false, level);
    }
  }
  hasSave() { try { return !!localStorage.getItem(SAVE_KEY); } catch (e) { return false; } }
  clearSave() { try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* ignore */ } }
  loadSave() {
    try {
      const d = JSON.parse(localStorage.getItem(SAVE_KEY));
      this.world = d.world.map(r => r.split(''));
      this.inv = d.inv; this.flags = d.flags; this.raft = Object.assign({ logCount: 0, logs: false, vines: 0, warned: false, damaged: false, repairLogs: 0 }, d.raft || {});
      if (this.raft.logs) this.raft.logCount = RAFT_LOGS;
      this.flags.crossingLogs = this.flags.crossingLogs ?? (this.flags.crossing ? 2 : 0); this.emptyBushes = d.bushes || {};
      this.day = d.day; this.energy = d.energy; this.stamina = d.stamina ?? 100; this.tiredWarned = false;
      this.fireFuel = d.fireFuel ?? (d.flags.fire ? FIRE_LIGHT : 0); this.fireWarned = false; this.snapped = d.snapped || []; this.actions = d.actions || 0; this.lives = d.lives || MAX_LIVES;
      this.drinkGain = DRINK_MAX; this.lastDrink = -999;
      this.level = d.level || 1; this.tideT = d.tideT || 0; this.poison = d.poison || 0; this.poisonT = POISON_EVERY; this.flood = d.flood || 0; this.lurchT = 22; this.boltT = 6; this.bolt = 0; this.driftSpots = d.driftSpots || [];
      this.player = this.makePlayer(d.p.map, d.p.x, d.p.y);
      this.messages = [];
      this.focus = null;
      this.say('WELCOME BACK. DAY ' + this.day + '.');
      this.setMode('play');
      return true;
    } catch (e) { return false; }
  }

  setMode(m) {
    if (this.messages && (m === 'rapids' || m === 'ballgame')) this.flushMessages();   // action screens start with nothing left waiting
    this.mode = m;
    this.modeT = 0;
    if (m === 'title') playMusic('title');
    else if (m === 'play') playMusic('explore');
    else if (m === 'rapids') playMusic('rapids');
    else if (m === 'win' || m === 'levelup') { playMusic('title'); }
    else if (m === 'over') stopMusic();
  }

  say(text) {
    for (const line of wrap(text, COLS2)) {
      const m = this.messages, prev = m[m.length - 1];
      let t = this.time;
      const fast = this.mode === 'rapids' || this.mode === 'ballgame';   // action screens: show it now
      if (fast) this.flushMessages();
      if (prev && !fast) t = Math.max(t, prev.t + prev.text.length / 60 + 0.1);
      // the line this one would push off the panel must have been readable for a while first
      const k = m.length - this.msgLines;
      if (k >= 0 && !fast) t = Math.max(t, m[k].t + m[k].text.length / 60 + READ_TIME);
      m.push({ text: line, t });
    }
    while (this.messages.length > 24) this.messages.shift();
  }

  // lines still waiting their turn
  msgQueued() { return this.messages.some(m => m.t > this.time); }
  flushMessages() {
    const now = this.time;
    for (const m of this.messages) if (m.t > now - 2) m.t = now - 2;
  }

  grid() { return this.world; }
  get gw() { return this.world[0].length; }
  get gh() { return this.world.length; }
  isWalk(t) {
    if (this.level === 6) return isWalk6(t);
    if (this.level === 5) return isWalk5(t);
    if (this.level === 4) return t === 'n' || t === 'v';
    if (this.level === 3) return t === '#' || t === '~' || t === 'h';
    if (t === 't') return this.level === 2 && !this.tideFlooded();
    return walkable(t) || (t === 'c' && this.count('TORCH') > 0);
  }
  nameOf(t) { return (this.level === 6 && L6_NAMES[t]) || (this.level === 5 && L5_NAMES[t]) || (this.level === 4 && L4_NAMES[t]) || (this.level === 3 && L3_NAMES[t]) || (this.level === 2 && L2_NAMES[t]) || NAMES[t]; }
  floodedRows() { return this.level === 3 ? Math.round(clamp(this.flood, 0, 100) / 100 * (L3.HOLD_BOTTOM - L3.HOLD_TOP + 1)) : 0; }
  isFloodedTile(x, y) { return this.level === 3 && this.world[y] && this.world[y][x] === '~' && y > L3.HOLD_BOTTOM - this.floodedRows(); }
  kindling() { return this.level === 2 ? 'DRIFTWOOD' : 'STICK'; }
  tidePhase() {
    const t = ((this.tideT % TIDE_CYCLE) + TIDE_CYCLE) % TIDE_CYCLE;
    if (t < TIDE_LOW) return ['low', TIDE_LOW - t];
    if (t < TIDE_LOW + TIDE_RISE) return ['rising', TIDE_LOW + TIDE_RISE - t];
    if (t < TIDE_LOW + TIDE_RISE + TIDE_HIGH) return ['high', TIDE_LOW + TIDE_RISE + TIDE_HIGH - t];
    return ['falling', TIDE_CYCLE - t];
  }
  // flats are under water at high tide and while it is going out
  tideFlooded() { const ph = this.tidePhase()[0]; return ph === 'high' || ph === 'falling'; }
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
    this.player = this.makePlayer('world', this.startPos().x, this.startPos().y);
    this.save();
  }

  // ---------------------------------------------------------------- input
  handleTap(x, y) {
    // status bar sound toggle (top-right corner)
    const inStatus = y >= STATUS_Y && y < STATUS_Y + STATUS_H;
    if (inStatus && x >= 290 && x < W) { setMuted(!isMuted()); sfx.blip(); return; }
    if (inStatus && x >= 262 && x < W && this.mode === 'play') { this.pressed = '?'; this.pressedT = 0.15; sfx.select(); this.say(this.hint()); return; }

    if (x >= this.PX && x < this.PX + W && y >= this.MSG_Y - 2 && y < this.MSG_Y + this.msgLines * 16 + 2 && this.msgQueued()) { this.flushMessages(); sfx.blip(); return; }
    for (const b of this.buttons) {
      if (x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h) {
        this.flushMessages();   // acting moves the story on: show anything still waiting first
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

  // camera: keeps the castaway centred, plus any panning the player has dragged in
  updateCamera(dt, snap = false) {
    const p = this.player, maxX = this.gw * TILE - ZOOM_SRC, maxY = this.gh * TILE - ZOOM_SRC;
    const baseX = p.px + 8 - ZOOM_SRC / 2, baseY = p.py + 8 - ZOOM_SRC / 2;
    const tx = clamp(baseX + this.panX, 0, maxX), ty = clamp(baseY + this.panY, 0, maxY);
    if (!this.drag) { this.panX = tx - baseX; this.panY = ty - baseY; } // don't let panning wind up past the edges
    if (snap || Math.abs(tx - this.camX) > ZOOM_SRC || Math.abs(ty - this.camY) > ZOOM_SRC || this.drag) { this.camX = tx; this.camY = ty; }
    else { const k = Math.min(1, dt * 10); this.camX += (tx - this.camX) * k; this.camY += (ty - this.camY) * k; }
  }

  // tap on the map in screen coordinates (relative to the view's top-left)
  tapView(vx, vy) {
    const wx = Math.round(this.camX) + vx / ZOOM, wy = Math.round(this.camY) + vy / ZOOM;
    this.tapTile(Math.floor(wx / TILE), Math.floor(wy / TILE));
  }

  tapTile(tx, ty) {
    const p = this.player;
    const t = this.tileAt(tx, ty);
    if (t === null) return;
    if (CAVE_TILES.has(t) && !this.count('TORCH')) { sfx.error(); this.say("IT'S PITCH BLACK IN THERE."); return; }

    if (this.isWalk(t)) {
      this.focus = null;
      const path = this.findPath(p.x, p.y, (x, y) => x === tx && y === ty);
      if (path) { p.path = path; this.panX = 0; this.panY = 0; sfx.blip(); } else { sfx.error(); this.say("YOU CAN'T GET THERE FROM HERE."); }
      return;
    }

    // tapped an object: walk next to it, then look at it
    this.focus = { x: tx, y: ty };
    const adjacent = (x, y) => Math.abs(x - tx) + Math.abs(y - ty) === 1;
    if (adjacent(p.x, p.y)) { this.faceToward(tx, ty); this.describe(t); return; }
    const path = this.findPath(p.x, p.y, adjacent);
    if (path) { p.path = path; p.onArrive = () => { this.faceToward(tx, ty); this.describe(t); }; sfx.blip(); }
    else { this.say('THAT IS ' + (this.nameOf(t) || 'SOMETHING') + '. YOU CANNOT REACH IT.'); sfx.error(); this.focus = null; }
  }

  describe(t) {
    let d = 'YOU SEE ' + (this.nameOf(t) || 'SOMETHING ODD') + '.';
    if ((t === 't' || t === 'o' || t === 'Z') && this.level === 2 && this.tideFlooded()) d = 'THE TIDE IS IN. YOU WILL HAVE TO WAIT FOR LOW TIDE TO GET OUT THERE.';
    if (t === 'X' && this.level === 2) d = this.flags.stairs < L2.STAIRS ? 'THE LIGHTHOUSE STAIRS HAVE ROTTED THROUGH. ' + (L2.STAIRS - this.flags.stairs) + ' MORE PLANKS NEEDED.' : this.flags.lamp ? 'THE LAMP BLAZES OUT ACROSS THE SEA.' : 'THE STAIRS ARE SOUND. THE LAMP ROOM AWAITS.';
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
    if (this.level === 6) return actions6(this);
    if (this.level === 5) return actions5(this);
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
            const K = this.kindling();
            const ok = this.count(K) && this.count('FLINT');
            push({ label: 'LIGHT A FIRE', enabled: !!ok,
              why: this.level === 2 ? 'YOU NEED DRY DRIFTWOOD AND SOMETHING TO MAKE A SPARK.' : 'YOU NEED A DRY STICK AND SOMETHING TO MAKE A SPARK.',
              fn: work(2, () => {
                const relight = this.flags.everLit;
                this.flags.fire = true; this.flags.everLit = true; this.fireFuel = FIRE_LIGHT; this.fireWarned = false;
                this.give(K, -1); sfx.fire();
                this.say(relight ? 'SPARKS CATCH THE KINDLING. THE FIRE CRACKLES BACK TO LIFE.' : 'YOU STRIKE THE FLINT. THE KINDLING CATCHES - A FIRE!');
              }) });
          } else {
            const K = this.kindling();
            if (this.count(K) && this.fireFuel < FIRE_MAX - 20) push({ label: this.level === 2 ? 'ADD DRIFTWOOD TO THE FIRE' : 'ADD A STICK TO THE FIRE', fn: work(1, () => {
              this.give(K, -1); this.fireFuel = Math.min(FIRE_MAX, this.fireFuel + FIRE_STICK); this.fireWarned = false; sfx.fire();
              this.say('THE FLAMES LEAP UP AROUND THE WOOD.');
            }) });
            // not until the east crossing is finished: the island's two logs are needed for it
            if (this.count('LOG') && this.flags.crossing === 2 && this.fireFuel < FIRE_MAX - 60) push({ label: 'ADD A LOG TO THE FIRE', fn: work(2, () => {
              this.give('LOG', -1); this.fireFuel = Math.min(FIRE_MAX, this.fireFuel + FIRE_LOG); this.fireWarned = false; sfx.fire();
              this.say('A BIG LOG WILL BURN FOR A LONG TIME - BUT IT IS ONE LESS FOR YOUR RAFT.');
            }) });
            if (!this.count('TORCH')) push({ label: 'MAKE A TORCH', enabled: this.count(K) > 0,
              why: this.level === 2 ? 'YOU NEED A PIECE OF DRIFTWOOD TO MAKE A TORCH.' : 'YOU NEED ANOTHER STICK TO MAKE A TORCH.',
              fn: work(1, () => { this.give(K, -1); this.give('TORCH'); sfx.fire(); this.say('YOU WRAP A STICK WITH DRY GRASS AND LIGHT IT. A TORCH!'); }) });
            if (this.count('RAW FISH') || this.count('RAW SHELLFISH')) push({ label: 'COOK FOOD', fn: work(1, () => {
              for (const [raw, done] of [['RAW FISH', 'COOKED FISH'], ['RAW SHELLFISH', 'COOKED SHELLFISH']]) { const n = this.count(raw); if (n) { this.give(raw, -n); this.give(done, n); } }
              sfx.fire(); this.say('IT SIZZLES OVER THE COALS. DELICIOUS.');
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
            this.actions++; this.emptyBushes[k] = true; sfx.eat();
            if (this.level === 2 && Math.random() < POISON_CHANCE) {
              // the island's berries are mostly bad news
              this.feed(5); this.poison = POISON_TICKS; this.poisonT = POISON_EVERY;
              sfx.error(); this.flash = 0.2;
              this.say('BITTER... YOUR STOMACH LURCHES. THOSE BERRIES WERE POISONOUS!');
            } else {
              this.feed(25);
              this.say(this.level === 2 ? 'YOU GOT LUCKY - THESE ONES WERE SWEET. YOU FEEL STRONGER.' : 'SWEET AND JUICY. YOU FEEL STRONGER.');
            }
            this.save();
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
        case 'd':
          push({ label: 'GATHER DRIFTWOOD', fn: work(2, () => {
            this.give('DRIFTWOOD', 2); this.world[y][x] = 'b'; sfx.pickup();
            this.say('YOU GATHER AN ARMFUL OF SUN-DRIED DRIFTWOOD. THE NEXT HIGH TIDE WILL BRING MORE.');
          }) });
          break;
        case 'q':
          push({ label: 'DRINK (+' + this.drinkGain + ')', fn: () => this.drink() });
          break;
        case 'S':
          if (this.count('LINE')) push({ label: 'GO FISHING', fn: work(4, () => {
            sfx.splash();
            if (Math.random() < 0.4) { this.give('RAW FISH'); sfx.pickup(); this.say('A TUG ON THE LINE... A FAT SEA FISH!'); }
            else this.say('NOTHING BITES. THE WAVES ROLL IN.');
          }) });
          break;
        case 'o':
          if (!this.tideFlooded()) push({ label: 'SEARCH THE ROCK POOL', fn: work(3, () => {
            if (!this.flags.lensFound && !this.count('LENS') && Math.random() < 0.35) {
              this.flags.lensFound = true; this.give('LENS'); sfx.pickup();
              this.say('SOMETHING GLINTS UNDER THE WEED... A HEAVY GLASS LENS FROM THE LIGHTHOUSE!');
            } else if (Math.random() < 0.55) { this.give('RAW SHELLFISH'); sfx.pickup(); this.say('YOU PRISE SOME SHELLFISH OFF THE ROCKS. COOK THEM FIRST.'); }
            else this.say('ONLY ANEMONES AND A CROSS LITTLE CRAB.');
          }) });
          break;
        case 'Z':
          if (this.tideFlooded()) break;
          if (this.flags.wreckPlanks > 0) push({ label: 'PRY OFF PLANKS', enabled: this.count('HATCHET') > 0, why: 'YOU NEED A TOOL TO PRY THE PLANKS LOOSE.',
            fn: work(10, () => {
              const n = Math.min(2, this.flags.wreckPlanks); this.flags.wreckPlanks -= n; this.give('PLANK', n); sfx.chop(); this.shake = 0.2;
              this.say('CREAK... CRACK! YOU WRENCH ' + n + ' SOUND PLANKS FROM THE HULL. ' + (this.flags.wreckPlanks ? this.flags.wreckPlanks + ' LEFT.' : 'THAT IS THE LAST OF THEM.'));
            }) });
          if (!this.flags.hold) push({ label: 'SEARCH THE HOLD', fn: work(4, () => {
            this.flags.hold = true; this.give('OIL CAN'); this.give("SHIP'S BISCUITS"); sfx.pickup();
            this.say("IN THE FLOODED HOLD: A SEALED CAN OF LAMP OIL AND A TIN OF SHIP'S BISCUITS!");
          }) });
          break;
        case 'X':
          if (this.flags.stairs < L2.STAIRS) {
            push({ label: 'REPAIR A STAIR (' + this.flags.stairs + '/' + L2.STAIRS + ')', enabled: this.count('PLANK') > 0,
              why: 'THE ROTTEN STAIRS NEED PLANKS. THE WRECK ON THE REEF HAS SOUND TIMBER - AT LOW TIDE.',
              fn: work(6, () => {
                this.give('PLANK', -1); this.flags.stairs++; sfx.build();
                this.say(this.flags.stairs < L2.STAIRS ? 'YOU NAIL A PLANK OVER THE GAP. ' + this.flags.stairs + ' OF ' + L2.STAIRS + ' STAIRS FIXED.' : 'THE LAST STAIR IS FIXED. YOU CAN CLIMB TO THE LAMP ROOM!');
              }) });
          } else if (!this.flags.lamp) {
            if (!this.flags.lensFitted) push({ label: 'FIT THE LENS', enabled: this.count('LENS') > 0, why: 'THE LAMP HAS NO LENS. PERHAPS IT FELL... TRY THE ROCK POOLS AT LOW TIDE.',
              fn: work(2, () => { this.give('LENS', -1); this.flags.lensFitted = true; sfx.build(); this.say('THE GREAT LENS CLICKS BACK INTO ITS BRASS FRAME.'); }) });
            if (!this.flags.oil) push({ label: 'FILL THE LAMP WITH OIL', enabled: this.count('OIL CAN') > 0, why: 'THE LAMP IS DRY. THERE MAY BE OIL IN THE WRECK.',
              fn: work(1, () => { this.give('OIL CAN', -1); this.flags.oil = true; sfx.splash(); this.say('YOU POUR THE OIL INTO THE LAMP RESERVOIR.'); }) });
            push({ label: 'LIGHT THE LAMP', enabled: !!(this.flags.lensFitted && this.flags.oil && this.count('TORCH')),
              why: !this.flags.lensFitted || !this.flags.oil ? 'THE LAMP NEEDS ITS LENS AND OIL FIRST.' : 'YOU NEED A FLAME. MAKE A TORCH AT YOUR CAMP FIRE.',
              fn: work(2, () => {
                this.flags.lamp = true; this.give('TORCH', -1); sfx.fanfare(); this.shake = 0.3;
                this.say('THE LAMP ROARS INTO LIFE! ITS BEAM SWEEPS THE SEA... A SHIP TURNS TOWARDS THE LIGHT AND DROPS ANCHOR BEYOND THE REEF!');
              }) });
          }
          break;
        case 'G':
          if (!this.flags.patched) push({ label: 'PATCH THE DINGHY', enabled: this.count('DRIFTWOOD') >= 2, why: 'YOU NEED 2 PIECES OF DRIFTWOOD TO PATCH THE HOLE.',
            fn: work(6, () => { this.give('DRIFTWOOD', -2); this.flags.patched = true; sfx.build(); this.say('YOU PATCH THE HOLE AND FLIP THE DINGHY OVER. IT FLOATS!'); }) });
          if (!this.count('OARS')) push({ label: 'CARVE OARS', enabled: this.count('DRIFTWOOD') >= 2 && this.count('HATCHET') > 0, why: 'YOU NEED 2 PIECES OF DRIFTWOOD AND A HATCHET.',
            fn: work(5, () => { this.give('DRIFTWOOD', -2); this.give('OARS'); sfx.chop(); this.say('YOU SHAPE TWO ROUGH OARS FROM THE DRIFTWOOD.'); }) });
          if (this.flags.patched) push({ label: 'ROW TO THE SHIP!', enabled: !!(this.flags.lamp && this.count('OARS')),
            why: !this.flags.lamp ? 'THERE IS NO SHIP TO ROW TO. YOU NEED TO SIGNAL ONE FIRST.' : 'YOU NEED OARS TO ROW.',
            fn: () => this.startRowing() });
          break;
        // ---------------- level 4: inside the whale
        case '>':
          if (!this.flags.crate) push({ label: 'OPEN THE LAMP CRATE', fn: work(2, () => { this.flags.crate = true; this.give('LANTERN'); sfx.pickup(); this.say('A SHIP\'S LANTERN - BUT ITS OIL HAS ALL LEAKED OUT.'); }) });
          break;
        case '4':
          if (!this.flags.oil) push({ label: 'FILL A FLASK WITH OIL', fn: work(1, () => { this.flags.oil = true; this.give('OIL FLASK'); sfx.splash(); this.say('YOU CATCH THE DRIPPING LAMP OIL IN A FLASK.'); }) });
          break;
        case '-':
          if (!this.flags.sack) push({ label: 'SEARCH THE GALLEY SACK', fn: work(1, () => {
            this.flags.sack = true; this.give('JAR'); this.give("SHIP'S BISCUITS", 2); sfx.pickup();
            this.say("AN EMPTY JAR AND TWO TINS OF SHIP'S BISCUITS.");
          }) });
          break;
        case '0':
          if (this.count('JAR')) push({ label: 'SCOOP UP GLOWING PLANKTON', fn: work(1, () => {
            this.give('JAR', -1); this.give('GLOW JAR'); sfx.pickup(); this.say('THE JAR GLOWS A SOFT GREEN. NOT BRIGHT, BUT IT WILL NEVER RUN OUT.'); this.checkStage1();
          }) });
          break;
        case '6':
          push({ label: 'DRINK (+' + this.drinkGain + ')', fn: () => this.drink() });
          break;
        case '&':
          push({ label: 'SLEEP IN THE DRY CHEEK', fn: () => this.rest() });
          break;
        case '$':
          if (!this.flags.canvas) push({ label: 'PULL OUT THE CANVAS', fn: work(3, () => { this.flags.canvas = true; this.world[y][x] = 'n'; this.give('CANVAS', 2); sfx.pickup(); this.say('TWO GOOD SHEETS OF SAILCLOTH. WINGS, PERHAPS?'); }) });
          break;
        case '<':
          if (!this.flags.rope) push({ label: 'UNTANGLE THE ROPE', fn: work(3, () => { this.flags.rope = true; this.world[y][x] = 'n'; this.give('ROPE COIL'); sfx.pickup(); this.say('A GOOD COIL OF ROPE.'); }) });
          break;
        case ':':
          if (!this.flags.crate2) push({ label: 'PRY A PLANK FROM THE CRATE', enabled: this.count('HATCHET') > 0, why: 'YOU NEED A TOOL TO PRY IT LOOSE.',
            fn: work(4, () => { this.flags.crate2 = true; this.give('PLANK'); sfx.chop(); this.say('ONE SMOOTH PLANK. THE RIGHT SHAPE FOR A RUDDER.'); }) });
          break;
        case 'a':
          push({ label: 'PICK UP THE SPAR', fn: work(2, () => { this.world[y][x] = 'n'; this.give('SPAR'); sfx.pickup(); this.say('A LENGTH OF BROKEN MAST. HEAVY! YOU HAVE ' + this.count('SPAR') + '.'); }) });
          break;
        case ';':
          push({ label: 'GRAB THE FISH', fn: () => { this.actions++; this.world[y][x] = 'n'; this.give('RAW FISH'); sfx.pickup(); this.say('GOT IT! A FISH THE WHALE MISSED.'); this.save(); } });
          break;
        case '7':
          // the spar can come back out - but the gulps will drag you again
          if (this.flags.wedged) push({ label: 'PULL OUT THE SPAR', fn: work(6, () => {
            this.flags.wedged = false; this.give('SPAR'); sfx.chop(); this.shake = 0.3;
            this.say('YOU WRENCH THE SPAR FREE. CAREFUL - THE GULPS WILL DRAG YOU TOWARDS THE THROAT AGAIN UNTIL IT GOES BACK.');
          }) });
          if (!this.flags.wedged) push(this.gate(2, { label: 'WEDGE A SPAR IN THE JAWS', enabled: this.count('SPAR') > 0, why: 'YOU NEED A STRONG SPAR TO PROP THE JAWS.',
            fn: work(10, () => {
              this.give('SPAR', -1); this.flags.wedged = true; this.flags.stage = Math.max(this.flags.stage, 3); sfx.build(); this.shake = 0.4;
              this.say('YOU JAM A SPAR UPRIGHT BETWEEN TONGUE AND PALATE. THE WHALE CAN NO LONGER GULP YOU DOWN!');
            }) }));
          break;
        case '9': {
          const f = this.flags;
          if (!f.glider) {
            if (f.spars < L4.SPARS) push(this.gate(3, { label: 'LAY A SPAR (' + f.spars + '/' + L4.SPARS + ')', enabled: this.count('SPAR') > 0, why: 'THE GLIDER FRAME NEEDS ' + (L4.SPARS - f.spars) + ' MORE SPARS. MORE WASH IN WITH THE GULPS.',
              fn: work(5, () => { this.give('SPAR', -1); f.spars++; sfx.build(); this.say(f.spars < L4.SPARS ? 'YOU LAY A SPAR. ' + f.spars + ' OF ' + L4.SPARS + '.' : 'THE THREE SPARS FORM A TRIANGLE. NOW LASH THEM TOGETHER.'); }) }));
            else if (!f.framed) push(this.gate(3, { label: 'LASH THE FRAME', enabled: this.count('ROPE COIL') > 0, why: 'YOU NEED ROPE TO LASH THE FRAME.',
              fn: work(6, () => { this.give('ROPE COIL', -1); f.framed = true; sfx.build(); this.say('THE FRAME IS LASHED TIGHT. IT NEEDS WINGS.'); }) }));
            else if (f.wings < 2) push(this.gate(3, { label: 'STRETCH A WING (' + f.wings + '/2)', enabled: this.count('CANVAS') > 0, why: 'YOU NEED SAILCLOTH FOR THE WINGS.',
              fn: work(5, () => { this.give('CANVAS', -1); f.wings++; sfx.build(); this.say(f.wings < 2 ? 'ONE WING STRETCHED TAUT.' : 'BOTH WINGS ARE ON. IT NEEDS A RUDDER TO STEER.'); }) }));
            else push(this.gate(3, { label: 'CARVE AND FIT THE RUDDER', enabled: !!(this.count('PLANK') && this.count('HATCHET')), why: 'YOU NEED A PLANK AND A HATCHET.',
              fn: work(6, () => {
                this.give('PLANK', -1); f.rudder = true; f.glider = true; f.stage = 4; sfx.fanfare(); this.shake = 0.3;
                this.say('THE GLIDER IS FINISHED! THE BLOWHOLE IS RIGHT ABOVE YOU... IF ONLY YOU COULD MAKE THE WHALE SNEEZE.');
                this.gulpT = 1.5; // the whale gulps straight away - and washes something in
              }) }));
          } else if (f.damaged) push({ label: 'REPAIR THE GLIDER', enabled: this.count('SPAR') > 0, why: 'A STRUT SNAPPED. YOU NEED A SPAR TO REPLACE IT.',
            fn: work(6, () => { this.give('SPAR', -1); f.damaged = false; sfx.build(); this.say('YOU SPLINT THE BROKEN STRUT. THE GLIDER IS READY AGAIN.'); }) });
          break;
        }
        case '@': {
          const ready = this.flags.glider && !this.flags.damaged;
          push(this.gate(4, { label: 'TICKLE THE BLOWHOLE', enabled: !!(ready && this.count('FEATHER')),
            why: !ready ? 'THE GLIDER NEEDS REPAIRING FIRST.' : 'YOU NEED SOMETHING SOFT AND TICKLY. KEEP AN EYE ON WHAT THE GULPS WASH IN...',
            fn: work(3, () => this.sneeze('YOU REACH UP AND TICKLE THE INSIDE OF THE BLOWHOLE WITH THE SEAGULL FEATHER...')) }));
          break;
        }
        case '*':
          push({ label: 'PICK UP THE FEATHER', fn: () => { this.actions++; this.world[y][x] = 'n'; this.give('FEATHER'); sfx.pickup(); this.say('A LONG, SOFT SEAGULL FEATHER. PERFECT FOR TICKLING...'); this.save(); } });
          break;
        // ---------------- level 3: the ship
        case 'N':
          if (!this.flags.canvas) push({ label: 'CUT CANVAS FROM THE SAIL', enabled: !!(this.count('HATCHET') || this.count('KNIFE')), why: 'YOU NEED A BLADE TO CUT THE CANVAS.',
            fn: work(3, () => { this.flags.canvas = true; this.world[y][x] = '#'; this.give('CANVAS'); sfx.chop(); this.say('YOU HACK A STRONG SQUARE OF CANVAS FROM THE TORN SAIL.'); }) });
          break;
        case 'j':
          if (!this.flags.chest) push({ label: "OPEN THE CARPENTER'S CHEST", fn: work(1, () => { this.flags.chest = true; this.give('HAMMER'); sfx.pickup(); this.say("THE CARPENTER'S CHEST HOLDS A HAMMER - BUT NO NAILS."); }) });
          break;
        case 'U':
          if (!this.flags.crates[x + ',' + y]) push({ label: 'PRY NAILS FROM THE CRATE', enabled: this.count('HAMMER') > 0, why: 'THE NAILS ARE DRIVEN DEEP. YOU NEED A CLAW HAMMER.',
            fn: work(6, () => { this.flags.crates[x + ',' + y] = true; this.give('NAILS', 2); sfx.chop(); this.say('SCREEEK! YOU DRAW TWO GOOD NAILS FROM THE CRATE.'); }) });
          break;
        case 'I':
          if (!this.flags.leakPatched) push({ label: 'PATCH THE LEAK', enabled: !!(this.count('CANVAS') && this.count('NAILS') >= 4 && this.count('HAMMER')),
            why: 'TO PATCH IT YOU NEED CANVAS, 4 NAILS AND A HAMMER. YOU HAVE ' + (this.count('CANVAS') ? 'CANVAS, ' : 'NO CANVAS, ') + this.count('NAILS') + ' NAILS' + (this.count('HAMMER') ? ' AND A HAMMER.' : ', NO HAMMER.'),
            fn: work(10, () => {
              this.give('CANVAS', -1); this.give('NAILS', -4); this.flags.leakPatched = true; sfx.build(); this.shake = 0.3;
              this.say('BANG BANG BANG! THE CANVAS IS NAILED OVER THE SPLIT. THE SPRAY STOPS. NOW PUMP OUT THE HOLD!');
            }) });
          break;
        case 'M':
          if (this.flood > 0) push({ label: 'WORK THE PUMP', fn: work(6, () => {
            this.flood = Math.max(0, this.flood - PUMP_AMOUNT); sfx.splash();
            if (!this.flags.leakPatched) this.say('YOU PUMP HARD, BUT THE SEA KEEPS POURING IN THROUGH THE LEAK!');
            else if (this.flood > 0) this.say('CLANK... WHOOSH. THE WATER LEVEL DROPS. ' + Math.round(this.flood) + '% LEFT.');
            this.checkStage1();
          }) });
          break;
        case 'J':
          if (!this.count('KNIFE')) push({ label: "TAKE THE COOK'S KNIFE", fn: () => { this.give('KNIFE'); sfx.pickup(); this.say("A SHARP COOK'S KNIFE. GOOD FOR SPLICING ROPE."); this.save(); } });
          if (this.flags.stewDay !== this.day) push({ label: 'EAT HOT STEW', fn: () => { this.actions++; this.flags.stewDay = this.day; this.feed(35); sfx.eat(); this.say('THE STOVE IS STILL WARM. A BOWL OF STEW PUTS FIRE IN YOUR BELLY. (ONCE A DAY)'); this.save(); } });
          break;
        case 'e':
          push({ label: 'DRINK (+' + this.drinkGain + ')', fn: () => this.drink() });
          break;
        case 'z':
          push({ label: 'SLEEP IN THE HAMMOCK', fn: () => this.rest() });
          break;
        case 'O':
          if (!this.flags.locker) push({ label: 'TAKE ROPE FROM THE LOCKER', fn: work(1, () => { this.flags.locker = true; this.give('ROPE COIL', 2); sfx.pickup(); this.say('TWO COILS OF GOOD HEMP ROPE.'); }) });
          break;
        case 'l':
          if (!this.flags.lampstore) push({ label: 'TAKE A FLASK OF OIL', fn: work(1, () => { this.flags.lampstore = true; this.give('OIL FLASK'); sfx.pickup(); this.say('A FLASK OF LAMP OIL. IT MIGHT FREE SOMETHING THAT IS STUCK.'); }) });
          break;
        case 'Q':
          push(this.gate(2, { label: 'SPLICE THE ROPE', enabled: !!(this.count('KNIFE') && this.count('ROPE COIL')),
            why: 'YOU NEED A SPARE ROPE COIL AND A KNIFE TO SPLICE IT.',
            fn: work(6, () => {
              this.give('ROPE COIL', -1); this.world[y][x] = '#'; this.flags.ropes++; sfx.build();
              this.say(this.flags.ropes < 2 ? 'YOU SPLICE IN NEW ROPE AND HAUL IT TAUT. ONE MORE TO GO.' : 'BOTH STAYS ARE SPLICED. THE MAST IS SECURE.');
            }) }));
          break;
        case 'y':
          if (!this.flags.pulley) push(this.gate(2, { label: 'OIL THE PULLEY', enabled: this.count('OIL FLASK') > 0, why: 'THE PULLEY IS RUSTED SOLID. SOMETHING TO LOOSEN IT...',
            fn: work(2, () => { this.give('OIL FLASK', -1); this.flags.pulley = true; sfx.splash(); this.say('YOU WORK THE OIL IN. THE PULLEY SPINS FREE.'); }) }));
          break;
        case 'A':
          if (!this.flags.sail) push(this.gate(2, { label: 'RAISE THE STORM SAIL', enabled: !!(this.flags.ropes >= 2 && this.flags.pulley),
            why: this.flags.ropes < 2 ? 'THE MAST IS UNSAFE - ' + (2 - this.flags.ropes) + ' SNAPPED ROPE(S) STILL TO SPLICE.' : 'THE PULLEY IS JAMMED.',
            fn: work(12, () => {
              this.flags.sail = true; this.flags.stage = 3; sfx.fanfare(); this.shake = 0.4;
              this.say('HAND OVER HAND YOU HAUL THE STORM SAIL UP. IT CRACKS FULL OF WIND - THE SHIP STEADIES! NOW FIND YOUR HEADING.');
            }) }));
          break;
        case 'm':
          if (!this.flags.chart) push({ label: "SEARCH THE CAPTAIN'S DESK", fn: work(1, () => { this.flags.chart = true; this.give('CHART'); sfx.pickup(); this.say("THE CAPTAIN'S SEA CHART, MARKED WITH THE WAY HOME. NO COMPASS THOUGH."); }) });
          break;
        case 'i':
          if (!this.flags.seachest) push({ label: 'OPEN THE SEA CHEST', fn: work(1, () => { this.flags.seachest = true; this.give('COMPASS'); this.give("SHIP'S BISCUITS"); sfx.pickup(); this.say("A BRASS COMPASS AND A TIN OF SHIP'S BISCUITS!"); }) });
          break;
        case 'E':
          if (!this.flags.course) push(this.gate(3, { label: 'SET THE COURSE', enabled: !!(this.count('CHART') && this.count('COMPASS')),
            why: 'YOU NEED THE CHART AND A COMPASS TO KNOW WHICH WAY IS HOME.',
            fn: work(2, () => { this.flags.course = true; sfx.select(); this.say('CHART PINNED, COMPASS SET. THE HEADING IS NORTH BY EAST - THROUGH THE REEF.'); }) }));
          else push({ label: 'TAKE THE WHEEL!', enabled: this.flood < 30, why: 'THE HOLD HAS SHIPPED WATER AGAIN. PUMP IT OUT FIRST.', fn: () => this.startStorm() });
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
    if (this.level === 4 && this.count('LANTERN') && this.count('OIL FLASK')) push({ label: 'LIGHT THE LANTERN', enabled: this.count('FLINT') > 0, why: 'YOU NEED A SPARK.',
      fn: () => { this.actions++; this.give('LANTERN', -1); this.give('OIL FLASK', -1); this.give('LIT LANTERN'); sfx.fire(); this.say('YOU FILL THE LANTERN AND STRIKE THE FLINT. WARM LIGHT FLOODS THE WHALE\'S MOUTH!'); this.checkStage1(); this.save(); } });
    if (this.level === 4 && this.count('LIT LANTERN') && this.count('RAW FISH')) push({ label: 'COOK FISH OVER THE LANTERN', fn: () => {
      this.actions++; const n = this.count('RAW FISH'); this.give('RAW FISH', -n); this.give('COOKED FISH', n); sfx.fire(); this.say('YOU HOLD THE FISH OVER THE LANTERN FLAME UNTIL IT SIZZLES.'); this.save(); } });
    if (this.count('COOKED SHELLFISH')) push({ label: 'EAT COOKED SHELLFISH', fn: () => { this.actions++; this.give('COOKED SHELLFISH', -1); this.feed(30); sfx.eat(); this.say('SALTY AND SWEET. DELICIOUS.'); this.save(); } });
    if (this.count("SHIP'S BISCUITS")) push({ label: "EAT SHIP'S BISCUITS", fn: () => { this.actions++; this.give("SHIP'S BISCUITS", -1); this.feed(35); sfx.eat(); this.say('ROCK HARD, BUT FILLING.'); this.save(); } });
    if (this.count('COOKED FISH')) push({ label: 'EAT COOKED FISH', fn: () => { this.actions++; this.give('COOKED FISH', -1); this.feed(40); sfx.eat(); this.say('A HOT MEAL! YOUR ENERGY SOARS.'); this.save(); } });
    if (this.count('RAW FISH') && !labels.has('COOK FOOD')) push({ label: 'EAT RAW FISH', fn: () => { this.actions++; this.give('RAW FISH', -1); this.feed(8); sfx.eat(); this.say('CHEWY AND COLD. BETTER COOKED.'); this.save(); } });
    // only on the east bank: carving one of the island's two logs would strand you
    if (this.level === 1 && hatchet && this.count('LOG') && !this.count('PADDLE') && this.player.x >= 14) push({ label: 'CARVE A PADDLE', fn: work(5, () => { this.give('LOG', -1); this.give('PADDLE'); sfx.chop(); this.say('YOU SHAPE A LOG INTO A ROUGH PADDLE.'); }) });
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
    if (this.level === 2) { this.tideT = 0; this.respawnDriftwood(); }
    if (this.level === 5) onRest5(this);
    if (this.level === 6) onRest6(this);
    const nightFlood = this.level === 3 && !this.flags.leakPatched;
    if (nightFlood) this.flood = Math.min(95, this.flood + 35);
    const burntOut = this.fireFuel <= 0;
    if (burntOut) this.flags.fire = false;
    sfx.rest();
    this.fade = 1.6;
    this.say(hungry
      ? 'HUNGER KEEPS YOU TOSSING ALL NIGHT. YOU WAKE ONLY PARTLY RESTED. EAT BEFORE YOU SLEEP! DAY ' + this.day + '.'
      : this.level === 6 ? 'YOU SLEEP IN THE GUEST HUT. DAY ' + this.day + ' DAWNS OVER THE TERRACES.' : 'YOU SLEEP BY THE FIRE AND WAKE FULL OF ENERGY. DAY ' + this.day + ' DAWNS. BERRIES HAVE RIPENED.');
    if (burntOut && this.level !== 3 && this.level !== 6) this.say('BY MORNING THE FIRE HAS BURNT DOWN TO COLD ASH.');
    if (nightFlood) this.say('YOU WAKE TO WATER SLOSHING BELOW. THE HOLD FLOODED WHILE YOU SLEPT!');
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
    if (this.level === 6) return hint6(this);
    if (this.level === 5) return hint5(this);
    if (this.level === 4) return this.hint4();
    if (this.level === 3) return this.hint3();
    if (this.level === 2) return this.hint2();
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

  hint2() {
    const f = this.flags, n = (i) => this.count(i);
    if (this.energy < 30) return 'YOUR HEALTH IS LOW. COOK SHELLFISH OR FISH - THE BERRIES HERE ARE RISKY. THE SPRING IN THE CLIFF HAS FRESH WATER.';
    if (this.stamina < TIRED_WARN) return 'YOUR ENERGY IS LOW. SLEEP BY A LIT CAMP FIRE.';
    if (!f.fire) return 'GATHER DRIFTWOOD FROM THE BEACH AND LIGHT A FIRE AT THE CAMP ON THE HILL.';
    if (f.stairs < L2.STAIRS && n('PLANK') === 0) return 'THE LIGHTHOUSE STAIRS NEED PLANKS. AT LOW TIDE, WADE OUT TO THE WRECK ON THE REEF AND PRY SOME OFF.';
    if (f.stairs < L2.STAIRS) return 'TAKE THE PLANKS TO THE LIGHTHOUSE ON THE HEADLAND AND REPAIR THE STAIRS.';
    if (!f.hold) return 'SEARCH THE HOLD OF THE WRECK AT LOW TIDE. A LIGHTHOUSE NEEDS FUEL.';
    if (!f.lensFitted && !n('LENS')) return 'THE LAMP IS MISSING ITS LENS. SEARCH THE ROCK POOLS AT LOW TIDE.';
    if (!f.lamp && !n('TORCH')) return 'MAKE A TORCH AT YOUR CAMP FIRE, THEN CLIMB THE LIGHTHOUSE AND LIGHT THE LAMP.';
    if (!f.lamp) return 'CLIMB TO THE LAMP ROOM: FIT THE LENS, FILL IT WITH OIL AND LIGHT THE LAMP.';
    if (!f.patched || !n('OARS')) return 'THE OLD DINGHY ON THE BEACH NEEDS PATCHING, AND YOU WILL NEED OARS. DRIFTWOOD WILL DO FOR BOTH.';
    return 'THE SHIP IS WAITING! ROW OUT FROM THE DINGHY ON THE BEACH.';
  }

  hint4() {
    const f = this.flags, n = (i) => this.count(i);
    if (this.energy < 30) return 'YOUR HEALTH IS LOW. GRAB FISH THAT WASH IN WITH THE GULPS AND COOK THEM OVER A LANTERN, OR EAT BISCUITS.';
    if (this.stamina < TIRED_WARN) return 'YOUR ENERGY IS LOW. SLEEP IN THE DRY FOLD OF THE CHEEK.';
    if (f.stage === 1) {
      if (!n('LANTERN') && !n('JAR')) return 'YOU NEED LIGHT. THERE IS A LAMP CRATE IN THE WRECKAGE... AND SOMETHING GLOWING IN A POOL.';
      if (n('LANTERN') && !n('OIL FLASK')) return 'THE LANTERN IS EMPTY. A CRACKED BARREL IS LEAKING LAMP OIL.';
      if (n('JAR')) return 'SCOOP GLOWING PLANKTON INTO THE JAR - OR FILL AND LIGHT THE LANTERN.';
      return 'LIGHT THE LANTERN WITH YOUR FLINT.';
    }
    if (f.stage === 2) return n('SPAR') ? 'WEDGE A SPAR IN THE GAP WHERE THE JAWS HINGE, BY THE THROAT.' : 'PICK UP A BROKEN SPAR AND WEDGE IT IN THE JAWS BY THE THROAT.';
    if (f.stage === 3) {
      if (f.spars < L4.SPARS) return 'BUILD A GLIDER ON THE FLAT DRY SPOT: LAY 3 SPARS. MORE WASH IN WITH THE GULPS - OR PULL THE WEDGED SPAR BACK OUT IF YOU MUST.';
      if (!f.framed) return 'LASH THE GLIDER FRAME WITH ROPE - UNTANGLE SOME FROM THE WRECKAGE.';
      if (f.wings < 2) return 'STRETCH CANVAS WINGS OVER THE FRAME. THERE IS A HEAP OF SAILCLOTH.';
      return 'CARVE A RUDDER FROM A PLANK - TRY THE BROKEN CRATE.';
    }
    if (f.damaged) return 'THE GLIDER IS DAMAGED. FIX IT WITH A SPAR - WAIT FOR ONE TO WASH IN, OR PULL THE WEDGED ONE OUT.';
    if (!n('FEATHER')) return f.featherDropped ? 'A SEAGULL FEATHER WASHED IN WITH THE LAST GULP. FIND IT ON THE TONGUE.' : 'YOU NEED SOMETHING TO TICKLE THE BLOWHOLE. WAIT FOR THE NEXT GULP - THE SEA WASHES IN ALL SORTS.';
    return 'STAND UNDER THE BLOWHOLE AND TICKLE IT WITH THE FEATHER!';
  }

  hint3() {
    const f = this.flags, n = (i) => this.count(i);
    if (this.energy < 30) return 'YOUR HEALTH IS LOW. THE GALLEY STOVE HAS STEW ONCE A DAY, AND THERE MAY BE FOOD IN THE CHESTS.';
    if (this.stamina < TIRED_WARN) return 'YOUR ENERGY IS LOW. SLEEP IN THE HAMMOCK - BUT AN OPEN LEAK WILL FLOOD THE HOLD OVERNIGHT.';
    if (f.stage === 1) {
      if (f.leakPatched) return 'THE LEAK IS PATCHED. WORK THE BILGE PUMP UNTIL THE HOLD IS DRY.';
      if (!n('HAMMER')) return 'THE LEAK IN THE HOLD NEEDS PATCHING. LOOK FOR TOOLS IN THE CARPENTER\'S CHEST.';
      if (n('NAILS') < 4) return 'PRY NAILS OUT OF THE CARGO CRATES IN THE HOLD. YOU NEED 4.';
      if (!n('CANVAS')) return 'CUT A PATCH OF CANVAS FROM THE TORN SPARE SAIL ON DECK.';
      return 'NAIL THE CANVAS OVER THE LEAK IN THE HOLD. KEEP PUMPING IF THE WATER GETS HIGH.';
    }
    if (f.stage === 2) {
      if (f.ropes < 2 && (!n('KNIFE') || !n('ROPE COIL'))) return 'TWO RIGGING ROPES HAVE SNAPPED. GET ROPE FROM THE LOCKER IN THE HOLD AND A KNIFE FROM THE GALLEY.';
      if (f.ropes < 2) return 'SPLICE THE SNAPPED ROPES - ONE AT THE BOW, ONE BY THE STARBOARD RAIL.';
      if (!f.pulley) return 'THE PULLEY BY THE MAST IS JAMMED. THE LAMP STORE MIGHT HAVE SOMETHING TO LOOSEN IT.';
      return 'RAISE THE STORM SAIL AT THE MAINMAST.';
    }
    if (!f.course && (!n('CHART') || !n('COMPASS'))) return 'TO STEER HOME YOU NEED THE CAPTAIN\'S CHART AND A COMPASS. TRY HIS DESK AND THE SEA CHEST IN THE HOLD.';
    if (!f.course) return 'SET THE COURSE AT THE SHIP\'S WHEEL.';
    return 'TAKE THE WHEEL AND STEER FOR HOME!';
  }

  respawnDriftwood() {
    for (const [x, y] of this.driftSpots || []) if (this.world[y][x] === 'b') this.world[y][x] = 'd';
  }

  // after the rapids: set up the lighthouse island (and save) before the interlude screen
  // move on to the next level (sets it up and saves before the interlude screen)
  levelComplete(interlude = true, to = (this.level || 1) + 1) {
    if (interlude) this.markCompleted(to - 1);
    const keep = ['HATCHET', 'FLINT', 'LINE', 'RAW FISH', 'COOKED FISH'];
    const inv = {}; for (const k of keep) if (this.inv[k]) inv[k] = this.inv[k];
    this.inv = inv;
    this.level = to;
    this.emptyBushes = {}; this.snapped = []; this.fireFuel = 0; this.fireWarned = false;
    this.tideT = 0; this.day++; this.poison = 0;
    this.energy = Math.max(this.energy, 70); this.stamina = Math.max(this.stamina, 60);
    this.focus = null;
    this.messages = [];
    if (to === 2) {
      this.world = buildWorld2();
      this.driftSpots = [];
      for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) if (this.world[y][x] === 'd') this.driftSpots.push([x, y]);
      this.flags = { fire: false, everLit: false, stairs: 0, wreckPlanks: L2.WRECK_PLANKS, hold: false, lensFound: false, lensFitted: false, oil: false, lamp: false, patched: false };
      this.player = this.makePlayer('world', L2.START.x, L2.START.y);
      this.say('THE RIVER SWEPT YOU PAST AN EMPTY JETTY AND OUT TO SEA. YOU WASH UP ON A SMALL ROCKY ISLAND WITH A DARK LIGHTHOUSE.');
      this.say('LIGHT THE LIGHTHOUSE TO SIGNAL A SHIP. WATCH THE TIDES!');
    } else if (to === 6) {
      this.world = MAP6.map(r => r.split(''));
      setup6(this);
      this.player = this.makePlayer('world', L6.START.x, L6.START.y);
      this.say('YOU WAKE ON A SUNNY HILLSIDE BELOW THE VOLCANO. A VILLAGE OF THATCHED HUTS AND A GREAT PYRAMID LIES BELOW... BUT THE MAIZE TERRACES ARE DRY AND DYING.');
      this.say('THE VILLAGERS THINK YOU ARE A SPIRIT FROM THE MOUNTAIN. WIN THEIR TRUST - AND A CANOE TO THE COAST.');
    } else if (to === 5) {
      this.world = MAP5.map(r => r.split(''));
      delete this.inv.FLINT; // nothing flame-related down here
      setup5(this);
      this.player = this.makePlayer('world', L5.START.x, L5.START.y);
      this.say('YOU TUMBLE THROUGH THE CRATER AND LAND IN A DARK CAVE. A SHAFT OF SUNLIGHT FALLS THROUGH THE HOLE ABOVE ONTO A TALL BRONZE MIRROR...');
      this.say('RIVERS OF LAVA GLOW IN THE DARK. BOUNCE THE LIGHT FROM MIRROR TO MIRROR TO LIGHT THE CAVES AND FIND A WAY OUT.');
    } else if (to === 4) {
      this.world = buildWorld4();
      this.flags = { stage: 1, crate: false, oil: false, sack: false, canvas: false, rope: false, crate2: false, wedged: false, spars: 0, framed: false, wings: 0, rudder: false, glider: false, damaged: false };
      this.gulpT = GULP_EVERY;
      this.player = this.makePlayer('world', L4.START.x, L4.START.y);
      this.say('YOU WAKE IN THE DARK, SOAKED, ON SOMETHING WARM AND SLIMY. THE SHIP IS SMASHED AROUND YOU... YOU ARE INSIDE THE WHALE\'S MOUTH!');
      this.say('FIND A LIGHT, STOP THE GULPS DRAGGING YOU DOWN, BUILD SOMETHING THAT FLIES - THEN MAKE THE WHALE BLOW YOU OUT.');
    } else {
      this.world = buildWorld3();
      this.flags = { stage: 1, leakPatched: false, crates: {}, chest: false, locker: false, seachest: false, lampstore: false, canvas: false, ropes: 0, pulley: false, sail: false, chart: false, course: false, stewDay: 0 };
      this.flood = 20;
      this.lurchT = 22; this.boltT = 6; this.bolt = 0;
      this.player = this.makePlayer('world', L3.START.x, L3.START.y);
      this.say('THE SHIP SAILS STRAIGHT INTO A STORM. A WAVE SWEEPS THE CREW OVERBOARD - ONLY YOU ARE LEFT ON DECK!');
      this.say('THE HOLD IS FLOODING. STOP THE LEAK FIRST, THEN THE RIGGING, THEN STEER FOR HOME.');
    }
    this.save();
    this.setMode(interlude ? 'levelup' : 'play');
  }

  // lock an action until an earlier stage of level 3 is complete
  gate(stage, a) {
    if ((this.flags.stage || 1) >= stage) return a;
    if (this.level === 4) return { ...a, enabled: false, why: [
      '', '', "IT'S TOO DARK TO WORK. MAKE A LIGHT FIRST.",
      'EVERY GULP DRAGS YOU TOWARDS THE THROAT. WEDGE THE JAWS FIRST.',
      'YOU NEED SOMETHING THAT FLIES BEFORE THE WHALE BLOWS. FINISH THE GLIDER FIRST.'][stage] };
    return { ...a, enabled: false, why: stage === 2
      ? 'THE HOLD IS FLOODING! STOP THE LEAK AND PUMP IT DRY BEFORE ANYTHING ELSE.'
      : 'THE SHIP IS WALLOWING WITHOUT A SAIL. FIX THE RIGGING AND RAISE THE STORM SAIL FIRST.' };
  }

  checkStage1() {
    if (this.level === 4 && this.flags.stage === 1 && (this.count('LIT LANTERN') || this.count('GLOW JAR'))) {
      this.flags.stage = 2; sfx.fanfare();
      this.say('NOW YOU CAN SEE! A GAP WHERE THE JAWS HINGE, BY THE THROAT... A SPAR WEDGED THERE WOULD STOP THE GULPS.');
      return;
    }
    if (this.level === 3 && this.flags.stage === 1 && this.flags.leakPatched && this.flood <= 0) {
      this.flags.stage = 2; sfx.fanfare();
      this.say('THE HOLD IS DRY! NEXT: THE RIGGING. SPLICE THE SNAPPED ROPES, FREE THE PULLEY AND RAISE THE STORM SAIL.');
    }
  }

  sneeze(msg) {
    this.say(msg);
    this.say('AAAH... AAAH... CHOOOO! THE WHALE BLOWS! A WATERSPOUT BLASTS YOU AND THE GLIDER UP THROUGH THE BLOWHOLE!');
    sfx.timber(); this.shake = 0.8;
    this.startGlide();
  }

  startGlide() {
    this.actions++;
    this.r = { sea: true, sky: true, dist: 0, len: SKY_LEN, x: 160, vx: 0, hp: 3, maxHp: 3, breakAt: null, noPaddle: false, drift: 0, inv: 0, obs: [], nextSpawn: 220, tilt: 0, done: 0 };
    this.setMode('rapids');
  }

  wreckGlider() {
    this.flags.damaged = true;
    this.player = this.makePlayer('world', L4.CHEEK.x, L4.CHEEK.y);
    this.setMode('play');
    this.gulpT = GULP_FAST;
    if (Math.random() < DROWN_CHANCE) {
      this.lives--; sfx.collapse(); this.shake = 0.5;
      if (this.lives <= 0) { this.say('YOU SINK BENEATH THE WAVES...'); this.gameOver('LOST AT SEA'); return; }
      this.energy = Math.min(this.energy, 40); this.stamina = Math.min(this.stamina, 30);
      this.say('YOU NEARLY DROWN BEFORE THE WHALE SCOOPS YOU UP AGAIN. ' + (this.lives === 1 ? 'LAST LIFE!' : this.lives + ' LIVES LEFT.'));
    } else {
      this.day++;
      this.energy = Math.min(this.energy, 60); this.stamina = Math.min(this.stamina, 50);
    }
    this.say('YOU PLUNGED INTO THE SEA... AND THE WHALE GULPED YOU DOWN AGAIN! THE GLIDER IS DAMAGED - A SPAR WILL FIX IT.');
    this.save();
  }

  startStorm() {
    this.actions++;
    this.r = { sea: true, storm: true, dist: 0, len: STORM_LEN, x: 160, vx: 0, hp: 3, maxHp: 3, breakAt: null, noPaddle: false, drift: 0, inv: 0, obs: [], nextSpawn: 220, tilt: 0, done: 0 };
    this.say('YOU GRIP THE WHEEL AND TURN INTO THE STORM. STEER BETWEEN THE ROCKS AND GIANT WAVES!');
    this.setMode('rapids');
  }

  wreckShip() {
    this.flood = 60;
    this.player = this.makePlayer('world', L3.RESPAWN.x, L3.RESPAWN.y);
    this.setMode('play');
    if (Math.random() < DROWN_CHANCE) {
      this.lives--; sfx.collapse(); this.shake = 0.5;
      if (this.lives <= 0) { this.say('A WALL OF WATER SWEEPS YOU OVERBOARD...'); this.gameOver('LOST AT SEA'); return; }
      this.energy = Math.min(this.energy, 40); this.stamina = Math.min(this.stamina, 30);
      this.say('A GIANT WAVE SLAMS YOU INTO THE RAIL! YOU COME TO, HALF DROWNED. ' + (this.lives === 1 ? 'LAST LIFE!' : this.lives + ' LIVES LEFT.'));
    } else {
      this.day++;
      this.energy = Math.min(this.energy, 60); this.stamina = Math.min(this.stamina, 50);
    }
    this.say('THE SHIP FOUNDERED ON THE REEF AND SLIPPED BACK OFF. THE HOLD IS TAKING WATER - PUMP IT OUT BEFORE YOU TRY AGAIN.');
    this.save();
  }

  startRowing() {
    this.actions++;
    sfx.splash();
    this.r = { sea: true, dist: 0, len: SEA_LEN, x: 160, vx: 0, hp: 3, maxHp: 3, breakAt: null, noPaddle: false, drift: 0, inv: 0, obs: [], nextSpawn: 220, tilt: 0, done: 0 };
    this.say('YOU PUSH THE DINGHY THROUGH THE SURF AND PULL FOR THE GAP IN THE REEF. STEER CLEAR OF THE ROCKS AND BREAKERS!');
    this.setMode('rapids');
  }

  wreckDinghy() {
    this.flags.patched = false;
    this.player = this.makePlayer('world', L2.BEACH.x, L2.BEACH.y);
    this.setMode('play');
    if (Math.random() < DROWN_CHANCE) {
      this.lives--;
      sfx.collapse(); this.shake = 0.5;
      if (this.lives <= 0) { this.say('THE WAVES DRAG YOU UNDER... YOU NEVER SURFACE.'); this.gameOver('DROWNED'); return; }
      this.energy = Math.min(this.energy, 40); this.stamina = Math.min(this.stamina, 30);
      this.say('A WAVE ROLLS YOU UNDER! YOU NEARLY DROWN BEFORE WASHING ASHORE. ' + (this.lives === 1 ? 'LAST LIFE!' : this.lives + ' LIVES LEFT.'));
    } else {
      this.day++;
      this.energy = Math.min(this.energy, 60); this.stamina = Math.min(this.stamina, 50);
    }
    this.say('THE DINGHY WASHES UP HOLED AGAIN. PATCH IT WITH DRIFTWOOD AND TRY ONCE MORE.');
    this.save();
  }

  // ---------------------------------------------------------------- rapids
  startRapids() {
    this.actions++;
    sfx.splash();
    const len = RIVER_LEN, v = this.raft.vines;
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

  river(wy, sea) {
    if (sea === 'tunnel') {
      // a straight, wider run-up from the tunnel mouth, then the bends ease in
      const e = Math.min(1, Math.max(0, (wy - 250) / 650)), k = e * e * (3 - 2 * e);
      const cx = 160 + k * (58 * Math.sin(wy / 170) + 20 * Math.sin(wy / 61 + 0.7));
      const half = 46 + 8 * Math.sin(wy / 140) + (1 - k) * 12;
      return { cx, half };
    }
    if (sea) {
      // a channel through the reef that narrows as you near the ship
      const cx = 160 + 40 * Math.sin(wy / 260) + 16 * Math.sin(wy / 83 + 2);
      const half = 66 + 16 * Math.sin(wy / 190) - Math.min(14, wy / 300);
      return { cx, half };
    }
    const cx = 160 + 52 * Math.sin(wy / 310) + 22 * Math.sin(wy / 97 + 1.3);
    const half = 76 + 18 * Math.sin(wy / 233) - Math.min(18, wy / 400);
    return { cx, half };
  }

  updateRapids(dt) {
    const r = this.r;
    if (r.done) {
      r.done += dt;
      if (r.done > 2.5) { if (r.hp > 0) { if (r.jungle) this.startCutscene('trader'); else if (r.tunnel) this.startCutscene('village'); else if (r.sky) this.startCutscene('volcano'); else if (r.storm) this.startCutscene('whale'); else this.startCutscene(r.sea ? 'ship' : 'sea'); } else if (r.jungle) this.lostCanoe(); else if (r.tunnel) this.caughtByBoulder(); else if (r.sky) this.wreckGlider(); else if (r.storm) this.wreckShip(); else if (r.sea) this.wreckDinghy(); else this.wreckRaft(); }
      return;
    }
    if (r.breakAt && r.dist >= r.breakAt) {
      r.hp = 0; r.done = 0.001; this.shake = 0.6; this.flash = 0.3;
      sfx.crash();
      this.say(this.raft.vines ? 'THE LONE VINE SNAPS! THE LOGS DRIFT APART BENEATH YOU!' : 'THE UNTIED LOGS ROLL APART BENEATH YOU!');
      return;
    }
    const speed = r.tunnel ? 78 + Math.min(50, r.dist / 90) : r.jungle ? 68 + Math.min(46, r.dist / 95) : 60 + Math.min(45, r.dist / 110);
    r.dist += speed * dt;
    if (r.jungle) {
      // the ball team's canoe races you to the sea
      r.rival += (62 + Math.min(40, r.rival / 100)) * dt;
      if (r.rival >= r.len) {
        r.hp = 0; r.lost = true; r.done = 0.001; sfx.error();
        this.say('THE BALL TEAM SHOOTS OUT INTO THE BAY AHEAD OF YOU - AND CLAIMS THE PLACE ON THE TRADING BOAT!');
        return;
      }
      const rv = this.river(r.rival, r.sea);
      r.rivalX = rv.cx + Math.sin(r.rival / 140) * rv.half * 0.4;
      // paddle into the rival canoe and you both get knocked about
      if (!r.done && r.inv <= 0 && Math.abs(r.rival - r.dist) < 24 && Math.abs(r.x - r.rivalX) < 13) {
        const away = r.x < r.rivalX ? -1 : 1;
        this.hit("CLUNK! YOU CLATTER INTO THE BALL TEAM'S CANOE! THEY JEER AND SHOVE YOU AWAY.");
        r.x += away * 16; r.vx = away * 140; r.rival = Math.max(0, r.rival - 15);
      }
    }

    // steering: hold buttons or drag on the view
    let steer = 0;
    if (r.noPaddle) {
      // helpless: the current swings the raft from bank to bank
      const want = this.river(r.dist, r.sea).cx + Math.sin(this.time * 0.9 + r.drift) * this.river(r.dist, r.sea).half * 1.1;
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
    const here = this.river(r.dist, r.sea);
    if (Math.abs(r.x - here.cx) > here.half - 10) {
      r.x = here.cx + Math.sign(r.x - here.cx) * (here.half - 10);
      r.vx *= -0.4;
      this.hit('YOU SCRAPE THE ROCKY BANK!');
    }

    // spawn obstacles ahead
    while (r.nextSpawn < r.dist + 260 && r.nextSpawn < r.len - 200) {
      const rv = this.river(r.nextSpawn, r.sea);
      const kind = Math.random() < 0.65 ? 'rock' : 'log';
      r.obs.push({ kind, wy: r.nextSpawn, x: rv.cx + (Math.random() * 2 - 1) * (rv.half - 16), vx: kind === 'log' ? (Math.random() < 0.5 ? -20 : 20) : 0 });
      r.nextSpawn += Math.max(58, 110 - r.dist / 90) + Math.random() * 45;
    }
    for (const o of r.obs) {
      if (o.vx) {
        o.x += o.vx * dt;
        const rv = this.river(o.wy, r.sea);
        if (Math.abs(o.x - rv.cx) > rv.half - 14) o.vx = -o.vx;
      }
      const sy = RY - (o.wy - r.dist);
      if (!o.hit && Math.abs(sy - RY) < 11 && Math.abs(o.x - r.x) < (o.kind === 'log' ? 14 : 10) + (r.storm ? 6 : 0)) {
        o.hit = true;
        this.hit(r.jungle ? (o.kind === 'rock' ? 'CRUNCH! THE CANOE BUMPS A ROCK AND SLEWS SIDEWAYS!' : 'A CROCODILE LUNGES AT THE CANOE!') : r.tunnel ? (o.kind === 'rock' ? 'YOU SLAM INTO A STALAGMITE - THE BOULDER GAINS ON YOU!' : 'YOU STUMBLE OVER A GLOWING LAVA CRACK - HOT! IT GAINS ON YOU!') : r.sky ? (o.kind === 'rock' ? 'A GULL CLIPS YOUR WING!' : 'A GUST FLIPS THE GLIDER SIDEWAYS!') : o.kind === 'rock' ? (r.storm ? 'THE HULL GRINDS OVER A ROCK!' : 'CRUNCH! YOU HIT A ROCK!') : r.storm ? 'A GIANT WAVE CRASHES OVER THE DECK!' : r.sea ? 'A BREAKING WAVE SWAMPS THE DINGHY!' : 'THUD! A FLOATING LOG SLAMS THE RAFT!');
      }
    }
    r.obs = r.obs.filter(o => o.wy > r.dist - 60);
    if (r.dist >= r.len) {
      r.done = 0.001;
      sfx.fanfare();
      this.say(r.jungle ? 'THE RIVER OPENS INTO A WIDE BAY... AND THERE IS THE TRADING BOAT. YOU WIN THE RACE!' : r.tunnel ? 'DAYLIGHT! YOU DIVE OUT OF THE TUNNEL AS THE BOULDER SMASHES INTO THE ENTRANCE BEHIND YOU!' : r.sky ? 'YOU SKIM THE WAVES AND BUMP DOWN ONTO A SANDY BEACH. SOLID GROUND - AND NO WHALES!' : r.storm ? 'HARBOUR LIGHTS! ...THEN THE SEA BULGES. A GIANT WHALE RISES AND SWALLOWS THE SHIP WHOLE!' : r.sea ? 'YOU BUMP AGAINST THE HULL. SAILORS THROW DOWN A ROPE LADDER - YOU ARE SAVED!' : 'THE RIVER WIDENS... PAST AN EMPTY JETTY... AND OUT TO THE OPEN SEA!');
    }
  }

  hit(msg) {
    const r = this.r;
    if (r.inv > 0 || r.done) return;
    r.hp--; r.inv = 1.8; this.shake = 0.4; this.flash = 0.25;
    sfx.crash();
    if (r.jungle) r.dist = Math.max(0, r.dist - 40); // a knock costs you ground in the race
    const boat = r.jungle ? 'CANOE' : r.tunnel ? 'GAP' : r.sky ? 'GLIDER' : r.storm ? 'SHIP' : r.sea ? 'DINGHY' : 'RAFT';
    this.say(msg + (r.hp > 0 ? ' THE ' + boat + ' HOLDS... BARELY.' : ''));
    if (r.hp <= 0) { r.done = 0.001; this.say(r.jungle ? 'THE CANOE ROLLS OVER AND TIPS YOU INTO THE RIVER!' : r.tunnel ? 'THE BOULDER CATCHES UP WITH YOU!' : r.sky ? 'THE GLIDER FOLDS UP AND YOU PLUMMET TOWARDS THE SEA!' : r.storm ? 'THE SHIP STRIKES THE REEF HARD AND HEELS OVER!' : r.sea ? 'THE DINGHY CAPSIZES! YOU STRUGGLE IN THE SURF...' : 'THE RAFT BREAKS APART! YOU CLING TO A LOG...'); }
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


  finishLevel5() {
    // stepping into the tunnel shakes loose a giant boulder...
    this.actions++;
    this.r = { sea: 'tunnel', tunnel: true, dist: 0, len: TUNNEL_LEN, x: 160, vx: 0, hp: 3, maxHp: 3, breakAt: null, noPaddle: false, drift: 0, inv: 0, obs: [], nextSpawn: 520, tilt: 0, done: 0 };
    sfx.timber(); this.shake = 0.8;
    this.say('A DEEP RUMBLE... A GIANT ROUND BOULDER BREAKS LOOSE BEHIND YOU! RUN! HOLD LEFT OR RIGHT, OR DRAG, TO DODGE.');
    this.setMode('rapids');
  }

  startCanoe() {
    this.actions++;
    this.r = { sea: false, jungle: true, dist: 0, len: CANOE_LEN, x: 150, vx: 0, hp: 3, maxHp: 3, breakAt: null, noPaddle: false, drift: 0, inv: 0, obs: [], nextSpawn: 260, tilt: 0, done: 0, rival: 24 };
    sfx.splash();
    this.say('YOU PUSH OFF FROM THE LANDING. BESIDE YOU THE BALL TEAM DIGS IN THEIR PADDLES - THE RACE IS ON! DODGE ROCKS AND CROCODILES.');
    this.setMode('rapids');
  }

  lostCanoe() {
    this.player = this.makePlayer('world', L6.LANDING.x, L6.LANDING.y);
    this.setMode('play');
    this.day++; this.flags.clock = 0.12;
    if (!this.r.lost && Math.random() < DROWN_CHANCE) {
      this.lives--; sfx.collapse(); this.shake = 0.5;
      if (this.lives <= 0) { this.say('THE CURRENT DRAGS YOU UNDER...'); this.gameOver('DROWNED IN THE JUNGLE RIVER'); return; }
      this.energy = Math.min(this.energy, 40); this.stamina = Math.min(this.stamina, 30);
      this.say('VILLAGERS HAUL YOU, HALF-DROWNED, OUT OF THE RIVER. ' + (this.lives === 1 ? 'LAST LIFE!' : this.lives + ' LIVES LEFT.'));
    } else {
      this.energy = Math.min(this.energy, 60); this.stamina = Math.min(this.stamina, 50);
      this.say(this.r.lost ? 'THE TRADERS PROMISE TO RETURN TOMORROW. THE VILLAGERS TOW YOUR CANOE BACK UPRIVER. TRY AGAIN!' : 'YOU SWIM YOUR CANOE TO THE BANK AND DRAG IT BACK UPRIVER. THE TRADERS WILL WAIT ONE MORE DAY.');
    }
    this.save();
  }

  caughtByBoulder() {
    this.player = this.makePlayer('world', 28, 23);
    this.setMode('play');
    if (Math.random() < DROWN_CHANCE) {
      this.lives--; sfx.collapse(); this.shake = 0.5;
      if (this.lives <= 0) { this.say('THE BOULDER ROLLS RIGHT OVER YOU...'); this.gameOver('FLATTENED'); return; }
      this.energy = Math.min(this.energy, 40); this.stamina = Math.min(this.stamina, 30);
      this.say('THE BOULDER CLIPS YOU AND SENDS YOU FLYING! YOU WAKE, BATTERED, BACK IN THE SUN CHAMBER. ' + (this.lives === 1 ? 'LAST LIFE!' : this.lives + ' LIVES LEFT.'));
    } else {
      this.day++;
      this.energy = Math.min(this.energy, 60); this.stamina = Math.min(this.stamina, 50);
      this.say('YOU DIVE INTO A SIDE NICHE AS THE BOULDER THUNDERS PAST... THEN IT ROLLS BACK DOWN TO THE START. YOU LIMP BACK TO THE SUN CHAMBER. TRY AGAIN!');
    }
    this.save();
  }

  win() {
    this.markCompleted(this.level);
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

    if (this.mode === 'ballgame') { if (this.ball) updateBall(this, dt); return; }
    if (this.mode === 'play') {
      this.updateCamera(dt);
      if (this.drinkGain < DRINK_MAX && this.time - this.lastDrink > DRINK_RESET) this.drinkGain = DRINK_MAX;
      if (this.level === 2) this.updateTide(dt);
      if (this.level === 3) this.updateStorm(dt);
      if (this.level === 4) this.updateWhale(dt);
      if (this.level === 5) update5(this, dt);
      if (this.level === 6) update6(this, dt);
      if (this.poison > 0) {
        this.poisonT -= dt;
        if (this.poisonT <= 0) {
          this.poison--; this.poisonT = POISON_EVERY;
          this.energy = clamp(this.energy - POISON_DMG, 0, 100);
          this.flash = 0.12; sfx.collapse();
          if (this.energy <= 0) { this.poison = 0; this.collapse(); }
          else if (this.poison === 0) this.say('THE CRAMPS FADE. THE POISON HAS PASSED.');
          else if (this.poison === POISON_TICKS - 1) this.say('YOU FEEL SICK AND SHAKY. THE POISON IS SAPPING YOUR HEALTH.');
        }
      }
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
    else if (this.mode === 'cutscene') this.updateCutscene(dt);
  }

  updateWhale(dt) {
    const before = this.gulpT;
    this.gulpT -= dt;
    if (before > GULP_WARN && this.gulpT <= GULP_WARN) { sfx.error(); this.say(this.flags.wedged ? 'THE WHALE IS ABOUT TO GULP.' : 'THE TONGUE TENSES... THE WHALE IS ABOUT TO GULP! GET AWAY FROM THE THROAT!'); }
    if (this.gulpT > 0) return;
    this.gulpT = this.flags.glider ? GULP_FAST : GULP_EVERY;
    sfx.timber(); this.shake = 0.6;
    const p = this.player;
    if (!this.flags.wedged) {
      // the gulp drags you towards the throat
      let x = p.x;
      for (let i = 0; i < 4; i++) { if (this.isWalk(this.tileAt(x + 1, p.y))) x++; else break; }
      const nearThroat = this.tileAt(x + 1, p.y) === '%';
      p.path = []; p.stepFrom = null;
      if (nearThroat) {
        this.energy = Math.max(1, this.energy - 20); this.stamina = Math.max(1, this.stamina - 10); this.flash = 0.25;
        this.player = this.makePlayer('world', L4.CHEEK.x, L4.CHEEK.y);
        this.say('THE GULP SUCKS YOU INTO THE THROAT! YOU CLAW YOUR WAY OUT, BRUISED AND BREATHLESS.');
      } else {
        this.player = Object.assign(this.makePlayer('world', x, p.y), { dir: 'right' });
        this.say('GLUG! THE TONGUE HEAVES AND DRAGS YOU TOWARDS THE THROAT!');
      }
    } else this.say('THE WHALE TRIES TO GULP, BUT THE WEDGED SPAR HOLDS ITS JAWS. YOU KEEP YOUR FOOTING.');
    // each gulp washes in new things
    const spots = [];
    for (let y = 2; y < SH - 2; y++) for (let x = 2; x < 15; x++) if (this.world[y][x] === 'n' && Math.abs(x - this.player.x) + Math.abs(y - this.player.y) > 2) spots.push([x, y]);
    const drop = (ch) => { if (!spots.length) return; const [x, y] = spots.splice(Math.floor(Math.random() * spots.length), 1)[0]; this.world[y][x] = ch; };
    if (this.flags.glider && !this.flags.featherDropped && !this.count('FEATHER')) {
      this.flags.featherDropped = true; drop('*');
      this.say('SOMETHING WHITE FLUTTERS DOWN WITH THE WATER... A SEAGULL FEATHER LANDS ON THE TONGUE!');
    }
    if (Math.random() < 0.6) { drop(';'); this.say('A FISH WASHES IN AND FLOPS ON THE TONGUE.'); }
    if (Math.random() < 0.4) { drop('a'); this.say('MORE WRECKAGE WASHES IN - A BROKEN SPAR.'); }
    this.save();
  }

  updateStorm(dt) {
    if (this.bolt > 0) this.bolt -= dt;
    // the hold floods while the leak is open
    if (!this.flags.leakPatched) {
      const before = this.flood;
      this.flood += FLOOD_RATE * dt;
      if (before < 70 && this.flood >= 70) { sfx.error(); this.say('THE WATER IN THE HOLD IS RISING FAST!'); }
      if (this.flood >= 100) {
        this.flood = 55;
        this.lives--; sfx.collapse(); this.shake = 0.6;
        if (this.lives <= 0) { this.say('THE SHIP ROLLS OVER AND SINKS BENEATH THE WAVES...'); this.gameOver('THE SHIP SANK'); return; }
        this.player = this.makePlayer('world', L3.RESPAWN.x, L3.RESPAWN.y);
        this.energy = Math.min(this.energy, 50);
        this.say('THE SHIP LISTS AND WATER CRASHES OVER YOU! YOU CLAW YOUR WAY BACK ON DECK. ' + (this.lives === 1 ? 'LAST LIFE!' : this.lives + ' LIVES LEFT.'));
        this.save();
      }
    }
    this.checkStage1();
    // lightning
    this.boltT -= dt;
    if (this.boltT <= 0) { this.boltT = 8 + Math.random() * 10; this.bolt = 0.18; sfx.crash(); }
    // the deck lurches in the swell (less once the storm sail is up)
    this.lurchT -= dt;
    if (this.lurchT <= 0) {
      this.lurchT = (this.flags.sail ? 40 : 20) + Math.random() * 12;
      const p = this.player;
      this.shake = 0.5;
      if (!p.stepFrom && this.tileAt(p.x, p.y) === '#') {
        const dir = Math.random() < 0.5 ? -1 : 1;
        for (const d of [dir, -dir]) {
          if (this.tileAt(p.x + d, p.y) === '#') { p.path = []; this.player = Object.assign(this.makePlayer('world', p.x + d, p.y), { dir: p.dir }); break; }
        }
        this.tire(2);
        this.say('THE SHIP LURCHES IN THE SWELL AND THROWS YOU ACROSS THE DECK!');
      }
    }
  }

  updateTide(dt) {
    const before = this.tidePhase()[0];
    this.tideT += dt;
    const now = this.tidePhase()[0];
    if (before === now) return;
    if (now === 'rising') { sfx.splash(); this.say('THE TIDE IS TURNING! GET OFF THE FLATS BEFORE IT FLOODS.'); }
    if (now === 'high') {
      sfx.splash();
      const p = this.player;
      if (this.tileAt(p.x, p.y) === 't') {
        // swept back to the beach
        p.path = []; p.stepFrom = null;
        const path = this.findPathAny(p.x, p.y);
        const dest = path || [L2.BEACH.x, L2.BEACH.y];
        this.player = this.makePlayer('world', dest[0], dest[1]);
        this.energy = Math.max(1, this.energy - 15); this.stamina = Math.max(1, this.stamina - 20);
        this.shake = 0.5; this.flash = 0.2;
        this.say('THE SEA RUSHES IN AND KNOCKS YOU OFF YOUR FEET! YOU ARE DRAGGED, SOAKED AND BRUISED, BACK TO THE BEACH.');
      } else this.say('HIGH TIDE. THE FLATS, ROCK POOLS AND WRECK ARE UNDER WATER.');
    }
    if (now === 'low') { this.respawnDriftwood(); this.say('THE TIDE IS OUT. FRESH DRIFTWOOD HAS WASHED UP ON THE BEACH.'); }
    this.save();
  }

  // nearest dry tile (breadth-first), used when the tide sweeps you off the flats
  findPathAny(sx, sy) {
    const seen = new Set([sy * SW + sx]), q = [[sx, sy]];
    while (q.length) {
      const [x, y] = q.shift();
      for (const [dx, dy] of DIRS) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= SW || ny >= SH || seen.has(ny * SW + nx)) continue;
        seen.add(ny * SW + nx);
        const t = this.world[ny][nx];
        if (walkable(t)) return [nx, ny];
        if (t === 't' || t === 'o' || t === 'Z') q.push([nx, ny]);
      }
    }
    return null;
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
        this.tire(0.2 * this.loadFactor() * (this.level === 3 ? (this.isFloodedTile(p.x, p.y) ? 1.8 : 1.2) : this.level === 4 ? 1.15 : this.level === 5 ? (nearLava(this, p.x, p.y) ? 1.4 : 1.1) : this.level === 6 ? 1.05 : 1));
        if (this.mode !== 'play' || p !== this.player) return;
        if (this.level === 5) onStep5(this);
        if (this.mode !== 'play') return;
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
    b.setTransform(RES, 0, 0, RES, 0, 0);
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
    else if (this.mode === 'levelup') this.renderLevelUp();
    else if (this.mode === 'cutscene') this.renderCutscene();
    else if (this.mode === 'ballgame' && this.ball) renderBall(this);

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
    b.save();
    b.translate(0, STATUS_Y);
    b.fillStyle = PAL[C.black];
    b.fillRect(0, 0, this.landscape ? W : this.CW, STATUS_H);
    if (this.mode === 'play' || this.mode === 'rapids' || this.mode === 'ballgame') {
      drawText(b, 'DAY ' + this.day, 4, 1, PAL[C.white], 2);
      if (this.mode !== 'rapids') {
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
        const lbl = this.r.jungle ? 'CANOE' : this.r.tunnel ? 'LEAD' : this.r.sky ? 'GLIDER' : this.r.storm ? 'SHIP' : this.r.sea ? 'BOAT' : 'RAFT';
        drawText(b, lbl, 100, 1, PAL[C.lgrey], 2);
        drawText(b, s, 100 + lbl.length * 12 + 6, 1, PAL[C.lred], 2);
      }
    } else {
      drawText(b, 'DRIFTWOOD RIVER', 4, 1, PAL[C.lblue], 2);
    }
    drawText(b, isMuted() ? 'x' : '♪', W - 22, 1, PAL[isMuted() ? C.dgrey : C.yellow], 2);
    b.restore();
  }

  messagePanel() {
    const b = this.b;
    const y0 = this.MSG_Y;
    b.fillStyle = PAL[C.black]; b.fillRect(this.PX, y0 - 2, W, this.msgLines * 16 + 4);
    const shown = this.messages.filter(m => m.t <= this.time);
    const lines = shown.slice(-this.msgLines);
    if (shown.length < this.messages.length && Math.floor(this.time * 3) % 2) {
      // more to come: a blinking arrow - tap the panel to hurry it along
      b.fillStyle = PAL[C.yellow];
      const ax = this.PX + W - 12, ay = y0 + this.msgLines * 16 - 8;
      b.fillRect(ax, ay, 8, 2); b.fillRect(ax + 2, ay + 2, 4, 2); b.fillRect(ax + 3, ay + 4, 2, 2);
    }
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
    } else if (this.levelSelect) {
      this.messages = [
        { text: 'CHOOSE A LEVEL TO START', t: -99 },
        { text: 'A NEW GAME FROM.', t: -99 },
      ];
    } else {
      this.messages = [
        { text: 'BUILD A RAFT. ESCAPE THE', t: -99 },
        { text: 'RIVER. TAP TO PLAY.', t: -99 },
      ];
    }
    this.messagePanel();
    const list = [];
    if (this.levelSelect) {
      // every unlocked level: all completed ones plus the next
      const names = ['', 'THE RIVER', 'THE LIGHTHOUSE', 'STORM AT SEA', 'INSIDE THE WHALE', 'THE VOLCANO', 'THE FESTIVAL'];
      for (let lv = 1; lv <= this.firstOpenLevel(); lv++) {
        list.push({ label: 'LEVEL ' + lv + ': ' + names[lv], fn: () => { this.levelSelect = false; this.startAt(lv); } });
      }
      list.push({ label: 'BACK', more: true, fn: () => { this.levelSelect = false; } });
    } else if (this.helpPage >= 0) {
      list.push({ label: this.helpPage < 2 ? 'NEXT' : 'GOT IT', fn: () => { this.helpPage = this.helpPage < 2 ? this.helpPage + 1 : -1; } });
    } else {
      if (this.hasSave()) list.push({ label: 'CONTINUE', fn: () => { if (!this.loadSave()) this.newGame(); } });
      const open = this.firstOpenLevel();
      const preview = typeof __START_LEVEL__ !== 'undefined' && __START_LEVEL__ > 0;
      // preview builds lead with the unlocked level
      if (preview) list.unshift({ label: 'PLAY LEVEL ' + open, fn: () => this.startAt(open) });
      list.push({ label: 'NEW GAME', fn: () => this.newGame() });
      if (open >= 2) list.push({ label: 'SELECT LEVEL', fn: () => { this.levelSelect = true; } });
      list.push({ label: 'HOW TO PLAY', fn: () => { this.helpPage = 0; } });
      if (list.length < this.maxButtons) list.push({ label: isMuted() ? 'SOUND: OFF' : 'SOUND: ON', fn: () => setMuted(!isMuted()) });
    }
    this.drawButtons(list);
  }

  // ---------- play
  renderPlay() {
    const screen = this.b;
    this.statusBar();
    const g = this.grid();
    const ox0 = 0, oy0 = 0;
    const shx = this.shake > 0 ? Math.round((Math.random() - 0.5) * 6) : 0;
    const shy = this.shake > 0 ? Math.round((Math.random() - 0.5) * 4) : 0;
    // draw the whole world into the map buffer...
    const b = this.mapCtx;
    this.b = b;
    this.rightCaption = null;
    if (this.mapBuf.width !== this.gw * TILE || this.mapBuf.height !== this.gh * TILE) {
      this.mapBuf.width = this.gw * TILE; this.mapBuf.height = this.gh * TILE;
    }
    b.setTransform(1, 0, 0, 1, 0, 0);
    b.imageSmoothingEnabled = false;
    b.fillStyle = PAL[C.black]; b.fillRect(0, 0, this.gw * TILE, this.gh * TILE);
    b.save();
    const wf = this.frame % 8;
    for (let ty = 0; ty < this.gh; ty++) {
      for (let tx = 0; tx < this.gw; tx++) {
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
    if (this.level === 2) this.drawLevel2Extras();
    if (this.level === 3) this.drawLevel3Extras();
    if (this.level === 4) this.drawLevel4Extras();
    if (this.level === 5) drawExtras5(this);
    if (this.level === 6) drawExtras6(this);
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

    if (this.level === 1) this.caveDarkness(p.px + 8, p.py + 8);
    b.restore();

    // ...then show the zoomed-in part around the castaway
    this.b = screen;
    if (this.drag === null && this.camX === 0 && this.camY === 0 && (p.px || p.py)) this.updateCamera(0, true);
    const cx = Math.round(this.camX), cy = Math.round(this.camY);
    screen.fillStyle = PAL[C.black]; screen.fillRect(0, VIEW_Y, W, VIEW_H);
    screen.drawImage(this.mapBuf, cx, cy, ZOOM_SRC, ZOOM_SRC, shx, VIEW_Y + shy, ZOOM_DST, ZOOM_DST);
    {
      const b = screen;
      if (this.rightCaption) {
        const { txt, col } = this.rightCaption, w = txt.length * CHAR_W + 6;
        b.fillStyle = PAL[C.black]; b.fillRect(W - w, VIEW_Y + VIEW_H - 9, w, 9);
        drawText(b, txt, W - w + 3, VIEW_Y + VIEW_H - 8, PAL[col], 1);
      }
      // little arrows show there is more map to scroll to
      const maxC = this.gw * TILE - ZOOM_SRC, maxCY = this.gh * TILE - ZOOM_SRC, a = Math.floor(this.time * 2) % 2 ? C.white : C.lgrey;
      b.fillStyle = PAL[a];
      if (cx > 2) { b.fillRect(2, VIEW_Y + VIEW_H / 2 - 3, 2, 6); b.fillRect(0, VIEW_Y + VIEW_H / 2 - 1, 2, 2); }
      if (cx < maxC - 2) { b.fillRect(W - 4, VIEW_Y + VIEW_H / 2 - 3, 2, 6); b.fillRect(W - 2, VIEW_Y + VIEW_H / 2 - 1, 2, 2); }
      if (cy > 2) { b.fillRect(W / 2 - 3, VIEW_Y + 2, 6, 2); b.fillRect(W / 2 - 1, VIEW_Y, 2, 2); }
      if (cy < maxCY - 2) { b.fillRect(W / 2 - 3, VIEW_Y + VIEW_H - 12, 6, 2); b.fillRect(W / 2 - 1, VIEW_Y + VIEW_H - 10, 2, 2); }
    }
    const b2 = screen;

    // dawn fade after resting
    if (this.fade > 0) {
      b2.globalAlpha = clamp(this.fade / 1.6, 0, 1);
      b2.fillStyle = PAL[C.black]; b2.fillRect(0, VIEW_Y, W, VIEW_H);
      b2.globalAlpha = 1;
    }
    // location caption
    const poisoned = this.poison > 0;
    const where = poisoned ? 'POISONED!' : this.placeName();
    b2.fillStyle = PAL[C.black]; b2.fillRect(0, VIEW_Y + VIEW_H - 9, where.length * CHAR_W + 6, 9);
    drawText(b2, where, 3, VIEW_Y + VIEW_H - 8, PAL[poisoned ? (Math.floor(this.time * 4) % 2 ? C.lred : C.purple) : C.yellow], 1);

    this.messagePanel();
    this.inventoryPanel();
    this.drawButtons(this.contextActions());
  }

  drawShip(x, y, flag) {
    // an original little two-masted ship, drawn with blocks
    const b = this.b;
    const f = (c, xx, yy, w, h) => { b.fillStyle = PAL[c]; b.fillRect(x + xx, y + yy, w, h); };
    f(C.white, 10, 2, 2, 22); f(C.white, 26, 6, 2, 18);          // masts
    f(C.lgrey, 2, 4, 8, 14); f(C.white, 12, 4, 8, 14);            // fore sails
    f(C.lgrey, 20, 8, 6, 12); f(C.white, 28, 8, 6, 12);           // aft sails
    if (flag) { f(C.red, 12, 0, 6, 3); }
    f(C.brown, 0, 24, 40, 4); f(C.orange, 2, 28, 36, 4); f(C.brown, 4, 32, 32, 2); // hull
    f(C.yellow, 6, 26, 2, 2); f(C.yellow, 14, 26, 2, 2); f(C.yellow, 22, 26, 2, 2); f(C.yellow, 30, 26, 2, 2);
    b.fillStyle = PAL[C.white]; if (Math.floor(this.time * 4) % 2) { b.fillRect(x - 2, y + 34, 6, 2); b.fillRect(x + 36, y + 34, 6, 2); }
  }

  drawLevel4Extras() {
    const b = this.b, f = this.flags;
    // the glider taking shape on the workbench
    const gx = L4.BENCH.x * TILE + 8, gy = L4.BENCH.y * TILE - 2;
    if (f.spars > 0) {
      b.fillStyle = PAL[C.grey];
      if (f.spars >= 1) b.fillRect(gx - 22, gy, 44, 2);
      if (f.spars >= 2) for (let i = 0; i < 12; i++) b.fillRect(gx - 22 + i * 2, gy - i, 2, 2);
      if (f.spars >= 3) for (let i = 0; i < 12; i++) b.fillRect(gx + 20 - i * 2, gy - i, 2, 2);
    }
    if (f.framed) { b.fillStyle = PAL[C.yellow]; b.fillRect(gx - 1, gy - 12, 2, 14); }
    for (let w = 0; w < f.wings; w++) {
      const dir = w === 0 ? -1 : 1;
      for (let i = 0; i < 11; i++) { b.fillStyle = PAL[i % 3 ? C.white : C.lgrey]; b.fillRect(gx + dir * (2 + i * 2) - (dir < 0 ? 2 : 0), gy - 10 + i, 2, 10 - i); }
    }
    if (f.rudder) { b.fillStyle = PAL[C.orange]; b.fillRect(gx - 2, gy + 2, 4, 6); }
    if (f.damaged) { b.fillStyle = PAL[C.lred]; b.fillRect(gx + 6, gy - 6, 2, 2); b.fillRect(gx + 8, gy - 4, 2, 2); }
    // darkness: only your light, the plankton pool and the blowhole cut through it
    const p = this.player;
    const r = this.count('LIT LANTERN') ? 74 : this.count('GLOW JAR') ? 42 : 20;
    const flick = this.count('LIT LANTERN') ? Math.sin(this.time * 11) * 2 : 0;
    const lights = [[p.px + 8, p.py + 8, r + flick], [2 * TILE + 8, 3 * TILE + 8, 22], [10 * TILE, 8, 26]];
    b.fillStyle = PAL[C.black];
    for (let y = 0; y < VIEW_H; y += 2) for (let x = 0; x < W; x += 2) {
      let lit = 0;
      for (const [lx, ly, lr] of lights) {
        const d = Math.hypot(x + 1 - lx, y + 1 - ly);
        if (d < lr * 0.7) { lit = 2; break; }
        if (d < lr) lit = 1;
      }
      if (lit === 2) continue;
      if (lit === 1 && ((x >> 1) + (y >> 1)) % 2 === 0) continue;
      b.fillRect(x, y, 2, 2);
    }
    // gulp countdown, bottom-right
    const t = Math.ceil(this.gulpT);
    const txt = 'GULP IN ' + t;
    const col = t <= GULP_WARN ? (Math.floor(this.time * 4) % 2 ? C.lred : C.yellow) : this.flags.wedged ? C.lgreen : C.lgrey;
    const w = txt.length * CHAR_W + 6;
    this.rightCaption = { txt, col };
  }

  drawLevel3Extras() {
    const b = this.b;
    // the storm sail, once raised, billows from the mainmast
    if (this.flags.sail) {
      const sx = 7 * TILE, sy = 5 * TILE + 4, w = 7 * TILE, h = 2 * TILE;
      const bulge = Math.round(Math.sin(this.time * 2) * 2);
      for (let yy = 0; yy < h; yy += 2) for (let xx = 0; xx < w; xx += 2) {
        if (((xx >> 1) + (yy >> 1)) % 2 === 0) continue; // dithered so you can see the deck through it
        b.fillStyle = PAL[yy % 8 === 0 ? C.lgrey : C.white];
        b.fillRect(sx + xx, sy + yy + (xx > w / 2 ? bulge : 0), 2, 2);
      }
      b.fillStyle = PAL[C.brown]; b.fillRect(sx - 2, sy - 2, w + 4, 2);
    }
    // hold flood gauge, bottom-right of the map
    const f = Math.round(this.flood);
    const txt = f <= 0 ? 'HOLD: DRY' : 'HOLD: ' + f + '% FLOODED';
    const col = f <= 0 ? C.lgreen : f > 70 ? (Math.floor(this.time * 4) % 2 ? C.lred : C.yellow) : this.flags.leakPatched ? C.lblue : C.yellow;
    const w = txt.length * CHAR_W + 6;
    this.rightCaption = { txt, col };
    this.drawRain(0, VIEW_H);
    if (this.bolt > 0) { b.globalAlpha = 0.55; b.fillStyle = PAL[C.white]; b.fillRect(0, 0, W, VIEW_H); b.globalAlpha = 1; }
  }

  // slanting storm rain over the view (y0..y1 are view-relative)
  drawRain(y0, y1) {
    const b = this.b;
    b.fillStyle = PAL[C.lblue];
    const t = Math.floor(this.time * 30);
    for (let i = 0; i < 70; i++) {
      const x = Math.floor((hash(i, 1, 41) * W + t * 3) % W);
      const y = Math.floor(y0 + (hash(i, 2, 42) * (y1 - y0) + t * 7) % (y1 - y0));
      b.fillRect(x, y, 2, 1); b.fillRect(x - 2, y + 2, 2, 1);
    }
  }

  drawLevel2Extras() {
    const b = this.b;
    if (this.flags.lamp) {
      // sweeping beam from the lamp room
      const lx = 14 * TILE + 8, ly = 1 * TILE + 6;
      const a = this.time * 1.4;
      for (const side of [0, Math.PI]) {
        const dx = Math.cos(a + side), dy = Math.sin(a + side) * 0.5;
        for (let i = 3; i < 26; i++) {
          if (i % 2) continue;
          const px = Math.round((lx + dx * i * 6) / 2) * 2, py = Math.round((ly + dy * i * 6) / 2) * 2;
          b.fillStyle = PAL[i < 10 ? C.white : C.yellow];
          b.fillRect(px, py, 2, 2);
        }
      }
      this.drawShip(L2.SHIP.x * TILE - 4, L2.SHIP.y * TILE - 8, true);
    }
    // tide indicator, bottom-right of the map
    const [ph, left] = this.tidePhase();
    const txt = 'TIDE: ' + ph.toUpperCase() + ' ' + Math.ceil(left);
    const col = ph === 'low' ? (left < 10 && Math.floor(this.time * 4) % 2 ? C.yellow : C.lgreen) : ph === 'rising' ? (Math.floor(this.time * 4) % 2 ? C.lred : C.yellow) : C.lblue;
    const w = txt.length * CHAR_W + 6;
    this.rightCaption = { txt, col };
  }

  placeName() {
    const p = this.player;
    if (this.level === 6) return place6(this);
    if (this.level === 5) return place5(this);
    if (this.level === 4) {
      if (p.x >= 15 && p.y >= 6 && p.y <= 12) return 'NEAR THE THROAT';
      if (p.y <= 2) return 'UNDER THE BLOWHOLE';
      if (p.x <= 2) return 'BY THE BALEEN';
      return 'THE TONGUE';
    }
    if (this.level === 3) {
      if (p.y >= L3.HOLD_TOP) return 'THE HOLD';
      if (p.y <= 3) return 'THE BOW';
      if (p.y >= 10) return 'THE QUARTERDECK';
      return 'MAIN DECK';
    }
    if (this.level === 2) {
      const t = this.tileAt(p.x, p.y);
      if (t === 't') return 'TIDAL FLATS';
      if (p.y <= 3 && p.x >= 11) return 'THE HEADLAND';
      if (t === 'b') return 'THE BEACH';
      return 'LIGHTHOUSE ISLAND';
    }
    if (this.inCave()) return 'THE CAVE';
    if (this.tileAt(p.x, p.y) === '=') return 'LOG BRIDGE';
    if (p.x <= 5) return 'WEST BANK';
    if (p.x >= 14) return 'EAST BANK';
    if (p.x >= 7 && p.x <= 11) return 'THE ISLAND';
    return 'THE RIVER';
  }

  drawTile(t, wx, wy, x, y, wf) {
    if (this.level === 6) return drawTile6(this, t, wx, wy, x, y, wf);
    if (this.level === 5) return drawTile5(this, t, wx, wy, x, y, wf);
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
      // ---- level 4 (inside the whale)
      case 'n': {
        G('tongue');
        // the groove down the middle of the tongue, and darker edges where it meets the cheek
        if (wy === 9) { b.fillStyle = PAL[C.red]; b.fillRect(x, y + 12, 16, 2); b.fillStyle = PAL[C.purple]; b.fillRect(x, y + 14, 16, 2); }
        if (wy === 10) { b.fillStyle = PAL[C.purple]; b.fillRect(x, y, 16, 2); b.fillStyle = PAL[C.red]; b.fillRect(x, y + 2, 16, 2); }
        const edge = (t) => t === 'v' || t === '^' || t === '+' || t === '%' || t === '&';
        const up = this.tileAt(wx, wy - 1), dn = this.tileAt(wx, wy + 1), lf = this.tileAt(wx - 1, wy);
        b.fillStyle = PAL[C.red];
        if (edge(up)) b.fillRect(x, y, 16, 2);
        if (edge(dn)) b.fillRect(x, y + 14, 16, 2);
        if (edge(lf)) b.fillRect(x, y, 2, 16);
        break;
      }
      case 'v': G('cheek'); break;
      case '^': G('flesh'); break;
      case '+': G('baleen'); break;
      case '%': G('throat'); break;
      case '@': {
        G('flesh');
        b.fillStyle = PAL[C.black]; b.fillRect(x + 2, y, 12, 14);
        b.fillStyle = PAL[C.lblue]; b.fillRect(x + 5, y, 6, 3);
        break;
      }
      case '0': {
        G('tongue');
        b.fillStyle = PAL[C.blue]; b.fillRect(x + 2, y + 4, 12, 10);
        const fr = Math.floor(this.time * 5);
        for (let k = 0; k < 9; k++) { b.fillStyle = PAL[(k + fr) % 3 === 0 ? C.lgreen : C.cyan]; b.fillRect(x + 3 + ((k * 5 + fr) % 10), y + 5 + ((k * 3) % 8), 2, 1); }
        break;
      }
      case '>': G('tongue'); S('crate'); break;
      case '4': G('tongue'); S('barrel'); if (!this.flags.oil) { b.fillStyle = PAL[C.yellow]; b.fillRect(x + 7, y + 13, 2, 2); } break;
      case '6': G('tongue'); S('barrel'); break;
      case '-': G('tongue'); if (!this.flags.sack) S('sack'); break;
      case '$': G('tongue'); S('sailpile'); break;
      case '<': G('tongue'); S('rope'); break;
      case ':': G('tongue'); S(this.flags.crate2 ? 'crateOpen' : 'crate'); break;
      case 'a': {
        G('tongue');
        b.fillStyle = PAL[C.black]; b.globalAlpha = 0.35; b.fillRect(x + 2, y + 12, 14, 3); b.globalAlpha = 1; // shadow
        S('spar');
        if (Math.floor(this.time * 3 + wx) % 3 === 0) { b.fillStyle = PAL[C.white]; b.fillRect(x + 4, y + 6, 2, 2); b.fillRect(x + 3, y + 7, 4, 1); }
        break;
      }
      case ';': G('tongue'); S('fish'); break;
      case '*': G('tongue'); S('feather'); break;
      case '9': G('tongue'); S('bench'); break;
      case '7': {
        G('tongue');
        if (this.flags.wedged) { b.fillStyle = PAL[C.grey]; b.fillRect(x + 6, y, 4, 16); b.fillStyle = PAL[C.dgrey]; b.fillRect(x + 6, y, 1, 16); }
        else { b.fillStyle = PAL[C.black]; b.fillRect(x + 5, y + 2, 6, 12); }
        break;
      }
      case '&': G('cheek'); S('bedroll'); break;
      // ---- level 3 (the ship)
      case '#': G('deck'); break;
      case '~': G(this.isFloodedTile(wx, wy) ? 's' : 'holdfloor'); break;
      case '|': G('rail'); break;
      case 'h': G('deck'); b.fillStyle = PAL[C.black]; b.fillRect(x + 2, y + 1, 12, 14); b.fillStyle = PAL[C.orange]; for (let k = 3; k < 15; k += 3) b.fillRect(x + 4, y + k, 8, 1); break;
      case 'A': G('deck'); S('mast'); break;
      case 'y': G('deck'); S('pulley'); break;
      case 'Q': G('deck'); S('rope'); break;
      case 'N': G('deck'); S('sailpile'); break;
      case 'J': G('deck'); S('stove'); break;
      case 'e': G('deck'); S('barrel'); break;
      case 'l': G('deck'); S('lamps'); break;
      case 'z': G('deck'); S('hammock'); break;
      case 'm': G('deck'); S('desk'); break;
      case 'E': {
        G('deck');
        // dark plinth so the brass wheel stands out on the deck
        b.fillStyle = PAL[C.dgrey]; b.fillRect(x + 1, y + 1, 14, 14);
        S('wheel');
        if (Math.floor(this.time * 2) % 2) { b.fillStyle = PAL[C.white]; b.fillRect(x + 6, y + 4, 2, 1); }
        break;
      }
      case 'U': G(this.isFloodedTile(wx, wy) ? 's' : 'holdfloor'); S(this.flags.crates && this.flags.crates[wx + ',' + wy] ? 'crateOpen' : 'crate'); break;
      case 'j': G('holdfloor'); S(this.flags.chest ? 'chestopen' : 'chest'); break;
      case 'O': G('holdfloor'); S('locker'); break;
      case 'i': G(this.isFloodedTile(wx, wy) ? 's' : 'holdfloor'); S(this.flags.seachest ? 'chestopen' : 'chest'); break;
      case 'M': G(this.isFloodedTile(wx, wy) ? 's' : 'holdfloor'); S('pump'); break;
      case 'I': {
        G('rail');
        if (this.flags.leakPatched) { b.fillStyle = PAL[C.lgrey]; b.fillRect(x + 3, y + 4, 10, 8); b.fillStyle = PAL[C.dgrey]; b.fillRect(x + 4, y + 5, 1, 1); b.fillRect(x + 11, y + 5, 1, 1); b.fillRect(x + 4, y + 10, 1, 1); b.fillRect(x + 11, y + 10, 1, 1); }
        else {
          b.fillStyle = PAL[C.black]; b.fillRect(x + 6, y + 2, 3, 12);
          const fr = Math.floor(this.time * 10);
          for (let k = 0; k < 6; k++) { b.fillStyle = PAL[(k + fr) % 3 ? C.cyan : C.white]; b.fillRect(x + 9 + ((k * 3 + fr) % 6), y + 3 + ((k * 5 + fr) % 10), 2, 1); }
        }
        break;
      }
      // ---- level 2
      case 'S': G('w'); break;
      case 't': case 'o': case 'Z': {
        const [ph] = this.tidePhase();
        const wet = ph === 'high' || ph === 'falling' || (ph === 'rising' && Math.floor(this.time * 2 + wx + wy) % 3 === 0);
        G(wet ? 's' : 'wetsand');
        if (t === 'o') S('rockpool');
        if (t === 'Z') S('shipwreck');
        break;
      }
      case 'd': G('sand'); S('driftwood'); break;
      case 'G': G('sand'); S(this.flags.patched ? 'dinghyFixed' : 'dinghy'); break;
      case 'X': G('grass'); S('lighthouse'); break;
      case 'x': G('grass'); S(this.flags.lamp && Math.floor(this.time * 3) % 2 ? 'lampOn' : this.flags.lamp ? 'lampOn' : 'lampOff'); break;
      case 'P': G('grass'); S('palm'); break;
      case 'R': G('sand'); S('rock'); break;
      case 'q': {
        G('cliff');
        const fr = Math.floor(this.time * 6);
        for (let yy = 4; yy < 16; yy += 2) { b.fillStyle = PAL[(yy + fr) % 4 === 0 ? C.white : C.cyan]; b.fillRect(x + 7, y + yy, 2, 2); }
        b.fillStyle = PAL[C.cyan]; b.fillRect(x + 4, y + 14, 8, 2);
        break;
      }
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
      const { cx, half } = this.river(wy, r.sea);
      const l = Math.round(cx - half), rr = Math.round(cx + half);
      const yy = VIEW_Y + sy;
      // banks
      const row = Math.floor(wy / 2);
      const sea = r.sea;
      if (r.tunnel) {
        b.fillStyle = PAL[C.black]; b.fillRect(0, yy, l, 2); b.fillRect(rr, yy, W - rr, 2);
        b.fillStyle = PAL[C.dgrey]; b.fillRect(l, yy, rr - l, 2);
        const seam = (row + Math.floor(this.time * 4)) % 9 === 0;
        b.fillStyle = PAL[seam ? C.orange : C.brown]; b.fillRect(l - 4, yy, 4, 2); b.fillRect(rr, yy, 4, 2);
        if (hash(row, 7, 81) < 0.18) { b.fillStyle = PAL[C.grey]; b.fillRect(Math.floor((l + hash(row, 8, 82) * (rr - l)) / 2) * 2, yy, 2, 2); }
        if (hash(row, 9, 83) < 0.08) { b.fillStyle = PAL[C.red]; b.fillRect(Math.floor(hash(row, 1, 84) * (l - 6) / 2) * 2, yy, 4, 2); }
        continue;
      }
      if (r.sky) {
        // clear air between banks of cloud
        b.fillStyle = PAL[C.white]; b.fillRect(0, yy, l, 2); b.fillRect(rr, yy, W - rr, 2);
        b.fillStyle = PAL[C.lgrey];
        for (let k = 0; k < 6; k++) {
          const h = hash(row, k, 53);
          if (h < 0.5) { const cx2 = k % 2 ? h * 2 * (l - 6) : rr + 6 + h * 2 * (W - rr - 6); b.fillRect(Math.floor(cx2 / 2) * 2, yy, 6, 2); }
        }
        b.fillRect(l - 2, yy, 2, 2); b.fillRect(rr, yy, 2, 2);
        b.fillStyle = PAL[C.cyan]; b.fillRect(l, yy, rr - l, 2);
        if (hash(row, 3, 51) < 0.12) { b.fillStyle = PAL[C.white]; b.fillRect(Math.floor((l + hash(row, 4, 52) * (rr - l)) / 2) * 2, yy, 8, 2); }
        continue;
      }
      b.fillStyle = PAL[sea ? C.dgrey : C.green]; b.fillRect(0, yy, l - 6, 2); b.fillRect(rr + 6, yy, W - rr - 6, 2);
      b.fillStyle = PAL[sea ? ((row + Math.floor(this.time * 6)) % 3 ? C.lblue : C.white) : C.yellow]; b.fillRect(l - 6, yy, 6, 2); b.fillRect(rr, yy, 6, 2);
      b.fillStyle = PAL[C.blue]; b.fillRect(l, yy, rr - l, 2);
      // bank texture
      for (let k = 0; k < 4; k++) {
        const h1 = hash(row, k, 11);
        if (h1 < 0.5) {
          b.fillStyle = PAL[r.sea ? (h1 < 0.2 ? C.grey : C.black) : h1 < 0.15 ? C.lgreen : h1 < 0.3 ? C.dgrey : C.lgreen];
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
    // trees along banks (or reef rocks at sea) every so often
    const step = 48;
    const base = Math.floor((r.dist - 40) / step);
    for (let i = base; i < base + 6; i++) {
      const wy = i * step;
      const sy = RY - (wy - r.dist);
      const { cx, half } = this.river(wy, r.sea);
      for (const side of [-1, 1]) {
        const off = 16 + hash(i, side + 5, 31) * 50;
        const tx = side < 0 ? cx - half - 6 - off : cx + half + 6 + off - 16;
        if (hash(i, side, 32) < 0.7 && !r.sky && !r.tunnel) this.b.drawImage(sprite(r.sea ? 'rock' : 'tree'), Math.round(tx), Math.round(VIEW_Y + sy - 16));
      }
    }
    if (!withRaft) return;
    // obstacles
    for (const o of r.obs) {
      const sy = RY - (o.wy - r.dist);
      if (sy < -20 || sy > VIEW_H + 10) continue;
      if (r.tunnel) {
        if (o.kind === 'rock') b.drawImage(sprite('rock'), Math.round(o.x - 8), Math.round(VIEW_Y + sy - 12));
        else {
          const gl = Math.floor(this.time * 6) % 2;
          b.fillStyle = PAL[C.black]; b.fillRect(Math.round(o.x) - 16, VIEW_Y + sy - 3, 32, 6);
          b.fillStyle = PAL[gl ? C.orange : C.red]; b.fillRect(Math.round(o.x) - 14, VIEW_Y + sy - 1, 28, 2);
          b.fillStyle = PAL[C.yellow]; b.fillRect(Math.round(o.x) - 4 + gl * 4, VIEW_Y + sy - 1, 4, 2);
        }
        continue;
      }
      if (r.sky) {
        if (o.kind === 'rock') b.drawImage(sprite('gull'), Math.round(o.x - 8 + Math.sin(this.time * 3 + o.wy) * 4), Math.round(VIEW_Y + sy - 10));
        else {
          const sp = this.time * 6 + o.wy;
          b.fillStyle = PAL[C.white];
          for (let k = 0; k < 8; k++) b.fillRect(Math.round(o.x + Math.cos(sp + k) * (k + 4)), Math.round(VIEW_Y + sy + Math.sin(sp + k) * (k / 2 + 2)), 2, 2);
        }
        continue;
      }
      if (r.jungle && o.kind !== 'rock') {
        // a crocodile, cruising across the current
        const dir = o.vx < 0 ? -1 : 1, X = Math.round(o.x), Y = VIEW_Y + Math.round(sy);
        const sw = Math.round(Math.sin(this.time * 6 + o.wy) * 2);
        b.fillStyle = PAL[C.green]; b.fillRect(X - 14, Y - 3, 28, 6);
        b.fillStyle = PAL[C.lgreen]; for (let k = -10; k < 10; k += 4) b.fillRect(X + k, Y - 4, 2, 2);
        b.fillStyle = PAL[C.green]; b.fillRect(X + dir * 14 - (dir < 0 ? 8 : 0), Y - 2, 8, 4); b.fillRect(X - dir * 14 - (dir > 0 ? 6 : 0), Y - 1 + sw, 6, 2);
        b.fillStyle = PAL[C.yellow]; b.fillRect(X + dir * 12 - 1, Y - 4, 2, 2);
        b.fillStyle = PAL[C.lblue]; b.fillRect(X - 16, Y + 3, 4, 1); b.fillRect(X + 12, Y + 3, 4, 1);
        continue;
      }
      if (o.kind === 'rock') {
        b.fillStyle = PAL[C.white];
        const foam = Math.floor(this.time * 8) % 2;
        b.fillRect(Math.round(o.x) - 9, VIEW_Y + sy + 3 + foam, 4, 2); b.fillRect(Math.round(o.x) + 5, VIEW_Y + sy + 3 + (1 - foam), 4, 2);
        b.drawImage(sprite('rock'), Math.round(o.x - 8), Math.round(VIEW_Y + sy - 12));
      } else if (r.sea) {
        // a breaking wave crest
        const ph = Math.floor(this.time * 8) % 2;
        b.fillStyle = PAL[C.lblue]; b.fillRect(Math.round(o.x) - 14, VIEW_Y + sy - 2, 28, 4);
        b.fillStyle = PAL[C.white];
        for (let k = -14; k < 14; k += 4) b.fillRect(Math.round(o.x) + k + ph * 2, VIEW_Y + sy - 4, 2, 2);
        b.fillRect(Math.round(o.x) - 12, VIEW_Y + sy - 2, 24, 2);
      } else {
        b.drawImage(sprite('floatlog'), Math.round(o.x - 8), Math.round(VIEW_Y + sy - 8));
        b.drawImage(sprite('floatlog'), Math.round(o.x), Math.round(VIEW_Y + sy - 8));
      }
    }
    // the settlement at the finish
    const finishSy = RY - (r.len - r.dist);
    if (finishSy > -40 && r.tunnel) {
      // daylight at the tunnel mouth
      const fy = Math.round(VIEW_Y + finishSy);
      b.fillStyle = PAL[C.white]; b.fillRect(0, fy - 60, W, 50);
      b.fillStyle = PAL[C.yellow]; b.fillRect(0, fy - 12, W, 6);
      b.fillStyle = PAL[C.lgreen]; b.fillRect(0, fy - 70, W, 12);
    } else if (finishSy > -40 && r.sky) {
      // the beach comes up to meet you
      const fy = Math.round(VIEW_Y + finishSy);
      b.fillStyle = PAL[C.yellow]; b.fillRect(0, fy - 20, W, 20);
      b.fillStyle = PAL[C.green]; b.fillRect(0, fy - 60, W, 40);
      b.drawImage(sprite('hut'), 60, fy - 52); b.drawImage(sprite('hut'), 240, fy - 46); b.drawImage(sprite('palm'), 150, fy - 56);
    } else if (finishSy > -60 && r.jungle) {
      const fy = Math.round(VIEW_Y + finishSy);
      b.fillStyle = PAL[C.blue]; b.fillRect(0, fy - 90, W, 90);
      b.fillStyle = PAL[C.yellow]; b.fillRect(0, fy - 4, 60, 6); b.fillRect(W - 60, fy - 4, 60, 6);
      this.drawShip(140, fy - 80, true);
    } else if (finishSy > -40 && r.sea && !r.storm) {
      const { cx } = this.river(r.len, r.sea);
      this.drawShip(Math.round(cx - 20), Math.round(VIEW_Y + finishSy - 40), true);
    } else if (finishSy > -40) {
      const { cx, half } = this.river(r.len, r.sea);
      const dx = Math.round(cx + half - 30);
      for (let i = 0; i < 3; i++) b.drawImage(sprite('dock'), dx + i * 16 - 16, Math.round(VIEW_Y + finishSy - 8));
      b.drawImage(sprite('hut'), Math.round(cx + half + 12), Math.round(VIEW_Y + finishSy - 30));
      b.drawImage(sprite('hut'), Math.round(cx + half + 32), Math.round(VIEW_Y + finishSy - 6));
      b.drawImage(sprite('hut'), Math.round(cx - half - 40), Math.round(VIEW_Y + finishSy - 20));
    }
    // the rival canoe
    if (r.jungle && !(r.lost && r.done > 1.2)) {
      const rsy = RY - (r.rival - r.dist);
      if (rsy > -30 && rsy < VIEW_H + 20) {
        this.drawCanoe(Math.round(r.rivalX || this.river(r.rival, r.sea).cx), Math.round(VIEW_Y + rsy), true);
      }
    }
    // raft + hero
    const blink = r.inv > 0 && Math.floor(this.time * 12) % 2;
    if (!blink) {
      const nm = r.tilt < -0.3 ? 'heroRaftL' : r.tilt > 0.3 ? 'heroRaftR' : 'heroRaft';
      const bob = Math.round(Math.sin(this.time * 6));
      b.fillStyle = PAL[C.white];
      if (!r.sky && Math.floor(this.time * 10) % 2) b.fillRect(Math.round(r.x) - 8, VIEW_Y + RY + 7, 16, 2);
      if (r.tunnel) {
        // running for your life - the boulder right behind
        const run = Math.floor(this.time * 10) % 2;
        b.drawImage(sprite(run ? 'heroUp1' : 'heroUp2'), Math.round(r.x - 8), VIEW_Y + RY - 10);
        const gap = 14 + Math.max(0, r.hp) * 8 + 26 - (r.done && r.hp <= 0 ? 22 : 0);
        const bx = this.river(r.dist - gap / 2, r.sea).cx, by = VIEW_Y + RY + gap;
        this.drawBoulder(Math.round(bx), Math.round(by), 26, r.dist / 26);
      } else if (r.sky) {
        // castaway hanging under a canvas glider
        this.drawGlider(Math.round(r.x), VIEW_Y + RY - 6 + bob, r.tilt);
      } else if (r.storm) {
        // you are sailing the ship itself
        this.drawShip(Math.round(r.x - 20), VIEW_Y + RY - 30 + bob, false);
      } else if (r.jungle) {
        this.drawCanoe(Math.round(r.x), VIEW_Y + RY + bob, false);
      } else if (r.sea) {
        // castaway (top half of the sprite) sitting in the dinghy
        b.drawImage(sprite(nm), 0, 0, 16, 8, Math.round(r.x - 8), VIEW_Y + RY - 10 + bob, 16, 8);
        b.drawImage(sprite('dinghyFixed'), Math.round(r.x - 8), VIEW_Y + RY - 14 + bob);
      } else b.drawImage(sprite(nm), Math.round(r.x - 8), VIEW_Y + RY - 8 + bob);
    }
  }

  // a dugout canoe with a paddler (yours, or the ball team's)
  drawCanoe(x, y, rival) {
    const b = this.b, f = (c, xx, yy, w, h) => { b.fillStyle = PAL[c]; b.fillRect(x + xx, y + yy, w, h); };
    f(C.brown, -5, -12, 10, 24); f(C.orange, -4, -11, 8, 22); f(C.black, -3, -8, 6, 16); f(C.brown, -2, -14, 4, 3); f(C.brown, -2, 11, 4, 3);
    if (rival) { f(C.black, -3, -4, 6, 2); f(C.lred, -3, -2, 6, 4); f(C.red, -4, 2, 8, 5); f(C.lgreen, -1, -8, 2, 4); }
    else b.drawImage(sprite('heroRaft'), 0, 0, 16, 9, x - 8, y - 6, 16, 9);
    const p = Math.floor(this.time * 4) % 2;
    f(C.yellow, p ? -9 : 5, -2, 4, 2); f(C.orange, p ? -10 : 8, 0, 2, 4);
  }

  renderRapids() {
    const b = this.b;
    this.statusBar();
    const r = this.r;
    if (r.storm) {
      if (this.bolt > 0) this.bolt -= 1 / 60;
      if (Math.random() < 0.006) { this.bolt = 0.15; sfx.crash(); }
    }
    b.save();
    b.beginPath(); b.rect(0, VIEW_Y, W, VIEW_H); b.clip();
    if (this.shake > 0) b.translate(Math.round((Math.random() - 0.5) * 6), 0);
    this.drawRiverScene(r, true);
    if (r.storm) { b.translate(0, VIEW_Y); this.drawRain(0, VIEW_H); if (this.bolt > 0) { b.globalAlpha = 0.5; b.fillStyle = PAL[C.white]; b.fillRect(0, 0, W, VIEW_H); b.globalAlpha = 1; } b.translate(0, -VIEW_Y); }
    b.restore();

    this.messagePanel();
    // progress bar in place of the bag
    const pct = clamp(r.dist / r.len, 0, 1);
    drawText(b, 'DOWNRIVER', this.PX + 4, this.INV_Y, PAL[C.lgrey], 2);
    b.fillStyle = PAL[C.dgrey]; b.fillRect(this.PX + 118, this.INV_Y, 196, 14);
    b.fillStyle = PAL[C.cyan]; b.fillRect(this.PX + 120, this.INV_Y + 2, Math.round(192 * pct), 10);
    if (r.jungle) { b.fillStyle = PAL[C.lred]; b.fillRect(this.PX + 120 + Math.round(192 * clamp(r.rival / r.len, 0, 1)) - 1, this.INV_Y, 3, 14); }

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

  // ---------- level 1 complete
  renderLevelUp() {
    const b = this.b;
    this.statusBar();
    b.save();
    b.beginPath(); b.rect(0, VIEW_Y, W, VIEW_H); b.clip();
    this.drawRiverScene({ dist: this.time * 30, x: 160, sea: true }, false);
    b.restore();
    b.fillStyle = PAL[C.black]; b.fillRect(20, VIEW_Y + 40, 280, 150);
    b.fillStyle = PAL[C.lgreen]; b.fillRect(20, VIEW_Y + 40, 280, 2); b.fillRect(20, VIEW_Y + 188, 280, 2);
    const ramp = [C.yellow, C.white, C.cyan, C.lgreen];
    const done = this.level - 1;
    drawText(b, 'LEVEL ' + done + ' COMPLETE!', 58, VIEW_Y + 54, PAL[ramp[Math.floor(this.time * 6) % ramp.length]], 2);
    drawText(b, ['', 'YOU ESCAPED THE RIVER', 'THE SHIP PICKED YOU UP', 'A WHALE ATE THE SHIP!', 'YOU FELL INTO A VOLCANO!', 'OUT OF THE VOLCANO!'][done], 34, VIEW_Y + 84, PAL[C.white], 2);
    drawText(b, 'DAY ' + this.day + '.', 34, VIEW_Y + 104, PAL[C.white], 2);
    drawText(b, 'LEVEL ' + this.level + ':', 34, VIEW_Y + 134, PAL[C.yellow], 2);
    drawText(b, ['', '', 'THE LIGHTHOUSE', 'STORM AT SEA', 'INSIDE THE WHALE', 'MYSTERIOUS VOLCANO', 'FESTIVAL OF THE SUN'][this.level], 34, VIEW_Y + 154, PAL[C.yellow], 2);
    this.messagePanel();
    this.drawButtons([{ label: 'CONTINUE TO LEVEL ' + this.level, fn: () => this.setMode('play') }]);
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
    this.drawButtons([{ label: this.level >= 2 ? 'TRY LEVEL ' + this.level + ' AGAIN' : 'TRY AGAIN', fn: () => this.startAt(this.level || 1) }, { label: 'TITLE SCREEN', fn: () => { this.messages = []; this.setMode('title'); } }]);
  }

  // ---------- win
  drawGlider(gx, gy, tiltF = 0) {
    const b = this.b, tilt = Math.round(tiltF * 3);
    for (let i = 0; i < 14; i++) { b.fillStyle = PAL[i % 3 ? C.white : C.lgrey]; b.fillRect(gx - 2 - i * 2, gy - 6 + i / 2 + (i * tilt) / 7, 2, 3); b.fillRect(gx + i * 2, gy - 6 + i / 2 - (i * tilt) / 7, 2, 3); }
    b.fillStyle = PAL[C.orange]; b.fillRect(gx - 1, gy - 8, 2, 12);
    b.drawImage(sprite('heroDown1'), 0, 0, 16, 10, gx - 8, gy - 2, 16, 10);
  }

  // ---------- cutscenes (tap SKIP to jump to the end)
  startCutscene(kind) {
    this.cut = { kind, step: 0, len: kind === 'whale' || kind === 'trader' || kind === 'ship' ? 8.5 : kind === 'sea' ? 8 : 7.5 };
    this.messages = [];
    this.setMode('cutscene');
  }

  updateCutscene() {
    const c = this.cut, t = this.modeT;
    const beats = c.kind === 'sea' ? [
      [0.1, () => this.say('THE RIVER WIDENS... YOU DRIFT PAST AN EMPTY JETTY AND OUT TO THE OPEN SEA.')],
      [2.6, () => { sfx.splash(); this.say('THE SUN SETS. THE WAVES GROW BIGGER... AND BIGGER.'); }],
      [4.4, () => { sfx.blip(); this.say('A ROCKY ISLAND WITH A DARK LIGHTHOUSE LOOMS AHEAD!'); }],
      [5.6, () => { sfx.crash(); this.shake = 0.6; this.say('CRUNCH! THE RAFT SMASHES ON THE ROCKS!'); }],
      [6.6, () => this.say('YOU CRAWL UP THE BEACH, SOAKED AND SHIVERING.')],
    ] : c.kind === 'ship' ? [
      [0.1, () => { sfx.splash(); this.say('THE LIGHTHOUSE BEAM SWEEPS THE SEA. YOU ROW HARD FOR THE ANCHORED SHIP.'); }],
      [3.4, () => { sfx.pickup(); this.say('SAILORS THROW DOWN A ROPE LADDER AND HAUL YOU ABOARD. SAVED!'); }],
      [5.2, () => { sfx.select(); this.say('THE SHIP WEIGHS ANCHOR AND SETS SAIL FOR HOME...'); }],
      [6.6, () => { sfx.crash(); this.bolt = 0.2; this.say('...STRAIGHT INTO A GATHERING STORM!'); }],
    ] : c.kind === 'village' ? [
      [0.1, () => { sfx.crash(); this.say('THE BOULDER SLAMS INTO THE TUNNEL MOUTH BEHIND YOU AND YOU TUMBLE OUT INTO THE SUNLIGHT...'); }],
      [1.6, () => this.say('...ROLLING HEAD OVER HEELS DOWN A GRASSY HILLSIDE!')],
      [3.4, () => { sfx.blip(); this.say('YOU SIT UP, DIZZY. FACES PEER AT YOU FROM BETWEEN THE MAIZE STALKS...'); }],
      [5.4, () => this.say('"A SPIRIT... FROM THE MOUNTAIN!" THEY WHISPER.')],
    ] : c.kind === 'trader' ? [
      [0.1, () => { sfx.fanfare(); this.say('THE TRADERS HAUL YOU ABOARD AS THE SUN SETS.'); }],
      [2.5, () => this.say('BEHIND YOU, FIREWORKS BURST OVER THE VILLAGE - THE FESTIVAL OF THE SUN IS IN FULL SWING.')],
      [5.2, () => { sfx.select(); this.say('THE BOAT TURNS FOR THE OPEN SEA... AND HOME?'); }],
    ] : c.kind === 'whale' ? [
      [0.1, () => this.say('HARBOUR LIGHTS! HOME AT LAST...')],
      [1.4, () => { sfx.splash(); this.say('...BUT THE SEA AHEAD BEGINS TO BULGE.'); }],
      [3.0, () => { sfx.crash(); this.say('A GREAT WHITE WHALE RISES AND DROPS ITS JAW!'); }],
      [4.7, () => { sfx.timber(); this.shake = 0.6; this.say('GULP! THE WHOLE SHIP IS SWALLOWED!'); }],
      [6.2, () => { sfx.collapse(); this.say('EVERYTHING GOES BLACK...'); }],
    ] : [
      [0.1, () => this.say('LAND AHEAD - AN ISLAND WITH A SMOKING MOUNTAIN. YOU LINE UP FOR THE BEACH...')],
      [3.0, () => { sfx.splash(); this.say('WHOOSH! A HOT GUST CATCHES THE WINGS!'); }],
      [4.6, () => { sfx.error(); this.say('YOU ARE BLOWN UP... AND UP... TOWARDS THE CRATER!'); }],
      [5.7, () => { sfx.crash(); this.shake = 0.5; this.say('DOWN INTO THE VOLCANO YOU GO...'); }],
    ];
    while (c.step < beats.length && t >= beats[c.step][0]) { beats[c.step][1](); c.step++; }
    if (t >= c.len) this.endCutscene();
  }

  endCutscene() {
    const kind = this.cut.kind;
    this.cut = null;
    if (kind === 'sea') this.levelComplete(true, 2);
    else if (kind === 'ship') this.levelComplete(true, 3);
    else if (kind === 'whale') this.levelComplete(true, 4);
    else if (kind === 'village') this.levelComplete(true, 6);
    else if (kind === 'trader') this.win();
    else this.levelComplete(true, 5);
  }

  renderCutscene() {
    const b = this.b, t = this.modeT;
    this.statusBar();
    b.save();
    b.beginPath(); b.rect(0, VIEW_Y, W, VIEW_H); b.clip();
    b.translate(this.shake > 0 ? Math.round((Math.random() - 0.5) * 6) : 0, VIEW_Y);
    if (this.cut && this.cut.kind === 'sea') this.drawSeaScene(t);
    else if (this.cut && this.cut.kind === 'ship') this.drawShipScene(t);
    else if (this.cut && this.cut.kind === 'whale') this.drawWhaleScene(t);
    else if (this.cut && this.cut.kind === 'village') drawVillageScene(this, t);
    else if (this.cut && this.cut.kind === 'trader') drawTraderScene(this, t, (x, y, fl) => this.drawShip(x, y, fl));
    else this.drawVolcanoScene(t, true);
    // fade to black at the end
    const len = this.cut ? this.cut.len : 1;
    const fade = clamp((t - (len - 1.6)) / 1.2, 0, 1);
    if (fade > 0) { b.globalAlpha = fade; b.fillStyle = PAL[C.black]; b.fillRect(0, 0, W, VIEW_H); b.globalAlpha = 1; }
    b.restore();
    this.messagePanel();
    this.drawButtons([{ label: 'SKIP', more: true, fn: () => this.endCutscene() }]);
  }

  // a solid, shaded stone ball; 'roll' turns its surface as it rolls towards the viewer
  drawBoulder(cx, cy, R, roll) {
    const b = this.b;
    // shadow on the floor
    b.fillStyle = PAL[C.black]; b.globalAlpha = 0.5;
    b.fillRect(cx - R + 4, cy + R - 4, R * 2 - 8, 6); b.globalAlpha = 1;
    const bayer = [0, 2, 3, 1];
    for (let py = -R; py < R; py += 2) for (let px = -R; px < R; px += 2) {
      const nx = (px + 1) / R, ny = (py + 1) / R, d2 = nx * nx + ny * ny;
      if (d2 > 1) continue;
      const nz = Math.sqrt(1 - d2);
      // light from the top-left, in front
      let l = -0.45 * nx - 0.6 * ny + 0.66 * nz;
      // surface texture: pits and cracks fixed to the rolling stone
      const lat = Math.asin(Math.max(-1, Math.min(1, ny))) * 3 + roll, lon = Math.asin(Math.max(-1, Math.min(1, nx / Math.max(0.2, Math.sqrt(1 - ny * ny))))) * 3;
      const cu = Math.floor(lon * 1.6), cv = Math.floor(lat * 1.6);
      const h = hash(cu, ((cv % 997) + 997) % 997, 91);
      const fu = lon * 1.6 - cu, fv = lat * 1.6 - cv;
      if (h < 0.35 && Math.abs(fu - 0.5) < 0.22 && Math.abs(fv - 0.5) < 0.22) l -= 0.35;      // pit
      if (h > 0.8 && Math.abs(fu - fv) < 0.1) l -= 0.3;                                       // crack
      l += (hash(px, py, 92) - 0.5) * 0.12;                                                   // grain
      const level = l * 4 + 0.6 + bayer[((py >> 1) & 1) * 2 + ((px >> 1) & 1)] / 4;
      const col = level > 3.6 ? C.lgrey : level > 2.4 ? C.grey : level > 1.2 ? C.dgrey : C.black;
      b.fillStyle = PAL[col]; b.fillRect(cx + px, cy + py, 2, 2);
    }
    // a glint and a hard dark rim so it reads as one heavy mass
    b.fillStyle = PAL[C.white]; b.fillRect(cx - Math.round(R * 0.45), cy - Math.round(R * 0.55), 4, 2);
    b.fillStyle = PAL[C.black];
    for (let k = 0; k < 48; k++) { const an = (k / 48) * Math.PI * 2; b.fillRect(Math.round(cx + Math.cos(an) * R - 1), Math.round(cy + Math.sin(an) * R - 1), 2, 2); }
  }

  // out of the river mouth, across the sea at sunset, wrecked on the lighthouse island
  drawSeaScene(t) {
    const b = this.b, seaY = 170;
    const f = (c, x, y, w, h) => { b.fillStyle = PAL[c]; b.fillRect(Math.round(x), Math.round(y), w, h); };
    const smooth = (a, z) => { const k = clamp((t - a) / (z - a), 0, 1); return k * k * (3 - 2 * k); };
    // the sky darkens from day to dusk
    const dusk = smooth(1.5, 4.5);
    const bands = dusk < 0.33 ? [C.cyan, C.cyan, C.lblue] : dusk < 0.66 ? [C.lblue, C.lred, C.orange] : [C.blue, C.purple, C.lred];
    for (let i = 0; i < 3; i++) f(bands[i], 0, i * (seaY / 3), W, seaY / 3 + 1);
    if (dusk > 0.2) { f(C.yellow, 40, seaY - 14 + dusk * 14, 22, 14 - dusk * 12); }
    for (let k = 0; k < 3; k++) { const x = (k * 110 + this.time * 6) % (W + 50) - 50; f(dusk > 0.6 ? C.grey : C.white, x, 26 + k * 18, 36, 5); f(dusk > 0.6 ? C.grey : C.white, x + 6, 21 + k * 18, 20, 5); }
    // the sea, rougher as night comes
    const rough = 1 + smooth(2.5, 5) * 2;
    f(C.blue, 0, seaY, W, VIEW_H - seaY);
    for (let y = seaY + 2; y < VIEW_H; y += 4) for (let k = 0; k < 3; k++) {
      const x = Math.floor((hash(y, k, 71) * W + this.time * 18 * (k + 1)) % W);
      f(k ? C.lblue : C.white, x, y + Math.round(Math.sin(this.time * 3 + x / 20) * rough), 6 + rough * 2, 2);
    }
    // the river mouth and the empty jetty slide away to the left
    const away = smooth(0, 3.2) * 180;
    f(C.green, -away, seaY - 20, 90, 30); f(C.yellow, -away + 60, seaY - 4, 40, 10);
    for (let i = 0; i < 3; i++) b.drawImage(sprite('dock'), Math.round(-away + 92 + i * 16), seaY - 2);
    b.drawImage(sprite('tree'), Math.round(-away + 10), seaY - 34); b.drawImage(sprite('tree'), Math.round(-away + 34), seaY - 30);
    // the island with its dark lighthouse rises over the horizon
    const isl = smooth(3.4, 5.2);
    const ix = 330 - isl * 120;
    f(C.dgrey, ix, seaY - 10, 130, 30); f(C.yellow, ix + 10, seaY + 14, 120, 10); f(C.green, ix + 30, seaY - 22, 90, 14);
    b.drawImage(sprite('lighthouse'), Math.round(ix + 70), seaY - 62, 32, 48);
    for (let k = 0; k < 5; k++) b.drawImage(sprite('rock'), Math.round(ix - 14 + k * 9), seaY + 6 + (k % 2) * 6);
    // your raft rides the waves towards it, then smashes on the rocks
    const bob = Math.sin(this.time * 4) * rough * 2;
    const rx = 40 + smooth(0.3, 5.6) * (ix - 40 - 4);
    if (t < 5.6) b.drawImage(sprite('heroRaft'), Math.round(rx), Math.round(seaY + 30 + bob), 24, 24);
    else {
      const k = t - 5.6;
      for (let i = 0; i < 5; i++) b.drawImage(sprite('floatlog'), Math.round(rx + Math.cos(i * 1.3) * k * 30), Math.round(seaY + 34 + Math.sin(i * 2.1) * k * 12 + bob), 16, 16);
      const crawl = smooth(6.4, 7.8);
      b.drawImage(sprite(Math.floor(this.time * 4) % 2 ? 'heroSide1' : 'heroSide2'), Math.round(rx + 10 + crawl * 50), Math.round(seaY + 26 - crawl * 14));
    }
  }

  // rowing out to the ship under the lighthouse beam, climbing aboard, sailing into a storm
  drawShipScene(t) {
    const b = this.b, seaY = 190;
    const f = (c, x, y, w, h) => { b.fillStyle = PAL[c]; b.fillRect(Math.round(x), Math.round(y), w, h); };
    const smooth = (a, z) => { const k = clamp((t - a) / (z - a), 0, 1); return k * k * (3 - 2 * k); };
    const storm = smooth(6.0, 7.4);
    f(storm > 0.5 ? C.black : C.blue, 0, 0, W, seaY);
    for (let i = 0; i < 30; i++) if (storm < 0.5) f(C.white, hash(i, 1, 72) * W, hash(i, 2, 73) * (seaY - 40), 1, 1);
    // storm clouds roll in
    if (storm > 0) for (let k = 0; k < 9; k++) { const x = W - storm * (W + 40) + k * 44; f(k % 2 ? C.dgrey : C.grey, x, 10 + (k % 3) * 12, 60, 16); }
    f(C.blue, 0, seaY, W, VIEW_H - seaY);
    const rough = 1 + storm * 3;
    for (let y = seaY + 2; y < VIEW_H; y += 4) { const x = Math.floor((hash(y, 3, 74) * W + this.time * 16) % W); f(C.lblue, x, y + Math.round(Math.sin(this.time * 3 + x / 25) * rough), 10, 2); }
    // the lighthouse on its rock, lamp lit, beam sweeping
    f(C.dgrey, 0, seaY - 16, 70, 26); f(C.yellow, 0, seaY + 6, 60, 6);
    b.drawImage(sprite('lighthouse'), 22, seaY - 72, 32, 64);
    const ang = this.time * 1.6, lx = 38, ly = seaY - 70;
    b.fillStyle = PAL[C.yellow]; b.globalAlpha = 0.35;
    for (let s = 6; s < 220; s += 3) { const w2 = 2 + s * 0.12; b.fillRect(Math.round(lx + Math.cos(ang) * s - w2 / 2), Math.round(ly + Math.sin(ang) * s * 0.25 - w2 / 4), Math.round(w2), Math.max(2, Math.round(w2 / 2))); }
    b.globalAlpha = 1;
    f(C.white, lx - 4, ly - 2, 8, 6);
    // the ship at anchor, then under sail
    const sail = smooth(5.2, 8.4);
    const sx = 210 + sail * 140, sy = seaY - 26 + Math.round(Math.sin(this.time * 2) * rough);
    this.drawShip(Math.round(sx), sy, true);
    // row out, climb the ladder, and you're aboard
    const row = smooth(0.2, 3.3);
    const dx = 70 + row * 124, dy = seaY + 8 + Math.sin(this.time * 4) * 2;
    if (t < 3.4) {
      b.drawImage(sprite('heroRaft'), 0, 0, 16, 8, Math.round(dx - 8), Math.round(dy - 10), 16, 8);
      b.drawImage(sprite('dinghyFixed'), Math.round(dx - 8), Math.round(dy - 14));
      if (Math.floor(this.time * 4) % 2) f(C.orange, dx - 12, dy - 2, 4, 2); else f(C.orange, dx + 8, dy - 2, 4, 2);
    } else {
      b.drawImage(sprite('dinghyFixed'), Math.round(dx - 8 - (t - 3.4) * 6), Math.round(dy - 14));
      if (t < 5.2) {
        for (let y = sy + 24; y < seaY + 4; y += 3) { f(C.orange, sx + 2, y, 1, 2); f(C.orange, sx + 8, y, 1, 2); f(C.brown, sx + 2, y, 7, 1); }
        const climb = smooth(3.4, 4.8);
        b.drawImage(sprite(Math.floor(this.time * 6) % 2 ? 'heroUp1' : 'heroUp2'), Math.round(sx - 3), Math.round(seaY - 10 - climb * 30));
      }
    }
    // rain and lightning as the storm hits
    if (storm > 0.3) this.drawRain(0, VIEW_H);
    if (t > 6.6 && t < 6.8 || t > 7.6 && t < 7.7) { b.globalAlpha = 0.5; f(C.white, 0, 0, W, VIEW_H); b.globalAlpha = 1; }
  }

  // the harbour, the ship... and the white whale
  drawWhaleScene(t) {
    const b = this.b, seaY = 150;
    const smooth = (a, z) => { const k = clamp((t - a) / (z - a), 0, 1); return k * k * (3 - 2 * k); };
    // stormy sky, harbour lights on the horizon, rain
    b.fillStyle = PAL[C.blue]; b.fillRect(0, 0, W, seaY);
    for (let i = 0; i < 9; i++) { b.fillStyle = PAL[Math.floor(this.time * 3 + i) % 4 ? C.yellow : C.white]; b.fillRect(18 + i * 13, seaY - 6, 2, 2); }
    b.fillStyle = PAL[C.dgrey]; b.fillRect(10, seaY - 4, 120, 4);
    this.drawRain(0, seaY);
    // sea
    b.fillStyle = PAL[C.blue]; b.fillRect(0, seaY, W, VIEW_H - seaY);
    for (let y = seaY; y < VIEW_H; y += 4) for (let k = 0; k < 3; k++) {
      const x = Math.floor((hash(y, k, 61) * W + this.time * 20 * (k + 1)) % W);
      b.fillStyle = PAL[k ? C.lblue : C.white]; b.fillRect(x, y, 8, 2);
    }
    // a great white whale surges up beside the ship, drops its jaw, swallows, and dives
    const rise = smooth(1.3, 2.9), dive = smooth(5.4, 7.0);
    const bobY = Math.sin(this.time * 2.2) * 3 * (1 - dive);
    const ox = Math.round(150 - 20 * dive), oy = Math.round(330 - 160 * rise + 220 * dive + bobY);
    const open = smooth(2.9, 3.4) * (1 - smooth(4.5, 4.9));
    const ang = open * 0.5, pivX = ox + 112, pivY = oy, JL = 112;
    const jawTop = (x) => pivY + (pivX - x) * Math.tan(ang);
    const shipX = Math.round(30 + 150 * smooth(0, 4.3)), shipY = 176;
    const shipVisible = t < 4.85;
    const wl = 208;                                    // the waterline at the ship
    const px = (c, x, y, w, h) => { b.fillStyle = PAL[c]; b.fillRect(Math.round(x), Math.round(y), w, h); };
    const onScreen = oy - 70 < VIEW_H;
    // inside the mouth (behind the ship)
    if (onScreen && open > 0.02) for (let x = ox + 4; x < pivX; x += 2) {
      const jt = jawTop(x);
      if (jt > oy + 1) { px(C.black, x, oy, 2, jt - oy); if (jt - oy > 10) px(C.red, x, jt - 6, 2, 4); }
    }
    if (shipVisible) {
      const inMouth = t > 3.2 && shipX + 20 > ox + 8;
      if (inMouth) {
        // scooped up: the closing jaw lifts it and the mouth swallows it
        b.save(); b.beginPath(); b.moveTo(ox + 4, oy); b.lineTo(pivX, oy); b.lineTo(pivX, oy + 1); b.lineTo(ox + 4, jawTop(ox + 4) + 2); b.closePath(); b.clip();
        this.drawShip(shipX, Math.min(shipY, Math.round(jawTop(shipX + 20)) - 32), true);
        b.restore();
      } else this.drawShip(shipX, shipY, true);
    }
    if (onScreen) {
      // head and body, column by column: a huge blunt head, back sloping away
      for (let x = ox; x < W + 2; x += 2) {
        const dx = x - ox;
        let top = oy - 66, bot = oy;
        if (dx < 20) { const k = (20 - dx) / 20; top += Math.round((1 - Math.sqrt(1 - k * k)) * 20); bot -= Math.round((1 - Math.sqrt(1 - k * k)) * 8); }
        if (dx > 150) top += Math.round((dx - 150) * 0.28);
        if (dx >= 112) bot = oy + Math.min(36, Math.round((dx - 112) * 0.7));
        for (let y = top; y < bot; y += 2) {
          const fromTop = y - top, fromBot = bot - y;
          let c = C.white;
          if (fromTop < 2 || dx < 2) c = C.grey;                       // outline
          else if (fromBot < 10) c = (x + y) % 4 ? C.lgrey : C.white;  // shaded belly
          else if (fromBot < 4) c = C.lgrey;
          // old harpoon scars and wrinkles in the white hide
          if (c === C.white) {
            const sx = Math.floor(x / 14), sy = Math.floor(y / 10);
            const h = hash(sx, sy - Math.floor(oy / 10), 93);
            if (h < 0.18 && ((x - y) & 6) === 0) c = C.lgrey;
            if (dx > 120 && (y - top) % 12 === 6 && (x >> 1) % 5 < 3) c = C.lgrey;
          }
          px(c, x, y, 2, 2);
        }
      }
      // lower jaw: long and narrow, hinged at the back, with a row of teeth
      for (let s2 = 0; s2 < JL; s2 += 2) {
        const x = pivX - s2 * Math.cos(ang), y = pivY + s2 * Math.sin(ang);
        const th = s2 > JL - 14 ? 6 : 10;
        px(C.lgrey, x, y, 2, th); px(C.white, x, y, 2, 2); px(C.grey, x, y + th - 2, 2, 2);
        if (open > 0.15 && s2 % 8 === 4 && s2 > 10) px(C.white, x, y - 4, 2, 4);
      }
      // blowhole spray
      const spout = (t > 1.9 && t < 3.1) || (t > 5.0 && t < 5.8);
      if (spout) for (let k = 0; k < 22; k++) {
        const age = (this.time * 1.8 + k / 22) % 1;
        const sx = ox + 10 - age * 26 + Math.sin(k * 2.3) * age * 12, sy = oy - 66 - age * 60;
        px(age < 0.6 ? C.white : C.lblue, sx, sy, 2 + (k % 2) * 2, 2);
      }
      // the eye, near the corner of the mouth - it blinks
      const blink = (this.time % 2.4) < 0.15;
      px(C.lgrey, ox + 128, oy - 18, 10, 8);
      if (blink) px(C.dgrey, ox + 128, oy - 15, 10, 2);
      else { px(C.black, ox + 130, oy - 16, 6, 4); px(C.white, ox + 130, oy - 16, 2, 2); }
      // a paddling flipper
      const fl = Math.round(Math.sin(this.time * 4) * 4);
      for (let k = 0; k < 10; k++) px(k < 2 ? C.grey : C.lgrey, ox + 150 - k * 2, oy + 20 + k * 2 + Math.round(fl * k / 10), 10, 2);
      // waterline over the submerged part
      if (wl < VIEW_H) { b.globalAlpha = 0.6; px(C.blue, ox - 4, wl, W - ox + 8, VIEW_H - wl); b.globalAlpha = 1; }
      for (let x = ox - 4; x < W; x += 6) if (hash(x, Math.floor(this.time * 6), 94) < 0.5) px(C.white, x, wl - 2, 4, 2);
      // splash where it breaks the surface
      if (t > 1.3 && t < 3.2) for (let k = 0; k < 18; k++) px(C.white, ox - 10 + hash(k, Math.floor(t * 8), 62) * 200, wl - 6 - hash(k, 1, 63) * 26, 3, 3);
    }
    // the dive: the great tail flukes lift out of the water, then slap down
    const tail = smooth(5.8, 6.6) * (1 - smooth(7.2, 7.9));
    if (tail > 0) {
      const tx = 270, ty = wl - Math.round(tail * 70);
      for (let y = ty + 4; y < wl; y += 2) { const w2 = 8 + Math.round((y - ty) * 0.12); px(C.white, tx - w2 / 2, y, w2, 2); px(C.lgrey, tx + w2 / 2 - 2, y, 2, 2); }   // tail stock
      const sway = Math.sin(this.time * 3) * 2;
      for (let k = -20; k <= 20; k++) {                                              // two crescent flukes with a centre notch
        const a2 = Math.abs(k) / 20;
        const top = ty - 2 - Math.round(Math.pow(a2, 1.6) * 18 + sway * a2) + (Math.abs(k) < 2 ? 4 : 0);
        const h2 = 2 + Math.round(8 * (1 - a2) * (1 - a2 * 0.3));
        px(C.white, tx + k * 2, top, 2, h2); px(C.lgrey, tx + k * 2, top + h2, 2, 2);
        if (Math.abs(k) === 20) px(C.grey, tx + k * 2, top, 2, 2);
      }
      for (let k = 0; k < 8; k++) { const dr = (this.time * 2 + k / 8) % 1; px(C.lblue, tx - 36 + k * 10, ty - 6 + dr * (wl - ty), 2, 2); }   // dripping water
      for (let k = 0; k < 10; k++) px(C.white, tx - 24 + hash(k, Math.floor(t * 10), 95) * 48, ty - hash(k, 2, 96) * 8 + 10, 2, 2);
    }
    if (t > 7.2 && t < 8.0) for (let k = 0; k < 24; k++) px(C.white, 230 + hash(k, Math.floor(t * 8), 97) * 80, wl - 4 - hash(k, 3, 98) * 34 * (8.0 - t), 3, 3);
    if (this.bolt > 0) this.bolt -= 1 / 60;
    if (Math.random() < 0.01) this.bolt = 0.12;
    if (this.bolt > 0) { b.globalAlpha = 0.5; b.fillStyle = PAL[C.white]; b.fillRect(0, 0, W, VIEW_H); b.globalAlpha = 1; }
  }

  // an island with a smoking volcano; with the glider, the gust blows you into the crater
  drawVolcanoScene(t, withGlider) {
    const b = this.b, seaY = 232;
    const smooth = (a, z) => { const k = clamp((t - a) / (z - a), 0, 1); return k * k * (3 - 2 * k); };
    b.fillStyle = PAL[C.cyan]; b.fillRect(0, 0, W, seaY);
    // clouds
    for (let k = 0; k < 4; k++) { const x = Math.floor((k * 97 + this.time * 6) % (W + 60)) - 60; b.fillStyle = PAL[C.white]; b.fillRect(x, 20 + k * 22, 44, 6); b.fillRect(x + 8, 14 + k * 22, 26, 6); }
    // sea
    b.fillStyle = PAL[C.blue]; b.fillRect(0, seaY, W, VIEW_H - seaY);
    for (let y = seaY + 2; y < VIEW_H; y += 4) { const x = Math.floor((hash(y, 2, 64) * W + this.time * 18) % W); b.fillStyle = PAL[C.lblue]; b.fillRect(x, y, 10, 2); }
    // the volcano: a stepped cone with a glowing crater
    const peakX = 210, peakY = 96, baseY = seaY - 6;
    for (let y = peakY; y < baseY; y += 2) {
      const half = 16 + (y - peakY) * 0.95;
      b.fillStyle = PAL[y < peakY + 30 ? C.dgrey : y < peakY + 80 ? C.brown : C.green];
      b.fillRect(Math.round(peakX - half), y, Math.round(half * 2), 2);
      if ((y >> 1) % 7 === 0) { b.fillStyle = PAL[C.orange]; b.fillRect(Math.round(peakX - half / 2), y, 4, 2); }
    }
    b.fillStyle = PAL[C.black]; b.fillRect(peakX - 14, peakY - 2, 28, 6);
    const glow = Math.floor(this.time * 6) % 2;
    b.fillStyle = PAL[glow ? C.orange : C.red]; b.fillRect(peakX - 10, peakY, 20, 3);
    b.fillStyle = PAL[C.yellow]; b.fillRect(peakX - 4 + glow * 2, peakY, 6, 2);
    // smoke
    for (let k = 0; k < 6; k++) {
      const age = (this.time * 0.6 + k / 6) % 1;
      const r = 4 + age * 14;
      b.fillStyle = PAL[age < 0.5 ? C.grey : C.lgrey];
      b.fillRect(Math.round(peakX - r + Math.sin(k + this.time) * 6 + age * 20), Math.round(peakY - 8 - age * 80), Math.round(r * 2), Math.round(r));
    }
    // beach and palms at the foot of the volcano
    b.fillStyle = PAL[C.yellow]; b.fillRect(40, baseY - 2, 280, 8);
    b.drawImage(sprite('palm'), 70, baseY - 18); b.drawImage(sprite('palm'), 280, baseY - 18);
    if (!withGlider) return;
    // the glide: towards the beach, then the gust carries you up and into the crater
    const land = smooth(0, 3.0), gust = smooth(3.0, 5.6), drop = smooth(5.6, 6.2);
    let gx = 10 + 90 * land, gy = 40 + 165 * land;
    gx += (peakX - gx) * gust; gy += (peakY - 30 - gy) * gust - Math.sin(gust * Math.PI) * 50;
    gy += 30 * drop;
    if (t < 6.2) this.drawGlider(Math.round(gx), Math.round(gy), t > 3 && t < 5.6 ? Math.sin(t * 9) : 0.3);
    // the gust itself
    if (t > 2.8 && t < 5.2) {
      b.fillStyle = PAL[C.white];
      for (let k = 0; k < 10; k++) {
        const a = this.time * 8 + k;
        b.fillRect(Math.round(gx - 30 + k * 6 + Math.cos(a) * 6), Math.round(gy + 10 + Math.sin(a) * 6), 4, 2);
      }
    }
    // a puff of smoke and sparks as you vanish into the crater
    if (t > 6.0) for (let k = 0; k < 16; k++) { b.fillStyle = PAL[k % 3 ? C.orange : C.yellow]; b.fillRect(peakX - 12 + hash(k, 5, 65) * 24, peakY - 4 - hash(k, Math.floor(t * 10), 66) * 30, 2, 2); }
  }

  renderWin() {
    const b = this.b;
    this.statusBar();
    b.save();
    b.beginPath(); b.rect(0, VIEW_Y, W, VIEW_H); b.clip();
    b.translate(0, VIEW_Y);
    if (this.level === 6) drawTraderScene(this, 6, (x, y, fl) => this.drawShip(x, y, fl)); else this.drawVolcanoScene(99, false);
    b.restore();
    b.fillStyle = PAL[C.black]; b.fillRect(20, VIEW_Y + 140, 280, 150);
    b.fillStyle = PAL[C.orange]; b.fillRect(20, VIEW_Y + 140, 280, 2); b.fillRect(20, VIEW_Y + 288, 280, 2);
    const ramp = [C.yellow, C.white, C.orange, C.lred];
    const L = this.level || 5;
    drawText(b, 'LEVEL ' + L + ' COMPLETE!', 58, VIEW_Y + 152, PAL[ramp[Math.floor(this.time * 6) % ramp.length]], 2);
    drawText(b, 'DAYS SURVIVED: ' + this.day, 46, VIEW_Y + 178, PAL[C.white], 2);
    drawText(b, 'ACTIONS TAKEN: ' + this.actions, 46, VIEW_Y + 196, PAL[C.white], 2);
    drawText(b, L === 6 ? 'YOU SAILED AWAY' : 'YOU ESCAPED THE', 46, VIEW_Y + 226, PAL[C.orange], 2);
    drawText(b, L === 6 ? 'WITH THE TRADERS!' : 'MYSTERIOUS VOLCANO!', 46, VIEW_Y + 244, PAL[C.orange], 2);
    if (Math.floor(this.time * 2) % 2) drawText(b, 'MORE COMING SOON...', 46, VIEW_Y + 266, PAL[C.yellow], 2);
    this.messagePanel();
    this.drawButtons([{ label: 'TITLE SCREEN', fn: () => { this.messages = []; this.setMode('title'); } }, { label: 'PLAY LEVEL ' + L + ' AGAIN', fn: () => this.startAt(L) }]);
  }

}
