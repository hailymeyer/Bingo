// Win patterns. Each pattern is a list of alternative index sets;
// a card wins when every index of at least one set is marked.
// Index 12 is the FREE centre and always counts as marked.

const R = [0, 1, 2, 3, 4];
const ROWS = R.map((r) => R.map((c) => r * 5 + c));
const COLS = R.map((c) => R.map((r) => r * 5 + c));
const DIAG1 = [0, 6, 12, 18, 24];
const DIAG2 = [4, 8, 12, 16, 20];
const LINES = [...ROWS, ...COLS, DIAG1, DIAG2];
const ALL = Array.from({ length: 25 }, (_, i) => i);

const union = (...sets) => [...new Set(sets.flat())].sort((a, b) => a - b);

const TWO_LINES = [];
for (let i = 0; i < LINES.length; i++) {
  for (let j = i + 1; j < LINES.length; j++) TWO_LINES.push(union(LINES[i], LINES[j]));
}

export const PATTERNS = {
  line: { name: 'Any line', desc: 'A full row, column or diagonal', sets: LINES, preview: ROWS[2] },
  'two-lines': { name: 'Two lines', desc: 'Any two full lines', sets: TWO_LINES, preview: union(ROWS[1], COLS[3]) },
  x: { name: 'X', desc: 'Both diagonals', sets: [union(DIAG1, DIAG2)] },
  corners: { name: 'Four corners', desc: 'The four corner squares', sets: [[0, 4, 20, 24]] },
  plus: { name: 'Plus', desc: 'Middle row and middle column', sets: [union(ROWS[2], COLS[2])] },
  frame: { name: 'Picture frame', desc: 'The whole outside edge', sets: [union(ROWS[0], ROWS[4], COLS[0], COLS[4])] },
  blackout: { name: 'Blackout', desc: 'Every square', sets: [ALL] },
};

export const PATTERN_KEYS = Object.keys(PATTERNS);

export function previewSet(key) {
  const p = PATTERNS[key] || PATTERNS.line;
  return new Set(p.preview || p.sets[0]);
}

// How many more squares are needed to win (0 = bingo), and the closest set.
export function progress(marked, key) {
  const p = PATTERNS[key] || PATTERNS.line;
  let best = Infinity;
  let bestSet = null;
  for (const set of p.sets) {
    let missing = 0;
    for (const i of set) if (!marked.has(i)) missing++;
    if (missing < best) {
      best = missing;
      bestSet = set;
      if (missing === 0) break;
    }
  }
  return { away: best, set: bestSet };
}
