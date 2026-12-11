/*
 * Calibrated Chess AI Engine (Web Worker)
 * 0x88 board representation, alpha-beta pruning, quiescence search,
 * MVV-LVA move ordering, killer & history heuristics, Zobrist transposition table,
 * tapered PeSTO evaluation + positional terms, opening book, and Elo-calibrated softmax.
 */

'use strict';

const WHITE = 0;
const BLACK = 8;

const EMPTY = 0;
const PAWN = 1;
const KNIGHT = 2;
const BISHOP = 3;
const ROOK = 4;
const QUEEN = 5;
const KING = 6;

const WP = PAWN | WHITE;
const WN = KNIGHT | WHITE;
const WB = BISHOP | WHITE;
const WR = ROOK | WHITE;
const WQ = QUEEN | WHITE;
const WK = KING | WHITE;

const BP = PAWN | BLACK;
const BN = KNIGHT | BLACK;
const BB = BISHOP | BLACK;
const BR = ROOK | BLACK;
const BQ = QUEEN | BLACK;
const BK = KING | BLACK;

const FLAG_CAPTURE = 1;
const FLAG_EP = 2;
const FLAG_CASTLE = 4;
const FLAG_DBL = 8;

const INF = 100000;
const MATE_SCORE = 50000;

const KNIGHT_OFFSETS = [-33, -31, -18, -14, 14, 18, 31, 33];
const BISHOP_OFFSETS = [-17, -15, 15, 17];
const ROOK_OFFSETS = [-16, -1, 1, 16];
const QUEEN_OFFSETS = [-17, -16, -15, -1, 1, 15, 16, 17];
const KING_OFFSETS = [-17, -16, -15, -1, 1, 15, 16, 17];

// Castling rights bitmask: 1=WK, 2=WQ, 4=BK, 8=BQ
const CASTLE_MASK = new Uint8Array(128).fill(15);
CASTLE_MASK[0] = 7;    // a8 (BQ)
CASTLE_MASK[4] = 3;    // e8 (BK, BQ)
CASTLE_MASK[7] = 11;   // h8 (BK)
CASTLE_MASK[112] = 13; // a1 (WQ)
CASTLE_MASK[116] = 12; // e1 (WK, WQ)
CASTLE_MASK[119] = 14; // h1 (WK)

// PeSTO tapered evaluation tables (White perspective: index 0 = a8, 63 = h1)
const MG_VALUE = [0, 82, 337, 365, 477, 1025, 0];
const EG_VALUE = [0, 94, 281, 297, 512, 936, 0];
const SIMPLE_VALUE = [0, 100, 320, 330, 500, 900, 0];
const PHASE_WEIGHT = [0, 0, 1, 1, 2, 4, 0];

const MG_PST = [
  null,
  // Pawn
  [
      0,   0,   0,   0,   0,   0,   0,   0,
     98, 134,  61,  95,  68, 126,  34, -11,
     -6,   7,  26,  31,  65,  56,  25, -20,
    -14,  13,   6,  21,  23,  12,  17, -23,
    -27,  -2,  -5,  12,  17,   6,  10, -25,
    -26,  -4,  -4, -10,   3,   3,  33, -12,
    -35,  -1, -20, -23, -15,  24,  38, -22,
      0,   0,   0,   0,   0,   0,   0,   0
  ],
  // Knight
  [
   -167, -89, -34, -49,  61, -97, -15, -107,
    -73, -41,  72,  36,  23,  62,   7,  -17,
    -47,  60,  37,  65,  84, 129,  73,   44,
     -9,  17,  19,  53,  37,  69,  18,   22,
    -13,   4,  16,  13,  28,  19,  21,   -8,
    -23,  -9,  12,  10,  19,  17,  25,  -16,
    -29, -53, -12,  -3,  -1,  18, -14,  -19,
   -105, -21, -58, -33, -17, -28, -19,  -23
  ],
  // Bishop
  [
    -29,   4, -82, -37, -25, -42,   7,  -8,
    -26,  16, -18, -13,  30,  59,  18, -47,
    -16,  37,  43,  40,  35,  50,  37,  -2,
     -4,   5,  19,  50,  37,  37,   7,  -2,
     -6,  13,  13,  26,  34,  12,  10,   4,
      0,  15,  15,  15,  14,  27,  18,  10,
      4,  15,  16,   0,   7,  21,  33,   1,
    -33,  -3, -14, -21, -13, -12, -39, -21
  ],
  // Rook
  [
     32,  42,  32,  51,  63,   9,  31,  43,
     27,  32,  58,  62,  80,  67,  26,  44,
     -5,  19,  26,  36,  17,  45,  61,  16,
    -24, -11,   7,  26,  24,  35,  -8, -20,
    -36, -26, -12,  -1,   9,  -7,   6, -23,
    -45, -25, -16, -17,   3,   0,  -5, -33,
    -44, -16, -20,  -9,  -1,  11,  -6, -71,
    -19, -13,   1,  17,  16,   7, -37, -26
  ],
  // Queen
  [
    -28,   0,  29,  12,  59,  44,  43,  45,
    -24, -39,  -5,   1, -16,  57,  28,  54,
    -13, -17,   7,   8,  29,  56,  47,  57,
    -27, -27, -16, -16,  -1,  17,  -2,   1,
     -9, -26,  -9, -10,  -2,  -4,   3,  -3,
    -14,   2, -11,  -2,  -5,   2,  14,   5,
    -35,  -8,  11,   2,   8,  15,  -3,   1,
     -1, -18,  -9,  10, -15, -25, -31, -50
  ],
  // King
  [
    -65,  23,  16, -15, -56, -34,   2,  13,
     29,  -1, -20,  -7,  -8,  -4, -38, -29,
     -9,  24,   2, -16, -20,   6,  22, -22,
    -17, -20, -12, -27, -30, -25, -14, -36,
    -49,  -1, -27, -39, -46, -44, -33, -51,
    -14, -14, -22, -46, -44, -30, -15, -27,
      1,   7,  -8, -64, -43, -16,   9,   8,
    -15,  36,  12, -54,   8, -28,  24,  14
  ]
];

