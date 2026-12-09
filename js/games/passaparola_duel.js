/* PASSAPAROLA DÜELLOSU: 2 oyuncu sırayla aynı 28 harflik çarkta yarışır */
(function () {
  const game = {
    id: 'passaparola_duel',
    name: 'Passaparola',
    icon: '🔤',
    desc: '28 harflik ortak çarkta sırayla yanıtla; bildikçe devam et, pas veya yanlışta sıra geçsin.',
    colors: ['#f59e0b', '#b45309'],

    start(app) {
      let diff = 2;
      Duel.setup(app, game, {
        parentId: 'passaparola',
        rules: `<ul>
          <li>İki oyuncu aynı <b>28 harflik çarkta</b> sırayla yarışır.</li>
          <li><b>Doğru cevap (+100 puan):</b> Harf oyuncunun rengini alır ve sıra aynı oyuncuda kalır.</li>
          <li><b>Pas veya Yanlış (-25 puan):</b> Sıra diğer oyuncuya geçer.</li>
          <li>Tüm harfler tamamlandığında en yüksek puanlı oyuncu kazanır.</li>
        </ul>`,
        extraHtml: `
          <div class="choice-title">Zorluk</div>
          <div class="choices" style="grid-template-columns:repeat(3,1fr);margin-bottom:8px">
            ${[[1, 'Kolay', 'Temel'], [2, 'Orta', 'Kültür'], [3, 'Zor', 'İleri']]
              .map(([d, t, s]) => `<button type="button" class="choice ${d === diff ? 'active' : ''}" data-pdlv="${d}"><span class="diff" data-l="${d}"><i></i><i></i><i></i></span>${t}<small>${s}</small></button>`).join('')}
          </div>`,
        onInit(el) {
          el.querySelectorAll('[data-pdlv]').forEach((b) => b.addEventListener('click', () => {
            Sound.click();
            diff = +b.dataset.pdlv;
            el.querySelectorAll('[data-pdlv]').forEach((x) => x.classList.toggle('active', x === b));
          }));
        },
        getConfig: () => ({ diff }),
      }, (ctx) => play(app, ctx, (ctx.config && ctx.config.diff) || diff));
    },
  };

  async function play(app, ctx, diff) {
    const isOnline = ctx.mode === 'online';
    const isHost = !isOnline || ctx.seat === 0;
    const names = ctx.names;
    const TURN_SEC = 20;

    const el = app.render(`
      ${app.header(game.name, { right: '<span class="pill" id="pdrem">28 harf</span>' })}
      <div class="content">
        <div id="pdscore"></div>
        <div class="pp-wrap" id="pdwheel">
          <div class="pp-center">
            <div class="pp-time" id="pdtime">${TURN_SEC}</div>
            <div class="small muted" id="pdturn" style="margin-top:6px"></div>
          </div>
        </div>
        <div class="pp-q">
          <div class="pp-hint" id="pdhint"></div>
          <div class="pp-text" id="pdq">Hazırlanıyor...</div>
        </div>
        <form class="answer-row" id="pdform" autocomplete="off">
          <input class="answer-input" id="pdans" type="text" inputmode="text" placeholder="Cevabın..." autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="send">
          <button type="button" class="btn pass" id="pdpass">Pas</button>
          <button type="submit" class="btn primary" id="pdsub" aria-label="Gönder">${Icons.svg('check', 18)}</button>
        </form>
        <div class="feedback" id="pdfb"></div>
        <div class="pp-kb" id="pd-kb"></div>
      </div>`);

    const $ = (s) => el.querySelector(s);
    const input = $('#pdans');
    let S = null, tmr = null, nextT = null;

    function buildWheelDOM(items) {
      const wrap = $('#pdwheel');
      const center = wrap.querySelector('.pp-center');
      wrap.innerHTML = '';
      items.forEach((it, i) => {
        const ang = (-90 + (i * 360) / items.length) * (Math.PI / 180);
        const x = 50 + 44 * Math.cos(ang), y = 50 + 44 * Math.sin(ang);
        const div = document.createElement('div');
        div.className = 'pp-letter';
        div.style.left = x + '%';
        div.style.top = y + '%';
        div.textContent = it.l;
        wrap.appendChild(div);
      });
      wrap.appendChild(center);
    }

    function finish() {
      const c0 = S.items.filter((x) => x.owner === 0).length;
      const c1 = S.items.filter((x) => x.owner === 1).length;
      Duel.result(app, {
        gameId: 'passaparola',
        names,
        scores: S.scores,
        detail: `${c0} – ${c1} harf`,
        stats: [
          [`${names[0]} Doğru`, c0],
          [`${names[1]} Doğru`, c1],
        ],
        onReplay: () => Duel.start(app, 'passaparola'),
      });
    }

    function render() {
      if (!S) return;
      const letters = el.querySelectorAll('.pp-letter');
      if (letters.length !== S.items.length) buildWheelDOM(S.items);

      el.querySelectorAll('.pp-letter').forEach((L, i) => {
        const it = S.items[i];
        let cls = 'pp-letter';
        if (it.status === 'correct') cls += it.owner === 0 ? ' p1' : ' p2';
        else if (it.status === 'wrong') cls += ' wrong';
        else if (it.status === 'passed') cls += ' passed';
        if (i === S.idx && !S.done) cls += ' current';
        L.className = cls;
      });

      const rem = S.items.filter((x) => x.status === 'pending' || x.status === 'passed').length;
      $('#pdrem').textContent = `${rem} harf`;
      $('#pdscore').innerHTML = Duel.scoreboard(names, S.scores, S.done ? -1 : S.turn, `${rem} kaldı`);
      $('#pdturn').textContent = S.done ? 'Bitti' : `Sıra: ${names[S.turn]}`;

      const cur = S.items[S.idx];
      if (cur) {
        $('#pdhint').textContent = `${cur.l} ${cur.t === 'b' ? 'ile başlar' : 'içerir'}`;
        $('#pdq').textContent = cur.q;
      }

      const canAct = !S.done && (!isOnline || ctx.seat === S.turn);
      input.disabled = !canAct;
      $('#pdpass').disabled = !canAct;
      $('#pdsub').disabled = !canAct;
      $('#pd-kb').classList.toggle('disabled', !canAct);
      if (canAct && (!U.isTouch() || document.activeElement === input)) {
        try { input.focus({ preventScroll: true }); } catch (e) { input.focus(); }
      }

      $('#pdfb').textContent = S.msg || '';
      $('#pdfb').className = 'feedback ' + (S.fbCls || '');
    }

    function startTurnTimer() {
      tmr && tmr.stop();
      $('#pdtime').textContent = TURN_SEC;
      $('#pdtime').classList.remove('warn');
      tmr = U.timer(TURN_SEC, (r) => {
        const sec = Math.ceil(r);
        $('#pdtime').textContent = sec;
        $('#pdtime').classList.toggle('warn', sec <= 5);
      }, () => {
        if (!isOnline || isHost) handleAction(S.turn, { type: 'timeout' });
      });
      tmr.start();
    }

    function nextPending(from) {
      const n = S.items.length;
      for (let k = 1; k <= n; k++) {
        const j = (from + k) % n;
        if (S.items[j].status === 'pending' || S.items[j].status === 'passed') return j;
      }
      return -1;
    }

    function handleAction(seat, action) {
      if (!S || S.done || seat !== S.turn) return;
      if (isOnline && !isHost) {
        ctx.room.send(action);
        return;
      }

      const it = S.items[S.idx];
      if (action.type === 'answer') {
        const val = String(action.val || '').trim();
        if (!val) return handleAction(seat, { type: 'pass' });
        if (U.isMatch(val, it.a)) {
          it.status = 'correct';
          it.owner = seat;
          S.scores[seat] += 100;
          Sound.correct();
          S.msg = `${names[seat]} bildi (+100) · Devam ediyor`;
          S.fbCls = 'ok';
        } else {
          it.status = 'wrong';
          S.scores[seat] = Math.max(0, S.scores[seat] - 25);
          Sound.wrong();
          S.msg = `Yanlış (${U.upperTR(it.a[0])}) · Sıra ${names[1 - seat]}'da`;
          S.fbCls = 'no';
          S.turn = 1 - S.turn;
        }
      } else {
        it.status = 'passed';
        Sound.pass();
        S.msg = `${action.type === 'timeout' ? 'Süre doldu' : `${names[seat]} pas geçti`} · Sıra ${names[1 - seat]}'da`;
        S.fbCls = '';
        S.turn = 1 - S.turn;
      }

      const nxt = nextPending(S.idx);
      if (nxt === -1) {
        S.done = true;
        tmr && tmr.stop();
        if (isOnline) ctx.room.setState(S);
        render();
        nextT = setTimeout(finish, 900);
        return;
      }
      S.idx = nxt;
      if (isOnline) ctx.room.setState(S);
      render();
      startTurnTimer();
    }

    function submitDuel() {
      if (!S || S.done) return;
      const val = input.value.trim();
      input.value = '';
      handleAction(isOnline ? ctx.seat : S.turn, val ? { type: 'answer', val } : { type: 'pass' });
      U.resetScroll();
    }

    U.keepKeyboard($('#pdpass'), input);
    U.keepKeyboard($('#pdsub'), input);

    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.keyCode === 13) {
        e.preventDefault();
        submitDuel();
      }
    });

    $('#pdform').addEventListener('submit', (e) => {
      e.preventDefault();
      submitDuel();
    });

    $('#pdpass').addEventListener('click', () => {
      if (!S || S.done) return;
      input.value = '';
      handleAction(isOnline ? ctx.seat : S.turn, { type: 'pass' });
      U.resetScroll();
    });

    const unmountKb = U.mountTurkishKeyboard($('#pd-kb'), input, {
      onSubmit: submitDuel,
      onPass: () => {
        if (!S || S.done || input.disabled) return;
        input.value = '';
        handleAction(isOnline ? ctx.seat : S.turn, { type: 'pass' });
      },
      isEnabled: () => !!S && !S.done && !input.disabled,
    });

    const unbindVp = U.lockMobileViewport(el);
    app.setCleanup(() => {
      tmr && tmr.stop();
      clearTimeout(nextT);
      unbindVp();
      unmountKb && unmountKb();
      if (ctx.room) ctx.room.close();
    });
    app.bindBack(el, 'Düellodan çıkmak istiyor musun?');

    if (isOnline) {
      const applyRemote = (payload) => {
        if (!payload || !payload.state || isHost) return;
        const prevIdx = S ? S.idx : -1;
        const prevTurn = S ? S.turn : -1;
        S = payload.state;
        input.value = '';
        render();
        if (S.done) { tmr && tmr.stop(); nextT = setTimeout(finish, 900); }
        else if (S.idx !== prevIdx || S.turn !== prevTurn) startTurnTimer();
      };
      ctx.room.on('sync', applyRemote);
      ctx.room.on('state', applyRemote);
      if (isHost) {
        ctx.room.on('action', ({ seat, action }) => {
          if (action) handleAction(seat, action);
        });
      }
    }

    if (isHost) {
      const raw = await QuestionService.passaparolaSet(diff);
      const items = raw.map((x) => ({ l: x.l, t: x.t, q: x.q, a: x.a, status: 'pending', owner: -1 }));
      S = { items, idx: 0, turn: 0, scores: [0, 0], done: false, msg: `${names[0]} başlıyor`, fbCls: '' };
      if (isOnline) ctx.room.setState(S);
      render();
      startTurnTimer();
    }
  }

  Duel.register('passaparola', (app) => game.start(app));
})();
