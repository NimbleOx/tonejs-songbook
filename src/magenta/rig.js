// The Magenta page's instruments, built for a style from its `sound`: a drum
// kit, a bass, an instrument for the hook, one for the chords, and a noise
// riser and impact for builds and drops. Synthesized with Tone.js, or played
// from recorded samples (samples.js) where a style names them. Built once, in
// whatever Tone context is current (the live one, or an offline one for
// measuring the mix). `set()` moves the filters and levels the arrangement asks for.
import * as Tone from "tone";
import { collector } from "../lib/music.js";

const midi = (n) => Tone.Frequency(n, "midi").toFrequency();
// 0-1 to a frequency between lo and hi, evenly by ear (exponentially)
const sweep = ([lo, hi], x) => lo * (hi / lo) ** Math.min(1, Math.max(0, x));

export const PART_BUSES = ["drums", "bass", "hook", "chords"];

/**
 * @param samples the style's sample sets, from loadStyleSamples()
 * @param mutedParts the parts to build muted (silent from the start, with no fade)
 */
export function createRig(style, samples = {}, mutedParts = new Set()) {
  const sound = style.sound;
  const { add, dispose } = collector();
  const started = (node) => add(node).start();

  // ── Buses: one per part, each with a level the arrangement moves and a mute ──
  // (a style's colour filter) → fade (the song's ending) → a trim that keeps
  // peaks under -1.5 dBFS
  const master = add(new Tone.Filter(28, "highpass"));
  const fade = add(new Tone.Gain(1));
  const trim = add(new Tone.Gain(sound.master?.trim ?? 0.8));
  const color = sound.master?.lowpass ? add(new Tone.Filter({ type: "lowpass", frequency: sound.master.lowpass, rolloff: -12 })) : null;
  master.chain(...[color, fade, trim].filter(Boolean), Tone.getDestination());

  // A room and an echo, darkened so they don't hiss
  const room = add(new Tone.Freeverb({ roomSize: sound.room.size, dampening: sound.room.dampening, wet: 1 }));
  room.chain(add(new Tone.Filter(4200, "lowpass")), add(new Tone.Gain(sound.room.level)), master);

  const bus = {};
  const level = {};
  const mute = {};
  // Each part reaches the room through its own gain, which mutes with the part
  // (its sends are taken before its level, so they'd go on sounding otherwise)
  const roomIn = {};
  for (const part of [...PART_BUSES, "fx"]) {
    const on = mutedParts.has(part) ? 0 : 1;
    level[part] = add(new Tone.Gain(1));
    mute[part] = add(new Tone.Gain(on));
    bus[part] = level[part];
    level[part].chain(mute[part], master);
    roomIn[part] = add(new Tone.Gain(on));
    roomIn[part].connect(room);
  }
  const echo = add(new Tone.FeedbackDelay({ delayTime: sound.echo.time, feedback: sound.echo.feedback, wet: 1 }));
  echo.chain(add(new Tone.Filter(2200, "lowpass")), add(new Tone.Gain(0.3)), bus.hook);
  const send = (node, to, amount) => {
    const gain = add(new Tone.Gain(amount));
    node.connect(gain).connect(to);
    return gain;
  };

  // ── Drums, through one filter the arrangement can close ("muffled") ──
  const drumTone = add(new Tone.Filter({ type: "lowpass", frequency: 16000, Q: 0.5 }));
  drumTone.connect(bus.drums);
  const drums = drumTone;

  const k = sound.kick;
  const kick = add(new Tone.MembraneSynth({
    pitchDecay: k.pitchDecay, octaves: k.octaves, oscillator: { type: "sine" },
    envelope: { attack: 0.001, decay: k.decay, sustain: 0, release: 0.06 }, volume: k.volume,
  }).connect(drums));

  // A clap is a few quick bursts of noise, then a tail: one noise source,
  // started once, through a gain drawn for each hit.
  const clapNoise = started(new Tone.Noise("pink"));
  const clapGain = add(new Tone.Gain(0));
  const clapOut = add(new Tone.Gain(sound.clap ?? 0.55));
  clapNoise.chain(
    clapGain,
    add(new Tone.Filter({ type: "bandpass", frequency: 1300, Q: 0.9 })),
    add(new Tone.Filter(5000, "lowpass")),
    clapOut,
    drums,
  );
  send(clapOut, roomIn.drums, 0.35);

  // The snare: noise, with a short pitched body for styles that play it on 2
  // and 4. Synthwave's goes through a gated reverb: a big room cut short.
  const sn = sound.snare;
  const snare = add(new Tone.NoiseSynth({
    noise: { type: "white" }, envelope: { attack: 0.001, decay: sn.decay, sustain: 0, release: 0.03 }, volume: sn.volume,
  }));
  const snareOut = add(new Tone.Gain(1));
  snare.chain(add(new Tone.Filter(900, "highpass")), add(new Tone.Filter(sn.lowpass ?? 5200, "lowpass")), snareOut, drums);
  const snareBody = sn.body
    ? add(new Tone.MembraneSynth({
      pitchDecay: 0.015, octaves: 1.5, envelope: { attack: 0.001, decay: 0.09, sustain: 0, release: 0.02 }, volume: sn.volume + 1,
    }).connect(snareOut))
    : null;
  send(snareOut, roomIn.drums, 0.3);
  let gate = null;
  if (sn.gated) {
    const big = add(new Tone.Freeverb({ roomSize: 0.93, dampening: 3200, wet: 1 }));
    gate = add(new Tone.Gain(0));
    send(snareOut, big, 0.12);
    big.chain(add(new Tone.Filter(4500, "lowpass")), gate, drums);
  }

  const rim = add(new Tone.MembraneSynth({
    pitchDecay: 0.006, octaves: 1.5,
    envelope: { attack: 0.001, decay: 0.05, sustain: 0, release: 0.02 }, volume: sound.rim ?? -20,
  }));
  rim.chain(add(new Tone.Filter(500, "highpass")), drums);

  const h = sound.hats;
  const hatFilters = () => [add(new Tone.Filter(4000, "highpass")), add(new Tone.Filter(h.lowpass ?? 7000, "lowpass"))];
  const closed = add(new Tone.NoiseSynth({
    noise: { type: "white" }, envelope: { attack: 0.001, decay: h.closedDecay ?? 0.032, sustain: 0, release: 0.012 }, volume: h.closed,
  }));
  closed.chain(...hatFilters(), drums);
  const open = add(new Tone.NoiseSynth({
    noise: { type: "white" }, envelope: { attack: 0.002, decay: 0.16, sustain: 0, release: 0.05 }, volume: h.open,
  }));
  open.chain(...hatFilters(), drums);

  const t = sound.tom;
  const tom = add(new Tone.MembraneSynth({
    pitchDecay: 0.05, octaves: t.octaves,
    envelope: { attack: 0.002, decay: t.decay, sustain: 0, release: 0.05 }, volume: t.volume,
  }).connect(drums));
  send(tom, roomIn.drums, t.room ?? 0.4);

  // The ride: a short wash of noise, or (for jazz, where it keeps time) a
  // metallic ping with a long, soft tail
  const rideSpec = typeof sound.ride === "number" ? { volume: sound.ride } : sound.ride;
  let ride;
  if (rideSpec.metal) {
    ride = add(new Tone.MetalSynth({
      frequency: 320, harmonicity: 5.1, modulationIndex: 16, resonance: 3200, octaves: 1.2,
      envelope: { attack: 0.001, decay: 1.6, release: 0.4 }, volume: rideSpec.volume,
    }));
    ride.chain(add(new Tone.Filter(5500, "lowpass")), drums);
    send(ride, roomIn.drums, 0.25);
  } else {
    ride = add(new Tone.NoiseSynth({
      noise: { type: "white" }, envelope: { attack: 0.002, decay: 0.38, sustain: 0, release: 0.1 }, volume: rideSpec.volume,
    }));
    ride.chain(add(new Tone.Filter({ type: "bandpass", frequency: 6000, Q: 1.2 })), add(new Tone.Filter(8000, "lowpass")), drums);
  }

  // A kit of recorded drums, for the styles that have one: they play the
  // kick, snare, hats and toms, and the synthesized drums play the rest
  // A recorded kit plays the drums it has a level for; the synths play the
  // rest. A recorded snare goes through the synth snare's effects (the gate).
  const kitOuts = { default: drums, ...(gate ? { snare: snareOut } : {}) };
  const kit = sound.kit ? makeKit(sound.kit, samples, add, kitOuts, roomIn.drums) : null;

  // The hit on a drop's downbeat: a dark wash of noise into the room (in rock, a crash)
  const im = { noise: "pink", decay: 1.4, volume: -22, lowpass: 3800, ...sound.impact };
  const impact = add(new Tone.NoiseSynth({
    noise: { type: im.noise }, envelope: { attack: 0.003, decay: im.decay, sustain: 0, release: 0.3 }, volume: im.volume,
  }));
  const impactOut = add(new Tone.Filter(im.lowpass, "lowpass"));
  impact.chain(impactOut, bus.fx);
  send(impactOut, roomIn.fx, 0.6);

  // ── Bass, through a filter the arrangement opens, ducked under the kick ──
  const bassDuck = add(new Tone.Gain(1));
  const bassTone = add(new Tone.Filter({ type: "lowpass", frequency: sound.bass.range[1], Q: 0.6 }));
  bassTone.chain(add(new Tone.Volume(sound.bass.volume ?? 0)), bassDuck, bus.bass);
  const bass = sound.bass.samples ? sampledBass(sound.bass, samples, add, bassTone) : makeBass(sound.bass.type, add, started, bassTone);
  const duckTo = sound.bass.duck ?? 0.4;

  // ── Hook ──
  const hookTone = add(new Tone.Filter({ type: "lowpass", frequency: sound.hook.range[1], Q: 0.8 }));
  const hookPan = add(new Tone.Panner(0.12));
  hookTone.chain(hookPan, bus.hook);
  const hook = sound.hook.samples ? sampled(sound.hook, samples, add, hookTone, 0.8) : makeHook(sound.hook, add, started, hookTone);
  const hookEcho = send(hookPan, echo, 0.45 * sound.hook.echo);
  send(hookPan, roomIn.hook, sound.hook.room);

  // ── Chords ──
  const chordTone = add(new Tone.Filter({ type: "lowpass", frequency: sound.chords.range[1], Q: 0.5 }));
  chordTone.connect(bus.chords);
  const chords = sound.chords.samples ? sampled(sound.chords, samples, add, chordTone, 1.2) : makeChords(sound.chords, add, started, chordTone);
  send(chordTone, roomIn.chords, sound.chords.room);

  // ── Riser: white noise through a bandpass that climbs (stopping at 3.5 kHz) ──
  const riserNoise = started(new Tone.Noise("white"));
  const riserTone = add(new Tone.Filter({ type: "bandpass", frequency: 300, Q: 1.1 }));
  const riserLevel = add(new Tone.Gain(0));
  riserNoise.chain(riserTone, add(new Tone.Filter(3800, "lowpass")), riserLevel, bus.fx);
  send(riserLevel, roomIn.fx, 0.5);

  // Roots for the toms, set by the key
  let tomRoot = 45;

  return {
    dispose,

    setKey(bassRoot) {
      tomRoot = bassRoot + t.above;
    },

    drum(voice, time, velocity, pitch = 1) {
      if (voice === "kick") {
        // Duck the bass under the kick so their peaks don't pile up
        bassDuck.gain.cancelAndHoldAtTime(time);
        bassDuck.gain.linearRampToValueAtTime(duckTo, time + 0.008);
        bassDuck.gain.linearRampToValueAtTime(1, time + 0.11);
      }
      if (kit?.plays(voice)) kit.play(voice, time, velocity, pitch);
      else if (voice === "kick") kick.triggerAttackRelease(k.note, 0.2, time, velocity);
      else if (voice === "clap") {
        const g = clapGain.gain;
        g.cancelAndHoldAtTime(time);
        for (const offset of [0, 0.011, 0.022]) {
          g.linearRampToValueAtTime(velocity, time + offset + 0.001);
          g.linearRampToValueAtTime(velocity * 0.25, time + offset + 0.009);
        }
        g.linearRampToValueAtTime(velocity * 0.7, time + 0.034);
        g.exponentialRampToValueAtTime(0.001, time + 0.2);
        g.linearRampToValueAtTime(0, time + 0.21);
      } else if (voice === "snare") {
        snare.triggerAttackRelease(0.05, time, velocity);
        snareBody?.triggerAttackRelease("E3", 0.05, time, velocity);
      } else if (voice === "rim") rim.triggerAttackRelease("E5", 0.03, time, velocity);
      else if (voice === "closed") closed.triggerAttackRelease(0.02, time, velocity);
      else if (voice === "open") open.triggerAttackRelease(0.08, time, velocity);
      else if (voice === "tom") tom.triggerAttackRelease(midi(tomRoot + [0, 7, 12][pitch]), 0.12, time, velocity);
      else if (voice === "ride" && rideSpec.metal) ride.triggerAttackRelease(320, 0.3, time, velocity);
      else if (voice === "ride") ride.triggerAttackRelease(0.1, time, velocity);
      else if (voice === "impact") impact.triggerAttackRelease(0.5, time, velocity);
      if (voice === "snare" && gate && velocity > 0.6) {
        // Open the gate for a moment, then shut it: the eighties snare
        gate.gain.cancelAndHoldAtTime(time);
        gate.gain.setValueAtTime(0.7 * velocity, time);
        gate.gain.setValueAtTime(0.7 * velocity, time + 0.22);
        gate.gain.linearRampToValueAtTime(0, time + 0.25);
      }
    },

    bass(pitch, duration, time, velocity) {
      bass.play(midi(pitch), duration, time, velocity);
    },

    hook(pitch, duration, time, velocity) {
      hook.triggerAttackRelease(midi(pitch), duration, time, velocity);
    },

    chord(pitches, duration, time, velocity) {
      // A piano chord is strummed, low to high, a few milliseconds apart
      const strum = sound.chords.strum ?? 0;
      if (strum) pitches.forEach((p, i) => chords.triggerAttackRelease(midi(p), duration, time + i * strum, velocity));
      else chords.triggerAttackRelease(pitches.map(midi), duration, time, velocity);
    },

    /** Glide the filters and levels to where the arrangement wants them. */
    set(mix, time, glide) {
      const to = (param, value) => param.linearRampTo(value, glide, time);
      to(drumTone.frequency, sweep([220, 16000], mix.drums.tone));
      to(bassTone.frequency, sweep(sound.bass.range, mix.bass.tone));
      to(level.bass.gain, mix.bass.level);
      to(hookTone.frequency, sweep(sound.hook.range, mix.hook.tone));
      to(level.hook.gain, mix.hook.level);
      to(hookEcho.gain, mix.hook.echo * sound.hook.echo);
      to(chordTone.frequency, sweep(sound.chords.range, mix.chords.tone));
      to(level.chords.gain, mix.chords.level);
      to(riserTone.frequency, sweep([300, 3500], mix.riser));
      to(riserLevel.gain, mix.gap ? 0 : 0.22 * mix.riser ** 1.5);
      to(fade.gain, mix.fade);
    },

    mute(part, muted, time = Tone.now()) {
      for (const gain of [mute[part].gain, roomIn[part].gain]) {
        gain.cancelScheduledValues(time);
        gain.setTargetAtTime(muted ? 0 : 1, time, 0.02);
      }
    },

    /** Let go of everything that's sounding (for stopping and jumping). */
    silence(time = Tone.now()) {
      bass.release(time);
      hook.releaseAll(time);
      chords.releaseAll(time);
      riserLevel.gain.cancelScheduledValues(time);
      riserLevel.gain.setValueAtTime(0, time);
    },

    /** Fade out in a few milliseconds, echoes and all, then dispose (for a fresh rig). */
    retire() {
      trim.gain.cancelScheduledValues(Tone.now());
      trim.gain.rampTo(0, 0.03);
      setTimeout(dispose, 500);
    },
  };
}