const EG_PST = [
  null,
  // Pawn
  [
      0,   0,   0,   0,   0,   0,   0,   0,
    178, 173, 158, 134, 147, 132, 165, 187,
     94, 100,  85,  67,  56,  53,  82,  84,
     32,  24,  13,   5,  -2,   4,  17,  17,
     13,   9,  -3,  -7,  -7,  -8,   3,  -1,
      4,   7,  -6,   1,   0,  -5,  -1,  -8,
     13,   8,   8,  10,  13,   0,   2,  -7,
      0,   0,   0,   0,   0,   0,   0,   0
  ],
  // Knight
  [
    -58, -38, -13, -28, -31, -27, -63, -99,
    -25,  -8, -25,  -2,  -9, -25, -24, -52,
    -24, -20,  10,   9,  -1,  -9, -19, -41,
    -17,   3,  22,  22,  22,  11,   8, -18,
    -18,  -6,  16,  25,  16,  17,   4, -18,
    -23,  -3,  -1,  15,  10,  -3, -20, -22,
    -42, -20, -10,  -5,  -2, -20, -23, -44,
    -29, -51, -23, -15, -22, -18, -50, -64
  ],
  // Bishop
  [
    -14, -21, -11,  -8,  -7,  -9, -17, -24,
     -8,  -4,   7, -12,  -3, -13,  -4, -14,
      2,  -8,   0,  -1,  -2,   6,   0,   4,
     -3,   9,  12,   9,  14,  10,   3,   2,
     -6,   3,  13,  19,   7,  10,  -3,  -9,
    -12,  -3,   8,  10,  13,   3,  -7, -15,
    -14, -18,  -7,  -1,   4,  -9, -15, -27,
    -23,  -9, -23,  -5,  -9, -16,  -5, -17
  ],
  // Rook
  [
     13,  10,  18,  15,  12,  12,   8,   5,
     11,  13,  13,  11,  -3,   3,   8,   3,
      7,   7,   7,   5,   4,  -3,  -5,  -3,
      4,   3,  13,   1,   2,   1,  -1,   2,
      3,   5,   8,   4,  -5,  -6,  -8, -11,
     -4,   0,  -5,  -1,  -7, -12,  -8, -16,
     -6,  -6,   0,   2,  -9,  -9, -11,  -3,
     -9,   2,   3,  -1,  -5, -13,   4, -20
  ],
  // Queen
  [
     -9,  22,  22,  27,  27,  19,  10,  20,
    -17,  20,  32,  41,  58,  25,  30,   0,
    -20,   6,   9,  49,  47,  35,  19,   9,
      3,  22,  24,  45,  57,  40,  57,  36,
    -18,  28,  19,  47,  31,  34,  39,  23,
    -16, -27,  15,   6,   9,  17,  10,   5,
    -22, -23, -30, -16, -16, -23, -36, -32,
    -33, -28, -22, -43,  -5, -32, -20, -41
  ],
  // King (strong endgame centralization)
  [
    -74, -35, -18, -18, -11,  15,   4, -17,
    -12,  17,  14,  17,  17,  38,  23,  11,
     10,  17,  23,  15,  20,  45,  44,  13,
     -8,  22,  24,  27,  26,  33,  26,   3,
    -18,  -4,  21,  24,  27,  23,   9, -11,
    -19,  -3,  11,  21,  23,  16,   7,  -9,
    -27, -11,   4,  13,  14,   4,  -5, -17,
    -53, -34, -21, -11, -28, -14, -24, -43
  ]
];

const PASSED_BONUS_MG = [0, 5, 10, 20, 35, 60, 100, 0];
const PASSED_BONUS_EG = [0, 10, 20, 40, 75, 130, 200, 0];

// Compact Opening Book (first 4-6 plies, keyed by board + turn + castle)
const OPENING_BOOK = {
  'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq': ['e2e4', 'd2d4', 'c2c4', 'g1f3'],
  'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq': ['e7e5', 'c7c5', 'e7e6', 'c7c6'],
  'rnbqkbnr/pppppppp/8/8/3P4/8/PPP1PPPP/RNBQKBNR b KQkq': ['d7d5', 'g8f6', 'e7e6'],
  'rnbqkbnr/pppppppp/8/8/2P5/8/PP1PPPPP/RNBQKBNR b KQkq': ['e7e5', 'g8f6', 'c7c5'],
  'rnbqkbnr/pppppppp/8/8/8/5N2/PPPPPPPP/RNBQKB1R b KQkq': ['d7d5', 'g8f6', 'c7c5'],
  // 1. e4 e5
  'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq': ['g1f3', 'f1c4', 'b1c3'],
  'rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq': ['b8c6', 'g8f6'],
  'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq': ['f1b5', 'f1c4', 'd2d4'],
  'r1bqkbnr/pppp1ppp/2n5/1B2p3/4P3/5N2/PPPP1PPP/RNBQK2R b KQkq': ['a7a6', 'g8f6'],
  'r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq': ['f8c5', 'g8f6'],
  'r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq': ['c2c3', 'd2d3', 'e1g1'],
  'r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq': ['d2d3', 'b1c3', 'f3g5'],
  // 1. e4 c5 (Sicilian)
  'rnbqkbnr/pp1ppppp/8/2p5/4P3/8/PPPP1PPP/RNBQKBNR w KQkq': ['g1f3', 'b1c3', 'c2c3'],
  'rnbqkbnr/pp1ppppp/8/2p5/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq': ['d7d6', 'b8c6', 'e7e6'],
  'rnbqkbnr/pp2pppp/3p4/2p5/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq': ['d2d4', 'f1b5'],
  'r1bqkbnr/pp1ppppp/2n5/2p5/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq': ['d2d4', 'f1b5'],
  // 1. e4 e6 (French)
  'rnbqkbnr/pppp1ppp/4p3/8/4P3/8/PPPP1PPP/RNBQKBNR w KQkq': ['d2d4', 'g1f3'],
  'rnbqkbnr/pppp1ppp/4p3/8/3PP3/8/PPP2PPP/RNBQKBNR b KQkq': ['d7d5'],
  'rnbqkbnr/ppp2ppp/4p3/3p4/3PP3/8/PPP2PPP/RNBQKBNR w KQkq': ['b1c3', 'b1d2', 'e4e5'],
  // 1. e4 c6 (Caro-Kann)
  'rnbqkbnr/pp1ppppp/2p5/8/4P3/8/PPPP1PPP/RNBQKBNR w KQkq': ['d2d4', 'b1c3'],
  'rnbqkbnr/pp1ppppp/2p5/8/3PP3/8/PPP2PPP/RNBQKBNR b KQkq': ['d7d5'],
  'rnbqkbnr/pp2pppp/2p5/3p4/3PP3/8/PPP2PPP/RNBQKBNR w KQkq': ['b1c3', 'e4e5', 'e4d5'],
  // 1. d4 d5 (Queen's Gambit / London)
  'rnbqkbnr/ppp1pppp/8/3p4/3P4/8/PPP1PPPP/RNBQKBNR w KQkq': ['c2c4', 'g1f3', 'c1f4'],
  'rnbqkbnr/ppp1pppp/8/3p4/2PP4/8/PP2PPPP/RNBQKBNR b KQkq': ['e7e6', 'c7c6', 'd5c4'],
  'rnbqkbnr/ppp2ppp/4p3/3p4/2PP4/8/PP2PPPP/RNBQKBNR w KQkq': ['b1c3', 'g1f3'],
  'rnbqkbnr/pp2pppp/2p5/3p4/2PP4/8/PP2PPPP/RNBQKBNR w KQkq': ['g1f3', 'b1c3'],
  // 1. d4 Nf6
  'rnbqkb1r/pppppppp/5n2/8/3P4/8/PPP1PPPP/RNBQKBNR w KQkq': ['c2c4', 'g1f3', 'c1f4'],
  'rnbqkb1r/pppppppp/5n2/8/2PP4/8/PP2PPPP/RNBQKBNR b KQkq': ['e7e6', 'g7g6'],
  'rnbqkb1r/pppppp1p/5np1/8/2PP4/8/PP2PPPP/RNBQKBNR w KQkq': ['b1c3', 'g1f3'],
  'rnbqkb1r/pppp1ppp/4pn2/8/2PP4/8/PP2PPPP/RNBQKBNR w KQkq': ['b1c3', 'g1f3']
};

// Deterministic PRNG for Zobrist keys
let rngSeed = 0x9e3779b9;
function nextRand32() {
  rngSeed ^= rngSeed << 13;
  rngSeed ^= rngSeed >>> 17;
  rngSeed ^= rngSeed << 5;
  return rngSeed >>> 0;
}

