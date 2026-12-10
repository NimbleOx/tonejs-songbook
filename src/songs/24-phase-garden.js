// ─────────────────────────────────────────────────────────────
//  Phase Garden: minimalist "process music" in A Mixolydian, 120 bpm.
//
//  Two marimbas play the same twelve-note pattern. Marimba L (left)
//  never changes. Every few bars marimba R (right) slows down for a
//  moment, slips one 16th behind, and locks in again. Each new
//  alignment makes a different combined rhythm, and different notes
//  line up and jump out at you. After twelve slips R is a whole pattern
//  behind, which sounds exactly like playing together again.
//
//  Around that process: vibraphone chords that change every 8 bars,
//  two clarinets that pick notes out of the marimba pattern and hold
//  them as long tones (so they seem to grow out of it), breathing bass
//  clarinet pulses and a low marimba.
//
//  Form (bars):
//     0  Unison       marimba L alone, then R fades in on top of it,
//                     then the low marimba
//    16  Drift        R slips one 16th every 4 bars (lag 0 → 7); the low
//                     notes wander, and a clarinet appears at bar 32
//    44  Bloom        vibes, a second clarinet and the bass clarinet join;
//                     chords move every 8 bars and R keeps slipping, more
//                     slowly (7 → 11)
//    80  New Pattern  a second pattern and a second process: L plays it
//                     alone, then R builds it up one note per bar, a beat
//                     and a half behind. A quiet shaker in the middle, and
//                     two more slips at the end.
//   116  Return       the first pattern again: R takes its last step
//                     (11 → 12) and lands in unison, then everything thins
//                     out until marimba L plays one last A.
//
//  The pattern doesn't fit the bar: 12 sixteenths is three beats, so it
//  starts in a different place in each of three bars. That's on purpose.
//
//  Like the other songs, one function (the conductor, at the bottom)
//  runs on every 16th note and works everything out from the position,
//  so playback can start at any section. The phase itself is an
//  automation lane (LAG_A), so every note of marimba R can be worked out
//  from the position alone, including the smeared notes in the middle
//  of a slip.
// ─────────────────────────────────────────────────────────────
import * as Tone from "tone";
import { automation, collector, everyStep, hit, sectionAt, steps } from "../lib/music.js";

export const info = {
  title: "Phase Garden",
  description:
    "Minimalist process music in A Mixolydian: two marimbas slowly phase apart while vibes, clarinets and soft bass pulses bloom around them.",
  style: "Minimalism", // a short label for the song list
  bpm: 120,
  tags: ["dreamy", "acoustic", "hypnotic", "opus-5-5-extra"],
  length: 148, // bars, 4:56
  // pattern: which pattern the marimbas play. anchor: the bar where that
  // pattern starts from its first note. build: the bar where marimba R
  // starts building the pattern up note by note.
  sections: [
    { name: "Unison", start: 0, pattern: "A", anchor: 0 },
    { name: "Drift", start: 16, pattern: "A", anchor: 0 },
    { name: "Bloom", start: 44, pattern: "A", anchor: 0 },
    { name: "New Pattern", start: 80, pattern: "B", anchor: 80, build: 82 },
    { name: "Return", start: 116, pattern: "A", anchor: 116 },
  ],
};

// ── The patterns ─────────────────────────────────────────────
// One note per 16th, "." is a rest. Pattern A is three beats long: three
// rising fifths (A–E, B–F#, G–D), each answered by a falling note.
const PATTERN_A = "A4 E5 C#5 .  | B4 F#5 . E5 | G4 D5 . B4".split(/[\s|]+/);

// How hard each note is struck (the first note of each three-note group
// leans a little). Marimba R plays the same accents, so they move too.
const ACCENTS_A = [1, 0.75, 0.8, 0, 0.95, 0.85, 0, 0.75, 0.9, 0.8, 0, 0.75];

// Pattern B, for the New Pattern section: one bar of D major pentatonic,
// lower and rounder than A.
const PATTERN_B = "D4 . A4 F#4 | . B4 E4 . | A4 . D5 B4 | . F#4 . E4".split(/[\s|]+/);
const ACCENTS_B = [1, 0, 0.75, 0.8, 0, 0.9, 0.75, 0, 0.95, 0, 0.85, 0.75, 0, 0.8, 0, 0.7];

