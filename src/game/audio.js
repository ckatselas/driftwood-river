// A tiny SID-flavoured synth: pulse, triangle, saw and noise voices with
// fast arpeggios. All music here is original.
let ctx = null, master = null, musicGain = null, sfxGain = null, noiseBuf = null;
let pulse25 = null, pulse12 = null;
let muted = false;

// ---- play through the iPhone silent switch ----
// iOS treats Web Audio as "ambient" sound, which the ring/silent switch mutes.
// Asking for a "playback" session (iOS 17+) — or, on older iOS, keeping a
// silent <audio> element looping — makes the game audible like a video app.
let keepAlive = null;
function silentWavUrl() {
  const rate = 8000, n = rate / 2; // half a second of silence
  const buf = new ArrayBuffer(44 + n), v = new DataView(buf);
  const str = (o, t) => { for (let i = 0; i < t.length; i++) v.setUint8(o + i, t.charCodeAt(i)); };
  str(0, 'RIFF'); v.setUint32(4, 36 + n, true); str(8, 'WAVE'); str(12, 'fmt ');
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, rate, true); v.setUint32(28, rate, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true);
  str(36, 'data'); v.setUint32(40, n, true);
  for (let i = 0; i < n; i++) v.setUint8(44 + i, 128);
  return URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
}
function ignoreSilentSwitch() {
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* unsupported */ }
  try {
    if (!keepAlive) {
      keepAlive = document.createElement('audio');
      keepAlive.src = silentWavUrl();
      keepAlive.loop = true;
      keepAlive.setAttribute('playsinline', '');
      keepAlive.setAttribute('x-webkit-airplay', 'deny');
      keepAlive.preload = 'auto';
    }
    const p = keepAlive.play();
    if (p && p.catch) p.catch(() => {});
  } catch (e) { /* ignore */ }
}

function makePulse(duty) {
  const n = 64, real = new Float32Array(n), imag = new Float32Array(n);
  for (let k = 1; k < n; k++) { real[k] = (2 / (k * Math.PI)) * Math.sin(2 * k * Math.PI * duty); imag[k] = (2 / (k * Math.PI)) * (1 - Math.cos(2 * k * Math.PI * duty)); }
  return ctx.createPeriodicWave(real, imag);
}

export function unlockAudio() {
  if (!backgrounded && !muted) ignoreSilentSwitch();
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = muted ? 0 : 0.5; master.connect(ctx.destination);
    musicGain = ctx.createGain(); musicGain.gain.value = 0.32; musicGain.connect(master);
    sfxGain = ctx.createGain(); sfxGain.gain.value = 0.7; sfxGain.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    // SID-ish stepped noise
    let v = 0;
    for (let i = 0; i < d.length; i++) { if (i % 6 === 0) v = Math.random() * 2 - 1; d[i] = v; }
    pulse25 = makePulse(0.25); pulse12 = makePulse(0.125);
    // iOS: play a silent buffer inside the gesture to fully unlock
    const s = ctx.createBufferSource(); s.buffer = ctx.createBuffer(1, 1, 22050); s.connect(ctx.destination); s.start(0);
  }
  if (ctx.state !== 'running' && !backgrounded) ctx.resume().catch(() => {});
}

// Silence everything while the app is in the background (switching apps,
// locking the phone, changing tabs). iOS keeps Web Audio playing otherwise.
let backgrounded = false;
export function suspendAudio() {
  backgrounded = true;
  if (keepAlive) keepAlive.pause();
  if (ctx && ctx.state === 'running') ctx.suspend();
}
export function resumeAudio() {
  backgrounded = false;
  if (keepAlive && !muted) ignoreSilentSwitch();
  if (ctx && ctx.state !== 'running' && ctx.state !== 'closed') ctx.resume().catch(() => {});
}

export function setMuted(m) {
  muted = m;
  if (keepAlive) { if (m) keepAlive.pause(); else ignoreSilentSwitch(); }
  if (master) master.gain.setTargetAtTime(m ? 0 : 0.5, ctx.currentTime, 0.02);
}
export function isMuted() { return muted; }

const NOTE = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
export function freq(n) {
  const m = /^([A-G]#?)(\d)$/.exec(n);
  if (!m) return 0;
  const midi = 12 * (parseInt(m[2]) + 1) + NOTE[m[1]];
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function setWave(osc, type) {
  if (type === 'pulse') osc.setPeriodicWave(pulse25);
  else if (type === 'thin') osc.setPeriodicWave(pulse12);
  else osc.type = type;
}

// one enveloped tone (ADSR-ish), optional pitch slide or arpeggio
function voice(t, f, dur, { type = 'pulse', vol = 0.3, slide = 0, arp = null, arpRate = 0.04, dest = sfxGain, decay = true } = {}) {
  if (!ctx || !f) return;
  const o = ctx.createOscillator(), g = ctx.createGain();
  setWave(o, type);
  o.frequency.setValueAtTime(f, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, slide), t + dur);
  if (arp) {
    let i = 0;
    for (let tt = t; tt < t + dur; tt += arpRate, i++) o.frequency.setValueAtTime(f * arp[i % arp.length], tt);
  }
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.005);
  if (decay) g.gain.exponentialRampToValueAtTime(vol * 0.5, t + dur * 0.5);
  g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
  o.connect(g); g.connect(dest);
  o.start(t); o.stop(t + dur + 0.02);
}

