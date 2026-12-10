// Instruments and score playback for composed, finite songs. All musical choices
// (voicings, melodies, bass rhythms and section orchestration) live in the scores.
import * as Tone from "tone";
import { collector, everyStep, hit, lineAt, sectionAt, steps } from "./music.js";
import { kit, loadSamples, sampler } from "./samples.js";

const PRESETS = {
  // Recorded (see samples.js). Their filters only follow the sections'
  // brightness; the recordings themselves already have the right tone.
  piano: { samples: "piano", release: .8, cutoff: 9000, ceiling: 10000, volume: 6.5 },
  felt: { samples: "piano", release: .8, cutoff: 2400, ceiling: 3200, volume: 6.5 }, // the same piano, darkened
  strings: { samples: "strings", attack: .45, release: 1.1, cutoff: 5000, ceiling: 7000, volume: -18 },
  guitar: { samples: "guitar-acoustic", release: .25, cutoff: 6000, ceiling: 7000, volume: -2 }, // steel strings
  nylon: { samples: "guitar-nylon", release: .25, cutoff: 6000, ceiling: 7000, volume: -2 },
  marimba: { samples: "marimba", release: .35, cutoff: 6000, ceiling: 7000, volume: 0 },
  vibes: { samples: "vibraphone", release: .8, cutoff: 6000, ceiling: 7000, volume: 0 },
  trumpet: { samples: "trumpet", attack: .01, release: .16, cutoff: 6000, ceiling: 7000, volume: -12.5 },
  horn: { samples: "horn", attack: .02, release: .3, cutoff: 5000, ceiling: 6000, volume: -12.5 },
  clarinet: { samples: "clarinet", attack: .02, release: .22, cutoff: 6000, ceiling: 7000, volume: -2.5 },
  // Synthesized: sounds of their own (mallet, brass and reed are the machine
  // versions of marimba, trumpet and clarinet), or instruments with no free
  // recordings (electric piano, organ)
  mallet: { fm: true, harmonicity: 3, index: 1.1, attack: .002, decay: .9, sustain: 0, release: .35, cutoff: 4600, volume: -3 },
  electric: { fm: true, harmonicity: 2, index: 1.8, attack: .004, decay: 1.6, sustain: .16, release: .7, cutoff: 3800, volume: -5 },
  glass: { fm: true, harmonicity: 2.01, index: 3, attack: .005, decay: 1.8, sustain: .04, release: .8, cutoff: 4300, volume: -5 },
  reed: { wave: "triangle", attack: .035, decay: .15, sustain: .7, release: .22, cutoff: 3200, volume: -17 },
  brass: { wave: "sawtooth", attack: .025, decay: .2, sustain: .5, release: .16, cutoff: 1800, volume: -21 },
  organ: { wave: "custom", partials: [1, .55, .2, .35, 0, .1], attack: .012, decay: .1, sustain: .8, release: .18, cutoff: 2800, volume: -21 },
  analog: { wave: "sawtooth", attack: .008, decay: .24, sustain: .35, release: .2, cutoff: 2600, volume: -21 },
  pluck: { wave: "triangle", attack: .003, decay: .28, sustain: .04, release: .2, cutoff: 3600, volume: -13 },
};

// Recorded drums: with sound.kit, each drum part plays a recording ("kit/hit",
// see samples.js). kit: true takes these; an object changes some of them, e.g.
// { rim: "hand-percussion/conga" }. Without it the drums are synthesized. Either
// way kickVolume, snareVolume, hatVolume, rimVolume and tomVolume set the levels.
const KIT = { kick: "drums/kick", snare: "drums/snare", hat: "drums/hat", rim: "drums/rim", tom: "drums/tom" };
const KIT_VOLUME = { kick: -4, snare: -23, hat: -24, rim: -23, tom: -10 };
const SYNTH_VOLUME = { kick: -13, snare: -16, hat: -25, rim: -23, tom: -19 };
const kitOf = (sound) => (sound.kit ? { ...KIT, ...(sound.kit === true ? {} : sound.kit) } : null);
const up = (note, semitones) => Tone.Frequency(note).transpose(semitones).toNote();
const grid = (text) => text.replace(/[\s|]/g, "");

