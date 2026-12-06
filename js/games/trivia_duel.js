/* TRIVIA DÜELLOSU: aynı cihazda zil yarışı (A / L), online odada eşzamanlı hız yarışı */
(function () {
  const TOTAL = 10, PER_Q = 15;

  const game = {
    id: 'trivia_duel',
    name: 'Bilgi Yarışması',
    icon: '⚔️',
    desc: '10 genel kültür sorusunda önce doğru yanıtlayan puanları toplar.',
    colors: ['#8b5cf6', '#6d28d9'],

    start(app) {
      Duel.setup(app, game, {
        parentId: 'quiz',
        rules: `<ul>
          <li><b>10 tur</b> karışık kategori genel kültür sorusu.</li>
          <li><b>Aynı Cihazda:</b> Soruyu gördüğünde kendi ziline bas (1. Oyuncu: <b>A</b>, 2. Oyuncu: <b>L</b> veya ekrandaki buton) ve 6 saniyede yanıtla.</li>
          <li>Doğru cevap <b>+100 puan</b>; yanlışta <b>-30 puan</b> ve rakibe çalma şansı doğar.</li>
          <li><b>Online Odada:</b> İki oyuncu aynı anda yanıtlar; hızlı doğru <b>+120</b>, ikinci doğru <b>+80</b> alır.</li>
        </ul>`,
      }, (ctx) => play(app, ctx));
    },
  };

  async function play(app, ctx) {
    const isOnline = ctx.mode === 'online';
    const isHost = !isOnline || ctx.seat === 0;
    const names = ctx.names;

    const el = app.render(`
      ${app.header(game.name, { right: '<span class="pill" id="tdround">Hazırlanıyor</span>' })}
      <div class="content">
        <div id="tdscore"></div>
        <div class="timebar"><div id="tdbar" style="width:100%"></div></div>
        <div class="question-card"><span class="qcat" id="tdcat"></span><span id="tdq">Yükleniyor...</span></div>
        <div class="buzzer-row" id="tdbuzz" style="display:none">
          <button type="button" class="buzzer-btn p1" data-buzz="0">${U.esc(names[0])} <small>Tuş: A</small></button>
          <button type="button" class="buzzer-btn p2" data-buzz="1">${U.esc(names[1])} <small>Tuş: L</small></button>
        </div>
        <div class="options" id="tdopts"></div>
        <div class="feedback" id="tdfb"></div>
      </div>`);

    const $ = (s) => el.querySelector(s);
    let S = null;
    let tmr = null, nextT = null, qStart = 0;

    function finish() {
      Duel.result(app, {
        gameId: 'quiz',
        names,
        scores: S.scores,
        detail: `${TOTAL} soru`,
        stats: [
          [`${names[0]} Doğru`, S.corrects[0]],
          [`${names[1]} Doğru`, S.corrects[1]],
        ],
        onReplay: () => Duel.start(app, 'quiz'),
      });
    }

    function render() {
      if (!S) return;
      $('#tdround').textContent = `Soru ${Math.min(S.i + 1, TOTAL)}/${TOTAL}`;
      $('#tdscore').innerHTML = Duel.scoreboard(names, S.scores, isOnline ? -1 : S.claimer, `${Math.min(S.i + 1, TOTAL)}/${TOTAL}`);
      const q = S.questions[S.i];
      if (!q) return;
      $('#tdcat').textContent = q.cat || 'Genel Kültür';
      $('#tdq').textContent = q.q;

      if (!isOnline) {
        $('#tdbuzz').style.display = S.phase === 'buzz' ? '' : 'none';
        el.querySelectorAll('.buzzer-btn').forEach((b) => {
          const s = +b.dataset.buzz;
          b.disabled = S.tried[s];
        });
        const canPick = S.phase === 'answer';
        $('#tdopts').innerHTML = q.o.map((opt, k) => {
          const cls = ['option'];
          if (S.phase === 'reveal') {
            if (k === q.a) cls.push('correct');
            else if (S.lastWrong === k) cls.push('wrong');
          }
          return `<button type="button" class="${cls.join(' ')}" data-k="${k}" ${canPick ? '' : 'disabled'}>
            <span class="key">${'ABCD'[k]}</span><span>${U.esc(opt)}</span>
          </button>`;
        }).join('');
      } else {
        $('#tdbuzz').style.display = 'none';
        const myAns = S.ans[ctx.seat];
        const canPick = S.phase === 'online_q' && !myAns;
        $('#tdopts').innerHTML = q.o.map((opt, k) => {
          const cls = ['option'];
          if (S.phase === 'reveal') {
            if (k === q.a) cls.push('correct');
            else if ((S.ans[0] && S.ans[0].k === k) || (S.ans[1] && S.ans[1].k === k)) cls.push('wrong');
          } else if (myAns && myAns.k === k) {
            cls.push('selected');
          }
          return `<button type="button" class="${cls.join(' ')}" data-k="${k}" ${canPick ? '' : 'disabled'}>
            <span class="key">${'ABCD'[k]}</span><span>${U.esc(opt)}</span>
          </button>`;
        }).join('');
      }
      $('#tdfb').textContent = S.msg || '';
      $('#tdfb').className = 'feedback ' + (S.fbCls || '');
    }

    function startTimer(sec, onDone) {
      tmr && tmr.stop();
      $('#tdbar').style.width = '100%';
      $('#tdbar').style.background = 'var(--accent)';
      tmr = U.timer(sec, (r) => {
        $('#tdbar').style.width = (r / sec) * 100 + '%';
        $('#tdbar').style.background = r < 3 ? 'var(--error)' : 'var(--accent)';
      }, onDone);
      tmr.start();
    }

    function startRoundLocal() {
      S.phase = 'buzz';
      S.claimer = -1;
      S.tried = [false, false];
      S.lastWrong = -1;
      S.msg = 'Önce bilen ziline bassın';
      S.fbCls = '';
      render();
      startTimer(PER_Q, () => {
        S.phase = 'reveal';
        S.msg = `Süre doldu · Doğrusu: ${S.questions[S.i].o[S.questions[S.i].a]}`;
        S.fbCls = 'no';
        render();
        nextT = setTimeout(nextRound, 1500);
      });
    }

    function claimBuzz(seat) {
      if (isOnline || S.phase !== 'buzz' || S.tried[seat]) return;
      Sound.click();
      S.phase = 'answer';
      S.claimer = seat;
      S.msg = `${names[seat]} yanıtlıyor (6 sn)`;
      S.fbCls = '';
      render();
      startTimer(6, () => answerLocal(-1));
    }

    function answerLocal(k) {
      if (S.phase !== 'answer') return;
      tmr && tmr.stop();
      const q = S.questions[S.i];
      const seat = S.claimer;
      if (k === q.a) {
        Sound.correct();
        S.scores[seat] += 100;
        S.corrects[seat]++;
        S.phase = 'reveal';
        S.msg = `${names[seat]} doğru bildi (+100)`;
        S.fbCls = 'ok';
        render();
        nextT = setTimeout(nextRound, 1400);
      } else {
        Sound.wrong();
        S.scores[seat] = Math.max(0, S.scores[seat] - 30);
        S.tried[seat] = true;
        S.lastWrong = k;
        const other = 1 - seat;
        if (!S.tried[other]) {
          S.phase = 'answer';
          S.claimer = other;
          S.msg = `${names[seat]} yanıldı (-30) · ${names[other]} çalabilir`;
          S.fbCls = 'no';
          render();
          startTimer(6, () => answerLocal(-1));
        } else {
          S.phase = 'reveal';
          S.msg = `İki oyuncu da bilemedi · Doğrusu: ${q.o[q.a]}`;
          S.fbCls = 'no';
          render();
          nextT = setTimeout(nextRound, 1500);
        }
      }
    }

    function nextRound() {
      if (S.i + 1 >= TOTAL) {
        if (isOnline && isHost) {
          S.phase = 'done';
          ctx.room.setState(S);
        }
        return finish();
      }
      S.i++;
      if (!isOnline) startRoundLocal();
      else startRoundOnline();
    }

    function startRoundOnline() {
      S.phase = 'online_q';
      S.ans = [null, null];
      S.msg = '';
      S.fbCls = '';
      qStart = Date.now();
      render();
      ctx.room.setState(S);
      startTimer(PER_Q, () => resolveOnline());
    }

    function submitOnline(seat, k, ms) {
      if (!S || S.phase !== 'online_q') return;
      if (!isHost) {
        ctx.room.send({ type: 'ans', k, ms });
        return;
      }
      if (S.ans[seat]) return;
      S.ans[seat] = { k, ms };
      if (S.ans[0] && S.ans[1]) resolveOnline();
      else {
        ctx.room.setState(S);
        render();
      }
    }

    function resolveOnline() {
      if (!isHost || S.phase !== 'online_q') return;
      tmr && tmr.stop();
      const q = S.questions[S.i];
      const ok0 = S.ans[0] && S.ans[0].k === q.a;
      const ok1 = S.ans[1] && S.ans[1].k === q.a;
      if (ok0 && ok1) {
        const faster0 = S.ans[0].ms <= S.ans[1].ms;
        S.scores[0] += faster0 ? 120 : 80;
        S.scores[1] += faster0 ? 80 : 120;
        S.corrects[0]++; S.corrects[1]++;
        S.msg = `İkisi de bildi · ${faster0 ? names[0] : names[1]} daha hızlı (+120)`;
        S.fbCls = 'ok';
      } else if (ok0 || ok1) {
        const w = ok0 ? 0 : 1;
        S.scores[w] += 120;
        S.corrects[w]++;
        S.msg = `${names[w]} doğru bildi (+120)`;
        S.fbCls = 'ok';
      } else {
        S.msg = `Kimse bilemedi · Doğrusu: ${q.o[q.a]}`;
        S.fbCls = 'no';
      }
      S.phase = 'reveal';
      ctx.room.setState(S);
      render();
      nextT = setTimeout(nextRound, 1600);
    }

    $('#tdbuzz').addEventListener('click', (e) => {
      const b = e.target.closest('[data-buzz]');
      if (b) claimBuzz(+b.dataset.buzz);
    });

    $('#tdopts').addEventListener('click', (e) => {
      const b = e.target.closest('[data-k]');
      if (!b || b.disabled) return;
      const k = +b.dataset.k;
      if (!isOnline) answerLocal(k);
      else {
        Sound.click();
        submitOnline(ctx.seat, k, Date.now() - qStart);
      }
    });

    const onKey = (e) => {
      if (!S) return;
      const low = e.key.toLowerCase();
      if (!isOnline && S.phase === 'buzz') {
        if (low === 'a') claimBuzz(0);
        else if (low === 'l') claimBuzz(1);
      } else if ((!isOnline && S.phase === 'answer') || (isOnline && S.phase === 'online_q')) {
        const map = { 1: 0, 2: 1, 3: 2, 4: 3 };
        if (map[low] !== undefined) {
          const btn = $(`#tdopts [data-k="${map[low]}"]`);
          if (btn && !btn.disabled) btn.click();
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
        const prevPhase = S ? S.phase : '';
        S = payload.state;
        render();
        if (S.phase === 'online_q' && (S.i !== prevIdx || prevPhase !== 'online_q')) {
          qStart = Date.now();
          startTimer(PER_Q, () => {});
        } else if (S.phase === 'reveal') {
          tmr && tmr.stop();
        } else if (S.phase === 'done') {
          tmr && tmr.stop();
          nextT = setTimeout(finish, 900);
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
      const qs = await QuestionService.quizQuestions('mix', TOTAL);
      S = { i: 0, questions: qs, scores: [0, 0], corrects: [0, 0], phase: 'buzz', claimer: -1, tried: [false, false], ans: [null, null], lastWrong: -1, msg: '', fbCls: '' };
      if (!isOnline) startRoundLocal();
      else startRoundOnline();
    }
  }

  Duel.register('quiz', (app) => game.start(app));
})();