function noise(t, dur, { vol = 0.3, filter = 3000, filterEnd = null, type = 'lowpass', dest = sfxGain } = {}) {
  if (!ctx) return;
  const s = ctx.createBufferSource(); s.buffer = noiseBuf;
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(filter, t);
  if (filterEnd) f.frequency.exponentialRampToValueAtTime(filterEnd, t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
  s.connect(f); f.connect(g); g.connect(dest);
  s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
}

// ---------------- sound effects ----------------
export const sfx = {
  step() { if (!ctx) return; noise(ctx.currentTime, 0.03, { vol: 0.08, filter: 1800 }); },
  blip() { if (!ctx) return; voice(ctx.currentTime, 880, 0.06, { vol: 0.2 }); },
  select() { if (!ctx) return; const t = ctx.currentTime; voice(t, 660, 0.05, { vol: 0.2 }); voice(t + 0.05, 990, 0.07, { vol: 0.2 }); },
  error() { if (!ctx) return; voice(ctx.currentTime, 110, 0.25, { type: 'sawtooth', vol: 0.2, slide: 80 }); },
  pickup() { if (!ctx) return; const t = ctx.currentTime; ['C5', 'E5', 'G5', 'C6'].forEach((n, i) => voice(t + i * 0.05, freq(n), 0.1, { vol: 0.22 })); },
  chop() {
    if (!ctx) return; const t = ctx.currentTime;
    noise(t, 0.12, { vol: 0.5, filter: 2500, filterEnd: 300 }); voice(t, 180, 0.1, { type: 'triangle', vol: 0.4, slide: 60 });
  },
  timber() {
    if (!ctx) return; const t = ctx.currentTime;
    for (let i = 0; i < 6; i++) noise(t + i * 0.09, 0.08, { vol: 0.25, filter: 3000 - i * 300 });
    voice(t + 0.5, 90, 0.9, { type: 'triangle', vol: 0.6, slide: 30 });
    noise(t + 0.5, 1.0, { vol: 0.6, filter: 1200, filterEnd: 80 });
  },
  splash() { if (!ctx) return; const t = ctx.currentTime; noise(t, 0.5, { vol: 0.4, filter: 4000, filterEnd: 300 }); },
  fire() { if (!ctx) return; const t = ctx.currentTime; for (let i = 0; i < 8; i++) noise(t + i * 0.06 + Math.random() * 0.03, 0.04, { vol: 0.3, filter: 5000, type: 'highpass' }); voice(t, 220, 0.4, { type: 'triangle', vol: 0.2, slide: 440 }); },
  eat() { if (!ctx) return; const t = ctx.currentTime; for (let i = 0; i < 3; i++) noise(t + i * 0.1, 0.05, { vol: 0.25, filter: 1500 }); voice(t + 0.3, freq('E5'), 0.12, { vol: 0.15 }); voice(t + 0.38, freq('A5'), 0.15, { vol: 0.15 }); },
  crash() { if (!ctx) return; const t = ctx.currentTime; noise(t, 0.6, { vol: 0.7, filter: 2000, filterEnd: 100 }); voice(t, 140, 0.4, { type: 'square', vol: 0.3, slide: 40 }); },
  build() { if (!ctx) return; const t = ctx.currentTime; for (let i = 0; i < 5; i++) { noise(t + i * 0.12, 0.06, { vol: 0.35, filter: 1800 }); voice(t + i * 0.12, 200 + i * 40, 0.06, { type: 'triangle', vol: 0.25 }); } ['G4', 'C5', 'E5', 'G5', 'C6'].forEach((n, i) => voice(t + 0.7 + i * 0.07, freq(n), 0.18, { vol: 0.2 })); },
  rest() { if (!ctx) return; const t = ctx.currentTime; ['E5', 'C5', 'A4', 'E4'].forEach((n, i) => voice(t + i * 0.25, freq(n), 0.5, { type: 'triangle', vol: 0.3 })); },
  collapse() { if (!ctx) return; voice(ctx.currentTime, 440, 1.2, { type: 'pulse', vol: 0.25, slide: 55 }); },
  fanfare() {
    if (!ctx) return; const t = ctx.currentTime;
    const mel = ['E4', 'A4', 'C5', 'B4', 'A4', 'E5', 'D5', 'F5', 'E5', 'A5'];
    const dur = [0.15, 0.15, 0.3, 0.15, 0.15, 0.45, 0.15, 0.15, 0.3, 1.0];
    let tt = t;
    mel.forEach((n, i) => { voice(tt, freq(n), dur[i] + 0.05, { vol: 0.25, decay: false }); voice(tt, freq(n) / 2, dur[i] + 0.05, { type: 'triangle', vol: 0.3, decay: false }); tt += dur[i]; });
  },
};

// ---------------- music sequencer ----------------
// Patterns are written as 16th-note steps. '-' = rest, '=' = hold previous.
const SONGS = {
  title: {
    step: 0.115,
    bass: [
      'A2 A3 A2 A3 A2 A3 A2 A3 A2 A3 A2 A3 G2 G3 G2 G3',
      'F2 F3 F2 F3 F2 F3 F2 F3 F2 F3 F2 F3 E2 E3 E2 E3',
      'D2 D3 D2 D3 D2 D3 D2 D3 F2 F3 F2 F3 G2 G3 G2 G3',
      'A2 A3 A2 A3 A2 A3 A2 A3 E2 E3 E2 E3 E2 E3 G#2 G#3',
    ],
    lead: [
      'E5 = - A4 C5 = E5 = D5 = C5 = B4 = G4 =',
      'A4 = = = - - C5 D5 E5 = = F5 E5 = D5 =',
      'D5 = F5 = A5 = G5 F5 E5 = D5 = C5 = D5 =',
      'E5 = = = - - - - B4 = C5 = B4 = G#4 =',
    ],
    arp: [
      ['A3', [1, 1.19, 1.5]], ['F3', [1, 1.26, 1.5]], ['D3', [1, 1.19, 1.5]], ['A3', [1, 1.19, 1.5]],
    ],
  },
  explore: {
    step: 0.17,
    bass: [
      'A2 - - - E3 - - - A2 - - - E3 - - -',
      'F2 - - - C3 - - - F2 - - - C3 - - -',
      'C3 - - - G3 - - - C3 - - - G3 - - -',
      'G2 - - - D3 - - - E2 - - - B2 - - -',
    ],
    lead: [
      'A4 = = = = = C5 = B4 = = = A4 = = =',
      'A4 = = = = = = = - - - - - - - -',
      'G4 = = = C5 = = = E5 = = = D5 = C5 =',
      'B4 = = = = = = = G#4 = = = = = = =',
    ],
    arp: null,
  },
  rapids: {
    step: 0.1,
    bass: [
      'E2 E2 E3 E2 E2 E3 E2 E3 E2 E2 E3 E2 D3 E3 G2 A2',
      'C2 C2 C3 C2 C2 C3 C2 C3 D2 D2 D3 D2 D3 D2 B2 D3',
    ],
    lead: [
      'E5 - E5 G5 - E5 D5 - E5 - B4 - D5 - E5 -',
      'C5 - C5 E5 - C5 B4 - D5 - F#5 - A5 - G5 F#5',
    ],
    arp: [['E3', [1, 1.19, 1.5, 2]], ['C3', [1, 1.26, 1.5, 2]]],
  },
};

function parse(line) { return line.trim().split(/\s+/); }

let current = null, nextTime = 0, stepIdx = 0, timer = null;

export function playMusic(name) {
  if (current === name) return;
  current = name;
  stepIdx = 0;
  if (ctx) nextTime = ctx.currentTime + 0.05;
  if (!timer) timer = setInterval(schedule, 50);
}
export function stopMusic() { current = null; }

function schedule() {
  if (!ctx || !current) return;
  if (ctx.state !== 'running') return;
  const song = SONGS[current];
  const bars = song.bass.length;
  if (nextTime < ctx.currentTime - 0.2) nextTime = ctx.currentTime + 0.02;
  while (nextTime < ctx.currentTime + 0.25) {
    const bar = Math.floor(stepIdx / 16) % bars, s = stepIdx % 16;
    const bass = parse(song.bass[bar])[s];
    if (bass && bass !== '-' && bass !== '=') voice(nextTime, freq(bass), song.step * 0.9, { type: 'triangle', vol: 0.5, dest: musicGain });
    const leadSteps = parse(song.lead[bar]);
    const lead = leadSteps[s];
    if (lead && lead !== '-' && lead !== '=') {
      let len = 1; while (leadSteps[s + len] === '=') len++;
      const f = freq(lead);
      voice(nextTime, f, song.step * len * 0.95, { type: 'pulse', vol: 0.18, dest: musicGain, decay: false });
      // vibrato-ish detuned echo for that SID shimmer
      voice(nextTime + song.step * 0.5, f * 1.003, song.step * len * 0.8, { type: 'thin', vol: 0.06, dest: musicGain });
    }
    if (song.arp && s % 4 === 0) {
      const [root, ratios] = song.arp[bar % song.arp.length];
      voice(nextTime, freq(root) * 2, song.step * 4, { type: 'thin', vol: 0.07, arp: ratios, arpRate: 0.03, dest: musicGain, decay: false });
    }
    if (current === 'rapids' && s % 4 === 2) noise(nextTime, 0.05, { vol: 0.12, filter: 6000, type: 'highpass', dest: musicGain });
    if (current === 'rapids' && s % 8 === 0) noise(nextTime, 0.08, { vol: 0.25, filter: 300, dest: musicGain });
    nextTime += song.step;
    stepIdx++;
  }
}
