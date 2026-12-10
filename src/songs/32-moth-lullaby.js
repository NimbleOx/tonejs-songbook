// ─────────────────────────────────────────────────────────────
//  Moth Lullaby: a music-box lullaby in F major, in a lilting 12/8.
//
//  A moth circles a bedside lamp. A small music box plays a tender
//  tune, a celesta sings softly under it, a felt piano rocks the cradle
//  and quiet strings swell in. In the middle the tune turns to D minor
//  and the moth takes flight (fluttering celesta, soft wing-beats that
//  circle the room). Then the tune comes home, the box runs out of
//  spring, slows down and stops.
//
//  Time: the player counts 4/4 bars at 56 bpm, but every beat is split
//  in three, so a bar is 12 triplet eighths: four rocking dotted-quarter
//  beats, the 12/8 lilt. Melodies are written 12 tokens to a bar, and
//  token n of a bar sounds steps(n * 4/3) after the bar starts.
//
//  Form (44 bars at 56 bpm, about 3:09):
//     0  Wind-up          the key is wound (ratchet clicks) and the box
//                         warms up alone, rocking through F, Dm, Bb, C7
//     4  Lullaby          the tune, with the box's own low pins and a
//                         celesta singing a sixth or a tenth below it
//    12  Second Verse     the tune with little turns; the felt piano
//                         comes in (sparse, then rocking), strings swell
//    20  Middle           D minor, the moth's flight: a new, higher tune,
//                         the celesta flutters like wings and soft
//                         wing-beats circle the lamp
//    28  Lullaby Returns  everyone together; in the last phrase the
//                         celesta doubles the tune an octave down
//    36  Winding Down     the box plays the last phrase once more, slower
//                         and slower (the gaps grow, the bpm never
//                         changes), reaches home and stops with a click
//
//  Like Gravity Well, one function (the conductor, at the bottom) runs
//  on every 16th note and works everything out from (bar, step,
//  section), so playback can start at any section. Slow changes are
//  automation lanes (see AUTOMATION).
// ─────────────────────────────────────────────────────────────
import * as Tone from "tone";
import { automation, collector, everyStep, lineAt, sectionAt, steps } from "../lib/music.js";

export const info = {
  title: "Moth Lullaby",
  description:
    "A music-box lullaby in F major with a lilting 12/8 feel: a slightly uneven music box, celesta, felt piano and soft strings, winding down at the end.",
  style: "Lullaby", // a short label for the song list
  bpm: 56,
  swing: 0,
  tags: ["dreamy", "night", "acoustic", "opus-5-5-extra"],
  length: 44, // bars: 44 × 240 / 56 ≈ 3:09
  // Extra fields the conductor reads:
  //   tune      which melody and chords (see TUNES)
  //   box       how hard the box plays its melody (velocity)
  //   pins      the box's own low accompaniment pattern (see PINS), pinLevel its velocity
  //   celesta   what the celesta does in the first and second half of the section
  //   twinkle   little rising celesta ripples at the end of every other bar
  //   piano     felt-piano pattern for the first and second half (see PIANO)
  //   ticks     how loud the box's mechanism ticks
  //   fill      a celesta ripple in the last bar, leading into the next section
  sections: [
    { name: "Wind-up", start: 0, tune: "intro", box: 0.62, pins: "half", pinLevel: 0.9, ticks: 1 },
    {
      name: "Lullaby", start: 4, tune: "A", box: 0.86, pins: "rock", pinLevel: 0.85,
      celesta: ["harmony", "harmony"], ticks: 0.6, fill: "rise",
    },
    {
      name: "Second Verse", start: 12, tune: "A2", box: 0.78, pins: "half", pinLevel: 0.6,
      celesta: ["harmony", "harmony"], piano: ["SPARSE", "ROCK"], ticks: 0.45, fill: "fall",
    },
    {
      name: "Middle", start: 20, tune: "B", box: 0.92,
      celesta: ["flutter", "flutter"], piano: ["CHORD", "CHORD"], ticks: 0.5, fill: "lift",
    },
    {
      name: "Lullaby Returns", start: 28, tune: "A", box: 0.85, pins: "rock", pinLevel: 0.5,
      celesta: ["harmony", "octave"], twinkle: true, piano: ["ROCK", "ROCK"], ticks: 0.35,
    },
    { name: "Winding Down", start: 36, windDown: true },
  ],
};