// ── Basses ──────────────────────────────────────────────────

function makeBass(type, add, started, out) {
  const mono = (options) => add(new Tone.MonoSynth(options));
  const single = (synth, chain = [out]) => {
    synth.chain(...chain);
    return {
      play: (f, d, t, v) => synth.triggerAttackRelease(f, d, t, v),
      release: (t) => synth.triggerRelease(t),
    };
  };
  if (type === "acid") {
    // Techno: a saw through a closing filter, with a little grit
    return single(
      mono({
        oscillator: { type: "sawtooth" },
        filter: { type: "lowpass", Q: 1, rolloff: -24 },
        filterEnvelope: { attack: 0.002, decay: 0.16, sustain: 0.15, release: 0.1, baseFrequency: 110, octaves: 3.2 },
        envelope: { attack: 0.003, decay: 0.2, sustain: 0.55, release: 0.07 },
        volume: -9,
      }),
      [add(new Tone.Distortion({ distortion: 0.2, oversample: "4x", wet: 0.5 })), out],
    );
  }
  if (type === "round") {
    // House: a square softened by its filter, round and warm
    return single(mono({
      oscillator: { type: "square" },
      filter: { type: "lowpass", Q: 1.2, rolloff: -24 },
      filterEnvelope: { attack: 0.004, decay: 0.22, sustain: 0.35, release: 0.15, baseFrequency: 130, octaves: 2.4 },
      envelope: { attack: 0.004, decay: 0.3, sustain: 0.7, release: 0.1 },
      volume: -12,
    }));
  }
  if (type === "reese") {
    // Drum & bass: three detuned saws, filtered and slowly moving, over a sine sub
    const reese = mono({
      oscillator: { type: "fatsawtooth", count: 3, spread: 26 },
      filter: { type: "lowpass", Q: 1.2, rolloff: -24 },
      filterEnvelope: { attack: 0.04, decay: 0.5, sustain: 0.6, release: 0.3, baseFrequency: 110, octaves: 2.2 },
      envelope: { attack: 0.01, decay: 0.3, sustain: 0.85, release: 0.2 },
      volume: -17,
    });
    const movement = started(new Tone.AutoFilter({ frequency: 0.22, baseFrequency: 260, octaves: 1.6, depth: 0.7, filter: { type: "lowpass", rolloff: -12, Q: 1 } }));
    reese.chain(movement, add(new Tone.Distortion({ distortion: 0.25, oversample: "4x", wet: 0.35 })), out);
    const sub = mono({
      oscillator: { type: "sine" },
      filter: { type: "lowpass", frequency: 300, rolloff: -12 },
      filterEnvelope: { baseFrequency: 300, octaves: 0 },
      envelope: { attack: 0.006, decay: 0.2, sustain: 0.95, release: 0.15 },
      volume: -9,
    });
    sub.connect(out);
    return {
      play(f, d, t, v) {
        reese.triggerAttackRelease(f, d, t, v);
        sub.triggerAttackRelease(f, d, t, v);
      },
      release(t) {
        reese.triggerRelease(t);
        sub.triggerRelease(t);
      },
    };
  }
  if (type === "sub") {
    // Lo-fi: a soft, plucked triangle, like a muted upright
    return single(mono({
      oscillator: { type: "triangle" },
      filter: { type: "lowpass", Q: 0.5, rolloff: -12 },
      filterEnvelope: { attack: 0.005, decay: 0.3, sustain: 0.4, release: 0.3, baseFrequency: 170, octaves: 1.6 },
      envelope: { attack: 0.01, decay: 0.55, sustain: 0.45, release: 0.25 },
      volume: -5,
    }));
  }
  // "pulse", synthwave: short plucked saw eighths
  return single(mono({
    oscillator: { type: "sawtooth" },
    filter: { type: "lowpass", Q: 1.8, rolloff: -24 },
    filterEnvelope: { attack: 0.002, decay: 0.14, sustain: 0.2, release: 0.08, baseFrequency: 120, octaves: 2.8 },
    envelope: { attack: 0.003, decay: 0.15, sustain: 0.5, release: 0.06 },
    volume: -11,
  }));
}

