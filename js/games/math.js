/* HIZLI MATEMATİK: 60 saniye dört işlem yarışı + 5 sayıyla "Hedef Sayı" en kısa yol modu */
(function () {
  const DURATION = 60;
  const TARGET_ROUNDS = 5, TARGET_TIME = 75;

  const game = {
    id: 'math',
    name: 'Hızlı Matematik',
    icon: '🔢',
    desc: '60 sn dört işlem yarışı veya 5 sayıyla Hedef Sayı modu!',
    colors: ['#3b82f6', '#1d4ed8'],

    start(app) {
      let diff = 'normal';
      const el = app.intro(game, `
        <ul>
          <li><b>Klasik Mod (Kolay / Normal / Zor):</b> 60 saniyede ardı ardına dört işlem sorularını çöz, seri çarpanı kazan.</li>
          <li><b>Hedef Sayı (5 Sayı):</b> Verilen <b>5 sayıyı</b> (+, −, ×, ÷) ile birleştirerek hedef sayıya ulaş. Her sayı en fazla 1 kez kullanılır; tüm sayıları kullanmak zorunda değilsin.</li>
          <li>Hedefe <b>en kısa işlem yolundan</b> ulaşana <b>+100 ekstra bonus</b>.</li>
        </ul>`, () => (diff === 'target' ? playTarget(app) : play(app, diff)), `
        <div class="choice-title">Mod / Zorluk</div>
        <div class="choices">
          <button class="choice" data-d="easy"><span class="diff" data-l="1"><i></i><i></i><i></i></span>Kolay<small>Toplama & çıkarma</small></button>
          <button class="choice active" data-d="normal"><span class="diff" data-l="2"><i></i><i></i><i></i></span>Normal<small>+, −, ×</small></button>
          <button class="choice" data-d="hard"><span class="diff" data-l="3"><i></i><i></i><i></i></span>Zor<small>+, −, ×, ÷</small></button>
          <button class="choice" data-d="target">Hedef Sayı<small>5 sayıyla en kısa yol</small></button>
        </div>`);
      el.querySelectorAll('[data-d]').forEach((b) => b.addEventListener('click', () => {
        Sound.click();
        diff = b.dataset.d;
        el.querySelectorAll('[data-d]').forEach((x) => x.classList.toggle('active', x === b));
      }));
    },
  };

  function makeQuestion(diff) {
    let a, b, ans, expr;
    const ops = diff === 'easy' ? ['+', '-'] : diff === 'normal' ? ['+', '-', '×'] : ['+', '-', '×', '÷'];
    const op = ops[U.rand(0, ops.length - 1)];

    if (op === '+') {
      const max = diff === 'easy' ? 25 : diff === 'normal' ? 60 : 120;
      a = U.rand(4, max); b = U.rand(4, max); ans = a + b;
    } else if (op === '-') {
      const max = diff === 'easy' ? 30 : diff === 'normal' ? 75 : 150;
      a = U.rand(10, max); b = U.rand(3, a); ans = a - b;
    } else if (op === '×') {
      a = U.rand(3, diff === 'hard' ? 16 : 12);
      b = U.rand(2, diff === 'hard' ? 12 : 9);
      ans = a * b;
    } else {
      b = U.rand(2, 12);
      ans = U.rand(3, 18);
      a = b * ans;
    }
    expr = `${a} ${op} ${b} = ?`;

    const set = new Set([ans]);
    const deltas = [-10, -5, -3, -2, -1, 1, 2, 3, 5, 10];
    while (set.size < 4) {
      const cand = ans + deltas[U.rand(0, deltas.length - 1)];
      if (cand >= 0 && cand !== ans) set.add(cand);
    }
    const opts = U.shuffle([...set]);
    return { expr, opts, a: opts.indexOf(ans) };
  }

  /* 5 sayıyla hedef sayıya ulaşma bulmacası üreticisi + en kısa yol BFS çözücüsü */
  function makeTargetPuzzle() {
    const bigs = [10, 15, 20, 25, 50, 75];
    const smalls = [1, 2, 3, 4, 5, 6, 7, 8, 9];

    for (let attempt = 0; attempt < 25; attempt++) {
      const nums = [bigs[U.rand(0, bigs.length - 1)], ...U.sample(smalls, 4)].sort((a, b) => b - a);
      const reached = new Map(); // value -> { depth, steps }
      const visited = new Set([nums.slice().sort((a, b) => a - b).join(',')]);
      let frontier = [{ arr: nums.slice(), steps: [] }];

      for (let depth = 1; depth <= 4; depth++) {
        const next = [];
        for (const node of frontier) {
          const arr = node.arr;
          for (let i = 0; i < arr.length; i++) {
            for (let j = i + 1; j < arr.length; j++) {
              const a = arr[i], b = arr[j];
              const hi = Math.max(a, b), lo = Math.min(a, b);
              const rest = arr.filter((_, k) => k !== i && k !== j);
              const ops = [
                [hi + lo, `${hi} + ${lo} = ${hi + lo}`],
              ];
              if (hi > lo) ops.push([hi - lo, `${hi} − ${lo} = ${hi - lo}`]);
              if (lo > 1 && hi * lo <= 3000) ops.push([hi * lo, `${hi} × ${lo} = ${hi * lo}`]);
              if (lo > 1 && hi % lo === 0) ops.push([hi / lo, `${hi} ÷ ${lo} = ${hi / lo}`]);

              for (const [res, label] of ops) {
                const steps = node.steps.concat(label);
                if (res >= 105 && res <= 950 && !reached.has(res)) {
                  reached.set(res, { depth, steps });
                }
                if (rest.length > 0 && depth < 4) {
                  const nextArr = rest.concat(res).sort((x, y) => x - y);
                  const key = nextArr.join(',');
                  if (!visited.has(key)) {
                    visited.add(key);
                    next.push({ arr: nextArr, steps });
                  }
                }
              }
            }
          }
        }
        frontier = next;
      }

      const preferred = [...reached.entries()].filter(([, info]) => info.depth === 3 || info.depth === 4);
      const fallback = [...reached.entries()].filter(([, info]) => info.depth >= 2);
      const pool = preferred.length ? preferred : fallback;
      if (pool.length) {
        const [target, info] = pool[U.rand(0, pool.length - 1)];
        return { nums, target, optimalSteps: info.depth, solution: info.steps };
      }
    }
    return {
      nums: [25, 8, 6, 4, 2],
      target: 212,
      optimalSteps: 2,
      solution: ['25 × 8 = 200', '200 + 12 ...'],
    };
  }

  function play(app, diff) {
    let q = null, score = 0, correct = 0, wrong = 0, streak = 0, best = 0, finished = false, busy = false;
    const diffNames = { easy: 'Kolay', normal: 'Normal', hard: 'Zor' };

    const el = app.render(`
      ${app.header(game.name, { right: '<span class="pill" id="time">60</span><span class="pill" id="score">0</span>' })}
      <div class="content">
        <div class="timebar"><div id="tbar" style="width:100%"></div></div>
        <div class="question-card" id="card">
          <span class="qcat">${diffNames[diff]}</span>
          <span class="math-expr" id="expr"></span>
        </div>
        <div class="options" id="opts"></div>
        <div class="feedback" id="fb"></div>
        <div class="tf-streak" id="streak"></div>
      </div>`);
    const $ = (s) => el.querySelector(s);

    const timer = U.timer(DURATION, (r) => {
      $('#time').textContent = Math.ceil(r);
      $('#time').classList.toggle('warn', r <= 10);
      $('#tbar').style.width = (r / DURATION) * 100 + '%';
      $('#tbar').style.background = r < 10 ? 'var(--red)' : r < 25 ? 'var(--yellow)' : 'var(--green)';
    }, finish);

    const onKey = (e) => {
      const k = { 1: 0, 2: 1, 3: 2, 4: 3 }[e.key];
      if (k !== undefined) answer(k);
    };
    document.addEventListener('keydown', onKey);
    app.setCleanup(() => { timer.stop(); document.removeEventListener('keydown', onKey); });
    app.bindBack(el, 'Turu bitirmeden çıkmak istiyor musun?');

    const mult = () => 1 + Math.floor(streak / 4);

    function show() {
      q = makeQuestion(diff);
      $('#expr').textContent = q.expr;
      $('#opts').innerHTML = q.opts.map((v, k) =>
        `<button class="option" data-k="${k}"><span class="key">${k + 1}</span><span>${v}</span></button>`).join('');
      $('#opts').querySelectorAll('.option').forEach((b) => b.addEventListener('click', () => answer(+b.dataset.k)));
    }

    function answer(k) {
      if (finished || busy) return;
      const card = $('#card');
      card.classList.remove('flash-ok', 'flash-no');
      void card.offsetWidth;
      if (k === q.a) {
        streak++; correct++;
        best = Math.max(best, streak);
        const pts = (diff === 'hard' ? 20 : diff === 'normal' ? 15 : 10) * mult();
        score += pts;
        card.classList.add('flash-ok');
        Sound.correct(); U.vibrate(20);
        $('#fb').className = 'feedback ok';
        $('#fb').textContent = `+${pts} puan`;
      } else {
        streak = 0; wrong++;
        timer.add(-2);
        card.classList.add('flash-no');
        Sound.wrong(); U.vibrate([60, 30, 60]);
        $('#fb').className = 'feedback no';
        $('#fb').textContent = `−2 sn · Doğrusu: ${q.opts[q.a]}`;
      }
      $('#score').textContent = U.formatNumber(score);
      $('#streak').innerHTML = streak >= 2 ? `Seri: <b>${streak}</b> · Çarpan <b>×${mult()}</b>` : '';
      busy = true;
      setTimeout(() => { busy = false; if (!finished && timer.remaining > 0) show(); }, 220);
    }

    function finish() {
      if (finished) return;
      finished = true;
      timer.stop();
      const total = correct + wrong;
      app.result({
        gameId: game.id,
        score,
        win: correct >= 8,
        emoji: correct >= 20 ? '🧮' : correct >= 10 ? '⚡' : '🔢',
        title: 'Süre doldu!',
        detail: `${diffNames[diff]} · ${correct}D ${wrong}Y`,
        stats: [['Doğru', correct], ['Yanlış', wrong], ['İsabet', total ? `%${Math.round((correct / total) * 100)}` : '-'], ['En uzun seri', best]],
      });
    }

    show();
    timer.start();
  }

  function playTarget(app) {
    let r = 0, score = 0, solved = 0, optimalCount = 0, locked = false, timer = null;
    let puzzle = null, cards = [], steps = [], history = [], pickA = null, pickOp = null;

    const el = app.render(`
      ${app.header('Hedef Sayı', { right: '<span class="pill" id="time">75</span><span class="pill" id="score">0</span>' })}
      <div class="content">
        <div class="progress"><div id="prog"></div></div>
        <div class="target-hero">
          <div class="th-top">
            <span class="muted small" id="rcount"></span>
            <span class="pill" id="optinfo"></span>
          </div>
          <div class="th-val" id="tval"></div>
        </div>
        <div class="num-grid" id="nums"></div>
        <div class="op-row" id="ops">
          ${['+', '−', '×', '÷'].map((op) => `<button class="op-btn" data-op="${op}">${op}</button>`).join('')}
        </div>
        <div class="step-log" id="steps"></div>
        <div class="feedback" id="fb"></div>
        <div class="target-sol" id="msol" style="display:none"></div>
        <div class="wg-actions" id="mactions" style="margin-top:auto;padding-top:10px">
          <button class="btn ghost" id="mundo">${Icons.svg('undo', 15)} Geri Al</button>
          <button class="btn ghost" id="mreset">${Icons.svg('reset', 15)} Sıfırla</button>
          <button class="btn ghost" id="mskip">${Icons.svg('skip', 15)} Çözümü Gör</button>
        </div>
        <button class="btn primary block" id="mnext" style="display:none;margin-top:auto">Sonraki Soru</button>
      </div>`);
    const $ = (s) => el.querySelector(s);

    const onKey = (e) => {
      if (e.key === 'Enter' && locked && $('#mnext').style.display !== 'none') {
        e.preventDefault();
        goNext();
      }
    };
    document.addEventListener('keydown', onKey);
    app.setCleanup(() => {
      timer && timer.stop();
      document.removeEventListener('keydown', onKey);
    });
    app.bindBack(el, 'Oyundan çıkmak istiyor musun?');

    function startRound() {
      locked = false;
      puzzle = makeTargetPuzzle();
      cards = puzzle.nums.map((v, idx) => ({ id: idx, val: v, derived: false }));
      steps = [];
      history = [];
      pickA = null;
      pickOp = null;
      $('#prog').style.width = (r / TARGET_ROUNDS) * 100 + '%';
      $('#rcount').textContent = `Tur ${r + 1}/${TARGET_ROUNDS}`;
      $('#optinfo').textContent = `En kısa yol: ${puzzle.optimalSteps} işlem`;
      $('#tval').textContent = puzzle.target;
      $('#fb').textContent = '';
      $('#fb').className = 'feedback';
      $('#msol').style.display = 'none';
      $('#msol').innerHTML = '';
      $('#mactions').style.display = '';
      $('#mnext').style.display = 'none';

      if (timer) timer.stop();
      timer = U.timer(TARGET_TIME, (rem) => {
        $('#time').textContent = Math.ceil(rem);
        $('#time').classList.toggle('warn', rem <= 12);
      }, () => revealSolution('Süre doldu'));
      $('#time').textContent = TARGET_TIME;
      $('#time').classList.remove('warn');
      timer.start();
      draw();
    }

    function draw() {
      $('#nums').innerHTML = cards.map((c, idx) => `
        <button class="num-card ${c.derived ? 'derived' : ''} ${pickA === idx ? 'selected' : ''}" data-i="${idx}">
          ${c.val}
        </button>`).join('');
      el.querySelectorAll('.op-btn').forEach((b) => b.classList.toggle('active', b.dataset.op === pickOp));
      $('#steps').innerHTML = steps.length
        ? steps.map((s, k) => `<div class="step-chip">${k + 1}. ${U.esc(s)}</div>`).join('')
        : '<span class="muted small">Önce bir sayıya, ardından işleme ve ikinci sayıya dokun.</span>';
      $('#mundo').disabled = history.length === 0 || locked;
      $('#mreset').disabled = history.length === 0 || locked;
      $('#mskip').disabled = locked;
    }

    $('#nums').addEventListener('click', (e) => {
      const b = e.target.closest('[data-i]');
      if (!b || locked) return;
      const idx = +b.dataset.i;
      if (pickA === null || pickOp === null) {
        pickA = pickA === idx && pickOp === null ? null : idx;
        Sound.click();
        return draw();
      }
      if (pickA === idx) {
        pickA = null; pickOp = null;
        Sound.click();
        return draw();
      }
      applyOp(pickA, idx, pickOp);
    });

    $('#ops').addEventListener('click', (e) => {
      const b = e.target.closest('[data-op]');
      if (!b || locked) return;
      if (pickA === null && cards.length > 0) pickA = 0;
      pickOp = pickOp === b.dataset.op ? null : b.dataset.op;
      Sound.click();
      draw();
    });

    function applyOp(ia, ib, op) {
      const a = cards[ia].val, b = cards[ib].val;
      const hi = Math.max(a, b), lo = Math.min(a, b);
      let res = null;
      if (op === '+') res = a + b;
      else if (op === '−') {
        if (hi === lo) { Sound.wrong(); $('#fb').className = 'feedback no'; $('#fb').textContent = 'Sonuç 0 olamaz!'; return; }
        res = hi - lo;
      } else if (op === '×') {
        res = a * b;
      } else if (op === '÷') {
        if (lo === 0 || hi % lo !== 0) { Sound.wrong(); $('#fb').className = 'feedback no'; $('#fb').textContent = 'Tam bölünmüyor!'; return; }
        res = hi / lo;
      }

      history.push({ cards: cards.map((c) => ({ ...c })), steps: steps.slice() });
      const label = (op === '−' || op === '÷') ? `${hi} ${op} ${lo} = ${res}` : `${a} ${op} ${b} = ${res}`;
      steps.push(label);
      const nextCards = cards.filter((_, k) => k !== ia && k !== ib);
      nextCards.push({ id: Date.now(), val: res, derived: true });
      cards = nextCards;
      pickA = null;
      pickOp = null;
      $('#fb').textContent = '';

      if (res === puzzle.target) {
        locked = true;
        timer.stop();
        solved++;
        const usedSteps = steps.length;
        const isOpt = usedSteps <= puzzle.optimalSteps;
        if (isOpt) optimalCount++;
        const shortBonus = isOpt ? 100 : usedSteps === puzzle.optimalSteps + 1 ? 40 : 0;
        const timeBonus = Math.floor(timer.remaining) * 2;
        const pts = 150 + shortBonus + timeBonus;
        score += pts;
        $('#score').textContent = U.formatNumber(score);
        Sound.correct(); U.vibrate(40);
        endRound({
          won: true,
          title: isOpt ? 'En kısa yoldan buldun' : 'Hedefe ulaştın',
          pts,
          isOpt,
        });
        return;
      }

      Sound.click();
      draw();
    }

    $('#mundo').addEventListener('click', () => {
      if (!history.length || locked) return;
      const prev = history.pop();
      cards = prev.cards;
      steps = prev.steps;
      pickA = null; pickOp = null;
      $('#fb').textContent = '';
      Sound.click();
      draw();
    });

    $('#mreset').addEventListener('click', () => {
      if (!history.length || locked) return;
      cards = puzzle.nums.map((v, idx) => ({ id: idx, val: v, derived: false }));
      steps = []; history = []; pickA = null; pickOp = null;
      $('#fb').textContent = '';
      Sound.click();
      draw();
    });

    function endRound({ won, title, pts = 0, isOpt = false }) {
      if (locked) return;
      locked = true;
      timer && timer.stop();
      const sol = $('#msol');
      sol.className = 'target-sol ' + (won ? 'ok' : 'no');
      const showPlayerSteps = won && !isOpt && steps.length;
      sol.innerHTML = `
        <div class="sol-title">${U.esc(title)}${pts ? ` (+${pts} puan)` : ''}</div>
        ${showPlayerSteps ? `<div class="sol-sub muted small">Senin çözümün (${steps.length} işlem): ${U.esc(steps.join(' → '))}</div>` : ''}
        <div class="sol-sub small"><strong>En kısa çözüm (${puzzle.optimalSteps} işlem):</strong></div>
        <div class="sol-steps">${puzzle.solution.map((s, k) => `<div class="step-chip">${k + 1}. ${U.esc(s)}</div>`).join('')}</div>`;
      sol.style.display = 'block';
      $('#fb').textContent = '';
      $('#mactions').style.display = 'none';
      const nextBtn = $('#mnext');
      nextBtn.textContent = r + 1 < TARGET_ROUNDS ? 'Sonraki Soru' : 'Sonucu Gör';
      nextBtn.style.display = 'block';
      $('#prog').style.width = ((r + 1) / TARGET_ROUNDS) * 100 + '%';
      draw();
    }

    function revealSolution(prefix) {
      if (locked) return;
      Sound.wrong(); U.vibrate(60);
      endRound({ won: false, title: prefix });
    }

    function goNext() {
      if (!locked) return;
      Sound.click();
      r++;
      if (r < TARGET_ROUNDS) startRound(); else finishTarget();
    }

    $('#mskip').addEventListener('click', () => revealSolution('Çözüm gösterildi'));
    $('#mnext').addEventListener('click', goNext);

    function finishTarget() {
      app.result({
        gameId: game.id,
        score,
        win: solved >= 3,
        emoji: optimalCount >= 3 ? '🧠' : solved >= 3 ? '🎯' : '🔢',
        title: solved === TARGET_ROUNDS ? 'Tüm hedeflere ulaştın!' : 'Hedef Sayı turu bitti!',
        detail: `Hedef Sayı · ${solved}/${TARGET_ROUNDS} (${optimalCount} en kısa)`,
        stats: [['Çözülen', `${solved}/${TARGET_ROUNDS}`], ['En kısa yol', optimalCount], ['Puan', U.formatNumber(score)]],
      });
    }

    startRound();
  }

  App.register(game);
})();
