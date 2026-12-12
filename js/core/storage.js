/*
 * Depolama, Üyelik (AuthService) ve Sıralama (ScoreService) katmanı.
 * - Misafirler oyun oynayabilir ama sıralamaya (ScoreService.submit) kaydedilmez.
 * - Üye girişi yapanların skorları, XP'leri ve başarımları backend'e (/api/*) kaydedilir.
 */
(function () {
  const Store = {
    prefix: 'bilgiarenasi:',
    get(key, def) {
      try {
        const v = localStorage.getItem(this.prefix + key);
        return v == null ? def : JSON.parse(v);
      } catch (e) { return def; }
    },
    set(key, val) {
      try { localStorage.setItem(this.prefix + key, JSON.stringify(val)); } catch (e) { /* yoksay */ }
    },
    del(key) {
      try { localStorage.removeItem(this.prefix + key); } catch (e) { /* yoksay */ }
    },
  };

  const THEMES = [
    { id: 'dark', name: 'Koyu', meta: '#0F1117', bg: '#0F1117', accent: '#C7FF4D' },
    { id: 'light', name: 'Açık', meta: '#F3F5F9', bg: '#F3F5F9', accent: '#4F46E5' },
    { id: 'midnight', name: 'Gece Mavisi', meta: '#070E1E', bg: '#070E1E', accent: '#38BDF8' },
    { id: 'neon', name: 'Neon', meta: '#0A0616', bg: '#0A0616', accent: '#F472B6' },
  ];

  const Settings = {
    THEMES,
    defaults: { sound: true, vibration: true, theme: 'dark' },
    get() { return Object.assign({}, this.defaults, Store.get('settings', {})); },
    set(patch) { Store.set('settings', Object.assign(this.get(), patch)); },
    applyTheme(theme) {
      const id = theme || this.get().theme || 'dark';
      const chosen = THEMES.find((t) => t.id === id) || THEMES[0];
      if (document.documentElement) document.documentElement.dataset.theme = chosen.id;
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute('content', chosen.meta);
      return chosen;
    },
  };

  async function api(path, opts = {}) {
    const hasServer = window.AppConfig ? AppConfig.isApiAvailable() : location.protocol.startsWith('http');
    if (!hasServer) {
      throw new Error('Üyelik ve online oyun için Ayarlar ekranından sunucu adresini bağlayın veya node server.js üzerinden açın.');
    }
    const plat = window.AppConfig ? AppConfig.platform() : 'web';
    const headers = Object.assign({ 'Content-Type': 'application/json', 'X-Client-Platform': plat }, opts.headers || {});
    const token = Store.get('token', null);
    if (token) headers.Authorization = 'Bearer ' + token;
    const url = window.AppConfig ? AppConfig.apiUrl(path) : path;
    const res = await fetch(url, { method: opts.method || 'GET', headers, body: opts.body ? JSON.stringify(opts.body) : undefined });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      if (res.status === 404 && !data.error) {
        throw new Error('Bu özellik için Ayarlar üzerinden canlı sunucu adresi bağlanmalıdır.');
      }
      throw new Error(data.error || 'Sunucu hatası');
    }
    return data;
  }

  let currentUser = null;

  const AuthService = {
    async init() {
      const token = Store.get('token', null);
      const hasServer = window.AppConfig ? AppConfig.isApiAvailable() : location.protocol.startsWith('http');
      if (!token || !hasServer) {
        currentUser = null;
        return null;
      }
      try {
        const { user } = await api('/api/auth/me');
        currentUser = user;
        return user;
      } catch (e) {
        Store.del('token');
        currentUser = null;
        return null;
      }
    },

    user() { return currentUser; },
    isLoggedIn() { return currentUser !== null; },
    isGuest() { return currentUser === null; },

    async register(username, password, avatar) {
      const { token, user } = await api('/api/auth/register', { method: 'POST', body: { username, password, avatar } });
      Store.set('token', token);
      currentUser = user;
      return user;
    },

    async login(username, password) {
      const { token, user } = await api('/api/auth/login', { method: 'POST', body: { username, password } });
      Store.set('token', token);
      currentUser = user;
      return user;
    },

    async logout() {
      try { await api('/api/auth/logout', { method: 'POST' }); } catch (e) { /* yoksay */ }
      Store.del('token');
      currentUser = null;
    },

    async updateAvatar(avatar) {
      return this.updateProfile({ avatar });
    },

    async updateProfile(patch) {
      if (!currentUser) return null;
      const { user } = await api('/api/profile', { method: 'PATCH', body: patch });
      currentUser = user;
      return user;
    },

    async syncProgress(xp, stats, achievements) {
      if (!currentUser) return null;
      try {
        const { user } = await api('/api/profile/sync', { method: 'POST', body: { xp, stats, achievements } });
        currentUser = user;
        return user;
      } catch (e) { return currentUser; }
    },
  };

  const RANKS = [
    { id: 'bronze', name: 'Bronz', min: 0, color: '#CD7F32' },
    { id: 'silver', name: 'Gümüş', min: 300, color: '#94A3B8' },
    { id: 'gold', name: 'Altın', min: 800, color: '#F5B544' },
    { id: 'platinum', name: 'Platin', min: 1500, color: '#38BDF8' },
    { id: 'diamond', name: 'Elmas', min: 2500, color: '#A78BFA' },
    { id: 'legend', name: 'Efsane', min: 4000, color: '#C7FF4D' },
  ];

  const FRAMES = [
    { id: 'none', name: 'Sade' },
    { id: 'lime', name: 'Neon Lime' },
    { id: 'gold', name: 'Altın Taç' },
    { id: 'cyan', name: 'Buz Mavi' },
    { id: 'violet', name: 'Ametist' },
    { id: 'fire', name: 'Alev' },
  ];

  const TITLES = [
    'Yeni Çaylak',
    'Kelime Avcısı',
    'Bilgi Küpü',
    'Hız Şampiyonu',
    'Satranç Ustası',
    'Tavla Kralı',
    'Çizim Dehası',
    'Arena Efsanesi',
  ];

  const ACCENTS = [
    { id: 'lime', name: 'Lime', hex: '#C7FF4D' },
    { id: 'cyan', name: 'Mavi', hex: '#38BDF8' },
    { id: 'amber', name: 'Altın', hex: '#F5B544' },
    { id: 'rose', name: 'Pembe', hex: '#EC4899' },
    { id: 'violet', name: 'Mor', hex: '#A78BFA' },
  ];

  const Profile = {
    RANKS,
    FRAMES,
    TITLES,
    ACCENTS,
    getName() { return currentUser ? currentUser.username : 'Misafir'; },
    getAvatar() { return currentUser ? (currentUser.avatar || '🧠') : '👤'; },
    getFrame() { return currentUser ? (currentUser.frame || 'none') : 'none'; },
    getTitle() { return currentUser ? (currentUser.title || 'Yeni Çaylak') : 'Misafir'; },
    getBio() { return currentUser ? (currentUser.bio || '') : ''; },
    getAccent() { return currentUser ? (currentUser.accent || 'lime') : 'lime'; },
    getRankPoints(progOrUser) {
      const u = progOrUser || currentUser;
      if (!u) return 0;
      if (typeof u.rankPoints === 'number') return u.rankPoints;
      const s = u.stats || {};
      const bs = u.boardStats || {};
      return Math.max(0, Math.round((u.xp || 0) + (s.wins || 0) * 15 + (((bs.chess && bs.chess.wins) || 0) + ((bs.backgammon && bs.backgammon.wins) || 0)) * 40));
    },
    getRankInfo(rp = 0) {
      let cur = RANKS[0], next = RANKS[1];
      for (let i = 0; i < RANKS.length; i++) {
        if (rp >= RANKS[i].min) { cur = RANKS[i]; next = RANKS[i + 1] || null; }
      }
      const pct = next ? Math.min(100, Math.round(((rp - cur.min) / (next.min - cur.min)) * 100)) : 100;
      return { id: cur.id, name: cur.name, color: cur.color, min: cur.min, nextMin: next ? next.min : null, nextName: next ? next.name : null, pct, rp };
    },
    getLevelInfo(xp = 0) {
      // Her seviye artan XP ister: 100, 200, 300...
      let level = 1, rem = Math.max(0, Math.floor(xp)), need = 100;
      while (rem >= need) { rem -= need; level++; need = level * 100; }
      return { level, current: rem, needed: need, pct: Math.round((rem / need) * 100) };
    },
  };

  const ScoreService = {
    async submit(gameId, entry) {
      // Misafir oyuncular sıralamaya kaydedilmez!
      if (!AuthService.isLoggedIn()) {
        return { saved: false, guest: true, rank: null };
      }
      try {
        const res = await api('/api/scores', {
          method: 'POST',
          body: { gameId, score: Math.round(entry.score) || 0, detail: entry.detail || '' },
        });
        return { saved: true, guest: false, record: res.record, rank: res.rank };
      } catch (e) {
        return { saved: false, guest: false, rank: null, error: e.message };
      }
    },

    async top(gameId, n = 15) {
      try {
        const { scores } = await api(`/api/scores?gameId=${encodeURIComponent(gameId)}&limit=${n}`);
        return scores || [];
      } catch (e) {
        return [];
      }
    },

    async globalLeaderboard(n = 30) {
      try {
        const { leaderboard } = await api(`/api/leaderboard/global?limit=${n}`);
        return leaderboard || [];
      } catch (e) {
        return [];
      }
    },

    async best(gameId) {
      const progress = window.Achievements ? Achievements.getProgress() : null;
      return (progress && progress.stats && progress.stats.bestByGame && progress.stats.bestByGame[gameId]) || 0;
    },
  };

  const BoardService = {
    async record({ gameId, mode, outcome }) {
      if (mode !== 'ai' && mode !== 'online') {
        return { saved: false, localOnly: true };
      }
      if (!AuthService.isLoggedIn()) {
        return { saved: false, guest: true };
      }
      try {
        const res = await api('/api/board/result', {
          method: 'POST',
          body: { gameId, mode, outcome },
        });
        if (res && res.user) currentUser = res.user;
        return { saved: true, guest: false, boardStats: res.boardStats || {} };
      } catch (e) {
        return { saved: false, guest: false, error: e.message };
      }
    },

    async leaderboard(gameId, n = 20) {
      try {
        const { leaderboard } = await api(`/api/board/leaderboard?gameId=${encodeURIComponent(gameId)}&limit=${n}`);
        return leaderboard || [];
      } catch (e) {
        return [];
      }
    },
  };

  window.Store = Store;
  window.Settings = Settings;
  window.AuthService = AuthService;
  window.Profile = Profile;
  window.ScoreService = ScoreService;
  window.BoardService = BoardService;
})();
