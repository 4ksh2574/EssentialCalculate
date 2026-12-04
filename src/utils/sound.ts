import { SoundProfile } from '../types/calculator';

let audioCtx: AudioContext | null = null;
let typewriterBuffer: AudioBuffer | null = null;
let noteIndex = 0;

// Pentatonic / upbeat melodic scale for POP profile ("Bubbly pops that play a melody as you type")
const POP_NOTES = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 880.0, 783.99, 659.25, 587.33];
const MELLOW_NOTES = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25];

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function getTypewriterBuffer(ctx: AudioContext): AudioBuffer {
  if (typewriterBuffer && typewriterBuffer.sampleRate === ctx.sampleRate) {
    return typewriterBuffer;
  }
  const bufferSize = Math.floor(ctx.sampleRate * 0.025);
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.18));
  }
  typewriterBuffer = buffer;
  return buffer;
}

export type SoundKind = 'digit' | 'operator' | 'equals' | 'clear' | 'toggle';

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

  if (profile === 'typewriter') {
    // Crisp mechanical keystroke: short cached noise click + subtle resonant thock
    const noise = ctx.createBufferSource();
    noise.buffer = getTypewriterBuffer(ctx);

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(kind === 'equals' ? 1600 : kind === 'clear' ? 950 : 2200, now);
    filter.Q.value = 1.6;

    const g = ctx.createGain();
    g.gain.setValueAtTime(gainLevel * 1.4, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.025);

    noise.connect(filter);
    filter.connect(g);
    g.connect(ctx.destination);
    noise.start(now);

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

  if (profile === 'mellow') {
    // Soft warm marimba tones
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

  // POP profile: bubbly pitch-bent pops + cheerful chord on equals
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

export function triggerHaptic(enabled: boolean, intensity: number): void {
  if (!enabled || intensity <= 0) return;
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    const ms = Math.max(4, Math.round((intensity / 100) * 18));
    try {
      navigator.vibrate(ms);
    } catch {
      // Ignore on unsupported contexts
    }
  }
}