// The order marimba R adds the notes of pattern B (as positions in the
// pattern), one more each bar from the section's `build` bar.
const BUILD_ORDER = [10, 0, 5, 8, 2, 13, 6, 15, 3, 11];

// At the very end marimba L drops notes in this order (positions in
// pattern A), until only the A on the first 16th is left.
const THIN_ORDER = [11, 4, 9, 2, 7, 5, 8, 1];

// ── Harmony ──────────────────────────────────────────────────
//   vibes        the vibraphone voicing
//   bass, fifth  for the low marimba and the bass clarinet
//   high, low    notes the two clarinets pick out of the marimba pattern,
//                one per breath (every 2 bars for the high clarinet,
//                every 4 for the low one). They must be notes the
//                marimbas actually play, so they can "emerge" from it.
const CHORDS = {
  A: { vibes: ["A3", "C#4", "E4", "B4"], bass: "A2", fifth: "E3", high: ["E5", "C#5", "E5", "F#5"], low: ["A4", "C#5"] },
  "G/A": { vibes: ["G3", "B3", "D4", "E4"], bass: "A2", fifth: "E3", high: ["B4", "D5", "E5", "D5"], low: ["G4", "B4"] },
  "F#m7": { vibes: ["F#3", "A3", "C#4", "E4"], bass: "F#2", fifth: "C#3", high: ["C#5", "E5", "F#5", "E5"], low: ["A4", "C#5"] },
  Dmaj7: { vibes: ["A3", "C#4", "D4", "F#4"], bass: "D2", fifth: "A2", high: ["F#5", "E5", "D5", "E5"], low: ["A4", "C#5"] },
  E7sus: { vibes: ["A3", "B3", "D4", "E4"], bass: "E2", fifth: "B2", high: ["E5", "D5"], low: ["B4"] },
  // New Pattern: pattern B only has D, E, F#, A and B for the clarinets to pick
  Dmaj9: { vibes: ["F#3", "A3", "C#4", "E4"], bass: "D2", fifth: "A2", high: ["A4", "D5"], low: ["F#4"] },
  Bm7: { vibes: ["B3", "D4", "F#4", "A4"], bass: "B1", fifth: "F#2", high: ["D5", "B4"], low: ["F#4", "D4"] },
  Gmaj7: { vibes: ["G3", "B3", "D4", "F#4"], bass: "G2", fifth: "D3", high: ["B4", "A4", "B4", "D5"], low: ["D4", "F#4"] },
  Em7: { vibes: ["B3", "D4", "E4", "G4"], bass: "E2", fifth: "B2", high: ["D5", "B4", "A4", "B4"], low: ["E4", "F#4"] },
  A7sus: { vibes: ["A3", "D4", "E4", "G4"], bass: "A2", fifth: "E3", high: ["A4", "B4"], low: ["E4"] },
  // Return: an A pedal under the last chords
  "D/A": { vibes: ["A3", "D4", "E4", "F#4"], bass: "A2", fifth: "E3", high: ["F#5", "E5"], low: ["A4"] },
};

// [bar, chord]: in Unison and Drift only the low marimba follows these
const HARMONY = [
  [0, "A"], [16, "A"], [24, "F#m7"], [32, "Dmaj7"], [40, "E7sus"], // Unison, Drift
  [44, "A"], [52, "G/A"], [60, "F#m7"], [68, "Dmaj7"], [76, "E7sus"], // Bloom
  [80, "Dmaj9"], [88, "Bm7"], [96, "Gmaj7"], [104, "Em7"], [112, "A7sus"], // New Pattern
  [116, "A"], [124, "G/A"], [132, "D/A"], [140, "A"], // Return
];

// ── Rhythms ──────────────────────────────────────────────────
// Low marimba, two bars: x = root, o = a soft fifth
const LOW_PULSE = ["x... .... x... ....", "x... .... x... ..o."];
// Bass clarinet: steady eighths, and a lilting 3+3+2 in the New Pattern
const BASS_EIGHTHS = "x.x. x.x. x.x. x.x.";
const BASS_LILT = "x..x ..x. x..x ..x.";
// Shaker: every 16th, leaning on the "and"
const SHAKE = [0.4, 0.6, 1, 0.6];

