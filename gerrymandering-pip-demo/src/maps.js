// 5x10 fixed voter layout (30 Cobalt = 60%, 20 Tomato = 40%) and 3 exact 4-connected 5-district partitions.
// Source basis: https://en.wikipedia.org/wiki/Gerrymandering

export const ROWS = 5;
export const COLS = 10;
export const TOTAL_PIPS = ROWS * COLS; // 50

// Fixed grid geometry on the paper slab
export const CELL = 1.14;
export const GRID_Z_OFF = -1.05; // keeps grid balanced inside portrait board slab above chart ledger

export function cellPos(r, c) {
  return [
    (c - (COLS - 1) / 2) * CELL,
    GRID_Z_OFF + (r - (ROWS - 1) / 2) * CELL,
  ];
}

// Left 6 columns (c=0..5) = Cobalt (30), right 4 columns (c=6..9) = Tomato (20)
export function voterTeam(r, c) {
  return c < 6 ? 'cobalt' : 'tomato';
}

// Map 1: Fair Proportional (vertical 2-col districts -> 3 Cobalt, 2 Tomato)
const FAIR_GRID = Array.from({ length: ROWS }, () =>
  Array.from({ length: COLS }, (_, c) => Math.floor(c / 2))
);

// Map 2: Cracked Horizontal Stripes (row districts: 6C + 4T per row -> 5 Cobalt, 0 Tomato)
const CRACK_GRID = Array.from({ length: ROWS }, (_, r) =>
  Array.from({ length: COLS }, () => r)
);

// Map 3: Packed + Cracked Reverse (2 packed Cobalt blocks + 3 winding Tomato majorities -> 2 Cobalt, 3 Tomato)
// Every district has exactly 10 contiguous 4-connected voters.
const PACK_CRACK_GRID = [
  [0, 0, 1, 1, 2, 2, 2, 2, 2, 2], // r=0: d2 gets c=4..9 (2C,4T)
  [0, 0, 1, 1, 2, 2, 2, 2, 3, 3], // r=1: d2 gets c=4..7 (2C,2T -> 4C,6T); d3 gets c=8..9 (2T)
  [0, 0, 1, 1, 3, 3, 3, 3, 3, 3], // r=2: d3 gets c=4..9 (2C,4T)
  [0, 0, 1, 1, 3, 4, 4, 4, 4, 3], // r=3: d3 gets c=4,9 (1C,1T -> 3C,7T); d4 gets c=5..8 (1C,3T)
  [0, 0, 1, 1, 4, 4, 4, 4, 4, 4], // r=4: d4 gets c=4..9 (2C,4T -> 3C,7T)
];

export const MAPS = {
  fair: {
    id: 'fair',
    title: 'COMPACT DISTRICTS',
    seats: { cobalt: 3, tomato: 2 },
    grid: FAIR_GRID,
  },
  crack: {
    id: 'crack',
    title: 'CRACKING',
    seats: { cobalt: 5, tomato: 0 },
    grid: CRACK_GRID,
  },
  pack_crack: {
    id: 'pack_crack',
    title: 'PACKING + CRACKING',
    seats: { cobalt: 2, tomato: 3 },
    grid: PACK_CRACK_GRID,
  },
};

export function districtWinner(grid, dId) {
  let cVotes = 0, tVotes = 0;
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (grid[r][c] === dId) {
        if (voterTeam(r, c) === 'cobalt') cVotes++;
        else tVotes++;
      }
    }
  }
  return cVotes >= tVotes ? 'cobalt' : 'tomato';
}

// Compute internal boundary edges & outer perimeter segments for extruded 3D fence rails
export function boundarySegments(grid) {
  const segs = [];
  const x0 = -(COLS / 2) * CELL;
  const z0 = GRID_Z_OFF - (ROWS / 2) * CELL;

  // Vertical edges: between col c-1 and c (c=0..COLS)
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c <= COLS; c++) {
      const left = c > 0 ? grid[r][c - 1] : -1;
      const right = c < COLS ? grid[r][c] : -1;
      if (left !== right) {
        const x = x0 + c * CELL;
        const zMid = z0 + (r + 0.5) * CELL;
        segs.push({ x, z: zMid, len: CELL, orient: 'v', outer: left < 0 || right < 0 });
      }
    }
  }
  // Horizontal edges: between row r-1 and r (r=0..ROWS)
  for (let r = 0; r <= ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const top = r > 0 ? grid[r - 1][c] : -1;
      const bot = r < ROWS ? grid[r][c] : -1;
      if (top !== bot) {
        const xMid = x0 + (c + 0.5) * CELL;
        const z = z0 + r * CELL;
        segs.push({ x: xMid, z, len: CELL, orient: 'h', outer: top < 0 || bot < 0 });
      }
    }
  }
  return segs;
}