const Z_PIECE_HI = new Uint32Array(16 * 128);
const Z_PIECE_LO = new Uint32Array(16 * 128);
for (let i = 0; i < 16 * 128; i++) {
  Z_PIECE_HI[i] = nextRand32();
  Z_PIECE_LO[i] = nextRand32();
}
const Z_SIDE_HI = nextRand32();
const Z_SIDE_LO = nextRand32();
const Z_CASTLE_HI = new Uint32Array(16);
const Z_CASTLE_LO = new Uint32Array(16);
for (let i = 0; i < 16; i++) {
  Z_CASTLE_HI[i] = nextRand32();
  Z_CASTLE_LO[i] = nextRand32();
}
const Z_EP_HI = new Uint32Array(129);
const Z_EP_LO = new Uint32Array(129);
for (let i = 0; i < 129; i++) {
  Z_EP_HI[i] = nextRand32();
  Z_EP_LO[i] = nextRand32();
}

// Transposition Table (65,536 entries)
const TT_SIZE = 1 << 16;
const TT_MASK = TT_SIZE - 1;
const TT_EXACT = 1;
const TT_ALPHA = 2;
const TT_BETA = 3;

const ttKeyHi = new Uint32Array(TT_SIZE);
const ttKeyLo = new Uint32Array(TT_SIZE);
const ttScore = new Int32Array(TT_SIZE);
const ttMove = new Int32Array(TT_SIZE);
const ttDepth = new Int8Array(TT_SIZE);
const ttFlag = new Uint8Array(TT_SIZE);

function clearTT() {
  ttFlag.fill(0);
}

// Engine state
const board = new Int8Array(128);
let side = WHITE;
let castle = 0;
let ep = -1;
let halfmove = 0;
let hashHi = 0;
let hashLo = 0;
let kingSqW = 116;
let kingSqB = 4;

// Undo stack
const MAX_PLY = 128;
const undoCaptured = new Int8Array(MAX_PLY);
const undoCastle = new Uint8Array(MAX_PLY);
const undoEp = new Int16Array(MAX_PLY);
const undoHalfmove = new Int16Array(MAX_PLY);
const undoHashHi = new Uint32Array(MAX_PLY);
const undoHashLo = new Uint32Array(MAX_PLY);
const pathHashHi = new Uint32Array(MAX_PLY);
const pathHashLo = new Uint32Array(MAX_PLY);
let undoTop = 0;

// Search heuristics
const killer1 = new Int32Array(MAX_PLY);
const killer2 = new Int32Array(MAX_PLY);
const historyTable = new Int32Array(16 * 128);

// Search control
let searchNodes = 0;
let searchDeadline = 0;
let searchAborted = false;
let activeProfile = null;
let rootHistoryHashes = new Set();

function sqToAlgebraic(sq) {
  const f = sq & 7;
  const r = 8 - (sq >> 4);
  return String.fromCharCode(97 + f) + r;
}

function algebraicToSq(str) {
  const f = str.charCodeAt(0) - 97;
  const r = 8 - parseInt(str[1], 10);
  return (r << 4) | f;
}

function moveToUci(m) {
  const from = m & 0x7f;
  const to = (m >> 7) & 0x7f;
  const promo = (m >> 14) & 7;
  let uci = sqToAlgebraic(from) + sqToAlgebraic(to);
  if (promo) {
    uci += ['', '', 'n', 'b', 'r', 'q'][promo];
  }
  return uci;
}

function computeHash() {
  let hi = 0;
  let lo = 0;
  for (let sq = 0; sq < 128; sq++) {
    if (sq & 0x88) {
      sq += 7;
      continue;
    }
    const p = board[sq];
    if (p) {
      const idx = (p << 7) | sq;
      hi ^= Z_PIECE_HI[idx];
      lo ^= Z_PIECE_LO[idx];
    }
  }
  if (side === BLACK) {
    hi ^= Z_SIDE_HI;
    lo ^= Z_SIDE_LO;
  }
  hi ^= Z_CASTLE_HI[castle];
  lo ^= Z_CASTLE_LO[castle];
  if (ep !== -1) {
    hi ^= Z_EP_HI[ep];
    lo ^= Z_EP_LO[ep];
  }
  hashHi = hi >>> 0;
  hashLo = lo >>> 0;
}

function loadFen(fen) {
  board.fill(EMPTY);
  undoTop = 0;
  const parts = fen.trim().split(/\s+/);
  const rows = parts[0].split('/');
  for (let r = 0; r < 8; r++) {
    let f = 0;
    const row = rows[r];
    for (let i = 0; i < row.length; i++) {
      const ch = row[i];
      if (ch >= '1' && ch <= '8') {
        f += parseInt(ch, 10);
      } else {
        const sq = (r << 4) | f;
        let p = EMPTY;
        switch (ch) {
          case 'P': p = WP; break;
          case 'N': p = WN; break;
          case 'B': p = WB; break;
          case 'R': p = WR; break;
          case 'Q': p = WQ; break;
          case 'K': p = WK; kingSqW = sq; break;
          case 'p': p = BP; break;
          case 'n': p = BN; break;
          case 'b': p = BB; break;
          case 'r': p = BR; break;
          case 'q': p = BQ; break;
          case 'k': p = BK; kingSqB = sq; break;
        }
        board[sq] = p;
        f++;
      }
    }
  }

  side = parts[1] === 'b' ? BLACK : WHITE;

  castle = 0;
  const cStr = parts[2] || '-';
  if (cStr.includes('K')) castle |= 1;
  if (cStr.includes('Q')) castle |= 2;
  if (cStr.includes('k')) castle |= 4;
  if (cStr.includes('q')) castle |= 8;

  ep = parts[3] && parts[3] !== '-' ? algebraicToSq(parts[3]) : -1;
  halfmove = parts[4] ? parseInt(parts[4], 10) : 0;

  computeHash();
}

function isSquareAttacked(sq, byColor) {
  // Pawn attacks
  if (byColor === WHITE) {
    const s1 = sq + 15;
    if (!(s1 & 0x88) && board[s1] === WP) return true;
    const s2 = sq + 17;
    if (!(s2 & 0x88) && board[s2] === WP) return true;
  } else {
    const s1 = sq - 15;
    if (!(s1 & 0x88) && board[s1] === BP) return true;
    const s2 = sq - 17;
    if (!(s2 & 0x88) && board[s2] === BP) return true;
  }

  // Knight attacks
  const knight = KNIGHT | byColor;
  for (let i = 0; i < 8; i++) {
    const t = sq + KNIGHT_OFFSETS[i];
    if (!(t & 0x88) && board[t] === knight) return true;
  }

  // King attacks
  const king = KING | byColor;
  for (let i = 0; i < 8; i++) {
    const t = sq + KING_OFFSETS[i];
    if (!(t & 0x88) && board[t] === king) return true;
  }

  // Diagonal sliders (Bishop / Queen)
  const bishop = BISHOP | byColor;
  const queen = QUEEN | byColor;
  for (let i = 0; i < 4; i++) {
    const dir = BISHOP_OFFSETS[i];
    let t = sq + dir;
    while (!(t & 0x88)) {
      const p = board[t];
      if (p) {
        if (p === bishop || p === queen) return true;
        break;
      }
      t += dir;
    }
  }

  // Orthogonal sliders (Rook / Queen)
  const rook = ROOK | byColor;
  for (let i = 0; i < 4; i++) {
    const dir = ROOK_OFFSETS[i];
    let t = sq + dir;
    while (!(t & 0x88)) {
      const p = board[t];
      if (p) {
        if (p === rook || p === queen) return true;
        break;
      }
      t += dir;
    }
  }

  return false;
}

