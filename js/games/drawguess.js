/* Çiz & Bil — 2–8 kişilik çok oyunculu çizim & tahmin oyunu (Online Özel / Rastgele Oda / Aynı Cihaz) */
(function () {
  const CW = 960;
  const CH = 640;

  const COLORS = [
    '#0F172A', '#475569', '#EF4444', '#F97316',
    '#EAB308', '#22C55E', '#14B8A6', '#3B82F6',
    '#8B5CF6', '#EC4899', '#92400E', '#FFFFFF',
  ];
  const SIZES = [4, 9, 16, 28];

  function hexToRgb(hex) {
    const h = hex.replace('#', '');
    return [
      parseInt(h.slice(0, 2), 16),
      parseInt(h.slice(2, 4), 16),
      parseInt(h.slice(4, 6), 16),
    ];
  }

  function floodFill(ctx, startX, startY, hexColor) {
    const sx = Math.max(0, Math.min(CW - 1, Math.floor(startX)));
    const sy = Math.max(0, Math.min(CH - 1, Math.floor(startY)));
    const img = ctx.getImageData(0, 0, CW, CH);
    const data = img.data;
    const idx0 = (sy * CW + sx) * 4;
    const sr = data[idx0], sg = data[idx0 + 1], sb = data[idx0 + 2], sa = data[idx0 + 3];
    const [fr, fg, fb] = hexToRgb(hexColor);
    if (Math.abs(sr - fr) < 6 && Math.abs(sg - fg) < 6 && Math.abs(sb - fb) < 6 && sa > 245) return false;

    const tol = 36;
    const match = (i) => Math.abs(data[i] - sr) <= tol
      && Math.abs(data[i + 1] - sg) <= tol
      && Math.abs(data[i + 2] - sb) <= tol
      && Math.abs(data[i + 3] - sa) <= tol;

    const visited = new Uint8Array(CW * CH);
    const stack = [sx, sy];
    while (stack.length) {
      let y = stack.pop();
      let x = stack.pop();
      let pos = y * CW + x;
      if (visited[pos] || !match(pos * 4)) continue;

      while (x > 0 && !visited[y * CW + (x - 1)] && match((y * CW + (x - 1)) * 4)) x--;
      let spanUp = false, spanDown = false;
      while (x < CW) {
        pos = y * CW + x;
        const p4 = pos * 4;
        if (visited[pos] || !match(p4)) break;
        visited[pos] = 1;
        data[p4] = fr;
        data[p4 + 1] = fg;
        data[p4 + 2] = fb;
        data[p4 + 3] = 255;

        if (y > 0) {
          const up = (y - 1) * CW + x;
          const upM = !visited[up] && match(up * 4);
          if (!spanUp && upM) { stack.push(x, y - 1); spanUp = true; }
          else if (spanUp && !upM) spanUp = false;
        }
        if (y < CH - 1) {
          const dn = (y + 1) * CW + x;
          const dnM = !visited[dn] && match(dn * 4);
          if (!spanDown && dnM) { stack.push(x, y + 1); spanDown = true; }
          else if (spanDown && !dnM) spanDown = false;
        }
        x++;
      }
    }
    ctx.putImageData(img, 0, 0);
    return true;
  }

  function levenshtein(a, b) {
    if (a === b) return 0;
    const m = a.length, n = b.length;
    if (!m) return n;
    if (!n) return m;
    const dp = Array.from({ length: n + 1 }, (_, i) => i);
    for (let i = 1; i <= m; i++) {
      let prev = dp[0];
      dp[0] = i;
      for (let j = 1; j <= n; j++) {
        const tmp = dp[j];
        dp[j] = a[i - 1] === b[j - 1] ? prev : 1 + Math.min(prev, dp[j], dp[j - 1]);
        prev = tmp;
      }
    }
    return dp[n];
  }

  function buildMask(word, revealedSet) {
    return Array.from(word).map((ch, idx) => {
      if (ch === ' ') return '  ';
      if (revealedSet && revealedSet.has(idx)) return ch;
      return '_';
    }).join(' ');
  }

  function pickCandidates(usedSet, count = 3) {
    const bank = (window.GameData && GameData.draw) || [];
    let pool = bank.filter((item) => !usedSet.has(item.w));
    if (pool.length < count) pool = bank.slice();
    return U.shuffle(pool).slice(0, count);
  }

  function createCanvasPainter(canvas, onUndoChange) {
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    let undoStack = [];

    function reset() {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, CW, CH);
      undoStack = [ctx.getImageData(0, 0, CW, CH)];
      if (onUndoChange) onUndoChange(false);
    }

    function pushSnapshot() {
      undoStack.push(ctx.getImageData(0, 0, CW, CH));
      if (undoStack.length > 25) undoStack.shift();
      if (onUndoChange) onUndoChange(undoStack.length > 1);
    }

    function undo() {
      if (undoStack.length <= 1) return false;
      undoStack.pop();
      ctx.putImageData(undoStack[undoStack.length - 1], 0, 0);
      if (onUndoChange) onUndoChange(undoStack.length > 1);
      return true;
    }

    function drawSegment(pts, color, size, tool) {
      if (!pts || !pts.length) return;
      ctx.save();
      ctx.strokeStyle = tool === 'eraser' ? '#FFFFFF' : color;
      ctx.fillStyle = tool === 'eraser' ? '#FFFFFF' : color;
      ctx.lineWidth = size;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      if (pts.length === 1) {
        ctx.beginPath();
        ctx.arc(pts[0][0] * CW, pts[0][1] * CH, size / 2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.moveTo(pts[0][0] * CW, pts[0][1] * CH);
        for (let i = 1; i < pts.length; i++) {
          ctx.lineTo(pts[i][0] * CW, pts[i][1] * CH);
        }
        ctx.stroke();
      }
      ctx.restore();
    }

    function fillAt(nx, ny, color) {
      return floodFill(ctx, nx * CW, ny * CH, color);
    }

    reset();
    return { reset, pushSnapshot, undo, drawSegment, fillAt };
  }

  const game = {
    id: 'drawguess',
    name: 'Çiz & Bil',
    desc: '8 kişiye kadar odalar kur veya rastgele eşleş; sırayla çiz, arkadaşlarının ne çizdiğini tahmin et!',
    colors: ['#EC4899', '#C7FF4D'],

    start(app) {
      let setupTab = 'private'; // private | random | local
      let privCap = 6;
      let localCap = 3;
      let rounds = 2;
      let drawTime = 80;
      let activeRoom = null;
      let handedOff = false;

      const defaultMe = AuthService.isLoggedIn() ? Profile.getName() : 'Oyuncu';

      const el = app.render(`
        ${app.header(game.name)}
        <div class="content intro">
          <div class="intro-head">
            <div class="intro-icon" data-game="${game.id}" style="--gc:${game.colors[0]}">${Icons.game(game.id, 52)}</div>
            <p>${U.esc(game.desc)}</p>
          </div>
          <div class="rules">
            <b>Nasıl oynanır?</b>
            <ul>
              <li>Her tur bir oyuncu 3 kelimeden birini seçip çizer, diğerleri yazarak tahmin eder.</li>
              <li><b>Özel Oda:</b> Kurucu 2–8 arası kişi sınırını belirler, arkadaşlarını 5 haneli kodla davet eder.</li>
              <li><b>Rastgele Oda:</b> Açık bir odaya katıl veya eşleş; odadaki herkes <b>Hazır</b> dediğinde oyun otomatik başlar.</li>
            </ul>
          </div>

          <div class="choice-title">Oyun Modu</div>
          <div class="tabs" style="margin-bottom:12px">
            <button type="button" class="tab active" data-dgmode="private">${Icons.svg('wifi', 14)}<span>Özel Oda</span></button>
            <button type="button" class="tab" data-dgmode="random">${Icons.svg('compass', 14)}<span>Rastgele Oda</span></button>
            <button type="button" class="tab" data-dgmode="local">${Icons.svg('users', 14)}<span>Aynı Cihaz</span></button>
          </div>

          <label class="field" style="margin-bottom:12px" id="dg-name-wrap">
            <span>Takma Adın</span>
            <input id="dg-name" maxlength="16" value="${U.esc(defaultMe)}" placeholder="Oyuncu adın">
          </label>

          <div id="dg-shared-cfg">
            <div class="choice-title">Tur & Süre</div>
            <div class="chips" style="margin-bottom:12px">
              ${[1, 2, 3].map((r) => `<button type="button" class="chip ${r === rounds ? 'active' : ''}" data-dgrnd="${r}">${r} Tur</button>`).join('')}
              ${[60, 80, 100].map((s) => `<button type="button" class="chip ${s === drawTime ? 'active' : ''}" data-dgsec="${s}">${s} sn</button>`).join('')}
            </div>
          </div>

          <div id="dg-online-cap">
            <div class="choice-title">Oda Kişi Sınırı (2–8 Kişi)</div>
            <div class="chips" style="margin-bottom:12px">
              ${[2, 3, 4, 5, 6, 7, 8].map((n) => `<button type="button" class="chip ${n === privCap ? 'active' : ''}" data-dgcap="${n}">${n} Kişi</button>`).join('')}
            </div>
          </div>

          <div id="dg-panel-private">
            <div class="room-box">
              <div class="room-col">
                <b>Oda Kur</b>
                <p>Kişi sayısını belirle ve 5 haneli kodu paylaş.</p>
                <button type="button" class="btn primary block" id="dg-create-priv">Özel Oda Kur</button>
              </div>
              <div class="room-sep"><span>veya</span></div>
              <div class="room-col">
                <b>Koda Katıl</b>
                <input class="room-code-input" id="dg-code-in" maxlength="5" placeholder="KODU GİR" autocomplete="off">
                <button type="button" class="btn ghost block" id="dg-join-code">Odaya Katıl</button>
              </div>
            </div>
          </div>

          <div id="dg-panel-random" style="display:none">
            <div class="dg-match-box">
              <p class="small muted" style="margin:0 0 10px">Rastgele odada en az 2 oyuncu olup <b>herkes Hazır verdiğinde</b> oyun otomatik başlar.</p>
              <button type="button" class="btn primary block big" id="dg-match-btn">${Icons.svg('zap', 16)} Rastgele Odaya Katıl</button>
            </div>
            <div class="dg-open-head">
              <span>Açık Rastgele Odalar</span>
              <button type="button" class="btn ghost small" id="dg-refresh-open">${Icons.svg('reload', 13)} Yenile</button>
            </div>
            <div class="dg-open-list" id="dg-open-list">
              <p class="small muted">Açık odalar yükleniyor…</p>
            </div>
          </div>

          <div id="dg-panel-local" style="display:none">
            <div class="choice-title">Oyuncu Sayısı</div>
            <div class="chips" style="margin-bottom:12px">
              ${[2, 3, 4, 5, 6, 7, 8].map((n) => `<button type="button" class="chip ${n === localCap ? 'active' : ''}" data-dglcap="${n}">${n} Kişi</button>`).join('')}
            </div>
            <div class="dg-local-names" id="dg-local-names"></div>
            <button type="button" class="btn primary block big" id="dg-start-local">Partiyi Başlat</button>
          </div>

          <p class="auth-err" id="dg-err"></p>
        </div>
      `);

      app.bindBack(el);
      app.setCleanup(() => { if (!handedOff && activeRoom) activeRoom.close(); });
      const $ = (s) => el.querySelector(s);

      function renderLocalInputs() {
        const box = $('#dg-local-names');
        const old = [...box.querySelectorAll('input')].map((i) => i.value);
        box.innerHTML = Array.from({ length: localCap }, (_, i) => {
          const val = old[i] || (i === 0 ? defaultMe : `Oyuncu ${i + 1}`);
          return `<label class="field"><span>${i + 1}. Oyuncu</span><input maxlength="14" value="${U.esc(val)}" placeholder="Oyuncu ${i + 1}"></label>`;
        }).join('');
      }
      renderLocalInputs();

      async function loadOpenRooms() {
        const listEl = $('#dg-open-list');
        listEl.innerHTML = '<p class="small muted">Odalar aranıyor…</p>';
        try {
          const list = await Duel.listOpenRooms(game.id);
          if (!list.length) {
            listEl.innerHTML = '<p class="small muted">Şu anda açık rastgele oda yok. Yukarıdaki butonla ilk odayı açabilirsin.</p>';
            return;
          }
          listEl.innerHTML = list.map((r) => `
            <div class="dg-open-row">
              <div>
                <b>${U.esc(r.host)} <span class="lvl-pill">${r.count}/${r.maxPlayers} Kişi</span></b>
                <small>${(r.config && r.config.rounds) || 2} Tur · ${(r.config && r.config.drawTime) || 80} sn</small>
              </div>
              <button type="button" class="btn ghost small" data-open-join="${U.esc(r.code)}">Katıl</button>
            </div>`).join('');
          listEl.querySelectorAll('[data-open-join]').forEach((b) => b.addEventListener('click', () => {
            joinSpecificRoom(b.dataset.openJoin);
          }));
        } catch (err) {
          listEl.innerHTML = `<p class="small muted">${U.esc(err.message)}</p>`;
        }
      }

      el.querySelectorAll('[data-dgmode]').forEach((b) => b.addEventListener('click', () => {
        Sound.click();
        setupTab = b.dataset.dgmode;
        el.querySelectorAll('[data-dgmode]').forEach((x) => x.classList.toggle('active', x === b));
        $('#dg-panel-private').style.display = setupTab === 'private' ? '' : 'none';
        $('#dg-panel-random').style.display = setupTab === 'random' ? '' : 'none';
        $('#dg-panel-local').style.display = setupTab === 'local' ? '' : 'none';
        $('#dg-name-wrap').style.display = setupTab === 'local' ? 'none' : '';
        $('#dg-online-cap').style.display = setupTab === 'local' ? 'none' : '';
        $('#dg-err').textContent = '';
        if (setupTab === 'random') loadOpenRooms();
      }));

      el.querySelectorAll('[data-dgrnd]').forEach((b) => b.addEventListener('click', () => {
        Sound.click();
        rounds = Number(b.dataset.dgrnd);
        el.querySelectorAll('[data-dgrnd]').forEach((x) => x.classList.toggle('active', x === b));
      }));
      el.querySelectorAll('[data-dgsec]').forEach((b) => b.addEventListener('click', () => {
        Sound.click();
        drawTime = Number(b.dataset.dgsec);
        el.querySelectorAll('[data-dgsec]').forEach((x) => x.classList.toggle('active', x === b));
      }));
      el.querySelectorAll('[data-dgcap]').forEach((b) => b.addEventListener('click', () => {
        Sound.click();
        privCap = Number(b.dataset.dgcap);
        el.querySelectorAll('[data-dgcap]').forEach((x) => x.classList.toggle('active', x === b));
      }));
      el.querySelectorAll('[data-dglcap]').forEach((b) => b.addEventListener('click', () => {
        Sound.click();
        localCap = Number(b.dataset.dglcap);
        el.querySelectorAll('[data-dglcap]').forEach((x) => x.classList.toggle('active', x === b));
        renderLocalInputs();
      }));

      async function enterLobby(room) {
        activeRoom = room;
        handedOff = true;
        showLobby(app, room);
      }

      async function joinSpecificRoom(code) {
        const name = ($('#dg-name').value || '').trim() || 'Oyuncu';
        $('#dg-err').textContent = '';
        try {
          const room = await Duel.joinRoom(code, name);
          Sound.correct();
          enterLobby(room);
        } catch (err) {
          Sound.wrong();
          $('#dg-err').textContent = err.message;
        }
      }

      $('#dg-create-priv').addEventListener('click', async () => {
        const name = ($('#dg-name').value || '').trim() || 'Kurucu';
        $('#dg-err').textContent = '';
        $('#dg-create-priv').disabled = true;
        try {
          const room = await Duel.createRoom(game.id, name, { rounds, drawTime }, { maxPlayers: privCap, isPublic: false });
          Sound.correct();
          enterLobby(room);
        } catch (err) {
          Sound.wrong();
          $('#dg-create-priv').disabled = false;
          $('#dg-err').textContent = err.message;
        }
      });

      $('#dg-join-code').addEventListener('click', async () => {
        const code = ($('#dg-code-in').value || '').trim().toUpperCase();
        if (code.length < 4) { $('#dg-err').textContent = 'Geçerli bir oda kodu gir.'; return; }
        $('#dg-join-code').disabled = true;
        await joinSpecificRoom(code);
        $('#dg-join-code').disabled = false;
      });

      $('#dg-match-btn').addEventListener('click', async () => {
        const name = ($('#dg-name').value || '').trim() || 'Oyuncu';
        $('#dg-err').textContent = '';
        $('#dg-match-btn').disabled = true;
        try {
          const room = await Duel.matchRoom(game.id, name, privCap, { rounds, drawTime });
          Sound.correct();
          enterLobby(room);
        } catch (err) {
          Sound.wrong();
          $('#dg-match-btn').disabled = false;
          $('#dg-err').textContent = err.message;
        }
      });

      $('#dg-refresh-open').addEventListener('click', () => {
        Sound.click();
        loadOpenRooms();
      });

      $('#dg-start-local').addEventListener('click', () => {
        Sound.click();
        const names = [...$('#dg-local-names').querySelectorAll('input')].map((inp, idx) => (inp.value || '').trim() || `Oyuncu ${idx + 1}`);
        handedOff = true;
        launchLocal(app, { names, rounds, drawTime });
      });
    },
  };

  function showLobby(app, room) {
    let myReady = false;
    let launched = false;
    const isHost = room.seat === 0;

    const el = app.render(`
      ${app.header('Çiz & Bil — Bekleme Odası', () => { room.close(); app.home(); })}
      <div class="content intro">
        <div class="dg-lobby-card">
          <div class="dg-lobby-top">
            <div>
              <span class="small muted">${room.isPublic ? 'Rastgele / Herkese Açık Oda' : 'Özel Oda'}</span>
              <div class="dg-lobby-code-row">
                <b class="room-code" id="dg-lcode">${U.esc(room.code)}</b>
                <button type="button" class="btn ghost small" id="dg-lcopy">${Icons.svg('copy', 14)} Kopyala</button>
              </div>
            </div>
            <div class="dg-cap-pill num" id="dg-lcap">1/${room.maxPlayers}</div>
          </div>

          <p class="small muted" id="dg-lhint" style="margin:6px 0 12px"></p>

          <div class="dg-lobby-players" id="dg-lplayers"></div>

          <div class="dg-lobby-actions">
            <button type="button" class="btn primary block" id="dg-ready-btn">${Icons.svg('check', 15)} Hazırım</button>
            ${isHost && !room.isPublic ? `<button type="button" class="btn ghost block" id="dg-host-start" disabled>Oyunu Başlat (En az 2 kişi)</button>` : ''}
          </div>
          <p class="auth-err" id="dg-lerr"></p>
        </div>
      </div>
    `);

    const $ = (s) => el.querySelector(s);

    function renderLobby() {
      const players = room.players || [];
      const me = players.find((p) => p.seat === room.seat);
      myReady = !!(me && me.ready);

      $('#dg-lcap').textContent = `${players.length}/${room.maxPlayers}`;
      const readyCount = players.filter((p) => p.ready).length;
      if (room.isPublic) {
        $('#dg-lhint').textContent = players.length < 2
          ? 'En az 2 oyuncu katılana kadar bekleniyor…'
          : `Herkes Hazır verdiğinde oyun otomatik başlar (${readyCount}/${players.length} hazır).`;
      } else {
        $('#dg-lhint').textContent = isHost
          ? `Özel oda · En az 2 oyuncu olduğunda oyunu başlatabilirsin (${readyCount}/${players.length} hazır).`
          : 'Oda kurucusunun oyunu başlatması bekleniyor…';
      }

      $('#dg-lplayers').innerHTML = players.map((p) => `
        <div class="dg-lp-row ${p.seat === room.seat ? 'me' : ''}">
          <span class="dg-lp-seat num">${p.seat + 1}</span>
          <span class="dg-lp-name">${U.esc(p.name)}${p.seat === 0 ? ' <small class="lvl-pill">Kurucu</small>' : ''}</span>
          <span class="dg-lp-badge ${p.ready ? 'ready' : ''}">${p.ready ? 'Hazır' : 'Bekliyor'}</span>
        </div>`).join('');

      const rBtn = $('#dg-ready-btn');
      rBtn.className = `btn ${myReady ? 'ghost' : 'primary'} block`;
      rBtn.innerHTML = myReady ? 'Hazırım İptal' : `${Icons.svg('check', 15)} Hazırım`;

      const startBtn = $('#dg-host-start');
      if (startBtn) {
        startBtn.disabled = players.length < 2;
        startBtn.textContent = players.length < 2 ? 'Oyunu Başlat (En az 2 kişi)' : `Oyunu Başlat (${players.length} Kişi)`;
      }
    }

    function launchIfNeeded() {
      if (launched) return;
      launched = true;
      offJoin(); offReady(); offStart(); offSync();
      Sound.win();
      launchOnline(app, room);
    }

    const offSync = room.on('sync', (d) => {
      renderLobby();
      if (d && d.started) launchIfNeeded();
    });
    const offJoin = room.on('join', () => { Sound.click(); renderLobby(); });
    const offReady = room.on('ready', () => { renderLobby(); });
    const offStart = room.on('start', () => { launchIfNeeded(); });

    app.setCleanup(() => {
      offSync(); offJoin(); offReady(); offStart();
      if (!launched) room.close();
    });

    $('#dg-lcopy').addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(room.code); app.toast(`Oda kodu kopyalandı: ${room.code}`); }
      catch (e) { app.toast(`Oda kodu: ${room.code}`); }
    });

    $('#dg-ready-btn').addEventListener('click', async () => {
      Sound.click();
      $('#dg-ready-btn').disabled = true;
      try {
        const res = await room.ready(!myReady);
        if (res && res.started) launchIfNeeded();
      } catch (err) {
        $('#dg-lerr').textContent = err.message;
      } finally {
        if (!launched) $('#dg-ready-btn').disabled = false;
      }
    });

    const hostBtn = $('#dg-host-start');
    if (hostBtn) {
      hostBtn.addEventListener('click', async () => {
        Sound.click();
        hostBtn.disabled = true;
        try {
          await room.start();
          launchIfNeeded();
        } catch (err) {
          hostBtn.disabled = false;
          $('#dg-lerr').textContent = err.message;
        }
      });
    }

    renderLobby();
  }

  function renderPodium(app, players, scores, onReplay) {
    app.cleanup();
    const ranked = players
      .map((name, i) => ({ name, score: scores[i] || 0, seat: i }))
      .sort((a, b) => b.score - a.score);
    const win = ranked[0];
    Sound.win();
    U.vibrate([60, 40, 60]);

    const el = app.render(`
      <div class="result">
        <div class="result-kicker">${Icons.game('drawguess', 16)}<span>Çiz & Bil · Oyun Bitti</span></div>
        <h2>${U.esc(win.name)} kazandı!</h2>
        <div class="dg-podium">
          ${ranked.map((r, idx) => `
            <div class="dg-pod-row ${idx === 0 ? 'first' : ''}">
              <span class="lb-rank">${idx + 1}</span>
              <span class="dg-pod-name">${U.esc(r.name)}</span>
              <b class="lb-score num">${U.formatNumber(r.score)}</b>
            </div>`).join('')}
        </div>
        <div class="result-actions">
          <button class="btn primary block span-2" id="dg-again">${Icons.svg('reload', 16)} Tekrar oyna</button>
          <button class="btn ghost block span-2" id="dg-home">${Icons.svg('home', 16)} Ana menü</button>
        </div>
      </div>`, 'screen-result');

    el.querySelector('#dg-again').addEventListener('click', () => { Sound.click(); onReplay(); });
    el.querySelector('#dg-home').addEventListener('click', () => { Sound.click(); app.home(); });
  }

  function buildGameShell(app, { title, onExit }) {
    return app.render(`
      ${app.header(title, onExit)}
      <div class="content dg-wrap">
        <div class="dg-hud">
          <div class="dg-round" id="dg-round">Tur 1</div>
          <div class="dg-word" id="dg-word">Hazırlanıyor…</div>
          <div class="dg-timer num" id="dg-timer">--</div>
        </div>

        <div class="dg-layout">
          <aside class="dg-players-panel" id="dg-scores"></aside>

          <section class="dg-stage">
            <div class="dg-canvas-wrap">
              <canvas id="dg-canvas" width="${CW}" height="${CH}"></canvas>
              <div class="dg-overlay" id="dg-overlay" style="display:none"></div>
            </div>
            <div class="dg-tools" id="dg-tools">
              <div class="dg-palette">
                ${COLORS.map((c, idx) => `<button type="button" class="dg-col-btn ${idx === 0 ? 'active' : ''}${c === '#FFFFFF' ? ' is-white' : ''}" data-col="${c}" style="background:${c}" aria-label="Renk ${c}"></button>`).join('')}
              </div>
              <div class="dg-tool-row">
                <div class="dg-sizes">
                  ${SIZES.map((sz, idx) => `<button type="button" class="dg-sz-btn ${idx === 1 ? 'active' : ''}" data-sz="${sz}" aria-label="Kalınlık ${sz}"><span style="width:${Math.min(18, sz)}px;height:${Math.min(18, sz)}px"></span></button>`).join('')}
                </div>
                <div class="dg-acts">
                  <button type="button" class="btn ghost small active" id="dg-t-pen">${Icons.svg('pencil', 14)} Kalem</button>
                  <button type="button" class="btn ghost small" id="dg-t-fill">Doldur</button>
                  <button type="button" class="btn ghost small" id="dg-t-eraser">${Icons.svg('eraser', 14)} Silgi</button>
                  <button type="button" class="btn ghost small" id="dg-undo" disabled>${Icons.svg('back', 14)} Geri</button>
                  <button type="button" class="btn ghost small" id="dg-clear">Temizle</button>
                </div>
              </div>
            </div>
          </section>

          <aside class="dg-chat-panel">
            <div class="dg-chat-log" id="dg-chat"></div>
            <form class="dg-guess-form" id="dg-form" autocomplete="off">
              <input class="answer-input" id="dg-guess-in" placeholder="Tahminini yaz..." autocomplete="off">
              <button type="submit" class="btn primary small" id="dg-guess-send">Gönder</button>
            </form>
            <div class="dg-party-bar" id="dg-party" style="display:none"></div>
          </aside>
        </div>
      </div>
    `, 'screen-board screen-draw');
  }

  function attachDrawingHandlers(canvas, painter, stateRef, onEmit) {
    let drawing = false;
    let pendingPts = [];
    let flushTimer = null;

    function normPt(e) {
      const r = canvas.getBoundingClientRect();
      return [
        Math.round(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * 1000) / 1000,
        Math.round(Math.max(0, Math.min(1, (e.clientY - r.top) / r.height)) * 1000) / 1000,
      ];
    }

    function flush() {
      if (!pendingPts.length) return;
      const pts = pendingPts;
      pendingPts = [pts[pts.length - 1]]; // süreklilik için son noktayı tut
      if (pts.length > 1 && onEmit) {
        onEmit({ type: 'stroke', pts, color: stateRef.color, size: stateRef.size, tool: stateRef.tool });
      }
    }

    const onDown = (e) => {
      if (!stateRef.canDraw || e.button > 0) return;
      e.preventDefault();
      const pt = normPt(e);
      if (stateRef.tool === 'fill') {
        if (painter.fillAt(pt[0], pt[1], stateRef.color)) {
          painter.pushSnapshot();
          if (onEmit) onEmit({ type: 'fill', x: pt[0], y: pt[1], color: stateRef.color });
          Sound.click();
        }
        return;
      }
      drawing = true;
      pendingPts = [pt];
      painter.drawSegment([pt], stateRef.color, stateRef.size, stateRef.tool);
      if (onEmit) onEmit({ type: 'stroke', pts: [pt], color: stateRef.color, size: stateRef.size, tool: stateRef.tool });
      flushTimer = setInterval(flush, 50);
    };

    const onMove = (e) => {
      if (!drawing || !stateRef.canDraw) return;
      const pt = normPt(e);
      const last = pendingPts[pendingPts.length - 1];
      painter.drawSegment([last, pt], stateRef.color, stateRef.size, stateRef.tool);
      pendingPts.push(pt);
      if (pendingPts.length >= 10) flush();
    };

    const onUp = () => {
      if (!drawing) return;
      drawing = false;
      clearInterval(flushTimer);
      flushTimer = null;
      if (pendingPts.length > 1 && onEmit) {
        onEmit({ type: 'stroke', pts: pendingPts, color: stateRef.color, size: stateRef.size, tool: stateRef.tool });
      }
      pendingPts = [];
      painter.pushSnapshot();
    };

    canvas.addEventListener('pointerdown', onDown);
    document.addEventListener('pointermove', onMove);
    document.addEventListener('pointerup', onUp);
    document.addEventListener('pointercancel', onUp);

    return () => {
      clearInterval(flushTimer);
      canvas.removeEventListener('pointerdown', onDown);
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerup', onUp);
      document.removeEventListener('pointercancel', onUp);
    };
  }

  function wireToolControls(el, painter, stateRef, onEmit) {
    const penBtn = el.querySelector('#dg-t-pen');
    const fillBtn = el.querySelector('#dg-t-fill');
    const eraserBtn = el.querySelector('#dg-t-eraser');
    const setTool = (t) => {
      stateRef.tool = t;
      penBtn.classList.toggle('active', t === 'pen');
      fillBtn.classList.toggle('active', t === 'fill');
      eraserBtn.classList.toggle('active', t === 'eraser');
      Sound.click();
    };
    penBtn.addEventListener('click', () => setTool('pen'));
    fillBtn.addEventListener('click', () => setTool('fill'));
    eraserBtn.addEventListener('click', () => setTool('eraser'));

    el.querySelectorAll('[data-col]').forEach((b) => b.addEventListener('click', () => {
      Sound.click();
      stateRef.color = b.dataset.col;
      if (stateRef.tool === 'eraser') setTool('pen');
      el.querySelectorAll('[data-col]').forEach((x) => x.classList.toggle('active', x === b));
    }));

    el.querySelectorAll('[data-sz]').forEach((b) => b.addEventListener('click', () => {
      Sound.click();
      stateRef.size = Number(b.dataset.sz);
      el.querySelectorAll('[data-sz]').forEach((x) => x.classList.toggle('active', x === b));
    }));

    el.querySelector('#dg-undo').addEventListener('click', () => {
      if (!stateRef.canDraw) return;
      if (painter.undo()) {
        Sound.click();
        if (onEmit) onEmit({ type: 'undo' });
      }
    });

    el.querySelector('#dg-clear').addEventListener('click', () => {
      if (!stateRef.canDraw) return;
      Sound.click();
      painter.reset();
      if (onEmit) onEmit({ type: 'clear' });
    });
  }

  function launchOnline(app, room) {
    const players = (room.players || []).map((p) => p.name);
    const nPlayers = players.length;
    const rounds = Math.max(1, Number((room.config && room.config.rounds) || 2));
    const drawTime = Math.max(30, Number((room.config && room.config.drawTime) || 80));
    const totalTurns = nPlayers * rounds;

    const el = buildGameShell(app, {
      title: `Çiz & Bil · Oda ${room.code}`,
      onExit: () => app.confirm('Odadan çıkılsın mı?', () => { room.close(); app.home(); }),
    });
    const $ = (s) => el.querySelector(s);
    const canvas = $('#dg-canvas');
    const painter = createCanvasPainter(canvas, (can) => { $('#dg-undo').disabled = !can; });

    const brush = { color: COLORS[0], size: SIZES[1], tool: 'pen', canDraw: false };
    const scores = new Array(nPlayers).fill(0);
    const usedWords = new Set();

    let turnIdx = 0;
    let drawerSeat = 0;
    let secretWord = null;
    let currentMask = '';
    let guessedSeats = new Set();
    let revealedIdx = new Set();
    let timeLeft = drawTime;
    let ticker = null;
    let ended = false;
    let timers = [];

    const addTimer = (fn, ms) => { const id = setTimeout(fn, ms); timers.push(id); return id; };

    function pushChat(text, kind = '') {
      const log = $('#dg-chat');
      const div = document.createElement('div');
      div.className = `dg-msg ${kind}`;
      div.textContent = text;
      log.appendChild(div);
      log.scrollTop = log.scrollHeight;
    }

    function renderScores() {
      $('#dg-scores').innerHTML = players.map((name, i) => {
        const isD = i === drawerSeat;
        const isG = guessedSeats.has(i);
        return `
          <div class="dg-pcard ${isD ? 'drawing' : isG ? 'guessed' : ''} ${i === room.seat ? 'me' : ''}">
            <div class="dg-pcard-top">
              <b>${U.esc(name)}</b>
              <span class="num">${scores[i]}</span>
            </div>
            <small>${isD ? 'Çiziyor' : isG ? 'Bildi' : 'Tahmin ediyor'}</small>
          </div>`;
      }).join('');
    }

    function updateUiState() {
      const roundNum = Math.floor(turnIdx / nPlayers) + 1;
      $('#dg-round').textContent = `Tur ${Math.min(rounds, roundNum)}/${rounds}`;
      $('#dg-timer').textContent = `${timeLeft}s`;
      const isDrawer = room.seat === drawerSeat;
      $('#dg-tools').style.display = isDrawer && brush.canDraw ? '' : 'none';
      $('#dg-form').style.display = isDrawer ? 'none' : '';
      $('#dg-guess-in').disabled = isDrawer || guessedSeats.has(room.seat) || !currentMask;
      $('#dg-guess-send').disabled = $('#dg-guess-in').disabled;
      $('#dg-word').innerHTML = isDrawer && secretWord
        ? `<span class="dg-secret">${U.esc(secretWord.w)}</span> <small class="muted">(${U.esc(secretWord.c)})</small>`
        : `<span class="dg-mask num">${U.esc(currentMask || 'Kelime seçiliyor…')}</span>`;
      renderScores();
    }

    function showWordPicker() {
      const opts = pickCandidates(usedWords, 3);
      const ov = $('#dg-overlay');
      ov.style.display = '';
      ov.innerHTML = `
        <div class="dg-pick-box">
          <b>Çizeceğin kelimeyi seç</b>
          <div class="dg-pick-list">
            ${opts.map((o, idx) => `<button type="button" class="btn primary" data-pick="${idx}"><span>${U.esc(o.w)}</span><small>${U.esc(o.c)}</small></button>`).join('')}
          </div>
        </div>`;

      let autoId = addTimer(() => choose(opts[0]), 12000);
      function choose(item) {
        clearTimeout(autoId);
        ov.style.display = 'none';
        secretWord = item;
        usedWords.add(item.w);
        revealedIdx = new Set();
        guessedSeats = new Set();
        currentMask = buildMask(item.w, revealedIdx);
        brush.canDraw = true;
        timeLeft = drawTime;
        painter.reset();
        room.send({
          type: 'turnStart',
          turnIdx,
          drawerSeat,
          mask: currentMask,
          cat: item.c,
          duration: drawTime,
        });
        startTurnClock(true);
        updateUiState();
      }
      ov.querySelectorAll('[data-pick]').forEach((b) => b.addEventListener('click', () => {
        Sound.click();
        choose(opts[Number(b.dataset.pick)]);
      }));
    }

    function startTurnClock(isDrawerAuthority) {
      clearInterval(ticker);
      ticker = setInterval(() => {
        if (ended) return;
        timeLeft = Math.max(0, timeLeft - 1);
        $('#dg-timer').textContent = `${timeLeft}s`;
        if (isDrawerAuthority && secretWord) {
          if (timeLeft === Math.floor(drawTime * 0.5) || timeLeft === Math.floor(drawTime * 0.25)) {
            const unrevealed = Array.from(secretWord.w).map((ch, i) => (ch !== ' ' && !revealedIdx.has(i) ? i : -1)).filter((i) => i >= 0);
            if (unrevealed.length > 1) {
              revealedIdx.add(U.sample(unrevealed));
              currentMask = buildMask(secretWord.w, revealedIdx);
              room.send({ type: 'hint', mask: currentMask });
              updateUiState();
            }
          }
          if (timeLeft <= 0) {
            finishCurrentTurn();
          }
        }
      }, 1000);
    }

    function finishCurrentTurn() {
      if (room.seat !== drawerSeat) return;
      clearInterval(ticker);
      brush.canDraw = false;
      const revealedWord = secretWord ? secretWord.w : '';
      room.send({ type: 'turnEnd', word: revealedWord, scores });
      handleTurnEnd(revealedWord, scores);
    }

    function handleTurnEnd(word, newScores) {
      clearInterval(ticker);
      brush.canDraw = false;
      if (Array.isArray(newScores)) {
        for (let i = 0; i < scores.length; i++) scores[i] = newScores[i] || 0;
      }
      renderScores();
      const ov = $('#dg-overlay');
      ov.style.display = '';
      ov.innerHTML = `
        <div class="dg-pick-box">
          <small class="muted">Doğru Kelime</small>
          <b style="font-size:22px;color:var(--accent)">${U.esc(word)}</b>
        </div>`;
      pushChat(`Tur bitti · Kelime: ${word}`, 'sys');

      addTimer(() => {
        if (ended) return;
        ov.style.display = 'none';
        turnIdx++;
        if (turnIdx >= totalTurns) {
          ended = true;
          room.close();
          renderPodium(app, players, scores, () => app.startGame('drawguess'));
          return;
        }
        beginTurn(turnIdx);
      }, 2800);
    }

    function beginTurn(idx) {
      turnIdx = idx;
      drawerSeat = idx % nPlayers;
      secretWord = null;
      currentMask = '';
      guessedSeats = new Set();
      revealedIdx = new Set();
      timeLeft = drawTime;
      painter.reset();
      brush.canDraw = false;

      if (room.seat === drawerSeat) {
        pushChat('Senin turun! Kelime seç ve çiz.', 'sys');
        updateUiState();
        showWordPicker();
      } else {
        const ov = $('#dg-overlay');
        ov.style.display = '';
        ov.innerHTML = `<div class="dg-pick-box"><b>${U.esc(players[drawerSeat])} kelime seçiyor…</b></div>`;
        updateUiState();
      }
    }

    const detachDraw = attachDrawingHandlers(canvas, painter, brush, (act) => room.send(act));
    wireToolControls(el, painter, brush, (act) => room.send(act));

    U.keepKeyboard($('#dg-guess-send'), $('#dg-guess-in'));
    $('#dg-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const inp = $('#dg-guess-in');
      const text = (inp.value || '').trim();
      if (!text || room.seat === drawerSeat || guessedSeats.has(room.seat) || !currentMask) return;
      inp.value = '';
      room.send({ type: 'guess', text });
    });

    const offAction = room.on('action', ({ seat, action }) => {
      if (ended || !action) return;

      if (action.type === 'turnStart') {
        clearInterval(ticker);
        turnIdx = action.turnIdx;
        drawerSeat = action.drawerSeat;
        currentMask = action.mask;
        guessedSeats = new Set();
        timeLeft = action.duration || drawTime;
        if (room.seat !== drawerSeat) {
          painter.reset();
          $('#dg-overlay').style.display = 'none';
          startTurnClock(false);
          pushChat(`${players[drawerSeat]} çiziyor · Kategori: ${action.cat}`, 'sys');
        }
        updateUiState();
      } else if (action.type === 'hint') {
        currentMask = action.mask;
        updateUiState();
      } else if (action.type === 'stroke' && seat !== room.seat) {
        painter.drawSegment(action.pts, action.color, action.size, action.tool);
      } else if (action.type === 'fill' && seat !== room.seat) {
        painter.fillAt(action.x, action.y, action.color);
      } else if (action.type === 'undo' && seat !== room.seat) {
        painter.undo();
      } else if (action.type === 'clear' && seat !== room.seat) {
        painter.reset();
      } else if (action.type === 'guess') {
        if (room.seat === drawerSeat && secretWord && !guessedSeats.has(seat)) {
          const guessF = U.fold(action.text);
          const ansF = U.fold(secretWord.w);
          if (guessF === ansF) {
            const order = guessedSeats.size;
            const pts = Math.max(50, Math.round(100 + timeLeft * 1.4 - order * 15));
            guessedSeats.add(seat);
            scores[seat] += pts;
            scores[drawerSeat] += 35;
            room.send({
              type: 'guessed',
              guesserSeat: seat,
              pts,
              scores,
              guessed: Array.from(guessedSeats),
            });
            Sound.correct();
            pushChat(`${players[seat]} doğru bildi! (+${pts})`, 'ok');
            renderScores();
            if (guessedSeats.size >= nPlayers - 1) {
              finishCurrentTurn();
            }
            return;
          }
          if (levenshtein(guessF, ansF) === 1) {
            room.send({ type: 'chat', kind: 'near', targetSeat: seat, text: 'Çok yaklaştın!' });
          } else {
            room.send({ type: 'chat', kind: 'msg', text: `${players[seat]}: ${action.text}` });
          }
        }
      } else if (action.type === 'guessed') {
        if (room.seat !== drawerSeat) {
          guessedSeats = new Set(action.guessed || []);
          for (let i = 0; i < scores.length; i++) scores[i] = (action.scores && action.scores[i]) || 0;
          Sound.correct();
          pushChat(`${players[action.guesserSeat]} doğru bildi! (+${action.pts})`, 'ok');
          updateUiState();
        }
      } else if (action.type === 'chat') {
        if (action.targetSeat !== undefined && action.targetSeat !== room.seat) return;
        pushChat(action.text, action.kind || '');
      } else if (action.type === 'turnEnd' && seat !== room.seat) {
        handleTurnEnd(action.word, action.scores);
      }
    });

    app.setCleanup(() => {
      ended = true;
      clearInterval(ticker);
      timers.forEach((t) => clearTimeout(t));
      detachDraw();
      offAction();
      room.close();
    });

    beginTurn(0);
  }

  function launchLocal(app, { names, rounds, drawTime }) {
    const nPlayers = names.length;
    const totalTurns = nPlayers * rounds;
    const el = buildGameShell(app, {
      title: 'Çiz & Bil · Aynı Cihaz',
      onExit: () => app.confirm('Parti oyunundan çıkılsın mı?', () => app.home()),
    });
    const $ = (s) => el.querySelector(s);
    const canvas = $('#dg-canvas');
    const painter = createCanvasPainter(canvas, (can) => { $('#dg-undo').disabled = !can; });

    const brush = { color: COLORS[0], size: SIZES[1], tool: 'pen', canDraw: false };
    const scores = new Array(nPlayers).fill(0);
    const usedWords = new Set();

    let turnIdx = 0;
    let drawerSeat = 0;
    let secretWord = null;
    let timeLeft = drawTime;
    let ticker = null;
    let ended = false;

    // Aynı cihazda sohbet yerine hızlı tahminci seçme paneli göster
    $('#dg-form').style.display = 'none';
    $('#dg-party').style.display = '';

    function renderScores() {
      $('#dg-scores').innerHTML = names.map((name, i) => `
        <div class="dg-pcard ${i === drawerSeat ? 'drawing' : ''}">
          <div class="dg-pcard-top"><b>${U.esc(name)}</b><span class="num">${scores[i]}</span></div>
          <small>${i === drawerSeat ? 'Çiziyor' : 'Tahminci'}</small>
        </div>`).join('');
    }

    function renderPartyButtons() {
      const box = $('#dg-party');
      box.innerHTML = `
        <div class="small muted" style="margin-bottom:6px">Kim doğru bildi? Tıkla ve puan ver:</div>
        <div class="dg-party-grid">
          ${names.map((name, i) => i === drawerSeat ? '' : `<button type="button" class="btn ghost small" data-win-seat="${i}">${U.esc(name)}</button>`).join('')}
          <button type="button" class="btn danger small" id="dg-local-skip">Kimse Bilemedi</button>
        </div>`;

      box.querySelectorAll('[data-win-seat]').forEach((b) => b.addEventListener('click', () => {
        const wSeat = Number(b.dataset.winSeat);
        const pts = Math.max(60, Math.round(100 + timeLeft * 1.2));
        scores[wSeat] += pts;
        scores[drawerSeat] += 40;
        Sound.correct();
        endLocalTurn(`${names[wSeat]} bildi (+${pts})`);
      }));
      box.querySelector('#dg-local-skip').addEventListener('click', () => {
        Sound.wrong();
        endLocalTurn('Kimse bilemedi');
      });
    }

    function pushChat(text, kind = '') {
      const log = $('#dg-chat');
      const div = document.createElement('div');
      div.className = `dg-msg ${kind}`;
      div.textContent = text;
      log.appendChild(div);
      log.scrollTop = log.scrollHeight;
    }

    function endLocalTurn(summary) {
      clearInterval(ticker);
      brush.canDraw = false;
      pushChat(`${summary} · Kelime: ${secretWord ? secretWord.w : ''}`, 'sys');
      const ov = $('#dg-overlay');
      ov.style.display = '';
      ov.innerHTML = `
        <div class="dg-pick-box">
          <small class="muted">${U.esc(summary)}</small>
          <b style="font-size:22px;color:var(--accent)">${U.esc(secretWord ? secretWord.w : '')}</b>
          <button type="button" class="btn primary" id="dg-local-next">Sonraki Tur</button>
        </div>`;
      ov.querySelector('#dg-local-next').addEventListener('click', () => {
        Sound.click();
        ov.style.display = 'none';
        turnIdx++;
        if (turnIdx >= totalTurns) {
          ended = true;
          renderPodium(app, names, scores, () => game.start(app));
        } else {
          beginLocalTurn(turnIdx);
        }
      });
    }

    function beginLocalTurn(idx) {
      turnIdx = idx;
      drawerSeat = idx % nPlayers;
      painter.reset();
      brush.canDraw = false;
      timeLeft = drawTime;

      const cands = pickCandidates(usedWords, 3);
      secretWord = cands[0];
      usedWords.add(secretWord.w);

      $('#dg-round').textContent = `Tur ${Math.min(rounds, Math.floor(turnIdx / nPlayers) + 1)}/${rounds}`;
      $('#dg-timer').textContent = `${drawTime}s`;
      $('#dg-word').innerHTML = `<span class="dg-mask">${U.esc(names[drawerSeat])} çiziyor</span>`;
      $('#dg-tools').style.display = '';
      renderScores();
      renderPartyButtons();

      const ov = $('#dg-overlay');
      ov.style.display = '';
      ov.innerHTML = `
        <div class="dg-pick-box">
          <small class="muted">Diğer oyuncular ekrana bakmasın</small>
          <b>Sıra ${U.esc(names[drawerSeat])} oyuncusunda</b>
          <button type="button" class="btn primary" id="dg-local-reveal">Kelimeyi Gör ve Çiz</button>
        </div>`;

      ov.querySelector('#dg-local-reveal').addEventListener('click', () => {
        Sound.click();
        ov.innerHTML = `
          <div class="dg-pick-box">
            <small class="muted">${U.esc(secretWord.c)}</small>
            <b style="font-size:24px;color:var(--accent)">${U.esc(secretWord.w)}</b>
            <button type="button" class="btn primary" id="dg-local-go">Çizmeye Başla</button>
          </div>`;
        ov.querySelector('#dg-local-go').addEventListener('click', () => {
          Sound.click();
          ov.style.display = 'none';
          brush.canDraw = true;
          $('#dg-word').innerHTML = `<span class="dg-mask">${U.esc(secretWord.c)} · ${Array.from(secretWord.w).filter((c) => c !== ' ').length} harf</span>`;
          clearInterval(ticker);
          ticker = setInterval(() => {
            if (ended) return;
            timeLeft = Math.max(0, timeLeft - 1);
            $('#dg-timer').textContent = `${timeLeft}s`;
            if (timeLeft <= 0) endLocalTurn('Süre doldu');
          }, 1000);
        });
      });
    }

    const detachDraw = attachDrawingHandlers(canvas, painter, brush, null);
    wireToolControls(el, painter, brush, null);

    app.setCleanup(() => {
      ended = true;
      clearInterval(ticker);
      detachDraw();
    });

    beginLocalTurn(0);
  }

  App.register(game);
})();