// ── Harmony ──────────────────────────────────────────────────
// Each chord, voiced for every instrument:
//   tones   the chord's notes (any octave), for the celesta's harmony and flutter
//   box     three low pins on the music box comb (C5 to Bb5)
//   pad     the string chord
//   piano   felt piano: a low bass note, a "mid" note and a soft two-note "dyad"
const CHORDS = {
  F: { tones: ["F", "A", "C"], box: ["C5", "F5", "A5"], pad: ["F3", "C4", "F4", "A4"], bass: "F2", mid: "C3", dyad: ["A3", "C4"] },
  Am: { tones: ["A", "C", "E"], box: ["C5", "E5", "A5"], pad: ["E3", "C4", "E4", "A4"], bass: "E2", mid: "A2", dyad: ["A3", "C4"] }, // Am over E: the bass walks down
  Bb: { tones: ["Bb", "D", "F"], box: ["D5", "F5", "Bb5"], pad: ["D3", "Bb3", "D4", "F4"], bass: "D2", mid: "Bb2", dyad: ["F3", "Bb3"] }, // Bb over D
  C7: { tones: ["C", "E", "G", "Bb"], box: ["C5", "E5", "Bb5"], pad: ["E3", "Bb3", "C4", "G4"], bass: "C2", mid: "G2", dyad: ["Bb3", "E4"] },
  Dm: { tones: ["D", "F", "A"], box: ["D5", "F5", "A5"], pad: ["D3", "A3", "D4", "F4"], bass: "D2", mid: "A2", dyad: ["F3", "A3"] },
  Gm7: { tones: ["G", "Bb", "D", "F"], box: ["D5", "G5", "Bb5"], pad: ["G3", "Bb3", "D4", "F4"], bass: "G2", mid: "D3", dyad: ["Bb3", "F4"] },
  // Bb minor with a sixth, borrowed from F minor: the sad, tender turn before home
  Bbm6: { tones: ["Bb", "Db", "F", "G"], box: ["Db5", "F5", "Bb5"], pad: ["F3", "Bb3", "Db4", "G4"], bass: "Bb1", mid: "F2", dyad: ["G3", "Db4"] },
  // For the Middle, in D minor
  Gm: { tones: ["G", "Bb", "D"], box: ["D5", "G5", "Bb5"], pad: ["G3", "Bb3", "D4", "G4"], bass: "G2", mid: "D3", dyad: ["Bb3", "D4"] },
  A7: { tones: ["A", "C#", "E", "G"], box: ["C#5", "E5", "A5"], pad: ["E3", "A3", "C#4", "G4"], bass: "A1", mid: "E2", dyad: ["G3", "C#4"] },
  Bbmaj7: { tones: ["Bb", "D", "F", "A"], box: ["D5", "F5", "A5"], pad: ["F3", "Bb3", "D4", "A4"], bass: "Bb1", mid: "F2", dyad: ["A3", "D4"] },
};

// ── The tunes ────────────────────────────────────────────────
// One string per bar, 12 tokens (triplet eighths) each: a note starts,
// "-" holds it, "." is silence. Chords: one per bar, or two names for a
// bar that changes halfway ("Bbm6 C7").
//
// The tune's rhythm rocks long-short (2 + 1) and keeps coming back to
// the same shape: up, circling, then a leap up to the lamp.
const TUNES = {
  // The box warming up alone: a rocking broken chord, four times
  intro: {
    chords: ["F", "Dm", "Bb", "C7"],
    melody: [
      "F5 A5 C6  F6 - C6  A5 C6  F6  A6 - -",
      "D5 F5 A5  D6 - A5  F5 A5  D6  F6 - -",
      "D5 F5 Bb5 D6 - Bb5 F5 Bb5 D6  F6 - -",
      "E5 G5 Bb5 C6 - Bb5 G5 Bb5 C6  E6 - -",
    ],
  },
  // The lullaby
  A: {
    chords: ["F", "Am", "Bb", "C7", "Dm", "Gm7", "Bbm6 C7", "F"],
    melody: [
      "C6 - A5  C6 - F6   - -  -   E6  - D6",
      "C6 - -   -  - A5   G5 - A5  C6  - -",
      "D6 - Bb5 D6 - G6   - -  -   F6  - D6",
      "E6 - -   -  - D6   C6 - -   -   - .",
      "A5 - F5  A5 - D6   - -  -   C6  - Bb5",
      "A5 - -   -  - Bb5  C6 - D6  F6  - -",
      "F6 - -   Db6 - Bb5 C6 - -   Bb5 - G5",
      "A5 - -   -  - G5   F5 - -   -   - .",
    ],
  },
  // The second verse: the same tune with little turns where it used to hold
  A2: {
    chords: ["F", "Am", "Bb", "C7", "Dm", "Gm7", "Bbm6 C7", "F"],
    melody: [
      "C6 - A5  C6  - F6   - G6  F6  E6  - D6",
      "C6 - -   D6  C6 A5  G5 -  A5  C6  - -",
      "D6 - Bb5 D6  - G6   - A6  G6  F6  - D6",
      "E6 - -   F6  E6 D6  C6 -  -   -   - .",
      "A5 - F5  A5  - D6   - E6  D6  C6  - Bb5",
      "A5 - -   Bb5 A5 Bb5 C6 -  D6  F6  - -",
      "F6 - -   Db6 - Bb5  C6 -  D6  Bb5 - G5",
      "A5 - -   -   - G5   F5 -  -   -   - .",
    ],
  },
  // The Middle, in D minor: longer notes that climb toward the lamp (A6)
  B: {
    chords: ["Dm", "Bb", "Gm", "A7", "Dm", "Bbmaj7", "Gm7 A7", "Dm C7"],
    melody: [
      "A5 - -   -  - D6   F6  - -  E6  - D6",
      "D6 - -   -  - C6   Bb5 - -  A5  - -",
      "G5 - Bb5 D6 - G6   -   - -  F6  - E6",
      "E6 - -   -  - D6   C#6 - -  A5  - -",
      "A5 - -   -  - D6   F6  - -  A6  - G6",
      "F6 - -   -  - D6   A6  - -  G6  - F6",
      "G6 - F6  D6 - Bb5  C#6 - -  E6  - G6",
      "F6 - -   -  - E6   D6  - -  Bb5 - G5",
    ],
  },
};
const tokens = (line) => line.trim().split(/\s+/);
for (const tune of Object.values(TUNES)) {
  tune.melody.forEach((line) => {
    if (tokens(line).length !== 12) throw new Error(`Moth Lullaby: a bar needs 12 tokens: "${line}"`);
  });
}
// The chord sounding at triplet n (0-11) of a tune bar
const chordName = (bar, n) => {
  const names = bar.split(" ");
  return names[Math.min(names.length - 1, Math.floor((n * names.length) / 12))];
};
const isSplit = (bar) => bar.includes(" ");
// The melody note sounding (started or still held) at triplet n, as MIDI
function soundingAt(line, n) {
  const cells = tokens(line);
  for (let i = n; i >= 0; i--) {
    if (cells[i] === ".") return null;
    if (cells[i] !== "-") return midiOf(cells[i]);
  }
  return null;
}