function makeMove(m) {
  const from = m & 0x7f;
  const to = (m >> 7) & 0x7f;
  const promo = (m >> 14) & 7;
  const flags = (m >> 18) & 15;

  const moving = board[from];
  const captured = board[to];

  undoCaptured[undoTop] = captured;
  undoCastle[undoTop] = castle;
  undoEp[undoTop] = ep;
  undoHalfmove[undoTop] = halfmove;
  undoHashHi[undoTop] = hashHi;
  undoHashLo[undoTop] = hashLo;
  undoTop++;

  let hi = hashHi;
  let lo = hashLo;

  if (ep !== -1) {
    hi ^= Z_EP_HI[ep];
    lo ^= Z_EP_LO[ep];
  }
  hi ^= Z_CASTLE_HI[castle];
  lo ^= Z_CASTLE_LO[castle];

  // Remove moving piece from `from`
  const fromIdx = (moving << 7) | from;
  hi ^= Z_PIECE_HI[fromIdx];
  lo ^= Z_PIECE_LO[fromIdx];
  board[from] = EMPTY;

  // Remove captured piece
  if (captured) {
    const capIdx = (captured << 7) | to;
    hi ^= Z_PIECE_HI[capIdx];
    lo ^= Z_PIECE_LO[capIdx];
  }

  // En passant capture
  if (flags & FLAG_EP) {
    const capSq = side === WHITE ? to + 16 : to - 16;
    const epPawn = board[capSq];
    const epIdx = (epPawn << 7) | capSq;
    hi ^= Z_PIECE_HI[epIdx];
    lo ^= Z_PIECE_LO[epIdx];
    board[capSq] = EMPTY;
  }

  // Place moving or promoted piece on `to`
  const placed = promo ? (promo | side) : moving;
  board[to] = placed;
  const toIdx = (placed << 7) | to;
  hi ^= Z_PIECE_HI[toIdx];
  lo ^= Z_PIECE_LO[toIdx];

  // Track kings
  if (moving === WK) kingSqW = to;
  else if (moving === BK) kingSqB = to;

  // Castling rook move
  if (flags & FLAG_CASTLE) {
    let rFrom = 0;
    let rTo = 0;
    if (to === 118) { rFrom = 119; rTo = 117; }      // WK
    else if (to === 114) { rFrom = 112; rTo = 115; } // WQ
    else if (to === 6) { rFrom = 7; rTo = 5; }       // BK
    else if (to === 2) { rFrom = 0; rTo = 3; }       // BQ
    const rook = board[rFrom];
    board[rFrom] = EMPTY;
    board[rTo] = rook;
    const rfIdx = (rook << 7) | rFrom;
    const rtIdx = (rook << 7) | rTo;
    hi ^= Z_PIECE_HI[rfIdx] ^ Z_PIECE_HI[rtIdx];
    lo ^= Z_PIECE_LO[rfIdx] ^ Z_PIECE_LO[rtIdx];
  }

  castle &= CASTLE_MASK[from] & CASTLE_MASK[to];
  hi ^= Z_CASTLE_HI[castle];
  lo ^= Z_CASTLE_LO[castle];

  ep = (flags & FLAG_DBL) ? ((from + to) >> 1) : -1;
  if (ep !== -1) {
    hi ^= Z_EP_HI[ep];
    lo ^= Z_EP_LO[ep];
  }

  if ((moving & 7) === PAWN || captured || (flags & FLAG_EP)) {
    halfmove = 0;
  } else {
    halfmove++;
  }

  side ^= BLACK;
  hi ^= Z_SIDE_HI;
  lo ^= Z_SIDE_LO;

  hashHi = hi >>> 0;
  hashLo = lo >>> 0;

  // Legality check: verify mover's king is not in check
  const movedColor = side ^ BLACK;
  const myKingSq = movedColor === WHITE ? kingSqW : kingSqB;
  if (isSquareAttacked(myKingSq, side)) {
    unmakeMove(m);
    return false;
  }
  return true;
}

function unmakeMove(m) {
  undoTop--;
  const from = m & 0x7f;
  const to = (m >> 7) & 0x7f;
  const promo = (m >> 14) & 7;
  const flags = (m >> 18) & 15;

  side ^= BLACK;
  const placed = board[to];
  const moving = promo ? (PAWN | side) : placed;

  board[from] = moving;
  board[to] = undoCaptured[undoTop];

  if (moving === WK) kingSqW = from;
  else if (moving === BK) kingSqB = from;

  if (flags & FLAG_EP) {
    const capSq = side === WHITE ? to + 16 : to - 16;
    board[capSq] = PAWN | (side ^ BLACK);
  }

  if (flags & FLAG_CASTLE) {
    let rFrom = 0;
    let rTo = 0;
    if (to === 118) { rFrom = 119; rTo = 117; }
    else if (to === 114) { rFrom = 112; rTo = 115; }
    else if (to === 6) { rFrom = 7; rTo = 5; }
    else if (to === 2) { rFrom = 0; rTo = 3; }
    board[rFrom] = board[rTo];
    board[rTo] = EMPTY;
  }

  castle = undoCastle[undoTop];
  ep = undoEp[undoTop];
  halfmove = undoHalfmove[undoTop];
  hashHi = undoHashHi[undoTop];
  hashLo = undoHashLo[undoTop];
}

