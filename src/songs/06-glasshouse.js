// ─────────────────────────────────────────────────────────────
//  Glasshouse: ambient, partly generative, in D Lydian.
//
//  Morning light through a greenhouse full of glass: calm, but always
//  gently changing. No drums. A low drone on D holds everything up,
//  slow pads with long attacks drift between chords, sub swells rise
//  and fall underneath, and glass bells and soft plucks fall like light
//  (or rain) on top. The bells and plucks are generative: a small hash
//  of (bar, step) decides when they play and which chord tone they pick,
//  so the song changes all the time but plays the same way every time.
//  How busy they are follows the density automation lanes, so the
//  texture thins out and thickens like the light coming and going.
//
//  A short motif (A, E, F#, then up to a long G#, the bright "Lydian"
//  note, and falling back through F#, E, C#) surfaces now and then
//  among the bells.
//
//  Form (68 bars at 66 bpm, about 4:07):
//    Dawn        0  drone and air fade in, a dark pad, the first bells,
//                   the sub wakes up, a low hint of the motif at bar 8
//    Bloom      12  a high glass pad and plucks open up; the motif in
//                   full (bar 16), a breath with new colours (bar 20),
//                   the motif's answer (bar 24)
//    Glass Rain 28  the busy part: dense bells, plucked droplets and
//                   falling cascades, a very soft heartbeat, the motif
//                   high up (bar 32), the downpour (36), then it passes
//    Stillness  44  just the drone, a dark pad and the sub; the motif
//                   played slowly on a glass harmonica (bar 48)
//    Fade       56  the light comes back once, the motif's first half
//                   left hanging (bar 60), a last chime, and out
//
//  The plucks are a recorded harp (see src/lib/samples.js); the glass
//  sounds, pads and drone are synthesized.
//
//  Like Gravity Well, everything is decided by one conductor function
//  that runs on every 16th note (at the bottom), so you can start at
//  any section and it plays right.
// ─────────────────────────────────────────────────────────────
import * as Tone from "tone";
import { automation, collector, everyStep, lineAt, sectionAt, steps } from "../lib/music.js";
import { loadSamples, sampler } from "../lib/samples.js";

export const info = {
  title: "Glasshouse",
  description:
    "Ambient and partly generative, in D Lydian: a low drone, slow pads, glass bells and plucks drifting like morning light.",
  style: "Ambient", // a short label for the song list
  bpm: 66,
  tags: ["chill", "dreamy", "uplifting", "opus-5-5-extra"],
  length: 68, // bars, about 4 minutes
  // chords: the chord for each 2-bar step of the section (see CHORDS)
  sections: [
    { name: "Dawn", start: 0, chords: ["D", "E/D", "D", "E/D", "D", "E/D"] },
    { name: "Bloom", start: 12, chords: ["D", "E/D", "D", "E/D", "Amaj9", "C#m7", "Bm9", "E"], strum: true },
    { name: "Glass Rain", start: 28, chords: ["Bm9", "Amaj9", "D", "E", "Bm9", "C#m7", "Dmaj7#11", "E/D"], strum: true },
    { name: "Stillness", start: 44, chords: ["Bm9", "E/D", "D", "D", "Amaj9", "E/D"] },
    { name: "Fade", start: 56, chords: ["D", "E/D", "D", "Dmaj7#11", "D", "D"], strum: true },
  ],
};