// ── Hooks ───────────────────────────────────────────────────

const poly = (add, voice, options, maxPolyphony = 16) =>
  // Voices are held from when a note is scheduled, and the page schedules 0.3 s ahead
  add(new Tone.PolySynth({ voice, maxPolyphony, options }));

function makeHook({ type, volume }, add, started, out) {
  if (type === "bell") {
    // Drum & bass: FM bells, long and clear
    const bell = poly(add, Tone.FMSynth, {
      harmonicity: 3.01,
      modulationIndex: 3.5,
      oscillator: { type: "sine" },
      envelope: { attack: 0.002, decay: 1.1, sustain: 0, release: 0.9 },
      modulation: { type: "sine" },
      modulationEnvelope: { attack: 0.002, decay: 0.35, sustain: 0, release: 0.3 },
      volume,
    });
    bell.connect(out);
    return bell;
  }
  if (type === "mallet") {
    // Lo-fi: a vibraphone, FM with a gentle tremolo
    const mallet = poly(add, Tone.FMSynth, {
      harmonicity: 4,
      modulationIndex: 1.4,
      oscillator: { type: "sine" },
      envelope: { attack: 0.003, decay: 1.3, sustain: 0, release: 0.8 },
      modulation: { type: "sine" },
      modulationEnvelope: { attack: 0.002, decay: 0.22, sustain: 0, release: 0.2 },
      volume,
    });
    mallet.chain(started(new Tone.Tremolo({ frequency: 4.2, depth: 0.3, spread: 0 })), out);
    return mallet;
  }
  if (type === "lead") {
    // Synthwave: detuned saws with vibrato
    const lead = poly(add, Tone.Synth, {
      oscillator: { type: "fatsawtooth", count: 3, spread: 16 },
      envelope: { attack: 0.02, decay: 0.3, sustain: 0.7, release: 0.3 },
      volume,
    });
    lead.chain(add(new Tone.Vibrato({ frequency: 5.5, depth: 0.08 })), out);
    return lead;
  }
  // "pluck", techno: a plucked saw
  const pluck = poly(add, Tone.Synth, {
    oscillator: { type: "sawtooth" },
    envelope: { attack: 0.003, decay: 0.18, sustain: 0, release: 0.12 },
    volume,
  });
  pluck.connect(out);
  return pluck;
}

