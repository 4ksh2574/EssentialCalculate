import { SoundProfile } from '../types/calculator';

let audioCtx: AudioContext | null = null;
let cachedNoiseBuffer: AudioBuffer | null = null;
let noteIndex = 0;

// Pentatonic / upbeat melodic scale for POP profile ("Bubbly pops that play a melody as you type")
const POP_NOTES = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 880.0, 783.99, 659.25, 587.33];
const MELLOW_NOTES = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25];
const RECKONING_SCALE = [146.83, 155.56, 174.61, 220.0, 233.08, 293.66];
const MIRAGE_SCALE = [220.0, 233.08, 277.18, 293.66, 329.63, 440.0];
const VICE6_NOTES = [293.66, 349.23, 440.0, 523.25, 659.25, 587.33];
const CHROME_NOTES = [880.0, 987.77, 1174.66, 1318.51, 1479.98];
const GLASS_NOTES = [1046.5, 1174.66, 1318.51, 1567.98, 1760.0];
const WOOD_NOTES = [329.63, 392.0, 440.0, 523.25, 587.33];

export const SOUND_PROFILE_LABELS: Record<SoundProfile, string> = {
  pop: 'POP',
  mellow: 'MELLOW',
  typewriter: 'TYPEWRITER',
  vice6: 'VICE VI',
  reckoning: 'RECKONING',
  mirage: 'MIRAGE',
  chrome: 'CHROME',
  glass: 'GLASS',
  wood: 'WOOD',
  neon: 'NEON',
  mechanical: 'MECHANICAL',
};

export const SOUND_DESCRIPTIONS: Record<SoundProfile, string> = {
  pop: 'Bubbly pops that play a melody as you type',
  mellow: 'Soft, warm marimba tones',
  typewriter: 'Crisp mechanical keystrokes',
  vice6: '80s Miami analog synth plucks & neon Vice brass chord',
  reckoning: 'Doomsday clockwork escapement ticks & cinematic brass chime',
  mirage: 'Arrakis desert Thumper pulse & shimmering spice chime',
  chrome: 'Cold brushed-steel metallic bell partials',
  glass: 'Delicate crystalline harmonic pings',
  wood: 'Hollow warm rosewood marimba knocks',
  neon: 'Arcade cyber-synth laser blips',
  mechanical: 'Heavy clicky switch bottom-out thock',
};

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (cachedNoiseBuffer && cachedNoiseBuffer.sampleRate === ctx.sampleRate) {
    return cachedNoiseBuffer;
  }
  const bufferSize = Math.floor(ctx.sampleRate * 0.08);
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.25));
  }
  cachedNoiseBuffer = buffer;
  return buffer;
}

export type SoundKind = 'digit' | 'operator' | 'equals' | 'clear' | 'toggle' | 'secret';

