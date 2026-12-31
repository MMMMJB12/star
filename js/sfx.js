(() => {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  let ctx = null;
  let muted = localStorage.getItem("star_sfx_muted") === "1";

  function ensureCtx() {
    if (!AudioCtx) return null;
    if (!ctx) ctx = new AudioCtx();
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    return ctx;
  }

  function playTone(type = "add") {
    if (muted) return;
    const c = ensureCtx();
    if (!c) return;

    const now = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();

    const map = {
      add:      { wave: "sine",     f0: 560, f1: 920,  dur: 0.09, vol: 0.06 },
      remove:   { wave: "sine",     f0: 420, f1: 260,  dur: 0.08, vol: 0.05 },
      checkout: { wave: "triangle", f0: 520, f1: 980,  dur: 0.16, vol: 0.07 },
      toggle:   { wave: "sine",     f0: 600, f1: 720,  dur: 0.05, vol: 0.04 }
    };
    const p = map[type] || map.add;

    osc.type = p.wave;
    osc.frequency.setValueAtTime(p.f0, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(80, p.f1), now + p.dur);

    gain.gain.setValueAtTime(p.vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + p.dur);

    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + p.dur);
  }

  window.StarSFX = {
    play: playTone,
    isMuted: () => muted,
    toggleMute() {
      muted = !muted;
      localStorage.setItem("star_sfx_muted", muted ? "1" : "0");
      if (!muted) playTone("toggle");
      return muted;
    }
  };
})();