// ── Harmony ──────────────────────────────────────────────────
// Everything stays in D Lydian (D E F# G# A B C#) over a D drone.
//   pad:   the slow pad voicing (the drone supplies the low D)
//   sub:   the note the sub swells on
//   tones: chord tones, low to high, that the bells and plucks pick from
const CHORDS = {
  // Dmaj9: home
  D: { pad: ["F#3", "A3", "C#4", "E4"], sub: "D1", tones: ["A4", "C#5", "E5", "F#5", "A5", "C#6", "E6"] },
  // E over the D drone: the floating, bright sound of Lydian
  "E/D": { pad: ["E3", "G#3", "B3", "F#4"], sub: "D1", tones: ["B4", "E5", "F#5", "G#5", "B5", "C#6", "E6"] },
  // Bm9: a cloud passing over
  Bm9: { pad: ["D3", "F#3", "A3", "C#4"], sub: "B1", tones: ["B4", "C#5", "D5", "F#5", "A5", "C#6", "D6"] },
  Amaj9: { pad: ["C#3", "G#3", "B3", "E4"], sub: "A1", tones: ["A4", "B4", "C#5", "E5", "G#5", "B5", "C#6"] },
  // C#m7, with the sub on E (a C# sub would beat against the D drone)
  "C#m7": { pad: ["E3", "G#3", "B3", "C#4"], sub: "E1", tones: ["G#4", "B4", "C#5", "E5", "G#5", "B5", "E6"] },
  // E6/9 with E in the bass: lifts towards the next section
  E: { pad: ["E3", "B3", "C#4", "G#4"], sub: "E1", tones: ["B4", "C#5", "E5", "G#5", "B5", "C#6", "E6"] },
  // Dmaj7#11: the Lydian chord in full, G# on top
  "Dmaj7#11": { pad: ["F#3", "C#4", "E4", "G#4"], sub: "D1", tones: ["A4", "C#5", "E5", "F#5", "G#5", "C#6", "E6"] },
};
const chordIn = (section) => CHORDS[section.chords[Math.floor(section.bar / 2) % section.chords.length]];

// ── The motif ────────────────────────────────────────────────
// One note per 16th: "-" holds, "." is silence. A phrase can run over
// several bars (16 steps each).
const PHRASES = {
  // The first half: up to the long G#, left hanging
  head: "A4 - E5 - F#5 - G#5 -  - - - -  - - - .",
  // The whole motif: up to G#, then falling back through F#, E, C#
  full: `A4  - E5 - F#5 - G#5 -  - - - -  - - . .
         F#5 - E5 - C#5 - -   -  - - - -  - - . .`,
  // The answer: the same shape, starting from D (over Bm9)
  answer: `D5 - A5 - B5 - C#6 -  - - - -  - - . .
           B5 - A5 - F#5 - -  -  - - - -  - - . .`,
  // The whole motif at half speed, for Stillness
  slow: `A4  - - - E5 - - - F#5 - - - G#5 - - -
         -   - - - -  - - - -   - - - .   . . .
         F#5 - - - E5 - - - C#5 - - - -   - - -
         -   - - - -  - - - -   - - - -   - . .`,
};
const PHRASE_BARS = Object.fromEntries(
  Object.entries(PHRASES).map(([name, line]) => [name, Math.ceil(line.trim().split(/[\s|]+/).length / 16)]),
);

// Where the motif surfaces. octave: semitones to shift it,
// bell / voice: how loud the glass bell and the glass harmonica play it (0 = not at all).
const MOTIF_CUES = [
  { bar: 8, phrase: "head", octave: -12, bell: 0.5, voice: 0 }, // Dawn: a low hint
  { bar: 16, phrase: "full", octave: 0, bell: 0.7, voice: 0.5 }, // Bloom: the first full statement
  { bar: 24, phrase: "answer", octave: 0, bell: 0.65, voice: 0.45 }, // Bloom: the answer
  { bar: 32, phrase: "full", octave: 12, bell: 0.6, voice: 0 }, // Glass Rain: high among the drops
  { bar: 40, phrase: "head", octave: 0, bell: 0.6, voice: 0.4 }, // Glass Rain: as the rain passes
  { bar: 48, phrase: "slow", octave: 0, bell: 0.3, voice: 0.6 }, // Stillness: slow and bare
  { bar: 60, phrase: "head", octave: 0, bell: 0.5, voice: 0.4 }, // Fade: left hanging
];
const cueAt = (bar) => MOTIF_CUES.find((cue) => bar >= cue.bar && bar < cue.bar + PHRASE_BARS[cue.phrase]);

// ── Generative parts ─────────────────────────────────────────
// How likely a bell is on each 16th of the bar (times the density lane):
// beats most likely, off-beat 16ths least.
const BELL_WEIGHT = [1, 0.25, 0.55, 0.25, 0.85, 0.25, 0.55, 0.3, 0.95, 0.25, 0.55, 0.25, 0.85, 0.3, 0.55, 0.35];