export function playCalcSound(
  enabled: boolean,
  volume: number,
  profile: SoundProfile,
  kind: SoundKind = 'digit',
): void {
  if (!enabled || volume <= 0) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const gainLevel = Math.max(0.01, Math.min(1, volume / 100)) * 0.25;
  const now = ctx.currentTime;

  // 0. VICE VI (80s Miami Vice analog Juno-style synthwave keys & brass pad)
  if (profile === 'vice6') {
    if (kind === 'equals' || kind === 'secret') {
      const sub = ctx.createOscillator();
      const subG = ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(kind === 'secret' ? 110 : 98, now);
      sub.frequency.exponentialRampToValueAtTime(55, now + 0.48);
      subG.gain.setValueAtTime(gainLevel * 1.15, now);
      subG.gain.exponentialRampToValueAtTime(0.001, now + 0.52);
      sub.connect(subG);
      subG.connect(ctx.destination);
      sub.start(now);
      sub.stop(now + 0.54);

      const synthVoices =
        kind === 'secret'
          ? [174.61, 220.0, 261.63, 329.63, 392.0]
          : [174.61, 220.0, 261.63, 329.63];
      synthVoices.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const lp = ctx.createBiquadFilter();
        const g = ctx.createGain();
        const t = now + idx * 0.025;
        osc.type = 'sawtooth';
        osc.detune.value = idx % 2 === 0 ? -7 : 7;
        osc.frequency.setValueAtTime(f, t);
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(420, t);
        lp.frequency.linearRampToValueAtTime(2800, t + 0.07);
        lp.frequency.exponentialRampToValueAtTime(680, t + 0.48);
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(gainLevel * 0.34, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.52);
        osc.connect(lp);
        lp.connect(g);
        g.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.54);
      });
      return;
    }

    if (kind === 'clear') {
      // Analog cassette tape-stop synth sweep
      const osc = ctx.createOscillator();
      const lp = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(460, now);
      osc.frequency.exponentialRampToValueAtTime(92, now + 0.16);
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1900, now);
      lp.frequency.exponentialRampToValueAtTime(280, now + 0.16);
      g.gain.setValueAtTime(gainLevel * 0.72, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
      osc.connect(lp);
      lp.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.18);
      return;
    }

    if (kind === 'operator') {
      // 80s LinnDrum-inspired gated rim/snare snap
      const snap = ctx.createBufferSource();
      snap.buffer = getNoiseBuffer(ctx);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(2400, now);
      bp.Q.value = 1.9;
      const sg = ctx.createGain();
      sg.gain.setValueAtTime(gainLevel * 0.95, now);
      sg.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
      snap.connect(bp);
      bp.connect(sg);
      sg.connect(ctx.destination);
      snap.start(now);
      snap.stop(now + 0.06);

      const tone = ctx.createOscillator();
      const tg = ctx.createGain();
      tone.type = 'triangle';
      tone.frequency.setValueAtTime(523.25, now);
      tg.gain.setValueAtTime(gainLevel * 0.45, now);
      tg.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      tone.connect(tg);
      tg.connect(ctx.destination);
      tone.start(now);
      tone.stop(now + 0.09);
      return;
    }

    // Digits & toggles: warm Juno chorus arpeggio pluck
    const freq = kind === 'toggle' ? 783.99 : VICE6_NOTES[noteIndex++ % VICE6_NOTES.length];
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const lp = ctx.createBiquadFilter();
    const g = ctx.createGain();
    osc1.type = 'sawtooth';
    osc2.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, now);
    osc2.frequency.setValueAtTime(freq * 1.005, now);
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(2600, now);
    lp.frequency.exponentialRampToValueAtTime(480, now + 0.095);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(gainLevel * 0.55, now + 0.005);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc1.connect(lp);
    osc2.connect(lp);
    lp.connect(g);
    g.connect(ctx.destination);
    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.12);
    osc2.stop(now + 0.12);
    return;
  }

  // 1. RECKONING (Doomsday film clockwork tick-tock + dark cinematic brass horn & cathedral chime)
  if (profile === 'reckoning') {
    if (kind === 'equals' || kind === 'secret') {
      // Deep sub-bass drop + warm lowpass Doomsday brass chord
      const sub = ctx.createOscillator();
      const subGain = ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(kind === 'secret' ? 88 : 98, now);
      sub.frequency.exponentialRampToValueAtTime(36, now + 0.55);
      subGain.gain.setValueAtTime(gainLevel * 1.45, now);
      subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
      sub.connect(subGain);
      subGain.connect(ctx.destination);
      sub.start(now);
      sub.stop(now + 0.6);

      const brassVoices =
        kind === 'secret' ? [65.41, 65.7, 98.0, 155.56] : [65.41, 65.65, 98.0, 130.81];
      brassVoices.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const lp = ctx.createBiquadFilter();
        const g = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(f, now);
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(220, now);
        lp.frequency.linearRampToValueAtTime(kind === 'secret' ? 920 : 780, now + 0.08);
        lp.frequency.exponentialRampToValueAtTime(190, now + 0.62);
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(gainLevel * (idx < 2 ? 0.42 : 0.28), now + 0.03);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.64);
        osc.connect(lp);
        lp.connect(g);
        g.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.66);
      });
      return;
    }

    if (kind === 'clear') {
      // Quick mechanical ratchet rewind clicks
      [0, 0.028, 0.056].forEach((offset, i) => {
        const t = now + offset;
        const n = ctx.createBufferSource();
        n.buffer = getNoiseBuffer(ctx);
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(2600 - i * 480, t);
        bp.Q.value = 3.5;
        const g = ctx.createGain();
        g.gain.setValueAtTime(gainLevel * 0.9, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.018);
        n.connect(bp);
        bp.connect(g);
        g.connect(ctx.destination);
        n.start(t);
        n.stop(t + 0.022);
      });
      return;
    }

    // Authentic alternating mechanical watch escapement "tick" / "tock"
    const isTock = noteIndex++ % 2 === 1;
    const primaryFreq = kind === 'operator' ? 1950 : isTock ? 2450 : 3150;

    // First impulse: escapement tooth release
    const click = ctx.createBufferSource();
    click.buffer = getNoiseBuffer(ctx);
    const bp1 = ctx.createBiquadFilter();
    bp1.type = 'bandpass';
    bp1.frequency.setValueAtTime(primaryFreq, now);
    bp1.Q.value = 4.2;
    const g1 = ctx.createGain();
    g1.gain.setValueAtTime(gainLevel * 1.4, now);
    g1.gain.exponentialRampToValueAtTime(0.001, now + 0.012);
    click.connect(bp1);
    bp1.connect(g1);
    g1.connect(ctx.destination);
    click.start(now);
    click.stop(now + 0.016);

    // Second micro-impulse 11ms later: balance wheel case resonance
    const caseBody = ctx.createOscillator();
    const cg = ctx.createGain();
    caseBody.type = 'triangle';
    caseBody.frequency.setValueAtTime(kind === 'operator' ? 210 : isTock ? 145 : 175, now + 0.006);
    caseBody.frequency.exponentialRampToValueAtTime(58, now + 0.032);
    cg.gain.setValueAtTime(gainLevel * 0.65, now + 0.006);
    cg.gain.exponentialRampToValueAtTime(0.001, now + 0.036);
    caseBody.connect(cg);
    cg.connect(ctx.destination);
    caseBody.start(now + 0.006);
    caseBody.stop(now + 0.04);
    return;
  }

  // 2. MIRAGE (Desert frame drum + wind shimmer + harmonic chord)
  if (profile === 'mirage') {
    const sand = ctx.createBufferSource();
    sand.buffer = getNoiseBuffer(ctx);
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.setValueAtTime(kind === 'clear' ? 1400 : 2100, now);
    band.Q.value = 1.2;
    const sg = ctx.createGain();
    sg.gain.setValueAtTime(gainLevel * (kind === 'clear' ? 0.9 : 0.35), now);
    sg.gain.exponentialRampToValueAtTime(0.001, now + (kind === 'clear' ? 0.16 : 0.045));
    sand.connect(band);
    band.connect(sg);
    sg.connect(ctx.destination);
    sand.start(now);
    sand.stop(now + 0.18);

    if (kind === 'equals' || kind === 'secret') {
      const notes = [220.0, 277.18, 329.63, 440.0];
      notes.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        const t = now + idx * 0.038;
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(gainLevel * 0.5, t + 0.015);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.34);
      });
      return;
    }

    const drum = ctx.createOscillator();
    const dg = ctx.createGain();
    const note =
      kind === 'operator'
        ? 293.66
        : MIRAGE_SCALE[noteIndex++ % MIRAGE_SCALE.length];
    drum.type = 'sine';
    drum.frequency.setValueAtTime(note * 0.9, now);
    drum.frequency.exponentialRampToValueAtTime(note * 0.48, now + 0.085);
    dg.gain.setValueAtTime(gainLevel * 0.9, now);
    dg.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    drum.connect(dg);
    dg.connect(ctx.destination);
    drum.start(now);
    drum.stop(now + 0.12);
    return;
  }

  // 3. CHROME (Brushed steel harmonic bell)
  if (profile === 'chrome') {
    const base =
      kind === 'equals'
        ? 1174.66
        : kind === 'clear'
          ? 440
          : CHROME_NOTES[noteIndex++ % CHROME_NOTES.length];
    const partials = kind === 'equals' ? [1, 2.0, 2.76] : [1, 2.756];
    partials.forEach((ratio, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(base * ratio, now);
      g.gain.setValueAtTime(gainLevel * (i === 0 ? 0.65 : 0.25), now);
      g.gain.exponentialRampToValueAtTime(0.001, now + (kind === 'equals' ? 0.24 : 0.095));
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.26);
    });
    return;
  }

  // 4. GLASS (Crystalline ping)
  if (profile === 'glass') {
    const freq =
      kind === 'equals'
        ? 1567.98
        : kind === 'clear'
          ? 783.99
          : GLASS_NOTES[noteIndex++ % GLASS_NOTES.length];
    const osc = ctx.createOscillator();
    const shimmer = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    shimmer.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    shimmer.frequency.setValueAtTime(freq * 1.5, now);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(gainLevel * 0.72, now + 0.004);
    g.gain.exponentialRampToValueAtTime(0.001, now + (kind === 'equals' ? 0.28 : 0.14));
    osc.connect(g);
    shimmer.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    shimmer.start(now);
    osc.stop(now + 0.29);
    shimmer.stop(now + 0.29);
    return;
  }

  // 5. WOOD (Warm hollow marimba knock)
  if (profile === 'wood') {
    const freq =
      kind === 'equals'
        ? 587.33
        : kind === 'clear'
          ? 246.94
          : WOOD_NOTES[noteIndex++ % WOOD_NOTES.length];
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq * 1.15, now);
    osc.frequency.exponentialRampToValueAtTime(freq, now + 0.02);
    g.gain.setValueAtTime(gainLevel * 0.95, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + (kind === 'equals' ? 0.16 : 0.075));
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.17);
    return;
  }

  // 6. NEON (Cyberpunk arc synth)
  if (profile === 'neon') {
    if (kind === 'equals') {
      [440, 554.37, 659.25, 880].forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const lp = ctx.createBiquadFilter();
        const g = ctx.createGain();
        const t = now + idx * 0.028;
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(f, t);
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(2400, t);
        lp.frequency.exponentialRampToValueAtTime(520, t + 0.14);
        g.gain.setValueAtTime(gainLevel * 0.45, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
        osc.connect(lp);
        lp.connect(g);
        g.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.16);
      });
      return;
    }
    const osc = ctx.createOscillator();
    const lp = ctx.createBiquadFilter();
    const g = ctx.createGain();
    osc.type = 'square';
    const f = kind === 'operator' ? 740 : kind === 'clear' ? 320 : 620 + (noteIndex++ % 5) * 75;
    osc.frequency.setValueAtTime(f, now);
    osc.frequency.exponentialRampToValueAtTime(kind === 'clear' ? 140 : f * 1.18, now + 0.05);
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1900, now);
    g.gain.setValueAtTime(gainLevel * 0.45, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
    osc.connect(lp);
    lp.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.075);
    return;
  }

  // 7. TYPEWRITER / MECHANICAL (Crisp tactile switch)
  if (profile === 'typewriter' || profile === 'mechanical') {
    const isMech = profile === 'mechanical';
    const noise = ctx.createBufferSource();
    noise.buffer = getNoiseBuffer(ctx);

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(
      kind === 'equals' ? 1600 : kind === 'clear' ? 950 : isMech ? 2650 : 2200,
      now,
    );
    filter.Q.value = isMech ? 2.2 : 1.6;

    const g = ctx.createGain();
    g.gain.setValueAtTime(gainLevel * (isMech ? 1.65 : 1.4), now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.025);

    noise.connect(filter);
    filter.connect(g);
    g.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.028);

    if (isMech) {
      const thock = ctx.createOscillator();
      const tg = ctx.createGain();
      thock.type = 'sine';
      thock.frequency.setValueAtTime(kind === 'equals' ? 220 : 170, now);
      thock.frequency.exponentialRampToValueAtTime(75, now + 0.032);
      tg.gain.setValueAtTime(gainLevel * 0.75, now);
      tg.gain.exponentialRampToValueAtTime(0.001, now + 0.038);
      thock.connect(tg);
      tg.connect(ctx.destination);
      thock.start(now);
      thock.stop(now + 0.042);
    }

    if (kind === 'equals') {
      const bell = ctx.createOscillator();
      const bg = ctx.createGain();
      bell.type = 'triangle';
      bell.frequency.setValueAtTime(1174.66, now);
      bg.gain.setValueAtTime(gainLevel * 0.4, now);
      bg.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      bell.connect(bg);
      bg.connect(ctx.destination);
      bell.start(now);
      bell.stop(now + 0.13);
    }
    return;
  }

  // 8. MELLOW (Soft warm marimba tones)
  if (profile === 'mellow') {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    const freq =
      kind === 'equals'
        ? 523.25
        : kind === 'clear'
          ? 220
          : kind === 'operator'
            ? 392
            : MELLOW_NOTES[noteIndex++ % MELLOW_NOTES.length];
    osc.frequency.setValueAtTime(freq, now);
    if (kind === 'clear') {
      osc.frequency.exponentialRampToValueAtTime(140, now + 0.09);
    }
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(gainLevel * 0.85, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.001, now + (kind === 'equals' ? 0.22 : 0.12));

    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.24);
    return;
  }

  // 9. POP profile (default): bubbly pitch-bent pops + cheerful chord on equals
  if (kind === 'equals') {
    const chord = [523.25, 659.25, 783.99, 1046.5];
    chord.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      const t = now + idx * 0.032;
      osc.frequency.setValueAtTime(f * 0.96, t);
      osc.frequency.exponentialRampToValueAtTime(f, t + 0.025);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(gainLevel * 0.55, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.18);
    });
    return;
  }

  if (kind === 'clear') {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(160, now + 0.11);
    g.gain.setValueAtTime(gainLevel * 0.7, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.13);
    return;
  }

  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = 'sine';
  const baseFreq =
    kind === 'operator'
      ? 440
      : kind === 'toggle'
        ? 680
        : POP_NOTES[noteIndex++ % POP_NOTES.length];
  osc.frequency.setValueAtTime(baseFreq * 0.72, now);
  osc.frequency.exponentialRampToValueAtTime(baseFreq, now + 0.024);

  g.gain.setValueAtTime(0.001, now);
  g.gain.linearRampToValueAtTime(gainLevel * 0.9, now + 0.006);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.075);

  osc.connect(g);
  g.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.085);
}

export function triggerHaptic(enabled: boolean, intensity: number, heavy = false): void {
  if (!enabled || intensity <= 0) return;
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    const ms = Math.max(4, Math.round((intensity / 100) * (heavy ? 28 : 18)));
    try {
      navigator.vibrate(ms);
    } catch {
      // Ignore on unsupported contexts
    }
  }
}
