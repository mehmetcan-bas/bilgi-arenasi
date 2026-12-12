/* DOĞRU / YANLIŞ: 60 saniyelik hızlı tur, seri çarpanı */
(function () {
  const DURATION = 60;

  const game = {
    id: 'truefalse',
    name: 'Doğru mu Yanlış mı?',
    icon: '⚡',
    desc: '60 saniyede olabildiğince çok ifadeyi doğru bil.',
    colors: ['#10b981', '#0f766e'],

    start(app) {
      app.intro(game, `
        <ul>
          <li><b>${DURATION} saniye</b> boyunca ifadeler gelir: doğru mu yanlış mı?</li>
          <li>Her doğru <b>10 puan</b>. Art arda doğrularla çarpan artar (×2, ×3...).</li>
          <li>Yanlış cevap seriyi bozar ve <b>3 saniye</b> götürür.</li>
          <li>Klavyede <b>←</b> / <b>D</b> doğru, <b>→</b> / <b>Y</b> yanlış.</li>
        </ul>`, () => play(app));
    },
  };

  async function play(app) {
    let pool = await QuestionService.trueFalse();
    let i = 0, score = 0, correct = 0, wrong = 0, streak = 0, best = 0, finished = false, busy = false;

    const el = app.render(`
      ${app.header(game.name, { right: '<span class="pill" id="time">60</span><span class="pill" id="score">0</span>' })}
      <div class="content">
        <div class="timebar"><div id="tbar" style="width:100%"></div></div>
        <div class="question-card tf-statement" id="card"><span id="stmt"></span></div>
        <div class="tf-buttons">
          <button class="tf-btn true" data-v="1">${Icons.svg('check', 18)} Doğru</button>
          <button class="tf-btn false" data-v="0">${Icons.svg('x', 18)} Yanlış</button>
        </div>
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
      const k = e.key.toLowerCase();
      if (k === 'arrowleft' || k === 'd') answer(true);
      if (k === 'arrowright' || k === 'y') answer(false);
    };
    document.addEventListener('keydown', onKey);
    app.setCleanup(() => { timer.stop(); document.removeEventListener('keydown', onKey); });
    app.bindBack(el, 'Turu bitirmeden çıkmak istiyor musun?');
    el.querySelectorAll('.tf-btn').forEach((b) => b.addEventListener('click', () => answer(b.dataset.v === '1')));

    const mult = () => 1 + Math.floor(streak / 4);

    function show() {
      if (i >= pool.length) { pool = U.shuffle(pool); i = 0; }
      $('#stmt').textContent = pool[i].s;
      if (U.animateSwap) U.animateSwap($('#stmt'));
    }

    function answer(v) {
      if (finished || busy) return;
      const item = pool[i];
      const card = $('#card');
      const btn = el.querySelector(`.tf-btn[data-v="${v ? 1 : 0}"]`);
      card.classList.remove('flash-ok', 'flash-no');
      void card.offsetWidth; // animasyonu yeniden tetikle
      if (v === item.a) {
        streak++; correct++;
        best = Math.max(best, streak);
        const pts = 10 * mult();
        score += pts;
        card.classList.add('flash-ok');
        Sound.correct(); U.vibrate(20);
        if (U.floatScore && btn) U.floatScore(btn, '+' + pts, streak >= 4 ? 'gold' : 'ok');
        $('#fb').className = 'feedback ok';
        $('#fb').textContent = `+${pts} · ${item.e}`;
      } else {
        streak = 0; wrong++;
        timer.add(-3);
        card.classList.add('flash-no');
        Sound.wrong(); U.vibrate([60, 30, 60]);
        if (U.floatScore && btn) U.floatScore(btn, '−3 sn', 'no');
        $('#fb').className = 'feedback no';
        $('#fb').textContent = `−3 sn · ${item.e}`;
      }
      $('#score').textContent = score;
      $('#streak').innerHTML = streak >= 2 ? `Seri: <b>${streak}</b> · Çarpan <b>×${mult()}</b>` : '';
      i++;
      // Çift tıklamayla yanlışlıkla iki cevap verilmesini önle
      busy = true;
      setTimeout(() => { busy = false; }, 250);
      if (timer.remaining > 0) show();
    }

    function finish() {
      if (finished) return;
      finished = true;
      timer.stop();
      const total = correct + wrong;
      app.result({
        gameId: game.id,
        score,
        win: correct > wrong,
        emoji: score >= 300 ? '⚡' : correct > wrong ? '🎉' : '😅',
        title: 'Süre doldu!',
        detail: `${correct}D ${wrong}Y`,
        stats: [['Doğru', correct], ['Yanlış', wrong], ['İsabet', total ? `%${Math.round((correct / total) * 100)}` : '-'], ['En uzun seri', best]],
      });
    }

    show();
    timer.start();
  }

  App.register(game);
})();