// ── Accompaniment patterns (12 triplets per bar) ─────────────
// The box's own low pins: 0 = lowest pin of the chord, 1 = middle, 2 = top.
// (If that would rub against the note the tune is holding, a lower pin plays.)
const PINS = {
  half: [0, null, null, null, null, null, 1, null, null, null, null, null],
  rock: [0, null, null, 2, null, null, 1, null, null, 2, null, null],
};

// Felt piano: b = bass, m = mid, d = dyad, B = bass and dyad together
const PIANO = {
  SPARSE: "b . . . . .   d . . . . .", // a note on beats 1 and 3
  ROCK: "b . . d . .   m . . d . .", // rocking the cradle
  CHORD: "B . . . . .   m . . d . .", // fuller and darker, for the Middle
};
const pianoSymbols = Object.fromEntries(
  Object.entries(PIANO).map(([name, p]) => {
    const cells = p.replace(/\s/g, "").split("");
    // how many triplets each note lasts: until the next note, or the end of the bar
    const lengths = cells.map((c, i) => {
      if (c === ".") return 0;
      let j = i + 1;
      while (j < 12 && cells[j] === ".") j++;
      return j - i;
    });
    return [name, { cells, lengths }];
  }),
);

// Celesta ripples that lead into the next section: start triplet, notes
const FILLS = {
  rise: { at: 9, notes: ["C5", "F5", "A5", "C6"] }, // into Second Verse
  fall: { at: 8, notes: ["A5", "F5", "D5", "A4"] }, // down into the minor Middle
  lift: { at: 8, notes: ["C5", "E5", "G5", "Bb5", "C6", "E6"] }, // back up into the Lullaby
};

// ── Winding down ─────────────────────────────────────────────
// The last phrase (bars 5-8 of the tune) is played with growing gaps.
// warp() turns "where the note would be" (in triplets from the start of
// Winding Down) into where it actually sounds: at first it's in time,
// then each gap gets longer, until the last note comes about 3.6 times
// later than it should. SLOWING sets how far it winds down.
const LAST_NOTE = 42; // the home note, F5, in triplets from the start of the phrase
const SLOWING = 2.6;
const warp = (u) => u + ((SLOWING / 3) * u ** 3) / LAST_NOTE ** 2;
const TRIPLET = 4 / 3; // one triplet eighth, in 16ths

