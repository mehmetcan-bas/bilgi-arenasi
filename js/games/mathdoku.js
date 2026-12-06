/* MATHDOKU: her satır ve sütunda 1..N tekrar etmeden kafes işlemlerini çöz */
(function () {
  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function makeLatinSquare(n) {
    const rows = shuffle([...Array(n).keys()]);
    const cols = shuffle([...Array(n).keys()]);
    const syms = shuffle([...Array(n).keys()].map((x) => x + 1));
    const grid = new Array(n * n);
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        grid[r * n + c] = syms[(rows[r] + cols[c]) % n];
      }
    }
    return grid;
  }

  function neighbors(idx, n) {
    const r = Math.floor(idx / n), c = idx % n, out = [];
    if (r > 0) out.push(idx - n);
    if (r + 1 < n) out.push(idx + n);
    if (c > 0) out.push(idx - 1);
    if (c + 1 < n) out.push(idx + 1);
    return out;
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
      let targetSize = 2;
      if (maxSize === 3) targetSize = roll < 0.56 ? 2 : 3;
      else targetSize = roll < 0.46 ? 2 : roll < 0.85 ? 3 : 4;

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

    // Tek hücreli kafes sayısını sınırla (4x4 ve 5x5 için en fazla 1, 6x6 için en fazla 2)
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

    return cages
      .filter((c) => c.length > 0)
      .map((cells, id) => {
        cells.sort((a, b) => a - b);
        return { id, cells, op: '', target: 0 };
      });
  }

  function assignOps(n, grid, cages) {
    for (const cg of cages) {
      const vals = cg.cells.map((idx) => grid[idx]);
      if (vals.length === 1) {
        cg.op = '';
        cg.target = vals[0];
      } else if (vals.length === 2) {
        const hi = Math.max(vals[0], vals[1]);
        const lo = Math.min(vals[0], vals[1]);
        const r = Math.random();
        if (hi % lo === 0 && hi / lo >= 2 && r < 0.55) {
          cg.op = '÷';
          cg.target = hi / lo;
        } else if (r < 0.45) {
          cg.op = '−';
          cg.target = hi - lo;
        } else if (r < 0.74) {
          cg.op = '+';
          cg.target = hi + lo;
        } else {
          cg.op = '×';
          cg.target = hi * lo;
        }
      } else {
        const sum = vals.reduce((s, v) => s + v, 0);
        const prod = vals.reduce((s, v) => s * v, 1);
        if (prod <= 120 && Math.random() < 0.45) {
          cg.op = '×';
          cg.target = prod;
        } else {
          cg.op = '+';
          cg.target = sum;
        }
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
      const hi = Math.max(values[0], values[1]);
      const lo = Math.min(values[0], values[1]);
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

    for (const cg of cages) {
      for (const idx of cg.cells) cellCage[idx] = cg;
    }

    // Küçük kafesleri (özellikle tekli, ÷ ve −) önce çözerek dallanmayı azalt
    const opWeight = { '': 0, '÷': 1, '−': 2, '×': 3, '+': 4 };
    const sortedCages = cages.slice().sort((a, b) =>
      (a.cells.length - b.cells.length) || ((opWeight[a.op] ?? 5) - (opWeight[b.op] ?? 5)));
    const order = [];
    for (const cg of sortedCages) {
      for (const idx of cg.cells) order.push(idx);
    }

    let solutions = 0;

    function cageFeasible(cg) {
      let filled = 0, sum = 0, prod = 1, v0 = 0;
      const vals = [];
      for (let i = 0; i < cg.cells.length; i++) {
        const v = grid[cg.cells[i]];
        if (v > 0) {
          filled++;
          sum += v;
          prod *= v;
          v0 = v;
          vals.push(v);
        }
      }
      const rem = cg.cells.length - filled;
      if (rem === 0) return evalCageFull(cg, vals);

      if (cg.op === '') return true;
      if (cg.op === '+') return sum + rem <= cg.target && sum + rem * n >= cg.target;
      if (cg.op === '×') return cg.target % prod === 0;
      if (cg.op === '−' && filled === 1) return (v0 + cg.target <= n) || (v0 - cg.target >= 1);
      if (cg.op === '÷' && filled === 1) return (v0 * cg.target <= n) || (v0 % cg.target === 0 && v0 / cg.target >= 1);
      return true;
    }

    function solve(pos) {
      if (pos === total) {
        solutions++;
        return;
      }
      const idx = order[pos];
      const r = Math.floor(idx / n), c = idx % n;
      const used = rowMask[r] | colMask[c];
      const cg = cellCage[idx];

      for (let d = 1; d <= n; d++) {
        const bit = 1 << d;
        if (used & bit) continue;
        grid[idx] = d;
        if (cageFeasible(cg)) {
          rowMask[r] |= bit;
          colMask[c] |= bit;
          solve(pos + 1);
          rowMask[r] &= ~bit;
          colMask[c] &= ~bit;
          if (solutions >= limit) {
            grid[idx] = 0;
            return;
          }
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
      if (countSolutions(n, cages, 2) === 1) {
        return { n, cages, solution: grid };
      }
      if (!best) best = { n, cages, solution: grid };
    }
    // Çok nadir durumda ek bir tekli kafes bölerek tek çözümü garantile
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

  window.MathdokuEngine = { generatePuzzle, countSolutions };

  const game = {
    id: 'mathdoku',
    name: 'Mathdoku',
    icon: '🔢',
    desc: 'Her satır ve sütunda rakamları tekrar etmeden kafes işlemlerini çöz.',
    colors: ['#22c55e', '#15803d'],

    start(app) {
      let size = 5;
      const el = app.intro(game, `
        <ul>
          <li><b>Satır ve sütun kuralı:</b> Her satırda ve sütunda <b>1’den N’e</b> kadar tüm rakamlar tam bir kez yer alır.</li>
          <li><b>Kafes kuralı:</b> Kalın çizgili her bölgedeki sayıların belirtilen işlemle (<b>+, −, ×, ÷</b>) köşedeki hedefi vermesi gerekir.</li>
          <li>Tek hücreli kafesler doğrudan hedef sayıyı alır.</li>
          <li><b>Not (Kalem)</b> modu ile hücrelere aday rakamları işaretleyebilir, klavyede ok tuşları ve <b>1–N</b> ile hızlıca oynayabilirsin.</li>
        </ul>`, () => play(app, size), `
        <div class="choice-title">Izgara Boyutu</div>
        <div class="choices" style="grid-template-columns:repeat(3,1fr);margin-bottom:8px">
          ${[[4, 1, '4×4', 'Kolay · 1–4'], [5, 2, '5×5', 'Orta · 1–5'], [6, 3, '6×6', 'Zor · 1–6']]
            .map(([s, lv, t, sub]) => `<button class="choice ${s === size ? 'active' : ''}" data-sz="${s}"><span class="diff" data-l="${lv}"><i></i><i></i><i></i></span>${t}<small>${sub}</small></button>`).join('')}
        </div>`);
      el.querySelectorAll('[data-sz]').forEach((b) => b.addEventListener('click', () => {
        Sound.click();
        size = +b.dataset.sz;
        el.querySelectorAll('[data-sz]').forEach((x) => x.classList.toggle('active', x === b));
      }));
    },
  };

  function play(app, n) {
    const puzzle = generatePuzzle(n);
    const total = n * n;
    const values = new Array(total).fill(0);
    const notes = Array.from({ length: total }, () => new Set());
    const fixed = new Array(total).fill(false);
    const cellCage = new Array(total);

    puzzle.cages.forEach((cg) => {
      cg.cells.forEach((idx) => { cellCage[idx] = cg; });
      if (cg.cells.length === 1) {
        const idx = cg.cells[0];
        values[idx] = cg.target;
        fixed[idx] = true;
      }
    });

    let selected = values.findIndex((v) => v === 0);
    if (selected < 0) selected = 0;
    let noteMode = false;
    let hintsUsed = 0;
    let elapsed = 0;
    let finished = false;
    const history = [];

    const firstStart = Date.now();
    const el = app.render(`
      ${app.header(`${game.name} · ${n}×${n}`, {
        right: `<span class="pill" id="mtime">00:00</span>`,
      })}
      <div class="content">
        <div class="md-board" id="mdboard" style="--n:${n}"></div>
        <div class="md-actions">
          <button class="btn ghost small md-btn" id="mdnote">${Icons.svg('pencil', 14)} Not</button>
          <button class="btn ghost small md-btn" id="mdundo">${Icons.svg('undo', 14)} Geri Al</button>
          <button class="btn ghost small md-btn" id="mdhint">${Icons.svg('hint', 14)} İpucu</button>
          <button class="btn ghost small md-btn" id="mdreset">${Icons.svg('reset', 14)} Temizle</button>
        </div>
        <div class="md-pad" id="mdpad" style="--n:${n}">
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

    function cloneState() {
      return {
        values: values.slice(),
        notes: notes.map((s) => new Set(s)),
      };
    }

    function pushHistory() {
      history.push(cloneState());
      if (history.length > 80) history.shift();
    }

    function computeStatus() {
      const dupes = new Set();
      for (let r = 0; r < n; r++) {
        const seen = {};
        for (let c = 0; c < n; c++) {
          const idx = r * n + c, v = values[idx];
          if (!v) continue;
          if (seen[v] !== undefined) { dupes.add(idx); dupes.add(seen[v]); }
          else seen[v] = idx;
        }
      }
      for (let c = 0; c < n; c++) {
        const seen = {};
        for (let r = 0; r < n; r++) {
          const idx = r * n + c, v = values[idx];
          if (!v) continue;
          if (seen[v] !== undefined) { dupes.add(idx); dupes.add(seen[v]); }
          else seen[v] = idx;
        }
      }

      const badCages = new Set();
      const okCages = new Set();
      for (const cg of puzzle.cages) {
        const vals = cg.cells.map((idx) => values[idx]);
        if (vals.every((v) => v > 0)) {
          if (evalCageFull(cg, vals)) okCages.add(cg.id);
          else badCages.add(cg.id);
        }
      }

      const allFilled = values.every((v) => v > 0);
      const solved = allFilled && dupes.size === 0 && badCages.size === 0;
      return { dupes, badCages, okCages, solved };
    }

    function renderBoard() {
      const { dupes, badCages, okCages, solved } = computeStatus();
      const selR = Math.floor(selected / n), selC = selected % n;
      const selVal = values[selected];

      let html = '';
      for (let idx = 0; idx < total; idx++) {
        const r = Math.floor(idx / n), c = idx % n;
        const cg = cellCage[idx];
        const cls = ['md-cell'];
        if (r === 0 || cellCage[idx - n] !== cg) cls.push('bt');
        if (c === n - 1 || cellCage[idx + 1] !== cg) cls.push('br');
        if (r === n - 1 || cellCage[idx + n] !== cg) cls.push('bb');
        if (c === 0 || cellCage[idx - 1] !== cg) cls.push('bl');

        if (idx === selected) cls.push('sel');
        else if (r === selR || c === selC) cls.push('peer');
        if (selVal && values[idx] === selVal && idx !== selected) cls.push('same');
        if (dupes.has(idx) || badCages.has(cg.id)) cls.push('err');
        if (fixed[idx]) cls.push('fixed');

        const isAnchor = cg.cells[0] === idx;
        const clueHtml = isAnchor
          ? `<span class="md-clue ${okCages.has(cg.id) ? 'ok' : ''}">${cg.target}${cg.op}</span>`
          : '';

        let inner = '';
        if (values[idx]) {
          inner = `<span class="md-val">${values[idx]}</span>`;
        } else if (notes[idx].size) {
          inner = `<span class="md-notes" style="--n:${n}">${[...Array(n).keys()].map((k) => {
            const d = k + 1;
            return `<span>${notes[idx].has(d) ? d : ''}</span>`;
          }).join('')}</span>`;
        }

        html += `<button type="button" class="${cls.join(' ')}" data-idx="${idx}">${clueHtml}${inner}</button>`;
      }

      $('#mdboard').innerHTML = html;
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
      // Aynı satır ve sütundaki notlardan yerleştirilen rakamı temizle
      const sr = Math.floor(selected / n), sc = selected % n;
      for (let k = 0; k < n; k++) {
        notes[sr * n + k].delete(d);
        notes[k * n + sc].delete(d);
      }
      Sound.click();
      $('#mdfb').textContent = '';
      renderBoard();
    }

    function undo() {
      if (finished || !history.length) return;
      const prev = history.pop();
      for (let i = 0; i < total; i++) {
        values[i] = prev.values[i];
        notes[i] = prev.notes[i];
      }
      Sound.click();
      renderBoard();
    }

    function giveHint() {
      if (finished) return;
      const candidates = [];
      for (let i = 0; i < total; i++) {
        if (!fixed[i] && values[i] !== puzzle.solution[i]) candidates.push(i);
      }
      if (!candidates.length) return;
      // Seçili hücre hatalı/boşsa öncelik ver
      const targetIdx = (!fixed[selected] && values[selected] !== puzzle.solution[selected])
        ? selected
        : candidates[Math.floor(Math.random() * candidates.length)];

      pushHistory();
      hintsUsed++;
      values[targetIdx] = puzzle.solution[targetIdx];
      notes[targetIdx].clear();
      fixed[targetIdx] = true;
      selected = targetIdx;
      Sound.correct();
      $('#mdfb').className = 'feedback';
      $('#mdfb').textContent = `İpucu kullanıldı (-60 puan)`;
      renderBoard();
    }

    function resetBoard() {
      if (finished) return;
      const hasAny = values.some((v, idx) => !fixed[idx] && v > 0) || notes.some((s) => s.size > 0);
      if (!hasAny) return;
      pushHistory();
      for (let i = 0; i < total; i++) {
        if (!fixed[i]) {
          values[i] = 0;
          notes[i].clear();
        }
      }
      Sound.click();
      $('#mdfb').textContent = '';
      renderBoard();
    }

    function finishWin() {
      finished = true;
      clearInterval(ticker);
      elapsed = Math.floor((Date.now() - firstStart) / 1000);
      const base = { 4: 400, 5: 700, 6: 1100 }[n] || 700;
      const par = { 4: 90, 5: 180, 6: 300 }[n] || 180;
      const timeBonus = Math.max(0, Math.round((par - elapsed) * 1.5));
      const score = Math.max(100, base + timeBonus - hintsUsed * 60);
      setTimeout(() => {
        app.result({
          gameId: game.id,
          score,
          win: true,
          title: `${n}×${n} Mathdoku tamamlandı`,
          detail: `${n}×${n} · ${U.formatTime(elapsed)}`,
          stats: [
            ['Boyut', `${n}×${n}`],
            ['Süre', U.formatTime(elapsed)],
            ['İpucu', hintsUsed],
          ],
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
      if (!btn) return;
      setDigit(+btn.dataset.d);
    });

    $('#mdnote').addEventListener('click', () => {
      noteMode = !noteMode;
      Sound.click();
      renderBoard();
    });
    $('#mdundo').addEventListener('click', undo);
    $('#mdhint').addEventListener('click', giveHint);
    $('#mdreset').addEventListener('click', resetBoard);

    const onKey = (e) => {
      if (finished) return;
      const k = e.key;
      if (k >= '1' && k <= String(n)) {
        e.preventDefault();
        return setDigit(+k);
      }
      if (k === 'Backspace' || k === 'Delete' || k === '0') {
        e.preventDefault();
        return setDigit(0);
      }
      if (k === 'n' || k === 'N') {
        noteMode = !noteMode;
        Sound.click();
        return renderBoard();
      }
      if ((k === 'z' || k === 'Z') && (e.ctrlKey || !e.metaKey)) {
        return undo();
      }
      const r = Math.floor(selected / n), c = selected % n;
      if (k === 'ArrowUp') { e.preventDefault(); selected = ((r + n - 1) % n) * n + c; renderBoard(); }
      else if (k === 'ArrowDown') { e.preventDefault(); selected = ((r + 1) % n) * n + c; renderBoard(); }
      else if (k === 'ArrowLeft') { e.preventDefault(); selected = r * n + ((c + n - 1) % n); renderBoard(); }
      else if (k === 'ArrowRight') { e.preventDefault(); selected = r * n + ((c + 1) % n); renderBoard(); }
    };

    document.addEventListener('keydown', onKey);
    app.setCleanup(() => {
      clearInterval(ticker);
      document.removeEventListener('keydown', onKey);
    });
    app.bindBack(el, 'Bulmacadan çıkmak istiyor musun?');

    renderBoard();
  }

  App.register(game);
})();
