/* BAYRAK & BAŞKENT DÜELLOSU: bayrak, başkent ve harita sınırlarında 2 kişilik yarış */
(function () {
  const TOTAL = 10, PER_Q = 15;

  const game = {
    id: 'flags_duel',
    name: 'Bayrak & Başkent',
    icon: '🌍',
    desc: 'Bayraklar, başkentler ve harita sınırlarında rakibinle yarış.',
    colors: ['#06b6d4', '#0e7490'],

    start(app) {
      Duel.setup(app, game, {
        parentId: 'flags',
        rules: `<ul>
          <li><b>10 tur</b> karışık bayrak, başkent ve ülke sınırı sorusu.</li>
          <li><b>Aynı Cihazda:</b> Soruyu gördüğünde kendi ziline bas (1. Oyuncu: <b>A</b>, 2. Oyuncu: <b>L</b> veya buton) ve 6 saniyede yanıtla (+100 / yanlışta -30 ve rakibe şans).</li>
          <li><b>Online Odada:</b> İki oyuncu aynı anda yanıtlar; hızlı doğru <b>+120</b>, ikinci doğru <b>+80</b> puan kazanır.</li>
        </ul>`,
      }, (ctx) => play(app, ctx));
    },
  };

  function buildSpecs(count) {
    const all = U.shuffle(GameData.flags);
    const maps = GameData.maps || {};
    const kinds = ['flag_to_country', 'country_to_flag', 'country_to_capital', 'capital_to_country', 'map_to_country', 'map_to_flag'];
    const out = [];
    for (let i = 0; i < count; i++) {
      const c = all[i % all.length];
      const hasMap = !!maps[c.name];
      let kind = kinds[i % kinds.length];
      if (!hasMap && (kind === 'map_to_country' || kind === 'map_to_flag')) {
        kind = i % 2 === 0 ? 'flag_to_country' : 'country_to_capital';
      }
      let pool = all.filter((x) => x.name !== c.name);
      if ((kind === 'map_to_country' || kind === 'map_to_flag') && hasMap) {
        const sameRegion = pool.filter((x) => maps[x.name] && maps[x.name].region === maps[c.name].region);
        if (sameRegion.length >= 3) pool = sameRegion;
      }
      const opts = U.shuffle([c, ...U.sample(pool, 3)]);
      out.push({ kind, targetName: c.name, optNames: opts.map((x) => x.name) });
    }
    return out;
  }

  function hydrateSpec(spec) {
    const byName = new Map(GameData.flags.map((c) => [c.name, c]));
    const renderMap = GameData.renderCountryMap || (() => '');
    const c = byName.get(spec.targetName);
    const opts = spec.optNames.map((n) => byName.get(n));
    const a = spec.optNames.indexOf(spec.targetName);

    if (spec.kind === 'flag_to_country') {
      return { visual: c.svg, prompt: 'Bu bayrak hangi ülkeye ait?', o: opts.map((x) => x.name), a, correctText: c.name };
    }
    if (spec.kind === 'country_to_flag') {
      return { visual: '', prompt: `Hangisi "${c.name}" ülkesinin bayrağıdır?`, o: opts.map((x) => x.svg), a, isSvg: true, correctText: `${'ABCD'[a]} (${c.name})` };
    }
    if (spec.kind === 'country_to_capital') {
      return { visual: c.svg, prompt: `${c.name} ülkesinin başkenti neresidir?`, o: opts.map((x) => x.capital), a, correctText: c.capital };
    }
    if (spec.kind === 'capital_to_country') {
      return { visual: '', prompt: `"${c.capital}" şehri hangi ülkenin başkentidir?`, o: opts.map((x) => x.name), a, correctText: c.name };
    }
    if (spec.kind === 'map_to_country') {
      return { visual: renderMap(c.name), prompt: 'Haritada sınırları vurgulanan ülke hangisidir?', o: opts.map((x) => x.name), a, correctText: c.name };
    }
    return { visual: renderMap(c.name), prompt: 'Haritada sınırları vurgulanan ülkenin bayrağı hangisidir?', o: opts.map((x) => x.svg), a, isSvg: true, correctText: `${'ABCD'[a]} (${c.name})` };
  }

  function play(app, ctx) {
    const isOnline = ctx.mode === 'online';
    const isHost = !isOnline || ctx.seat === 0;
    const names = ctx.names;

    const el = app.render(`
      ${app.header(game.name, { right: '<span class="pill" id="fdround">1/10</span>' })}
      <div class="content">
        <div id="fdscore"></div>
        <div class="timebar"><div id="fdbar" style="width:100%"></div></div>
        <div class="flag-box" id="fdvis"></div>
        <div class="center muted small" id="fdprompt" style="margin-bottom:4px"></div>
        <div class="buzzer-row" id="fdbuzz" style="display:none">
          <button type="button" class="buzzer-btn p1" data-buzz="0">${U.esc(names[0])} <small>Tuş: A</small></button>
          <button type="button" class="buzzer-btn p2" data-buzz="1">${U.esc(names[1])} <small>Tuş: L</small></button>
        </div>
        <div class="options" id="fdopts"></div>
        <div class="feedback" id="fdfb"></div>
      </div>`);

    const $ = (s) => el.querySelector(s);
    let S = null, tmr = null, nextT = null, qStart = 0;

    function finish() {
      Duel.result(app, {
        gameId: 'flags',
        names,
        scores: S.scores,
        detail: `${TOTAL} soru`,
        stats: [
          [`${names[0]} Doğru`, S.corrects[0]],
          [`${names[1]} Doğru`, S.corrects[1]],
        ],
        onReplay: () => Duel.start(app, 'flags'),
      });
    }

    function render() {
      if (!S) return;
      $('#fdround').textContent = `${Math.min(S.i + 1, TOTAL)}/${TOTAL}`;
      $('#fdscore').innerHTML = Duel.scoreboard(names, S.scores, isOnline ? -1 : S.claimer, `${Math.min(S.i + 1, TOTAL)}/${TOTAL}`);
      const spec = S.specs[S.i];
      if (!spec) return;
      const q = hydrateSpec(spec);

      $('#fdvis').innerHTML = q.visual || '';
      $('#fdvis').style.display = q.visual ? '' : 'none';
      $('#fdprompt').textContent = q.prompt;

      const optEl = $('#fdopts');
      optEl.className = 'options' + (q.isSvg ? ' flag-opts' : '');

      if (!isOnline) {
        $('#fdbuzz').style.display = S.phase === 'buzz' ? '' : 'none';
        el.querySelectorAll('.buzzer-btn').forEach((b) => { b.disabled = S.tried[+b.dataset.buzz]; });
        const can = S.phase === 'answer';
        optEl.innerHTML = q.o.map((opt, k) => {
          const cls = ['option', q.isSvg ? 'opt-flag-btn' : ''];
          if (S.phase === 'reveal') {
            if (k === q.a) cls.push('correct');
            else if (S.lastWrong === k) cls.push('wrong');
          }
          return `<button type="button" class="${cls.join(' ')}" data-k="${k}" ${can ? '' : 'disabled'}>
            ${q.isSvg ? `<span class="opt-flag">${opt}</span>` : `<span class="key">${'ABCD'[k]}</span><span>${U.esc(opt)}</span>`}
          </button>`;
        }).join('');
      } else {
        $('#fdbuzz').style.display = 'none';
        const myAns = S.ans[ctx.seat];
        const can = S.phase === 'online_q' && !myAns;
        optEl.innerHTML = q.o.map((opt, k) => {
          const cls = ['option', q.isSvg ? 'opt-flag-btn' : ''];
          if (S.phase === 'reveal') {
            if (k === q.a) cls.push('correct');
            else if ((S.ans[0] && S.ans[0].k === k) || (S.ans[1] && S.ans[1].k === k)) cls.push('wrong');
          } else if (myAns && myAns.k === k) {
            cls.push('selected');
          }
          return `<button type="button" class="${cls.join(' ')}" data-k="${k}" ${can ? '' : 'disabled'}>
            ${q.isSvg ? `<span class="opt-flag">${opt}</span>` : `<span class="key">${'ABCD'[k]}</span><span>${U.esc(opt)}</span>`}
          </button>`;
        }).join('');
      }
      $('#fdfb').textContent = S.msg || '';
      $('#fdfb').className = 'feedback ' + (S.fbCls || '');
    }

    function startTimer(sec, onDone) {
      tmr && tmr.stop();
      $('#fdbar').style.width = '100%';
      $('#fdbar').style.background = 'var(--accent)';
      tmr = U.timer(sec, (r) => {
        $('#fdbar').style.width = (r / sec) * 100 + '%';
        $('#fdbar').style.background = r < 3 ? 'var(--error)' : 'var(--accent)';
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
        const q = hydrateSpec(S.specs[S.i]);
        S.phase = 'reveal';
        S.msg = `Süre doldu · Doğrusu: ${q.correctText}`;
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
      const q = hydrateSpec(S.specs[S.i]);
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
          S.msg = `Doğrusu: ${q.correctText}`;
          S.fbCls = 'no';
          render();
          nextT = setTimeout(nextRound, 1500);
        }
      }
    }

    function nextRound() {
      if (S.i + 1 >= TOTAL) {
        if (isOnline && isHost) { S.phase = 'done'; ctx.room.setState(S); }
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
      if (!isHost) { ctx.room.send({ type: 'ans', k, ms }); return; }
      if (S.ans[seat]) return;
      S.ans[seat] = { k, ms };
      if (S.ans[0] && S.ans[1]) resolveOnline();
      else { ctx.room.setState(S); render(); }
    }

    function resolveOnline() {
      if (!isHost || S.phase !== 'online_q') return;
      tmr && tmr.stop();
      const q = hydrateSpec(S.specs[S.i]);
      const ok0 = S.ans[0] && S.ans[0].k === q.a;
      const ok1 = S.ans[1] && S.ans[1].k === q.a;
      if (ok0 && ok1) {
        const f0 = S.ans[0].ms <= S.ans[1].ms;
        S.scores[0] += f0 ? 120 : 80;
        S.scores[1] += f0 ? 80 : 120;
        S.corrects[0]++; S.corrects[1]++;
        S.msg = `İkisi de bildi · ${f0 ? names[0] : names[1]} daha hızlı (+120)`;
        S.fbCls = 'ok';
      } else if (ok0 || ok1) {
        const w = ok0 ? 0 : 1;
        S.scores[w] += 120;
        S.corrects[w]++;
        S.msg = `${names[w]} doğru bildi (+120)`;
        S.fbCls = 'ok';
      } else {
        S.msg = `Doğrusu: ${q.correctText}`;
        S.fbCls = 'no';
      }
      S.phase = 'reveal';
      ctx.room.setState(S);
      render();
      nextT = setTimeout(nextRound, 1600);
    }

    $('#fdbuzz').addEventListener('click', (e) => {
      const b = e.target.closest('[data-buzz]');
      if (b) claimBuzz(+b.dataset.buzz);
    });

    $('#fdopts').addEventListener('click', (e) => {
      const b = e.target.closest('[data-k]');
      if (!b || b.disabled) return;
      const k = +b.dataset.k;
      if (!isOnline) answerLocal(k);
      else { Sound.click(); submitOnline(ctx.seat, k, Date.now() - qStart); }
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
          const btn = $(`#fdopts [data-k="${map[low]}"]`);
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
        } else if (S.phase === 'reveal') tmr && tmr.stop();
        else if (S.phase === 'done') { tmr && tmr.stop(); nextT = setTimeout(finish, 900); }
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
      S = { i: 0, specs: buildSpecs(TOTAL), scores: [0, 0], corrects: [0, 0], phase: 'buzz', claimer: -1, tried: [false, false], ans: [null, null], lastWrong: -1, msg: '', fbCls: '' };
      if (!isOnline) startRoundLocal();
      else startRoundOnline();
    }
  }

  Duel.register('flags', (app) => game.start(app));
})();
