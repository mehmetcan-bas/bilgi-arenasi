/* TARİH SIRALAMA: Hangisi daha eski? veya 3 olayı kronolojik sıraya diz */
(function () {
  const fmtYear = (y) => (y < 0 ? `MÖ ${Math.abs(y)}` : String(y));

  const game = {
    id: 'timeline',
    name: 'Tarih Sıralama',
    icon: '⏳',
    desc: 'Tarihi olayları karşılaştır veya kronolojik sıraya diz.',
    colors: ['#d97706', '#78350f'],

    start(app) {
      let mode = 'duel';
      const el = app.intro(game, `
        <ul>
          <li><b>Hangisi Daha Eski?:</b> 10 turda iki olaydan daha önce gerçekleşeni seç (100 puan + seri bonusu).</li>
          <li><b>Kronoloji Diz:</b> 6 turda 3 olayı <b>eskiden yeniye</b> doğru sırayla dokunarak diz (150 puan).</li>
          <li>Her turda olayların gerçek tarihleri ekranda açılır.</li>
        </ul>`, () => (mode === 'duel' ? playDuel(app) : playOrder(app)), `
        <div class="choice-title">Mod</div>
        <div class="choices">
          <button class="choice active" data-m="duel">⚔️ Hangisi Eski?<small>10 karşılaştırma</small></button>
          <button class="choice" data-m="order">📅 Kronoloji Diz<small>6 tur · 3’lü sıralama</small></button>
        </div>`);
      el.querySelectorAll('[data-m]').forEach((b) => b.addEventListener('click', () => {
        Sound.click();
        mode = b.dataset.m;
        el.querySelectorAll('[data-m]').forEach((x) => x.classList.toggle('active', x === b));
      }));
    },
  };

  async function playDuel(app) {
    const ROUNDS = 10;
    const pool = await QuestionService.timeline();
    const pairs = [];
    for (let k = 0; k < ROUNDS && k * 2 + 1 < pool.length; k++) {
      let a = pool[k * 2], b = pool[k * 2 + 1];
      if (a.year === b.year) continue;
      pairs.push([a, b]);
    }
    let i = 0, score = 0, correct = 0, streak = 0, best = 0, locked = false, nextT = null;

    const el = app.render(`
      ${app.header(game.name, { right: '<span class="pill" id="score">0</span>' })}
      <div class="content">
        <div class="progress"><div id="prog"></div></div>
        <div class="center muted small" id="count" style="margin-bottom:8px"></div>
        <div class="center" style="font-weight:800;font-size:1.1rem;margin-bottom:8px">Hangisi daha ESKİ?</div>
        <div class="tl-cards" id="cards"></div>
        <div class="feedback" id="fb"></div>
      </div>`);
    const $ = (s) => el.querySelector(s);
    app.setCleanup(() => clearTimeout(nextT));
    app.bindBack(el, 'Oyundan çıkmak istiyor musun?');

    function show() {
      locked = false;
      const pair = pairs[i];
      $('#prog').style.width = (i / pairs.length) * 100 + '%';
      $('#count').textContent = `Tur ${i + 1}/${pairs.length}`;
      $('#fb').textContent = '';
      $('#cards').innerHTML = pair.map((ev, k) => `
        <button class="tl-card" data-k="${k}">
          <span class="tl-cat">${U.esc(ev.cat)}</span>
          <span class="tl-title">${U.esc(ev.title)}</span>
          <span class="tl-year" style="visibility:hidden">${fmtYear(ev.year)}</span>
        </button>`).join('');
      $('#cards').querySelectorAll('.tl-card').forEach((b) => b.addEventListener('click', () => pick(+b.dataset.k)));
    }

    function pick(k) {
      if (locked) return;
      locked = true;
      const pair = pairs[i];
      const older = pair[0].year < pair[1].year ? 0 : 1;
      const cards = $('#cards').querySelectorAll('.tl-card');
      cards.forEach((c) => { c.querySelector('.tl-year').style.visibility = 'visible'; });
      cards[older].classList.add('correct');
      if (k === older) {
        correct++; streak++; best = Math.max(best, streak);
        const pts = 100 + (streak >= 3 ? 25 : 0);
        score += pts;
        Sound.correct(); U.vibrate(25);
        $('#fb').className = 'feedback ok';
        $('#fb').textContent = `Doğru! +${pts} puan` + (streak >= 3 ? ` 🔥 ${streak} seri!` : '');
      } else {
        streak = 0;
        cards[k].classList.add('wrong');
        Sound.wrong(); U.vibrate([70, 40, 70]);
        $('#fb').className = 'feedback no';
        $('#fb').textContent = `Daha eski olan: ${fmtYear(pair[older].year)}`;
      }
      $('#score').textContent = U.formatNumber(score);
      nextT = setTimeout(() => { i++; if (i < pairs.length) show(); else finish(); }, 1600);
    }

    function finish() {
      app.result({
        gameId: game.id,
        score,
        win: correct >= pairs.length / 2,
        emoji: correct === pairs.length ? '🏛️' : correct >= 7 ? '⏳' : '📜',
        title: correct === pairs.length ? 'Tarih ustası!' : 'Tur tamamlandı!',
        detail: `Hangisi Eski · ${correct}/${pairs.length}`,
        stats: [['Doğru', `${correct}/${pairs.length}`], ['En uzun seri', best]],
      });
    }

    show();
  }

  async function playOrder(app) {
    const ROUNDS = 6;
    const pool = await QuestionService.timeline();
    const groups = [];
    for (let k = 0; k < ROUNDS && k * 3 + 2 < pool.length; k++) {
      groups.push(pool.slice(k * 3, k * 3 + 3));
    }
    let i = 0, score = 0, correct = 0, picked = [], locked = false, nextT = null;

    const el = app.render(`
      ${app.header(game.name, { right: '<span class="pill" id="score">0</span>' })}
      <div class="content">
        <div class="progress"><div id="prog"></div></div>
        <div class="center muted small" id="count" style="margin-bottom:6px"></div>
        <div class="center" style="font-weight:800;font-size:1.05rem;margin-bottom:8px">Eskiden yeniye doğru sırayla dokun (1 → 2 → 3)</div>
        <div class="tl-cards" id="cards"></div>
        <div class="feedback" id="fb"></div>
      </div>`);
    const $ = (s) => el.querySelector(s);
    app.setCleanup(() => clearTimeout(nextT));
    app.bindBack(el, 'Oyundan çıkmak istiyor musun?');

    function draw(reveal = false, ok = false) {
      const grp = groups[i];
      $('#cards').innerHTML = grp.map((ev, k) => {
        const ord = picked.indexOf(k);
        const cls = reveal ? (ok ? 'correct' : 'wrong') : ord >= 0 ? 'picked' : '';
        return `<button class="tl-card ${cls}" data-k="${k}">
          ${ord >= 0 ? `<span class="tl-order">${ord + 1}. sıra</span>` : ''}
          <span class="tl-cat">${U.esc(ev.cat)}</span>
          <span class="tl-title">${U.esc(ev.title)}</span>
          ${reveal ? `<span class="tl-year">${fmtYear(ev.year)}</span>` : ''}
        </button>`;
      }).join('');
      if (!reveal) {
        $('#cards').querySelectorAll('.tl-card').forEach((b) => b.addEventListener('click', () => toggle(+b.dataset.k)));
      }
    }

    function show() {
      locked = false; picked = [];
      $('#prog').style.width = (i / groups.length) * 100 + '%';
      $('#count').textContent = `Tur ${i + 1}/${groups.length}`;
      $('#fb').textContent = '';
      draw();
    }

    function toggle(k) {
      if (locked) return;
      const pos = picked.indexOf(k);
      if (pos >= 0) {
        picked.splice(pos, 1);
        Sound.click();
        return draw();
      }
      picked.push(k);
      Sound.click();
      draw();
      if (picked.length === 3) {
        locked = true;
        const grp = groups[i];
        const yrs = picked.map((idx) => grp[idx].year);
        const ok = yrs[0] <= yrs[1] && yrs[1] <= yrs[2];
        draw(true, ok);
        if (ok) {
          correct++; score += 150;
          Sound.correct(); U.vibrate(30);
          $('#fb').className = 'feedback ok';
          $('#fb').textContent = 'Doğru sıralama! +150 puan';
        } else {
          Sound.wrong(); U.vibrate([70, 40, 70]);
          const sorted = grp.slice().sort((a, b) => a.year - b.year).map((e) => fmtYear(e.year)).join(' → ');
          $('#fb').className = 'feedback no';
          $('#fb').textContent = `Doğru sıra: ${sorted}`;
        }
        $('#score').textContent = U.formatNumber(score);
        nextT = setTimeout(() => { i++; if (i < groups.length) show(); else finish(); }, 2000);
      }
    }

    function finish() {
      app.result({
        gameId: game.id,
        score,
        win: correct >= groups.length / 2,
        emoji: correct === groups.length ? '🏛️' : correct >= 4 ? '⏳' : '📜',
        title: correct === groups.length ? 'Kusursuz kronoloji!' : 'Tur tamamlandı!',
        detail: `Kronoloji · ${correct}/${groups.length}`,
        stats: [['Doğru', `${correct}/${groups.length}`], ['Puan', U.formatNumber(score)]],
      });
    }

    show();
  }

  App.register(game);
})();
