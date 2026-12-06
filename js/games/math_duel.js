/* HIZLI MATEMATİK DÜELLOSU: aynı cihazda çift taraflı hız yarışı, online odada eşzamanlı hız yarışı */
(function () {
  const TOTAL = 12, PER_Q = 10;

  const game = {
    id: 'math_duel',
    name: 'Hızlı Matematik',
    icon: '🔢',
    desc: '12 dört işlem sorusunda rakibinden önce doğru sonucu işaretle.',
    colors: ['#3b82f6', '#1e40af'],

    start(app) {
      Duel.setup(app, game, {
        parentId: 'math',
        rules: `<ul>
          <li><b>12 tur</b> dört işlem (<b>+, −, ×, ÷</b>) sorusu.</li>
          <li><b>Aynı Cihazda:</b> İki oyuncunun kendi 4’lü cevap paneli aynı anda açıktır. Önce doğru cevaba basan <b>+100 puan</b> alır; yanlış basan o tur kilitlenir.</li>
          <li>Klavyede 1. oyuncu <b>1–4</b>, 2. oyuncu <b>7–0</b> tuşlarını kullanabilir.</li>
          <li><b>Online Odada:</b> Her turda hızlı doğru <b>+100</b>, ikinci doğru <b>+50</b> kazanır.</li>
        </ul>`,
      }, (ctx) => play(app, ctx));
    },
  };

  function makeQ(round) {
    const ops = round < 4 ? ['+', '−'] : round < 8 ? ['+', '−', '×'] : ['+', '−', '×', '÷'];
    const op = ops[U.rand(0, ops.length - 1)];
    let a, b, ans;
    if (op === '+') { a = U.rand(12, 65); b = U.rand(8, 55); ans = a + b; }
    else if (op === '−') { a = U.rand(25, 95); b = U.rand(8, a - 2); ans = a - b; }
    else if (op === '×') { a = U.rand(4, 14); b = U.rand(3, 12); ans = a * b; }
    else { b = U.rand(3, 12); ans = U.rand(3, 16); a = b * ans; }

    const opts = new Set([ans]);
    while (opts.size < 4) {
      const d = U.rand(-9, 9) || 3;
      const cand = ans + d;
      if (cand > 0 && cand !== ans) opts.add(cand);
    }
    const o = U.shuffle([...opts]);
    return { text: `${a} ${op} ${b} = ?`, o, a: o.indexOf(ans) };
  }

  function play(app, ctx) {
    const isOnline = ctx.mode === 'online';
    const isHost = !isOnline || ctx.seat === 0;
    const names = ctx.names;

    const el = app.render(`
      ${app.header(game.name, { right: '<span class="pill" id="mdround">1/12</span>' })}
      <div class="content">
        <div id="mdscore"></div>
        <div class="timebar"><div id="mdbar" style="width:100%"></div></div>
        <div class="question-card"><span class="math-expr" id="mdexpr">...</span></div>
        <div class="split-duel" id="mdsplit" style="display:none">
          <div class="split-col p1">
            <div class="split-head">${U.esc(names[0])} <small class="muted">1–4</small></div>
            <div class="split-opts" id="mdo0"></div>
          </div>
          <div class="split-col p2">
            <div class="split-head">${U.esc(names[1])} <small class="muted">7–0</small></div>
            <div class="split-opts" id="mdo1"></div>
          </div>
        </div>
        <div class="options" id="mdonlineopts" style="display:none"></div>
        <div class="feedback" id="mdfb"></div>
      </div>`);

    const $ = (s) => el.querySelector(s);
    let S = null, tmr = null, nextT = null, qStart = 0;

    function finish() {
      Duel.result(app, {
        gameId: 'math',
        names,
        scores: S.scores,
        detail: `${TOTAL} soru`,
        stats: [
          [`${names[0]} Doğru`, S.wins[0]],
          [`${names[1]} Doğru`, S.wins[1]],
        ],
        onReplay: () => Duel.start(app, 'math'),
      });
    }

    function render() {
      if (!S) return;
      $('#mdround').textContent = `${Math.min(S.i + 1, TOTAL)}/${TOTAL}`;
      $('#mdscore').innerHTML = Duel.scoreboard(names, S.scores, -1, `${Math.min(S.i + 1, TOTAL)}/${TOTAL}`);
      const q = S.questions[S.i];
      if (!q) return;
      $('#mdexpr').textContent = q.text;

      if (!isOnline) {
        $('#mdsplit').style.display = '';
        $('#mdonlineopts').style.display = 'none';
        [0, 1].forEach((seat) => {
          const box = seat === 0 ? $('#mdo0') : $('#mdo1');
          const disabled = S.locked[seat] || S.resolved;
          box.innerHTML = q.o.map((val, k) => {
            const cls = ['split-btn'];
            if (S.resolved && k === q.a) cls.push('correct');
            else if (S.picked[seat] === k && k !== q.a) cls.push('wrong');
            return `<button type="button" class="${cls.join(' ')}" data-s="${seat}" data-k="${k}" ${disabled ? 'disabled' : ''}>${val}</button>`;
          }).join('');
        });
      } else {
        $('#mdsplit').style.display = 'none';
        $('#mdonlineopts').style.display = '';
        const myAns = S.ans[ctx.seat];
        const can = !S.resolved && !myAns;
        $('#mdonlineopts').innerHTML = q.o.map((val, k) => {
          const cls = ['option'];
          if (S.resolved && k === q.a) cls.push('correct');
          else if (S.resolved && ((S.ans[0] && S.ans[0].k === k) || (S.ans[1] && S.ans[1].k === k))) cls.push('wrong');
          else if (myAns && myAns.k === k) cls.push('selected');
          return `<button type="button" class="${cls.join(' ')}" data-ok="${k}" ${can ? '' : 'disabled'}>
            <span class="key">${'ABCD'[k]}</span><span>${val}</span>
          </button>`;
        }).join('');
      }
      $('#mdfb').textContent = S.msg || '';
      $('#mdfb').className = 'feedback ' + (S.fbCls || '');
    }

    function startTimer() {
      tmr && tmr.stop();
      $('#mdbar').style.width = '100%';
      $('#mdbar').style.background = 'var(--accent)';
      tmr = U.timer(PER_Q, (r) => {
        $('#mdbar').style.width = (r / PER_Q) * 100 + '%';
        $('#mdbar').style.background = r < 3 ? 'var(--error)' : 'var(--accent)';
      }, () => {
        if (!isOnline) resolveLocal(-1);
        else if (isHost) resolveOnline();
      });
      tmr.start();
    }

    function startRound() {
      S.locked = [false, false];
      S.picked = [-1, -1];
      S.ans = [null, null];
      S.resolved = false;
      S.msg = '';
      S.fbCls = '';
      qStart = Date.now();
      render();
      if (isOnline && isHost) ctx.room.setState(S);
      startTimer();
    }

    function pickLocal(seat, k) {
      if (S.resolved || S.locked[seat]) return;
      const q = S.questions[S.i];
      S.picked[seat] = k;
      if (k === q.a) {
        tmr && tmr.stop();
        Sound.correct();
        S.scores[seat] += 100;
        S.wins[seat]++;
        resolveLocal(seat);
      } else {
        Sound.wrong();
        S.locked[seat] = true;
        if (S.locked[0] && S.locked[1]) {
          tmr && tmr.stop();
          resolveLocal(-1);
        } else {
          S.msg = `${names[seat]} yanıldı`;
          S.fbCls = 'no';
          render();
        }
      }
    }

    function resolveLocal(winner) {
      if (S.resolved) return;
      S.resolved = true;
      const ans = S.questions[S.i].o[S.questions[S.i].a];
      S.msg = winner >= 0 ? `${names[winner]} kaptı (+100)` : `Doğru cevap: ${ans}`;
      S.fbCls = winner >= 0 ? 'ok' : 'no';
      render();
      nextT = setTimeout(() => {
        if (S.i + 1 >= TOTAL) finish();
        else { S.i++; startRound(); }
      }, 1000);
    }

    function submitOnline(seat, k, ms) {
      if (!S || S.resolved) return;
      if (!isHost) {
        ctx.room.send({ type: 'ans', k, ms });
        return;
      }
      if (S.ans[seat]) return;
      S.ans[seat] = { k, ms };
      if (S.ans[0] && S.ans[1]) resolveOnline();
      else { ctx.room.setState(S); render(); }
    }

    function resolveOnline() {
      if (!isHost || S.resolved) return;
      tmr && tmr.stop();
      S.resolved = true;
      const q = S.questions[S.i];
      const ok0 = S.ans[0] && S.ans[0].k === q.a;
      const ok1 = S.ans[1] && S.ans[1].k === q.a;
      if (ok0 && ok1) {
        const f0 = S.ans[0].ms <= S.ans[1].ms;
        S.scores[0] += f0 ? 100 : 50;
        S.scores[1] += f0 ? 50 : 100;
        S.wins[0]++; S.wins[1]++;
        S.msg = `İkisi de bildi · ${f0 ? names[0] : names[1]} daha hızlı (+100)`;
        S.fbCls = 'ok';
      } else if (ok0 || ok1) {
        const w = ok0 ? 0 : 1;
        S.scores[w] += 100;
        S.wins[w]++;
        S.msg = `${names[w]} doğru bildi (+100)`;
        S.fbCls = 'ok';
      } else {
        S.msg = `Doğru cevap: ${q.o[q.a]}`;
        S.fbCls = 'no';
      }
      ctx.room.setState(S);
      render();
      nextT = setTimeout(() => {
        if (S.i + 1 >= TOTAL) {
          S.done = true;
          ctx.room.setState(S);
          finish();
        } else {
          S.i++;
          startRound();
        }
      }, 1300);
    }

    $('#mdsplit').addEventListener('click', (e) => {
      const b = e.target.closest('[data-s]');
      if (b && !b.disabled) pickLocal(+b.dataset.s, +b.dataset.k);
    });

    $('#mdonlineopts').addEventListener('click', (e) => {
      const b = e.target.closest('[data-ok]');
      if (b && !b.disabled) {
        Sound.click();
        submitOnline(ctx.seat, +b.dataset.ok, Date.now() - qStart);
      }
    });

    const onKey = (e) => {
      if (!S || S.resolved) return;
      if (!isOnline) {
        const p1 = { 1: 0, 2: 1, 3: 2, 4: 3 };
        const p2 = { 7: 0, 8: 1, 9: 2, 0: 3 };
        if (p1[e.key] !== undefined) pickLocal(0, p1[e.key]);
        else if (p2[e.key] !== undefined) pickLocal(1, p2[e.key]);
      } else {
        const map = { 1: 0, 2: 1, 3: 2, 4: 3 };
        if (map[e.key] !== undefined && !S.ans[ctx.seat]) {
          Sound.click();
          submitOnline(ctx.seat, map[e.key], Date.now() - qStart);
        }
      }
    };
    document.addEventListener('keydown', onKey);

    app.setCleanup(() => {
      tmr && tmr.stop();
      clearTimeout(nextT);
      document.removeEventListener('keydown', onKey);
      if (ctx.room) ctx.room.close();
    });
    app.bindBack(el, 'Düellodan çıkmak istiyor musun?');

    if (isOnline) {
      const applyRemote = (payload) => {
        if (!payload || !payload.state || isHost) return;
        const prevIdx = S ? S.i : -1;
        const prevRes = S ? S.resolved : true;
        S = payload.state;
        render();
        if (S.done) { tmr && tmr.stop(); nextT = setTimeout(finish, 900); return; }
        if (!S.resolved && (S.i !== prevIdx || prevRes)) {
          qStart = Date.now();
          startTimer();
        } else if (S.resolved) {
          tmr && tmr.stop();
        }
      };
      ctx.room.on('sync', applyRemote);
      ctx.room.on('state', applyRemote);
      if (isHost) {
        ctx.room.on('action', ({ seat, action }) => {
          if (action && action.type === 'ans') submitOnline(seat, action.k, action.ms || 5000);
        });
      }
    }

    if (isHost) {
      const qs = [...Array(TOTAL).keys()].map((i) => makeQ(i));
      S = { i: 0, questions: qs, scores: [0, 0], wins: [0, 0], locked: [false, false], picked: [-1, -1], ans: [null, null], resolved: false, done: false, msg: '', fbCls: '' };
      startRound();
    }
  }

  Duel.register('math', (app) => game.start(app));
})();
