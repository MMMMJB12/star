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

  function playTone(type = "click") {
    if (muted) return;
    const c = ensureCtx();
    if (!c) return;

    const now = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();

    const map = {
      click:    { wave: "triangle", f0: 680, f1: 960,  dur: 0.065, vol: 0.12 },
      add:      { wave: "sine",     f0: 540, f1: 1120, dur: 0.13,  vol: 0.14 },
      checkout: { wave: "sawtooth", f0: 440, f1: 1240, dur: 0.22,  vol: 0.12 }
    };
    const p = map[type] || map.click;

    osc.type = p.wave;
    osc.frequency.setValueAtTime(p.f0, now);
    osc.frequency.exponentialRampToValueAtTime(p.f1, now + p.dur);

    gain.gain.setValueAtTime(p.vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + p.dur);

    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + p.dur);
  }

  document.addEventListener("pointerdown", (e) => {
    const target = e.target.closest("button, a.btn, .mini-game, .card");
    if (!target) return;
    const kind = target.dataset.sfx || (target.closest("#orderForm") ? "checkout" : "click");
    playTone(kind);
  }, { passive: true });

  window.StarSFX = {
    play: playTone,
    isMuted: () => muted,
    toggleMute() {
      muted = !muted;
      localStorage.setItem("star_sfx_muted", muted ? "1" : "0");
      if (!muted) playTone("click");
      return muted;
    }
  };
})();