// Which chord tone (index into tones) a pluck plays on each 16th: a
// loose, rising-and-falling arpeggio that the hash punches holes in.
const PLUCK_SHAPE = [0, 2, 4, 1, 3, 5, 2, 4, 6, 3, 5, 1, 4, 2, 3, 0];

// A deterministic stand-in for Math.random(): the same (bar, step, salt)
// always gives the same number between 0 and 1. Change SEED to hear a
// different (but just as repeatable) version of the generative parts.
const SEED = 1;
function hash(bar, step, salt = 0) {
  let h = Math.imul(bar + 1, 0x9e3779b1) ^ Math.imul(step + 17, 0x85ebca77) ^ Math.imul(salt + 101 + SEED * 7919, 0xc2b2ae3d);
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d);
  h = Math.imul(h ^ (h >>> 15), 0x846ca68b);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

// Note names ↔ MIDI numbers, for shifting notes by octaves.
const NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const midiOf = (note) => {
  const [, name, octave] = note.match(/^([A-G]#?)(-?\d)$/);
  return NAMES.indexOf(name) + (Number(octave) + 1) * 12;
};
const noteOf = (midi) => NAMES[midi % 12] + (Math.floor(midi / 12) - 1);
const shift = (note, semitones) => (semitones ? noteOf(midiOf(note) + semitones) : note);
const HIGHEST_BELL = midiOf("A6"); // above this the FM bells start to get piercing

// ── Automation ───────────────────────────────────────────────
// [bar, value] points; the conductor reads these on every 16th note.
// Repeating a bar makes an instant jump.

// Bells: how busy. Grows through Dawn and Bloom, breathes out at bar 20,
// pours in Glass Rain, a few drops in Stillness, gone by the end.
const BELL_DENSITY = automation([
  [0, 0], [2, 0], [3, 0.07], [8, 0.1], [11, 0.14],
  [12, 0.15], [16, 0.22], [19, 0.28], [20, 0.12], [23, 0.12], [26, 0.3], [28, 0.38],
  [31, 0.46], [34, 0.54], [37, 0.64], [39, 0.58], [41, 0.36], [43.5, 0.06],
  [44, 0.04], [52, 0.07], [55, 0.1],
  [56, 0.12], [59, 0.1], [62, 0.05], [64, 0],
]);

// Plucks: how busy. They arrive with Bloom and are busiest in Glass Rain.
const PLUCK_DENSITY = automation([
  [0, 0], [12, 0], [13, 0.12], [18, 0.22], [20, 0.08], [23, 0.1], [26, 0.25],
  [28, 0.4], [32, 0.5], [36, 0.7], [39, 0.6], [42, 0.15], [44, 0],
  [56, 0], [57, 0.12], [61, 0.06], [63, 0],
]);

// Glass Rain: fills in the off-beat 16ths and sends some bells up an octave
const RAIN = automation([[27, 0], [29, 0.5], [36, 1], [39, 1], [43, 0]]);

// Chance (per half beat) of a little cascade of falling triplet drops
const CASCADE = automation([[28, 0], [30, 0.12], [36, 0.35], [39, 0.3], [42, 0]]);

// The soft heartbeat in the middle of the song
const HEART = automation([[28, 0], [30, 0.55], [36, 0.7], [40, 0.6], [42.5, 0]]);

const PAD_LEVEL = automation([[0, 0.15], [4, 0.75], [12, 0.85], [28, 0.8], [44, 0.75], [56, 0.8], [63, 0.35], [67, 0]]);
const PAD_CUTOFF = automation(
  [
    [0, 220], [8, 800], [12, 1200], [20, 1700], [24, 2000], [28, 2400], [36, 3200], [42, 2200],
    [44, 700], [52, 950], [56, 1300], [60, 1000], [67, 200],
  ],
  { exponential: true },
);

// The high glass pad: Bloom and Glass Rain, and once more in Fade
const GLASS_LEVEL = automation([[0, 0], [12, 0], [15, 0.6], [20, 0.45], [24, 0.7], [28, 0.8], [40, 0.8], [44, 0], [56, 0], [58, 0.4], [63, 0]]);

const DRONE_LEVEL = automation([[0, 0.45], [2, 0.85], [12, 0.9], [28, 0.7], [42, 0.75], [44, 1], [56, 0.9], [62, 0.5], [66, 0]]);
const DRONE_CUTOFF = automation([[0, 160], [8, 380], [28, 550], [44, 320], [56, 380], [66, 140]], { exponential: true });

// Sub swells: from bar 8, deepest in Glass Rain
const SUB_LEVEL = automation([[0, 0], [8, 0], [8, 0.45], [12, 0.7], [20, 0.55], [28, 0.85], [44, 0.75], [56, 0.6], [62, 0.3], [64, 0]]);

// Air: soft filtered noise, like wind and light. It swells up into each
// new section (the gentle version of a riser) and sinks back.
const AIR_LEVEL = automation([
  [0, 0.35], [1, 0.55], [9, 0.45], [11.75, 0.9], [12.5, 0.35], [25, 0.3], [27.75, 0.85], [28.5, 0.4],
  [40, 0.35], [44, 0.55], [52, 0.4], [55.75, 0.7], [56.5, 0.35], [64, 0.2], [67, 0],
]);
const AIR_FREQ = automation(
  [[0, 350], [11.75, 2400], [12.5, 900], [27.75, 3000], [28.5, 1300], [44, 600], [55.75, 1800], [56.5, 800], [67, 300]],
  { exponential: true },
);

// Ping-pong delay feedback: longer trails in the rain and at the very end
const ECHO = automation([[0, 0.35], [28, 0.42], [36, 0.5], [42, 0.42], [44, 0.35], [56, 0.4], [64, 0.5]]);

// 1.4 is about +3 dB: an ambient piece, but not one you have to turn up
const MASTER = automation([[0, 1.4], [64, 1.4], [68, 0]]);

// The recordings the song plays; the player loads them before it starts.
export const load = () => loadSamples("harp");

// Levels in dB of the recorded instruments: the first place to look when balancing.
const VOLUME = { harp: -14.5 };

export function createSong() {
  const { add, dispose } = collector();

  // ── Mixing ──────────────────────────────────────────────────
  //   every instrument ─→ out ─→ highpass (removes rumble) ─→ speakers
  //   send(x) ─→ reverb ─→ out        echo(x) ─→ ping-pong delay ─→ out (+ reverb)
  const highpass = add(new Tone.Filter(24, "highpass").toDestination());
  const out = add(new Tone.Gain(1).connect(highpass));

  const reverb = add(new Tone.Reverb({ decay: 11, preDelay: 0.08 }));
  reverb.chain(add(new Tone.Gain(0.85)), out);
  const send = (amount) => add(new Tone.Gain(amount).connect(reverb));

  // Echoes get darker and thinner than the dry sound, so they sit behind it.
  const delay = add(new Tone.PingPongDelay({ delayTime: "8n.", feedback: 0.35, wet: 1 }));
  const delayTone = add(new Tone.Filter({ type: "lowpass", frequency: 3500, rolloff: -12 }));
  delay.chain(add(new Tone.Filter(250, "highpass")), delayTone, add(new Tone.Gain(0.7)), out);
  delayTone.connect(send(0.5));
  const echo = (amount) => add(new Tone.Gain(amount).connect(delay));

  // Shared chorus that makes the pads shimmer and spread out
  const chorus = add(new Tone.Chorus({ frequency: 0.25, delayTime: 4.5, depth: 0.6, spread: 180, wet: 0.5 }).start());
  chorus.connect(out);

  // ── Drone: a low D and A that never stop, through a slowly
  //    breathing lowpass ────────────────────────────────────────
  const droneFilter = add(new Tone.Filter({ type: "lowpass", frequency: 160, rolloff: -24, Q: 1.5 }));
  const droneGain = add(new Tone.Gain(0));
  const drone = add(
    new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: "fatsawtooth", count: 3, spread: 14 },
      envelope: { attack: 4, decay: 0.5, sustain: 1, release: 5 },
      volume: -18,
    }),
  );
  drone.chain(droneFilter, droneGain, out);
  droneGain.connect(send(0.2));

  // ── Sub: slow sine swells on the chord's bass note ───────────
  const sub = add(
    new Tone.Synth({
      oscillator: { type: "sine" },
      envelope: { attack: 2.5, decay: 0.2, sustain: 1, release: 3.5 },
      portamento: 0.5,
      volume: -18,
    }).connect(out),
  );

  // ── Pad: warm detuned saws through a lowpass that opens and
  //    closes over the whole song (PAD_CUTOFF) ───────────────────
  const padFilter = add(new Tone.Filter({ type: "lowpass", frequency: 220, rolloff: -24, Q: 0.7 }));
  const padGain = add(new Tone.Gain(0));
  const pad = add(
    new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: "fatsawtooth", count: 3, spread: 22 },
      envelope: { attack: 2.8, decay: 1.5, sustain: 0.75, release: 5 },
      volume: -17,
    }),
  );
  pad.chain(padFilter, padGain, chorus);
  padGain.connect(send(0.5));

  // ── Glass pad: soft triangles an octave above the pad ─────────
  const glassGain = add(new Tone.Gain(0));
  const glassPad = add(
    new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: "fattriangle", count: 3, spread: 16 }, // count 3 is the default: others rebuild each new voice
      envelope: { attack: 4, decay: 1, sustain: 0.8, release: 6 },
      volume: -22.5,
    }),
  );
  glassPad.chain(add(new Tone.Filter(450, "highpass")), add(new Tone.Filter(5000, "lowpass")), glassGain, chorus);
  glassGain.connect(send(0.9));

  // ── Glass bells: FM, bright at the strike and settling into an
  //    almost pure tone. They drift slowly across the stereo field. ─
  const bellPan = add(new Tone.Panner(0));
  const bell = add(
    new Tone.PolySynth(Tone.FMSynth, {
      harmonicity: 3.01, // a hair off 3, so each bell shimmers a little
      modulationIndex: 6,
      oscillator: { type: "sine" },
      modulation: { type: "sine" },
      envelope: { attack: 0.004, decay: 2.4, sustain: 0, release: 1.8 },
      modulationEnvelope: { attack: 0.003, decay: 0.5, sustain: 0.2, release: 1.5 },
      volume: -15,
    }),
  );
  bell.chain(add(new Tone.Filter({ type: "lowpass", frequency: 6500, rolloff: -12 })), bellPan, out);
  bellPan.connect(send(0.55));
  const bellEcho = echo(0.35);
  bellPan.connect(bellEcho);

  // ── Plucks: a soft harp ──────────────────────────────────────
  const pluckPan = add(new Tone.Panner(0));
  const pluck = add(sampler("harp", { release: 1.2, volume: VOLUME.harp }));
  pluck.chain(add(new Tone.Filter({ type: "lowpass", frequency: 4500, rolloff: -12 })), pluckPan, out);
  pluckPan.connect(send(0.4));
  pluckPan.connect(echo(0.3));

  // ── Glass harmonica: a pure sine with a little vibrato that
  //    doubles the bells when the motif plays ────────────────────
  const voice = add(
    new Tone.Synth({
      oscillator: { type: "sine" },
      envelope: { attack: 0.08, decay: 0.3, sustain: 0.7, release: 1.6 },
      portamento: 0.04, // a tiny glide between notes
      volume: -19,
    }),
  );
  const vibrato = add(new Tone.Vibrato({ frequency: 4.5, depth: 0.06 }));
  voice.chain(vibrato, out);
  vibrato.connect(send(0.5));
  vibrato.connect(echo(0.25));

  // ── Heartbeat: a muffled, very quiet thump (lub-dub) ──────────
  const heart = add(
    new Tone.MembraneSynth({
      pitchDecay: 0.07,
      octaves: 3,
      oscillator: { type: "sine" },
      envelope: { attack: 0.003, decay: 0.32, sustain: 0, release: 0.1 },
      volume: -24,
    }),
  );
  heart.chain(add(new Tone.Filter({ type: "lowpass", frequency: 150, rolloff: -24 })), out);

  // ── Air: pink noise through a moving bandpass, like wind and light
  const airFilter = add(new Tone.Filter({ type: "bandpass", frequency: 350, Q: 0.9 }));
  const airGain = add(new Tone.Gain(0));
  const air = add(
    new Tone.NoiseSynth({
      noise: { type: "pink" },
      envelope: { attack: 3, decay: 0.1, sustain: 1, release: 4 },
      volume: -12,
    }),
  );
  air.chain(airFilter, add(new Tone.Filter(4500, "lowpass")), airGain, out);
  airGain.connect(send(0.7));

  // ── Parts ───────────────────────────────────────────────────

  // A new chord every two bars: pad, glass pad and a sub swell.
  // (bars: how long until the next chord, in case playback starts mid-chord)
  function chordChange(time, position, chord, bars) {
    const length = steps(bars * 16);
    pad.triggerAttackRelease(chord.pad, length, time, 0.8);
    // Only bother with the glass pad when it's going to be heard
    if (GLASS_LEVEL(position) > 0 || GLASS_LEVEL(position + bars) > 0) {
      glassPad.triggerAttackRelease(chord.pad.slice(1).map((n) => shift(n, 12)), length, time, 0.7);
    }
    const level = SUB_LEVEL(position);
    if (level > 0.02) sub.triggerAttackRelease(chord.sub, length * 0.6, time, level);
  }

  // The motif, if one of its cues covers this bar. Returns true while a
  // cue is running, so the generative bells can make room for it.
  function motif(time, bar, step) {
    const cue = cueAt(bar);
    if (!cue) return false;
    const n = lineAt(PHRASES[cue.phrase], (bar - cue.bar) * 16 + step);
    if (n) {
      const note = shift(n.note, cue.octave);
      if (cue.bell) bell.triggerAttackRelease(note, 0.25, time, cue.bell);
      if (cue.voice) voice.triggerAttackRelease(note, steps(n.length) * 0.92, time, cue.voice);
    }
    return true;
  }

  // Generative bells: the hash decides whether this 16th rings, which
  // chord tone it picks, how loud, and whether it lands a touch late.
  function bells(time, bar, step, position, chord, makeRoom) {
    const rain = RAIN(position);
    const weight = BELL_WEIGHT[step] + (step % 2 ? rain * 0.4 : 0);
    const chance = BELL_DENSITY(position) * weight * (makeRoom ? 0.35 : 1);
    if (hash(bar, step, 1) >= chance) return;
    const i = Math.floor(hash(bar, step, 2) * chord.tones.length);
    let note = chord.tones[i];
    // In the rain, some drops land an octave higher
    if (hash(bar, step, 3) < rain * 0.3 && midiOf(note) + 12 <= HIGHEST_BELL) note = shift(note, 12);
    const velocity = 0.25 + 0.45 * hash(bar, step, 4);
    const t = time + 0.02 * hash(bar, step, 5);
    bell.triggerAttackRelease(note, 0.15, t, velocity);
    // Now and then a softer bell answers a few notes higher (not in the
    // thick of the rain, where there's no room for it)
    if (hash(bar, step, 6) < 0.15 * (1 - rain) && i + 2 < chord.tones.length) {
      bell.triggerAttackRelease(chord.tones[i + 2], 0.15, t + steps(1.5), velocity * 0.5);
    }
  }

  // Generative plucks: a hole-punched arpeggio an octave below the bells,
  // plus, in Glass Rain, little cascades of falling triplet drops.
  function plucks(time, bar, step, position, chord) {
    const rain = RAIN(position);
    const chance = PLUCK_DENSITY(position) * (step % 2 ? 0.45 + rain * 0.4 : 1);
    if (hash(bar, step, 7) < chance) {
      const note = shift(chord.tones[PLUCK_SHAPE[step]], -12);
      pluck.triggerAttackRelease(note, steps(1), time, 0.35 + 0.35 * hash(bar, step, 8));
    }
    if (step % 4 === 2 && hash(bar, step, 9) < CASCADE(position)) {
      const top = chord.tones.length - 1 - Math.floor(hash(bar, step, 10) * 2);
      const count = 3 + Math.floor(hash(bar, step, 11) * 2);
      for (let i = 0; i < count; i++) {
        pluck.triggerAttackRelease(chord.tones[top - i], steps(0.5), time + steps((i * 2) / 3), 0.5 - i * 0.07);
      }
    }
  }

  // A soft strum up the chord as a section arrives (the ambient "crash").
  function strum(time, chord) {
    chord.tones.slice(0, 5).forEach((note, i) => {
      pluck.triggerAttackRelease(shift(note, -12), steps(2), time + steps(i * 0.5), 0.3 + i * 0.05);
    });
  }

  // Lub-dub on beats 1 and 3, quieter on the "dub".
  function heartbeat(time, step, level) {
    if (level < 0.02 || step % 8 !== 0) return;
    heart.triggerAttackRelease("A1", 0.2, time, level);
    heart.triggerAttackRelease("A1", 0.2, time + steps(1.25), level * 0.6);
  }

  // The last light: a chime up through D Lydian, left to ring out.
  function finalChime(time) {
    ["D4", "A4", "E5", "G#5", "C#6"].forEach((note, i) => {
      bell.triggerAttackRelease(note, 0.4, time + steps(i * 0.75), 0.6 - i * 0.06);
    });
  }

  // ── The conductor: runs on every 16th note ──────────────────
  let started = false; // the drone and air start on the first step played

  add(
    everyStep(({ time, bar, step }) => {
      if (bar >= info.length) return;
      const section = sectionAt(info, bar);
      const position = bar + step / 16;
      const chord = chordIn(section);
      const first = !started;
      started = true;

      // Follow the automation lanes. breathe() adds a slow wave on top,
      // so nothing ever sits perfectly still.
      const glide = steps(1);
      const breathe = (bars, depth) => 1 + depth * Math.sin((2 * Math.PI * position) / bars);
      padFilter.frequency.rampTo(PAD_CUTOFF(position) * breathe(3.5, 0.15), glide, time);
      padGain.gain.rampTo(PAD_LEVEL(position), glide, time);
      glassGain.gain.rampTo(GLASS_LEVEL(position) * breathe(2.5, 0.25), glide, time);
      droneFilter.frequency.rampTo(DRONE_CUTOFF(position) * breathe(5, 0.25), glide, time);
      droneGain.gain.rampTo(DRONE_LEVEL(position), glide, time);
      airFilter.frequency.rampTo(AIR_FREQ(position) * breathe(1.75, 0.3), glide, time);
      airGain.gain.rampTo(AIR_LEVEL(position), glide, time);
      delay.feedback.rampTo(ECHO(position), glide, time);
      bellEcho.gain.rampTo(0.3 + RAIN(position) * 0.15, glide, time);
      bellPan.pan.rampTo(0.55 * Math.sin((2 * Math.PI * position) / 7), glide, time);
      pluckPan.pan.rampTo(-0.5 * Math.sin((2 * Math.PI * position) / 5 + 1), glide, time);
      out.gain.rampTo(MASTER(position), glide, time);

      // The drone and the air are always there (their lanes set how loud),
      // so start them wherever playback starts. They let go near the end.
      if (first && bar < 66) {
        drone.triggerAttack("D2", time, 1);
        drone.triggerAttack("A2", time, 0.5);
        air.triggerAttack(time);
      }
      if (bar === 66 && step === 0) {
        drone.releaseAll(time);
        air.triggerRelease(time);
      }

      // Chords every two bars (or straight away if we start mid-chord)
      if (step === 0 && (section.bar % 2 === 0 || first)) {
        chordChange(time, position, chord, 2 - (section.bar % 2));
      }

      // Arrivals
      if (section.bar === 0 && step === 0) {
        if (section.strum) strum(time, chord);
        if (section.name === "Stillness") {
          // a low bell tolls as everything goes quiet
          bell.triggerAttackRelease("D4", 0.5, time, 0.45);
          bell.triggerAttackRelease("A4", 0.5, time + steps(3), 0.3);
        }
      }
      if (bar === 64 && step === 0) finalChime(time);

      // Motif, bells and plucks
      const makeRoom = motif(time, bar, step);
      bells(time, bar, step, position, chord, makeRoom);
      // (the plucks wait for an arrival strum to finish)
      if (!(section.strum && section.bar === 0 && step < 4)) plucks(time, bar, step, position, chord);

      heartbeat(time, step, HEART(position));
    }),
  );

  return dispose;
}
