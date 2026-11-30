// The whole world fits on ONE screen: 20 x 12 tiles of 16px (320 x 192).
// Legend
//  .  grass        ,  tall grass    f  flowers      b  sand        p  pebbles
//  w  deep river   g  gorge rapids  s  shallows     C  cliff       c  cave mouth
//  k  cave tunnel  H  sea chest     T  forest tree  Y  sapling     D  dead tree
//  B  berry bush   V  vine tree     W  wreck        F  fire pit    L  launch stake
//  u  stump        =  log bridge
export const SW = 20, SH = 12;

const MAP = [
  'CCCCCCCCCggCTT.TTVTT',
  'CHkkkCCCCggC.T..B...',
  'CCCCc..DCggC...T.T.T',
  'C.Y...,.CggC.V..T..T',
  'C..fY..bwwwwwb...T.T',
  'C.Y....bswwwsb.B..T.',
  'C...,.ppswwwsbT...T.',
  'C.Y..F.pswwwsL...V..',
  'C...B,ppswwwsb.T.B.T',
  'C.Y...bbswwwsbbT..T.',
  'C..bbWbbbwwwwbb.T..T',
  'CCCCCCCCCwwwwCCCCCCC',
];

export function buildWorld() { return MAP.map(r => r.split('')); }

export const START = { x: 4, y: 9 };
export const FIRE = { x: 5, y: 7 };
export const CAVE_MOUTH = { x: 4, y: 2 };
export const CAVE_INSIDE = { x: 4, y: 1 };
export const CAVE_OUTSIDE = { x: 4, y: 3 };
export const DEAD_TREE = { x: 7, y: 2 };
export const BRIDGE_ROW = 2, BRIDGE_X0 = 8, BRIDGE_X1 = 11;
export const LAUNCH_SHORE = { x: 14, y: 7 };

const WALK = new Set(['.', ',', 'f', 'b', 'p', 's', '=', 'k', 'u']);
export function walkable(t) { return WALK.has(t); }
export const CAVE_TILES = new Set(['k', 'H']);

export const NAMES = {
  T: 'A TALL GUM TREE', Y: 'A SPINDLY SAPLING', D: 'A DEAD TREE ON THE GORGE EDGE',
  B: 'A BERRY BUSH', V: 'A TREE HUNG WITH STRONG VINES', W: 'THE WRECK OF YOUR OLD RAFT',
  F: 'YOUR CAMP FIRE PIT', L: 'A GOOD SPOT TO LAUNCH A RAFT', C: 'SHEER ROCK', c: 'A DARK CAVE MOUTH',
  w: 'THE RIVER - DEEP AND FAST', g: 'ROARING RAPIDS IN THE GORGE', s: 'SHALLOW WATER',
  H: 'AN OLD SEA CHEST', p: 'A BEACH OF PEBBLES', u: 'A FRESH STUMP', '=': 'YOUR LOG BRIDGE',
};