// ── Little helpers ───────────────────────────────────────────
const LETTERS = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const pitchClass = (name) => (LETTERS[name[0]] + (name[1] === "#" ? 1 : name[1] === "b" ? -1 : 0) + 12) % 12;
const midiOf = (note) => {
  const [, name, octave] = note.match(/^([A-G][#b]?)(-?\d)$/);
  return pitchClass(name) + (Number(octave) + 1) * 12;
};
const hz = (midi, cents = 0) => 440 * 2 ** ((midi - 69 + cents / 100) / 12);
const hzOf = (note) => hz(midiOf(note));

// A deterministic stand-in for Math.random(): the same (a, b, salt)
// always gives the same number between 0 and 1.
function hash(a, b, salt = 0) {
  let h = Math.imul(a + 1, 0x9e3779b1) ^ Math.imul(b + 17, 0x85ebca77) ^ Math.imul(salt + 101, 0xc2b2ae3d);
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d);
  h = Math.imul(h ^ (h >>> 15), 0x846ca68b);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

// The uneven comb: every tooth of the music box is tuned a few cents off,
// always by the same amount, so each note has its own slight sourness.
const toothCents = (midi) => (hash(midi, 3, 7) - 0.5) * 14;

// The celesta's harmony note: a chord tone a sixth below the tune if
// there is one, otherwise a tenth below, otherwise something in between.
const HARMONY_GAPS = [9, 8, 15, 16, 10, 11, 12, 13, 14];
function harmonyBelow(midi, chord) {
  const pcs = chord.tones.map(pitchClass);
  for (const gap of HARMONY_GAPS) if (pcs.includes((midi - gap) % 12)) return midi - gap;
  return midi - 12;
}

// A pin of the chord (0 = lowest), unless it would land on, or a step
// away from, the note the tune is holding: then the lowest pin that keeps
// clear of it (or none).
function pinNote(chord, index, melody) {
  for (const i of [index, 0, 1]) {
    if (melody === null || Math.abs(midiOf(chord.box[i]) - melody) > 2) return chord.box[i];
  }
  return null;
}

// Which triplets (perBar of them in a bar) fall inside 16th-note step
// `step`, and how far (in 16ths) after the step each one starts.
function unitsIn(step, perBar) {
  const size = 16 / perBar;
  const found = [];
  for (let n = Math.ceil(step / size - 1e-9); n * size < step + 1 - 1e-9; n++) {
    found.push({ n, offset: Math.max(0, n * size - step) });
  }
  return found;
}

// ── Automation ───────────────────────────────────────────────
// [bar, value] points; the conductor reads these on every 16th note.

// Strings: in with the Second Verse, fullest when the lullaby returns,
// gone by the end. On top of this every two bars swell in and out (SWELL).
const STRINGS = automation([
  [0, 0], [12, 0], [13, 0.4], [16, 0.62], [20, 0.75], [24, 0.85], [27.5, 0.95],
  [28, 0.88], [35, 0.9], [36.5, 0.7], [41, 0.55], [43, 0.3], [44, 0],
]);
const SWELL = automation([[0, 0.3], [20, 0.45], [28, 0.3], [36, 0.15]]);
const STRING_CUTOFF = automation(
  [[0, 700], [12, 700], [16, 1500], [20, 1350], [26, 1900], [28, 2200], [35, 2200], [38, 1400], [44, 450]],
  { exponential: true },
);

// The moth's wings: a few beats as the Middle approaches, busiest in the
// Middle, a last few flutters as the lullaby returns and as the box slows
const WINGS = automation([
  [0, 0], [18, 0], [19.5, 0.3], [20, 0.55], [24, 0.6], [27, 0.75], [28, 0.35],
  [30, 0.15], [32, 0], [36, 0], [37, 0.2], [39, 0],
]);

// How often the celesta flutters (chance per beat) in the Middle
const FLUTTER = automation([[20, 0.45], [24, 0.6], [27, 0.75]]);

// Echo on the music box: off as it winds down (echoes would give away
// that the tempo is really still steady)
const ECHO = automation([[0, 0.16], [35, 0.16], [36.5, 0]]);

// Music box and celesta levels. They carry the first 12 bars on their own,
// so they sit higher there and make a little room once the piano and
// strings come in.
const BOX_LEVEL = automation([[0, 1], [11.5, 1], [12.5, 0.86]]);
const CELESTA_LEVEL = automation([[0, 1], [11.5, 1], [12.5, 0.85]]);

const MASTER = automation([[0, 1], [43, 1], [44, 0.4]]);

export function createSong() {
  const { add, dispose } = collector();

  // ── Mixing ──────────────────────────────────────────────────
  //   every instrument ─→ out ─→ highpass (no rumble) ─→ speakers
  //   send(x) ─→ reverb ─→ out          echo(x) ─→ delay ─→ out (and reverb)
  const highpass = add(new Tone.Filter(35, "highpass").toDestination());
  const out = add(new Tone.Gain(1).connect(highpass));

  // A soft, medium room: a bedroom with the lamp on
  const reverb = add(new Tone.Reverb({ decay: 4.5, preDelay: 0.025 }));
  reverb.chain(add(new Tone.Filter({ type: "lowpass", frequency: 4800, rolloff: -12 })), add(new Tone.Gain(0.9)), out);
  const send = (amount) => add(new Tone.Gain(amount).connect(reverb));

  // One echo on the beat (a dotted quarter), darker than the dry sound
  const delay = add(new Tone.FeedbackDelay({ delayTime: "4n", feedback: 0.28, wet: 1 }));
  const delayTone = add(new Tone.Filter({ type: "lowpass", frequency: 3200, rolloff: -12 }));
  delay.chain(add(new Tone.Filter(350, "highpass")), delayTone, add(new Tone.Gain(0.6)), out);
  delayTone.connect(send(0.4));

  // ── Music box: FM. A bright "tink" (the modulation dies in 80 ms),
  //    then an almost pure sine tooth ringing away. The Vibrato is the
  //    gentle wobble of an uneven comb; each tooth is also slightly out
  //    of tune (toothCents). Lowpassed so it never gets piercing. ─────
  // (Tone's FMSynth plays its carrier at -10 dB inside, which is why the
  // FM volumes here sit higher than the other instruments'.)
  const boxPan = add(new Tone.Panner(0.08));
  const boxLevel = add(new Tone.Gain(1)); // follows BOX_LEVEL
  const box = add(
    new Tone.PolySynth(Tone.FMSynth, {
      maxPolyphony: 24,
      harmonicity: 3,
      modulationIndex: 2.8,
      oscillator: { type: "sine" },
      modulation: { type: "sine" },
      envelope: { attack: 0.003, decay: 4, sustain: 0, release: 0.5 },
      modulationEnvelope: { attack: 0.002, decay: 0.08, sustain: 0.05, release: 0.3 },
      volume: 0,
    }),
  );
  box.chain(
    add(new Tone.Vibrato({ frequency: 2.3, depth: 0.12 })),
    add(new Tone.Filter({ type: "lowpass", frequency: 6000, rolloff: -24 })),
    boxLevel,
    boxPan,
    out,
  );
  boxPan.connect(send(0.35));
  const boxEcho = add(new Tone.Gain(0.16).connect(delay));
  boxPan.connect(boxEcho);

  const BOX_RING = 1.8; // seconds each tooth is held before its release
  function boxNote(note, time, velocity) {
    const midi = midiOf(note);
    box.triggerAttackRelease(hz(midi, toothCents(midi)), BOX_RING, time, velocity);
  }

  // ── Celesta: softer FM with odd harmonics (harmonicity 4), rounder
  //    and lower than the box, a little to the left ─────────────────
  const celestaPan = add(new Tone.Panner(-0.3));
  const celesta = add(
    new Tone.PolySynth(Tone.FMSynth, {
      maxPolyphony: 24,
      harmonicity: 4,
      modulationIndex: 1.6,
      oscillator: { type: "sine" },
      modulation: { type: "sine" },
      envelope: { attack: 0.005, decay: 3.5, sustain: 0, release: 0.8 },
      modulationEnvelope: { attack: 0.003, decay: 0.25, sustain: 0.1, release: 0.5 },
      volume: -1,
    }),
  );
  const celestaLevel = add(new Tone.Gain(1)); // follows CELESTA_LEVEL
  celesta.chain(add(new Tone.Filter({ type: "lowpass", frequency: 4500, rolloff: -12 })), celestaLevel, celestaPan, out);
  celestaPan.connect(send(0.5));

  const celestaNote = (note, time, velocity, length = 1.6) =>
    celesta.triggerAttackRelease(typeof note === "number" ? hz(note) : hzOf(note), length, time, velocity);

  // A quick run of celesta notes, half a triplet apart (a fill)
  function ripple(time, notes, velocity) {
    notes.forEach((note, i) => {
      celestaNote(note, time + steps(i * TRIPLET * 0.5), velocity * (0.75 + (0.25 * i) / notes.length), 1.2);
    });
  }

  // ── Felt piano: a soft, dark tone. The filter opens a little on each
  //    note and closes again, like a felt hammer: mostly fundamental ──
  const piano = add(
    new Tone.PolySynth(Tone.MonoSynth, {
      maxPolyphony: 16,
      oscillator: { type: "custom", partials: [1, 0.5, 0.22, 0.12, 0.06, 0.03] },
      filter: { type: "lowpass", Q: 0.7, rolloff: -24 },
      envelope: { attack: 0.006, decay: 2.2, sustain: 0.22, release: 1.4 },
      filterEnvelope: { attack: 0.004, decay: 0.7, sustain: 0.35, release: 1.2, baseFrequency: 200, octaves: 2.4 },
      volume: -10.5,
    }),
  );
  const pianoTone = add(new Tone.Filter({ type: "lowpass", frequency: 1500, rolloff: -12 }));
  piano.chain(pianoTone, out);
  pianoTone.connect(send(0.3));

  // The piano sits a hair behind the box, and a chord is rolled gently
  // (bass, then the dyad), so its attacks don't pile up on the box's.
  function pianoPlay(symbol, chord, time, length, velocity) {
    const v = (x) => x * velocity;
    const t = time + 0.008;
    if (symbol === "b") piano.triggerAttackRelease(chord.bass, length, t, v(0.55));
    if (symbol === "B") piano.triggerAttackRelease(chord.bass, length, t, v(0.48));
    if (symbol === "m") piano.triggerAttackRelease(chord.mid, length, t, v(0.42));
    if (symbol === "d" || symbol === "B") {
      const roll = symbol === "B" ? 0.035 : 0.006;
      piano.triggerAttackRelease(chord.dyad[0], length, t + roll, v(0.32));
      piano.triggerAttackRelease(chord.dyad[1], length, t + roll + 0.018, v(0.3));
    }
  }

  // ── Strings: a quiet pad of detuned saws with a slow attack, dark,
  //    through a chorus. stringGain follows STRINGS and the swells. ───
  const stringFilter = add(new Tone.Filter({ type: "lowpass", frequency: 700, rolloff: -24 }));
  const stringGain = add(new Tone.Gain(0));
  const chorus = add(new Tone.Chorus({ frequency: 0.5, delayTime: 3.5, depth: 0.4, spread: 160, wet: 0.5 }).start());
  const strings = add(
    new Tone.PolySynth(Tone.Synth, {
      maxPolyphony: 16,
      oscillator: { type: "fatsawtooth", count: 3, spread: 18 },
      envelope: { attack: 1.4, decay: 0.8, sustain: 0.85, release: 2.4 },
      volume: -17,
    }),
  );
  strings.chain(stringFilter, stringGain, chorus, out);
  chorus.connect(send(0.45));

  // ── Mechanism: very soft clicks (the cylinder's ticking, the ratchet
  //    when it's wound, and the clack when it stops) ─────────────────
  const clicker = add(
    new Tone.NoiseSynth({
      noise: { type: "white" },
      envelope: { attack: 0.001, decay: 0.016, sustain: 0, release: 0.02 },
      volume: -10,
    }),
  );
  const clickTone = add(new Tone.Filter({ type: "bandpass", frequency: 2600, Q: 1.4 }));
  clicker.chain(clickTone, add(new Tone.Filter({ type: "lowpass", frequency: 5000, rolloff: -24 })), out);
  clickTone.connect(send(0.15));

  // The clicker is one (mono) synth, so its notes must come strictly one
  // after another: skip any click that would land on or before the last.
  let lastClick = -1;
  function click(time, velocity) {
    if (time <= lastClick + 0.004) return;
    lastClick = time;
    clicker.triggerAttackRelease(0.02, time, Math.min(1, velocity));
  }

  // Winding the key: two turns, each a quick run of ratchet clicks
  function ratchet(time) {
    for (let turn = 0; turn < 2; turn++) {
      for (let i = 0; i < 7; i++) click(time + steps(turn * 4) + i * 0.052, (0.95 - i * 0.07) * (turn ? 0.85 : 1));
    }
  }

  // ── Moth wings: pink noise in a soft band, fluttered by a fast LFO
  //    (about 17 beats a second) and circling the room (AutoPanner) ───
  const wingsNoise = add(new Tone.Noise({ type: "pink", volume: 0 }));
  const wingsFlap = add(new Tone.Gain(0));
  const wingsLfo = add(new Tone.LFO({ frequency: 17, min: 0, max: 1 }));
  wingsLfo.connect(wingsFlap.gain);
  const wingsGain = add(new Tone.Gain(0));
  const wingsCircle = add(new Tone.AutoPanner({ frequency: 0.22, depth: 0.85 }));
  wingsNoise.chain(
    add(new Tone.Filter({ type: "bandpass", frequency: 950, Q: 1.1 })),
    add(new Tone.Filter({ type: "lowpass", frequency: 2500, rolloff: -12 })),
    wingsFlap,
    wingsGain,
    wingsCircle,
    out,
  );
  wingsCircle.connect(send(0.4));
  // Always-running sources start once; their gains decide when they're heard.
  wingsNoise.start("+0");
  wingsLfo.start("+0");
  wingsCircle.start("+0");

  // ── One triplet of a section on the regular grid ─────────────
  function triplet(t, section, bar, b, n, position) {
    const tune = TUNES[section.tune];
    const chordBar = tune.chords[b];
    const chord = CHORDS[chordName(chordBar, n)];
    const changed = n === 0 || (n === 6 && isSplit(chordBar));
    const half = b < tune.melody.length / 2 ? 0 : 1;

    // The tune on the box, leaning on the beats (n = 0, 3, 6, 9)
    const m = lineAt(tune.melody[b], n);
    if (m) {
      const accent = n % 3 === 0 ? (n === 0 ? 1 : 0.92) : n % 3 === 1 ? 0.8 : 0.86;
      boxNote(m.note, t, section.box * accent * (0.94 + 0.08 * hash(bar, n, 1)));
    }

    // The box's own low pins
    const pin = section.pins && PINS[section.pins][n];
    if (pin !== null && pin !== undefined) {
      const note = pinNote(chord, pin, soundingAt(tune.melody[b], n));
      if (note) boxNote(note, t, 0.42 * section.pinLevel * (0.9 + 0.15 * hash(bar, n, 2)));
    }

    // Celesta: a harmony below the tune, or the tune an octave down
    const mode = section.celesta?.[half];
    if (m && mode === "harmony" && m.length >= 2) {
      celestaNote(harmonyBelow(midiOf(m.note), chord), t + 0.01, (half ? 0.5 : 0.42) * (0.9 + 0.15 * hash(bar, n, 3)));
    }
    if (m && mode === "octave") {
      celestaNote(midiOf(m.note) - 12, t + 0.01, m.length >= 2 ? 0.5 : 0.36);
    }
    // A little rising twinkle at the end of every other bar
    if (section.twinkle && b % 2 === 1 && n === 9) {
      const top = chord.tones.map((name) => midiOf(name + "5")).sort((x, y) => x - y).slice(0, 3);
      ripple(t, top, 0.32);
    }

    // Felt piano
    if (section.piano) {
      const { cells, lengths } = pianoSymbols[section.piano[half]];
      let symbol = cells[n];
      let length = lengths[n];
      if (n === 6 && isSplit(chordBar)) [symbol, length] = ["B", 6]; // a new chord mid-bar
      if (symbol !== ".") {
        pianoPlay(symbol, chord, t, steps(length * TRIPLET) * 1.05, 0.92 + 0.12 * hash(bar, n, 4));
      }
    }

    // Strings: a new chord whenever the harmony changes
    if (changed && (STRINGS(position) > 0.01 || STRINGS(position + 1) > 0.01)) {
      const length = isSplit(chordBar) ? 6 : 12;
      strings.triggerAttackRelease(chord.pad, steps(length * TRIPLET), t, 0.6);
    }

    // The mechanism ticks on every beat, a little harder on 1 and 3
    if (n % 3 === 0) click(t, (n % 6 === 0 ? 0.55 : 0.38) * section.ticks);

    // A celesta ripple at the end of the section, into the next one
    const fill = section.fill && FILLS[section.fill];
    if (fill && section.bar === section.bars - 1 && n === fill.at) ripple(t, fill.notes, 0.4);
  }

  // ── The moth's flight: the celesta flutters in short bursts, two
  //    chord notes trading places six times a beat, like wings ──────
  function flutter(t, section, bar, b, h, position) {
    const beat = Math.floor(h / 6);
    if (section.bar === section.bars - 1 && beat >= 2) return; // make room for the fill
    if (hash(bar, beat, 5) >= FLUTTER(position)) return;
    const tune = TUNES[section.tune];
    const chord = CHORDS[chordName(tune.chords[b], (h / 2) | 0)];
    // chord notes between A4 and A5, and a pair of neighbours among them
    const pool = [];
    for (let m = 69; m <= 81; m++) if (chord.tones.map(pitchClass).includes(m % 12)) pool.push(m);
    const k = Math.floor(hash(bar, beat, 6) * (pool.length - 1));
    const i = h % 6;
    const note = pool[k + (i % 2)];
    const wing = Math.sin((Math.PI * (i + 0.5)) / 6); // each burst swells and fades
    celestaNote(note, t, (0.16 + 0.2 * wing) * (0.85 + 0.3 * hash(bar, h, 7)), 0.6);
  }

  // ── Winding down: everything worked out in advance as a list of
  //    events, each at a warped position (in 16ths from the start of
  //    the section). The conductor plays the ones in each step. ────
  const windDown = (() => {
    const tune = TUNES.A;
    const events = [];
    const at = (u) => warp(u) * TRIPLET;
    const end = (info.length - info.sections.at(-1).start) * 16; // the section's length in 16ths
    for (let k = 0; k < 4; k++) {
      const chordBar = tune.chords[4 + k];
      for (let n = 0; n < 12; n++) {
        const u = k * 12 + n;
        if (u > LAST_NOTE) continue;
        const chord = CHORDS[chordName(chordBar, n)];
        const fade = 1 - (0.35 * u) / LAST_NOTE; // the strikes soften a little as the spring runs down
        const m = lineAt(tune.melody[4 + k], n);
        if (m) {
          events.push({ at: at(u), part: "box", note: m.note, velocity: 0.82 * fade });
          if (u < 24 && m.length >= 2) {
            events.push({ at: at(u), part: "celesta", note: harmonyBelow(midiOf(m.note), chord), velocity: 0.4 * (1 - u / 24) + 0.08 });
          }
        }
        // the box's low pins, rocking on every beat: they fill the growing gaps
        const pin = PINS.rock[n];
        if (pin !== null) {
          const note = pinNote(chord, pin, soundingAt(tune.melody[4 + k], n));
          if (note) events.push({ at: at(u), part: "box", note, velocity: 0.38 * fade });
        }
        // the piano keeps rocking, slower and slower; the home chord is held to the end
        const { cells, lengths } = pianoSymbols.ROCK;
        let symbol = cells[n];
        let length = lengths[n];
        if (n === 6 && isSplit(chordBar)) [symbol, length] = ["B", 6];
        if (u === LAST_NOTE) {
          events.push({ at: at(u), part: "piano", symbol: "B", chord, length: end - 1 - at(u), velocity: 0.75 });
        } else if (symbol !== ".") {
          events.push({ at: at(u), part: "piano", symbol, chord, length: at(u + length) - at(u), velocity: 0.85 * fade + 0.1 });
        }
        // strings change chord with the piano
        if (n === 0 || (n === 6 && isSplit(chordBar))) {
          const next = n === 0 && isSplit(chordBar) ? u + 6 : u + 12;
          const length = next > LAST_NOTE ? end - 1 - at(u) : at(next) - at(u);
          events.push({ at: at(u), part: "strings", chord, length });
        }
        // the ticking slows with everything else
        if (n % 3 === 0) events.push({ at: at(u), part: "tick", velocity: n % 6 === 0 ? 0.5 : 0.36 });
      }
    }
    // ...and when the home note has sounded, the mechanism stops
    events.push({ at: at(LAST_NOTE) + 6, part: "tick", velocity: 0.85 });
    return events.sort((x, y) => x.at - y.at);
  })();

  function playWindDown(event, t) {
    switch (event.part) {
      case "box":
        return boxNote(event.note, t, event.velocity);
      case "celesta":
        return celestaNote(event.note, t + 0.01, event.velocity);
      case "piano":
        return pianoPlay(event.symbol, event.chord, t, steps(event.length) * 1.05, event.velocity);
      case "strings":
        return strings.triggerAttackRelease(event.chord.pad, steps(event.length), t, 0.6);
      case "tick":
        return click(t, event.velocity);
    }
  }

  // ── The conductor: runs on every 16th note ──────────────────
  add(
    everyStep(({ time, bar, step }) => {
      if (bar >= info.length) return;
      const section = sectionAt(info, bar);
      const position = bar + step / 16;

      // Follow the automation lanes.
      const glide = steps(1);
      const swell = 1 - SWELL(position) * (0.5 + 0.5 * Math.cos(Math.PI * position)); // dips on even bars
      stringGain.gain.rampTo(STRINGS(position) * swell, glide, time);
      stringFilter.frequency.rampTo(STRING_CUTOFF(position), glide, time);
      // the wings dart in and out from beat to beat
      const beat = Math.floor(step / 4);
      const dart = 0.35 + 0.65 * hash(bar, beat, 9);
      wingsGain.gain.rampTo(WINGS(position) * dart, glide, time);
      boxEcho.gain.rampTo(ECHO(position), glide, time);
      boxLevel.gain.rampTo(BOX_LEVEL(position), glide, time);
      celestaLevel.gain.rampTo(CELESTA_LEVEL(position), glide, time);
      out.gain.rampTo(MASTER(position), glide, time);

      if (section.windDown) {
        const s = section.bar * 16 + step;
        for (const event of windDown) {
          if (event.at >= s - 1e-9 && event.at < s + 1 - 1e-9) playWindDown(event, time + steps(Math.max(0, event.at - s)));
        }
        return;
      }

      // Winding the key, right at the start
      if (bar === 0 && step === 0) ratchet(time);

      const b = section.bar % TUNES[section.tune].melody.length;
      for (const { n, offset } of unitsIn(step, 12)) triplet(time + steps(offset), section, bar, b, n, position);
      if (section.celesta?.includes("flutter")) {
        for (const { n, offset } of unitsIn(step, 24)) flutter(time + steps(offset), section, bar, b, n, position);
      }
    }),
  );

  return dispose;
}