// ── Chords ──────────────────────────────────────────────────

function makeChords({ type, volume }, add, started, out) {
  if (type === "stab") {
    // House: short, slightly detuned saw stabs
    const stab = poly(add, Tone.Synth, {
      oscillator: { type: "fatsawtooth", count: 2, spread: 14 },
      envelope: { attack: 0.004, decay: 0.26, sustain: 0.15, release: 0.22 },
      volume,
    }, 32);
    stab.connect(out);
    return stab;
  }
  if (type === "lush") {
    // Synthwave: wide detuned saws, slow to swell, through a chorus
    const lush = poly(add, Tone.Synth, {
      oscillator: { type: "fatsawtooth", count: 3, spread: 28 },
      envelope: { attack: 0.5, decay: 0.6, sustain: 0.8, release: 1.8 },
      volume,
    }, 24);
    lush.chain(started(new Tone.Chorus({ frequency: 0.8, delayTime: 3.5, depth: 0.6, wet: 0.6 })), out);
    return lush;
  }
  // "pad", techno and drum & bass: soft detuned saws, slow to swell, mostly room
  const pad = poly(add, Tone.Synth, {
    oscillator: { type: "fatsawtooth", spread: 22 },
    envelope: { attack: 0.9, decay: 0.6, sustain: 0.75, release: 2.4 },
    volume,
  }, 24); // four- and five-note chords with a long release
  pad.connect(out);
  return pad;
}