// Parts that take a preset name, and the preset each plays when the score
// doesn't say. "bass" is optional: without it the bass is the MonoSynth below;
// with it (bass: "piano", say) that preset plays the bass line.
const FALLBACK = { chords: "electric", lead: "reed", accent: "mallet", pad: "strings" };
const presetOf = (sound, part) => PRESETS[sound[part] ?? FALLBACK[part]];

/** Loads the recorded instruments a score's sound uses. */
export function loadArrangement(score) {
  const names = new Set(["chords", "lead", "accent", "pad", "bass"].map((part) => presetOf(score.sound, part)?.samples));
  for (const name of Object.values(kitOf(score.sound) ?? {})) names.add(name.split("/")[0]);
  names.delete(undefined);
  return Promise.all([...names].map(loadSamples));
}

function makeVoice(p, volume) {
  if (p.samples) return sampler(p.samples, { attack: p.attack, release: p.release, volume });
  const synthOptions = {
    oscillator: p.partials ? { type: "custom", partials: p.partials } : { type: p.wave ?? "sine" },
    envelope: { attack: p.attack, decay: p.decay, sustain: p.sustain, release: p.release, decayCurve: "linear" },
    volume,
  };
  if (p.fm) Object.assign(synthOptions, {
    harmonicity: p.harmonicity, modulationIndex: p.index, modulation: { type: "sine" },
    modulationEnvelope: { attack: .002, decay: .2, sustain: .1, release: .2 },
  });
  const synth = new Tone.PolySynth(p.fm ? Tone.FMSynth : Tone.Synth, synthOptions);
  synth.maxPolyphony = 24;
  return synth;
}

