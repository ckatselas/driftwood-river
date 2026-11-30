// World: 3 x 2 flip-screens, each 20 x 11 tiles of 16px (320 x 176 view).
// Legend
//  .  grass        ,  tall grass    f  flowers      b  sand        p  pebbles
//  w  deep river   g  gorge rapids  s  shallows     C  cliff       c  cave mouth
//  T  forest tree  Y  sapling       D  dead tree    B  berry bush  V  vine tree
//  r  boulder      W  wreck         F  fire pit     L  launch stake u  stump
//  =  log bridge   K  cave wall     k  cave floor   H  chest       x  cave exit
export const SW = 20, SH = 11;

const A = [ // NW: cliffs and the cave
  'CCCCCCCCCCCCCCCCCCCC',
  'CCCCCCCcCCCCCCCCCCCC',
  'CC,,...p.....,,.Y...',
  'C,..................',
  'C..Y......f.....,,..',
  'C.....,,............',
  'C.Y.................',
  'C.......Y.......f...',
  'C,..f.........Y.....',
  'C,,.......,,........',
  'C..Y.........,,.....',
];
const B = [ // N middle: the gorge, with the dead tree on the west lip
  '..,....CCgggCC..T.T.',
  '...,...CCgggCC.T..T.',
  '..f....CCgggCC..T...',
  '....,.DCCgggCC.,...T',
  '..,....CCgggCC..T...',
  '.....bwwwwwwwwwb..T.',
  '....bwwwwwwwwwwwb.T.',
  '...bbwwwwwwwwwwwbb..',
  '...bswwwwwwwwwwsb.T.',
  '..bbswwwwwwwwwwsbb..',
  '..bswwwwwwwwwwwwsb..',
];
const Cn = [ // NE: deep forest
  'TT.TTT..TT.TTTT.TTTT',
  'T..T..V....T..T...TT',
  '.....T..T.....,..T.T',
  '..T.....,..B....T..T',
  '.T..TT.....T..T....T',
  '..........T...,..T.T',
  '.T..B..T......T....T',
  '..T.....T..T.......T',
  '.....T......V..T..TT',
  '..T.....T.......T..T',
  '.T..T......T...T...T',
];
const D = [ // SW: the wreck beach and your camp
  'C...Y.......,,......',
  'C.,......Y..........',
  'C....f.......B......',
  'C..Y...........Y....',
  'C.......,,..........',
  'C,..........F.......',
  'C...Y.............bb',
  'C.........bbbbbbbbbb',
  'C..,....bbbbWbbbbbbb',
  'C.....bbbbbbbbbbbbbb',
  'CCCCCCCCCCCCCCCCCCCC',
];
const E = [ // S middle: wide river, pebble beach (west), launch site (east)
  '..bswwwwwwwwwwwwsb..',
  '.pbswwwwwwwwwwwwsb..',
  'ppbswwwwwwwwwwwwsb.T',
  'pppswwwwwwwwwwwwsbb.',
  'ppbswwwwwwwwwwwwsLb.',
  'bbbswwwwwwwwwwwwsbb.',
  'bbbswwwwwwwwwwwwsb..',
  'bbswwwwwwwwwwwwwsb..',
  'bbswwwwwwwwwwwwwsbb.',
  'bbswwwwwwwwwwwwwsbbb',
  'CCswwwwwwwwwwwwwsCCC',
];
const F = [ // SE: southern forest
  '.T..T......T...T...T',
  '...T...T......B....T',
  'T.......,,......T..T',
  '..T..V......T......T',
  '...........T....T..T',
  '.T....T.........,..T',
  '....,.....B....T...T',
  'T...T...T..........T',
  '...........V...T...T',
  '.T....T........,..TT',
  'CCCCCCCCCCCCCCCCCCCC',
];

export const CAVE = [
  'KKKKKKKKKKKKKKKKKKKK',
  'KKKKKkkkkKKKKKkkkKKK',
  'KKKkkkkkkkkKKkkkkkKK',
  'KKkkkkrkkkkkkkkkHkKK',
  'KkkkkkkkkkkkkkkkkkkK',
  'KkkkKKkkkkkkkrkkkkKK',
  'KKkkKKKkkkkkkkkkkKKK',
  'KKkkkkkkkkkkkkkkKKKK',
  'KKKkkkkkkkkkkkkKKKKK',
  'KKKKKKKkkkkkKKKKKKKK',
  'KKKKKKKKKxKKKKKKKKKK',
];

export function buildWorld() {
  const rows = [];
  for (let y = 0; y < SH; y++) rows.push(A[y] + B[y] + Cn[y]);
  for (let y = 0; y < SH; y++) rows.push(D[y] + E[y] + F[y]);
  return rows.map(r => r.split(''));
}

export const START = { x: 12, y: 18 };    // beside the camp fire pit
export const FIRE = { x: 12, y: 16 };
export const CAVE_MOUTH = { x: 7, y: 1 };
export const CAVE_ENTRY = { x: 9, y: 9 };
export const DEAD_TREE = { x: 26, y: 3 };
export const BRIDGE_ROW = 3, BRIDGE_X0 = 27, BRIDGE_X1 = 33;

const WALK = new Set(['.', ',', 'f', 'b', 'p', 's', '=', 'k', 'u', 'x']);
export function walkable(t) { return WALK.has(t); }

export const NAMES = {
  T: 'A TALL GUM TREE', Y: 'A SPINDLY SAPLING', D: 'A DEAD TREE ON THE GORGE EDGE',
  B: 'A BERRY BUSH', V: 'A TREE HUNG WITH STRONG VINES', r: 'A BOULDER', W: 'THE WRECK OF YOUR OLD RAFT',
  F: 'YOUR CAMP FIRE PIT', L: 'A GOOD SPOT TO LAUNCH A RAFT', C: 'SHEER ROCK', c: 'A DARK CAVE MOUTH',
  w: 'THE RIVER - DEEP AND FAST', g: 'ROARING RAPIDS IN THE GORGE', s: 'SHALLOW WATER', K: 'DAMP CAVE ROCK',
  H: 'AN OLD SEA CHEST', p: 'A BEACH OF PEBBLES', u: 'A FRESH STUMP', '=': 'YOUR LOG BRIDGE',
};
