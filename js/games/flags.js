/* BAYRAK, BAŞKENT & HARİTA SINIRLARI: 15 soru, 6 soru tipi, hız ve seri bonusu */
(function () {
  const TOTAL = 15, PER_Q = 14;

  const game = {
    id: 'flags',
    name: 'Bayrak & Başkent',
    icon: '🚩',
    desc: 'Bayrakları, başkentleri ve harita sınırlarını tahmin et.',
    colors: ['#06b6d4', '#0369a1'],

    start(app) {
      let mode = 'mix';
      const el = app.intro(game, `
        <ul>
          <li><b>${TOTAL}</b> soru, her soru için <b>${PER_Q} saniye</b>.</li>
          <li><b>6 farklı soru tipi:</b> Bayraktan ülke, ülkeden bayrak, başkent bulma, başkentten ülke ve <b>harita sınırlarından ülke/bayrak tanıma</b>!</li>
          <li>Doğru cevap <b>50 puan</b> + hız bonusu (en fazla 50).</li>
          <li>Klavyede <b>1-4</b> veya <b>A-D</b> tuşlarını kullanabilirsin.</li>
        </ul>`, () => play(app, mode), `
        <div class="choice-title">Oyun Modu</div>
        <div class="choices">
          <button class="choice active" data-m="mix">Karışık<small>Bayrak, başkent & harita</small></button>
          <button class="choice" data-m="map">Harita Sınırları<small>Sınırdan ülke/bayrak</small></button>
          <button class="choice" data-m="flag">Bayraklar<small>Bayrak ve ülke eşleştirme</small></button>
          <button class="choice" data-m="capital">Başkentler<small>Başkent ve ülke eşleştirme</small></button>
        </div>`);
      el.querySelectorAll('[data-m]').forEach((b) => b.addEventListener('click', () => {
        Sound.click();
        mode = b.dataset.m;
        el.querySelectorAll('[data-m]').forEach((x) => x.classList.toggle('active', x === b));
      }));
    },
  };

  function pickKind(mode, idx, hasMap) {
    if (mode === 'flag') return idx % 2 === 0 ? 'flag_to_country' : 'country_to_flag';
    if (mode === 'capital') return idx % 2 === 0 ? 'country_to_capital' : 'capital_to_country';
    if (mode === 'map') return idx % 2 === 0 ? 'map_to_country' : 'map_to_flag';
    const allKinds = hasMap
      ? ['flag_to_country', 'country_to_flag', 'country_to_capital', 'capital_to_country', 'map_to_country', 'map_to_flag']
      : ['flag_to_country', 'country_to_flag', 'country_to_capital', 'capital_to_country'];
    return allKinds[idx % allKinds.length];
  }

  async function play(app, mode) {
    const all = await QuestionService.flags();
    const maps = window.GameData && GameData.maps ? GameData.maps : {};
    const renderMap = window.GameData && GameData.renderCountryMap ? GameData.renderCountryMap : () => '';

    const pool = mode === 'map' ? all.filter((c) => maps[c.name]) : all;
    const chosen = pool.slice(0, TOTAL);

    const questions = chosen.map((c, idx) => {
      const hasMap = !!maps[c.name];
      const kind = pickKind(mode, idx, hasMap);
      // Harita sorularında aynı bölgeden çeldirici seçmeye öncelik ver
      let distractorPool = all.filter((x) => x.name !== c.name);
      if ((kind === 'map_to_country' || kind === 'map_to_flag') && maps[c.name]) {
        const sameRegion = distractorPool.filter((x) => maps[x.name] && maps[x.name].region === maps[c.name].region);
        if (sameRegion.length >= 3) distractorPool = sameRegion;
      }
      const others = U.sample(distractorPool, 3);
      const opts = U.shuffle([c, ...others]);
      const ansIdx = opts.indexOf(c);

      if (kind === 'flag_to_country') {
        return {
          visual: c.svg,
          prompt: 'Bu bayrak hangi ülkeye ait?',
          o: opts.map((x) => x.name),
          a: ansIdx,
          correctText: c.name,
          answerLabel: `${c.name} (${c.capital})`,
        };
      }
      if (kind === 'country_to_flag') {
        return {
          visual: '',
          prompt: `Hangisi "${c.name}" ülkesinin bayrağıdır?`,
          o: opts.map((x) => x.svg),
          a: ansIdx,
          isSvgOptions: true,
          correctText: `${'ABCD'[ansIdx]} şıkkı (${c.name})`,
          answerLabel: `${c.name} bayrağı`,
        };
      }
      if (kind === 'country_to_capital') {
        return {
          visual: c.svg,
          prompt: `${c.name} ülkesinin başkenti neresidir?`,
          o: opts.map((x) => x.capital),
          a: ansIdx,
          correctText: c.capital,
          answerLabel: `${c.name} → ${c.capital}`,
        };
      }
      if (kind === 'capital_to_country') {
        return {
          visual: '',
          prompt: `"${c.capital}" şehri hangi ülkenin başkentidir?`,
          o: opts.map((x) => x.name),
          a: ansIdx,
          correctText: c.name,
          answerLabel: `${c.capital} → ${c.name}`,
        };
      }
      if (kind === 'map_to_country') {
        return {
          visual: renderMap(c.name),
          prompt: 'Haritada sınırları vurgulanan ülke hangisidir?',
          o: opts.map((x) => x.name),
          a: ansIdx,
          correctText: c.name,
          answerLabel: `Harita: ${c.name}`,
        };
      }
      // map_to_flag
      return {
        visual: renderMap(c.name),
        prompt: 'Haritada sınırları vurgulanan ülkenin bayrağı hangisidir?',
        o: opts.map((x) => x.svg),
        a: ansIdx,
        isSvgOptions: true,
        correctText: `${'ABCD'[ansIdx]} şıkkı (${c.name})`,
        answerLabel: `Harita & Bayrak: ${c.name}`,
      };
    });

    let i = 0, score = 0, correct = 0, streak = 0, bestStreak = 0, locked = false, timer = null, nextT = null;
    const missed = [];

    const el = app.render(`
      ${app.header(game.name, { right: '<span class="pill" id="score">0</span>' })}
      <div class="content">
        <div class="progress"><div id="prog"></div></div>
        <div class="muted small" style="display:flex;justify-content:space-between">
          <span id="count"></span><span id="tleft"></span>
        </div>
        <div class="timebar"><div id="tbar"></div></div>
        <div class="question-card">
          <div class="flag-box" id="flag"></div>
          <span id="qtext"></span>
        </div>
        <div class="options" id="opts"></div>
        <div class="feedback" id="fb"></div>
      </div>`);
    const $ = (s) => el.querySelector(s);

    const onKey = (e) => {
      const map = { 1: 0, 2: 1, 3: 2, 4: 3, a: 0, b: 1, c: 2, d: 3 };
      const k = map[e.key.toLowerCase()];
      if (k !== undefined) answer(k);
    };
    document.addEventListener('keydown', onKey);
    app.setCleanup(() => { timer && timer.stop(); clearTimeout(nextT); document.removeEventListener('keydown', onKey); });
    app.bindBack(el, 'Oyundan çıkmak istiyor musun?');

    function show() {
      locked = false;
      const q = questions[i];
      $('#prog').style.width = (i / questions.length) * 100 + '%';
      $('#count').textContent = `Soru ${i + 1}/${questions.length}`;
      $('#flag').innerHTML = q.visual || '';
      $('#flag').style.display = q.visual ? '' : 'none';
      $('#qtext').textContent = q.prompt;
      $('#fb').textContent = '';

      const optsEl = $('#opts');
      optsEl.className = q.isSvgOptions ? 'options flag-opts' : 'options';
      optsEl.innerHTML = q.o.map((o, k) => q.isSvgOptions
        ? `<button class="option opt-flag-btn" data-k="${k}"><span class="key">${'ABCD'[k]}</span><span class="opt-flag">${o}</span></button>`
        : `<button class="option" data-k="${k}"><span class="key">${'ABCD'[k]}</span><span>${U.esc(o)}</span></button>`).join('');
      optsEl.querySelectorAll('.option').forEach((b) => b.addEventListener('click', () => answer(+b.dataset.k)));

      timer = U.timer(PER_Q, (r) => {
        $('#tbar').style.width = (r / PER_Q) * 100 + '%';
        $('#tbar').style.background = r < 4 ? 'var(--red)' : r < 7 ? 'var(--yellow)' : 'var(--green)';
        $('#tleft').textContent = Math.ceil(r) + ' sn';
      }, () => answer(-1));
      $('#tbar').style.width = '100%';
      $('#tbar').style.background = 'var(--green)';
      $('#tleft').textContent = PER_Q + ' sn';
      timer.start();
    }

    function answer(k) {
      if (locked) return;
      locked = true;
      timer.stop();
      const q = questions[i];
      const btns = $('#opts').querySelectorAll('.option');
      btns.forEach((b) => (b.disabled = true));
      btns[q.a].classList.add('correct');
      if (k === q.a) {
        streak++; correct++;
        bestStreak = Math.max(bestStreak, streak);
        const pts = 50 + Math.round((timer.remaining / PER_Q) * 50) + (streak >= 3 ? 20 : 0);
        score += pts;
        Sound.correct(); U.vibrate(25);
        $('#fb').className = 'feedback ok';
        $('#fb').textContent = `+${pts} puan` + (streak >= 3 ? ` · ${streak} seri` : '');
      } else {
        streak = 0;
        if (k >= 0) btns[k].classList.add('wrong');
        Sound.wrong(); U.vibrate([70, 40, 70]);
        $('#fb').className = 'feedback no';
        $('#fb').textContent = k < 0 ? `Süre doldu (${q.correctText})` : `Doğrusu: ${q.correctText}`;
        missed.push(q.answerLabel);
      }
      $('#score').textContent = U.formatNumber(score);
      nextT = setTimeout(() => {
        i++;
        if (i < questions.length) show(); else finish();
      }, 1300);
    }

    function finish() {
      const modeNames = { mix: 'Karışık', map: 'Harita Sınırları', flag: 'Bayraklar', capital: 'Başkentler' };
      app.result({
        gameId: game.id,
        score,
        win: correct >= questions.length / 2,
        emoji: correct === questions.length ? '🌍' : correct >= 10 ? '🎉' : '🧭',
        title: correct === questions.length ? 'Dünya gezgini!' : correct >= 10 ? 'Harika coğrafya bilgisi!' : 'Tur tamamlandı!',
        detail: `${modeNames[mode]} · ${correct}/${questions.length}`,
        stats: [['Doğru', `${correct}/${questions.length}`], ['En uzun seri', bestStreak], ['Mod', modeNames[mode]]],
        extraHtml: missed.length ? `<div class="review">${missed.map((m) => `<div>${U.esc(m)}</div>`).join('')}</div>` : '',
      });
    }

    show();
  }

  App.register(game);
})();