// ── Recorded instruments ────────────────────────────────────

// A sampled instrument for the hook or the chords. `drive` overdrives it (the
// rock guitars), through a speaker-like low-pass; `double` plays it twice, left
// and right a moment apart, as a guitarist double-tracks a part.
function sampled(spec, samples, add, out, release) {
  const sampler = add(new Tone.Sampler({ urls: samples[spec.samples], release, volume: spec.volume }));
  let last = sampler;
  if (spec.drive) {
    const drive = add(new Tone.Distortion({ distortion: spec.drive, oversample: "4x" }));
    const cabinet = add(new Tone.Filter({ type: "lowpass", frequency: spec.cabinet ?? 4200, rolloff: -24 }));
    last.chain(add(new Tone.Filter(110, "highpass")), drive, cabinet);
    last = cabinet;
  }
  if (spec.double) {
    const left = add(new Tone.Panner(-0.55));
    const right = add(new Tone.Panner(0.55));
    last.chain(left, out);
    last.chain(add(new Tone.Delay(0.017)), right, out);
  } else {
    last.connect(out);
  }
  return sampler;
}

function sampledBass(spec, samples, add, out) {
  const sampler = add(new Tone.Sampler({ urls: samples[spec.samples], release: 0.12, volume: spec.sampleVolume ?? 0 }));
  sampler.connect(out);
  return {
    play: (f, d, t, v) => sampler.triggerAttackRelease(f, d, t, v),
    release: (t) => sampler.releaseAll(t),
  };
}

