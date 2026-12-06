/* Dosya gerektirmeyen, WebAudio ile üretilen ses efektleri */
(function () {
  let ctx = null;

  function tone(freq, dur, type = 'sine', vol = 0.15, delay = 0) {
    if (!Settings.get().sound) return;
    try {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === 'suspended') ctx.resume();
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      const t = ctx.currentTime + delay;
      o.type = type;
      o.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(t);
      o.stop(t + dur + 0.02);
    } catch (e) { /* ses desteklenmiyor */ }
  }

  window.Sound = {
    click() { tone(600, 0.04, 'triangle', 0.06); },
    correct() { tone(660, 0.12); tone(880, 0.2, 'sine', 0.15, 0.1); },
    wrong() { tone(220, 0.15, 'sawtooth', 0.08); tone(160, 0.3, 'sawtooth', 0.08, 0.12); },
    pass() { tone(440, 0.1, 'triangle', 0.1); },
    tick() { tone(1000, 0.05, 'square', 0.04); },
    win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'sine', 0.14, i * 0.12)); },
    lose() { [392, 330, 262].forEach((f, i) => tone(f, 0.3, 'triangle', 0.12, i * 0.18)); },
  };
})();
