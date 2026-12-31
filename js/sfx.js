(() => {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  let ctx = null;
  let muted = localStorage.getItem("star_sfx_muted") === "1";

  function playTone(type) {
    if (muted || !AudioCtx) return;
    ctx = ctx || new AudioCtx();
    if (ctx.state === "suspended") ctx.resume();

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    const presets = {
      click:    { freq: 640, end: 880, dur: 0.07, vol: 0.08, wave: "triangle" },
      add:      { freq: 520, end: 1020, dur: 0.14, vol: 0.10, wave: "sine" },
      checkout: { freq: 420, end: 1160, dur: 0.24, vol: 0.12, wave: "sawtooth" }
    };
    const p = presets[type] || presets.click;

    osc.type = p.wave;
    osc.frequency.setValueAtTime(p.freq, now);
    osc.frequency.exponentialRampToValueAtTime(p.end, now + p.dur);

    gain.gain.setValueAtTime(p.vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + p.dur);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + p.dur);
  }

  document.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-sfx]");
    if (btn) playTone(btn.dataset.sfx);
  });

  window.StarSFX = {
    play: playTone,
    toggleMute() {
      muted = !muted;
      localStorage.setItem("star_sfx_muted", muted ? "1" : "0");
      return muted;
    }
  };
})();
