// Background music, one original piece per road, synthesized live with Web
// Audio (no recordings): Nepali folk melodies on bansuri or sarangi over a
// modern electronic bed (warm pads, plucked strings, kick, clap, sub bass) with
// madal drum on top, in the folk-fusion style. Every tune here is our own.

// Melodies: bars split by '|', notes 'semitones:length in 16ths' from the key
// root, '-' for a rest. Chords: [root semitones, quality], one per chordBars.
const PIECES = {
  // Ilam tea hills, D major, bright and rolling
  kanyam: {
    bpm: 126, key: 146.83, lead: 'flute', leadOct: 2, chordBars: 1,
    chords: [[0, 'maj'], [9, 'min'], [5, 'maj'], [7, 'maj']],
    melody: '7:4 9:2 7:2 4:4 2:4|2:4 4:2 2:2 0:8|7:4 9:2 12:2 14:4 12:4|9:6 7:2 9:8|12:4 14:2 12:2 9:4 7:4|9:4 7:2 4:2 2:8|4:4 7:4 9:4 7:2 4:2|2:4 4:4 0:8',
    kick: [0, 4, 8, 12], clap: [4, 12], hat: 2, openHat: [2, 6, 10, 14], madal: { D: [0, 3, 7, 10], T: [2, 6, 11, 14, 15] }, bass: [0, 3, 6, 8, 11, 14], arp: 2,
  },
  // Chitwan, Terai: G mixolydian, a fast dance with busy madal
  mahendra: {
    bpm: 134, key: 196.0, lead: 'sarangi', leadOct: 1, chordBars: 1,
    chords: [[0, 'maj'], [10, 'maj'], [5, 'maj'], [0, 'maj']],
    melody: '0:2 2:2 4:4 7:4 4:4|5:4 4:2 2:2 0:8|7:2 9:2 10:4 9:4 7:4|5:4 7:4 4:8|0:2 2:2 4:4 7:4 9:4|10:4 9:2 7:2 5:8|4:4 5:2 4:2 2:4 0:4|-2:4 0:4 0:8',
    kick: [0, 4, 8, 12], clap: [4, 12], hat: 1, openHat: [2, 6, 10, 14], madal: { D: [0, 7, 10], T: [3, 5, 11, 13, 15] }, bass: [0, 3, 6, 8, 11, 14], arp: 1,
  },
  // Pokhara lakeside: C major, electric piano chords over a lifting beat
  prithvi: {
    bpm: 116, key: 130.81, lead: 'flute', leadOct: 2, chordBars: 2, keys: true,
    chords: [[0, 'maj7'], [9, 'min7'], [5, 'maj7'], [7, 'sus2']],
    melody: '4:8 7:8|9:12 7:4|4:8 2:4 0:4|2:16|7:8 11:4 12:4|14:8 12:8|11:4 9:4 7:8|4:16',
    kick: [0, 4, 8, 12], clap: [4, 12], hat: 2, openHat: [2, 6, 10, 14], swing: 0.08, madal: { D: [0, 10], T: [6, 14, 15] }, bass: [0, 3, 8, 11], arp: 2,
  },
  // Kathmandu Ring Road: A minor, hard driving city groove
  ringroad: {
    bpm: 140, key: 110.0, lead: 'sarangi', leadOct: 2, chordBars: 1,
    chords: [[0, 'min'], [8, 'maj'], [5, 'min'], [7, 'maj']],
    melody: '12:2 11:2 8:2 11:2 12:4 7:4|8:2 7:2 5:2 3:2 5:4 7:4|12:2 11:2 8:2 11:2 12:2 15:2 14:4|12:4 11:4 12:8|15:2 14:2 12:2 11:2 12:4 8:4|7:2 8:2 11:2 12:2 11:4 8:4|7:4 5:2 3:2 2:4 3:4|2:4 -1:4 0:8',
    kick: [0, 4, 8, 12], clap: [4, 12], hat: 1, openHat: [2, 6, 10, 14], madal: { D: [], T: [3, 7, 11, 15] }, bass: [0, 2, 3, 6, 8, 10, 11, 14], arp: 1,
  },
  // Mustang: D minor, wide and strong; drone, singing bowls, big drum, flute over a heavy beat
  mustang: {
    bpm: 112, key: 146.83, lead: 'flute', leadOct: 1, chordBars: 1, ambient: true,
    chords: [[0, 'min'], [10, 'maj'], [7, 'min'], [9, 'maj']],
    melody: '7:4 8:4 7:4 5:4|3:4 5:2 3:2 2:8|0:4 2:4 3:4 5:4|7:12 -:4|12:4 11:4 8:4 7:4|8:4 7:2 5:2 3:8|2:4 3:4 -1:4 2:4|0:16',
    kick: [0, 8, 10], clap: [4, 12], hat: 2, openHat: [6, 14], madal: { D: [0, 7], T: [3, 11, 14] }, bass: [0, 8, 10], arp: 2,
  },
};
const QUAL = { maj: [0, 4, 7], min: [0, 3, 7], maj7: [0, 4, 7, 11], min7: [0, 3, 7, 10], sus2: [0, 2, 7] };