// The kit's drums, each a sampler at its own level (dB), the toms three pitches.
// The open hat is the whole hi-hat sample; the closed one is the same sample cut
// short, for a drum machine's single hi-hat (a kit's `closedLength`, seconds).
const KIT_FILES = { kick: ["kick"], snare: ["snare"], closed: ["hihat"], open: ["hihat"], tom: ["tom3", "tom2", "tom1"] };

function makeKit(kit, samples, add, outs, room) {
  const voices = {};
  for (const [voice, files] of Object.entries(KIT_FILES)) {
    if (kit[voice] === undefined) continue;
    // A drum can come from another set (house's congas, from the bongos)
    const buffers = samples[kit.from?.[voice] ?? kit.samples];
    const urls = Object.fromEntries(files.map((file, i) => [Tone.Frequency(60 + i, "midi").toNote(), buffers[file]]));
    const short = voice === "closed" ? kit.closedLength : 0;
    const sampler = add(new Tone.Sampler({ urls, release: short ? 0.02 : 1, volume: kit[voice] }));
    // Filters, where the kit asks: a high-pass to clear a kick's bleed out of a
    // hat or snare cut from a loop, a low-pass to soften a bright hat
    const filters = [
      kit.highpass?.[voice] && add(new Tone.Filter(kit.highpass[voice], "highpass")),
      kit.lowpass?.[voice] && add(new Tone.Filter(kit.lowpass[voice], "lowpass")),
    ].filter(Boolean);
    sampler.chain(...filters, outs[voice] ?? outs.default);
    voices[voice] = { sampler, out: filters.at(-1) ?? sampler, short };
  }
  // A little room on the snare and toms (a snare sent through the synth
  // snare's effects gets that one's room)
  for (const voice of ["snare", "tom"]) {
    if (!voices[voice] || outs[voice]) continue;
    const gain = add(new Tone.Gain(kit.room ?? 0.3));
    voices[voice].out.connect(gain);
    gain.connect(room);
  }
  return {
    plays: (voice) => voice in voices,
    play(voice, time, velocity, pitch = 0) {
      const { sampler, short } = voices[voice];
      const note = Tone.Frequency(60 + (voice === "tom" ? pitch : 0), "midi").toFrequency();
      if (short) sampler.triggerAttackRelease(note, short, time, velocity);
      else sampler.triggerAttack(note, time, velocity);
    },
  };
}