function generateMoves(capturesOnly) {
  const moves = [];
  const opp = side ^ BLACK;

  for (let sq = 0; sq < 128; sq++) {
    if (sq & 0x88) {
      sq += 7;
      continue;
    }
    const p = board[sq];
    if (!p || (p & BLACK) !== side) continue;

    const type = p & 7;

    if (type === PAWN) {
      const dir = side === WHITE ? -16 : 16;
      const startRank = side === WHITE ? 6 : 1;
      const promoRank = side === WHITE ? 0 : 7;

      // Single push
      const one = sq + dir;
      if (!(one & 0x88) && board[one] === EMPTY) {
        const toRank = one >> 4;
        if (toRank === promoRank) {
          moves.push(sq | (one << 7) | (QUEEN << 14));
          if (!capturesOnly) {
            moves.push(sq | (one << 7) | (ROOK << 14));
            moves.push(sq | (one << 7) | (BISHOP << 14));
            moves.push(sq | (one << 7) | (KNIGHT << 14));
          }
        } else if (!capturesOnly) {
          moves.push(sq | (one << 7));
          if ((sq >> 4) === startRank) {
            const two = one + dir;
            if (board[two] === EMPTY) {
              moves.push(sq | (two << 7) | (FLAG_DBL << 18));
            }
          }
        }
      }

      // Captures
      const capDirs = side === WHITE ? [-17, -15] : [15, 17];
      for (let i = 0; i < 2; i++) {
        const t = sq + capDirs[i];
        if (t & 0x88) continue;
        const target = board[t];
        if (target && (target & BLACK) === opp) {
          const toRank = t >> 4;
          if (toRank === promoRank) {
            moves.push(sq | (t << 7) | (QUEEN << 14) | (FLAG_CAPTURE << 18));
            moves.push(sq | (t << 7) | (ROOK << 14) | (FLAG_CAPTURE << 18));
            moves.push(sq | (t << 7) | (BISHOP << 14) | (FLAG_CAPTURE << 18));
            moves.push(sq | (t << 7) | (KNIGHT << 14) | (FLAG_CAPTURE << 18));
          } else {
            moves.push(sq | (t << 7) | (FLAG_CAPTURE << 18));
          }
        } else if (t === ep) {
          moves.push(sq | (t << 7) | ((FLAG_CAPTURE | FLAG_EP) << 18));
        }
      }
    } else if (type === KNIGHT) {
      for (let i = 0; i < 8; i++) {
        const t = sq + KNIGHT_OFFSETS[i];
        if (t & 0x88) continue;
        const target = board[t];
        if (!target) {
          if (!capturesOnly) moves.push(sq | (t << 7));
        } else if ((target & BLACK) === opp) {
          moves.push(sq | (t << 7) | (FLAG_CAPTURE << 18));
        }
      }
    } else if (type === KING) {
      for (let i = 0; i < 8; i++) {
        const t = sq + KING_OFFSETS[i];
        if (t & 0x88) continue;
        const target = board[t];
        if (!target) {
          if (!capturesOnly) moves.push(sq | (t << 7));
        } else if ((target & BLACK) === opp) {
          moves.push(sq | (t << 7) | (FLAG_CAPTURE << 18));
        }
      }
      // Castling
      if (!capturesOnly) {
        if (side === WHITE && sq === 116) {
          if ((castle & 1) && board[117] === EMPTY && board[118] === EMPTY &&
              !isSquareAttacked(116, BLACK) && !isSquareAttacked(117, BLACK) && !isSquareAttacked(118, BLACK)) {
            moves.push(116 | (118 << 7) | (FLAG_CASTLE << 18));
          }
          if ((castle & 2) && board[115] === EMPTY && board[114] === EMPTY && board[113] === EMPTY &&
              !isSquareAttacked(116, BLACK) && !isSquareAttacked(115, BLACK) && !isSquareAttacked(114, BLACK)) {
            moves.push(116 | (114 << 7) | (FLAG_CASTLE << 18));
          }
        } else if (side === BLACK && sq === 4) {
          if ((castle & 4) && board[5] === EMPTY && board[6] === EMPTY &&
              !isSquareAttacked(4, WHITE) && !isSquareAttacked(5, WHITE) && !isSquareAttacked(6, WHITE)) {
            moves.push(4 | (6 << 7) | (FLAG_CASTLE << 18));
          }
          if ((castle & 8) && board[3] === EMPTY && board[2] === EMPTY && board[1] === EMPTY &&
              !isSquareAttacked(4, WHITE) && !isSquareAttacked(3, WHITE) && !isSquareAttacked(2, WHITE)) {
            moves.push(4 | (2 << 7) | (FLAG_CASTLE << 18));
          }
        }
      }
    } else {
      const dirs = type === BISHOP ? BISHOP_OFFSETS : type === ROOK ? ROOK_OFFSETS : QUEEN_OFFSETS;
      for (let i = 0; i < dirs.length; i++) {
        const dir = dirs[i];
        let t = sq + dir;
        while (!(t & 0x88)) {
          const target = board[t];
          if (!target) {
            if (!capturesOnly) moves.push(sq | (t << 7));
          } else {
            if ((target & BLACK) === opp) {
              moves.push(sq | (t << 7) | (FLAG_CAPTURE << 18));
            }
            break;
          }
          t += dir;
        }
      }
    }
  }

  return moves;
}

// Evaluation
function evaluate(profile) {
  let mgW = 0, egW = 0, mgB = 0, egB = 0;
  let phase = 0;
  let wBishops = 0, bBishops = 0;
  let wNonPawnMat = 0, bNonPawnMat = 0;

  // Pawn file counts and min/max ranks for positional eval (1700+)
  const usePositional = profile.positional;
  let wPawnFiles = null, bPawnFiles = null;
  let wPawnMinRank = null, bPawnMaxRank = null;
  if (usePositional) {
    wPawnFiles = [0, 0, 0, 0, 0, 0, 0, 0];
    bPawnFiles = [0, 0, 0, 0, 0, 0, 0, 0];
    wPawnMinRank = [8, 8, 8, 8, 8, 8, 8, 8];
    bPawnMaxRank = [-1, -1, -1, -1, -1, -1, -1, -1];
  }

  const pstWeight = profile.pstWeight;
  const useSimple = profile.simpleEval;

  for (let sq = 0; sq < 128; sq++) {
    if (sq & 0x88) {
      sq += 7;
      continue;
    }
    const p = board[sq];
    if (!p) continue;

    const type = p & 7;
    const isBlack = (p & BLACK) !== 0;
    const r = sq >> 4;
    const f = sq & 7;
    const sq64 = (r << 3) | f;
    const pstSq = isBlack ? ((7 - r) << 3) | f : sq64;

    if (useSimple) {
      let val = SIMPLE_VALUE[type];
      // Mild development preference for 250 Elo so it doesn't shuffle randomly
      if (type === KNIGHT || type === BISHOP) {
        const homeRank = isBlack ? 0 : 7;
        if (r !== homeRank) val += 14;
      } else if (type === PAWN && (f === 3 || f === 4)) {
        const homeRank = isBlack ? 1 : 6;
        if (r !== homeRank) val += 10;
      }
      if (isBlack) mgB += val;
      else mgW += val;
      continue;
    }

    phase += PHASE_WEIGHT[type];
    const mgPst = MG_PST[type][pstSq];
    const egPst = EG_PST[type][pstSq];

    if (isBlack) {
      mgB += MG_VALUE[type] + ((mgPst * pstWeight) | 0);
      egB += EG_VALUE[type] + ((egPst * pstWeight) | 0);
      if (type === BISHOP) bBishops++;
      if (type !== PAWN && type !== KING) bNonPawnMat += MG_VALUE[type];
      if (usePositional && type === PAWN) {
        bPawnFiles[f]++;
        if (r > bPawnMaxRank[f]) bPawnMaxRank[f] = r;
      }
    } else {
      mgW += MG_VALUE[type] + ((mgPst * pstWeight) | 0);
      egW += EG_VALUE[type] + ((egPst * pstWeight) | 0);
      if (type === BISHOP) wBishops++;
      if (type !== PAWN && type !== KING) wNonPawnMat += MG_VALUE[type];
      if (usePositional && type === PAWN) {
        wPawnFiles[f]++;
        if (r < wPawnMinRank[f]) wPawnMinRank[f] = r;
      }
    }
  }

  if (useSimple) {
    const score = mgW - mgB;
    return side === WHITE ? score : -score;
  }

  if (usePositional) {
    // Bishop pair
    if (wBishops >= 2) { mgW += 28; egW += 36; }
    if (bBishops >= 2) { mgB += 28; egB += 36; }

    // Doubled pawns
    for (let f = 0; f < 8; f++) {
      if (wPawnFiles[f] > 1) { mgW -= 12 * (wPawnFiles[f] - 1); egW -= 16 * (wPawnFiles[f] - 1); }
      if (bPawnFiles[f] > 1) { mgB -= 12 * (bPawnFiles[f] - 1); egB -= 16 * (bPawnFiles[f] - 1); }
    }

    // Passed pawns & rooks on open/semi-open files
    for (let sq = 0; sq < 128; sq++) {
      if (sq & 0x88) {
        sq += 7;
        continue;
      }
      const p = board[sq];
      if (!p) continue;
      const type = p & 7;
      const r = sq >> 4;
      const f = sq & 7;

      if (type === PAWN) {
        if ((p & BLACK) === 0) {
          // White pawn: check if any black pawn on f-1, f, f+1 is ahead (rank < r)
          let passed = true;
          for (let df = -1; df <= 1; df++) {
            const nf = f + df;
            if (nf >= 0 && nf < 8 && bPawnFiles[nf] > 0) {
              // Check if any black pawn on nf has rank < r
              for (let rr = 1; rr < r; rr++) {
                if (board[(rr << 4) | nf] === BP) {
                  passed = false;
                  break;
                }
              }
            }
            if (!passed) break;
          }
          if (passed) {
            const advance = 7 - r;
            mgW += PASSED_BONUS_MG[advance];
            egW += PASSED_BONUS_EG[advance];
          }
        } else {
          let passed = true;
          for (let df = -1; df <= 1; df++) {
            const nf = f + df;
            if (nf >= 0 && nf < 8 && wPawnFiles[nf] > 0) {
              for (let rr = r + 1; rr < 7; rr++) {
                if (board[(rr << 4) | nf] === WP) {
                  passed = false;
                  break;
                }
              }
            }
            if (!passed) break;
          }
          if (passed) {
            const advance = r;
            mgB += PASSED_BONUS_MG[advance];
            egB += PASSED_BONUS_EG[advance];
          }
        }
      } else if (type === ROOK) {
        if ((p & BLACK) === 0) {
          if (wPawnFiles[f] === 0) {
            if (bPawnFiles[f] === 0) { mgW += 22; egW += 12; }
            else { mgW += 11; egW += 6; }
          }
        } else {
          if (bPawnFiles[f] === 0) {
            if (wPawnFiles[f] === 0) { mgB += 22; egB += 12; }
            else { mgB += 11; egB += 6; }
          }
        }
      }
    }
  }

  // Endgame mop-up evaluation (drive lone king to edge and close king distance)
  if (profile.mopUp && phase <= 6) {
    if (wNonPawnMat >= 450 && bNonPawnMat === 0) {
      const bkr = kingSqB >> 4, bkf = kingSqB & 7;
      const wkr = kingSqW >> 4, wkf = kingSqW & 7;
      const centerDist = Math.abs(bkr - 3.5) + Math.abs(bkf - 3.5);
      const kingDist = Math.abs(wkr - bkr) + Math.abs(wkf - bkf);
      egW += ((centerDist * 14) + ((14 - kingDist) * 6)) | 0;
    } else if (bNonPawnMat >= 450 && wNonPawnMat === 0) {
      const bkr = kingSqB >> 4, bkf = kingSqB & 7;
      const wkr = kingSqW >> 4, wkf = kingSqW & 7;
      const centerDist = Math.abs(wkr - 3.5) + Math.abs(wkf - 3.5);
      const kingDist = Math.abs(wkr - bkr) + Math.abs(wkf - bkf);
      egB += ((centerDist * 14) + ((14 - kingDist) * 6)) | 0;
    }
  }

  const clampedPhase = phase > 24 ? 24 : phase;
  const mgScore = mgW - mgB;
  const egScore = egW - egB;
  const score = ((mgScore * clampedPhase + egScore * (24 - clampedPhase)) / 24) | 0;

  return side === WHITE ? score : -score;
}