function parseMelody(src) {
  const out = [];
  src.split('|').forEach((bar, b) => {
    let at = b * 16;
    for (const tok of bar.trim().split(/\s+/)) {
      const [n, l] = tok.split(':'), len = +l;
      if (n !== '-') out.push({ at, semi: +n, len });
      at += len;
    }
  });
  return out;
}

export function createMusic(ac) {
  // master: gentle compression, then out
  const master = ac.createGain(); master.gain.value = 0;
  const comp = ac.createDynamicsCompressor();
  comp.threshold.value = -18; comp.ratio.value = 3; comp.attack.value = 0.01; comp.release.value = 0.25;
  master.connect(comp); comp.connect(ac.destination);
  // a hall reverb from a decaying noise burst
  const rev = ac.createConvolver(), revIn = ac.createGain(), revOut = ac.createGain();
  {
    const len = Math.floor(ac.sampleRate * 2.8), ir = ac.createBuffer(2, len, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
    rev.buffer = ir;
  }
  revIn.connect(rev); rev.connect(revOut); revOut.gain.value = 0.5; revOut.connect(master);
  // the bed (pads, plucks, keys) ducks under the kick
  const bed = ac.createGain(); bed.connect(master); bed.connect(revIn);
  const dry = ac.createGain(); dry.connect(master);                 // drums and bass
  const wet = ac.createGain(); wet.connect(master); wet.connect(revIn);   // the lead, with more reverb
  const send = ac.createGain(); send.gain.value = 0.6; wet.connect(send); send.connect(revIn);

  const nlen = ac.sampleRate, nbuf = ac.createBuffer(1, nlen, ac.sampleRate), nd = nbuf.getChannelData(0);
  for (let i = 0; i < nlen; i++) nd[i] = Math.random() * 2 - 1;
  const noise = (t, dur, peak, type, f, q, dest) => {
    const s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = nbuf; fl.type = type; fl.frequency.value = f; fl.Q.value = q;
    g.gain.setValueAtTime(peak, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(fl); fl.connect(g); g.connect(dest); s.start(t, Math.random() * 0.8); s.stop(t + dur + 0.02);
  };
  const tone = (type, f, t, dur, peak, dest, a = 0.004) => {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); o.connect(g); g.connect(dest);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dur);
    o.start(t); o.stop(t + a + dur + 0.05);
    return o;
  };

  // --- drums
  const kick = t => {
    const o = tone('sine', 150, t, 0.42, 0.9, dry); o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
    noise(t, 0.012, 0.15, 'highpass', 3000, 0.7, dry);
    bed.gain.cancelScheduledValues(t); bed.gain.setValueAtTime(0.35, t); bed.gain.linearRampToValueAtTime(1, t + 0.28);   // pump
  };
  const clap = t => { for (const d of [0, 0.011, 0.023]) noise(t + d, d ? 0.03 : 0.16, 0.32, 'bandpass', 1500, 1.4, dry); noise(t, 0.2, 0.06, 'bandpass', 1500, 1.4, revIn); };
  const sub = (t, f, len) => {
    const o = ac.createOscillator(), o2 = ac.createOscillator(), g = ac.createGain(), g2 = ac.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(f * 1.5, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.06);
    o2.type = 'triangle'; o2.frequency.setValueAtTime(f * 2, t); g2.gain.value = 0.18;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.42, t + 0.008);
    g.gain.setValueAtTime(0.42, t + Math.max(0.02, len - 0.05)); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g); o2.connect(g2); g2.connect(g); g.connect(dry);
    o.start(t); o2.start(t); o.stop(t + len + 0.02); o2.stop(t + len + 0.02);
  };
  const roll = (t, k) => noise(t, 0.08, 0.06 + 0.2 * k, 'bandpass', 1800, 1.2, dry);
  const crash = t => { noise(t, 1.6, 0.1, 'highpass', 5000, 0.5, dry); noise(t, 1.2, 0.05, 'highpass', 4000, 0.5, revIn); };
  const riser = (t, dur) => {
    const s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = nbuf; s.loop = true; fl.type = 'bandpass'; fl.Q.value = 2;
    fl.frequency.setValueAtTime(400, t); fl.frequency.exponentialRampToValueAtTime(7000, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.09, t + dur);
    s.connect(fl); fl.connect(g); g.connect(dry); g.connect(revIn); s.start(t); s.stop(t + dur + 0.02);
  };
  const hat = (t, open) => noise(t, open ? 0.2 : 0.04, open ? 0.06 : 0.07, 'highpass', 8000, 0.7, dry);
  const dhin = t => { const o = tone('sine', 140, t, 0.3, 0.35, dry); o.frequency.exponentialRampToValueAtTime(75, t + 0.2); };
  const ta = t => { noise(t, 0.05, 0.16, 'bandpass', 3000, 3, dry); tone('triangle', 520, t, 0.05, 0.07, dry); };
  const bigDrum = t => { const o = tone('sine', 85, t, 1.4, 0.55, dry); o.frequency.exponentialRampToValueAtTime(46, t + 0.6); noise(t, 0.12, 0.05, 'lowpass', 500, 0.7, revIn); };
  const bowl = (t, f) => { for (const [m, v] of [[1, 0.09], [2.71, 0.04], [5.2, 0.018]]) tone('sine', f * m, t, 6, v, bed, 0.01); };

  // --- plucked string (Karplus-Strong), cached per pitch
  const pluckCache = new Map();
  const pluckBuf = f => {
    const key = Math.round(f * 4);
    if (pluckCache.has(key)) return pluckCache.get(key);
    const sr = ac.sampleRate, len = Math.floor(sr * 1.6), buf = ac.createBuffer(1, len, sr), d = buf.getChannelData(0);
    const p = Math.max(2, Math.round(sr / f)), ring = new Float32Array(p);
    for (let i = 0; i < p; i++) ring[i] = Math.random() * 2 - 1;
    let prev = 0;
    for (let i = 0; i < len; i++) { const k = i % p, v = 0.5 * (ring[k] + ring[(k + 1) % p]) * 0.996; ring[k] = v; d[i] = v * 0.5 + prev * 0.5; prev = v; }
    pluckCache.set(key, buf);
    return buf;
  };
  const pluck = (t, f, vol) => {
    const s = ac.createBufferSource(), g = ac.createGain(), lp = ac.createBiquadFilter();
    s.buffer = pluckBuf(f); lp.type = 'lowpass'; lp.frequency.value = 3200;
    g.gain.value = vol; s.connect(lp); lp.connect(g); g.connect(bed); s.start(t); s.stop(t + 1.6);
  };
  // --- electric piano (two-operator FM), for Pokhara
  const epiano = (t, f, dur, vol) => {
    const c = ac.createOscillator(), m = ac.createOscillator(), mg = ac.createGain(), g = ac.createGain();
    c.frequency.value = f; m.frequency.value = f; mg.gain.setValueAtTime(f * 1.6, t); mg.gain.exponentialRampToValueAtTime(f * 0.05, t + 1.2);
    m.connect(mg); mg.connect(c.frequency); c.connect(g); g.connect(bed);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    c.start(t); m.start(t); c.stop(t + dur + 0.05); m.stop(t + dur + 0.05);
  };
  // --- pad: detuned saws, soft filter, slow swell
  const pad = (t, freqs, dur, vol) => {
    const g = ac.createGain(), lp = ac.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.setValueAtTime(700, t); lp.frequency.linearRampToValueAtTime(1300, t + dur * 0.5); lp.Q.value = 0.4;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(0.9, dur * 0.3));
    g.gain.setValueAtTime(vol, t + dur - 0.3); g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.6);
    lp.connect(g); g.connect(bed);
    for (const f of freqs) for (const det of [-7, 7]) {
      const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = det;
      o.connect(lp); o.start(t); o.stop(t + dur + 0.7);
    }
  };
  // --- the leads
  const lead = (kind, t, f, dur, vol) => {
    const o = ac.createOscillator(), g = ac.createGain(), vib = ac.createOscillator(), vg = ac.createGain();
    vib.frequency.value = kind === 'flute' ? 5 : 5.8;
    vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(0, t + 0.18); vg.gain.linearRampToValueAtTime(f * (kind === 'flute' ? 0.006 : 0.009), t + 0.45);
    vib.connect(vg); vg.connect(o.frequency);
    o.frequency.setValueAtTime(f * 0.97, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.07);   // the little scoop into each note
    let out;
    if (kind === 'flute') {
      o.type = 'sine';
      const h = ac.createOscillator(), hg = ac.createGain(); h.type = 'sine'; h.frequency.value = f * 2; hg.gain.value = 0.12;
      h.connect(hg); hg.connect(g); vg.connect(h.frequency); h.start(t); h.stop(t + dur + 0.3);
      noise(t, 0.12, vol * 0.18, 'bandpass', f * 1.5, 2, wet);   // breath
      out = o;
    } else {
      o.type = 'sawtooth';
      const f1 = ac.createBiquadFilter(), f2 = ac.createBiquadFilter(), lp = ac.createBiquadFilter(), mix = ac.createGain();
      f1.type = 'bandpass'; f1.frequency.value = 900; f1.Q.value = 2; f2.type = 'bandpass'; f2.frequency.value = 2600; f2.Q.value = 3;
      lp.type = 'lowpass'; lp.frequency.value = 3500; mix.gain.value = 1.6;
      o.connect(f1); o.connect(f2); f1.connect(mix); f2.connect(mix); mix.connect(lp); out = lp;
    }
    out.connect(g); g.connect(wet);
    const a = kind === 'flute' ? 0.07 : 0.1;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + a);
    g.gain.setValueAtTime(vol, t + Math.max(a + 0.01, dur - 0.06)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.25);
    o.start(t); vib.start(t); o.stop(t + dur + 0.3); vib.stop(t + dur + 0.3);
  };
  // --- a drone for Mustang
  let drone = null;
  const startDrone = p => {
    const g = ac.createGain(), lp = ac.createBiquadFilter(), t = ac.currentTime;
    lp.type = 'lowpass'; lp.frequency.value = 420;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.06, t + 4);
    const os = [p.key / 2, p.key / 2 * 1.004, p.key * 0.75].map(f => { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.connect(lp); o.start(t); return o; });
    const lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = 0.07; lg.gain.value = 0.025; lfo.connect(lg); lg.connect(g.gain); lfo.start(t); os.push(lfo);
    lp.connect(g); g.connect(bed);
    drone = { g, os };
  };
  const stopDrone = () => {
    if (!drone) return;
    const t = ac.currentTime; drone.g.gain.setTargetAtTime(0.0001, t, 0.6); drone.os.forEach(o => o.stop(t + 3)); drone = null;
  };

  let piece = null, mel = null, step = 0, nextT = 0, timer = 0, curId = null, level = -1;
  const hz = s => piece.key * Math.pow(2, s / 12);
  const chordAt = bar => piece.chords[Math.floor(bar / piece.chordBars) % piece.chords.length];
  const chordTones = (c, oct) => QUAL[c[1]].map(q => hz(((c[0] + 5) % 12) - 5 + q + 12 * oct));

  function schedule() {
    if (!piece) return;
    const sd = 60 / piece.bpm / 4;
    // after a stall (a track being built, a slow frame) skip the steps that are already
    // late instead of firing them all at once in one burst
    if (nextT < ac.currentTime - 0.05) { const late = Math.ceil((ac.currentTime - nextT) / sd); step += late; nextT += late * sd; }
    while (nextT < ac.currentTime + 0.3) {
      const t0 = nextT, bar = Math.floor(step / 16), s = step % 16, cyc = bar < 4 ? bar : 4 + (bar - 4) % 32;   // 4 intro bars, then a 32-bar loop (bars 4..35)
      const t = t0 + (piece.swing && s % 2 ? sd * piece.swing * 2 : 0);
      const c = chordAt(bar);
      const groove = cyc >= 4 && (cyc < 28 || cyc >= 32), full = cyc >= 4;
      // chords at the top of each chord
      if (s === 0 && bar % piece.chordBars === 0) {
        const dur = 16 * sd * piece.chordBars;
        if (piece.keys) for (const [k, f] of chordTones(c, 1).entries()) epiano(t + k * 0.012, f, dur * 0.9, 0.06);
        else pad(t, chordTones(c, 1), dur, piece.ambient ? 0.022 : 0.018);
        if (piece.ambient && bar % 4 === 0) bowl(t, hz(12));
      }
      // the plucked arpeggio
      if (piece.arp && s % piece.arp === 0 && (!piece.ambient || full)) {
        const tones = chordTones(c, 2), seq = [0, 1, 2, 1, 2, 0, 1, 2];
        pluck(t, tones[seq[(s / piece.arp) % seq.length] % tones.length], piece.ambient ? 0.12 : 0.16);
      }
      // drums and bass after the intro, out for the breakdown at bars 28 to 31
      if (groove) {
        if (piece.kick.includes(s)) kick(t);
        if (piece.clap.includes(s)) clap(t);
        if (piece.hat && s % piece.hat === 0 && !(piece.openHat || []).includes(s)) hat(t, false);
        if ((piece.openHat || []).includes(s)) hat(t, true);
        if (piece.bass.includes(s)) {
          // an 808-style sub held to the next hit, with a little drop in pitch at the front
          const nx = piece.bass.find(b => b > s), len = ((nx === undefined ? 16 + piece.bass[0] : nx) - s) * sd * 0.95;
          sub(t, hz(((c[0] + 5) % 12) - 5 - 12), Math.min(len, sd * 6));
        }
        noise(t, 0.03, s % 4 === 2 ? 0.05 : 0.028, 'bandpass', 7500, 1.2, dry);   // a shaker on every sixteenth: the bright top of the drop
      }
      if (full) {
        if (piece.madal.D.includes(s)) dhin(t);
        if (piece.madal.T.includes(s)) ta(t);
      }
      // two-bar builds into each drop (bars 2-3 and 30-31): a long rising sweep and a
      // clap roll going from quarters to eighths to sixteenths; one-bar fills at 27 and 35
      const b1 = cyc === 2 || cyc === 30, b2 = cyc === 3 || cyc === 31, f1 = cyc === 27 || cyc === 35;
      if (b1 && s === 0) riser(t, 32 * sd);
      if (f1 && s === 0) riser(t, 16 * sd);
      if (b1 && s % 4 === 0) roll(t, 0.1 + s / 60);
      if (b2 && (s % 2 === 0 || s >= 8)) roll(t, 0.35 + s / 24);
      if (f1 && s >= 8 && (s >= 12 || s % 2 === 0)) roll(t, (s - 7) / 9);
      if ((b2 || f1) && s >= 8 && s % 2 === 0) (s % 4 ? ta : dhin)(t);
      if (s === 0 && (cyc === 4 || cyc === 12 || cyc === 20 || cyc === 32)) crash(t);
      if (piece.ambient && s === 0 && bar % 2 === 0) bigDrum(t);
      // the melody after the intro, the second time an octave up on the flute pieces; half of it again over the breakdown
      if (cyc >= 4 && cyc < 32) {
        const ms = ((cyc - 4) % 8) * 16 + s, up = cyc >= 12 && cyc < 20 && piece.lead === 'flute' && !piece.ambient ? 12 : 0;
        for (const n of mel) if (n.at === ms) lead(piece.lead, t, hz(n.semi + 12 * piece.leadOct + up), n.len * sd * 0.98, piece.lead === 'flute' ? 0.16 : 0.12);
      }
      step++; nextT += sd;
    }
  }

  return {
    // id: the road to play, or null for silence; vol 0..1
    want(id, vol) {
      if (id !== curId) {
        curId = id; stopDrone(); piece = id ? PIECES[id] || null : null;
        if (piece) {
          mel = parseMelody(piece.melody); step = 0; nextT = ac.currentTime + 0.15;
          if (piece.ambient) startDrone(piece);
          if (!timer) timer = setInterval(schedule, 80);
        } else if (timer) { clearInterval(timer); timer = 0; }
      }
      const target = piece ? vol * 0.28 : 0;   // under the engine and the effects
      if (Math.abs(target - level) > 0.001) { level = target; master.gain.setTargetAtTime(target, ac.currentTime, 0.6); }
    },
  };
}
