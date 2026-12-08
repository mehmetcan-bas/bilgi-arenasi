/* Tavla — Tam kurallı Türk Tavlası motoru + Pure-JS AI + 3 Mod (AI / Aynı Cihaz / Online) */
(function () {
  const oppSide = (s) => (s === 'w' ? 'b' : 'w');

  function createInitialState() {
    const pts = new Array(24).fill(0);
    // Beyaz (+): 23->0 (ev: 0..5)
    pts[23] = 2;
    pts[12] = 5;
    pts[7] = 3;
    pts[5] = 5;
    // Siyah (-): 0->23 (ev: 18..23)
    pts[0] = -2;
    pts[11] = -5;
    pts[16] = -3;
    pts[18] = -5;

    return {
      pts,
      bar: { w: 0, b: 0 },
      off: { w: 0, b: 0 },
      turn: 'w',
    };
  }

  function cloneState(st) {
    return {
      pts: st.pts.slice(),
      bar: { w: st.bar.w, b: st.bar.b },
      off: { w: st.off.w, b: st.off.b },
      turn: st.turn,
    };
  }

  function countAt(st, pt, side) {
    const v = st.pts[pt];
    return side === 'w' ? (v > 0 ? v : 0) : (v < 0 ? -v : 0);
  }

  function allInHome(st, side) {
    if (st.bar[side] > 0) return false;
    if (side === 'w') {
      for (let i = 6; i < 24; i++) if (st.pts[i] > 0) return false;
      return true;
    }
    for (let i = 0; i < 18; i++) if (st.pts[i] < 0) return false;
    return true;
  }

  function singleStepMoves(st, side, die) {
    const moves = [];
    const opp = oppSide(side);
    const isW = side === 'w';

    if (st.bar[side] > 0) {
      const to = isW ? 24 - die : die - 1;
      if (countAt(st, to, opp) < 2) {
        moves.push({ from: -1, to, die, hit: countAt(st, to, opp) === 1 });
      }
      return moves;
    }

    const canBearOff = allInHome(st, side);
    for (let pt = 0; pt < 24; pt++) {
      if (countAt(st, pt, side) === 0) continue;
      const to = isW ? pt - die : pt + die;

      if (to >= 0 && to < 24) {
        if (countAt(st, to, opp) < 2) {
          moves.push({ from: pt, to, die, hit: countAt(st, to, opp) === 1 });
        }
      } else if (canBearOff) {
        const dist = isW ? pt + 1 : 24 - pt;
        if (dist === die) {
          moves.push({ from: pt, to: 99, die, off: true });
        } else if (die > dist) {
          // Overshoot sadece arkada hiç pul yoksa geçerli
          let hasBehind = false;
          if (isW) {
            for (let k = pt + 1; k <= 5; k++) if (st.pts[k] > 0) { hasBehind = true; break; }
          } else {
            for (let k = 18; k <= pt - 1; k++) if (st.pts[k] < 0) { hasBehind = true; break; }
          }
          if (!hasBehind) moves.push({ from: pt, to: 99, die, off: true });
        }
      }
    }
    return moves;
  }

  function applyStep(st, mv, side) {
    const nxt = cloneState(st);
    const opp = oppSide(side);
    const sign = side === 'w' ? 1 : -1;

    if (mv.from === -1) {
      nxt.bar[side] -= 1;
    } else {
      nxt.pts[mv.from] -= sign;
    }

    if (mv.to === 99) {
      nxt.off[side] += 1;
    } else {
      if (countAt(nxt, mv.to, opp) === 1) {
        nxt.pts[mv.to] = 0;
        nxt.bar[opp] += 1;
      }
      nxt.pts[mv.to] += sign;
    }
    return nxt;
  }

  function stateKey(st) {
    return st.pts.join(',') + '|' + st.bar.w + ',' + st.bar.b + '|' + st.off.w + ',' + st.off.b;
  }

  // Bir turdaki geçerli tüm zar kullanım sekanslarını üretir (maksimum zar kullanma kuralıyla)
  function generateValidTurns(st, dice, side = st.turn) {
    const results = [];
    const seenAtDepth = new Set();

    function dfs(curState, remDice, path) {
      const k = remDice.slice().sort().join(',') + ':' + stateKey(curState);
      if (seenAtDepth.has(k)) return;
      seenAtDepth.add(k);

      let anyNext = false;
      const triedDice = new Set();
      for (let i = 0; i < remDice.length; i++) {
        const d = remDice[i];
        if (triedDice.has(d)) continue;
        triedDice.add(d);

        const steps = singleStepMoves(curState, side, d);
        if (!steps.length) continue;

        const nextRem = remDice.slice();
        nextRem.splice(i, 1);

        for (let j = 0; j < steps.length; j++) {
          anyNext = true;
          const step = steps[j];
          const nextState = applyStep(curState, step, side);
          dfs(nextState, nextRem, path.concat([step]));
        }
      }

      if (!anyNext || remDice.length === 0) {
        results.push({ steps: path, state: curState });
      }
    }

    dfs(st, dice, []);

    if (!results.length) return [];
    let maxLen = 0;
    for (let i = 0; i < results.length; i++) {
      if (results[i].steps.length > maxLen) maxLen = results[i].steps.length;
    }
    if (maxLen === 0) return [];

    let filtered = results.filter((r) => r.steps.length === maxLen);
    // İki farklı zar varken yalnızca 1'i oynanabiliyorsa, büyük zar tercih edilir
    if (maxLen === 1 && dice.length === 2 && dice[0] !== dice[1]) {
      const hi = Math.max(dice[0], dice[1]);
      const hiSeqs = filtered.filter((r) => r.steps[0].die === hi);
      if (hiSeqs.length) filtered = hiSeqs;
    }
    return filtered;
  }

  function pipCount(st, side) {
    let sum = st.bar[side] * 25;
    for (let i = 0; i < 24; i++) {
      const c = countAt(st, i, side);
      if (!c) continue;
      sum += c * (side === 'w' ? (i + 1) : (24 - i));
    }
    return sum;
  }

  function evaluateBoard(st, side) {
    const opp = oppSide(side);
    const isW = side === 'w';
    let score = 0;

    score += (st.off[side] - st.off[opp]) * 145;
    score += (pipCount(st, opp) - pipCount(st, side)) * 1.4;
    score += st.bar[opp] * 52;
    score -= st.bar[side] * 58;

    let primeRun = 0;
    let homeAnchors = 0;
    for (let i = 0; i < 24; i++) {
      const myC = countAt(st, i, side);
      const inHome = isW ? i <= 5 : i >= 18;
      if (myC >= 2) {
        score += 18 + (inHome ? 14 : 0);
        if (inHome) homeAnchors++;
        primeRun++;
        if (primeRun >= 3) score += primeRun * 7;
      } else {
        primeRun = 0;
        if (myC === 1) {
          // Açık pul (blot) risk analizi: rakip geride mi?
          let threatened = false;
          for (let dist = 1; dist <= 6; dist++) {
            const src = isW ? i - dist : i + dist;
            if (src >= 0 && src < 24 && countAt(st, src, opp) > 0) { threatened = true; break; }
          }
          if (st.bar[opp] > 0) threatened = true;
          score -= threatened ? (inHome ? 46 : 30) : 10;
        }
      }
    }
    if (st.bar[opp] > 0) score += homeAnchors * 14;
    return score;
  }

  function chooseTurnSequence(st, dice, diff = 'medium', side = st.turn) {
    const valid = generateValidTurns(st, dice, side);
    if (!valid.length) return null;
    if (valid.length === 1) return valid[0];

    const scored = valid.map((seq) => {
      const jitter = diff === 'easy' ? (Math.random() - 0.5) * 80 : diff === 'medium' ? (Math.random() - 0.5) * 10 : 0;
      return { seq, score: evaluateBoard(seq.state, side) + jitter };
    }).sort((a, b) => b.score - a.score);

    if (diff === 'easy') {
      const pool = scored.slice(0, Math.min(4, scored.length));
      return pool[Math.floor(Math.random() * pool.length)].seq;
    }
    return scored[0].seq;
  }

  function rollDicePair() {
    const d1 = 1 + Math.floor(Math.random() * 6);
    const d2 = 1 + Math.floor(Math.random() * 6);
    return d1 === d2 ? [d1, d1, d1, d1] : [d1, d2];
  }

  function maxPlayable(st, dice, side = st.turn) {
    if (!dice.length) return 0;
    const seen = new Set();
    let best = 0;

    function dfs(curState, remDice, used) {
      if (used > best) best = used;
      if (best === dice.length || !remDice.length) return;
      const k = remDice.slice().sort().join(',') + ':' + stateKey(curState);
      if (seen.has(k)) return;
      seen.add(k);

      const tried = new Set();
      for (let i = 0; i < remDice.length; i++) {
        const d = remDice[i];
        if (tried.has(d)) continue;
        tried.add(d);
        const steps = singleStepMoves(curState, side, d);
        if (!steps.length) continue;
        const nextRem = remDice.slice();
        nextRem.splice(i, 1);
        for (let j = 0; j < steps.length; j++) {
          dfs(applyStep(curState, steps[j], side), nextRem, used + 1);
          if (best === dice.length) return;
        }
      }
    }

    dfs(st, dice, 0);
    return best;
  }

  function legalFirstSteps(st, dice, side = st.turn) {
    if (!dice.length) return [];
    const maxLen = maxPlayable(st, dice, side);
    if (maxLen === 0) return [];

    let allowedDice = null;
    if (maxLen === 1 && dice.length === 2 && dice[0] !== dice[1]) {
      const hi = Math.max(dice[0], dice[1]);
      if (singleStepMoves(st, side, hi).length > 0) allowedDice = new Set([hi]);
    }

    const out = [];
    const tried = new Set();
    for (let i = 0; i < dice.length; i++) {
      const d = dice[i];
      if (tried.has(d)) continue;
      if (allowedDice && !allowedDice.has(d)) continue;
      tried.add(d);
      const steps = singleStepMoves(st, side, d);
      const nextRem = dice.slice();
      nextRem.splice(i, 1);
      for (let j = 0; j < steps.length; j++) {
        const s = steps[j];
        if (maxPlayable(applyStep(st, s, side), nextRem, side) === maxLen - 1) {
          out.push(s);
        }
      }
    }
    return out;
  }

  function findReachableTargets(st, dice, from, side = st.turn) {
    if (!dice.length) return [];
    const maxLen = maxPlayable(st, dice, side);
    if (maxLen === 0) return [];

    let onlyHi = null;
    if (maxLen === 1 && dice.length === 2 && dice[0] !== dice[1]) {
      const hi = Math.max(dice[0], dice[1]);
      if (singleStepMoves(st, side, hi).length > 0) onlyHi = hi;
    }

    const byDest = new Map();

    function walk(curState, remDice, curFrom, path) {
      const tried = new Set();
      for (let i = 0; i < remDice.length; i++) {
        const d = remDice[i];
        if (tried.has(d)) continue;
        if (path.length === 0 && onlyHi !== null && d !== onlyHi) continue;
        tried.add(d);

        const steps = singleStepMoves(curState, side, d).filter((s) => s.from === curFrom);
        if (!steps.length) continue;

        const nextRem = remDice.slice();
        nextRem.splice(i, 1);

        for (let j = 0; j < steps.length; j++) {
          const s = steps[j];
          const nextState = applyStep(curState, s, side);
          const nextPath = path.concat([s]);
          if (maxPlayable(nextState, nextRem, side) !== maxLen - nextPath.length) continue;

          const dest = s.to;
          const hit = nextPath.some((c) => c.hit);
          const existing = byDest.get(dest);
          if (!existing || nextPath.length < existing.path.length || (nextPath.length === existing.path.length && hit && !existing.hit)) {
            byDest.set(dest, {
              to: dest,
              path: nextPath,
              diceUsed: nextPath.map((c) => c.die),
              hit,
            });
          }

          if (dest !== 99 && nextRem.length > 0 && maxLen > nextPath.length) {
            walk(nextState, nextRem, dest, nextPath);
          }
        }
      }
    }

    walk(st, dice, from, []);
    return Array.from(byDest.values());
  }

  window.BackgammonEngine = {
    createInitialState,
    singleStepMoves,
    applyStep,
    generateValidTurns,
    legalFirstSteps,
    findReachableTargets,
    chooseTurnSequence,
    pipCount,
    rollDicePair,
  };

  const game = {
    id: 'backgammon',
    name: 'Tavla',
    desc: 'Klasik Türk Tavlası. Yapay Zekâya karşı oyna ya da arkadaşınla aynı cihaz / online kapış.',
    colors: ['#F59E0B', '#38BDF8'],

    start(app) {
      Duel.boardSetup(app, game, {
        rules: `
          <b>Kurallar:</b>
          <ul>
            <li>Beyaz (senin yönün: sağ-üstten saat yönü tersine sağ-alta), Siyah (ters yöne sağ-üste) taş toplar.</li>
            <li>Kırılan pul varsa önce bardan oyuna sokulur. Tüm 15 pul evde toplanınca dışarı çıkarma başlar.</li>
            <li>Zarlardan maksimum adedi oynamak zorunludur; mümkün olan en geçerli hamleler otomatik vurgulanır.</li>
          </ul>`,
        sideLabel: 'Taş Rengin',
        sides: [['white', 'Beyaz (Başlar)'], ['random', 'Rastgele'], ['black', 'Siyah']],
        p1Label: 'Beyaz (1. Oyuncu)',
        p2Label: 'Siyah (2. Oyuncu)',
      }, (cfg) => launch(app, cfg));
    },
  };

  function dieSvg(val) {
    const dots = {
      1: [[16, 16]],
      2: [[9.5, 9.5], [22.5, 22.5]],
      3: [[9, 9], [16, 16], [23, 23]],
      4: [[9.5, 9.5], [22.5, 9.5], [9.5, 22.5], [22.5, 22.5]],
      5: [[9.5, 9.5], [22.5, 9.5], [16, 16], [9.5, 22.5], [22.5, 22.5]],
      6: [[9.5, 8], [22.5, 8], [9.5, 16], [22.5, 16], [9.5, 24], [22.5, 24]],
    };
    const pts = dots[val] || [];
    return `<svg class="bg-die-svg" viewBox="0 0 32 32" aria-hidden="true">
      <rect x="1.5" y="1.5" width="29" height="29" rx="6.5" fill="#FAF8F5" stroke="#1E293B" stroke-width="1.5"/>
      ${pts.map(([cx, cy]) => `<circle cx="${cx}" cy="${cy}" r="2.6" fill="#0F172A"/>`).join('')}
    </svg>`;
  }

  function launch(app, cfg) {
    let state = createInitialState();
    let dice = []; // kalan zarlar
    let rolledDice = []; // bu tur atılan başlangıç zarları
    let turnHistory = []; // adım geri alma yığını: { state, dice, turnSteps, lastHighlight }
    let turnSteps = []; // bu turda onaylanmayı bekleyen adımlar
    let selectedFrom = null; // -1 bar veya 0..23
    let lastHighlight = { froms: [], tos: [] };
    let rollAnim = false;
    let over = false;
    let busy = false;
    let timers = [];
    let cleanupRoom = () => {};
    let dragState = null; // { from, side, startX, startY, active, ghost }
    let suppressNextClick = false;

    const isOnline = cfg.mode === 'online';
    const isAI = cfg.mode === 'ai';

    const el = app.render(`
      ${app.header('Tavla', () => { cleanupRoom(); app.confirm('Maçtan çıkılsın mı?', () => app.home()); })}
      <div class="content bg-wrap">
        <div class="ch-players">
          <div class="ch-player" id="bg-p0">
            <span class="bg-swatch w"></span>
            <div class="ch-pmeta"><b>${U.esc(cfg.names[0])}</b><small id="bg-meta0">Toplanan: 0/15</small></div>
            <span class="ch-turn-tag">Sıra</span>
          </div>
          <div class="ch-player" id="bg-p1">
            <span class="bg-swatch b"></span>
            <div class="ch-pmeta"><b>${U.esc(cfg.names[1])}</b><small id="bg-meta1">Toplanan: 0/15</small></div>
            <span class="ch-turn-tag">Sıra</span>
          </div>
        </div>

        <div class="ch-status" id="bg-status">Beyaz zar atarak başlar.</div>

        <div class="bg-board" id="bg-board"></div>

        <div class="bg-actionbar">
          <div class="bg-dice-box" id="bg-dice"></div>
          <div class="bg-btns">
            <button type="button" class="btn primary small" id="bg-roll">${Icons.game('backgammon', 14)} Zar At</button>
            <button type="button" class="btn primary small" id="bg-commit" style="display:none">${Icons.svg('check', 14)} Hamleyi Onayla</button>
            <button type="button" class="btn ghost small" id="bg-undo-step" disabled>${Icons.svg('back', 14)} Geri Al</button>
            <button type="button" class="btn ghost small" id="bg-undo" disabled>Sıfırla</button>
            <button type="button" class="btn danger small" id="bg-resign">Terk Et</button>
          </div>
        </div>
      </div>
    `, 'screen-board screen-bg');

    const boardEl = el.querySelector('#bg-board');
    const statusEl = el.querySelector('#bg-status');
    const diceEl = el.querySelector('#bg-dice');
    const rollBtn = el.querySelector('#bg-roll');
    const commitBtn = el.querySelector('#bg-commit');
    const undoStepBtn = el.querySelector('#bg-undo-step');
    const undoBtn = el.querySelector('#bg-undo');

    function addTimer(fn, ms) {
      const id = setTimeout(() => {
        timers = timers.filter((x) => x !== id);
        fn();
      }, ms);
      timers.push(id);
      return id;
    }

    function clearTimers() {
      timers.forEach((id) => clearTimeout(id));
      timers = [];
    }

    function canLocalAct() {
      if (over || busy) return false;
      const turnSeat = state.turn === 'w' ? 0 : 1;
      if (isOnline) return turnSeat === cfg.seat;
      if (isAI) return turnSeat === cfg.humanSeat;
      return true;
    }

    function legalNextSteps() {
      return legalFirstSteps(state, dice, state.turn);
    }

    function finishMatch(winnerSide, reason) {
      if (over) return;
      over = true;
      clearTimers();
      clearDrag();
      cleanupRoom();
      const loserSide = oppSide(winnerSide);
      const isMars = state.off[loserSide] === 0;
      const winSeat = winnerSide === 'w' ? 0 : 1;
      const wName = cfg.names[winSeat];
      const detail = reason || (isMars ? 'Mars! (2x)' : 'Tüm pullar toplandı');

      const humanOutcome = isAI
        ? (winSeat === cfg.humanSeat ? 'win' : 'loss')
        : isOnline
          ? (winSeat === cfg.seat ? 'win' : 'loss')
          : 'win';

      addTimer(() => {
        Duel.boardResult(app, {
          gameId: 'backgammon',
          mode: cfg.mode,
          outcome: humanOutcome,
          title: `${wName} kazandı`,
          detail,
          stats: [
            ['Mod', isAI ? 'Yapay Zekâ' : isOnline ? 'Online Oda' : 'Aynı Cihaz'],
            [cfg.names[0], `${state.off.w}/15 pul`],
            [cfg.names[1], `${state.off.b}/15 pul`],
          ],
          onReplay: () => game.start(app),
        });
      }, 650);
    }

    function renderPointHtml(ptIdx, isTop, validSteps, reachMap) {
      const val = state.pts[ptIdx];
      const count = Math.abs(val);
      const side = val > 0 ? 'w' : val < 0 ? 'b' : null;
      const isSel = selectedFrom === ptIdx;
      const isDragSrc = dragState && dragState.active && dragState.from === ptIdx;
      const canSelectThis = canLocalAct() && validSteps.some((s) => s.from === ptIdx);
      const targetInfo = reachMap.get(ptIdx);
      const canTargetThis = canLocalAct() && !!targetInfo;
      const isEven = ptIdx % 2 === 0;
      const isLastFrom = lastHighlight.froms.includes(ptIdx);
      const isLastTo = lastHighlight.tos.includes(ptIdx);

      const shown = Math.min(7, count);
      const dense = count >= 5;
      const checkers = [];
      for (let i = 0; i < shown; i++) {
        const badge = i === shown - 1 && count > 7 ? `<span class="bg-stack">${count}</span>` : '';
        checkers.push(`<span class="bg-checker ${side}">${badge}</span>`);
      }

      const targetBadge = canTargetThis
        ? `<span class="bg-target-badge ${targetInfo.hit ? 'is-hit' : ''}">${targetInfo.hit ? 'Kır · ' : ''}${targetInfo.diceUsed.join('+')}</span>`
        : '';

      return `<button type="button" class="bg-pt ${isTop ? 'top' : 'bot'} ${isEven ? 'even' : 'odd'}${isSel ? ' sel' : ''}${isDragSrc ? ' dragging' : ''}${canSelectThis ? ' movable' : ''}${canTargetThis ? ' target' : ''}${targetInfo && targetInfo.hit ? ' hit-target' : ''}${isLastFrom ? ' last-from' : ''}${isLastTo ? ' last-to' : ''}" data-pt="${ptIdx}" aria-label="Hane ${ptIdx + 1}">
        <span class="bg-tri"></span>
        <div class="bg-col ${dense ? 'dense' : ''}">${checkers.join('')}</div>
        ${targetBadge}
      </button>`;
    }

    function renderRimNumbers(indices) {
      return `<div class="bg-rim">${indices.map((i) => `<span>${i + 1}</span>`).join('')}</div>`;
    }

    function renderTrayChips(count, side) {
      const chips = [];
      for (let i = 0; i < count; i++) chips.push(`<span class="bg-off-chip ${side}"></span>`);
      return chips.join('');
    }

    function renderBoard() {
      const turnSeat = state.turn === 'w' ? 0 : 1;
      const turnName = cfg.names[turnSeat];
      const steps = dice.length ? legalNextSteps() : [];
      const turnReadyToCommit = canLocalAct() && rolledDice.length > 0 && (!dice.length || !steps.length) && turnSteps.length > 0;
      const reachTargets = (canLocalAct() && selectedFrom !== null && steps.length)
        ? findReachableTargets(state, dice, selectedFrom, state.turn)
        : [];
      const reachMap = new Map(reachTargets.map((r) => [r.to, r]));

      const hasBarSelect = canLocalAct() && steps.some((s) => s.from === -1);
      const bearTarget = reachMap.get(99);
      const canBearNow = canLocalAct() && !!bearTarget;

      el.querySelector('#bg-p0').classList.toggle('active', !over && turnSeat === 0);
      el.querySelector('#bg-p1').classList.toggle('active', !over && turnSeat === 1);
      el.querySelector('#bg-meta0').textContent = `Toplanan: ${state.off.w}/15 · Pip: ${pipCount(state, 'w')}`;
      el.querySelector('#bg-meta1').textContent = `Toplanan: ${state.off.b}/15 · Pip: ${pipCount(state, 'b')}`;

      if (!over) {
        if (isAI && turnSeat !== cfg.humanSeat) {
          statusEl.textContent = dice.length ? 'Yapay Zekâ hamle yapıyor…' : 'Yapay Zekâ zar atıyor…';
        } else if (isOnline && turnSeat !== cfg.seat) {
          statusEl.textContent = `${turnName} hamlesini yapıyor…`;
        } else if (!rolledDice.length) {
          statusEl.textContent = `Sıra ${turnName} · Zar atın`;
        } else if (turnReadyToCommit) {
          statusEl.textContent = `Hamle tamam · Onaylayın veya Geri Alın`;
        } else {
          statusEl.textContent = state.bar[state.turn] > 0
            ? `${turnName}: Bardan kırık pulu oyuna sokun (${dice.join(', ')})`
            : `${turnName}: Pul seçin veya sürükleyin · Kalan zar: ${dice.join(', ')}`;
        }
      }

      const canAct = canLocalAct();
      rollBtn.style.display = (!rolledDice.length || !canAct) ? '' : 'none';
      rollBtn.disabled = over || busy || !canAct || rolledDice.length > 0;

      commitBtn.style.display = turnReadyToCommit ? '' : 'none';
      undoStepBtn.disabled = over || busy || !canAct || turnHistory.length === 0;
      undoBtn.disabled = over || busy || !canAct || turnHistory.length === 0;

      if (rolledDice.length) {
        const remCopy = dice.slice();
        diceEl.innerHTML = rolledDice.map((d) => {
          const idx = remCopy.indexOf(d);
          const used = idx === -1;
          if (!used) remCopy.splice(idx, 1);
          return `<div class="bg-die ${used ? 'used' : ''}${rollAnim ? ' rolling' : ''}">${dieSvg(d)}</div>`;
        }).join('');
      } else {
        diceEl.innerHTML = '<span class="muted small">Zar bekleniyor</span>';
      }

      const topLeftIdx = [12, 13, 14, 15, 16, 17];
      const topRightIdx = [18, 19, 20, 21, 22, 23];
      const botLeftIdx = [11, 10, 9, 8, 7, 6];
      const botRightIdx = [5, 4, 3, 2, 1, 0];

      const topLeft = topLeftIdx.map((i) => renderPointHtml(i, true, steps, reachMap)).join('');
      const topRight = topRightIdx.map((i) => renderPointHtml(i, true, steps, reachMap)).join('');
      const botLeft = botLeftIdx.map((i) => renderPointHtml(i, false, steps, reachMap)).join('');
      const botRight = botRightIdx.map((i) => renderPointHtml(i, false, steps, reachMap)).join('');

      const barW = Array.from({ length: Math.min(4, state.bar.w) }, (_, idx) => `<span class="bg-checker w">${idx === 0 && state.bar.w > 4 ? `<span class="bg-stack">${state.bar.w}</span>` : ''}</span>`).join('');
      const barB = Array.from({ length: Math.min(4, state.bar.b) }, (_, idx) => `<span class="bg-checker b">${idx === 0 && state.bar.b > 4 ? `<span class="bg-stack">${state.bar.b}</span>` : ''}</span>`).join('');

      boardEl.innerHTML = `
        <div class="bg-half-wrap">
          ${renderRimNumbers(topLeftIdx)}
          <div class="bg-row">${topLeft}</div>
          <div class="bg-row">${botLeft}</div>
          ${renderRimNumbers(botLeftIdx)}
        </div>
        <button type="button" class="bg-bar ${selectedFrom === -1 ? 'sel' : ''}${hasBarSelect ? ' movable' : ''}" data-bar="1" aria-label="Kırık Taş Alanı (Bar)">
          <div class="bg-bar-side">${barB}</div>
          <span class="bg-bar-lbl">BAR</span>
          <div class="bg-bar-side">${barW}</div>
        </button>
        <div class="bg-half-wrap home">
          ${renderRimNumbers(topRightIdx)}
          <div class="bg-row">${topRight}</div>
          <div class="bg-row">${botRight}</div>
          ${renderRimNumbers(botRightIdx)}
        </div>
        <button type="button" class="bg-tray ${canBearNow ? 'target' : ''}" data-off="1" aria-label="Pul Toplama Alanı">
          <div class="bg-tray-box">
            <span class="bg-tray-lbl">S · ${state.off.b}</span>
            <div class="bg-off-well top">${renderTrayChips(state.off.b, 'b')}</div>
          </div>
          ${canBearNow ? `<span class="bg-target-badge">${bearTarget.diceUsed.join('+')}</span>` : ''}
          <div class="bg-tray-box">
            <div class="bg-off-well bot">${renderTrayChips(state.off.w, 'w')}</div>
            <span class="bg-tray-lbl">B · ${state.off.w}</span>
          </div>
        </button>`;
    }

    function passTurn() {
      dice = [];
      rolledDice = [];
      turnHistory = [];
      turnSteps = [];
      selectedFrom = null;
      state.turn = oppSide(state.turn);
      renderBoard();

      if (!over && isAI && (state.turn === 'w' ? 0 : 1) !== cfg.humanSeat) {
        triggerAITurn();
      }
    }

    function executePath(path) {
      turnHistory.push({
        state: cloneState(state),
        dice: dice.slice(),
        turnSteps: turnSteps.slice(),
        lastHighlight: { froms: lastHighlight.froms.slice(), tos: lastHighlight.tos.slice() },
      });

      const froms = [];
      const tos = [];
      let anyHit = false;
      for (let i = 0; i < path.length; i++) {
        const stp = path[i];
        const idx = dice.indexOf(stp.die);
        if (idx >= 0) dice.splice(idx, 1);
        state = applyStep(state, stp, state.turn);
        turnSteps.push(stp);
        if (stp.from >= 0) froms.push(stp.from);
        if (stp.to >= 0 && stp.to < 24) tos.push(stp.to);
        if (stp.hit) anyHit = true;
      }
      lastHighlight = { froms, tos };
      selectedFrom = null;
      anyHit ? Sound.correct() : Sound.click();

      // Eğer son pul toplandıysa turu doğrudan tamamla ve kazandır
      if (state.off.w >= 15 || state.off.b >= 15) {
        if (isOnline && cfg.room) cfg.room.send({ type: 'turn', steps: turnSteps });
        renderBoard();
        finishMatch(state.off.w >= 15 ? 'w' : 'b');
        return;
      }

      const nextSteps = legalNextSteps();
      if (dice.length && nextSteps.length) {
        if (state.bar[state.turn] > 0 && nextSteps.some((s) => s.from === -1)) selectedFrom = -1;
      }
      renderBoard();
    }

    function commitCurrentTurn() {
      if (over || busy || !canLocalAct() || !rolledDice.length || !turnSteps.length) return;
      Sound.click();
      if (isOnline && cfg.room) {
        cfg.room.send({ type: 'turn', steps: turnSteps });
      }
      passTurn();
    }

    function applyRolledDice(rolled, broadcast = true) {
      dice = rolled.slice();
      rolledDice = rolled.slice();
      turnHistory = [];
      turnSteps = [];
      rollAnim = true;
      addTimer(() => { rollAnim = false; }, 320);
      selectedFrom = state.bar[state.turn] > 0 ? -1 : null;
      Sound.click();

      if (broadcast && isOnline && cfg.room) {
        cfg.room.send({ type: 'roll', dice: rolled });
      }

      const steps = legalNextSteps();
      if (!steps.length) {
        renderBoard();
        statusEl.textContent = `${cfg.names[state.turn === 'w' ? 0 : 1]}: Geçerli hamle yok!`;
        busy = true;
        addTimer(() => { busy = false; passTurn(); }, 950);
        return;
      }
      renderBoard();
    }

    function playRemoteOrAISteps(stepsList, onDone) {
      busy = true;
      const list = stepsList.slice();
      let i = 0;
      function tick() {
        if (over) return;
        if (i >= list.length) {
          busy = false;
          if (state.off.w >= 15) { renderBoard(); finishMatch('w'); return; }
          if (state.off.b >= 15) { renderBoard(); finishMatch('b'); return; }
          onDone();
          return;
        }
        const stp = list[i++];
        const dIdx = dice.indexOf(stp.die);
        if (dIdx >= 0) dice.splice(dIdx, 1);
        state = applyStep(state, stp, state.turn);
        lastHighlight = {
          froms: stp.from >= 0 ? [stp.from] : [],
          tos: stp.to >= 0 && stp.to < 24 ? [stp.to] : [],
        };
        stp.hit ? Sound.correct() : Sound.click();
        renderBoard();
        addTimer(tick, 340);
      }
      addTimer(tick, 320);
    }

    function triggerAITurn() {
      if (over) return;
      busy = true;
      renderBoard();
      addTimer(() => {
        if (over) return;
        const rolled = rollDicePair();
        dice = rolled.slice();
        rolledDice = rolled.slice();
        rollAnim = true;
        addTimer(() => { rollAnim = false; }, 320);
        Sound.click();
        renderBoard();

        const plan = chooseTurnSequence(state, rolled, cfg.diff, state.turn);
        if (!plan || !plan.steps.length) {
          statusEl.textContent = 'Yapay Zekâ için geçerli hamle yok.';
          addTimer(() => { busy = false; passTurn(); }, 900);
          return;
        }
        playRemoteOrAISteps(plan.steps, passTurn);
      }, 420);
    }

    // --- Drag-and-Drop + Click-to-Move ---
    function clearDrag() {
      if (dragState && dragState.ghost) dragState.ghost.remove();
      dragState = null;
    }

    boardEl.addEventListener('pointerdown', (e) => {
      if (!canLocalAct() || !dice.length || e.button > 0) return;
      const steps = legalNextSteps();
      if (!steps.length) return;

      let from = null;
      const barEl = e.target.closest('[data-bar]');
      const ptEl = e.target.closest('[data-pt]');
      if (barEl && steps.some((s) => s.from === -1)) from = -1;
      else if (ptEl) {
        const pt = Number(ptEl.dataset.pt);
        if (steps.some((s) => s.from === pt)) from = pt;
      }
      if (from === null) return;
      clearDrag();
      dragState = { from, side: state.turn, startX: e.clientX, startY: e.clientY, active: false, ghost: null };
    });

    const onDocMove = (e) => {
      if (!dragState) return;
      if (!dragState.active && Math.hypot(e.clientX - dragState.startX, e.clientY - dragState.startY) > 7) {
        dragState.active = true;
        selectedFrom = dragState.from;
        const ghost = document.createElement('div');
        ghost.className = `bg-drag-ghost ${dragState.side}`;
        document.body.appendChild(ghost);
        dragState.ghost = ghost;
        renderBoard();
      }
      if (dragState.active && dragState.ghost) {
        dragState.ghost.style.transform = `translate(${e.clientX}px, ${e.clientY}px) translate(-50%, -50%)`;
      }
    };

    const onDocUp = (e) => {
      if (!dragState) return;
      const wasActive = dragState.active;
      const from = dragState.from;
      clearDrag();
      if (!wasActive) return;

      suppressNextClick = true;
      setTimeout(() => { suppressNextClick = false; }, 60);
      const targets = findReachableTargets(state, dice, from, state.turn);
      const elAt = document.elementFromPoint(e.clientX, e.clientY);
      const trayEl = elAt && elAt.closest && elAt.closest('[data-off]');
      const ptEl = elAt && elAt.closest && elAt.closest('[data-pt]');

      let dest = null;
      if (trayEl && boardEl.contains(trayEl)) dest = 99;
      else if (ptEl && boardEl.contains(ptEl)) dest = Number(ptEl.dataset.pt);

      if (dest !== null && dest !== from) {
        const match = targets.find((t) => t.to === dest);
        if (match) {
          executePath(match.path);
          return;
        }
      }
      renderBoard();
    };

    document.addEventListener('pointermove', onDocMove);
    document.addEventListener('pointerup', onDocUp);
    document.addEventListener('pointercancel', clearDrag);

    boardEl.addEventListener('click', (e) => {
      if (suppressNextClick) { suppressNextClick = false; return; }
      if (!canLocalAct() || !dice.length) return;
      const steps = legalNextSteps();
      const targets = selectedFrom !== null ? findReachableTargets(state, dice, selectedFrom, state.turn) : [];

      const tray = e.target.closest('[data-off]');
      if (tray && selectedFrom !== null) {
        const match = targets.find((t) => t.to === 99);
        if (match) executePath(match.path);
        return;
      }

      const bar = e.target.closest('[data-bar]');
      if (bar) {
        if (steps.some((s) => s.from === -1)) {
          selectedFrom = selectedFrom === -1 ? null : -1;
          Sound.click();
          renderBoard();
        }
        return;
      }

      const ptBtn = e.target.closest('[data-pt]');
      if (!ptBtn) return;
      const pt = Number(ptBtn.dataset.pt);

      if (selectedFrom !== null && pt !== selectedFrom) {
        const match = targets.find((t) => t.to === pt);
        if (match) {
          executePath(match.path);
          return;
        }
      }

      if (steps.some((s) => s.from === pt)) {
        selectedFrom = selectedFrom === pt ? null : pt;
        Sound.click();
        renderBoard();
      } else if (selectedFrom !== null) {
        selectedFrom = null;
        renderBoard();
      }
    });

    rollBtn.addEventListener('click', () => {
      if (!canLocalAct() || rolledDice.length) return;
      applyRolledDice(rollDicePair(), true);
    });

    commitBtn.addEventListener('click', commitCurrentTurn);

    undoStepBtn.addEventListener('click', () => {
      if (over || busy || !canLocalAct() || !turnHistory.length) return;
      Sound.click();
      const prev = turnHistory.pop();
      state = prev.state;
      dice = prev.dice;
      turnSteps = prev.turnSteps;
      lastHighlight = prev.lastHighlight;
      selectedFrom = state.bar[state.turn] > 0 ? -1 : null;
      renderBoard();
    });

    undoBtn.addEventListener('click', () => {
      if (over || busy || !canLocalAct() || !turnHistory.length) return;
      Sound.click();
      const first = turnHistory[0];
      turnHistory = [];
      state = first.state;
      dice = first.dice;
      turnSteps = [];
      lastHighlight = first.lastHighlight;
      selectedFrom = state.bar[state.turn] > 0 ? -1 : null;
      renderBoard();
    });

    el.querySelector('#bg-resign').addEventListener('click', () => {
      if (over) return;
      app.confirm('Maçı terk etmek istediğine emin misin?', () => {
        if (isOnline && cfg.room) cfg.room.send({ type: 'resign', seat: cfg.seat });
        const loserSeat = isAI ? cfg.humanSeat : isOnline ? cfg.seat : (state.turn === 'w' ? 0 : 1);
        const winnerSide = loserSeat === 0 ? 'b' : 'w';
        finishMatch(winnerSide, 'Rakip terk etti');
      });
    });

    if (isOnline && cfg.room) {
      const offAction = cfg.room.on('action', ({ seat, action }) => {
        if (seat === cfg.seat || !action || over) return;
        if (action.type === 'roll' && Array.isArray(action.dice)) {
          applyRolledDice(action.dice, false);
        } else if (action.type === 'turn' && Array.isArray(action.steps)) {
          playRemoteOrAISteps(action.steps, passTurn);
        } else if (action.type === 'resign') {
          const winnerSide = cfg.seat === 0 ? 'w' : 'b';
          finishMatch(winnerSide, 'Rakip terk etti');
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
      clearTimers();
      clearDrag();
      document.removeEventListener('pointermove', onDocMove);
      document.removeEventListener('pointerup', onDocUp);
      document.removeEventListener('pointercancel', clearDrag);
      cleanupRoom();
    });

    renderBoard();

    if (isAI && cfg.humanSeat === 1) {
      triggerAITurn();
    }
  }

  App.register(game);
})();
