/* Çapraz Platform & Sunucu Yapılandırması (Web + Android Capacitor) */
(function () {
  const KEY = 'bilgiarenasi:apiBase';

  function normalizeUrl(url) {
    const s = String(url || '').trim().replace(/\/+$/, '');
    if (!s) return '';
    if (!/^https?:\/\//i.test(s)) return 'https://' + s;
    return s;
  }

  const AppConfig = {
    platform() {
      try {
        if (window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform()) {
          return 'android';
        }
      } catch (e) { /* yoksay */ }
      return 'web';
    },

    getApiBase() {
      try {
        const raw = localStorage.getItem(KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed) return normalizeUrl(parsed);
        }
      } catch (e) { /* yoksay */ }
      return window.BILGI_API_BASE ? normalizeUrl(window.BILGI_API_BASE) : '';
    },

    setApiBase(url) {
      const clean = normalizeUrl(url);
      try {
        if (clean) localStorage.setItem(KEY, JSON.stringify(clean));
        else localStorage.removeItem(KEY);
      } catch (e) { /* yoksay */ }
      return clean;
    },

    isApiAvailable() {
      if (this.getApiBase()) return true;
      if (this.platform() === 'android') return false;
      return location.protocol.startsWith('http');
    },

    apiUrl(path) {
      const base = this.getApiBase();
      if (!base) return path;
      return base + (path.startsWith('/') ? path : '/' + path);
    },

    async testConnection(url) {
      const base = normalizeUrl(url);
      const target = (base || '') + '/api/health';
      const res = await fetch(target, { cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) throw new Error('Sunucu yanıt vermedi (/api/health)');
      return base;
    },
  };

  window.AppConfig = AppConfig;
})();
