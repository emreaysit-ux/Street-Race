// All sound is synthesised
'use strict';
const Sound = (() => {
  let A, master, eng, noise, mus, on = true, music = true, step = 0, next = 0, song = null;
  const nbuf = () => { const b = A.createBuffer(1, A.sampleRate * 2, A.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; };
  function start() {
    if (A) { if (A.state === 'suspended') A.resume().catch(() => {}); return; }
    try { A = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    A.resume().catch(() => {}); master = A.createGain(); master.gain.value = on ? .8 : 0; const cp = A.createDynamicsCompressor(); master.connect(cp).connect(A.destination); noise = nbuf();
    mus = A.createGain(); mus.gain.value = music ? .3 : 0; mus.connect(master);
    const g = A.createGain(), f = A.createBiquadFilter(), sh = A.createWaveShaper(), cv = new Float32Array(256); for (let i = 0; i < 256; i++) { const x = i / 128 - 1; cv[i] = Math.tanh(x * 2.6); } sh.curve = cv; f.type = 'lowpass'; f.Q.value = 2; g.gain.value = 0; sh.connect(f).connect(g).connect(master);
    const os = [[1, 'sawtooth', .5], [.5, 'square', .32], [1.505, 'sawtooth', .16]].map(([m, t, v]) => { const o = A.createOscillator(), q = A.createGain(); o.type = t; q.gain.value = v; o.connect(q).connect(sh); o.start(); return [o, m]; });
    const loop = (type, fr, Q) => { const s = A.createBufferSource(), b = A.createBiquadFilter(), q = A.createGain(); s.buffer = noise; s.loop = true; b.type = type; b.frequency.value = fr; b.Q.value = Q; q.gain.value = 0; s.connect(b).connect(q).connect(master); s.start(); return { b, q }; };
    eng = { g, f, os, skid: loop('bandpass', 1500, 5), wind: loop('lowpass', 500, .5), nit: loop('highpass', 1800, .7) }; { const o = A.createOscillator(), l = A.createOscillator(), d = A.createGain(), q = A.createGain(); o.type = 'triangle'; o.frequency.value = 880; l.frequency.value = .55; d.gain.value = 330; q.gain.value = 0; l.connect(d).connect(o.frequency); o.connect(q).connect(master); o.start(); l.start(); eng.sir = q; }
  }
  const tone = (f, d, type = 'square', v = .15, to = f, t = A && A.currentTime, out = master) => { if (!A) return; const o = A.createOscillator(), g = A.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(out); o.start(t); o.stop(t + d + .02); };
  const hiss = (d, fr, v, t = A && A.currentTime, out = master, type = 'bandpass') => { if (!A) return; const s = A.createBufferSource(), b = A.createBiquadFilter(), g = A.createGain(); s.buffer = noise; b.type = type; b.frequency.value = fr; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); s.connect(b).connect(g).connect(out); s.start(t, Math.random()); s.stop(t + d); };
  // each city has its own scale, tempo and riff
  const SONGS = { istanbul: [118, 45, [0, 1, 4, 5, 7, 8, 11], [0, 1, 2, 1, 4, 3, 2, 1]], tokyo: [132, 45, [0, 2, 3, 7, 8, 12, 14], [0, 4, 2, 5, 3, 4, 1, 2]], newyork: [104, 43, [0, 3, 5, 6, 7, 10, 12], [0, 0, 5, 4, 2, 1, 0, 5]], paris: [122, 48, [0, 2, 3, 5, 7, 9, 10], [0, 4, 6, 4, 2, 4, 3, 1]], dubai: [116, 40, [0, 1, 4, 5, 7, 8, 10], [0, 2, 1, 0, 4, 5, 4, 2]], rio: [126, 47, [0, 2, 4, 6, 7, 9, 11], [4, 2, 0, 2, 5, 4, 2, 1]] };
  function tick() {
    if (!A || !song || !music || !on || document.hidden) { if (A) next = A.currentTime + .1; return; }
    const [bpm, root, sc, riff] = song, st = 60 / bpm / 4, hz = n => 440 * 2 ** ((n - 69) / 12); if (next < A.currentTime) next = A.currentTime + .05;
    while (next < A.currentTime + .15) {
      const s = step % 16, bar = (step >> 4) % 8, t = next, ch = [0, 0, 3, 4, 0, 5, 3, 4][bar], n = i => root + sc[(i + ch) % 7] + 12 * Math.floor((i + ch) / 7);
      if (s % 4 === 0 || (s === 14 && bar % 2)) tone(140, .22, 'sine', .75, 42, t, mus); if (s === 4 || s === 12) hiss(.16, 1800, .42, t, mus); if (s % 2 === 0) hiss(.04, 8000, s % 4 ? .24 : .1, t, mus, 'highpass'); if (song === SONGS.rio && [0, 3, 6, 10, 13].includes(s)) hiss(.03, 3000, .3, t, mus);
      if ([0, 3, 6, 8, 11, 14].includes(s)) tone(hz(n(0) - 12), st * 1.7, 'sawtooth', .2, hz(n(0) - 12), t, mus);
      if (bar > 1 && s % 2 === 0 && (s + bar) % 5) tone(hz(n(riff[s >> 1]) + 24), st * 1.6, 'triangle', .2, hz(n(riff[s >> 1]) + 24), t, mus);
      step++; next += st;
    }
  }
  setInterval(tick, 50);
  return {
    start, tone: (...a) => A && tone(...a), city: id => { song = SONGS[id]; step = 0; },
    set(o, m) { on = o; music = m; if (A) { master.gain.value = o ? .8 : 0; mus.gain.value = m ? .3 : 0; } },
    engine(rpm, load, skid, speed, nit) { if (!A) return; const t = A.currentTime, k = .04, f = 38 + rpm * 135; for (const [o, m] of eng.os) o.frequency.setTargetAtTime(f * m, t, k); eng.f.frequency.setTargetAtTime(260 + rpm * 1500 + load * 700, t, k); eng.g.gain.setTargetAtTime(rpm < 0 ? 0 : .055 + load * .07, t, .06); eng.skid.q.gain.setTargetAtTime(skid * .3, t, .05); eng.skid.b.frequency.setTargetAtTime(1250 + speed * 7, t, .1); eng.wind.q.gain.setTargetAtTime(Math.min(.2, speed * .0024), t, .1); eng.nit.q.gain.setTargetAtTime(nit ? .13 : 0, t, .06); },
    siren(v) { if (A) eng.sir.gain.setTargetAtTime(v * .09, A.currentTime, .15); }, land() { if (A) { hiss(.18, 300, .5); tone(80, .16, 'sine', .4, 40); } }, up(n) { tone(520 * 1.12 ** Math.min(12, n), .1, 'triangle', .14); },
    quiet() { if (!A) return; for (const g of [eng.sir, eng.g, eng.skid.q, eng.wind.q, eng.nit.q]) g.gain.setTargetAtTime(0, A.currentTime, .05); },
    hit(v) { if (A) { hiss(.25, 400 + v * 300, Math.min(.8, .2 + v * .5)); tone(120, .18, 'sine', .5 * v, 45); } }, beep(go) { tone(go ? 880 : 440, go ? .6 : .22, 'square', .13); }, click() { tone(620, .05, 'triangle', .16, 480); }, coin() { tone(900, .08, 'square', .08); setTimeout(() => tone(1350, .2, 'square', .08), 80); }, whoosh() { if (A) hiss(.3, 900, .3); }
  };
})();
