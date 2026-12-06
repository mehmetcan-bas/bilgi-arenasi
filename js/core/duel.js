/*
 * 2 Kişilik Oyun Altyapısı (Duel)
 * - Aynı Cihaz: Sırayla veya bölünmüş ekranda oynanır (GitHub Pages dahil her yerde çalışır).
 * - Online Oda: Node.js sunucusunda (/api/rooms) 5 haneli kod + SSE ile senkronize oynanır.
 */
(function () {
  async function roomReq(path, body) {
    const res = await fetch(path, {
      method: body ? 'POST' : 'GET',
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
    const text = await res.text();
    let data = {};
    try { data = text ? JSON.parse(text) : {}; } catch (e) { /* html vb. */ }
    if (!res.ok) {
      if (res.status === 404 && !data.error) {
        throw new Error('Online oda için uygulamayı Node.js sunucusundan (node server.js) çalıştırmalısınız.');
      }
      throw new Error(data.error || 'Oda sunucu hatası');
    }
    return data;
  }

  function makeRoomClient({ code, playerId, seat, players, config }) {
    const es = new EventSource(`/api/rooms/${encodeURIComponent(code)}/events?playerId=${encodeURIComponent(playerId)}`);
    const listeners = { sync: [], join: [], state: [], action: [], error: [] };
    let closed = false, lastSync = null;

    const emit = (ev, payload) => {
      if (ev === 'sync') lastSync = payload;
      (listeners[ev] || []).slice().forEach((fn) => {
        try { fn(payload); } catch (e) { console.error(e); }
      });
    };

    ['sync', 'join', 'state', 'action'].forEach((ev) => {
      es.addEventListener(ev, (e) => {
        try { emit(ev, JSON.parse(e.data)); } catch (err) { /* yoksay */ }
      });
    });
    es.onerror = () => emit('error', {});

    const room = {
      code,
      playerId,
      seat,
      players: players.slice(),
      names: players.map((p) => p.name),
      config: config || {},
      on(ev, fn) {
        if (!listeners[ev]) listeners[ev] = [];
        listeners[ev].push(fn);
        if (ev === 'sync' && lastSync) {
          try { fn(lastSync); } catch (e) { console.error(e); }
        }
        return () => { listeners[ev] = listeners[ev].filter((x) => x !== fn); };
      },
      send(action) {
        if (closed) return Promise.resolve();
        return roomReq(`/api/rooms/${encodeURIComponent(code)}/action`, { playerId, action }).catch(() => {});
      },
      setState(state) {
        if (closed) return Promise.resolve();
        return roomReq(`/api/rooms/${encodeURIComponent(code)}/state`, { playerId, state }).catch(() => {});
      },
      close() {
        if (closed) return;
        closed = true;
        es.close();
      },
    };
    return room;
  }

  const modes = {};

  const Duel = {
    register(parentId, startFn) { modes[parentId] = startFn; },
    has(parentId) { return !!modes[parentId]; },
    start(app, parentId) { return modes[parentId] && modes[parentId](app); },

    setup(app, game, opts, onStart) {
      if (typeof opts === 'function') { onStart = opts; opts = {}; }
      opts = opts || {};
      let mode = 'local';
      let activeRoom = null;
      let handedOff = false;

      const defaultP1 = AuthService.isLoggedIn() ? Profile.getName() : 'Oyuncu 1';
      const defaultMe = AuthService.isLoggedIn() ? Profile.getName() : 'Oyuncu';

      const switchHtml = opts.parentId ? `
        <div class="tabs" style="margin-bottom:10px">
          <button type="button" class="tab" data-pmode="solo">Tek Kişilik</button>
          <button type="button" class="tab active" data-pmode="duel">${Icons.svg('users', 14)}<span>2 Kişilik Düello</span></button>
        </div>` : '';

      const el = app.render(`
        ${app.header(game.name)}
        <div class="content intro">
          <div class="intro-head">
            <div class="intro-icon" style="--gc:${game.colors[0]}">${Icons.game(opts.parentId || game.id, 24)}</div>
            <p>${U.esc(game.desc)}</p>
          </div>
          ${switchHtml}
          ${opts.rules ? `<div class="rules">${opts.rules}</div>` : ''}
          ${opts.extraHtml || ''}

          <div class="choice-title">Oyun Modu</div>
          <div class="tabs" style="margin-bottom:10px">
            <button type="button" class="tab active" data-dmode="local">${Icons.svg('users', 14)}<span>Aynı Cihaz</span></button>
            <button type="button" class="tab" data-dmode="online">${Icons.svg('wifi', 14)}<span>Online Oda</span></button>
          </div>

          <div id="duel-local">
            <div class="duel-inputs">
              <label class="field">
                <span>1. Oyuncu</span>
                <input id="dp1" maxlength="16" value="${U.esc(defaultP1)}" placeholder="Oyuncu 1">
              </label>
              <label class="field">
                <span>2. Oyuncu</span>
                <input id="dp2" maxlength="16" value="Oyuncu 2" placeholder="Oyuncu 2">
              </label>
            </div>
            <button type="button" class="btn primary block big" id="dstart-local">Başla</button>
          </div>

          <div id="duel-online" style="display:none">
            <label class="field">
              <span>Senin adın</span>
              <input id="doname" maxlength="16" value="${U.esc(defaultMe)}" placeholder="Adın">
            </label>
            <div id="droom-lobby">
              <button type="button" class="btn primary block" id="dhost">${Icons.svg('wifi', 16)} Yeni Oda Oluştur</button>
              <div class="duel-sep muted small center">veya arkadaşının kodunu gir</div>
              <div class="answer-row" style="margin-top:0">
                <input class="answer-input" id="dcode-in" maxlength="8" placeholder="Oda kodu (ör. AB34K)" style="text-transform:uppercase;letter-spacing:.12em;font-family:var(--font-mono)">
                <button type="button" class="btn secondary" id="djoin">Katıl</button>
              </div>
            </div>
            <div class="room-box" id="dwait" style="display:none">
              <div class="small muted">Bu kodu rakibine gönder:</div>
              <div class="room-code-row">
                <span class="room-code" id="dcode-out">-----</span>
                <button type="button" class="btn ghost small" id="dcopy">${Icons.svg('copy', 14)} Kopyala</button>
              </div>
              <div class="small muted" id="dwait-msg">Rakip bekleniyor...</div>
              <button type="button" class="btn ghost small" id="dcancel" style="margin-top:10px">İptal Et</button>
            </div>
            <div class="feedback no" id="derr"></div>
          </div>
        </div>`);

      const $ = (s) => el.querySelector(s);
      if (opts.onInit) opts.onInit(el);

      const soloBtn = el.querySelector('[data-pmode="solo"]');
      if (soloBtn) soloBtn.addEventListener('click', () => {
        Sound.click();
        if (activeRoom) { activeRoom.close(); activeRoom = null; }
        app.startGame(opts.parentId);
      });

      app.bindBack(el);
      app.setCleanup(() => {
        if (!handedOff && activeRoom) activeRoom.close();
      });

      el.querySelectorAll('[data-dmode]').forEach((b) => b.addEventListener('click', () => {
        if (activeRoom) return;
        Sound.click();
        mode = b.dataset.dmode;
        el.querySelectorAll('[data-dmode]').forEach((x) => x.classList.toggle('active', x === b));
        $('#duel-local').style.display = mode === 'local' ? '' : 'none';
        $('#duel-online').style.display = mode === 'online' ? '' : 'none';
        $('#derr').textContent = '';
      }));

      $('#dstart-local').addEventListener('click', () => {
        Sound.click();
        const p1 = ($('#dp1').value || '').trim() || 'Oyuncu 1';
        const p2 = ($('#dp2').value || '').trim() || 'Oyuncu 2';
        const cfg = opts.getConfig ? opts.getConfig(el) : {};
        onStart({ mode: 'local', names: [p1, p2], seat: -1, room: null, config: cfg });
      });

      $('#dhost').addEventListener('click', async () => {
        const name = ($('#doname').value || '').trim() || 'Oyuncu 1';
        const cfg = opts.getConfig ? opts.getConfig(el) : {};
        $('#derr').textContent = '';
        $('#dhost').disabled = true;
        try {
          const data = await roomReq('/api/rooms', { gameId: game.id, name, config: cfg });
          activeRoom = makeRoomClient({
            code: data.code,
            playerId: data.playerId,
            seat: 0,
            players: data.players,
            config: cfg,
          });
          $('#droom-lobby').style.display = 'none';
          $('#dwait').style.display = '';
          $('#dcode-out').textContent = data.code;
          Sound.click();

          activeRoom.on('join', (payload) => {
            if (handedOff || !payload || !Array.isArray(payload.players) || payload.players.length < 2) return;
            handedOff = true;
            activeRoom.players = payload.players.slice();
            activeRoom.names = payload.players.map((p) => p.name);
            Sound.correct();
            onStart({
              mode: 'online',
              names: activeRoom.names,
              seat: 0,
              room: activeRoom,
              config: activeRoom.config,
            });
          });
        } catch (err) {
          Sound.wrong();
          $('#dhost').disabled = false;
          $('#derr').textContent = err.message;
        }
      });

      $('#dcopy').addEventListener('click', async () => {
        const code = $('#dcode-out').textContent.trim();
        try {
          await navigator.clipboard.writeText(code);
          app.toast(`Kod kopyalandı: ${code}`);
        } catch (e) {
          app.toast(`Oda kodu: ${code}`);
        }
      });

      $('#dcancel').addEventListener('click', () => {
        if (activeRoom) { activeRoom.close(); activeRoom = null; }
        $('#dwait').style.display = 'none';
        $('#droom-lobby').style.display = '';
        $('#dhost').disabled = false;
      });

      $('#djoin').addEventListener('click', async () => {
        const code = ($('#dcode-in').value || '').trim().toUpperCase();
        const name = ($('#doname').value || '').trim() || 'Oyuncu 2';
        $('#derr').textContent = '';
        if (code.length < 4) { $('#derr').textContent = 'Geçerli bir oda kodu gir.'; return; }
        $('#djoin').disabled = true;
        try {
          const data = await roomReq(`/api/rooms/${encodeURIComponent(code)}/join`, { name });
          activeRoom = makeRoomClient({
            code: data.code,
            playerId: data.playerId,
            seat: 1,
            players: data.players,
            config: data.config || {},
          });
          handedOff = true;
          Sound.correct();
          onStart({
            mode: 'online',
            names: activeRoom.names,
            seat: 1,
            room: activeRoom,
            config: activeRoom.config,
          });
        } catch (err) {
          Sound.wrong();
          $('#djoin').disabled = false;
          $('#derr').textContent = err.message;
        }
      });
    },

    scoreboard(names, scores, activeSeat = -1, extra = '') {
      return `
        <div class="duel-bar">
          <div class="duel-side duel-p1 ${activeSeat === 0 ? 'turn' : ''}">
            <span class="duel-dot"></span>
            <span class="duel-n">${U.esc(names[0] || 'Oyuncu 1')}</span>
            <b class="duel-s">${U.formatNumber(scores[0] || 0)}</b>
          </div>
          <div class="duel-mid">${extra || 'VS'}</div>
          <div class="duel-side duel-p2 ${activeSeat === 1 ? 'turn' : ''}">
            <b class="duel-s">${U.formatNumber(scores[1] || 0)}</b>
            <span class="duel-n">${U.esc(names[1] || 'Oyuncu 2')}</span>
            <span class="duel-dot"></span>
          </div>
        </div>`;
    },

    result(app, { gameId, names, scores, detail = '', stats = [], extraHtml = '', onReplay }) {
      app.cleanup();
      const s0 = scores[0] || 0, s1 = scores[1] || 0;
      const draw = s0 === s1;
      const winSeat = s0 > s1 ? 0 : 1;
      const g = app.games.find((x) => x.id === gameId);
      Sound.win();
      U.vibrate([60, 40, 60]);

      const el = app.render(`
        <div class="result">
          <div class="result-kicker">${Icons.game(gameId, 16)}<span>${U.esc(g ? g.name : '')}${detail ? ` · ${U.esc(detail)}` : ''}</span></div>
          <h2>${draw ? 'Berabere bitti' : `${U.esc(names[winSeat])} kazandı`}</h2>
          <div class="duel-res-grid">
            <div class="duel-res-card ${!draw && winSeat === 0 ? 'winner p1' : 'p1'}">
              <span class="duel-res-name">${U.esc(names[0])}</span>
              <b class="duel-res-score">${U.formatNumber(s0)}</b>
              <small>${draw ? 'Berabere' : winSeat === 0 ? 'Kazanan' : '2. Sıra'}</small>
            </div>
            <div class="duel-res-card ${!draw && winSeat === 1 ? 'winner p2' : 'p2'}">
              <span class="duel-res-name">${U.esc(names[1])}</span>
              <b class="duel-res-score">${U.formatNumber(s1)}</b>
              <small>${draw ? 'Berabere' : winSeat === 1 ? 'Kazanan' : '2. Sıra'}</small>
            </div>
          </div>
          ${stats.length ? `<div class="stats">${stats.map(([k, v]) => `<div class="stat"><b>${U.esc(v)}</b><span>${U.esc(k)}</span></div>`).join('')}</div>` : ''}
          ${extraHtml}
          <div class="result-actions">
            <button class="btn primary block" data-act="again">${Icons.svg('reload', 16)} Tekrar oyna</button>
            <button class="btn ghost block" data-act="home">${Icons.svg('home', 16)} Ana menü</button>
          </div>
        </div>`, 'screen-result');

      el.querySelector('[data-act="again"]').addEventListener('click', () => {
        Sound.click();
        if (onReplay) onReplay();
        else app.startGame(gameId);
      });
      el.querySelector('[data-act="home"]').addEventListener('click', () => {
        Sound.click();
        app.home();
      });
    },
  };

  window.Duel = Duel;
})();
