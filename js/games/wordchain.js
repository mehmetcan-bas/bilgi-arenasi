/* KELİME ZİNCİRİ: Son harften yeni kelime türetme — Yapay Zekâ veya 2 Kişilik Aynı Cihaz */
(function () {
  const game = {
    id: 'wordchain',
    name: 'Kelime Zinciri',
    icon: '🔗',
    desc: 'Son harften yeni kelime türet; Yapay Zekâya veya arkadaşına karşı yarış!',
    colors: ['#06b6d4', '#3b82f6'],

    start(app) {
      let mode = 'ai';
      let diff = 2;
      const el = app.intro(game, `
        <ul>
          <li>Ekrandaki kelimenin <b>son harfiyle</b> başlayan yeni bir Türkçe kelime yaz.</li>
          <li>Aynı kelimeleri tekrar kullanamazsın ve en az <b>2 harf</b> gereklidir.</li>
          <li>Her oyuncunun <b>3 canı</b> vardır; süresi dolan can kaybeder.</li>
          <li><b>Yapay Zekâ</b> modunda 2 ipucu hakkın bulunur.</li>
        </ul>`, () => play(app, mode, diff), `
        <div class="choice-title">Oyun Modu</div>
        <div class="choices">
          <button class="choice active" data-mode="ai">Yapay Zekâ<small>Tek kişilik düello</small></button>
          <button class="choice" data-mode="local">2 Kişi<small>Aynı cihazda sırayla</small></button>
        </div>
        <div id="wc-diff-wrap">
          <div class="choice-title">Zorluk & Süre</div>
          <div class="choices" style="grid-template-columns:repeat(3,1fr);margin-bottom:8px">
            ${[[1, 'Kolay', '18 sn'], [2, 'Orta', '14 sn'], [3, 'Zor', '10 sn']]
              .map(([d, t, s]) => `<button class="choice ${d === diff ? 'active' : ''}" data-lv="${d}"><span class="diff" data-l="${d}"><i></i><i></i><i></i></span>${t}<small>${s}</small></button>`).join('')}
          </div>
        </div>`);

      el.querySelectorAll('[data-mode]').forEach((b) => b.addEventListener('click', () => {
        Sound.click();
        mode = b.dataset.mode;
        el.querySelectorAll('[data-mode]').forEach((x) => x.classList.toggle('active', x === b));
      }));
      el.querySelectorAll('[data-lv]').forEach((b) => b.addEventListener('click', () => {
        Sound.click();
        diff = +b.dataset.lv;
        el.querySelectorAll('[data-lv]').forEach((x) => x.classList.toggle('active', x === b));
      }));
    },
  };

  const TR_WORD_RE = /^[abcçdefgğhıijklmnoöprsştuüvyz]{2,16}$/;
  const lowerTR = (s) => String(s || '').trim().toLocaleLowerCase('tr-TR');

  function buildDict() {
    const D = window.GameData || {};
    const seen = new Set();
    const byLetter = {};
    const pushWord = (raw) => {
      const w = lowerTR(String(raw || '').split('|')[0].trim());
      if (!w || w.includes(' ') || !TR_WORD_RE.test(w)) return;
      if (w.endsWith('ğ')) return;
      if (seen.has(w)) return;
      seen.add(w);
      const first = w.charAt(0);
      if (!byLetter[first]) byLetter[first] = [];
      byLetter[first].push(w);
    };
    if (D.ppBank) {
      Object.values(D.ppBank).forEach((arr) => arr.forEach((it) => pushWord(it[0])));
    }
    ['words', 'hangman', 'wordle', 'draw'].forEach((k) => {
      if (Array.isArray(D[k])) D[k].forEach((it) => pushWord(it.w || it));
    });
    const all = Array.from(seen);
    return { all, byLetter };
  }

  function lastChar(w) {
    const chars = Array.from(lowerTR(w));
    return chars[chars.length - 1] || 'a';
  }

  function play(app, mode, diff) {
    const dict = buildDict();
    const turnSec = { 1: 18, 2: 14, 3: 10 }[diff] || 14;
    const pNames = mode === 'ai' ? ['Sen', 'Yapay Zekâ'] : ['1. Oyuncu', '2. Oyuncu'];

    const used = new Set();
    const chain = [];
    const lives = [3, 3];
    const scores = [0, 0];
    let turn = 0; // 0 = P1/Sen, 1 = P2/AI
    let hintsLeft = mode === 'ai' ? 2 : 0;
    let streak = 0;
    let turnsDone = 0;
    let finished = false;
    let aiT = null;

    const starters = dict.all.filter((w) => {
      const ch = lastChar(w);
      return ch !== 'ğ' && (dict.byLetter[ch] || []).length >= 12;
    });
    const firstWord = starters.length ? starters[U.rand(0, starters.length - 1)] : 'kalem';
    used.add(firstWord);
    chain.push({ word: firstWord, by: -1 });

    const el = app.render(`
      ${app.header(game.name, { right: `<span class="pill" id="wc-time">${turnSec}</span><span class="pill" id="wc-score">0</span>` })}
      <div class="content">
        <div class="wc-players">
          <div class="wc-p active" id="wc-p0">
            <b>${U.esc(pNames[0])}</b>
            <span class="wc-hearts" id="wc-h0">♥♥♥</span>
          </div>
          <div class="wc-p" id="wc-p1">
            <b>${U.esc(pNames[1])}</b>
            <span class="wc-hearts" id="wc-h1">♥♥♥</span>
          </div>
        </div>

        <div class="question-card wc-stage" id="wc-stage">
          <span class="qcat" id="wc-turn-lbl">Sıra: ${U.esc(pNames[0])}</span>
          <div class="wc-cur-word" id="wc-cur">${U.upperTR(firstWord)}</div>
          <div class="wc-target">Yeni kelime <b id="wc-need">${U.upperTR(lastChar(firstWord))}</b> harfiyle başlamalı</div>
        </div>

        <div class="wc-chain" id="wc-chain"></div>

        <form class="answer-row" id="wc-form" autocomplete="off">
          <input class="answer-input" id="wc-inp" type="text" placeholder="Kelime yaz..." autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="send">
          ${mode === 'ai' ? `<button type="button" class="btn ghost small" id="wc-hint">${Icons.svg('hint', 15)} İpucu (${hintsLeft})</button>` : ''}
          <button type="submit" class="btn primary" id="wc-sub" aria-label="Gönder">${Icons.svg('check', 18)}</button>
        </form>
        <div class="feedback" id="wc-fb"></div>
      </div>`);

    const $ = (s) => el.querySelector(s);
    const input = $('#wc-inp');

    const timer = U.timer(turnSec, (r) => {
      $('#wc-time').textContent = Math.ceil(r);
      $('#wc-time').classList.toggle('warn', r <= 4);
      if (r <= 4 && r > 0 && Math.ceil(r) !== Math.ceil(r + 0.1)) Sound.tick();
    }, () => onTimeout());

    app.setCleanup(() => { finished = true; timer.stop(); clearTimeout(aiT); });
    app.bindBack(el, 'Kelime Zincirinden çıkmak istiyor musun?');

    function hearts(n) {
      return '♥'.repeat(Math.max(0, n)) + '♡'.repeat(Math.max(0, 3 - n));
    }

    function renderState() {
      const cur = chain[chain.length - 1].word;
      const req = lastChar(cur);
      $('#wc-p0').classList.toggle('active', turn === 0);
      $('#wc-p1').classList.toggle('active', turn === 1);
      $('#wc-h0').textContent = hearts(lives[0]);
      $('#wc-h1').textContent = hearts(lives[1]);
      $('#wc-turn-lbl').textContent = mode === 'ai' && turn === 1 ? 'Yapay Zekâ düşünüyor...' : `Sıra: ${pNames[turn]}`;
      $('#wc-cur').textContent = U.upperTR(cur);
      $('#wc-need').textContent = U.upperTR(req);
      $('#wc-score').textContent = mode === 'ai' ? U.formatNumber(scores[0]) : `${scores[0]} - ${scores[1]}`;
      if (U.animateSwap) U.animateSwap($('#wc-stage'));

      const recent = chain.slice(-6);
      $('#wc-chain').innerHTML = recent.map((item, idx) => {
        const cls = item.by === 0 ? 'p0' : item.by === 1 ? 'p1' : 'seed';
        return `<span class="wc-chip ${cls}${idx === recent.length - 1 ? ' last' : ''}">${U.upperTR(item.word)}</span>`;
      }).join('');

      const isAiTurn = mode === 'ai' && turn === 1;
      input.disabled = isAiTurn;
      $('#wc-sub').disabled = isAiTurn;
      const hb = $('#wc-hint');
      if (hb) hb.disabled = isAiTurn || hintsLeft <= 0;
    }

    function setFeedback(msg, cls = '') {
      const fb = $('#wc-fb');
      fb.textContent = msg;
      fb.className = 'feedback ' + cls;
    }

    function resetTimer() {
      timer.stop();
      timer.add(turnSec - timer.remaining);
      $('#wc-time').textContent = turnSec;
      $('#wc-time').classList.remove('warn');
      timer.start();
    }

    function acceptWord(word, who) {
      used.add(word);
      chain.push({ word, by: who });
      turnsDone++;
      if (who === 0) streak++;
      const pts = 40 + Array.from(word).length * 8 + (who === 0 && streak >= 3 ? 25 : 0);
      scores[who] += pts;
      Sound.correct();
      U.vibrate(25);
      if (who === 0 && U.floatScore) U.floatScore($('#wc-sub'), `+${pts}`, streak >= 3 ? 'gold' : 'ok');
      setFeedback(`${pNames[who]}: ${U.upperTR(word)} (+${pts})`, 'ok');

      // Son harf ğ veya devamı imkansızsa yeni güvenli başlangıç harfi üret
      if (lastChar(word) === 'ğ') {
        setFeedback('Son harf Ğ! Yeni zincir harfi veriliyor.', '');
      }

      turn = who === 0 ? 1 : 0;
      input.value = '';
      renderState();
      resetTimer();

      if (mode === 'ai' && turn === 1 && !finished) {
        scheduleAi();
      } else {
        try { input.focus({ preventScroll: true }); } catch (e) { /* yoksay */ }
      }
    }

    function scheduleAi() {
      clearTimeout(aiT);
      const delay = U.rand(650, 1250);
      aiT = setTimeout(() => {
        if (finished || turn !== 1) return;
        const req = lastChar(chain[chain.length - 1].word);
        const failChance = diff === 1 && turnsDone >= 8 ? 0.22 : diff === 2 && turnsDone >= 14 ? 0.12 : diff === 3 && turnsDone >= 20 ? 0.06 : 0;
        const pool = (dict.byLetter[req] || []).filter((w) => !used.has(w) && lastChar(w) !== 'ğ');
        if (!pool.length || Math.random() < failChance) {
          loseLife(1, 'Yapay Zekâ uygun kelime bulamadı!');
          return;
        }
        const pick = pool[U.rand(0, pool.length - 1)];
        acceptWord(pick, 1);
      }, delay);
    }

    function loseLife(who, reason) {
      lives[who]--;
      streak = 0;
      Sound.wrong();
      U.vibrate([70, 35, 70]);
      setFeedback(`${reason} (${pNames[who]} 1 can kaybetti)`, 'no');
      if (lives[who] <= 0) {
        finish(who === 1);
        return;
      }
      // Yeni harf tıkanıklığını açmak için yeni başlangıç kelimesi koy
      const fresh = starters.filter((w) => !used.has(w));
      if (fresh.length) {
        const nextSeed = fresh[U.rand(0, fresh.length - 1)];
        used.add(nextSeed);
        chain.push({ word: nextSeed, by: -1 });
      }
      turn = who === 0 ? 1 : 0;
      input.value = '';
      renderState();
      resetTimer();
      if (mode === 'ai' && turn === 1 && !finished) scheduleAi();
    }

    function onTimeout() {
      if (finished) return;
      loseLife(turn, `${pNames[turn]} süreyi aştı!`);
    }

    function submit() {
      if (finished || (mode === 'ai' && turn === 1)) return;
      const w = lowerTR(input.value);
      const req = lastChar(chain[chain.length - 1].word);
      if (!w) return;
      if (!TR_WORD_RE.test(w)) {
        Sound.wrong();
        setFeedback('En az 2 harfli geçerli tek bir Türkçe kelime yaz.', 'no');
        return;
      }
      if (w.charAt(0) !== req) {
        Sound.wrong();
        setFeedback(`Kelime "${U.upperTR(req)}" harfiyle başlamalı!`, 'no');
        return;
      }
      if (used.has(w)) {
        Sound.wrong();
        setFeedback(`"${U.upperTR(w)}" daha önce kullanıldı!`, 'no');
        return;
      }
      acceptWord(w, turn);
    }

    $('#wc-form').addEventListener('submit', (e) => {
      e.preventDefault();
      submit();
    });

    const hintBtn = $('#wc-hint');
    if (hintBtn) {
      hintBtn.addEventListener('click', () => {
        if (finished || turn !== 0 || hintsLeft <= 0) return;
        const req = lastChar(chain[chain.length - 1].word);
        const pool = (dict.byLetter[req] || []).filter((w) => !used.has(w));
        if (!pool.length) {
          setFeedback('Bu harf için hazır ipucu bulunamadı.', 'no');
          return;
        }
        hintsLeft--;
        hintBtn.innerHTML = `${Icons.svg('hint', 15)} İpucu (${hintsLeft})`;
        const pick = pool[U.rand(0, pool.length - 1)];
        input.value = U.upperTR(pick);
        Sound.click();
        setFeedback(`İpucu eklendi: ${U.upperTR(pick)}`, '');
      });
    }

    function finish(p1Won) {
      if (finished) return;
      finished = true;
      timer.stop();
      clearTimeout(aiT);

      if (mode === 'ai') {
        const finalScore = scores[0] + (p1Won ? 300 : 0);
        app.result({
          gameId: game.id,
          score: finalScore,
          win: p1Won,
          title: p1Won ? 'Yapay Zekâyı yendin!' : 'Yapay Zekâ kazandı',
          detail: `${turnsDone} halka · ${p1Won ? 'Galibiyet' : 'Mağlubiyet'}`,
          stats: [
            ['Zincir halkası', chain.length],
            ['Kalan can', lives[0]],
            ['Mod', ['Kolay', 'Orta', 'Zor'][diff - 1] || 'Orta'],
          ],
        });
      } else {
        const winnerIdx = lives[0] > lives[1] ? 0 : 1;
        const winScore = Math.max(scores[0], scores[1]);
        app.result({
          gameId: game.id,
          score: winScore,
          win: true,
          title: `${pNames[winnerIdx]} kazandı!`,
          detail: `${pNames[0]}: ${scores[0]} · ${pNames[1]}: ${scores[1]}`,
          stats: [
            [pNames[0], scores[0]],
            [pNames[1], scores[1]],
            ['Toplam kelime', chain.length],
          ],
        });
      }
    }

    renderState();
    resetTimer();
    try { input.focus({ preventScroll: true }); } catch (e) { /* yoksay */ }
  }

  App.register(game);
})();
