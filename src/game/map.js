// The whole world fits on ONE square screen: 20 x 20 tiles of 16px (320 x 320).
// Legend
//  .  grass        ,  tall grass    f  flowers      b  sand        p  pebbles
//  w  deep river   g  gorge rapids  s  shallows     C  cliff       c  cave mouth
//  k  cave tunnel  H  sea chest     T  forest tree  Y  sapling     D  dead tree
//  B  berry bush   V  vine tree     W  wreck        F  fire pit    L  launch stake
//  u  stump        =  log bridge    _  loose logs (not yet tied)
export const SW = 20, SH = 20;

const MAP = [
  'CCCCCCCCggggCCTT.TT.',
  'CHkkkkCCggggCC.T..T.',
  'CkkkkkCCggggCC..TV.T',
  'CCCcCCCwwwwwwwb...T.',
  'C.Y.fbwwwwwwwwb.T...',
  'CY..,bwwwwwwwwbT...T',
  'C...bbwww..wwwb..T..',
  'C.Y.,pww.T..ww...T.T',
  'C...ppww..B.ww.T..V.',
  'C.Y..pw.....ww..T..T',
  'C.Y..Dww.W..wwb..T..',
  'C...bbww..B.wwbT...T',
  'C.YF.bwwwww.Twb..T..',
  'C...ppwwwwwwww..T..T',
  'CY...bwwwwwwwwL..T..',
  'C..,.bwwwwwwwwb.T..T',
  'C.Y..bwwwwwwwwb...T.',
  'C....bwwwwwwwwbT..T.',
  'C.bbbbwwwwwwwwbbb..T',
  'CCCCCCCCwwwwCCCCCCCC',
];

export function buildWorld() { return MAP.map(r => r.split('')); }

export const START = { x: 2, y: 14 };
export const FIRE = { x: 3, y: 12 };
export const CAVE_MOUTH = { x: 3, y: 3 };
export const CAVE_INSIDE = { x: 3, y: 2 };
export const CAVE_OUTSIDE = { x: 3, y: 4 };
export const DEAD_TREE = { x: 5, y: 10 };
// the felled dead tree spans the west channel onto the island
export const BRIDGE_ROW = 10, BRIDGE_X0 = 6, BRIDGE_X1 = 7;
// the island-to-east-bank crossing you build yourself (logs, then rope)
export const CROSSING_ROW = 9, CROSSING_X0 = 12, CROSSING_X1 = 13;
export const LAUNCH_SHORE = { x: 15, y: 14 };

const WALK = new Set(['.', ',', 'f', 'b', 'p', 's', '=', 'k', 'u']);
export function walkable(t) { return WALK.has(t); }
export const CAVE_TILES = new Set(['k', 'H']);

export const NAMES = {
  T: 'A TALL GUM TREE', Y: 'A SPINDLY SAPLING', D: 'A DEAD TREE LEANING OVER THE WATER',
  B: 'A BERRY BUSH', V: 'A TREE HUNG WITH STRONG VINES', W: 'THE WRECK OF YOUR OLD RAFT, WASHED ONTO THE ISLAND',
  F: 'YOUR CAMP FIRE PIT', L: 'A GOOD SPOT TO LAUNCH A RAFT', C: 'SHEER ROCK', c: 'A DARK CAVE MOUTH',
  w: 'THE RIVER - DEEP AND FAST', g: 'ROARING RAPIDS IN THE GORGE', s: 'SHALLOW WATER',
  H: 'AN OLD SEA CHEST', _: 'TWO LOOSE LOGS ACROSS THE CHANNEL', p: 'A BEACH OF PEBBLES', u: 'A FRESH STUMP', '=': 'YOUR LOG BRIDGE',
};