function instruments(options) {
  const { add, dispose } = collector();
  const out = add(new Tone.Gain(options.level ?? .85));
  out.connect(add(new Tone.Filter(30, "highpass").toDestination()));
  // Freeverb is ready immediately, including after a section seek.
  const room = add(new Tone.Freeverb({ roomSize: options.room ?? .7, dampening: 3600, wet: 1 }));
  room.chain(add(new Tone.Gain(.24)), out);
  const echo = add(new Tone.FeedbackDelay({ delayTime: options.delay ?? "8n.", feedback: options.feedback ?? .28, wet: 1 }));
  echo.chain(add(new Tone.Filter(2800, "lowpass")), add(new Tone.Gain(.2)), out);
  const send = (node, destination, amount) => node.connect(add(new Tone.Gain(amount).connect(destination)));
  const voices = {};
  for (const [part, pan] of [["chords", -.18], ["lead", .08], ["accent", .32], ["pad", -.08]]) {
    const p = presetOf(options, part);
    const synth = add(makeVoice(p, p.volume + (options[`${part}Volume`] ?? (part === "accent" ? -3 : 0))));
    const filter = add(new Tone.Filter({ frequency: p.cutoff, type: "lowpass", Q: .6, rolloff: -12 }));
    const panner = add(new Tone.Panner(pan));
    synth.chain(filter, panner, out);
    send(panner, room, part === "pad" ? .8 : .4);
    if (part === "chords" && options.chordEcho) send(panner, echo, options.chordEcho);
    if (part === "accent" || part === "lead") send(panner, echo, options.echo ?? .3);
    voices[part] = { synth, filter, cutoff: p.cutoff, ceiling: p.ceiling ?? 5500 };
  }
  const bassGain = add(new Tone.Gain(1).connect(out));
  if (options.bass) {
    // A preset plays the bass line (a piano's left hand, say). Here bassVolume
    // adjusts the preset's volume, like leadVolume does for the lead.
    const p = presetOf(options, "bass");
    const synth = add(makeVoice(p, p.volume + (options.bassVolume ?? 0)));
    const panner = add(new Tone.Panner(-.25));
    synth.chain(add(new Tone.Filter({ frequency: Math.min(p.cutoff, 5500), type: "lowpass", Q: .6, rolloff: -12 })), panner, bassGain);
    send(panner, room, .3);
    voices.bass = { synth };
  } else {
    voices.bass = { synth: add(new Tone.MonoSynth({
      oscillator: { type: options.bassWave ?? "triangle" },
      filter: { type: "lowpass", Q: options.bassResonance ?? .6, rolloff: -24 },
      filterEnvelope: { attack: .005, decay: .15, sustain: .25, release: .12, baseFrequency: 140, octaves: 2, ...options.bassFilterEnvelope },
      envelope: { attack: .008, decay: .22, sustain: .45, release: .14 }, volume: options.bassVolume ?? -15,
    }).connect(bassGain)) };
  }
  const recorded = kitOf(options);
  const level = (part) => options[`${part}Volume`] ?? (recorded ? KIT_VOLUME : SYNTH_VOLUME)[part];
  const drums = {};
  if (recorded) {
    // One kit per part, so each has its own level; the hats stay a little dark
    for (const [part, name] of Object.entries(recorded)) {
      const [kitName, hitName] = name.split("/");
      const drum = add(kit(kitName, { volume: level(part) }));
      if (part === "hat") drum.chain(add(new Tone.Filter({ frequency: 7000, type: "lowpass", rolloff: -12 })), out);
      else drum.connect(out);
      drums[part] = (time, velocity) => drum.play(hitName, time, velocity);
    }
  } else {
    const kick = add(new Tone.MembraneSynth({ pitchDecay: .025, octaves: 5,
      envelope: { attack: .002, decay: .24, sustain: 0, release: .06 }, volume: level("kick"),
    }).connect(out));
    const snare = add(new Tone.NoiseSynth({ noise: { type: "pink" },
      envelope: { attack: .002, decay: .12, sustain: 0, release: .025 }, volume: level("snare"),
    }));
    snare.chain(add(new Tone.Filter(1000, "highpass")), add(new Tone.Filter(5200, "lowpass")), out);
    const hat = add(new Tone.NoiseSynth({ noise: { type: "white" },
      envelope: { attack: .001, decay: .035, sustain: 0, release: .015 }, volume: level("hat"),
    }));
    hat.chain(add(new Tone.Filter(3900, "highpass")), add(new Tone.Filter(6500, "lowpass")), out);
    const rim = add(new Tone.MembraneSynth({ pitchDecay: .006, octaves: 1.5,
      envelope: { attack: .001, decay: .05, sustain: 0, release: .02 }, volume: level("rim"),
    }));
    rim.chain(add(new Tone.Filter(600, "highpass")), out);
    const tom = add(new Tone.MembraneSynth({ pitchDecay: .04, octaves: 2,
      envelope: { attack: .003, decay: .18, sustain: 0, release: .04 }, volume: level("tom"),
    }).connect(out));
    drums.kick = (time, velocity) => kick.triggerAttackRelease("C1", .1, time, velocity);
    drums.snare = (time, velocity) => snare.triggerAttackRelease(.06, time, velocity);
    drums.hat = (time, velocity) => hat.triggerAttackRelease(.02, time, velocity);
    drums.rim = (time, velocity) => rim.triggerAttackRelease("G4", .02, time, velocity);
    drums.tom = (time, velocity) => tom.triggerAttackRelease("G2", .08, time, velocity);
  }
  return {
    add, dispose,
    note(part, notes, length, time, velocity = .65) {
      if (notes && velocity > 0) voices[part].synth.triggerAttackRelease(notes, steps(length), time, Math.min(1, velocity));
    },
    drum(part, time, velocity) {
      drums[part](time, velocity);
      if (part === "kick") {
        bassGain.gain.cancelAndHoldAtTime(time);
        bassGain.gain.linearRampToValueAtTime(.52, time + .006);
        bassGain.gain.linearRampToValueAtTime(1, time + .085);
      }
    },
    mix(section, progress, remaining, time) {
      const brightness = (section.brightness ?? 1) + (section.open ?? 0) * progress;
      for (const part of ["chords", "lead", "pad"]) {
        voices[part].filter.frequency.rampTo(Math.min(voices[part].ceiling, voices[part].cutoff * brightness), steps(1), time);
      }
      out.gain.rampTo((options.level ?? .85) * Math.min(1, Math.max(0, remaining / 2)), steps(1), time);
    },
  };
}

