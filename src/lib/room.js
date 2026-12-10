// A room for the songs: a convolution reverb whose impulse response is made
// here, once per size, and kept. A rebuilt song (Stop, a section jump) has its
// full room at once; Tone.Reverb makes its impulse anew each time, a moment
// after the song starts. The tail is noise that fades and darkens as it goes,
// the way a room's walls soak up the highs first, so it has none of the
// metallic ring of Freeverb's comb filters.
import * as Tone from "tone";

const impulses = new Map();

/**
 * An impulse response for Tone.Convolver. `decay` is how many seconds the tail
 * takes to fall 60 dB; it starts at `bright` Hz and darkens towards `dark` Hz.
 */
export function roomImpulse(decay, { preDelay = 0.012, bright = 7000, dark = 1400 } = {}) {
  const sampleRate = Tone.getContext().sampleRate;
  const key = [decay, preDelay, bright, dark, sampleRate].join();
  if (!impulses.has(key)) impulses.set(key, makeImpulse(decay, preDelay, bright, dark, sampleRate));
  return impulses.get(key);
}

function makeImpulse(decay, preDelay, bright, dark, sampleRate) {
  const start = Math.round(preDelay * sampleRate);
  const length = start + Math.ceil(decay * sampleRate);
  const buffer = new AudioBuffer({ length, numberOfChannels: 2, sampleRate });
  const fadeIn = 0.004 * sampleRate; // no click where the tail begins
  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel);
    let seed = 0x9e3779b9 ^ (channel + 1) * 0x85ebca6b; // the same room every time
    let low = 0;
    for (let i = start; i < length; i++) {
      const t = (i - start) / sampleRate;
      const cutoff = dark + (bright - dark) * Math.exp((-4 * t) / decay);
      const smoothing = 1 - Math.exp((-2 * Math.PI * cutoff) / sampleRate);
      seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5;
      low += smoothing * (((seed >>> 0) / 4294967296) * 2 - 1 - low);
      data[i] = low * 10 ** ((-3 * t) / decay) * Math.min(1, (i - start) / fadeIn);
    }
  }
  return buffer;
}