// ===================================================================
// LEVEL 2 — the lighthouse island (20 x 20)
//  S  open sea     t  tidal flat (dry at low tide, flooded at high)
//  o  rock pool    d  driftwood pile   Z  shipwreck on the reef
//  G  dinghy       X  lighthouse door  x  lighthouse lamp room
//  q  cliff spring P  palm tree        R  beach boulder
const MAP2 = [
  'CCCCCCCCCCCCCSSSSSSS',
  'CCCCqCCCCCCC..xSSSSS',
  'C..,....P.....XSSSSS',
  'C.P.....,..B..RbSSSS',
  'C......F......bbbSSS',
  'C.P.........P.bbbSSS',
  'C........B...bbdbSSS',
  'CC.,.......bbbbbttSS',
  'C..P......bbdbbtttSS',
  'C........bbbbbttottS',
  'CC.....bbbGbbtttttZS',
  'C....bbbbbbbbtttottS',
  'CCbbbdbbbbbbtttttSSS',
  'SbbbbbbbbbbbtttSSSSS',
  'SSbbbbbbbbbttSSSSSSS',
  'SSSSttotttSSSSSSSSSS',
  'SSSSSSSSSSSSSSSSSSSS',
  'SSSSSSSSSSSSSSSSSSSS',
  'SSSSSSSSSSSSSSSSSSSS',
  'SSSSSSSSSSSSSSSSSSSS',
];
export function buildWorld2() { return MAP2.map(r => r.split('')); }
export const L2 = {
  START: { x: 8, y: 5 },
  FIRE: { x: 7, y: 4 },
  BEACH: { x: 9, y: 10 },          // where you wash up after a failed row
  SHIP: { x: 15, y: 17 },          // where the ship anchors once the lamp is lit
  STAIRS: 4,
  WRECK_PLANKS: 6,
};
export const L2_NAMES = {
  S: 'THE OPEN SEA - TOO SALTY TO DRINK', t: 'WET TIDAL SAND', o: 'A ROCK POOL', d: 'A PILE OF DRIFTWOOD',
  Z: 'A WRECKED SHIP STUCK ON THE REEF', G: 'AN OLD DINGHY, HOLED AND UPTURNED', X: 'THE LIGHTHOUSE DOOR',
  x: 'THE LIGHTHOUSE LAMP ROOM', q: 'A SPRING TRICKLING FROM THE CLIFF', P: 'A PALM TREE', R: 'A BOULDER', B: 'A BUSH OF UNFAMILIAR PURPLE BERRIES',
};

// ===================================================================
// LEVEL 3 — storm at sea, aboard the ship (20 x 20, bow at the top)
//  #  deck planks   ~  hold floor (floods)  |  hull / rail / bulkhead
//  h  hatch ladder  A  mainmast             y  jammed pulley block
//  Q  snapped rope  N  torn spare sail      J  galley stove
//  e  water barrel  l  lamp store           z  hammock
//  m  captain's desk E ship's wheel         U  cargo crate (nails)
//  j  carpenter's chest  O  rope locker     i  sailor's sea chest
//  I  the leak      M  bilge pump
const MAP3 = [
  'SSSSSSSSSSSSSSSSSSSS',
  'SSSSSSSS|##|SSSSSSSS',
  'SSSSSS|##Q###|SSSSSS',
  'SSSSS|########|SSSSS',
  'SSS|#N########J#|SSS',
  'SSS|##########e#|SSS',
  'SSS|############|SSS',
  'SSS|######Ay####|SSS',
  'SSS|##########Q#|SSS',
  'SSS|l###########|SSS',
  'SSS|###########z|SSS',
  'SSS|#m####E#####|SSS',
  'SSS||||||h|||||||SSS',
  'SSS|~~U~~~~~~j~~|SSS',
  'SSS|~~~~~~~~~~~O|SSS',
  'SSS|I~~~~~~~~~~~|SSS',
  'SSS|~~~~~~~~~~M~|SSS',
  'SSS|~~~U~~~i~~~~|SSS',
  'SSSS||||||||||||SSSS',
  'SSSSSSSSSSSSSSSSSSSS',
];
export function buildWorld3() { return MAP3.map(r => r.split('')); }
export const L3 = {
  START: { x: 9, y: 6 },
  HOLD_TOP: 13, HOLD_BOTTOM: 17,
  RESPAWN: { x: 9, y: 10 },        // where you come to after a failed run
};
export const L3_NAMES = {
  '#': 'THE STORM-SOAKED DECK', '~': 'THE FLOOR OF THE HOLD', '|': 'THE SHIP\'S HULL', h: 'THE HATCH TO THE HOLD',
  A: 'THE MAINMAST', y: 'A JAMMED PULLEY BLOCK', Q: 'A SNAPPED RIGGING ROPE', N: 'A TORN SPARE SAIL',
  J: 'THE GALLEY STOVE', e: 'A WATER BARREL', l: 'THE LAMP STORE', z: 'A SAILOR\'S HAMMOCK',
  m: 'THE CAPTAIN\'S DESK', E: 'THE SHIP\'S WHEEL', U: 'A CARGO CRATE', j: 'THE CARPENTER\'S CHEST',
  O: 'THE ROPE LOCKER', i: 'A SAILOR\'S SEA CHEST', I: 'A LEAK! SEAWATER SPRAYS THROUGH A SPLIT PLANK', M: 'THE BILGE PUMP',
  S: 'THE STORMY SEA',
};

