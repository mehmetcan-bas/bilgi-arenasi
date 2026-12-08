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

  const Settings = {
    defaults: { sound: true, vibration: true },
    get() { return Object.assign({}, this.defaults, Store.get('settings', {})); },
    set(patch) { Store.set('settings', Object.assign(this.get(), patch)); },
  };

  async function api(path, opts = {}) {
    if (!location.protocol.startsWith('http')) {
      throw new Error('Üyelik ve sıralama için uygulamayı sunucu (node server.js) üzerinden açmalısınız.');
    }
    const headers = Object.assign({ 'Content-Type': 'application/json' }, opts.headers || {});
    const token = Store.get('token', null);
    if (token) headers.Authorization = 'Bearer ' + token;
    const res = await fetch(path, { method: opts.method || 'GET', headers, body: opts.body ? JSON.stringify(opts.body) : undefined });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      if (res.status === 404 && !data.error) {
        throw new Error('Üyelik ve sıralama yalnızca Node.js sunucu sürümünde aktiftir.');
      }
      throw new Error(data.error || 'Sunucu hatası');
    }
    return data;
  }

  let currentUser = null;

  const AuthService = {
    async init() {
      const token = Store.get('token', null);
      if (!token || !location.protocol.startsWith('http')) {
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
      if (!currentUser) return null;
      const { user } = await api('/api/profile', { method: 'PATCH', body: { avatar } });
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

  const Profile = {
    getName() { return currentUser ? currentUser.username : 'Misafir'; },
    getAvatar() { return currentUser ? (currentUser.avatar || '🧠') : '👤'; },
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