const VIBES_FROM = 44; // vibes are part of the Bloom
// In the fullest stretches the vibes also answer on beat 3 of every other bar
const VIBES_ANSWERS = [[60, 76], [96, 112], [120, 132]];
const ROLLS = [43, 79, 115, 139]; // bars that end with a rising vibes run into the next chord
const FINAL_BAR = 146; // the last chord; marimba L's last note is on its first 16th

// ── Automation ───────────────────────────────────────────────
// [bar, value] points; the conductor reads these on every 16th note.
// Repeating a bar makes an instant jump.

// THE PROCESS: how many 16ths marimba R is behind marimba L. While the
// lane slides from one whole number to the next (one bar in the Drift,
// two in the Bloom), R plays a little slower than L and its notes smear
// off the grid. Twelve 16ths behind is a whole pattern: unison again.
const LAG_A = automation([
  [16, 0], [17, 1],
  [20, 1], [21, 2],
  [24, 2], [25, 3],
  [28, 3], [29, 4],
  [32, 4], [33, 5],
  [36, 5], [37, 6],
  [40, 6], [41, 7],
  [48, 7], [50, 8],
  [56, 8], [58, 9],
  [64, 9], [66, 10],
  [72, 10], [74, 11],
  [116, 11], [118, 12], // the Return: the last step lands back in unison
]);

// Pattern B starts as a canon a beat and a half behind, then slips twice.
const LAG_B = automation([[80, 6], [100, 6], [102, 7], [108, 7], [110, 8]]);

const PROCESSES = {
  A: { notes: PATTERN_A, accents: ACCENTS_A, lag: LAG_A },
  B: { notes: PATTERN_B, accents: ACCENTS_B, lag: LAG_B },
};

// Levels (0–1) of the parts that come and go.
// Marimba R: fades in over bars 4–8, out before the New Pattern (where it
// comes back to build pattern B), and out again near the end.
const MARIMBA_R = automation([[4, 0], [8, 1], [76, 1], [79.5, 0], [81, 0], [81.5, 1], [140, 1], [144, 0]]);

// Both marimbas: a bit louder while they're (nearly) on their own, so the
// opening sounds close, then back a little when the vibes and clarinets join.
const MARIMBAS = automation([[0, 1.25], [16, 1.25], [20, 1.1], [40, 1.1], [44, 0.9], [80, 0.95]]);

// Marimba brightness (lowpass, Hz): the garden opens up in the Bloom
const MARIMBA_TONE = automation(
  [[0, 2600], [16, 3000], [44, 3400], [68, 4000], [80, 3300], [96, 3700], [116, 3600], [140, 2800], [148, 1600]],
  { exponential: true },
);
// Marimba reverb send: a soft room, a little wetter as it all thins out
const MARIMBA_SPACE = automation([[0, 0.24], [140, 0.24], [148, 0.45]]);

// The low marimba hands over to the bass clarinet in the Bloom and comes
// back for the ending.
const LOW = automation([[8, 0], [8, 0.55], [12, 0.8], [40, 0.8], [44, 0.5], [44, 0], [132, 0], [132, 0.7], [145.9, 0.7], [146, 0]]);
const BASS_CLARINET = automation([[44, 0], [44, 0.55], [48, 0.9], [76, 0.9], [80, 0.7], [112, 0.9], [116, 0.8], [128, 0.7], [132, 0]]);
const HIGH_CLARINET = automation([[44, 0], [44, 0.6], [52, 0.9], [76, 0.9], [80, 0], [92, 0], [92, 0.8], [112, 0.9], [130, 0.7], [132, 0]]);
const LOW_CLARINET = automation([[32, 0], [32, 0.55], [44, 0.75], [78, 0.75], [80, 0], [88, 0], [88, 0.75], [132, 0.75], [134, 0.7], [136, 0]]);
const SHAKER = automation([[84, 0], [88, 0.8], [108, 0.8], [112, 0]]);

// How many notes marimba L has dropped (see THIN_ORDER)
const THIN = automation([[143, 0], [145.5, THIN_ORDER.length]]);

const MASTER = 1.41; // +3 dB after the glue compressor
const FADE_OUT = automation([[144, 1], [148, 0.4]]);

// ── Working out the notes ────────────────────────────────────
// n is a position in 16ths from the top of the song. None of this uses
// Tone, so it's safe at the top level; the conductor calls it.

