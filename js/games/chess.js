/* Satranç — Tam kurallı FIDE satranç motoru + Pure-JS Alpha-Beta Yapay Zekâ + 3 Mod (AI / Aynı Cihaz / Online) */
(function () {
  const VAL = { P: 100, N: 320, B: 330, R: 500, Q: 900, K: 20000 };

  const PST = {
    P: [
      0,  0,  0,  0,  0,  0,  0,  0,
     50, 50, 50, 50, 50, 50, 50, 50,
     10, 10, 20, 30, 30, 20, 10, 10,
      5,  5, 10, 25, 25, 10,  5,  5,
      0,  0,  0, 22, 22,  0,  0,  0,
      5, -5,-10,  0,  0,-10, -5,  5,
      5, 10, 10,-22,-22, 10, 10,  5,
      0,  0,  0,  0,  0,  0,  0,  0,
    ],
    N: [
    -50,-40,-30,-30,-30,-30,-40,-50,
    -40,-20,  0,  0,  0,  0,-20,-40,
    -30,  0, 10, 15, 15, 10,  0,-30,
    -30,  5, 15, 20, 20, 15,  5,-30,
    -30,  0, 15, 20, 20, 15,  0,-30,
    -30,  5, 10, 15, 15, 10,  5,-30,
    -40,-20,  0,  5,  5,  0,-20,-40,
    -50,-40,-30,-30,-30,-30,-40,-50,
    ],
    B: [
    -20,-10,-10,-10,-10,-10,-10,-20,
    -10,  0,  0,  0,  0,  0,  0,-10,
    -10,  0,  8, 12, 12,  8,  0,-10,
    -10,  5,  5, 12, 12,  5,  5,-10,
    -10,  0, 12, 12, 12, 12,  0,-10,
    -10, 10, 10, 10, 10, 10, 10,-10,
    -10,  6,  0,  0,  0,  0,  6,-10,
    -20,-10,-10,-10,-10,-10,-10,-20,
    ],
    R: [
      0,  0,  0,  0,  0,  0,  0,  0,
      6, 12, 12, 12, 12, 12, 12,  6,
     -5,  0,  0,  0,  0,  0,  0, -5,
     -5,  0,  0,  0,  0,  0,  0, -5,
     -5,  0,  0,  0,  0,  0,  0, -5,
     -5,  0,  0,  0,  0,  0,  0, -5,
     -5,  0,  0,  0,  0,  0,  0, -5,
      0,  0,  0,  6,  6,  0,  0,  0,
    ],
    Q: [
    -20,-10,-10, -5, -5,-10,-10,-20,
    -10,  0,  0,  0,  0,  0,  0,-10,
    -10,  0,  5,  5,  5,  5,  0,-10,
     -5,  0,  5,  5,  5,  5,  0, -5,
      0,  0,  5,  5,  5,  5,  0, -5,
    -10,  5,  5,  5,  5,  5,  0,-10,
    -10,  0,  5,  0,  0,  0,  0,-10,
    -20,-10,-10, -5, -5,-10,-10,-20,
    ],
    K: [
    -30,-40,-40,-50,-50,-40,-40,-30,
    -30,-40,-40,-50,-50,-40,-40,-30,
    -30,-40,-40,-50,-50,-40,-40,-30,
    -30,-40,-40,-50,-50,-40,-40,-30,
    -20,-30,-30,-40,-40,-30,-30,-20,
    -10,-20,-20,-20,-20,-20,-20,-10,
     20, 20,  0,  0,  0,  0, 20, 20,
     20, 30, 10,  0,  0, 10, 30, 20,
    ],
  };

  const FILES = 'abcdefgh';
  const sideOf = (p) => (p ? (p === p.toUpperCase() ? 'w' : 'b') : null);
  const oppSide = (s) => (s === 'w' ? 'b' : 'w');
  const sqName = (sq) => FILES[sq & 7] + (8 - (sq >> 3));

  function posKey(st) {
    return st.board.map((x) => x || '.').join('')
      + '|' + st.turn
      + '|' + (st.castling.K ? 'K' : '') + (st.castling.Q ? 'Q' : '') + (st.castling.k ? 'k' : '') + (st.castling.q ? 'q' : '')
      + '|' + st.ep;
  }

  function createInitialState() {
    const backB = ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'];
    const backW = ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R'];
    const board = new Array(64).fill(null);
    for (let c = 0; c < 8; c++) {
      board[c] = backB[c];
      board[8 + c] = 'p';
      board[48 + c] = 'P';
      board[56 + c] = backW[c];
    }
    const st = {
      board,
      turn: 'w',
      castling: { K: true, Q: true, k: true, q: true },
      ep: -1,
      halfmove: 0,
      fullmove: 1,
      lastMove: null,
      moves: [],
      seen: {},
    };
    st.seen[posKey(st)] = 1;
    return st;
  }

  function isAttacked(board, sq, bySide) {
    const r = sq >> 3, c = sq & 7;
    const isW = bySide === 'w';
    const pawn = isW ? 'P' : 'p';
    const pRow = isW ? r + 1 : r - 1;
    if (pRow >= 0 && pRow < 8) {
      if (c > 0 && board[(pRow << 3) + c - 1] === pawn) return true;
      if (c < 7 && board[(pRow << 3) + c + 1] === pawn) return true;
    }
    const knight = isW ? 'N' : 'n';
    const kD = [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]];
    for (let i = 0; i < 8; i++) {
      const nr = r + kD[i][0], nc = c + kD[i][1];
      if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && board[(nr << 3) + nc] === knight) return true;
    }
    const king = isW ? 'K' : 'k';
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (!dr && !dc) continue;
        const nr = r + dr, nc = c + dc;
        if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && board[(nr << 3) + nc] === king) return true;
      }
    }
    const bishop = isW ? 'B' : 'b', rook = isW ? 'R' : 'r', queen = isW ? 'Q' : 'q';
    const diag = [[-1,-1],[-1,1],[1,-1],[1,1]];
    for (let i = 0; i < 4; i++) {
      let nr = r + diag[i][0], nc = c + diag[i][1];
      while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
        const p = board[(nr << 3) + nc];
        if (p) { if (p === bishop || p === queen) return true; break; }
        nr += diag[i][0]; nc += diag[i][1];
      }
    }
    const ortho = [[-1,0],[1,0],[0,-1],[0,1]];
    for (let i = 0; i < 4; i++) {
      let nr = r + ortho[i][0], nc = c + ortho[i][1];
      while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
        const p = board[(nr << 3) + nc];
        if (p) { if (p === rook || p === queen) return true; break; }
        nr += ortho[i][0]; nc += ortho[i][1];
      }
    }
    return false;
  }

  function findKing(board, side) {
    const k = side === 'w' ? 'K' : 'k';
    return board.indexOf(k);
  }

  function inCheck(board, side) {
    const kSq = findKing(board, side);
    if (kSq < 0) return false;
    return isAttacked(board, kSq, oppSide(side));
  }

  function pseudoMoves(st) {
    const { board, turn, castling, ep } = st;
    const moves = [];
    const opp = oppSide(turn);
    const isW = turn === 'w';
    const promos = isW ? ['Q', 'R', 'B', 'N'] : ['q', 'r', 'b', 'n'];

    for (let sq = 0; sq < 64; sq++) {
      const p = board[sq];
      if (!p || sideOf(p) !== turn) continue;
      const r = sq >> 3, c = sq & 7;
      const type = p.toUpperCase();

      if (type === 'P') {
        const dir = isW ? -1 : 1;
        const startRank = isW ? 6 : 1;
        const promoRank = isW ? 0 : 7;
        const nr = r + dir;
        if (nr >= 0 && nr < 8) {
          const fwd = (nr << 3) + c;
          if (!board[fwd]) {
            if (nr === promoRank) promos.forEach((pr) => moves.push({ from: sq, to: fwd, promo: pr }));
            else {
              moves.push({ from: sq, to: fwd });
              if (r === startRank) {
                const fwd2 = ((r + dir * 2) << 3) + c;
                if (!board[fwd2]) moves.push({ from: sq, to: fwd2, dbl: true });
              }
            }
          }
          for (const dc of [-1, 1]) {
            const nc = c + dc;
            if (nc < 0 || nc > 7) continue;
            const cap = (nr << 3) + nc;
            if (board[cap] && sideOf(board[cap]) === opp) {
              if (nr === promoRank) promos.forEach((pr) => moves.push({ from: sq, to: cap, promo: pr, cap: board[cap] }));
              else moves.push({ from: sq, to: cap, cap: board[cap] });
            } else if (cap === ep) {
              moves.push({ from: sq, to: cap, ep: true, cap: isW ? 'p' : 'P' });
            }
          }
        }
      } else if (type === 'N') {
        const d = [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]];
        for (let i = 0; i < 8; i++) {
          const nr = r + d[i][0], nc = c + d[i][1];
          if (nr < 0 || nr > 7 || nc < 0 || nc > 7) continue;
          const to = (nr << 3) + nc;
          if (!board[to] || sideOf(board[to]) === opp) moves.push({ from: sq, to, cap: board[to] || null });
        }
      } else if (type === 'B' || type === 'R' || type === 'Q') {
        const dirs = type === 'B'
          ? [[-1,-1],[-1,1],[1,-1],[1,1]]
          : type === 'R'
            ? [[-1,0],[1,0],[0,-1],[0,1]]
            : [[-1,-1],[-1,1],[1,-1],[1,1],[-1,0],[1,0],[0,-1],[0,1]];
        for (let i = 0; i < dirs.length; i++) {
          let nr = r + dirs[i][0], nc = c + dirs[i][1];
          while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
            const to = (nr << 3) + nc;
            const tp = board[to];
            if (!tp) moves.push({ from: sq, to });
            else {
              if (sideOf(tp) === opp) moves.push({ from: sq, to, cap: tp });
              break;
            }
            nr += dirs[i][0]; nc += dirs[i][1];
          }
        }
      } else if (type === 'K') {
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            if (!dr && !dc) continue;
            const nr = r + dr, nc = c + dc;
            if (nr < 0 || nr > 7 || nc < 0 || nc > 7) continue;
            const to = (nr << 3) + nc;
            if (!board[to] || sideOf(board[to]) === opp) moves.push({ from: sq, to, cap: board[to] || null });
          }
        }
        // Castling
        if (isW && sq === 60) {
          if (castling.K && !board[61] && !board[62] && board[63] === 'R'
            && !isAttacked(board, 60, 'b') && !isAttacked(board, 61, 'b') && !isAttacked(board, 62, 'b')) {
            moves.push({ from: 60, to: 62, castle: 'K' });
          }
          if (castling.Q && !board[59] && !board[58] && !board[57] && board[56] === 'R'
            && !isAttacked(board, 60, 'b') && !isAttacked(board, 59, 'b') && !isAttacked(board, 58, 'b')) {
            moves.push({ from: 60, to: 58, castle: 'Q' });
          }
        } else if (!isW && sq === 4) {
          if (castling.k && !board[5] && !board[6] && board[7] === 'r'
            && !isAttacked(board, 4, 'w') && !isAttacked(board, 5, 'w') && !isAttacked(board, 6, 'w')) {
            moves.push({ from: 4, to: 6, castle: 'k' });
          }
          if (castling.q && !board[3] && !board[2] && !board[1] && board[0] === 'r'
            && !isAttacked(board, 4, 'w') && !isAttacked(board, 3, 'w') && !isAttacked(board, 2, 'w')) {
            moves.push({ from: 4, to: 2, castle: 'q' });
          }
        }
      }
    }
    return moves;
  }

  function applyMoveFast(st, m) {
    const b = st.board.slice();
    const p = b[m.from];
    b[m.from] = null;
    b[m.to] = m.promo || p;

    if (m.ep) {
      const capSq = (m.from & ~7) + (m.to & 7);
      b[capSq] = null;
    } else if (m.castle) {
      if (m.castle === 'K') { b[61] = b[63]; b[63] = null; }
      else if (m.castle === 'Q') { b[59] = b[56]; b[56] = null; }
      else if (m.castle === 'k') { b[5] = b[7]; b[7] = null; }
      else if (m.castle === 'q') { b[3] = b[0]; b[0] = null; }
    }

    const castling = {
      K: st.castling.K && m.from !== 60 && m.from !== 63 && m.to !== 63,
      Q: st.castling.Q && m.from !== 60 && m.from !== 56 && m.to !== 56,
      k: st.castling.k && m.from !== 4 && m.from !== 7 && m.to !== 7,
      q: st.castling.q && m.from !== 4 && m.from !== 0 && m.to !== 0,
    };

    const ep = m.dbl ? ((m.from + m.to) >> 1) : -1;
    const isPawnOrCap = p.toUpperCase() === 'P' || !!m.cap;
    return {
      board: b,
      turn: oppSide(st.turn),
      castling,
      ep,
      halfmove: isPawnOrCap ? 0 : st.halfmove + 1,
      fullmove: st.turn === 'b' ? st.fullmove + 1 : st.fullmove,
    };
  }

  function legalMoves(st) {
    const pm = pseudoMoves(st);
    const out = [];
    for (let i = 0; i < pm.length; i++) {
      const nxt = applyMoveFast(st, pm[i]);
      if (!inCheck(nxt.board, st.turn)) out.push(pm[i]);
    }
    return out;
  }

  function moveLabel(st, m) {
    if (m.castle === 'K' || m.castle === 'k') return 'O-O';
    if (m.castle === 'Q' || m.castle === 'q') return 'O-O-O';
    const p = st.board[m.from];
    const t = p.toUpperCase();
    const prefix = t === 'P' ? (m.cap ? FILES[m.from & 7] : '') : t;
    const cap = m.cap ? 'x' : '';
    const promo = m.promo ? '=' + m.promo.toUpperCase() : '';
    return prefix + cap + sqName(m.to) + promo;
  }

  function makeMove(st, m) {
    const nxt = applyMoveFast(st, m);
    const label = moveLabel(st, m);
    const key = posKey(nxt);
    const seen = Object.assign({}, st.seen);
    seen[key] = (seen[key] || 0) + 1;
    nxt.seen = seen;
    nxt.lastMove = { from: m.from, to: m.to, label, cap: m.cap || null };
    nxt.moves = st.moves.concat([nxt.lastMove]);
    return nxt;
  }

  function isInsufficientMaterial(board) {
    const minors = [];
    for (let i = 0; i < 64; i++) {
      const p = board[i];
      if (!p) continue;
      const t = p.toUpperCase();
      if (t === 'P' || t === 'R' || t === 'Q') return false;
      if (t === 'N' || t === 'B') minors.push({ t, sq: i });
    }
    if (minors.length <= 1) return true;
    if (minors.length === 2 && minors[0].t === 'B' && minors[1].t === 'B') {
      const c0 = ((minors[0].sq >> 3) + (minors[0].sq & 7)) & 1;
      const c1 = ((minors[1].sq >> 3) + (minors[1].sq & 7)) & 1;
      return c0 === c1;
    }
    return false;
  }

  function getStatus(st) {
    const lm = legalMoves(st);
    const chk = inCheck(st.board, st.turn);
    if (lm.length === 0) {
      if (chk) return { over: true, type: 'checkmate', winner: oppSide(st.turn), inCheck: true, legal: lm };
      return { over: true, type: 'stalemate', winner: null, inCheck: false, legal: lm };
    }
    if (st.halfmove >= 100) return { over: true, type: 'fifty', winner: null, inCheck: chk, legal: lm };
    const k = posKey(st);
    if ((st.seen[k] || 0) >= 3) return { over: true, type: 'repetition', winner: null, inCheck: chk, legal: lm };
    if (isInsufficientMaterial(st.board)) return { over: true, type: 'insufficient', winner: null, inCheck: chk, legal: lm };
    return { over: false, inCheck: chk, legal: lm };
  }

  // --- Pure-JS Alpha-Beta AI ---
  function evaluate(board, side) {
    let score = 0;
    for (let sq = 0; sq < 64; sq++) {
      const p = board[sq];
      if (!p) continue;
      const isW = p === p.toUpperCase();
      const t = p.toUpperCase();
      const r = sq >> 3, c = sq & 7;
      const pstIdx = isW ? sq : ((7 - r) << 3) + c;
      const val = VAL[t] + PST[t][pstIdx];
      score += isW ? val : -val;
    }
    return side === 'w' ? score : -score;
  }

  function orderMoves(st, moves) {
    return moves.slice().sort((a, b) => {
      const sa = (a.cap ? VAL[a.cap.toUpperCase()] * 10 - VAL[st.board[a.from].toUpperCase()] : 0) + (a.promo ? 800 : 0);
      const sb = (b.cap ? VAL[b.cap.toUpperCase()] * 10 - VAL[st.board[b.from].toUpperCase()] : 0) + (b.promo ? 800 : 0);
      return sb - sa;
    });
  }

  function quiesce(st, alpha, beta, qDepth) {
    const stand = evaluate(st.board, st.turn);
    if (stand >= beta) return beta;
    if (stand > alpha) alpha = stand;
    if (qDepth <= 0) return alpha;

    const caps = orderMoves(st, legalMoves(st).filter((m) => m.cap || m.promo));
    for (let i = 0; i < caps.length; i++) {
      const nxt = applyMoveFast(st, caps[i]);
      const score = -quiesce(nxt, -beta, -alpha, qDepth - 1);
      if (score >= beta) return beta;
      if (score > alpha) alpha = score;
    }
    return alpha;
  }

  function negamax(st, depth, alpha, beta, ply) {
    const moves = legalMoves(st);
    if (moves.length === 0) {
      return inCheck(st.board, st.turn) ? (-100000 + ply) : 0;
    }
    if (depth <= 0) return quiesce(st, alpha, beta, 2);

    const ordered = orderMoves(st, moves);
    for (let i = 0; i < ordered.length; i++) {
      const nxt = applyMoveFast(st, ordered[i]);
      const score = -negamax(nxt, depth - 1, -beta, -alpha, ply + 1);
      if (score >= beta) return beta;
      if (score > alpha) alpha = score;
    }
    return alpha;
  }

  function chooseMove(st, diff = 'medium') {
    const moves = orderMoves(st, legalMoves(st));
    if (!moves.length) return null;
    if (moves.length === 1) return moves[0];

    const depth = diff === 'easy' ? 1 : diff === 'hard' ? 3 : 2;
    const scored = [];
    let bestScore = -Infinity;

    for (let i = 0; i < moves.length; i++) {
      const nxt = applyMoveFast(st, moves[i]);
      const score = -negamax(nxt, depth - 1, -1000000, 1000000, 1);
      scored.push({ move: moves[i], score });
      if (score > bestScore) bestScore = score;
    }

    scored.sort((a, b) => b.score - a.score);
    if (diff === 'easy') {
      const pool = scored.slice(0, Math.min(3, scored.length));
      return pool[Math.floor(Math.random() * pool.length)].move;
    }
    const top = scored.filter((x) => x.score >= bestScore - (diff === 'medium' ? 12 : 3));
    return top[Math.floor(Math.random() * top.length)].move;
  }

  // --- SVG Piece Art (uniform crisp rendering on every OS) ---
  function pieceSvg(piece) {
    if (!piece) return '';
    const isW = piece === piece.toUpperCase();
    const fill = isW ? '#F8FAFC' : '#1E2430';
    const stroke = isW ? '#0F172A' : '#E2E8F0';
    const detail = isW ? '#334155' : '#94A3B8';
    const t = piece.toUpperCase();
    let shapes = '';
    if (t === 'P') {
      shapes = `<circle cx="22.5" cy="14" r="5" fill="${fill}" stroke="${stroke}" stroke-width="2"/>
        <path d="M16 33c1.5-5 3.5-8 6.5-8s5 3 6.5 8H16z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>
        <rect x="13" y="33" width="19" height="4" rx="1.5" fill="${fill}" stroke="${stroke}" stroke-width="2"/>`;
    } else if (t === 'R') {
      shapes = `<path d="M12 10h4v4h4v-4h5v4h4v-4h4v8l-3 3v12H15V21l-3-3v-8z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>
        <rect x="12" y="33" width="21" height="4" rx="1.5" fill="${fill}" stroke="${stroke}" stroke-width="2"/>
        <path d="M16 20h13" stroke="${detail}" stroke-width="1.5"/>`;
    } else if (t === 'N') {
      shapes = `<path d="M14 33c0-6 3-9 6-12-2.5 0-5 1-7 2-1-4 1.5-9 6-12 1-2 2-3 4-3 1 1 1.5 2 1.5 3 4 1.5 7 6 7 12v10H14z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>
        <circle cx="19" cy="16" r="1.3" fill="${stroke}"/>
        <rect x="12" y="33" width="21" height="4" rx="1.5" fill="${fill}" stroke="${stroke}" stroke-width="2"/>`;
    } else if (t === 'B') {
      shapes = `<circle cx="22.5" cy="9" r="2.3" fill="${fill}" stroke="${stroke}" stroke-width="1.8"/>
        <path d="M15 32c0-7 2.5-15 7.5-19 5 4 7.5 12 7.5 19H15z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>
        <path d="M19 20l7-5M19 26h7" stroke="${detail}" stroke-width="1.6" stroke-linecap="round"/>
        <rect x="12" y="33" width="21" height="4" rx="1.5" fill="${fill}" stroke="${stroke}" stroke-width="2"/>`;
    } else if (t === 'Q') {
      shapes = `<circle cx="11" cy="14" r="2" fill="${fill}" stroke="${stroke}" stroke-width="1.6"/>
        <circle cx="17" cy="10" r="2" fill="${fill}" stroke="${stroke}" stroke-width="1.6"/>
        <circle cx="22.5" cy="8.5" r="2" fill="${fill}" stroke="${stroke}" stroke-width="1.6"/>
        <circle cx="28" cy="10" r="2" fill="${fill}" stroke="${stroke}" stroke-width="1.6"/>
        <circle cx="34" cy="14" r="2" fill="${fill}" stroke="${stroke}" stroke-width="1.6"/>
        <path d="M12 16l4 11 1-14 5.5 12L28 13l1 14 4-11-2 17H14l-2-17z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>
        <rect x="12" y="33" width="21" height="4" rx="1.5" fill="${fill}" stroke="${stroke}" stroke-width="2"/>`;
    } else if (t === 'K') {
      shapes = `<path d="M22.5 6v7M19 9.5h7" stroke="${stroke}" stroke-width="2.2" stroke-linecap="round"/>
        <path d="M14 23c0-5 3.5-8 8.5-8s8.5 3 8.5 8l-2.5 10h-12L14 23z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>
        <path d="M16 28h13" stroke="${detail}" stroke-width="1.6"/>
        <rect x="12" y="33" width="21" height="4" rx="1.5" fill="${fill}" stroke="${stroke}" stroke-width="2"/>`;
    }
    return `<svg class="ch-svg" viewBox="0 0 45 45" aria-hidden="true">${shapes}</svg>`;
  }

  window.ChessEngine = {
    createInitialState,
    legalMoves,
    makeMove,
    inCheck,
    getStatus,
    chooseMove,
    evaluate,
    VAL,
  };

  const game = {
    id: 'chess',
    name: 'Satranç',
    desc: 'Yapay Zekâya karşı 3 zorlukta oyna ya da arkadaşınla aynı cihazdan / online maç yap.',
    colors: ['#C7FF4D', '#38BDF8'],

    start(app) {
      Duel.boardSetup(app, game, {
        rules: `
          <b>Kurallar:</b>
          <ul>
            <li>Tam FIDE kuralları geçerlidir: rok, geçerken alma (en passant) ve piyon terfisi dahil.</li>
            <li><b>Yapay Zekâ</b> ve <b>Online Oda</b> maçları üye profiline ve kazanma oranı sıralamasına kaydedilir.</li>
            <li><b>Aynı Cihaz</b> modunda iki kişi sırayla oynar; sıralamaya dahil edilmez.</li>
          </ul>`,
        sideLabel: 'Tarafın',
        sides: [['white', 'Beyaz (Başlar)'], ['random', 'Rastgele'], ['black', 'Siyah']],
        p1Label: 'Beyaz (1. Oyuncu)',
        p2Label: 'Siyah (2. Oyuncu)',
      }, (cfg) => launch(app, cfg));
    },
  };

  function launch(app, cfg) {
    let state = createInitialState();
    let history = [state];
    let selected = -1;
    let flipped = cfg.humanSeat === 1;
    let over = false;
    let aiTimer = null;
    let promoPending = null;
    let cleanupRoom = () => {};

    const isOnline = cfg.mode === 'online';
    const isAI = cfg.mode === 'ai';

    const el = app.render(`
      ${app.header('Satranç', () => { cleanupRoom(); app.confirm('Maçtan çıkılsın mı?', () => app.home()); })}
      <div class="content ch-wrap">
        <div class="ch-players">
          <div class="ch-player" id="ch-p0">
            <span class="ch-swatch w"></span>
            <div class="ch-pmeta"><b id="ch-n0">${U.esc(cfg.names[0])}</b><small id="ch-c0"></small></div>
            <span class="ch-turn-tag" id="ch-t0">Sıra</span>
          </div>
          <div class="ch-player" id="ch-p1">
            <span class="ch-swatch b"></span>
            <div class="ch-pmeta"><b id="ch-n1">${U.esc(cfg.names[1])}</b><small id="ch-c1"></small></div>
            <span class="ch-turn-tag" id="ch-t1">Sıra</span>
          </div>
        </div>

        <div class="ch-status" id="ch-status">Beyaz hamlesini yapıyor…</div>

        <div class="ch-board-frame">
          <div class="ch-board" id="ch-board"></div>
        </div>

        <div class="ch-controls">
          <button type="button" class="btn ghost small" id="ch-flip">${Icons.svg('reload', 14)} Tahtayı Çevir</button>
          ${!isOnline ? `<button type="button" class="btn ghost small" id="ch-undo">${Icons.svg('back', 14)} Geri Al</button>` : ''}
          <button type="button" class="btn danger small" id="ch-resign">Terk Et</button>
        </div>

        <div class="ch-moves" id="ch-moves"></div>
      </div>
      <div class="modal" id="ch-promo" style="display:none">
        <div class="modal-box">
          <p>Terfi seçin</p>
          <div class="ch-promo-grid" id="ch-promo-grid"></div>
        </div>
      </div>
    `);

    const boardEl = el.querySelector('#ch-board');
    const statusEl = el.querySelector('#ch-status');
    const movesEl = el.querySelector('#ch-moves');
    const undoBtn = el.querySelector('#ch-undo');
    const promoModal = el.querySelector('#ch-promo');
    const promoGrid = el.querySelector('#ch-promo-grid');

    function canLocalAct() {
      if (over || promoPending) return false;
      const turnSeat = state.turn === 'w' ? 0 : 1;
      if (isOnline) return turnSeat === cfg.seat;
      if (isAI) return turnSeat === cfg.humanSeat;
      return true;
    }

    function finishMatch(outcomeForHuman, title, detail) {
      if (over) return;
      over = true;
      clearTimeout(aiTimer);
      cleanupRoom();
      const totalMoves = Math.ceil(state.moves.length / 2);
      setTimeout(() => {
        Duel.boardResult(app, {
          gameId: 'chess',
          mode: cfg.mode,
          outcome: outcomeForHuman,
          title,
          detail,
          stats: [
            ['Mod', isAI ? 'Yapay Zekâ' : isOnline ? 'Online Oda' : 'Aynı Cihaz'],
            ['Hamle', String(totalMoves)],
            ['Sonuç', outcomeForHuman === 'draw' ? 'Berabere' : title],
          ],
          onReplay: () => game.start(app),
        });
      }, 650);
    }

    function computeCaptured() {
      const start = { P: 8, N: 2, B: 2, R: 2, Q: 1, p: 8, n: 2, b: 2, r: 2, q: 1 };
      state.board.forEach((p) => { if (p && start[p]) start[p]--; });
      let wMat = 0, bMat = 0;
      const wCap = [], bCap = [];
      ['Q', 'R', 'B', 'N', 'P'].forEach((t) => {
        for (let i = 0; i < start[t.toLowerCase()]; i++) { wCap.push(t.toLowerCase()); wMat += VAL[t]; }
        for (let i = 0; i < start[t]; i++) { bCap.push(t); bMat += VAL[t]; }
      });
      return { wMat, bMat, diffW: Math.floor((wMat - bMat) / 100), diffB: Math.floor((bMat - wMat) / 100), wCapCount: wCap.length, bCapCount: bCap.length };
    }

    function renderBoard() {
      const st = getStatus(state);
      const turnSeat = state.turn === 'w' ? 0 : 1;
      const kingSq = findKing(state.board, state.turn);
      const legalForSel = selected >= 0 ? st.legal.filter((m) => m.from === selected) : [];
      const legalTargets = new Map();
      legalForSel.forEach((m) => {
        if (!legalTargets.has(m.to)) legalTargets.set(m.to, m);
      });

      const caps = computeCaptured();
      el.querySelector('#ch-p0').classList.toggle('active', !st.over && turnSeat === 0);
      el.querySelector('#ch-p1').classList.toggle('active', !st.over && turnSeat === 1);
      el.querySelector('#ch-c0').textContent = caps.diffW > 0 ? `+${caps.diffW} taş` : `${caps.wCapCount} alınan`;
      el.querySelector('#ch-c1').textContent = caps.diffB > 0 ? `+${caps.diffB} taş` : `${caps.bCapCount} alınan`;

      if (st.over) {
        if (st.type === 'checkmate') {
          const wName = cfg.names[st.winner === 'w' ? 0 : 1];
          statusEl.textContent = `Şah Mat · ${wName} kazandı`;
          const humanOutcome = isAI
            ? (st.winner === (cfg.humanSeat === 0 ? 'w' : 'b') ? 'win' : 'loss')
            : isOnline
              ? (st.winner === (cfg.seat === 0 ? 'w' : 'b') ? 'win' : 'loss')
              : 'win';
          finishMatch(humanOutcome, `${wName} kazandı`, 'Şah Mat');
        } else {
          const drawLabel = st.type === 'stalemate' ? 'Pat' : st.type === 'repetition' ? '3 Kez Tekrar' : st.type === 'fifty' ? '50 Hamle Kuralı' : 'Yetersiz Materyal';
          statusEl.textContent = `Berabere · ${drawLabel}`;
          finishMatch('draw', 'Berabere bitti', drawLabel);
        }
      } else if (isAI && turnSeat !== cfg.humanSeat) {
        statusEl.textContent = st.inCheck ? 'Şah! Yapay Zekâ düşünüyor…' : 'Yapay Zekâ düşünüyor…';
      } else {
        const who = cfg.names[turnSeat];
        statusEl.textContent = st.inCheck ? `Şah! Sıra ${who}` : `Sıra ${who} (${state.turn === 'w' ? 'Beyaz' : 'Siyah'})`;
      }

      if (undoBtn) {
        undoBtn.disabled = over || history.length <= (isAI && cfg.humanSeat === 1 ? 2 : 1) || (isAI && turnSeat !== cfg.humanSeat);
      }

      const html = [];
      for (let vr = 0; vr < 8; vr++) {
        for (let vc = 0; vc < 8; vc++) {
          const r = flipped ? 7 - vr : vr;
          const c = flipped ? 7 - vc : vc;
          const sq = (r << 3) + c;
          const isDark = (r + c) % 2 === 1;
          const p = state.board[sq];
          const isSel = sq === selected;
          const isLast = state.lastMove && (state.lastMove.from === sq || state.lastMove.to === sq);
          const isChk = st.inCheck && sq === kingSq;
          const leg = legalTargets.get(sq);

          const rankLbl = vc === 0 ? `<span class="ch-coord rank">${8 - r}</span>` : '';
          const fileLbl = vr === 7 ? `<span class="ch-coord file">${FILES[c]}</span>` : '';
          const hint = leg ? (leg.cap ? '<span class="ch-cap-ring"></span>' : '<span class="ch-dot"></span>') : '';

          html.push(`<button type="button" class="ch-sq ${isDark ? 'dark' : 'light'}${isSel ? ' sel' : ''}${isLast ? ' last' : ''}${isChk ? ' in-check' : ''}" data-sq="${sq}" aria-label="${sqName(sq)}">${rankLbl}${fileLbl}${hint}${pieceSvg(p)}</button>`);
        }
      }
      boardEl.innerHTML = html.join('');

      const pairs = [];
      for (let i = 0; i < state.moves.length; i += 2) {
        const num = (i >> 1) + 1;
        const m1 = state.moves[i].label;
        const m2 = state.moves[i + 1] ? state.moves[i + 1].label : '';
        pairs.push(`<span class="ch-mv"><b>${num}.</b> ${U.esc(m1)}${m2 ? ` ${U.esc(m2)}` : ''}</span>`);
      }
      movesEl.innerHTML = pairs.length ? pairs.join('') : '<span class="muted small">Hamleler burada listelenir.</span>';
      movesEl.scrollTop = movesEl.scrollHeight;
    }

    function executeMove(move, broadcast = true) {
      state = makeMove(state, move);
      history.push(state);
      selected = -1;
      move.cap ? Sound.correct() : Sound.click();
      renderBoard();

      if (broadcast && isOnline && cfg.room) {
        cfg.room.send({ type: 'move', from: move.from, to: move.to, promo: move.promo || null });
      }

      if (!over && isAI && (state.turn === 'w' ? 0 : 1) !== cfg.humanSeat) {
        aiTimer = setTimeout(() => {
          if (over) return;
          const aiMove = chooseMove(state, cfg.diff);
          if (aiMove) executeMove(aiMove, false);
        }, 280);
      }
    }

    function askPromotion(variants, onPick) {
      promoPending = true;
      promoGrid.innerHTML = variants.map((m) =>
        `<button type="button" class="ch-promo-btn" data-pr="${m.promo}">${pieceSvg(m.promo)}</button>`
      ).join('');
      promoModal.style.display = '';
      promoGrid.querySelectorAll('[data-pr]').forEach((b) => b.addEventListener('click', () => {
        const chosen = variants.find((m) => m.promo === b.dataset.pr) || variants[0];
        promoModal.style.display = 'none';
        promoPending = null;
        onPick(chosen);
      }));
    }

    boardEl.addEventListener('click', (e) => {
      const btn = e.target.closest('.ch-sq');
      if (!btn || !canLocalAct()) return;
      const sq = Number(btn.dataset.sq);
      const p = state.board[sq];

      if (selected >= 0) {
        const st = getStatus(state);
        const matching = st.legal.filter((m) => m.from === selected && m.to === sq);
        if (matching.length === 1) {
          executeMove(matching[0]);
          return;
        }
        if (matching.length > 1) {
          askPromotion(matching, (chosen) => executeMove(chosen));
          return;
        }
      }

      if (p && sideOf(p) === state.turn) {
        selected = selected === sq ? -1 : sq;
        Sound.click();
        renderBoard();
      } else if (selected >= 0) {
        selected = -1;
        renderBoard();
      }
    });

    el.querySelector('#ch-flip').addEventListener('click', () => {
      Sound.click();
      flipped = !flipped;
      renderBoard();
    });

    if (undoBtn) {
      undoBtn.addEventListener('click', () => {
        if (over) return;
        const steps = isAI ? 2 : 1;
        if (history.length <= steps) return;
        Sound.click();
        history = history.slice(0, history.length - steps);
        state = history[history.length - 1];
        selected = -1;
        renderBoard();
      });
    }

    el.querySelector('#ch-resign').addEventListener('click', () => {
      if (over) return;
      app.confirm('Maçı terk etmek istediğine emin misin?', () => {
        if (isOnline && cfg.room) cfg.room.send({ type: 'resign', seat: cfg.seat });
        const turnSeat = state.turn === 'w' ? 0 : 1;
        const loserSeat = isAI ? cfg.humanSeat : isOnline ? cfg.seat : turnSeat;
        const winnerName = cfg.names[1 - loserSeat];
        const outcome = (isAI || isOnline) ? 'loss' : 'win';
        finishMatch(outcome, `${winnerName} kazandı`, 'Rakip terk etti');
      });
    });

    if (isOnline && cfg.room) {
      const offAction = cfg.room.on('action', ({ seat, action }) => {
        if (seat === cfg.seat || !action || over) return;
        if (action.type === 'move') {
          const leg = legalMoves(state);
          const mv = leg.find((m) => m.from === action.from && m.to === action.to && (m.promo || null) === (action.promo || null));
          if (mv) executeMove(mv, false);
        } else if (action.type === 'resign') {
          finishMatch('win', `${cfg.names[cfg.seat]} kazandı`, 'Rakip terk etti');
        }
      });
      const offErr = cfg.room.on('error', () => {
        if (!over) app.toast('Bağlantı yenileniyor…', 2000);
      });
      cleanupRoom = () => {
        offAction();
        offErr();
        cfg.room.close();
      };
    }

    app.setCleanup(() => {
      clearTimeout(aiTimer);
      cleanupRoom();
    });

    renderBoard();

    // If AI starts as White (human picked Black)
    if (isAI && cfg.humanSeat === 1) {
      aiTimer = setTimeout(() => {
        if (over) return;
        const aiMove = chooseMove(state, cfg.diff);
        if (aiMove) executeMove(aiMove, false);
      }, 400);
    }
  }

  App.register(game);
})();
