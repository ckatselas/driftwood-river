// The whole world fits on ONE screen: 20 x 12 tiles of 16px (320 x 192).
// Legend
//  .  grass        ,  tall grass    f  flowers      b  sand        p  pebbles
//  w  deep river   g  gorge rapids  s  shallows     C  cliff       c  cave mouth
//  k  cave tunnel  H  sea chest     T  forest tree  Y  sapling     D  dead tree
//  B  berry bush   V  vine tree     W  wreck        F  fire pit    L  launch stake
//  u  stump        =  log bridge    _  loose logs (not yet tied)
export const SW = 20, SH = 12;

const MAP = [
  'CCCCCCCCCggggCTT.TT.',
  'CHkkkCCCCggggC.T..T.',
  'CCCCc...CggggC..TV.T',
  'C.Y...,.wwwwwwb...T.',
  'C..f.Y.bww.Twwb.T..T',
  'C.Y...bDww..wwbT..TV',
  'C...,.ppwwB.ww...T..',
  'C.Y..F.pww..ww.T...T',
  'C...,.ppwwTBwwL..T..',
  'C.Y...bbwwwwwwb.T..T',
  'C..bbWbbwwwwwwb..T..',
  'CCCCCCCCwwwwwwCCCCCC',
];

export function buildWorld() { return MAP.map(r => r.split('')); }

export const START = { x: 4, y: 9 };
export const FIRE = { x: 5, y: 7 };
export const CAVE_MOUTH = { x: 4, y: 2 };
export const CAVE_INSIDE = { x: 4, y: 1 };
export const CAVE_OUTSIDE = { x: 4, y: 3 };
export const DEAD_TREE = { x: 7, y: 5 };
// the felled dead tree spans the west channel onto the island
export const BRIDGE_ROW = 5, BRIDGE_X0 = 8, BRIDGE_X1 = 9;
// the island-to-east-bank crossing you build yourself (logs, then rope)
export const CROSSING_ROW = 6, CROSSING_X0 = 12, CROSSING_X1 = 13;
export const LAUNCH_SHORE = { x: 15, y: 8 };

const WALK = new Set(['.', ',', 'f', 'b', 'p', 's', '=', 'k', 'u']);
export function walkable(t) { return WALK.has(t); }
export const CAVE_TILES = new Set(['k', 'H']);

export const NAMES = {
  T: 'A TALL GUM TREE', Y: 'A SPINDLY SAPLING', D: 'A DEAD TREE LEANING OVER THE WATER',
  B: 'A BERRY BUSH', V: 'A TREE HUNG WITH STRONG VINES', W: 'THE WRECK OF YOUR OLD RAFT',
  F: 'YOUR CAMP FIRE PIT', L: 'A GOOD SPOT TO LAUNCH A RAFT', C: 'SHEER ROCK', c: 'A DARK CAVE MOUTH',
  w: 'THE RIVER - DEEP AND FAST', g: 'ROARING RAPIDS IN THE GORGE', s: 'SHALLOW WATER',
  H: 'AN OLD SEA CHEST', _: 'TWO LOOSE LOGS ACROSS THE CHANNEL', p: 'A BEACH OF PEBBLES', u: 'A FRESH STUMP', '=': 'YOUR LOG BRIDGE',
};