function scoreMove(m, ttBest, ply) {
  if (m === ttBest) return 1000000;
  const flags = (m >> 18) & 15;
  const promo = (m >> 14) & 7;
  let score = 0;

  if (flags & FLAG_CAPTURE) {
    const from = m & 0x7f;
    const to = (m >> 7) & 0x7f;
    const attacker = board[from] & 7;
    const victim = (flags & FLAG_EP) ? PAWN : (board[to] & 7);
    score += 100000 + victim * 100 - attacker;
  }
  if (promo) {
    score += 90000 + promo * 10;
  }
  if (score > 0) return score;

  if (activeProfile.useKillers) {
    if (m === killer1[ply]) return 80000;
    if (m === killer2[ply]) return 70000;
  }

  if (activeProfile.useHistory) {
    const from = m & 0x7f;
    const to = (m >> 7) & 0x7f;
    return historyTable[(board[from] << 7) | to];
  }

  return 0;
}

function sortMoves(moves, ttBest, ply) {
  const scores = new Int32Array(moves.length);
  for (let i = 0; i < moves.length; i++) {
    scores[i] = scoreMove(moves[i], ttBest, ply);
  }
  // Insertion sort is very fast for ~30 chess moves
  for (let i = 1; i < moves.length; i++) {
    const m = moves[i];
    const s = scores[i];
    let j = i - 1;
    while (j >= 0 && scores[j] < s) {
      moves[j + 1] = moves[j];
      scores[j + 1] = scores[j];
      j--;
    }
    moves[j + 1] = m;
    scores[j + 1] = s;
  }
}

function isRepetition(ply) {
  if (halfmove < 4) return false;
  for (let i = ply - 2; i >= 0; i -= 2) {
    if (pathHashHi[i] === hashHi && pathHashLo[i] === hashLo) return true;
  }
  if (rootHistoryHashes.size > 0) {
    const key = hashHi + ':' + hashLo;
    if (rootHistoryHashes.has(key)) return true;
  }
  return false;
}

function checkTime() {
  if ((searchNodes & 2047) === 0 && searchDeadline > 0) {
    if (Date.now() >= searchDeadline) {
      searchAborted = true;
    }
  }
}

function quiesce(alpha, beta, ply) {
  searchNodes++;
  checkTime();
  if (searchAborted) return 0;

  const standPat = evaluate(activeProfile);
  if (ply >= MAX_PLY - 1) return standPat;

  if (standPat >= beta) return beta;
  if (standPat > alpha) alpha = standPat;

  const moves = generateMoves(true);
  sortMoves(moves, 0, ply);

  for (let i = 0; i < moves.length; i++) {
    const m = moves[i];
    if (!makeMove(m)) continue;
    const score = -quiesce(-beta, -alpha, ply + 1);
    unmakeMove(m);
    if (searchAborted) return 0;

    if (score >= beta) return beta;
    if (score > alpha) alpha = score;
  }

  return alpha;
}

