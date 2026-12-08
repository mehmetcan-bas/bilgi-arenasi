/* SUDOKU: Klasik 9x9, Mini 6x6, Çapraz (X) 9x9, Killer 6x6 ve Mathdoku */
(function () {
  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function popcount(x) {
    let c = 0;
    while (x) { x &= x - 1; c++; }
    return c;
  }

  function neighbors(idx, n) {
    const r = Math.floor(idx / n), c = idx % n, out = [];
    if (r > 0) out.push(idx - n);
    if (r + 1 < n) out.push(idx + n);
    if (c > 0) out.push(idx - 1);
    if (c + 1 < n) out.push(idx + 1);
    return out;
  }

  /* ==================== SUDOKU (Klasik / Mini / Çapraz X) ==================== */
  function countSudokuSolutions(grid, n, boxR, boxC, isX, limit = 2) {
    const total = n * n;
    const boxesPerRow = n / boxC;
    const allMask = ((1 << n) - 1) << 1;
    const work = grid.slice();
    const rowMask = new Int32Array(n);
    const colMask = new Int32Array(n);
    const boxMask = new Int32Array(n);
    let d1Mask = 0, d2Mask = 0;

    for (let idx = 0; idx < total; idx++) {
      const v = work[idx];
      if (!v) continue;
      const bit = 1 << v;
      const r = Math.floor(idx / n), c = idx % n;
      const b = Math.floor(r / boxR) * boxesPerRow + Math.floor(c / boxC);
      if ((rowMask[r] & bit) || (colMask[c] & bit) || (boxMask[b] & bit)) return 0;
      rowMask[r] |= bit;
      colMask[c] |= bit;
      boxMask[b] |= bit;
      if (isX) {
        if (r === c) { if (d1Mask & bit) return 0; d1Mask |= bit; }
        if (r + c === n - 1) { if (d2Mask & bit) return 0; d2Mask |= bit; }
      }
    }

    let solutions = 0;
    function solve() {
      let bestIdx = -1, bestCand = 0, bestCnt = n + 1;
      for (let idx = 0; idx < total; idx++) {
        if (work[idx] !== 0) continue;
        const r = Math.floor(idx / n), c = idx % n;
        const b = Math.floor(r / boxR) * boxesPerRow + Math.floor(c / boxC);
        let used = rowMask[r] | colMask[c] | boxMask[b];
        if (isX) {
          if (r === c) used |= d1Mask;
          if (r + c === n - 1) used |= d2Mask;
        }
        const cand = allMask & ~used;
        const cnt = popcount(cand);
        if (cnt === 0) return;
        if (cnt < bestCnt) {
          bestCnt = cnt; bestCand = cand; bestIdx = idx;
          if (cnt === 1) break;
        }
      }
      if (bestIdx === -1) { solutions++; return; }

      const r = Math.floor(bestIdx / n), c = bestIdx % n;
      const b = Math.floor(r / boxR) * boxesPerRow + Math.floor(c / boxC);
      const onD1 = isX && r === c, onD2 = isX && r + c === n - 1;
      let m = bestCand;
      while (m) {
        const bit = m & -m;
        m ^= bit;
        const d = Math.clz32(bit) ^ 31;
        work[bestIdx] = d;
        rowMask[r] |= bit; colMask[c] |= bit; boxMask[b] |= bit;
        if (onD1) d1Mask |= bit;
        if (onD2) d2Mask |= bit;
        solve();
        work[bestIdx] = 0;
        rowMask[r] &= ~bit; colMask[c] &= ~bit; boxMask[b] &= ~bit;
        if (onD1) d1Mask &= ~bit;
        if (onD2) d2Mask &= ~bit;
        if (solutions >= limit) return;
      }
    }
    solve();
    return solutions;
  }

  function makeFullSudoku(n, boxR, boxC, isX) {
    const total = n * n;
    const boxesPerRow = n / boxC;
    const allMask = ((1 << n) - 1) << 1;
    const grid = new Array(total).fill(0);
    const rowMask = new Int32Array(n);
    const colMask = new Int32Array(n);
    const boxMask = new Int32Array(n);
    let d1Mask = 0, d2Mask = 0;

    function fill() {
      let bestIdx = -1, bestCand = 0, bestCnt = n + 1;
      for (let idx = 0; idx < total; idx++) {
        if (grid[idx] !== 0) continue;
        const r = Math.floor(idx / n), c = idx % n;
        const b = Math.floor(r / boxR) * boxesPerRow + Math.floor(c / boxC);
        let used = rowMask[r] | colMask[c] | boxMask[b];
        if (isX) {
          if (r === c) used |= d1Mask;
          if (r + c === n - 1) used |= d2Mask;
        }
        const cand = allMask & ~used;
        const cnt = popcount(cand);
        if (cnt === 0) return false;
        if (cnt < bestCnt) {
          bestCnt = cnt; bestCand = cand; bestIdx = idx;
          if (cnt === 1) break;
        }
      }
      if (bestIdx === -1) return true;

      const r = Math.floor(bestIdx / n), c = bestIdx % n;
      const b = Math.floor(r / boxR) * boxesPerRow + Math.floor(c / boxC);
      const onD1 = isX && r === c, onD2 = isX && r + c === n - 1;
      const choices = [];
      let m = bestCand;
      while (m) {
        const bit = m & -m;
        m ^= bit;
        choices.push(Math.clz32(bit) ^ 31);
      }
      for (const d of shuffle(choices)) {
        const bit = 1 << d;
        grid[bestIdx] = d;
        rowMask[r] |= bit; colMask[c] |= bit; boxMask[b] |= bit;
        if (onD1) d1Mask |= bit;
        if (onD2) d2Mask |= bit;
        if (fill()) return true;
        grid[bestIdx] = 0;
        rowMask[r] &= ~bit; colMask[c] &= ~bit; boxMask[b] &= ~bit;
        if (onD1) d1Mask &= ~bit;
        if (onD2) d2Mask &= ~bit;
      }
      return false;
    }

    fill();
    return grid;
  }

  function generateSudoku({ n, boxR, boxC, isX = false, givens }) {
    const solution = makeFullSudoku(n, boxR, boxC, isX);
    const puzzle = solution.slice();
    let count = n * n;
    for (const idx of shuffle([...Array(n * n).keys()])) {
      if (count <= givens) break;
      const saved = puzzle[idx];
      puzzle[idx] = 0;
      if (countSudokuSolutions(puzzle, n, boxR, boxC, isX, 2) === 1) {
        count--;
      } else {
        puzzle[idx] = saved;
      }
    }
    return { n, boxR, boxC, isX, puzzle, solution, cages: null };
  }

  /* ==================== KILLER SUDOKU (6x6, 2x3 kutulu + toplam kafesi) ==================== */
  function countKillerSolutions(n, boxR, boxC, cages, givensGrid, limit = 2) {
    const total = n * n;
    const boxesPerRow = n / boxC;
    const grid = givensGrid ? givensGrid.slice() : new Array(total).fill(0);
    const rowMask = new Int32Array(n);
    const colMask = new Int32Array(n);
    const boxMask = new Int32Array(n);
    const cageMask = new Int32Array(cages.length);
    const cellCage = new Int32Array(total);

    cages.forEach((cg, cid) => cg.cells.forEach((idx) => { cellCage[idx] = cid; }));
    for (let idx = 0; idx < total; idx++) {
      const v = grid[idx];
      if (!v) continue;
      const bit = 1 << v;
      const r = Math.floor(idx / n), c = idx % n;
      const b = Math.floor(r / boxR) * boxesPerRow + Math.floor(c / boxC);
      const cid = cellCage[idx];
      if ((rowMask[r] & bit) || (colMask[c] & bit) || (boxMask[b] & bit) || (cageMask[cid] & bit)) return 0;
      rowMask[r] |= bit; colMask[c] |= bit; boxMask[b] |= bit; cageMask[cid] |= bit;
    }

    const sortedCages = cages.slice().sort((a, b) => a.cells.length - b.cells.length);
    const order = [];
    for (const cg of sortedCages) {
      for (const idx of cg.cells) { if (grid[idx] === 0) order.push(idx); }
    }

    let solutions = 0;
    function cageOk(cg) {
      let rem = 0, sum = 0;
      for (let i = 0; i < cg.cells.length; i++) {
        const v = grid[cg.cells[i]];
        if (v) sum += v; else rem++;
      }
      if (rem === 0) return sum === cg.target;
      return sum + rem <= cg.target && sum + rem * n >= cg.target;
    }

    function solve(pos) {
      if (pos === order.length) { solutions++; return; }
      const idx = order[pos];
      const r = Math.floor(idx / n), c = idx % n;
      const b = Math.floor(r / boxR) * boxesPerRow + Math.floor(c / boxC);
      const cid = cellCage[idx];
      const used = rowMask[r] | colMask[c] | boxMask[b] | cageMask[cid];

      for (let d = 1; d <= n; d++) {
        const bit = 1 << d;
        if (used & bit) continue;
        grid[idx] = d;
        if (cageOk(cages[cid])) {
          rowMask[r] |= bit; colMask[c] |= bit; boxMask[b] |= bit; cageMask[cid] |= bit;
          solve(pos + 1);
          rowMask[r] &= ~bit; colMask[c] &= ~bit; boxMask[b] &= ~bit; cageMask[cid] &= ~bit;
          if (solutions >= limit) { grid[idx] = 0; return; }
        }
        grid[idx] = 0;
      }
    }
    solve(0);
    return solutions;
  }

  function generateKiller(diff = 2) {
    const n = 6, boxR = 2, boxC = 3, total = 36;
    const solution = makeFullSudoku(n, boxR, boxC, false);
    const cellCage = new Array(total).fill(-1);
    const cagesRaw = [];

    for (const seed of shuffle([...Array(total).keys()])) {
      if (cellCage[seed] !== -1) continue;
      const cid = cagesRaw.length;
      const cells = [seed];
      const vals = new Set([solution[seed]]);
      cellCage[seed] = cid;
      const targetSize = Math.random() < 0.58 ? 2 : 3;

      while (cells.length < targetSize) {
        const frontier = [];
        for (const u of cells) {
          for (const nb of neighbors(u, n)) {
            if (cellCage[nb] === -1 && !vals.has(solution[nb]) && !frontier.includes(nb)) frontier.push(nb);
          }
        }
        if (!frontier.length) break;
        const pick = frontier[Math.floor(Math.random() * frontier.length)];
        cellCage[pick] = cid;
        cells.push(pick);
        vals.add(solution[pick]);
      }
      cagesRaw.push(cells);
    }

    // Tekli kalanları komşu ikili kafese ekle (kafeste tekrar yoksa)
    for (let cid = 0; cid < cagesRaw.length; cid++) {
      if (cagesRaw[cid].length !== 1) continue;
      const u = cagesRaw[cid][0];
      for (const nb of shuffle(neighbors(u, n))) {
        const dst = cellCage[nb];
        if (dst !== cid && cagesRaw[dst].length === 2 && !cagesRaw[dst].some((x) => solution[x] === solution[u])) {
          cagesRaw[dst].push(u);
          cellCage[u] = dst;
          cagesRaw[cid] = [];
          break;
        }
      }
    }

    const cages = cagesRaw.filter((c) => c.length > 0).map((cells, id) => {
      cells.sort((a, b) => a - b);
      const sum = cells.reduce((s, idx) => s + solution[idx], 0);
      return { id, cells, op: cells.length === 1 ? '' : '+', target: sum };
    });

    const puzzle = new Array(total).fill(0);
    // Tek hücreli kafesleri önceden aç
    cages.forEach((cg) => { if (cg.cells.length === 1) puzzle[cg.cells[0]] = cg.target; });
    const seedCount = diff === 1 ? 8 : diff === 2 ? 4 : 0;
    let opened = puzzle.filter((x) => x > 0).length;
    for (const idx of shuffle([...Array(total).keys()])) {
      if (opened >= seedCount) break;
      if (puzzle[idx] === 0) { puzzle[idx] = solution[idx]; opened++; }
    }

    // Tek çözümü garanti altına al
    if (countKillerSolutions(n, boxR, boxC, cages, puzzle, 2) !== 1) {
      for (const idx of shuffle([...Array(total).keys()])) {
        if (puzzle[idx] !== 0) continue;
        puzzle[idx] = solution[idx];
        if (countKillerSolutions(n, boxR, boxC, cages, puzzle, 2) === 1) break;
      }
    }
    return { n, boxR, boxC, isX: false, puzzle, solution, cages };
  }

  /* ==================== MATHDOKU (4x4 / 5x5 / 6x6 aritmetik kafes) ==================== */
  function makeLatinSquare(n) {
    const rows = shuffle([...Array(n).keys()]);
    const cols = shuffle([...Array(n).keys()]);
    const syms = shuffle([...Array(n).keys()].map((x) => x + 1));
    const grid = new Array(n * n);
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) grid[r * n + c] = syms[(rows[r] + cols[c]) % n];
    }
    return grid;
  }

  function partitionCages(n) {
    const total = n * n;
    const maxSize = n === 4 ? 3 : 4;
    const cellCage = new Array(total).fill(-1);
    const cages = [];

    for (const seed of shuffle([...Array(total).keys()])) {
      if (cellCage[seed] !== -1) continue;
      const cid = cages.length;
      const cells = [seed];
      cellCage[seed] = cid;
      const roll = Math.random();
      let targetSize = maxSize === 3 ? (roll < 0.56 ? 2 : 3) : (roll < 0.46 ? 2 : roll < 0.85 ? 3 : 4);

      while (cells.length < targetSize) {
        const frontier = [];
        for (const u of cells) {
          for (const nb of neighbors(u, n)) {
            if (cellCage[nb] === -1 && !frontier.includes(nb)) frontier.push(nb);
          }
        }
        if (!frontier.length) break;
        const pick = frontier[Math.floor(Math.random() * frontier.length)];
        cellCage[pick] = cid;
        cells.push(pick);
      }
      cages.push(cells);
    }

    const maxSingles = n <= 5 ? 1 : 2;
    let singles = cages.filter((c) => c.length === 1).length;
    if (singles > maxSingles) {
      for (let cid = 0; cid < cages.length && singles > maxSingles; cid++) {
        if (cages[cid].length !== 1) continue;
        const u = cages[cid][0];
        const adj = shuffle(neighbors(u, n))
          .map((nb) => cellCage[nb])
          .filter((other) => other !== cid && cages[other].length > 0 && cages[other].length < maxSize);
        if (adj.length) {
          const dst = adj[0];
          cages[dst].push(u);
          cellCage[u] = dst;
          cages[cid] = [];
          singles--;
        }
      }
    }

    return cages.filter((c) => c.length > 0).map((cells, id) => {
      cells.sort((a, b) => a - b);
      return { id, cells, op: '', target: 0 };
    });
  }

  function assignOps(n, grid, cages) {
    for (const cg of cages) {
      const vals = cg.cells.map((idx) => grid[idx]);
      if (vals.length === 1) {
        cg.op = ''; cg.target = vals[0];
      } else if (vals.length === 2) {
        const hi = Math.max(vals[0], vals[1]), lo = Math.min(vals[0], vals[1]);
        const r = Math.random();
        if (hi % lo === 0 && hi / lo >= 2 && r < 0.55) { cg.op = '÷'; cg.target = hi / lo; }
        else if (r < 0.45) { cg.op = '−'; cg.target = hi - lo; }
        else if (r < 0.74) { cg.op = '+'; cg.target = hi + lo; }
        else { cg.op = '×'; cg.target = hi * lo; }
      } else {
        const sum = vals.reduce((s, v) => s + v, 0);
        const prod = vals.reduce((s, v) => s * v, 1);
        if (prod <= 120 && Math.random() < 0.45) { cg.op = '×'; cg.target = prod; }
        else { cg.op = '+'; cg.target = sum; }
      }
    }
    return cages;
  }

  function evalCageFull(cg, values) {
    if (cg.op === '') return values[0] === cg.target;
    if (cg.op === '+') return values.reduce((s, v) => s + v, 0) === cg.target;
    if (cg.op === '×') return values.reduce((s, v) => s * v, 1) === cg.target;
    if (cg.op === '−') return Math.abs(values[0] - values[1]) === cg.target;
    if (cg.op === '÷') {
      const hi = Math.max(values[0], values[1]), lo = Math.min(values[0], values[1]);
      return lo > 0 && hi % lo === 0 && hi / lo === cg.target;
    }
    return false;
  }

  function countSolutions(n, cages, limit = 2) {
    const total = n * n;
    const grid = new Array(total).fill(0);
    const rowMask = new Array(n).fill(0);
    const colMask = new Array(n).fill(0);
    const cellCage = new Array(total);
    for (const cg of cages) for (const idx of cg.cells) cellCage[idx] = cg;

    const opWeight = { '': 0, '÷': 1, '−': 2, '×': 3, '+': 4 };
    const sortedCages = cages.slice().sort((a, b) =>
      (a.cells.length - b.cells.length) || ((opWeight[a.op] ?? 5) - (opWeight[b.op] ?? 5)));
    const order = [];
    for (const cg of sortedCages) for (const idx of cg.cells) order.push(idx);

    let solutions = 0;
    function cageFeasible(cg) {
      let filled = 0, sum = 0, prod = 1, v0 = 0;
      const vals = [];
      for (let i = 0; i < cg.cells.length; i++) {
        const v = grid[cg.cells[i]];
        if (v > 0) { filled++; sum += v; prod *= v; v0 = v; vals.push(v); }
      }
      const rem = cg.cells.length - filled;
      if (rem === 0) return evalCageFull(cg, vals);
      if (cg.op === '+') return sum + rem <= cg.target && sum + rem * n >= cg.target;
      if (cg.op === '×') return cg.target % prod === 0;
      if (cg.op === '−' && filled === 1) return (v0 + cg.target <= n) || (v0 - cg.target >= 1);
      if (cg.op === '÷' && filled === 1) return (v0 * cg.target <= n) || (v0 % cg.target === 0 && v0 / cg.target >= 1);
      return true;
    }

    function solve(pos) {
      if (pos === total) { solutions++; return; }
      const idx = order[pos];
      const r = Math.floor(idx / n), c = idx % n;
      const used = rowMask[r] | colMask[c];
      const cg = cellCage[idx];
      for (let d = 1; d <= n; d++) {
        const bit = 1 << d;
        if (used & bit) continue;
        grid[idx] = d;
        if (cageFeasible(cg)) {
          rowMask[r] |= bit; colMask[c] |= bit;
          solve(pos + 1);
          rowMask[r] &= ~bit; colMask[c] &= ~bit;
          if (solutions >= limit) { grid[idx] = 0; return; }
        }
        grid[idx] = 0;
      }
    }
    solve(0);
    return solutions;
  }

  function generatePuzzle(n) {
    let best = null;
    for (let attempt = 0; attempt < 150; attempt++) {
      const grid = makeLatinSquare(n);
      const cages = assignOps(n, grid, partitionCages(n));
      if (countSolutions(n, cages, 2) === 1) return { n, cages, solution: grid };
      if (!best) best = { n, cages, solution: grid };
    }
    const { n: sz, cages, solution } = best;
    const cellCage = new Array(sz * sz);
    cages.forEach((cg, id) => { cg.id = id; cg.cells.forEach((idx) => { cellCage[idx] = id; }); });
    for (let idx = 0; idx < sz * sz; idx++) {
      const cg = cages[cellCage[idx]];
      if (cg.cells.length > 1) {
        cg.cells = cg.cells.filter((x) => x !== idx);
        cages.push({ id: cages.length, cells: [idx], op: '', target: solution[idx] });
        assignOps(sz, solution, [cg]);
        if (countSolutions(sz, cages, 2) === 1) break;
      }
    }
    return { n: sz, cages, solution };
  }

  window.MathdokuEngine = {
    generatePuzzle,
    countSolutions,
    generateSudoku,
    countSudokuSolutions,
    generateKiller,
    countKillerSolutions,
  };

  /* ==================== OYUN TANIMI VE KURAL EKRANI ==================== */
  const VARIANTS = [
    {
      id: 'classic', name: 'Klasik 9×9', sub: '1–9 · 3×3 kutu',
      rules: '<ul><li><b>9×9 Klasik Sudoku:</b> Her satırda, her sütunda ve 3×3 kalın çizgili her kutuda <b>1’den 9’a</b> rakamlar tam bir kez yer alır.</li><li>Zorluk arttıkça başlangıçta verilen ipucu sayısı azalır (Kolay 42, Orta 34, Zor 27).</li></ul>',
    },
    {
      id: 'mini', name: 'Mini 6×6', sub: '1–6 · Hızlı',
      rules: '<ul><li><b>6×6 Mini Sudoku:</b> Her satır, sütun ve 2×3 dikdörtgen kutuda <b>1’den 6’ya</b> rakamlar tekrarsız yerleştirilir.</li><li>Kısa molalar ve hızlı mantık antrenmanı için idealdir.</li></ul>',
    },
    {
      id: 'x', name: 'Çapraz (X) 9×9', sub: 'İki ana köşegen',
      rules: '<ul><li><b>Sudoku X:</b> Klasik 9×9 kurallarına ek olarak işaretli <b>iki ana köşegende</b> de 1–9 rakamları tekrar edemez.</li></ul>',
    },
    {
      id: 'killer', name: 'Killer 6×6', sub: 'Toplam kafesleri',
      rules: '<ul><li><b>Killer Sudoku:</b> Her satır, sütun ve 2×3 kutuda 1–6 tekrarsızdır.</li><li>Kesik çizgili kafeslerin sol üst köşesindeki sayı, o kafesteki rakamların <b>toplamını</b> verir; aynı kafes içinde rakam tekrar edemez.</li></ul>',
    },
    {
      id: 'mathdoku', name: 'Mathdoku', sub: '4×4 / 5×5 / 6×6',
      rules: '<ul><li><b>Mathdoku:</b> Her satır ve sütunda 1’den N’e rakamlar tekrar etmez; her kafesteki sayılar belirtilen işlemle (<b>+, −, ×, ÷</b>) hedefi vermelidir.</li><li>Kolay <b>4×4</b>, Orta <b>5×5</b>, Zor <b>6×6</b> boyutunda açılır.</li></ul>',
    },
  ];

  const DIFFS = [
    [1, 'Kolay', { classic: '42 ipucu', mini: '18 ipucu', x: '40 ipucu', killer: '8 sabit', mathdoku: '4×4' }],
    [2, 'Orta', { classic: '34 ipucu', mini: '14 ipucu', x: '33 ipucu', killer: '4 sabit', mathdoku: '5×5' }],
    [3, 'Zor', { classic: '27 ipucu', mini: '10 ipucu', x: '26 ipucu', killer: 'Saf kafes', mathdoku: '6×6' }],
  ];

  const game = {
    id: 'mathdoku',
    name: 'Sudoku',
    icon: '🔢',
    desc: 'Klasik 9×9, Mini 6×6, Çapraz (X), Killer ve Mathdoku bulmacaları.',
    colors: ['#22c55e', '#15803d'],

    start(app) {
      let variant = 'classic', diff = 2;
      const renderDiffs = () => DIFFS.map(([lv, label, subs]) =>
        `<button type="button" class="choice ${lv === diff ? 'active' : ''}" data-lv="${lv}"><span class="diff" data-l="${lv}"><i></i><i></i><i></i></span>${label}<small>${subs[variant]}</small></button>`).join('');

      const curVar = VARIANTS.find((v) => v.id === variant);
      const el = app.intro(game, `<div id="mdrules">${curVar.rules}</div>`, () => play(app, variant, diff), `
        <div class="choice-title">Sudoku Türü</div>
        <div class="choices" style="grid-template-columns:repeat(2,1fr);margin-bottom:8px">
          ${VARIANTS.map((v) => `<button type="button" class="choice ${v.id === variant ? 'active' : ''}" data-var="${v.id}">${U.esc(v.name)}<small>${U.esc(v.sub)}</small></button>`).join('')}
        </div>
        <div class="choice-title">Zorluk</div>
        <div class="choices" id="mddiffs" style="grid-template-columns:repeat(3,1fr);margin-bottom:8px">${renderDiffs()}</div>`);

      const bindDiffClicks = () => {
        el.querySelectorAll('[data-lv]').forEach((b) => b.addEventListener('click', () => {
          Sound.click();
          diff = +b.dataset.lv;
          el.querySelectorAll('[data-lv]').forEach((x) => x.classList.toggle('active', x === b));
        }));
      };
      bindDiffClicks();

      el.querySelectorAll('[data-var]').forEach((b) => b.addEventListener('click', () => {
        Sound.click();
        variant = b.dataset.var;
        el.querySelectorAll('[data-var]').forEach((x) => x.classList.toggle('active', x === b));
        const info = VARIANTS.find((v) => v.id === variant);
        el.querySelector('#mdrules').innerHTML = info.rules;
        el.querySelector('#mddiffs').innerHTML = renderDiffs();
        bindDiffClicks();
      }));
    },
  };

  function makePuzzleFor(variant, diff) {
    if (variant === 'classic') return generateSudoku({ n: 9, boxR: 3, boxC: 3, isX: false, givens: { 1: 42, 2: 34, 3: 27 }[diff] });
    if (variant === 'mini') return generateSudoku({ n: 6, boxR: 2, boxC: 3, isX: false, givens: { 1: 18, 2: 14, 3: 10 }[diff] });
    if (variant === 'x') return generateSudoku({ n: 9, boxR: 3, boxC: 3, isX: true, givens: { 1: 40, 2: 33, 3: 26 }[diff] });
    if (variant === 'killer') return generateKiller(diff);
    const sz = { 1: 4, 2: 5, 3: 6 }[diff] || 5;
    const md = generatePuzzle(sz);
    const puzzle = new Array(sz * sz).fill(0);
    md.cages.forEach((cg) => { if (cg.cells.length === 1) puzzle[cg.cells[0]] = cg.target; });
    return { n: sz, boxR: 0, boxC: 0, isX: false, puzzle, solution: md.solution, cages: md.cages };
  }

  function play(app, variant, diff) {
    const data = makePuzzleFor(variant, diff);
    const n = data.n, boxR = data.boxR || 0, boxC = data.boxC || 0, isX = !!data.isX;
    const total = n * n;
    const values = data.puzzle.slice();
    const fixed = data.puzzle.map((v) => v > 0);
    const notes = Array.from({ length: total }, () => new Set());
    const hasCages = Array.isArray(data.cages);
    const cellCage = new Array(total).fill(null);
    if (hasCages) data.cages.forEach((cg) => cg.cells.forEach((idx) => { cellCage[idx] = cg; }));

    const varInfo = VARIANTS.find((v) => v.id === variant);
    const diffName = ['', 'Kolay', 'Orta', 'Zor'][diff] || 'Orta';
    let selected = values.findIndex((v) => v === 0);
    if (selected < 0) selected = 0;
    let noteMode = false, hintsUsed = 0, elapsed = 0, finished = false;
    const history = [];
    const firstStart = Date.now();

    const boardCls = ['md-board', n === 9 ? 'board-9' : '', !hasCages ? 'no-clue' : ''].filter(Boolean).join(' ');
    const padCls = ['md-pad', n === 9 ? 'pad-9' : ''].filter(Boolean).join(' ');

    const el = app.render(`
      ${app.header(`${varInfo.name} · ${diffName}`, { right: `<span class="pill" id="mtime">00:00</span>` })}
      <div class="content">
        <div class="${boardCls}" id="mdboard" style="--n:${n}"></div>
        <div class="md-actions">
          <button class="btn ghost small md-btn" id="mdnote">${Icons.svg('pencil', 14)} Not</button>
          <button class="btn ghost small md-btn" id="mdundo">${Icons.svg('undo', 14)} Geri Al</button>
          <button class="btn ghost small md-btn" id="mdhint">${Icons.svg('hint', 14)} İpucu</button>
          <button class="btn ghost small md-btn" id="mdreset">${Icons.svg('reset', 14)} Temizle</button>
        </div>
        <div class="${padCls}" id="mdpad" style="--n:${n}">
          ${[...Array(n).keys()].map((k) => `<button class="md-num" data-d="${k + 1}">${k + 1}</button>`).join('')}
          <button class="md-num md-erase" data-d="0" aria-label="Sil">${Icons.svg('eraser', 16)}</button>
        </div>
        <div class="feedback" id="mdfb"></div>
      </div>`);

    const $ = (s) => el.querySelector(s);

    const ticker = setInterval(() => {
      if (finished) return;
      elapsed = Math.floor((Date.now() - firstStart) / 1000);
      $('#mtime').textContent = U.formatTime(elapsed);
    }, 500);

    function boxOf(idx) {
      if (!boxR || !boxC) return -1;
      const r = Math.floor(idx / n), c = idx % n;
      return Math.floor(r / boxR) * (n / boxC) + Math.floor(c / boxC);
    }

    function pushHistory() {
      history.push({ values: values.slice(), notes: notes.map((s) => new Set(s)) });
      if (history.length > 100) history.shift();
    }

    function computeStatus() {
      const dupes = new Set();
      const markGroup = (indices) => {
        const seen = {};
        for (const idx of indices) {
          const v = values[idx];
          if (!v) continue;
          if (seen[v] !== undefined) { dupes.add(idx); dupes.add(seen[v]); }
          else seen[v] = idx;
        }
      };

      for (let r = 0; r < n; r++) markGroup([...Array(n).keys()].map((c) => r * n + c));
      for (let c = 0; c < n; c++) markGroup([...Array(n).keys()].map((r) => r * n + c));

      if (boxR && boxC) {
        const boxesPerRow = n / boxC;
        for (let b = 0; b < n; b++) {
          const r0 = Math.floor(b / boxesPerRow) * boxR;
          const c0 = (b % boxesPerRow) * boxC;
          const cells = [];
          for (let dr = 0; dr < boxR; dr++) for (let dc = 0; dc < boxC; dc++) cells.push((r0 + dr) * n + (c0 + dc));
          markGroup(cells);
        }
      }

      if (isX) {
        markGroup([...Array(n).keys()].map((i) => i * n + i));
        markGroup([...Array(n).keys()].map((i) => i * n + (n - 1 - i)));
      }

      const badCages = new Set(), okCages = new Set();
      if (hasCages) {
        for (const cg of data.cages) {
          if (variant === 'killer') markGroup(cg.cells);
          const vals = cg.cells.map((idx) => values[idx]);
          if (vals.every((v) => v > 0)) {
            const hasCageDupe = variant === 'killer' && new Set(vals).size !== vals.length;
            if (!hasCageDupe && evalCageFull(cg, vals)) okCages.add(cg.id);
            else badCages.add(cg.id);
          }
        }
      }

      const allFilled = values.every((v) => v > 0);
      const solved = allFilled && dupes.size === 0 && badCages.size === 0;
      return { dupes, badCages, okCages, solved };
    }

    function renderBoard() {
      const { dupes, badCages, okCages, solved } = computeStatus();
      const selR = Math.floor(selected / n), selC = selected % n, selB = boxOf(selected);
      const selD1 = isX && selR === selC, selD2 = isX && selR + selC === n - 1;
      const selVal = values[selected];

      let html = '';
      for (let idx = 0; idx < total; idx++) {
        const r = Math.floor(idx / n), c = idx % n, b = boxOf(idx);
        const cls = ['md-cell'];

        if (variant === 'mathdoku') {
          const cg = cellCage[idx];
          if (r === 0 || cellCage[idx - n] !== cg) cls.push('bt');
          if (c === n - 1 || cellCage[idx + 1] !== cg) cls.push('br');
          if (r === n - 1 || cellCage[idx + n] !== cg) cls.push('bb');
          if (c === 0 || cellCage[idx - 1] !== cg) cls.push('bl');
        } else {
          if (r === 0 || r % boxR === 0) cls.push('bt');
          if (c === n - 1 || (c + 1) % boxC === 0) cls.push('br');
          if (r === n - 1 || (r + 1) % boxR === 0) cls.push('bb');
          if (c === 0 || c % boxC === 0) cls.push('bl');
          if (variant === 'killer') {
            const cg = cellCage[idx];
            if (r > 0 && r % boxR !== 0 && cellCage[idx - n] !== cg) cls.push('k-sep-t');
            if (c + 1 < n && (c + 1) % boxC !== 0 && cellCage[idx + 1] !== cg) cls.push('k-sep-r');
            if (r + 1 < n && (r + 1) % boxR !== 0 && cellCage[idx + n] !== cg) cls.push('k-sep-b');
            if (c > 0 && c % boxC !== 0 && cellCage[idx - 1] !== cg) cls.push('k-sep-l');
          }
        }

        if (isX && (r === c || r + c === n - 1)) cls.push('diag');

        const isPeer = r === selR || c === selC || (b >= 0 && b === selB)
          || (selD1 && r === c) || (selD2 && r + c === n - 1);
        if (idx === selected) cls.push('sel');
        else if (isPeer) cls.push('peer');
        if (selVal && values[idx] === selVal && idx !== selected) cls.push('same');

        const cg = cellCage[idx];
        if (dupes.has(idx) || (cg && badCages.has(cg.id))) cls.push('err');
        if (fixed[idx]) cls.push('fixed');

        let clueHtml = '';
        if (cg && cg.cells[0] === idx && !(variant === 'killer' && cg.cells.length === 1)) {
          const lbl = variant === 'killer' ? `${cg.target}` : `${cg.target}${cg.op}`;
          clueHtml = `<span class="md-clue ${okCages.has(cg.id) ? 'ok' : ''}">${lbl}</span>`;
        }

        let inner = '';
        if (values[idx]) {
          inner = `<span class="md-val">${values[idx]}</span>`;
        } else if (notes[idx].size) {
          inner = `<span class="md-notes" style="--n:${n}">${[...Array(n).keys()].map((k) =>
            `<span>${notes[idx].has(k + 1) ? k + 1 : ''}</span>`).join('')}</span>`;
        }

        html += `<button type="button" class="${cls.join(' ')}" data-idx="${idx}">${clueHtml}${inner}</button>`;
      }

      $('#mdboard').innerHTML = html;

      // Tüm N örneği girilen rakamları numpad'de soluklaştır
      const counts = new Array(n + 1).fill(0);
      values.forEach((v) => { if (v > 0 && v <= n) counts[v]++; });
      el.querySelectorAll('#mdpad [data-d]').forEach((b) => {
        const d = +b.dataset.d;
        b.classList.toggle('done', d > 0 && counts[d] >= n);
      });

      $('#mdnote').classList.toggle('active', noteMode);
      $('#mdundo').disabled = history.length === 0 || finished;
      $('#mdhint').disabled = finished;

      if (solved && !finished) finishWin();
    }

    function setDigit(d) {
      if (finished || fixed[selected]) return;
      if (d === 0) {
        if (!values[selected] && !notes[selected].size) return;
        pushHistory();
        values[selected] = 0;
        notes[selected].clear();
        Sound.click();
        $('#mdfb').textContent = '';
        return renderBoard();
      }
      if (noteMode) {
        if (values[selected]) return;
        pushHistory();
        if (notes[selected].has(d)) notes[selected].delete(d);
        else notes[selected].add(d);
        Sound.click();
        return renderBoard();
      }
      if (values[selected] === d) return;
      pushHistory();
      values[selected] = d;
      notes[selected].clear();

      // İlişkili hücrelerdeki aynı notu temizle
      const sr = Math.floor(selected / n), sc = selected % n, sb = boxOf(selected);
      for (let i = 0; i < total; i++) {
        const r = Math.floor(i / n), c = i % n;
        if (r === sr || c === sc || (sb >= 0 && boxOf(i) === sb)
          || (isX && ((sr === sc && r === c) || (sr + sc === n - 1 && r + c === n - 1)))) {
          notes[i].delete(d);
        }
      }
      Sound.click();
      $('#mdfb').textContent = '';
      renderBoard();
    }

    function undo() {
      if (finished || !history.length) return;
      const prev = history.pop();
      for (let i = 0; i < total; i++) { values[i] = prev.values[i]; notes[i] = prev.notes[i]; }
      Sound.click();
      renderBoard();
    }

    function giveHint() {
      if (finished) return;
      const cands = [];
      for (let i = 0; i < total; i++) if (!fixed[i] && values[i] !== data.solution[i]) cands.push(i);
      if (!cands.length) return;
      const targetIdx = (!fixed[selected] && values[selected] !== data.solution[selected])
        ? selected : cands[Math.floor(Math.random() * cands.length)];
      pushHistory();
      hintsUsed++;
      values[targetIdx] = data.solution[targetIdx];
      notes[targetIdx].clear();
      fixed[targetIdx] = true;
      selected = targetIdx;
      Sound.correct();
      $('#mdfb').className = 'feedback';
      $('#mdfb').textContent = 'İpucu kullanıldı (-60 puan)';
      renderBoard();
    }

    function resetBoard() {
      if (finished) return;
      const hasAny = values.some((v, idx) => !fixed[idx] && v > 0) || notes.some((s) => s.size > 0);
      if (!hasAny) return;
      pushHistory();
      for (let i = 0; i < total; i++) if (!fixed[i]) { values[i] = 0; notes[i].clear(); }
      Sound.click();
      $('#mdfb').textContent = '';
      renderBoard();
    }

    function finishWin() {
      finished = true;
      clearInterval(ticker);
      elapsed = Math.floor((Date.now() - firstStart) / 1000);
      const baseMap = { classic: [500, 800, 1200], mini: [350, 550, 800], x: [600, 950, 1400], killer: [500, 800, 1200], mathdoku: [400, 700, 1100] };
      const parMap = { classic: [300, 480, 660], mini: [120, 210, 300], x: [330, 510, 720], killer: [180, 300, 420], mathdoku: [90, 180, 300] };
      const base = (baseMap[variant] || baseMap.classic)[diff - 1] || 700;
      const par = (parMap[variant] || parMap.classic)[diff - 1] || 240;
      const timeBonus = Math.max(0, Math.round((par - elapsed) * 1.5));
      const score = Math.max(100, base + timeBonus - hintsUsed * 60);
      setTimeout(() => {
        app.result({
          gameId: game.id,
          score,
          win: true,
          title: `${varInfo.name} (${diffName}) tamamlandı`,
          detail: `${varInfo.name} · ${diffName} · ${U.formatTime(elapsed)}`,
          stats: [['Tür', varInfo.name], ['Zorluk', diffName], ['Süre', U.formatTime(elapsed)], ['İpucu', hintsUsed]],
        });
      }, 380);
    }

    $('#mdboard').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-idx]');
      if (!btn) return;
      selected = +btn.dataset.idx;
      Sound.click();
      renderBoard();
    });
    $('#mdpad').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-d]');
      if (btn) setDigit(+btn.dataset.d);
    });
    $('#mdnote').addEventListener('click', () => { noteMode = !noteMode; Sound.click(); renderBoard(); });
    $('#mdundo').addEventListener('click', undo);
    $('#mdhint').addEventListener('click', giveHint);
    $('#mdreset').addEventListener('click', resetBoard);

    const onKey = (e) => {
      if (finished) return;
      const k = e.key;
      if (k >= '1' && k <= String(n)) { e.preventDefault(); return setDigit(+k); }
      if (k === 'Backspace' || k === 'Delete' || k === '0') { e.preventDefault(); return setDigit(0); }
      if (k === 'n' || k === 'N') { noteMode = !noteMode; Sound.click(); return renderBoard(); }
      if ((k === 'z' || k === 'Z') && (e.ctrlKey || !e.metaKey)) return undo();
      const r = Math.floor(selected / n), c = selected % n;
      if (k === 'ArrowUp') { e.preventDefault(); selected = ((r + n - 1) % n) * n + c; renderBoard(); }
      else if (k === 'ArrowDown') { e.preventDefault(); selected = ((r + 1) % n) * n + c; renderBoard(); }
      else if (k === 'ArrowLeft') { e.preventDefault(); selected = r * n + ((c + n - 1) % n); renderBoard(); }
      else if (k === 'ArrowRight') { e.preventDefault(); selected = r * n + ((c + 1) % n); renderBoard(); }
    };

    document.addEventListener('keydown', onKey);
    app.setCleanup(() => { clearInterval(ticker); document.removeEventListener('keydown', onKey); });
    app.bindBack(el, 'Bulmacadan çıkmak istiyor musun?');
    renderBoard();
  }

  App.register(game);
})();