// A score has named harmony/melody sequences, named grooves, and orchestration
// on info.sections. Each line has 16 tokens; '-' sustains and '.' rests. Bass
// grids use r=root, f=fifth, o=octave, n=next root and c=chromatic approach.
export function createArrangement(info, score) {
  const band = instruments(score.sound);
  band.add(everyStep(({ time, bar, step }) => {
    if (bar >= info.length) return;
    const s = sectionAt(info, bar);
    const sequence = score.harmony[s.harmony ?? "A"];
    const chordIndex = s.bar % sequence.length;
    const [root, ...chord] = sequence[chordIndex].split(" ");
    const nextRoot = sequence[(chordIndex + 1) % sequence.length].split(" ")[0];
    const position = bar + step / 16;
    const progress = (s.bar + step / 16) / s.bars;
    band.mix(s, progress, info.length - position, time);
    const groove = score.grooves[s.groove ?? "main"];
    const finish = s.bar === s.bars - 1;
    const fill = s.fill && finish && step >= 12;
    for (const part of ["kick", "snare", "hat", "rim", "tom"]) {
      const pattern = (fill && groove.fill?.[part]) || groove[part];
      if (!pattern || !s.drums) continue;
      const velocity = hit(pattern, (s.bar % 2) * 16 + step);
      if (velocity) band.drum(part, time, velocity * s.drums * (part === "hat" && step % 4 ? .68 : .9));
    }
    // Pitched bass lines give a groove its own melody independent of the chords.
    if (s.bass && groove.bassLine) {
      const line = groove.bassLine[s.bar % groove.bassLine.length];
      const event = lineAt(line, step);
      if (event) band.note("bass", event.note, event.length * .86, time, s.bass);
    } else if (s.bass) {
      const pattern = grid(groove.bass);
      const index = (s.bar * 16 + step) % pattern.length;
      const symbol = pattern[index];
      const note = { r: root, f: up(root, 7), o: up(root, 12), n: nextRoot, c: up(nextRoot, -1) }[symbol];
      if (note) {
        let duration = 1;
        while (index + duration < pattern.length && pattern[index + duration] === "-") duration++;
        band.note("bass", note, duration * .86, time, s.bass);
      }
    }
    const comp = groove.comp;
    if (comp && s.chords) {
      const velocity = hit(comp, s.bar * 16 + step);
      if (velocity) {
        // Rolled attacks leave a little space around the bass and the kick.
        chord.forEach((note, i) => band.note("chords", note, s.chordLength ?? groove.chordLength ?? 3,
          time + i * (score.strum ?? .007), velocity * s.chords));
      }
    }
    if (s.pad && step === 0) band.note("pad", chord, 14.8, time, s.pad);
    const melody = score.melodies[s.melody];
    if (melody) {
      const event = lineAt(melody[s.bar % melody.length], step);
      if (event) {
        const note = s.octave ? up(event.note, s.octave * 12) : event.note;
        const velocity = (s.lead ?? .75) * (step % 4 ? .87 : 1);
        band.note(s.melodyPart ?? "lead", note, event.length * .91, time, velocity);
        if (s.double) band.note("accent", up(note, -12), event.length * .8, time + .012, s.double);
      }
    }
    // An independently composed answering line, when present, takes the place
    // of the arpeggio. Otherwise the arpeggio's period can cross bar lines.
    const answer = score.answers?.[s.answer];
    if (answer) {
      const event = lineAt(answer[s.bar % answer.length], step);
      if (event) band.note("accent", event.note, event.length * .85, time, s.accent ?? .45);
    } else if (s.arp) {
      const pattern = score.arps[s.arp];
      const degree = pattern[(s.bar * 16 + step) % pattern.length];
      if (degree !== null) {
        const note = up(chord[degree % chord.length], 12 * Math.floor(degree / chord.length));
        band.note(s.arpPart ?? "accent", note, score.arpLength ?? 1.6, time, (s.accent ?? .4) * (step % 4 ? .82 : 1));
      }
    }
  }));
  return band.dispose;
}
