/*
 * 2 Kişilik Oyun Altyapısı (Duel)
 * - Aynı Cihaz: Sırayla veya bölünmüş ekranda oynanır (GitHub Pages dahil her yerde çalışır).
 * - Online Oda: Node.js sunucusunda (/api/rooms) 5 haneli kod + SSE ile senkronize oynanır.
 */
(function () {
  async function roomReq(path, body) {
    const url = window.AppConfig ? AppConfig.apiUrl(path) : path;
    const plat = window.AppConfig ? AppConfig.platform() : 'web';
    const headers = body ? { 'Content-Type': 'application/json', 'X-Client-Platform': plat } : { 'X-Client-Platform': plat };
    const res = await fetch(url, {
      method: body ? 'POST' : 'GET',
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
    const text = await res.text();
    let data = {};
    try { data = text ? JSON.parse(text) : {}; } catch (e) { /* html vb. */ }
    if (!res.ok) {
      if (res.status === 404 && !data.error) {
        throw new Error('Online oda için Ayarlar ekranından canlı sunucu adresi bağlayın veya node server.js ile çalıştırın.');
      }
      throw new Error(data.error || 'Oda sunucu hatası');
    }
    return data;
  }

  function makeRoomClient({ code, playerId, seat, players, config, maxPlayers = 2, isPublic = false, started = false }) {
    const evPath = `/api/rooms/${encodeURIComponent(code)}/events?playerId=${encodeURIComponent(playerId)}`;
    const es = new EventSource(window.AppConfig ? AppConfig.apiUrl(evPath) : evPath);
    const listeners = { sync: [], join: [], ready: [], start: [], state: [], action: [], error: [] };
    let closed = false, lastSync = null;

    const syncPlayers = (payload) => {
      if (payload && Array.isArray(payload.players)) {
        room.players = payload.players.slice();
        room.names = payload.players.map((p) => p.name);
      }
      if (payload && typeof payload.started === 'boolean') room.started = payload.started;
      if (payload && payload.maxPlayers) room.maxPlayers = payload.maxPlayers;
      if (payload && typeof payload.isPublic === 'boolean') room.isPublic = payload.isPublic;
      if (payload && payload.config) room.config = payload.config;
    };

    const emit = (ev, payload) => {
      if (ev === 'sync') lastSync = payload;
      if (ev === 'sync' || ev === 'join' || ev === 'ready' || ev === 'start') syncPlayers(payload);
      (listeners[ev] || []).slice().forEach((fn) => {
        try { fn(payload); } catch (e) { console.error(e); }
      });
    };

    ['sync', 'join', 'ready', 'start', 'state', 'action'].forEach((ev) => {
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
      maxPlayers,
      isPublic,
      started,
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
      ready(val) {
        if (closed) return Promise.resolve();
        return roomReq(`/api/rooms/${encodeURIComponent(code)}/ready`, { playerId, ready: val });
      },
      start() {
        if (closed) return Promise.resolve();
        return roomReq(`/api/rooms/${encodeURIComponent(code)}/start`, { playerId });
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

    async createRoom(gameId, name, config = {}, opts = {}) {
      const data = await roomReq('/api/rooms', {
        gameId,
        name,
        config,
        maxPlayers: opts.maxPlayers || 2,
        isPublic: !!opts.isPublic,
      });
      return makeRoomClient({
        code: data.code,
        playerId: data.playerId,
        seat: 0,
        players: data.players,
        config: data.config || config,
        maxPlayers: data.maxPlayers || opts.maxPlayers || 2,
        isPublic: !!data.isPublic,
      });
    },

    async joinRoom(code, name) {
      const data = await roomReq(`/api/rooms/${encodeURIComponent(code)}/join`, { name });
      return makeRoomClient({
        code: data.code,
        playerId: data.playerId,
        seat: data.seat,
        players: data.players,
        config: data.config || {},
        maxPlayers: data.maxPlayers || 2,
        isPublic: !!data.isPublic,
      });
    },

    async listOpenRooms(gameId) {
      const data = await roomReq(`/api/rooms/open?gameId=${encodeURIComponent(gameId)}`);
      return data.rooms || [];
    },

    async matchRoom(gameId, name, maxPlayers = 8, config = {}) {
      const data = await roomReq('/api/rooms/match', { gameId, name, maxPlayers, config });
      return makeRoomClient({
        code: data.code,
        playerId: data.playerId,
        seat: data.seat,
        players: data.players,
        config: data.config || config,
        maxPlayers: data.maxPlayers || maxPlayers,
        isPublic: true,
      });
    },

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
            <div class="intro-icon" data-game="${opts.parentId || game.id}" style="--gc:${game.colors[0]};--gc2:${game.colors[1] || game.colors[0]}">${Icons.game(opts.parentId || game.id, 52)}</div>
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
      if (!draw && U.burstConfetti) U.burstConfetti();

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

    boardSetup(app, game, opts, onStart) {
      if (typeof opts === 'function') { onStart = opts; opts = {}; }
      opts = opts || {};
      let mode = 'ai';
      let diff = 'medium';
      let side = opts.defaultSide || 'white';
      let activeRoom = null;
      let handedOff = false;

      const defaultMe = AuthService.isLoggedIn() ? Profile.getName() : 'Oyuncu';
      const sides = opts.sides || [['white', 'Beyaz'], ['random', 'Rastgele'], ['black', 'Siyah']];
      const diffs = opts.difficulties || [['easy', 'Kolay'], ['medium', 'Orta'], ['hard', 'Zor']];

      const el = app.render(`
        ${app.header(game.name)}
        <div class="content intro">
          <div class="intro-head">
            <div class="intro-icon" data-game="${game.id}" style="--gc:${game.colors[0]};--gc2:${game.colors[1] || game.colors[0]}">${Icons.game(game.id, 52)}</div>
            <p>${U.esc(game.desc)}</p>
          </div>
          ${opts.rules ? `<div class="rules">${opts.rules}</div>` : ''}

          <div class="choice-title">Oyun Modu</div>
          <div class="tabs" style="margin-bottom:12px">
            <button type="button" class="tab active" data-bmode="ai">${Icons.svg('zap', 14)}<span>Yapay Zekâ</span></button>
            <button type="button" class="tab" data-bmode="local">${Icons.svg('users', 14)}<span>Aynı Cihaz</span></button>
            <button type="button" class="tab" data-bmode="online">${Icons.svg('wifi', 14)}<span>Online Oda</span></button>
          </div>

          <div id="bpanel-ai">
            <div class="choice-title">Yapay Zekâ Seviyesi</div>
            <div class="chips" style="margin-bottom:12px">
              ${diffs.map(([id, label]) => `<button type="button" class="chip ${id === diff ? 'active' : ''}" data-bdiff="${id}">${label}</button>`).join('')}
            </div>
            <div class="choice-title">${U.esc(opts.sideLabel || 'Tarafın')}</div>
            <div class="chips" style="margin-bottom:14px">
              ${sides.map(([id, label]) => `<button type="button" class="chip ${id === side ? 'active' : ''}" data-bside="${id}">${label}</button>`).join('')}
            </div>
            <p class="muted small" style="margin:0 0 12px">Üye girişiyle oynanan Yapay Zekâ maçları başarı sıralamasına eklenir.</p>
            <button type="button" class="btn primary block big" id="bstart-ai">Maça Başla</button>
          </div>

          <div id="bpanel-local" style="display:none">
            <div class="duel-inputs">
              <label class="field">
                <span>${U.esc(opts.p1Label || 'Beyaz (1. Oyuncu)')}</span>
                <input id="bp1" maxlength="16" value="${U.esc(defaultMe)}" placeholder="Oyuncu 1">
              </label>
              <label class="field">
                <span>${U.esc(opts.p2Label || 'Siyah (2. Oyuncu)')}</span>
                <input id="bp2" maxlength="16" value="Oyuncu 2" placeholder="Oyuncu 2">
              </label>
            </div>
            <p class="muted small" style="margin:0 0 12px">Aynı cihaz maçları sıralamaya dahil edilmez.</p>
            <button type="button" class="btn primary block big" id="bstart-local">Maça Başla</button>
          </div>

          <div id="bpanel-online" style="display:none">
            <label class="field" style="margin-bottom:10px">
              <span>Senin Adın</span>
              <input id="boname" maxlength="16" value="${U.esc(defaultMe)}" placeholder="Adın">
            </label>
            <div class="room-box" id="boroom-lobby">
              <div class="room-col">
                <b>Oda Kur</b>
                <p>Arkadaşına 5 haneli oda kodunu gönder.</p>
                <button type="button" class="btn primary block" id="bohost">Oda Oluştur</button>
              </div>
              <div class="room-sep"><span>veya</span></div>
              <div class="room-col">
                <b>Odaya Katıl</b>
                <input class="room-code-input" id="bocode-in" maxlength="5" placeholder="KODU GİR" autocomplete="off">
                <button type="button" class="btn ghost block" id="bojoin">Katıl</button>
              </div>
            </div>
            <div class="room-wait" id="bowait" style="display:none">
              <span class="small muted">Oda Kodu</span>
              <div class="room-code" id="bocode-out">-----</div>
              <button type="button" class="btn ghost small" id="bocopy">${Icons.svg('copy', 14)} Kodu Kopyala</button>
              <p class="wait-pulse">Rakip bağlanıyor…</p>
              <button type="button" class="btn ghost small" id="bocancel">İptal</button>
            </div>
            <p class="auth-err" id="boerr"></p>
          </div>
        </div>`);

      app.bindBack(el);
      app.setCleanup(() => { if (!handedOff && activeRoom) activeRoom.close(); });
      const $ = (s) => el.querySelector(s);

      el.querySelectorAll('[data-bmode]').forEach((b) => b.addEventListener('click', () => {
        Sound.click();
        mode = b.dataset.bmode;
        el.querySelectorAll('[data-bmode]').forEach((x) => x.classList.toggle('active', x === b));
        $('#bpanel-ai').style.display = mode === 'ai' ? '' : 'none';
        $('#bpanel-local').style.display = mode === 'local' ? '' : 'none';
        $('#bpanel-online').style.display = mode === 'online' ? '' : 'none';
      }));

      el.querySelectorAll('[data-bdiff]').forEach((b) => b.addEventListener('click', () => {
        Sound.click();
        diff = b.dataset.bdiff;
        el.querySelectorAll('[data-bdiff]').forEach((x) => x.classList.toggle('active', x === b));
      }));

      el.querySelectorAll('[data-bside]').forEach((b) => b.addEventListener('click', () => {
        Sound.click();
        side = b.dataset.bside;
        el.querySelectorAll('[data-bside]').forEach((x) => x.classList.toggle('active', x === b));
      }));

      $('#bstart-ai').addEventListener('click', () => {
        Sound.click();
        const humanSeat = side === 'white' ? 0 : side === 'black' ? 1 : (Math.random() < 0.5 ? 0 : 1);
        const me = defaultMe || 'Oyuncu';
        const diffName = diffs.find((d) => d[0] === diff)[1];
        const aiName = `Yapay Zekâ (${diffName})`;
        const names = humanSeat === 0 ? [me, aiName] : [aiName, me];
        handedOff = true;
        onStart({ mode: 'ai', diff, humanSeat, names });
      });

      $('#bstart-local').addEventListener('click', () => {
        Sound.click();
        const n1 = ($('#bp1').value || '').trim() || 'Beyaz';
        const n2 = ($('#bp2').value || '').trim() || 'Siyah';
        handedOff = true;
        onStart({ mode: 'local', humanSeat: 0, names: [n1, n2] });
      });

      $('#bohost').addEventListener('click', async () => {
        const name = ($('#boname').value || '').trim() || 'Oyuncu 1';
        $('#boerr').textContent = '';
        $('#bohost').disabled = true;
        try {
          activeRoom = await Duel.createRoom(game.id, name, { createdAt: Date.now() });
          $('#boroom-lobby').style.display = 'none';
          $('#bowait').style.display = '';
          $('#bocode-out').textContent = activeRoom.code;
          Sound.correct();
          activeRoom.on('join', (p) => {
            if (handedOff) return;
            handedOff = true;
            activeRoom.players = p.players;
            activeRoom.names = p.players.map((x) => x.name);
            Sound.win();
            onStart({ mode: 'online', seat: 0, humanSeat: 0, names: activeRoom.names, room: activeRoom });
          });
        } catch (err) {
          Sound.wrong();
          $('#bohost').disabled = false;
          $('#boerr').textContent = err.message;
        }
      });

      $('#bocopy').addEventListener('click', async () => {
        const code = $('#bocode-out').textContent.trim();
        try { await navigator.clipboard.writeText(code); app.toast(`Kod kopyalandı: ${code}`); }
        catch (e) { app.toast(`Oda kodu: ${code}`); }
      });

      $('#bocancel').addEventListener('click', () => {
        if (activeRoom) { activeRoom.close(); activeRoom = null; }
        $('#bowait').style.display = 'none';
        $('#boroom-lobby').style.display = '';
        $('#bohost').disabled = false;
      });

      $('#bojoin').addEventListener('click', async () => {
        const code = ($('#bocode-in').value || '').trim().toUpperCase();
        const name = ($('#boname').value || '').trim() || 'Oyuncu 2';
        $('#boerr').textContent = '';
        if (code.length < 4) { $('#boerr').textContent = 'Geçerli bir oda kodu gir.'; return; }
        $('#bojoin').disabled = true;
        try {
          activeRoom = await Duel.joinRoom(code, name);
          handedOff = true;
          Sound.correct();
          onStart({ mode: 'online', seat: 1, humanSeat: 1, names: activeRoom.names, room: activeRoom });
        } catch (err) {
          Sound.wrong();
          $('#bojoin').disabled = false;
          $('#boerr').textContent = err.message;
        }
      });
    },

    async boardResult(app, { gameId, mode, outcome, title, detail = '', stats = [], extraHtml = '', onReplay }) {
      app.cleanup();
      const g = app.games.find((x) => x.id === gameId);
      let sub = { saved: false, localOnly: mode === 'local', guest: !AuthService.isLoggedIn() };
      let achRes = { xpEarned: 0, levelUp: false, level: 1, newlyUnlocked: [] };

      if (mode === 'ai' || mode === 'online') {
        sub = await BoardService.record({ gameId, mode, outcome });
        const pts = outcome === 'win' ? 120 : outcome === 'draw' ? 60 : 25;
        achRes = await Achievements.recordGame({ gameId, score: pts, win: outcome === 'win', detail });
      }

      if (outcome === 'win' || mode === 'local') Sound.win();
      else if (outcome === 'draw') Sound.click();
      else Sound.lose();
      U.vibrate(outcome === 'win' ? [60, 40, 60] : 160);
      if (outcome === 'win' && U.burstConfetti) U.burstConfetti();

      let badgeHtml = '';
      if (mode === 'local') {
        badgeHtml = `<div class="badge">${Icons.svg('users', 13)} Aynı Cihaz · Sıralamaya dahil değil</div>`;
      } else if (sub.guest) {
        badgeHtml = `<div class="badge guest-badge">${Icons.svg('lock', 13)} Misafir · Kayıt için giriş yap</div>`;
      } else if (sub.saved) {
        badgeHtml = `<div class="badge gold">${Icons.svg('trophy', 13)} Kariyere ve sıralamaya kaydedildi</div>`;
      }

      const xpBadge = (mode === 'ai' || mode === 'online')
        ? `<div class="badge xp-badge">+${achRes.xpEarned} XP${achRes.levelUp ? ` · Seviye ${achRes.level}` : ''}</div>`
        : '';

      const achHtml = achRes.newlyUnlocked && achRes.newlyUnlocked.length
        ? `<div class="unlocked-banner">${achRes.newlyUnlocked.map((a) =>
            `<div class="ub-item"><span>${Icons.ach(a.id, 18)}</span><div><b>${U.esc(a.name)}</b><small>Yeni başarım · +${a.xp} XP</small></div></div>`).join('')}</div>`
        : '';

      const el = app.render(`
        <div class="result">
          <div class="result-kicker">${Icons.game(gameId, 16)}<span>${U.esc(g ? g.name : '')}${detail ? ` · ${U.esc(detail)}` : ''}</span></div>
          <h2>${U.esc(title)}</h2>
          <div class="result-badges">${badgeHtml}${xpBadge}</div>
          ${achHtml}
          ${stats.length ? `<div class="stats">${stats.map(([k, v]) => `<div class="stat"><b>${U.esc(v)}</b><span>${U.esc(k)}</span></div>`).join('')}</div>` : ''}
          ${extraHtml}
          <div class="result-actions">
            ${sub.guest && mode !== 'local' ? `<button class="btn primary block span-2" data-act="auth">Sıralama için Giriş Yap / Kayıt Ol</button>` : ''}
            <button class="btn ${sub.guest && mode !== 'local' ? 'ghost' : 'primary'} block span-2" data-act="again">${Icons.svg('reload', 16)} Tekrar oyna</button>
            <button class="btn ghost block" data-act="scores">${Icons.svg('trophy', 16)} Sıralama</button>
            <button class="btn ghost block" data-act="home">${Icons.svg('home', 16)} Ana menü</button>
          </div>
        </div>`, 'screen-result');

      const authBtn = el.querySelector('[data-act="auth"]');
      if (authBtn) authBtn.addEventListener('click', () => { Sound.click(); app.profile('register'); });
      el.querySelector('[data-act="again"]').addEventListener('click', () => {
        Sound.click();
        if (onReplay) onReplay();
        else app.startGame(gameId);
      });
      el.querySelector('[data-act="scores"]').addEventListener('click', () => { Sound.click(); app.scores(gameId); });
      el.querySelector('[data-act="home"]').addEventListener('click', () => { Sound.click(); app.home(); });
    },
  };

  window.Duel = Duel;
})();