const mod = (a, b) => ((a % b) + b) % b;
const octaveUp = (note) => note.replace(/\d+$/, (octave) => String(Number(octave) + 1));

// A small deterministic hash: the same numbers always give the same
// "random" value from 0 to 1, so every bar plays the same way each time.
function hash(a, b = 0, salt = 0) {
  let h = 0x811c9dc5;
  for (const v of [a, b, salt]) {
    h = Math.imul(h ^ (v | 0), 0x01000193);
    h ^= h >>> 13;
  }
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}

function harmonyAt(bar) {
  const [start, name] = HARMONY[Math.max(0, HARMONY.findLastIndex(([b]) => bar >= b))];
  return { start, chord: CHORDS[name] };
}

// The pattern, lag and so on for the section that 16th n falls in
function processAt(n) {
  const section = sectionAt(info, Math.floor(n / 16));
  return { ...PROCESSES[section.pattern], anchor: section.anchor * 16, build: section.build };
}

// While pattern B is being built, marimba R only plays the notes it has
// added so far.
function built(process, i, n) {
  if (process.build === undefined) return true;
  const count = Math.max(0, Math.floor(n / 16) - process.build + 1);
  const rank = BUILD_ORDER.indexOf(i);
  return rank >= 0 && rank < count;
}

// Marimba L: the pattern, straight.
function leftNoteAt(n) {
  const p = processAt(n);
  const i = mod(n - p.anchor, p.notes.length);
  const note = p.notes[i];
  return note === "." ? null : { note, i, velocity: p.accents[i] };
}

// Marimba R: its m-th note is due at 16th m + lag. When the lag is a
// whole number that's right on the grid; while it slides, notes land
// between 16ths. Find the note (at most one, since R never speeds up)
// that falls inside 16th n, and how far into it.
function rightNoteAt(n) {
  const p = processAt(n);
  const lagAt = (position) => p.lag(position / 16);
  const lag = lagAt(n);
  for (let m = n - Math.ceil(lag) - 1; m <= n - Math.floor(lag) + 1; m++) {
    const due = m + lagAt(m);
    if (due < n || due >= n + 1) continue;
    const i = mod(m - p.anchor, p.notes.length);
    const note = p.notes[i];
    if (note === "." || !built(p, i, n)) return null;
    return { note, i, velocity: p.accents[i], offset: due - n };
  }
  return null;
}

// The first 16th of a bar where either marimba strikes `note`. The
// clarinets come in right there, so they grow out of the marimba's note.
function firstStrike(bar, note) {
  for (let s = 0; s < 16; s++) {
    const n = bar * 16 + s;
    if (leftNoteAt(n)?.note === note) return s;
    if (MARIMBA_R(n / 16) > 0.3 && rightNoteAt(n)?.note === note) return s;
  }
  return 0;
}

