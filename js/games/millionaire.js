/* MİLYONER: artan zorluk, para basamakları, jokerler */
(function () {
  const PRIZES = [1000, 2000, 3000, 5000, 7500, 15000, 30000, 60000, 125000, 250000, 500000, 1000000];
  const SAFE = [1, 6]; // 2.000 ve 30.000 baraj noktaları
  const STEP_LABELS = [
    '1/12 · Isınma',
    '2/12 · Çok Kolay · Baraj',
    '3/12 · Kolay',
    '4/12 · Kolay-Orta',
    '5/12 · Orta',
    '6/12 · Orta-Üst',
    '7/12 · Zorlayıcı · Baraj',
    '8/12 · Zor',
    '9/12 · Çok Zor',
    '10/12 · Uzman',
    '11/12 · Usta',
    '12/12 · Milyonluk Soru',
  ];

  const game = {
    id: 'millionaire',
    name: 'Kim 1 Milyon İster',
    icon: '💰',
    desc: '12 soru, 3 joker, 1.000.000 puanlık büyük ödül.',
    colors: ['#0ea5e9', '#1e3a8a'],

    start(app) {
      app.intro(game, `
        <ul>
          <li><b>12 soru</b>, 500+ soruluk tekrarsız havuzdan her adımda artan 12 kademeli zorlukla gelir.</li>
          <li><b>2.000</b> ve <b>30.000</b> baraj puanlarıdır; yanlışta son geçtiğin baraja düşersin.</li>
          <li>Jokerler: <b>%50</b> (iki yanlışı siler), <b>Seyirci</b> (oylama), <b>Telefon</b> (arkadaşına sor).</li>
          <li>Emin değilsen <b>Çekil</b> ve kazandığını al.</li>
        </ul>`, () => play(app));
    },
  };

  async function play(app) {
    const questions = await QuestionService.millionaire();
    let i = 0, locked = false, t1 = null, t2 = null;
    const used = { fifty: false, audience: false, phone: false };
    let hidden = [];

    const el = app.render(`
      ${app.header(game.name)}
      <div class="content">
        <div class="ladder" id="ladder"></div>
        <div class="prize-now" id="prize"></div>
        <div class="lifelines">
          <button class="lifeline" data-l="fifty">%50</button>
          <button class="lifeline" data-l="audience">${Icons.svg('users', 14)} Seyirci</button>
          <button class="lifeline" data-l="phone">${Icons.svg('phone', 14)} Telefon</button>
        </div>
        <div class="question-card"><span class="qcat" id="qcat"></span><span id="qtext"></span></div>
        <div class="options" id="opts"></div>
        <div id="help"></div>
        <button class="btn ghost block walk-btn" id="walk">Çekil</button>
      </div>`);
    const $ = (s) => el.querySelector(s);
    app.setCleanup(() => { clearTimeout(t1); clearTimeout(t2); });
    app.bindBack(el, 'Oyundan çıkmak istiyor musun? Kazancın kaydedilmeyecek.');

    function safeAmount() {
      let s = 0;
      SAFE.forEach((k) => { if (i > k) s = PRIZES[k]; });
      return s;
    }

    function renderLadder() {
      $('#ladder').innerHTML = PRIZES.map((p, k) =>
        `<span class="${k < i ? 'done' : ''} ${k === i ? 'now' : ''} ${SAFE.includes(k) ? 'safe' : ''}">${p >= 1000000 ? '1M' : p >= 1000 ? p / 1000 + 'B' : p}</span>`).join('');
    }

    function show() {
      locked = false;
      hidden = [];
      const q = questions[i];
      if (QuestionService.markMillionaireSeen) QuestionService.markMillionaireSeen(i, q.qid);
      renderLadder();
      $('#prize').textContent = `${i + 1}. soru · ${U.formatNumber(PRIZES[i])} puan`;
      $('#qcat').textContent = STEP_LABELS[i] || '';
      $('#qtext').textContent = q.q;
      $('#help').innerHTML = '';
      $('#opts').innerHTML = q.o.map((o, k) =>
        `<button class="option" data-k="${k}"><span class="key">${'ABCD'[k]}</span><span>${U.esc(o)}</span></button>`).join('');
      $('#opts').querySelectorAll('.option').forEach((b) => b.addEventListener('click', () => choose(+b.dataset.k)));
      $('#walk').disabled = i === 0;
      $('#walk').textContent = i === 0 ? 'Çekil' : `Çekil (${U.formatNumber(PRIZES[i - 1])} puanla)`;
    }

    function choose(k) {
      if (locked || hidden.includes(k)) return;
      locked = true;
      Sound.click();
      const btns = $('#opts').querySelectorAll('.option');
      btns.forEach((b) => (b.disabled = true));
      btns[k].classList.add('selected');
      el.querySelectorAll('.lifeline, #walk').forEach((b) => (b.disabled = true));
      const q = questions[i];
      t1 = setTimeout(() => {
        btns[k].classList.remove('selected');
        btns[q.a].classList.add('correct');
        if (k === q.a) {
          Sound.correct(); U.vibrate(30);
          t2 = setTimeout(() => {
            i++;
            if (i >= questions.length) return finish(PRIZES[PRIZES.length - 1], 'win');
            el.querySelectorAll('.lifeline').forEach((b) => (b.disabled = used[b.dataset.l]));
            show();
          }, 1300);
        } else {
          btns[k].classList.add('wrong');
          Sound.wrong(); U.vibrate([80, 40, 80]);
          t2 = setTimeout(() => finish(safeAmount(), 'wrong'), 1800);
        }
      }, 1500);
    }

    el.querySelectorAll('.lifeline').forEach((b) => b.addEventListener('click', () => {
      if (locked) return;
      const l = b.dataset.l;
      if (used[l]) return;
      used[l] = true;
      b.disabled = true;
      Sound.click();
      const q = questions[i];
      const btns = $('#opts').querySelectorAll('.option');

      if (l === 'fifty') {
        const wrongs = U.shuffle([0, 1, 2, 3].filter((k) => k !== q.a && !hidden.includes(k))).slice(0, 2);
        wrongs.forEach((k) => { hidden.push(k); btns[k].classList.add('hidden'); });
      }

      if (l === 'audience') {
        const visible = [0, 1, 2, 3].filter((k) => !hidden.includes(k));
        // Zorluk arttıkça seyirci daha az emin olur
        const certainty = [78, 74, 68, 63, 58, 52, 47, 42, 37, 32, 28, 24][i] + U.rand(0, 10);
        const votes = [0, 0, 0, 0];
        votes[q.a] = certainty;
        let rest = 100 - certainty;
        const others = visible.filter((k) => k !== q.a);
        others.forEach((k, idx) => {
          const v = idx === others.length - 1 ? rest : U.rand(0, rest);
          votes[k] = v; rest -= v;
        });
        if (!others.length) votes[q.a] = 100;
        $('#help').innerHTML = `<div class="audience">${[0, 1, 2, 3].map((k) =>
          `<div><span>%${votes[k]}</span><i style="height:${votes[k] * 0.8}%"></i><b>${'ABCD'[k]}</b></div>`).join('')}</div>`;
      }

      if (l === 'phone') {
        const visible = [0, 1, 2, 3].filter((k) => !hidden.includes(k));
        const accuracy = [0.98, 0.95, 0.92, 0.88, 0.84, 0.78, 0.72, 0.65, 0.58, 0.50, 0.44, 0.38][i];
        const right = Math.random() < accuracy;
        const pick = right ? q.a : U.shuffle(visible.filter((k) => k !== q.a))[0] ?? q.a;
        const sure = right && Math.random() < 0.7;
        $('#help').innerHTML = `<div class="phone-msg">"${sure ? 'Bundan eminim' : 'Tam emin değilim ama'}, bence cevap <b>${'ABCD'[pick]}</b>: ${U.esc(q.o[pick])}."</div>`;
      }
    }));

    $('#walk').addEventListener('click', () => {
      if (locked || i === 0) return;
      app.confirm(`${U.formatNumber(PRIZES[i - 1])} puanla çekilmek istiyor musun?`, () => finish(PRIZES[i - 1], 'walk'));
    });

    function finish(amount, reason) {
      const titles = {
        win: 'TEBRİKLER! 1 MİLYONU KAZANDIN!',
        walk: 'Akıllıca bir karar! Çekildin.',
        wrong: amount ? 'Yanlış cevap! Baraj puanını aldın.' : 'Yanlış cevap! Elendin.',
      };
      app.result({
        gameId: game.id,
        score: amount,
        win: reason !== 'wrong' || amount > 0,
        emoji: reason === 'win' ? '💎' : reason === 'walk' ? '🏳️' : amount ? '🛟' : '💥',
        title: titles[reason],
        detail: `${Math.min(i + (reason === 'win' ? 0 : 1), 12)}. soru`,
        stats: [['Ulaşılan soru', Math.min(i + 1, 12)], ['Kullanılan joker', Object.values(used).filter(Boolean).length]],
      });
    }

    show();
  }

  App.register(game);
})();