// ===================================================================
// LEVEL 4 — inside the whale's mouth (20 x 20). Teeth (baleen) on the left,
// the throat on the right, the blowhole up in the roof.
//  ^  roof / jaw flesh   +  baleen        n  tongue        v  cheek (dry)
//  %  throat (danger)    @  blowhole      0  glowing plankton pool
//  >  lamp crate         4  leaking oil barrel   6  water barrel
//  -  galley sack        $  canvas heap   <  rope tangle   :  broken crate
//  a  broken spar        9  workbench (glider build site)
//  7  gap between the jaws (wedge a spar here)   &  dry cheek (sleep)
//  ;  a fish flopping on the tongue
const MAP4 = [
  '^^^^^^^^^@@^^^^^^^^^',
  '+vvvvvvvvvvvvvvvv^^^',
  '+vvnnnnnnnnnnnnnv^^^',
  '+v0nnnnnnnnnnn>nv^^^',
  '+vnnnnn$nnnnnnnnv^^^',
  '+vnnnnannnnnnnnnv^^^',
  '+vnnnnnnnnnnannnv^^^',
  '+vnnnnnnnnnnnnnnn%%%',
  '+vnnnnnnnnnnnnnnn%%%',
  '+vnnnn-nnnnnnnnn7%%%',
  '+vnnnnnnnnnnnnnnn%%%',
  '+vnnnnnnnnnn<nnnn%%%',
  '+vnnnannnnnnnnnnn%%%',
  '+vnnnnnnnnnnnannnv^^',
  '+vnnnnnnnn:nnnnnv^^^',
  '+v6nnnn9nnnnnnnnv^^^',
  '+vnnnnnnnnnn4nnnv^^^',
  '+v&nnnnnannnnnnvv^^^',
  '+vvvvvvvvvvvvvvvv^^^',
  '^^^^^^^^^^^^^^^^^^^^',
];
export function buildWorld4() { return MAP4.map(r => r.split('')); }
export const L4 = {
  START: { x: 8, y: 8 },
  CHEEK: { x: 3, y: 17 },          // where you crawl back to
  BENCH: { x: 7, y: 15 },          // glider build site
  BLOWHOLE: { x: 9, y: 0 },
  SPARS: 3,
};
export const L4_NAMES = {
  '^': 'THE ROOF OF THE WHALE\'S MOUTH', '+': 'A WALL OF BALEEN - THE WHALE\'S CLOSED MOUTH', n: 'THE WHALE\'S SLIPPERY TONGUE',
  v: 'THE DRY INNER CHEEK', '%': 'THE THROAT - A DARK, SUCKING TUNNEL', '@': 'THE BLOWHOLE, HIGH ABOVE', '0': 'A POOL OF GLOWING PLANKTON',
  '>': 'A LAMP CRATE FROM THE SHIP', 4: 'A CRACKED BARREL OF LAMP OIL', 6: 'A BARREL OF FRESH WATER', '-': 'A SACK FROM THE GALLEY',
  $: 'A HEAP OF SAIL CANVAS', '<': 'A TANGLE OF ROPE', ':': 'A BROKEN CRATE', a: 'A BROKEN SPAR FROM THE SHIP\'S MASTS',
  9: 'A FLAT, DRY SPOT - GOOD FOR BUILDING', 7: 'THE GAP WHERE THE JAWS HINGE', '&': 'A DRY FOLD IN THE CHEEK', ';': 'A FISH FLOPPING ON THE TONGUE', '*': 'A SEAGULL FEATHER',
};