function negamax(depth, alpha, beta, ply, allowNull) {
  searchNodes++;
  checkTime();
  if (searchAborted) return 0;

  if (ply > 0 && (halfmove >= 100 || isRepetition(ply))) {
    return 0;
  }

  const myKingSq = side === WHITE ? kingSqW : kingSqB;
  const inCheck = isSquareAttacked(myKingSq, side ^ BLACK);

  // Check extension at higher levels
  if (inCheck && activeProfile.checkExt && ply < MAX_PLY - 2) {
    depth++;
  }

  if (depth <= 0 || ply >= MAX_PLY - 1) {
    return activeProfile.quiesce ? quiesce(alpha, beta, ply) : evaluate(activeProfile);
  }

  pathHashHi[ply] = hashHi;
  pathHashLo[ply] = hashLo;

  const origAlpha = alpha;
  let ttBest = 0;

  if (activeProfile.useTT) {
    const idx = hashLo & TT_MASK;
    if (ttFlag[idx] !== 0 && ttKeyHi[idx] === hashHi && ttKeyLo[idx] === hashLo) {
      ttBest = ttMove[idx];
      if (ttDepth[idx] >= depth && ply > 0) {
        let s = ttScore[idx];
        if (s > MATE_SCORE - 1000) s -= ply;
        else if (s < -MATE_SCORE + 1000) s += ply;

        const flag = ttFlag[idx];
        if (flag === TT_EXACT) return s;
        if (flag === TT_ALPHA && s <= alpha) return alpha;
        if (flag === TT_BETA && s >= beta) return beta;
      }
    }
  }

  // Null-move pruning for Expert/Master
  if (allowNull && activeProfile.useNullMove && !inCheck && depth >= 3 && ply > 0) {
    // Only do null move if side has non-pawn material
    let hasPiece = false;
    for (let sq = 0; sq < 128; sq++) {
      if (sq & 0x88) { sq += 7; continue; }
      const p = board[sq];
      if (p && (p & BLACK) === side) {
        const t = p & 7;
        if (t >= KNIGHT && t <= QUEEN) { hasPiece = true; break; }
      }
    }
    if (hasPiece) {
      const savedEp = ep;
      const savedHi = hashHi;
      const savedLo = hashLo;
      if (ep !== -1) {
        hashHi = (hashHi ^ Z_EP_HI[ep]) >>> 0;
        hashLo = (hashLo ^ Z_EP_LO[ep]) >>> 0;
        ep = -1;
      }
      side ^= BLACK;
      hashHi = (hashHi ^ Z_SIDE_HI) >>> 0;
      hashLo = (hashLo ^ Z_SIDE_LO) >>> 0;

      const R = depth >= 6 ? 3 : 2;
      const nullScore = -negamax(depth - 1 - R, -beta, -beta + 1, ply + 1, false);

      side ^= BLACK;
      ep = savedEp;
      hashHi = savedHi;
      hashLo = savedLo;

      if (searchAborted) return 0;
      if (nullScore >= beta) return beta;
    }
  }

  const moves = generateMoves(false);
  sortMoves(moves, ttBest, ply);

  let legalCount = 0;
  let bestMove = 0;
  let bestScore = -INF;

  for (let i = 0; i < moves.length; i++) {
    const m = moves[i];
    if (!makeMove(m)) continue;
    legalCount++;

    let score;
    const isQuiet = (((m >> 18) & FLAG_CAPTURE) === 0) && (((m >> 14) & 7) === 0);

    // Late Move Reductions (LMR) for Expert/Master
    if (activeProfile.useLMR && legalCount >= 4 && depth >= 3 && !inCheck && isQuiet) {
      score = -negamax(depth - 2, -alpha - 1, -alpha, ply + 1, true);
      if (score > alpha) {
        score = -negamax(depth - 1, -beta, -alpha, ply + 1, true);
      }
    } else if (legalCount === 1 || !activeProfile.usePVS) {
      score = -negamax(depth - 1, -beta, -alpha, ply + 1, true);
    } else {
      score = -negamax(depth - 1, -alpha - 1, -alpha, ply + 1, true);
      if (score > alpha && score < beta) {
        score = -negamax(depth - 1, -beta, -alpha, ply + 1, true);
      }
    }

    unmakeMove(m);
    if (searchAborted) return 0;

    if (score > bestScore) {
      bestScore = score;
      bestMove = m;
    }

    if (score > alpha) {
      alpha = score;
      if (alpha >= beta) {
        if (isQuiet) {
          if (activeProfile.useKillers && killer1[ply] !== m) {
            killer2[ply] = killer1[ply];
            killer1[ply] = m;
          }
          if (activeProfile.useHistory) {
            const from = m & 0x7f;
            const to = (m >> 7) & 0x7f;
            const hIdx = (board[from] << 7) | to;
            historyTable[hIdx] = Math.min(60000, historyTable[hIdx] + depth * depth);
          }
        }
        break;
      }
    }
  }

  if (legalCount === 0) {
    return inCheck ? -MATE_SCORE + ply : 0;
  }

  if (activeProfile.useTT && !searchAborted) {
    const idx = hashLo & TT_MASK;
    let storeScore = bestScore;
    if (storeScore > MATE_SCORE - 1000) storeScore += ply;
    else if (storeScore < -MATE_SCORE + 1000) storeScore -= ply;

    ttKeyHi[idx] = hashHi;
    ttKeyLo[idx] = hashLo;
    ttScore[idx] = storeScore;
    ttMove[idx] = bestMove;
    ttDepth[idx] = depth;
    ttFlag[idx] = bestScore <= origAlpha ? TT_ALPHA : bestScore >= beta ? TT_BETA : TT_EXACT;
  }

  return bestScore;
}

// Calibrated Elo Profiles (Chess.com-modeled playing strength)
const ELO_PROFILES = {
  250: {
    maxDepth: 2,
    minDepth: 1,
    timeMs: 180,
    quiesce: false,
    simpleEval: true,
    pstWeight: 0,
    positional: false,
    mopUp: false,
    useTT: false,
    useKillers: false,
    useHistory: false,
    usePVS: false,
    useNullMove: false,
    useLMR: false,
    checkExt: false,
    bookPlies: 0,
    temperature: 175,
    topK: 8
  },
  500: {
    maxDepth: 2,
    minDepth: 2,
    timeMs: 220,
    quiesce: false,
    simpleEval: false,
    pstWeight: 0.35,
    positional: false,
    mopUp: false,
    useTT: false,
    useKillers: false,
    useHistory: false,
    usePVS: false,
    useNullMove: false,
    useLMR: false,
    checkExt: false,
    bookPlies: 0,
    temperature: 90,
    topK: 5
  },
  800: {
    maxDepth: 2,
    minDepth: 2,
    timeMs: 280,
    quiesce: true,
    simpleEval: false,
    pstWeight: 0.65,
    positional: false,
    mopUp: false,
    useTT: false,
    useKillers: false,
    useHistory: false,
    usePVS: false,
    useNullMove: false,
    useLMR: false,
    checkExt: false,
    bookPlies: 2,
    temperature: 45,
    topK: 4
  },
  1100: {
    maxDepth: 3,
    minDepth: 3,
    timeMs: 360,
    quiesce: true,
    simpleEval: false,
    pstWeight: 1.0,
    positional: false,
    mopUp: false,
    useTT: false,
    useKillers: false,
    useHistory: false,
    usePVS: false,
    useNullMove: false,
    useLMR: false,
    checkExt: false,
    bookPlies: 4,
    temperature: 16,
    topK: 3
  },
  1400: {
    maxDepth: 4,
    minDepth: 3,
    timeMs: 460,
    quiesce: true,
    simpleEval: false,
    pstWeight: 1.0,
    positional: false,
    mopUp: true,
    useTT: false,
    useKillers: true,
    useHistory: false,
    usePVS: true,
    useNullMove: false,
    useLMR: false,
    checkExt: false,
    bookPlies: 6,
    temperature: 8,
    topK: 3
  },
  1700: {
    maxDepth: 5,
    minDepth: 4,
    timeMs: 550,
    quiesce: true,
    simpleEval: false,
    pstWeight: 1.0,
    positional: true,
    mopUp: true,
    useTT: true,
    useKillers: true,
    useHistory: false,
    usePVS: true,
    useNullMove: false,
    useLMR: false,
    checkExt: true,
    bookPlies: 6,
    temperature: 3,
    topK: 2
  },
  2000: {
    maxDepth: 7,
    minDepth: 4,
    timeMs: 750,
    quiesce: true,
    simpleEval: false,
    pstWeight: 1.0,
    positional: true,
    mopUp: true,
    useTT: true,
    useKillers: true,
    useHistory: true,
    usePVS: true,
    useNullMove: true,
    useLMR: true,
    checkExt: true,
    bookPlies: 6,
    temperature: 0,
    topK: 1
  },
  2300: {
    maxDepth: 9,
    minDepth: 5,
    timeMs: 1200,
    quiesce: true,
    simpleEval: false,
    pstWeight: 1.0,
    positional: true,
    mopUp: true,
    useTT: true,
    useKillers: true,
    useHistory: true,
    usePVS: true,
    useNullMove: true,
    useLMR: true,
    checkExt: true,
    bookPlies: 6,
    temperature: 0,
    topK: 1
  }
};