export function createSong() {
  const { add, dispose } = collector();

  // ── Mixing ──────────────────────────────────────────────────
  //   instruments ─→ music ─→ glue (a gentle compressor) ─→ fade ─→ speakers
  //   and a little of each into one shared reverb (lowpassed so it stays warm)
  const fade = add(new Tone.Gain(MASTER).toDestination());
  const glue = add(
    new Tone.Compressor({ threshold: -20, ratio: 2, knee: 10, attack: 0.02, release: 0.25 }).connect(fade),
  );
  const music = add(new Tone.Gain(1).connect(glue));
  const reverbTone = add(new Tone.Filter({ type: "lowpass", frequency: 4500, rolloff: -12 }).connect(music));
  const reverb = add(new Tone.Reverb({ decay: 3.4, preDelay: 0.025 }).connect(reverbTone));
  const send = (amount) => add(new Tone.Gain(amount).connect(reverb));

  // ── Marimbas: FM with the modulator two octaves up (where a marimba
  //    bar's first overtone is). The modulation dies within a few dozen
  //    milliseconds, so each note starts with a soft wooden knock and
  //    rings on as a pure tone.
  //    (Tone's exponential decays are quick: a decay of 3 s dies away
  //    in well under a second.)
  //    Both share a lowpass that keeps the mallets from getting bright.
  //    R is tuned 5 cents sharp, so in unison you hear two instruments.
  const MARIMBA = {
    harmonicity: 4,
    modulationIndex: 1.5,
    oscillator: { type: "sine" },
    modulation: { type: "sine" },
    envelope: { attack: 0.004, decay: 3, sustain: 0, release: 0.5 },
    modulationEnvelope: { attack: 0.002, decay: 0.15, sustain: 0, release: 0.05 },
  };
  const marimbaTone = add(new Tone.Filter({ type: "lowpass", frequency: 2600, rolloff: -24 }).connect(music));
  const marimbaSpace = send(MARIMBA_SPACE(0));
  marimbaTone.connect(marimbaSpace);

  function marimba(pan, detune) {
    const level = add(new Tone.Gain(MARIMBAS(0)));
    level.chain(add(new Tone.Panner(pan)), marimbaTone);
    const synth = add(
      new Tone.PolySynth({
        voice: Tone.FMSynth,
        maxPolyphony: 14, // a note lives about 1.2 s: ten 16ths, plus room
        volume: -12,
        options: { ...MARIMBA, detune },
      }).connect(level),
    );
    return { synth, level };
  }
  const left = marimba(-0.55, 0);
  const right = marimba(0.55, 5);

  // ── Low marimba: the same idea an octave or two down, with a longer
  //    ring. Soft pulses on the root (and sometimes the fifth). ──────
  const lowTone = add(new Tone.Filter({ type: "lowpass", frequency: 1400, rolloff: -12 }).connect(music));
  lowTone.connect(send(0.12));
  const lowMarimba = add(
    new Tone.PolySynth({
      voice: Tone.FMSynth,
      maxPolyphony: 6,
      volume: -12,
      options: {
        ...MARIMBA,
        modulationIndex: 1,
        envelope: { attack: 0.005, decay: 3, sustain: 0, release: 0.8 },
        modulationEnvelope: { attack: 0.003, decay: 0.2, sustain: 0, release: 0.05 },
      },
    }).connect(lowTone),
  );

  // ── Vibraphone: FM like the marimba, but the bright overtone lasts
  //    longer, and a linear decay lets each note ring for seconds (like
  //    holding the pedal down). The motor's tremolo makes the chords
  //    shimmer. ────────────────────────────────────────────────────
  const vibesGain = add(new Tone.Gain(1).connect(music));
  vibesGain.connect(send(0.4));
  const vibesTremolo = add(new Tone.Tremolo({ frequency: 4.8, depth: 0.35, spread: 50 }).connect(vibesGain).start());
  const vibesTone = add(new Tone.Filter({ type: "lowpass", frequency: 4500, rolloff: -12 }).connect(vibesTremolo));
  const vibes = add(
    new Tone.PolySynth({
      voice: Tone.FMSynth,
      maxPolyphony: 20, // two overlapping chords plus a run
      volume: -21,
      options: {
        harmonicity: 4,
        modulationIndex: 1.1,
        oscillator: { type: "sine" },
        modulation: { type: "sine" },
        envelope: { attack: 0.005, decay: 3.5, decayCurve: "linear", sustain: 0.2, release: 1.5, releaseCurve: "linear" },
        modulationEnvelope: { attack: 0.004, decay: 0.35, sustain: 0, release: 0.3 },
      },
    }).connect(vibesTone),
  );

  // ── Clarinets: a square wave (odd harmonics, like a clarinet) or a
  //    softer triangle, lowpassed, with a slow attack. Each long tone
  //    swells and fades (the "hairpin" gain); the level gain follows
  //    the automation. ────────────────────────────────────────────
  function clarinet({ type, cutoff, pan, volume, attack, space }) {
    const level = add(new Tone.Gain(0));
    level.chain(add(new Tone.Panner(pan)), music);
    level.connect(send(space));
    const swell = add(new Tone.Gain(0.5).connect(level));
    const tone = add(new Tone.Filter({ type: "lowpass", frequency: cutoff, rolloff: -12 }).connect(swell));
    const synth = add(
      new Tone.Synth({
        oscillator: { type },
        envelope: { attack, decay: 0.5, sustain: 0.85, release: 0.8 },
        portamento: 0.05,
        volume,
      }).connect(tone),
    );
    return { synth, level, swell };
  }
  const highClarinet = clarinet({ type: "square", cutoff: 2300, pan: 0.25, volume: -22, attack: 0.3, space: 0.35 });
  const lowClarinet = clarinet({ type: "triangle", cutoff: 1900, pan: -0.25, volume: -17, attack: 0.5, space: 0.35 });

  // ── Bass clarinet: short low notes that breathe in and out over two
  //    bars, like players taking turns on one long breath ───────────
  const bassGain = add(new Tone.Gain(1).connect(music));
  bassGain.connect(send(0.12));
  const bassTone = add(new Tone.Filter({ type: "lowpass", frequency: 650, rolloff: -24, Q: 0.7 }).connect(bassGain));
  const bassClarinet = add(
    new Tone.Synth({
      oscillator: { type: "square" },
      envelope: { attack: 0.025, decay: 0.12, sustain: 0.6, release: 0.09 },
      volume: -16,
    }).connect(bassTone),
  );

  // ── Shaker: soft noise in a band around 3.4 kHz, steeply cut above
  //    5.5 kHz so it stays smooth ───────────────────────────────────
  const shakerGain = add(new Tone.Gain(0));
  shakerGain.chain(add(new Tone.Panner(0.3)), music);
  shakerGain.connect(send(0.12));
  const shakerTone = add(new Tone.Filter({ type: "lowpass", frequency: 5500, rolloff: -24 }).connect(shakerGain));
  const shakerBand = add(new Tone.Filter({ type: "bandpass", frequency: 3400, Q: 0.9 }).connect(shakerTone));
  const shaker = add(
    new Tone.NoiseSynth({
      noise: { type: "white" },
      envelope: { attack: 0.006, decay: 0.05, sustain: 0, release: 0.03 },
      volume: -18,
    }).connect(shakerBand),
  );

  // ── Playing things ──────────────────────────────────────────
  const human = (n, salt) => 0.9 + 0.1 * hash(n, 0, salt); // a little life in the velocities

  // In the last bars marimba L drops one note after another (THIN_ORDER),
  // and stops after its final A.
  function droppedAtEnd(i, position) {
    if (position > FINAL_BAR) return true;
    const rank = THIN_ORDER.indexOf(i);
    return rank >= 0 && rank < Math.floor(THIN(position));
  }

  function marimbas(time, n, position) {
    // Marimba L, minus the notes it drops at the very end
    const l = leftNoteAt(n);
    if (l && !droppedAtEnd(l.i, position)) {
      const length = position === FINAL_BAR ? 1.2 : 0.6; // the very last A rings on
      left.synth.triggerAttackRelease(l.note, length, time, 0.75 * l.velocity * human(n, 1));
    }

    // Marimba R, possibly a little after this 16th
    if (MARIMBA_R(position) < 0.01) return;
    const r = rightNoteAt(n);
    if (r) right.synth.triggerAttackRelease(r.note, 0.6, time + steps(r.offset), 0.75 * r.velocity * human(n, 2));
  }

  function lowPulse(time, bar, step, position, chord) {
    const level = LOW(position);
    const v = hit(LOW_PULSE[bar % 2], step);
    if (level < 0.01 || !v) return;
    const root = v === 1;
    lowMarimba.triggerAttackRelease(root ? chord.bass : chord.fifth, 0.8, time, level * (root ? 0.85 : 0.5));
  }

  function bassPulse(time, n, step, position, section, chord) {
    const level = BASS_CLARINET(position);
    const rhythm = section.pattern === "B" ? BASS_LILT : BASS_EIGHTHS;
    if (level < 0.01 || !hit(rhythm, step)) return;
    // One breath every two bars: softest at the edges, fullest in the middle
    const breath = 0.3 + 0.7 * Math.sin(Math.PI * ((position / 2) % 1)) ** 2;
    bassClarinet.triggerAttackRelease(chord.bass, 0.2, time, level * breath * human(n, 3));
  }

  // Chords every two bars: firmer when the chord is new, softer repeats.
  // The notes are rolled from the bottom, like four mallets landing.
  function vibesChord(time, bar, step, harmony) {
    if (bar < VIBES_FROM || bar >= FINAL_BAR || step !== 0 || bar % 2 === 1) return;
    const velocity = (bar === harmony.start ? 0.62 : 0.42) * human(bar, 4);
    harmony.chord.vibes.forEach((note, i) => vibes.triggerAttackRelease(note, 3.2, time + i * 0.035, velocity));
  }

  // A soft high dyad (the top two notes of the chord, an octave up)
  function vibesAnswer(time, bar, step, harmony) {
    if (bar % 2 === 0 || step !== 8 || !VIBES_ANSWERS.some(([from, to]) => bar >= from && bar < to)) return;
    const top = harmony.chord.vibes.slice(-2).map(octaveUp);
    top.forEach((note, i) => vibes.triggerAttackRelease(note, 1.5, time + i * 0.03, 0.28 * human(bar, 6)));
  }

  // A rising run through the next chord, leading into a new section (and,
  // at bar 139, into the last A chord)
  function vibesRun(time, bar, step) {
    if (!ROLLS.includes(bar) || step < 8) return;
    const target = harmonyAt(bar + 1).chord.vibes;
    const run = [...target, ...target.map(octaveUp)];
    const i = step - 8;
    vibes.triggerAttackRelease(run[i], 0.8, time, 0.16 + 0.05 * i);
  }

  // Each long tone swells towards its middle and eases off again.
  function hairpin(swell, time, length) {
    const g = swell.gain;
    g.cancelAndHoldAtTime(time);
    g.linearRampToValueAtTime(0.55, time + 0.05);
    g.linearRampToValueAtTime(1, time + length * 0.55);
    g.linearRampToValueAtTime(0.5, time + length);
  }

  // A clarinet breath (every 2 or 4 bars): pick this breath's note, wait
  // for a marimba to strike it, then hold it until just before the next
  // breath. As the marimbas phase, the moment it comes in moves around.
  function clarinetBreath(voice, lane, every, picks, time, bar, step, harmony) {
    if (bar % every !== 0 || lane(bar) < 0.05) return;
    const choices = harmony.chord[picks];
    const note = choices[Math.floor((bar - harmony.start) / every) % choices.length];
    const strike = firstStrike(bar, note);
    if (step !== strike) return;
    const length = steps(every * 16 - strike - 2);
    voice.synth.triggerAttackRelease(note, length, time, 0.9);
    hairpin(voice.swell, time, length);
  }

  function shake(time, n, step, position) {
    if (SHAKER(position) < 0.01) return;
    shaker.triggerAttackRelease(0.04, time, SHAKE[step % 4] * (0.85 + 0.15 * hash(n, 0, 5)));
  }

  // The last chord: vibes with a high E on top, the low A, and marimba
  // L's final A (it comes from the pattern, on this same 16th).
  function finalChord(time) {
    [...CHORDS.A.vibes, "E5"].forEach((note, i) => vibes.triggerAttackRelease(note, 2.2, time + i * 0.045, 0.5));
    lowMarimba.triggerAttackRelease("A2", 1.2, time, 0.7);
  }

  // ── The conductor: runs on every 16th note ──────────────────
  add(
    everyStep(({ time, bar, step }) => {
      if (bar >= info.length) return;
      const n = bar * 16 + step;
      const position = n / 16;
      const section = sectionAt(info, bar);
      const harmony = harmonyAt(bar);

      // Follow the automation lanes.
      const glide = steps(1);
      left.level.gain.rampTo(MARIMBAS(position), glide, time);
      right.level.gain.rampTo(MARIMBAS(position) * MARIMBA_R(position), glide, time);
      marimbaTone.frequency.rampTo(MARIMBA_TONE(position), glide, time);
      marimbaSpace.gain.rampTo(MARIMBA_SPACE(position), glide, time);
      highClarinet.level.gain.rampTo(HIGH_CLARINET(position), glide, time);
      lowClarinet.level.gain.rampTo(LOW_CLARINET(position), glide, time);
      shakerGain.gain.rampTo(SHAKER(position), glide, time);
      fade.gain.rampTo(MASTER * FADE_OUT(position), glide, time);

      marimbas(time, n, position);
      lowPulse(time, bar, step, position, harmony.chord);
      bassPulse(time, n, step, position, section, harmony.chord);
      vibesChord(time, bar, step, harmony);
      vibesAnswer(time, bar, step, harmony);
      vibesRun(time, bar, step);
      clarinetBreath(highClarinet, HIGH_CLARINET, 2, "high", time, bar, step, harmony);
      clarinetBreath(lowClarinet, LOW_CLARINET, 4, "low", time, bar, step, harmony);
      shake(time, n, step, position);
      if (bar === FINAL_BAR && step === 0) finalChord(time);
    }),
  );

  return dispose;
}
