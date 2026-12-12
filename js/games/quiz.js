/* BİLGİ YARIŞMASI: kategori seçimi, 4 şık, soru başına süre */
(function () {
  const TOTAL = 10, PER_Q = 15;

  const game = {
    id: 'quiz',
    name: 'Bilgi Yarışması',
    icon: '❓',
    desc: 'Kategori seç, 10 soruda hızını ve bilgini göster.',
    colors: ['#8b5cf6', '#4338ca'],

    async start(app) {
      const cats = await QuestionService.quizCategories();
      let cat = 'mix';
      const el = app.intro(game, `
        <ul>
          <li><b>${TOTAL}</b> soru, her soru için <b>${PER_Q} saniye</b>.</li>
          <li>Doğru cevap <b>50 puan</b> + hızlı cevap bonusu (en fazla 50).</li>
          <li>Art arda 3 doğruda seri bonusu: <b>+25</b>.</li>
          <li>Klavyede <b>1-4</b> ya da <b>A-D</b> tuşlarıyla cevap verebilirsin.</li>
        </ul>`, () => play(app, cat, cats), `
        <div class="choice-title">Kategori</div>
        <div class="choices">
          <button class="choice active" data-c="mix">Karışık<small>Tüm kategoriler</small></button>
          ${cats.map((c) => `<button class="choice" data-c="${c.id}">${U.esc(c.name)}<small>${c.count} soru</small></button>`).join('')}
        </div>`);
      el.querySelectorAll('[data-c]').forEach((b) => b.addEventListener('click', () => {
        Sound.click();
        cat = b.dataset.c;
        el.querySelectorAll('[data-c]').forEach((x) => x.classList.toggle('active', x === b));
      }));
    },
  };

  async function play(app, catId, cats) {
    const questions = await QuestionService.quizQuestions(catId, TOTAL);
    const catName = catId === 'mix' ? 'Karışık' : cats.find((c) => c.id === catId).name;
    let i = 0, score = 0, correct = 0, streak = 0, bestStreak = 0, locked = false, timer = null, nextT = null;
    const review = [];

    const el = app.render(`
      ${app.header(game.name, { right: '<span class="pill" id="score">0</span>' })}
      <div class="content">
        <div class="progress"><div id="prog"></div></div>
        <div class="row-between muted small" style="display:flex;justify-content:space-between">
          <span id="count"></span><span id="tleft"></span>
        </div>
        <div class="timebar"><div id="tbar"></div></div>
        <div class="question-card"><span class="qcat" id="qcat"></span><span id="qtext"></span></div>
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
    app.bindBack(el, 'Yarışmadan çıkmak istiyor musun?');

    function show() {
      locked = false;
      const q = questions[i];
      $('#prog').style.width = (i / questions.length) * 100 + '%';
      $('#count').textContent = `Soru ${i + 1}/${questions.length}`;
      $('#qcat').textContent = q.cat || catName;
      $('#qtext').textContent = q.q;
      if (U.animateSwap) U.animateSwap($('.question-card'));
      $('#fb').textContent = '';
      $('#opts').innerHTML = q.o.map((o, k) =>
        `<button class="option" data-k="${k}"><span class="key">${'ABCD'[k]}</span><span>${U.esc(o)}</span></button>`).join('');
      $('#opts').querySelectorAll('.option').forEach((b) => b.addEventListener('click', () => answer(+b.dataset.k)));

      timer = U.timer(PER_Q, (r) => {
        $('#tbar').style.width = (r / PER_Q) * 100 + '%';
        $('#tbar').style.background = r < 5 ? 'var(--red)' : r < 9 ? 'var(--yellow)' : 'var(--green)';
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
        let pts = 50 + Math.round((timer.remaining / PER_Q) * 50);
        if (streak >= 3) pts += 25;
        score += pts;
        Sound.correct(); U.vibrate(30);
        if (U.floatScore && btns[k]) U.floatScore(btns[k], '+' + pts, streak >= 3 ? 'gold' : 'ok');
        $('#fb').className = 'feedback ok';
        $('#fb').textContent = `+${pts} puan` + (streak >= 3 ? ` · ${streak} seri` : '');
      } else {
        streak = 0;
        if (k >= 0) btns[k].classList.add('wrong');
        Sound.wrong(); U.vibrate([80, 40, 80]);
        $('#fb').className = 'feedback no';
        $('#fb').textContent = k < 0 ? 'Süre doldu' : 'Yanlış cevap';
        review.push(q);
      }
      $('#score').textContent = U.formatNumber(score);
      nextT = setTimeout(() => {
        i++;
        if (i < questions.length) show(); else finish();
      }, 1400);
    }

    function finish() {
      $('#prog').style.width = '100%';
      const ratio = correct / questions.length;
      app.result({
        gameId: game.id,
        score,
        win: ratio >= 0.5,
        emoji: ratio === 1 ? '🏆' : ratio >= 0.7 ? '🎉' : ratio >= 0.5 ? '👍' : '📚',
        title: ratio === 1 ? 'Mükemmel!' : ratio >= 0.7 ? 'Harika iş!' : ratio >= 0.5 ? 'Fena değil!' : 'Biraz daha çalışmalı!',
        detail: `${catName} · ${correct}/${questions.length}`,
        stats: [['Doğru', `${correct}/${questions.length}`], ['En uzun seri', bestStreak], ['Kategori', catName]],
        extraHtml: review.length ? `<div class="review">${review.map((q) =>
          `<div>${U.esc(q.q)}<br><b style="color:var(--tertiary)">${U.esc(q.o[q.a])}</b></div>`).join('')}</div>` : '',
      });
    }

    show();
  }

  App.register(game);
})();