function selectWithSoftmax(candidates, temperature, topK) {
  if (candidates.length === 1 || temperature <= 0 || topK <= 1) {
    return candidates[0];
  }

  // Always play forced mate in 1/2 if found at 800+
  if (candidates[0].score >= MATE_SCORE - 10 && temperature <= 50) {
    return candidates[0];
  }

  const pool = candidates.slice(0, Math.min(topK, candidates.length));
  const bestScore = pool[0].score;

  // Filter out catastrophic blunders at 1100+ (e.g. hanging a piece by > 250cp)
  const maxDrop = temperature <= 20 ? 120 : temperature <= 50 ? 220 : 450;
  const filtered = pool.filter((c) => bestScore - c.score <= maxDrop);
  const usable = filtered.length > 0 ? filtered : [pool[0]];

  const weights = usable.map((c) => Math.exp((c.score - bestScore) / temperature));
  let total = 0;
  for (let i = 0; i < weights.length; i++) total += weights[i];

  let r = Math.random() * total;
  for (let i = 0; i < usable.length; i++) {
    r -= weights[i];
    if (r <= 0) return usable[i];
  }
  return usable[0];
}

function searchBestMove(fen, elo, historyFens, plyCount) {
  const profile = ELO_PROFILES[elo] || ELO_PROFILES[1100];
  activeProfile = profile;

  // Check opening book for early plies
  if (profile.bookPlies > 0 && (plyCount || 0) < profile.bookPlies) {
    const fenParts = fen.trim().split(/\s+/);
    const bookKey = fenParts[0] + ' ' + fenParts[1] + ' ' + fenParts[2];
    const bookMoves = OPENING_BOOK[bookKey];
    if (bookMoves && bookMoves.length > 0) {
      const pick = bookMoves[Math.floor(Math.random() * bookMoves.length)];
      return {
        from: pick.slice(0, 2),
        to: pick.slice(2, 4),
        promotion: pick.length > 4 ? pick[4] : undefined,
        depth: 0,
        nodes: 0,
        book: true
      };
    }
  }

  // Build repetition set from prior game positions
  rootHistoryHashes = new Set();
  if (Array.isArray(historyFens) && historyFens.length > 0) {
    const counts = new Map();
    for (let i = 0; i < historyFens.length; i++) {
      loadFen(historyFens[i]);
      const k = hashHi + ':' + hashLo;
      const c = (counts.get(k) || 0) + 1;
      counts.set(k, c);
      if (c >= 2) rootHistoryHashes.add(k);
    }
  }

  loadFen(fen);
  killer1.fill(0);
  killer2.fill(0);
  historyTable.fill(0);
  if (profile.useTT) clearTT();

  // Generate all legal root moves
  const pseudo = generateMoves(false);
  const legalMoves = [];
  for (let i = 0; i < pseudo.length; i++) {
    if (makeMove(pseudo[i])) {
      unmakeMove(pseudo[i]);
      legalMoves.push(pseudo[i]);
    }
  }

  if (legalMoves.length === 0) return null;
  if (legalMoves.length === 1) {
    const uci = moveToUci(legalMoves[0]);
    return {
      from: uci.slice(0, 2),
      to: uci.slice(2, 4),
      promotion: uci.length > 4 ? uci[4] : undefined,
      depth: 1,
      nodes: 1
    };
  }

  searchNodes = 0;
  searchAborted = false;
  const startTime = Date.now();
  searchDeadline = startTime + profile.timeMs;

  let bestCandidates = legalMoves.map((m) => ({ move: m, score: 0 }));
  let completedDepth = 0;

  // For 250 Elo, randomly choose depth 1 or 2
  const targetMaxDepth =
    elo === 250 ? (Math.random() < 0.55 ? 1 : 2) : profile.maxDepth;

  // Iterative deepening
  for (let depth = 1; depth <= targetMaxDepth; depth++) {
    const depthResults = [];
    // Order root moves from previous iteration
    const ordered = bestCandidates.map((c) => c.move);
    let alpha = -INF;
    const beta = INF;
    const needAllScores = profile.temperature > 0 && profile.topK > 1;

    pathHashHi[0] = hashHi;
    pathHashLo[0] = hashLo;

    for (let i = 0; i < ordered.length; i++) {
      const m = ordered[i];
      makeMove(m);
      let score;
      if (needAllScores) {
        // Full window for top candidates so softmax sees accurate scores
        const windowAlpha = i < profile.topK ? -INF : alpha;
        score = -negamax(depth - 1, -beta, -windowAlpha, 1, true);
      } else {
        score = -negamax(depth - 1, -beta, -alpha, 1, true);
      }
      unmakeMove(m);

      if (searchAborted) break;

      depthResults.push({ move: m, score });
      if (score > alpha) alpha = score;
    }

    if (searchAborted) {
      // If we haven't completed depth 1, use whatever we scored so far
      if (completedDepth === 0 && depthResults.length > 0) {
        depthResults.sort((a, b) => b.score - a.score);
        bestCandidates = depthResults;
        completedDepth = 1;
      }
      break;
    }

    depthResults.sort((a, b) => b.score - a.score);
    bestCandidates = depthResults;
    completedDepth = depth;

    // Stop early if forced mate found
    if (bestCandidates[0].score >= MATE_SCORE - 50) break;

    // If over 55% of time budget used and we met minDepth, don't start next depth
    if (depth >= profile.minDepth && Date.now() - startTime >= profile.timeMs * 0.55) {
      break;
    }
  }

  const chosen = selectWithSoftmax(bestCandidates, profile.temperature, profile.topK);
  const uci = moveToUci(chosen.move);

  return {
    from: uci.slice(0, 2),
    to: uci.slice(2, 4),
    promotion: uci.length > 4 ? uci[4] : undefined,
    score: chosen.score,
    depth: completedDepth,
    nodes: searchNodes
  };
}

// Worker message listener (guarded for Node.js testing compatibility)
if (typeof self !== 'undefined' && typeof self.postMessage === 'function') {
  self.onmessage = function (e) {
    const data = e.data;
    if (!data || data.type !== 'search') return;
    try {
      const result = searchBestMove(
        data.fen,
        data.elo,
        data.historyFens || [],
        data.plyCount || 0
      );
      self.postMessage({
        type: 'result',
        searchId: data.searchId,
        move: result
      });
    } catch (err) {
      self.postMessage({
        type: 'error',
        searchId: data.searchId,
        message: err && err.message ? err.message : 'Engine error'
      });
    }
  };
}

// Export for Node.js verification if needed
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { searchBestMove, loadFen, generateMoves, makeMove, unmakeMove };
}
