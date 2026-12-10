// ─────────────────────────────────────────────────────────────
//  Cartridge: an 8-bit game soundtrack in C major.
//
//  About three minutes at 150 bpm, played as one trip through a game:
//  the title screen, two runs through the first level, a creepy
//  underground stage, a boss fight, a victory lap a whole step higher
//  and the end credits.
//
//  It imitates the four sound channels of an old game console:
//    • two pulse (square) waves for the tunes. The duty cycle (how wide
//      the pulse is: 50%, 25% or 12.5%) changes the tone from hollow to
//      nasal to thin, and long notes get a delayed vibrato.
//    • a triangle wave for the bass
//    • a noise channel for hats, snares and cymbals, plus a triangle that
//      drops in pitch for the kick and toms
//  and the classic tricks: fast arpeggios that fake chords, and an "echo"
//  that is really a second, quieter voice playing the lead a little late.
//
//  Form (bars):
//     0  Title        fanfare on the main motif, a "press start" chime
//     8  Level 1      the main theme (A: C Bb F G, B: Am F C G)
//    24  Level 1-2    the theme ornamented, in harmony; then a bridge with
//                     a call-and-response counter-melody and a warp-pipe
//                     slide down into...
//    40  Underground  A minor, sparse staccato and lots of echo
//    56  Boss         A minor: a galloping riff, a soaring melody over it,
//                     then everything at once, and an explosion
//    80  Victory      the theme again, a whole step up in D major
//    96  Credits      half-time, the motif slowed down, a minor iv chord
//                     for the wistful bit, and a last chime
//
//  Everything is driven by one function that runs on every 16th note
//  (the conductor, at the bottom), so you can jump anywhere and it
//  plays right. Slow changes are drawn as automation lanes.
// ─────────────────────────────────────────────────────────────
import * as Tone from "tone";
import { automation, collector, everyStep, hit, lineAt, sectionAt, steps } from "../lib/music.js";

export const info = {
  title: "Cartridge",
  description:
    "Chiptune in C major: a cheerful 8-bit game theme with pulse leads, a triangle bass, an A minor boss fight and a key change up.",
  style: "Chiptune", // a short label for the song list
  bpm: 150,
  tags: ["playful", "uplifting", "retro", "opus-5-5-extra"],
  length: 116, // bars, about 3:06
  sections: [
    { name: "Title", start: 0, type: "title" },
    { name: "Level 1", start: 8, type: "level" },
    { name: "Level 1-2", start: 24, type: "level", variation: true },
    { name: "Underground", start: 40, type: "underground" },
    { name: "Boss", start: 56, type: "boss" },
    { name: "Victory", start: 80, type: "victory", transpose: 2 },
    { name: "Credits", start: 96, type: "credits" },
  ],
};

// ── Pulse waves ──────────────────────────────────────────────
// The duty cycle is how much of each cycle the pulse is "up":
//   HALF     50%:   hollow and soft (a plain square wave)
//   QUARTER  25%:   the classic bright, nasal lead
//   EIGHTH   12.5%: thin and reedy
// They're built from harmonics rather than by squaring off a wave
// (which aliases into gritty overtones on high notes). A pulse with duty
// d has harmonics of size |2·sin(n·π·d) / (n·π)|; 32 of them is plenty,
// and the browser leaves out any too high for the sample rate.
const HALF = "half";
const QUARTER = "quarter";
const EIGHTH = "eighth";
const pulsePartials = (d) =>
  Array.from({ length: 32 }, (_, i) => Math.abs((2 * Math.sin((i + 1) * Math.PI * d)) / ((i + 1) * Math.PI)));
const WAVES = {
  [HALF]: { type: "square" },
  [QUARTER]: { type: "custom", partials: pulsePartials(0.25) },
  [EIGHTH]: { type: "custom", partials: pulsePartials(0.125) },
};
// The browser scales every wave to the same peak, which leaves the narrow
// pulses quieter: these boosts (in dB) even them out.
const TRIM = { [HALF]: 1.5, [QUARTER]: 3, [EIGHTH]: 3.5 };

// ── Notes and chords (plain numbers, no Tone needed) ────────
const PITCH = { C: 0, "C#": 1, Db: 1, D: 2, "D#": 3, Eb: 3, E: 4, F: 5, "F#": 6, Gb: 6, G: 7, "G#": 8, Ab: 8, A: 9, "A#": 10, Bb: 10, B: 11 };

const midiCache = new Map();
/** "G#5" → 80 (a MIDI note number, so notes are easy to move around) */
function midiOf(name) {
  if (!midiCache.has(name)) {
    const [, pitch, octave] = /^([A-G][b#]?)(-?\d)$/.exec(name);
    midiCache.set(name, PITCH[pitch] + (Number(octave) + 1) * 12);
  }
  return midiCache.get(name);
}
const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);

const QUALITY = {
  "": [0, 4, 7],
  m: [0, 3, 7],
  7: [0, 4, 7, 10],
  m7: [0, 3, 7, 10],
  maj7: [0, 4, 7, 11],
  m6: [0, 3, 7, 9],
  "7sus": [0, 5, 7, 10],
};

// A chord name ("Bbm7") becomes: its pitch classes, a bass root between
// Ab1 and G2, and arpeggio notes (a root between G3 and F#4, the chord
// tones above it, and the octave).
const chordCache = new Map();
function chord(name, transpose = 0) {
  const key = `${name}${transpose}`;
  if (!chordCache.has(key)) {
    const [, root, quality] = /^([A-G][b#]?)(.*)$/.exec(name);
    const pc = (PITCH[root] + transpose + 12) % 12;
    const intervals = QUALITY[quality];
    const arpRoot = 55 + ((pc - 7 + 12) % 12);
    chordCache.set(key, {
      pcs: intervals.map((i) => (pc + i) % 12),
      bass: 36 + pc - (pc >= 8 ? 12 : 0),
      arp: [...intervals.map((i) => arpRoot + i), arpRoot + 12],
    });
  }
  return chordCache.get(key);
}

// Chord lists have one entry per bar; "Ab Bb" splits a bar in two halves.
function chordAt(list, bar, step, transpose = 0) {
  const names = list[bar % list.length].split(" ");
  return chord(names[step >= 8 && names.length > 1 ? 1 : 0], transpose);
}

// The nearest chord tone at least a minor third under a melody note:
// pulse 2 uses this to play in harmony under the lead.
function below(midi, c) {
  for (let m = midi - 3; m > midi - 12; m--) if (c.pcs.includes(m % 12)) return m;
  return midi - 12;
}

// A repeatable "random" number in [0, 1): the same bar always plays the same way.
function hash(bar, step, salt = 0) {
  let h = Math.imul(bar + 1, 73856093) ^ Math.imul(step + 1, 19349663) ^ Math.imul(salt + 1, 83492791);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// ── Harmony ──────────────────────────────────────────────────
const TITLE_CHORDS = ["C", "C", "Ab", "Bb", "C", "C", "F", "G"];
// A: I – bVII – IV – V, ending with the heroic bVI – bVII – I.  B: the minor side.
const THEME_A = ["C", "Bb", "F", "G", "C", "Bb", "Ab Bb", "C"];
const THEME_B = ["Am", "F", "C", "G", "Am", "F", "Dm", "G"];
const BRIDGE = ["F", "G", "Em", "Am", "Dm", "G", "E", "E"]; // ends on E, the door to A minor
const LEVEL_CHORDS = [...THEME_A, ...THEME_B];
const LEVEL2_CHORDS = [...THEME_A, ...BRIDGE];
const UNDER_CHORDS = ["Am", "Am", "F", "E", "Am", "Am", "Dm", "E", "Am", "Am", "F", "E", "Dm", "F", "E", "E"];
const BOSS_CHORDS = ["Am", "Am", "F", "G", "Am", "Am", "Bb", "E"];
const CREDIT_CHORDS = [
  "Dmaj7", "Dmaj7", "Bm7", "Bm7", "Gmaj7", "Gmaj7", "Gm6", "Gm6",
  "Dmaj7", "Dmaj7", "Bm7", "Bm7", "Em7", "Em7", "A7sus", "A7",
  "Gmaj7", "Gm6", "D", "D",
];

// ── Melodies ─────────────────────────────────────────────────
// One 16th note per token: "-" holds, "." is silence. One line per bar.
// The main motif is the first bar of the theme: E – G – high C, falling back.

const TITLE_MELODY = [
  "E5  -  -  G5  -  -  C6  -  -  -  -  -  -  -  -   -",
  ".   .  .  .   .  .  .   .  G5 -  C6 -  E6 -  D6  -",
  "C6  -  -  -   -  -  -   -  -  -  -  -  Eb5 - Ab5 -",
  "Bb5 -  -  -   -  -  -   -  -  -  -  -  D6  -  -   -",
  "E6  -  -  -   -  -  -   -  -  -  -  -  -   -  -   -",
  ".   .  .  .   .  .  .   .  .  .  .  .  .   .  .   .",
  "F5  -  A5 -   C6 -  -   -  -  -  -  -  .   .  .   .",
  "D6  -  -  -   -  -  -   -  B5 -  -  -  G5  -  -   -",
];

const THEME_A_MELODY = [
  "E5  -  -  G5  -  -  C6  -  -   -  B5  -  G5  -  -  -",
  "F5  -  -  D5  -  -  Bb4 -  -   -  C5  -  D5  -  F5 -",
  "A5  -  G5 -   F5 -  -   -  C5  -  -   -  D5  -  E5 -",
  "G5  -  -  -   -  -  -   -  -   -  F5  -  E5  -  D5 -",
  "E5  -  -  G5  -  -  C6  -  -   -  B5  -  G5  -  -  -",
  "F5  -  -  D5  -  -  Bb4 -  -   -  C5  -  D5  -  F5 -",
  "Eb5 -  -  Ab5 -  -  C6  -  D6  -  -   Bb5 -  -  F5 -",
  "E5  -  G5 -   C6 -  -   -  -   -  -   -  .   .  .  .",
];

// The same 8 bars with ornaments: 16th-note pickups, higher answers, a long high E.
const THEME_A2_MELODY = [
  "E5  -  -  G5  -  -  C6  -  -   -  B5  -  G5  -  E5 G5",
  "F5  -  -  D5  -  -  Bb4 -  -   -  C5  D5 F5  -  Bb5 -",
  "A5  -  G5 -   F5 -  -   -  C6  -  -   -  A5  -  F5 -",
  "G5  -  -  -   -  -  -   -  D6  -  C6  -  B5  -  A5 -",
  "E5  -  -  G5  -  -  C6  -  -   -  E6  -  D6  -  C6 -",
  "D6  -  -  Bb5 -  -  F5  -  -   -  G5  -  A5  -  Bb5 -",
  "C6  -  -  Ab5 -  -  Eb5 -  D6  -  -   Bb5 -  -  F5 -",
  "G5  -  C6 -   E6 -  -   -  -   -  -   -  -   -  -  -",
];

const THEME_B_MELODY = [
  "A5  -  -  -   E5 -  A5  -  B5  -  C6  -  B5  -  A5 -",
  "F5  -  -  -   -  -  -   -  .   .  A5  -  G5  -  F5 -",
  "E5  -  -  -   C5 -  E5  -  G5  -  E5  -  G5  -  C6 -",
  "B5  -  -  -   -  -  -   -  D6  -  -   -  B5  -  -  -",
  "C6  -  -  -   B5 -  A5  -  E5  -  -   -  A5  -  B5 -",
  "C6  -  -  -   A5 -  F5  -  C5  -  -   -  F5  -  A5 -",
  "F5  -  -  -   -  -  E5  -  D5  -  -   -  E5  -  F5 -",
  "G5  -  -  -   -  -  -   -  -   -  -   -  D5  -  F5 -",
];

// Level 1-2 bridge: the lead calls, pulse 2 answers in the gaps.
const BRIDGE_MELODY = [
  "F5  -  A5 -   C6 -  -   -  .   .  .   .  .   .  .  .",
  "G5  -  B5 -   D6 -  -   -  .   .  .   .  .   .  .  .",
  "E5  -  G5 -   B5 -  -   -  C6  -  B5  -  G5  -  E5 -",
  "A5  -  -  -   -  -  -   -  -   -  -   -  .   .  .  .",
  "D5  -  F5 -   A5 -  -   -  .   .  .   .  .   .  .  .",
  "D5  -  G5 -   B5 -  -   -  .   .  .   .  .   .  .  .",
  "G#5 -  -  -   -  -  -   -  B5  -  -   -  -   -  -  -",
  "E6  -  -  -   -  -  -   -  .   .  .   .  .   .  .  .",
];
const BRIDGE_COUNTER = [
  ".   .  .  .   .  .  .   .  A5  G5 F5  E5 F5  -  C5 -",
  ".   .  .  .   .  .  .   .  B5  A5 G5  F5 G5  -  D5 -",
  ".   .  .  .   .  .  .   .  .   .  .   .  .   .  .  .",
  ".   .  .  .   .  .  .   .  .   .  .   .  E5  D5 C5 B4",
  ".   .  .  .   .  .  .   .  A5  G5 F5  E5 D5  -  A4 -",
  ".   .  .  .   .  .  .   .  G5  F5 D5  B4 G4  -  B4 -",
  "E5  -  -  -   -  -  -   -  G#5 -  -   -  -   -  -  -",
  ".   .  .  .   .  .  .   .  .   .  .   .  .   .  .  .",
];

// Underground: short, sneaky notes with room for the echo to answer.
const UNDER_PHRASE = [
  "A4  .  .  C5  .  .  E5  .  D5  .  C5  .  .   .  .  .",
  ".   .  .  .   .  .  .   .  E5  .  F5  .  E5  .  C5 .",
  "A4  .  .  C5  .  .  F5  .  E5  .  C5  .  .   .  .  .",
  "B4  .  .  .   G#4 . .   .  E4  -  -   -  .   .  .  .",
];
const UNDER_MELODY = [
  ...UNDER_PHRASE,
  "A4  .  .  C5  .  .  E5  .  A5  .  G5  .  E5  .  .  .",
  ".   .  .  .   .  .  .   .  C5  .  D5  .  E5  .  .  .",
  "F5  .  .  E5  .  .  D5  .  A4  .  .   .  D5  .  .  .",
  "G#4 -  -  -   -  -  -   -  B4  -  -   -  -   -  -  -",
  ...UNDER_PHRASE,
  "D5  .  .  F5  .  .  A5  .  G5  .  F5  .  .   .  .  .",
  "C5  .  .  F5  .  .  A5  .  C6  .  A5  .  .   .  .  .",
  "B5  -  -  -   -  -  -   -  G#5 -  -   -  -   -  -  -",
  ".   .  .  .   .  .  .   .  .   .  .   .  .   .  .  .", // the alarm goes off
];

// Boss: a galloping riff full of half steps (F against E, G# against A)...
const BOSS_RIFF = [
  "A4  -  A5 -   E5 A4 F5  -  E5  -  D5  -  C5  -  B4 -",
  "C5  -  A4 -   E5 -  A4  -  F5  -  E5  -  G#5 -  -  -",
  "A5  -  F5 -   C6 -  F5  -  B5  -  F5  -  A5  -  G5 -",
  "G5  -  D5 -   B5 -  D5  -  D6  -  -   -  C6  -  B5 -",
  "A4  -  A5 -   E5 A4 F5  -  E5  -  D5  -  C5  -  B4 -",
  "C5  -  A4 -   E5 -  A4  -  F5  -  E5  -  A5  -  C6 -",
  "D6  -  -  -   Bb5 - F5  -  D5  -  F5  -  Bb5 -  D6 -",
  "E6  -  D6 -   B5 -  G#5 -  F5  -  E5  -  D5  -  B4 -",
];
// ...and a long-note melody that soars over it.
const BOSS_MELODY = [
  "E5  -  -  -   -  -  -   -  A5  -  -   -  -   -  -  -",
  "C6  -  -  -   B5 -  -   -  A5  -  -   -  G#5 -  -  -",
  "A5  -  -  -   -  -  -   -  -   -  -   -  F5  -  -  -",
  "G5  -  -  -   -  -  -   -  D5  -  -   -  G5  -  B5 -",
  "C6  -  -  -   -  -  -   -  E6  -  -   -  -   -  -  -",
  "D6  -  -  -   C6 -  -   -  B5  -  -   -  C6  -  -  -",
  "D6  -  -  -   -  -  -   -  F5  -  -   -  Bb5 -  -  -",
  "G#5 -  -  -   -  -  -   -  -   -  -   -  B5  -  -  -",
];

const LEVEL_MELODY = [...THEME_A_MELODY, ...THEME_B_MELODY];
const LEVEL2_MELODY = [...THEME_A2_MELODY, ...BRIDGE_MELODY];
const VICTORY_MELODY = [...THEME_A2_MELODY, ...THEME_B_MELODY]; // played a whole step up

// Credits: two bars per line, so notes can ring across the bar line.
// It opens with the motif at half speed (F# – A – high D in D major).
const CREDITS_MELODY = [
  "F#5 - - - - - A5  - - - - - D6  - - - | -   - - - C#6 - - - A5  - - - -   - - -",
  "B5  - - - - - A5  - - - - - F#5 - - - | -   - - - -   - - - D5  - - - E5  - F#5 -",
  "G5  - - - - - B5  - - - - - D6  - - - | -   - - - B5  - - - A5  - - - G5  - - -",
  "Bb5 - - - - - -   - - - - - A5  - - - | G5  - - - -   - - - -   - - - E5  - - -",
  "F#5 - - - - - A5  - - - - - D6  - - - | -   - - - E6  - - - D6  - - - A5  - - -",
  "D6  - - - - - C#6 - - - - - B5  - - - | -   - - - -   - - - F#5 - - - A5  - - -",
  "G5  - - - - - B5  - - - - - E6  - - - | -   - - - D6  - - - B5  - - - G5  - - -",
  "A5  - - - - - -   - - - - - -   - - - | C#6 - - - -   - - - B5  - - - G5  - - -",
  "B5  - - - - - -   - A5  - - - G5  - - - | Bb5 - - - - - - - A5 - - - - - - -",
  "F#5 - - - A5  - - - D6  - - - - - - - | -   - - - -   - - - .   . . . .   . . .",
];

// ── Bass (triangle) ──────────────────────────────────────────
// Numbers are semitones above the chord's root, "~" is a lead-in note
// a half step under the next chord's root.
const BASS = {
  bounce: "0 - 12 . 0 - 12 . 0 - 12 . 0 - 12 .", // octave jumps in 8ths
  bounce2: "0 - 12 . 7 - 12 . 0 - 12 . 7 - ~ .", // adds the fifth and a lead-in
  drive: "0 - 12 0 . 0 12 . 0 - 12 0 7 . ~ .", // pushy 16ths
  walk: "0 . . . 12 . . . 7 . . . 12 . ~ .", // sparse plucks
  pulse: "0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0", // nervous 16ths before the boss
  boss: "0 . 0 12 0 . 0 12 0 . 0 12 0 12 ~ .", // galloping
  half: "0 - - - - - - - 7 - - - - - - -", // Credits: half notes
  half2: "0 - - - - - - - 12 - - - 7 - - -",
  whole: "0 - - - - - - - - - - - - - - -",
  stop: "0 - - - - - - - . . . . . . . .",
  end: "0 - - - - - - - - - - - . . . .",
};
const TITLE_BASS = [
  BASS.whole,
  "0 - - - - - - - 7 - - - 12 - - -",
  BASS.whole,
  BASS.whole,
  BASS.whole,
  "0 - - - - - - - 7 - - - 12 - - -",
  BASS.bounce,
  "0 - - - 2 - - - 4 - - - 5 - - -", // G A B C: walking up into Level 1
];

// ── Arpeggios: fast runs over the chord notes that fake a chord ──
// rate: notes per 16th (2 = 32nds, 0.5 = 8ths). order: which chord note
// (0 = root ... last = octave). octave: shift up in semitones.
const ARP_MODES = {
  shimmer: { rate: 2, order: [0, 1, 2, 3], octave: 12 },
  run: { rate: 1, order: [0, 1, 2, 3, 2, 1, 2, 3], octave: 0 },
  chug: { rate: 2, order: [0, 1, 2], octave: 12 },
  slow: { rate: 0.5, order: [0, 1, 2, 3, 4, 3, 2, 1], octave: 0 },
};

// ── Drum grooves (x = hit, o = soft) ─────────────────────────
// Each list cycles bar by bar, so a 2-entry list alternates.
const GROOVES = {
  level: {
    kick: ["x... ..x. x... ....", "x... ..x. x.x. ...."],
    snare: [".... x... .... x..."],
    hats: ["x.x. x.x. x.x. x.x."],
  },
  levelB: {
    kick: ["x... ..x. x... ....", "x... ..x. x.x. ..x."],
    snare: [".... x... .... x...", ".... x... .... x..o"],
    hats: ["x.xo x.x. x.xo x.x.", "x.xo x.x. x.xo x.xx"],
  },
  drive: {
    kick: ["x... ..x. x... ..x.", "x... ..x. x..x ..x."],
    snare: [".... x..o .... x...", ".... x... ..o. x.oo"],
    hats: ["xoxo xoxo xoxo xoxo", "xoxo xoxo xoxo xoxx"],
  },
  cave: {
    kick: ["x... .... .... ....", "x... .... ..x. ...."],
    snare: [".... .... x... ...."],
    hats: [".... ..o. .... ..o.", ".... ..o. .... o.o."],
  },
  caveB: {
    kick: ["x... .... ..x. ....", "x... ..x. ..x. ...."],
    snare: [".... .... x... ....", ".... .... x... ..o."],
    hats: ["..x. ..x. ..x. ..x.", "..x. ..x. ..x. .xx."],
  },
  boss: {
    kick: ["x... x... x... x..."],
    snare: [".... x... .... x...", ".... x... .... x...", ".... x... .... x...", ".... x... x.x. xxxx"],
    hats: ["xoxo xoxo xoxo xoxo"],
  },
  bossB: {
    kick: ["x... x... x... x..x", "x... x..x x... x.x."],
    snare: [".... x... .... x...", ".... x..o .... x...", ".... x... .... x..o", ".... x... x.xx xxxx"],
    hats: ["xoxx xoxx xoxx xoxx", "xoxo xoxx xoxo xxxx"],
  },
  credits: {
    kick: ["x... .... .... ....", "x... .... ..x. ...."],
    snare: [".... .... x... ...."],
    hats: ["x.o. x.o. x.o. x.o.", "x.o. x.o. x.o. x.oo"],
  },
};

// Tom fill over the second half of a bar: triangle toms tumbling down.
const FILL = "x.x. xxxx";
const TOMS = ["E3", "E3", "C3", "C3", "A2", "G2", "F2", "D2"];

// ── Automation ───────────────────────────────────────────────
// [bar, value] points; the conductor reads these on every 16th note.
// Repeating a bar makes an instant jump.

// The whole mix goes through a lowpass to tame the square waves. It
// darkens as you go down the pipe, opens up again before the boss,
// and closes at the very end.
const BUS_CUTOFF = automation(
  [[0, 4500], [39, 4500], [40, 3500], [48, 3500], [55, 4500], [113, 4500], [116, 2500]],
  { exponential: true },
);

// How much of the pulses goes to the room reverb: dry for the levels,
// a cave for the underground, a little wider for the credits.
const REVERB_SEND = automation([
  [0, 0.2], [8, 0.12], [39, 0.12], [40, 0.32], [55, 0.32], [56, 0.1], [80, 0.12], [96, 0.22], [116, 0.3],
]);

const ARP_LEVEL = automation([
  [0, 0.3], [2, 0.75], [7.5, 0.75], [8, 0.45], // Title: the shimmer swells in
  [16, 0.45], [16, 0.6], [24, 0.6], // Level 1
  [24, 0.45], [32, 0.45], [32, 0.55], [39.5, 0.55], [39.5, 0], // Level 1-2
  [48, 0], [54, 0.45], [55, 0.45], [55, 0], [56, 0], // Underground: creeps in
  [56, 0.4], [64, 0.4], [64, 0], [72, 0], [72, 0.7], [79, 0.7], [79, 0], [80, 0], // Boss
  [80, 0.55], [96, 0.55], // Victory
  [96, 0.6], [112, 0.6], [116, 0.4], // Credits
]);

const FADE_OUT = automation([[114, 1], [116, 0.08]], { exponential: true });

export function createSong() {
  const { add, dispose } = collector();

  // ── Mixing ──────────────────────────────────────────────────
  //   pulses ─→ pulseBus ─────────────┐
  //   triangle bass ─→ bassBus ───────┤ (ducks under the kick)
  //   drums ─→ drumBus ───────────────┼→ busFilter (lowpass) ─→ out ─→ speakers
  //   reverb (fed by sends) ──────────┘
  // Square waves are bright: the lowpass at about 4.5 kHz keeps them clean.
  const out = add(new Tone.Gain(1).toDestination());
  const busFilter = add(new Tone.Filter({ type: "lowpass", frequency: 4500, rolloff: -24 }).connect(out));
  const reverb = add(new Tone.Reverb({ decay: 2.2, preDelay: 0.02 }).connect(busFilter));
  const pulseBus = add(new Tone.Gain(1).connect(busFilter));
  const pulseSend = add(new Tone.Gain(0.15).connect(reverb));
  pulseBus.connect(pulseSend);
  const bassBus = add(new Tone.Gain(1).connect(busFilter));
  const drumBus = add(new Tone.Gain(1).connect(busFilter));
  const drumSend = add(new Tone.Gain(0.35).connect(reverb));

  // Smooth sidechain: the bass dips just before each kick and eases back.
  function duck(time, depth = 0.5) {
    const g = bassBus.gain;
    g.cancelAndHoldAtTime(Math.max(0, time - 0.008));
    g.linearRampToValueAtTime(depth, time);
    g.linearRampToValueAtTime(1, time + 0.14);
  }

  // ── Pulse channels ──────────────────────────────────────────
  // One slow sine wobbles the pitch of every pulse voice; each voice has
  // its own depth control, opened only on long notes (delayed vibrato).
  const lfo = add(new Tone.LFO({ frequency: 5.5, min: -1, max: 1 }).start());

  // A wave can't be swapped at an exact moment, so each duty cycle a
  // part needs gets its own voice; `volume` is for a 50% square and the
  // narrower pulses get their TRIM boost on top.
  function pulseVoice({ duty, volume, pan, envelope, vibrato = true }) {
    const synth = add(
      new Tone.Synth({ oscillator: WAVES[duty], envelope, volume: volume - TRIM[HALF] + TRIM[duty] }),
    );
    const level = add(new Tone.Gain(1));
    synth.chain(level, add(new Tone.Panner(pan)), pulseBus);
    let depth = null;
    if (vibrato) {
      depth = add(new Tone.Gain(0));
      lfo.connect(depth);
      depth.connect(synth.detune);
    }
    return { synth, level, depth };
  }

  const leadEnvelope = { attack: 0.004, decay: 0.15, sustain: 0.7, release: 0.05 };
  // Pulse 1: the tune, in all three duty cycles (each note picks one)
  const lead = {
    [HALF]: pulseVoice({ duty: HALF, volume: -17.5, pan: 0, envelope: leadEnvelope }),
    [QUARTER]: pulseVoice({ duty: QUARTER, volume: -17.5, pan: 0, envelope: leadEnvelope }),
    [EIGHTH]: pulseVoice({ duty: EIGHTH, volume: -17.5, pan: 0, envelope: leadEnvelope }),
  };
  // The echo: the tune again on a softer square, a little late, off to one side
  const echo = pulseVoice({ duty: HALF, volume: -18.5, pan: 0.35, envelope: leadEnvelope });
  // Pulse 2 (25%): harmony, counter-melodies and the boss riff down an octave
  const second = pulseVoice({
    duty: QUARTER,
    volume: -21.5,
    pan: -0.3,
    envelope: { attack: 0.004, decay: 0.15, sustain: 0.6, release: 0.05 },
  });
  // The arpeggio voice: thin 12.5% pulses, quiet, its level drawn as a lane
  const arp = pulseVoice({
    duty: EIGHTH,
    volume: -23.5,
    pan: 0.25,
    envelope: { attack: 0.003, decay: 0.04, sustain: 0.5, release: 0.025 },
    vibrato: false,
  });
  // Sound effects: chimes, alarms and pitch slides
  const fx = pulseVoice({
    duty: HALF,
    volume: -21.5,
    pan: 0,
    envelope: { attack: 0.004, decay: 0.05, sustain: 0.9, release: 0.06 },
    vibrato: false,
  });

  // Plays a note on a pulse voice, adding vibrato to long notes.
  // Every change is a short ramp, so nothing clicks.
  function play(voice, midi, length, time, options = {}) {
    const { gate = 0.9, velocity = 0.9, release = 0.05, vibrato = 18 } = options;
    const { synth, depth } = voice;
    const dur = steps(length * gate);
    const long = length >= 6;
    if (depth) {
      depth.gain.cancelAndHoldAtTime(time);
      depth.gain.linearRampToValueAtTime(0, time + 0.02);
      if (long) {
        depth.gain.linearRampToValueAtTime(0, time + 0.2);
        depth.gain.linearRampToValueAtTime(vibrato, time + 0.45);
      }
    }
    synth.envelope.release = release;
    synth.triggerAttackRelease(hz(midi), dur, time, velocity);
  }

  // The lead, plus its echo ({ delay (in 16ths), level } in options.echo).
  // options.duty picks the duty cycle; options.longDuty, if given, is used
  // instead on long notes, so the tone changes when a note is held.
  function leadNote(note, time, options = {}) {
    const { duty = QUARTER, longDuty } = options;
    play(lead[note.length >= 6 && longDuty ? longDuty : duty], note.midi, note.length, time, options);
    if (options.echo) {
      const { delay, level } = options.echo;
      const velocity = (options.velocity ?? 0.9) * level;
      play(echo, note.midi, note.length, time + steps(delay), { ...options, velocity });
    }
  }

  // The note (if any) that starts on this step of a melody, in MIDI.
  function noteIn(lines, index, step, transpose = 0) {
    const n = lines[index] && lineAt(lines[index], step);
    return n && { midi: midiOf(n.note) + transpose, length: n.length };
  }

  function arpeggio(time, bar, step, c, mode, velocity = 1) {
    if (ARP_LEVEL(bar + step / 16) < 0.02) return;
    const { rate, order, octave } = ARP_MODES[mode];
    if (rate < 1 && step % 2) return;
    const count = rate === 2 ? 2 : 1;
    const length = 1 / rate; // in 16ths
    for (let k = 0; k < count; k++) {
      const i = rate < 1 ? step / 2 : step * count + k;
      const midi = c.arp[order[i % order.length] % c.arp.length] + octave;
      const v = velocity * (0.75 + 0.25 * hash(bar, step * 2 + k, 7));
      arp.synth.triggerAttackRelease(hz(midi), steps(length * 0.75), time + steps(k * length), v);
    }
  }

  // Effects: a slide between two notes with a wobble on every 32nd,
  // like a warp pipe (down) or a power-up (up).
  function slide(from, to, time, length, velocity = 0.8, wobble = 1.5) {
    fx.synth.triggerAttackRelease(hz(from), length, time, velocity);
    const n = Math.max(2, Math.round(length / steps(0.5)));
    for (let i = 1; i <= n; i++) {
      const pitch = from + ((to - from) * i) / n + (i % 2 ? wobble : 0);
      fx.synth.frequency.exponentialRampToValueAtTime(hz(pitch), time + (length * i) / n);
    }
  }
  // "Press start": a quick rising arpeggio that rings
  function chime(time) {
    [79, 84, 88, 91].forEach((m, i) =>
      fx.synth.triggerAttackRelease(hz(m), i === 3 ? steps(5) : steps(0.4), time + steps(i * 0.5), 0.7),
    );
  }
  // Boss warning: a two-tone alarm (a tritone apart)
  function alarm(time) {
    for (let i = 0; i < 4; i++) fx.synth.triggerAttackRelease(hz(i % 2 ? 87 : 81), steps(1.5), time + steps(i * 2), 0.6);
  }

  // ── Triangle bass ───────────────────────────────────────────
  const bass = add(
    new Tone.Synth({
      oscillator: { type: "triangle" },
      envelope: { attack: 0.004, decay: 0.08, sustain: 0.85, release: 0.03 },
      volume: -10,
    }).connect(bassBus),
  );

  function bassLine(time, step, pattern, c, next, { gate = 0.8, velocity = 1 } = {}) {
    const n = lineAt(pattern, step);
    if (!n) return;
    const midi = n.note === "~" ? next.bass - 1 : c.bass + Number(n.note);
    bass.triggerAttackRelease(hz(midi), steps(n.length * gate), time, velocity);
  }

  // ── Drums: noise bursts and dropping triangles ──────────────
  // Kick: a triangle that drops from ~440 Hz to A1 in 45 ms
  const kickSynth = add(
    new Tone.MembraneSynth({
      oscillator: { type: "triangle" },
      pitchDecay: 0.045,
      octaves: 8, // starts at 8x the note's frequency
      envelope: { attack: 0.001, decay: 0.24, sustain: 0, release: 0.05 },
      volume: -8,
    }).connect(drumBus),
  );
  // Snare: a burst of noise plus a short triangle "tock" (also the toms)
  const snareNoise = add(
    new Tone.NoiseSynth({
      noise: { type: "white" },
      envelope: { attack: 0.001, decay: 0.13, sustain: 0 },
      volume: -19,
    }),
  );
  snareNoise.chain(add(new Tone.Filter(1200, "highpass")), drumBus);
  const snareBody = add(
    new Tone.MembraneSynth({
      oscillator: { type: "triangle" },
      pitchDecay: 0.03,
      octaves: 2.5,
      envelope: { attack: 0.001, decay: 0.1, sustain: 0, release: 0.05 },
      volume: -14,
    }).connect(drumBus),
  );
  // Hats: very short, high noise
  const hatNoise = add(
    new Tone.NoiseSynth({
      noise: { type: "white" },
      envelope: { attack: 0.001, decay: 0.04, sustain: 0 },
      volume: -28,
    }),
  );
  hatNoise.chain(add(new Tone.Filter(5000, "highpass")), drumBus);
  // Cymbal: long noise
  const crashNoise = add(
    new Tone.NoiseSynth({
      noise: { type: "white" },
      envelope: { attack: 0.002, decay: 0.9, sustain: 0 },
      volume: -28,
    }),
  );
  const crashFilter = add(new Tone.Filter(2500, "highpass"));
  crashNoise.chain(crashFilter, drumBus);
  crashFilter.connect(drumSend);
  // Explosion: rumbling brown noise with a closing filter (the boss blowing up)
  const boomFilter = add(new Tone.Filter({ type: "lowpass", frequency: 3000, rolloff: -24 }));
  const boom = add(
    new Tone.NoiseSynth({
      noise: { type: "brown" },
      envelope: { attack: 0.003, decay: 1.2, sustain: 0, release: 0.1 },
      volume: -11,
    }),
  );
  boom.chain(boomFilter, drumBus);
  boomFilter.connect(drumSend);

  const kick = (time, v = 1) => {
    kickSynth.triggerAttackRelease("A1", "16n", time, v);
    duck(time, 1 - 0.5 * v);
  };
  const snare = (time, v = 1) => {
    snareNoise.triggerAttackRelease("16n", time, v);
    snareBody.triggerAttackRelease("A2", "32n", time, v * 0.8);
  };
  const tom = (time, note, v = 1) => snareBody.triggerAttackRelease(note, "16n", time, v);
  const hat = (time, v = 1) => hatNoise.triggerAttackRelease("32n", time, v);
  const crash = (time, v = 1) => crashNoise.triggerAttackRelease(0.9, time, v);

  function explode(time, size = 1) {
    const f = boomFilter.frequency;
    f.cancelAndHoldAtTime(time);
    f.exponentialRampToValueAtTime(600 + 3000 * size, time + 0.01);
    f.exponentialRampToValueAtTime(90, time + 1.1);
    boom.triggerAttackRelease(1, time, size);
  }

  function groove(time, bar, step, g, { kick: kv = 1, snare: sv = 1, hats: hv = 1 } = {}) {
    const pick = (list) => list[bar % list.length];
    const k = hit(pick(g.kick), step);
    const s = hit(pick(g.snare), step);
    const h = hit(pick(g.hats), step);
    if (k) kick(time, k * kv);
    if (s && sv) snare(time, s * sv);
    if (h) hat(time, h * hv * (0.8 + 0.2 * hash(bar, step, 3)));
  }

  // Toms rolling down over the last half bar, with noise on top
  function fill(time, step, v = 1) {
    if (step < 8) return;
    const i = step - 8;
    if (i === 0) kick(time, 0.9);
    if (hit(FILL, i)) {
      tom(time, TOMS[i], v * (0.6 + 0.05 * i));
      snareNoise.triggerAttackRelease("32n", time, v * (0.25 + 0.06 * i));
    }
  }

  // ── Sections ────────────────────────────────────────────────
  // Each gets { time, bar, step, section }: section.bar counts from the
  // start of the section.

  function title({ time, bar, step, section }) {
    const b = section.bar;
    const c = chordAt(TITLE_CHORDS, b, step);
    // The fanfare: square-wave lead (switching to 25% on long notes),
    // pulse 2 in harmony underneath, and the echo
    const n = noteIn(TITLE_MELODY, b, step);
    if (n) {
      leadNote(n, time, { duty: HALF, longDuty: QUARTER, echo: { delay: 3, level: 0.35 } });
      play(second, below(n.midi, c), n.length, time, { velocity: 0.5 });
    }
    arpeggio(time, bar, step, c, "shimmer", 0.9);
    bassLine(time, step, TITLE_BASS[b], c, c, { gate: 0.95 });

    // Cymbals on the big chords, the chime, then a roll into Level 1
    if (step === 0 && b <= 4 && b !== 1) {
      crash(time, b === 3 ? 0.5 : 0.85);
      kick(time, 0.9);
    }
    if (b === 5 && step === 0) chime(time);
    if (b >= 4 && b < 6 && step % 4 === 2) hat(time, 0.35);
    if (b === 6) {
      if (step === 0 || step === 8) kick(time, 0.8);
      if (step === 4 || step === 12) snare(time, 0.45);
      if (step % 2 === 0) hat(time, 0.45);
    }
    if (b === 7) {
      if (step === 0) kick(time, 0.9);
      if (step >= 8 || step % 2 === 0) snare(time, 0.3 + step * 0.04);
    }
  }

  // Level 1 and Level 1-2 (section.variation)
  function level({ time, bar, step, section }) {
    const b = section.bar;
    const v = section.variation;
    const B = b >= 8;
    const last = b === section.bars - 1;
    const chords = v ? LEVEL2_CHORDS : LEVEL_CHORDS;
    const c = chordAt(chords, b, step);
    const next = chordAt(chords, b + 1, 0);

    // Lead and pulse 2
    const n = noteIn(v ? LEVEL2_MELODY : LEVEL_MELODY, b, step);
    if (!v) {
      // Level 1: the bright 25% lead; the echo joins for the B half
      if (n) leadNote(n, time, { duty: QUARTER, longDuty: B ? HALF : undefined, echo: B ? { delay: 3, level: 0.3 } : null });
    } else if (!B) {
      // Level 1-2, A: a rounder 50% lead with pulse 2 in harmony
      if (n) {
        leadNote(n, time, { duty: HALF, longDuty: QUARTER });
        play(second, below(n.midi, c), n.length, time, { velocity: 0.55 });
      }
    } else {
      // Level 1-2, bridge: the lead calls, pulse 2 answers
      if (n) leadNote(n, time, { duty: QUARTER, longDuty: EIGHTH, echo: { delay: 3, level: 0.3 } });
      const m = noteIn(BRIDGE_COUNTER, b - 8, step);
      if (m) play(second, m.midi, m.length, time, { velocity: 0.75, gate: 0.8 });
    }

    // Down the pipe: everything stops halfway through the last bar of Level 1-2.
    const pipe = v && last;
    if (!(pipe && step >= 8)) arpeggio(time, bar, step, c, v && B ? "shimmer" : "run");
    const pattern = pipe ? BASS.stop : v && !B ? BASS.drive : B ? BASS.bounce2 : BASS.bounce;
    bassLine(time, step, pattern, c, next);

    // Drums
    if (step === 0 && (b === 0 || b === 8)) crash(time, b === 0 ? 0.9 : 0.5);
    if (pipe) {
      if (step === 0) kick(time);
      if (step < 8 && step % 2 === 0) hat(time, 0.7);
      if (step === 8) slide(76, 52, time, steps(8), 0.8, 2); // E5 down to E3, wobbling
      return;
    }
    if (last && step >= 8) return fill(time, step);
    // The bar before the pipe: a snare build replaces the groove's snare
    // (one synth can't be hit twice at the same moment).
    const build = v && b === 14 && step >= 8;
    if (build && step % 2 === 0) snare(time, 0.35 + (step - 8) * 0.05);
    groove(time, b, step, v ? GROOVES.drive : B ? GROOVES.levelB : GROOVES.level, { snare: build ? 0 : 1 });
  }

  function underground({ time, bar, step, section }) {
    const b = section.bar;
    const c = chordAt(UNDER_CHORDS, b, step);
    const next = chordAt(UNDER_CHORDS, b + 1, 0);

    // Thin 12.5% staccato lead with a loud echo; pulse 2 shadows it
    // underneath in the second half
    const n = noteIn(UNDER_MELODY, b, step);
    if (n) {
      const gate = n.length > 1 ? 0.9 : 0.6;
      leadNote(n, time, { duty: EIGHTH, longDuty: QUARTER, gate, velocity: 0.85, echo: { delay: 3, level: 0.4 } });
      if (b >= 8) play(second, below(n.midi, c), n.length, time, { velocity: 0.45, gate });
    }
    arpeggio(time, bar, step, c, "run", 0.8);
    const tense = b === section.bars - 1;
    bassLine(time, step, tense ? BASS.pulse : BASS.walk, c, next, {
      gate: tense ? 0.7 : 0.5,
      velocity: tense ? 0.6 + 0.4 * (step / 16) : 1,
    });

    // Drums: almost nothing at first, a little more in the second half,
    // then a two-bar build with the alarm and a roar into the boss
    if (b < 8) groove(time, b, step, GROOVES.cave, { snare: 0.5, hats: 0.8 });
    else if (b < 14) groove(time, b, step, GROOVES.caveB, { snare: 0.6 });
    else {
      const progress = ((b - 14) * 16 + step) / 32;
      if (step % 4 === 0) kick(time, 0.75 + 0.25 * progress);
      if (step % (b === 14 ? 2 : 1) === 0) snare(time, 0.25 + 0.5 * progress);
    }
    if (tense && step === 0) alarm(time);
    if (tense && step === 8) slide(69, 45, time, steps(8), 0.9, 3); // the roar: A4 down to A2
  }

  function boss({ time, bar, step, section }) {
    const b = section.bar;
    const c = chordAt(BOSS_CHORDS, b, step);
    const next = chordAt(BOSS_CHORDS, b + 1, 0);
    if (b === section.bars - 1) return defeat(time, step, c);

    // 0: the riff alone.  1: the melody, with the riff an octave down
    // on pulse 2.  2: the riff doubled, the arpeggios and the busiest drums.
    const phase = Math.floor(b / 8);
    const riff = noteIn(BOSS_RIFF, b % 8, step);
    if (phase === 1) {
      const m = noteIn(BOSS_MELODY, b % 8, step);
      if (m) leadNote(m, time, { duty: HALF, longDuty: QUARTER, gate: 0.95, vibrato: 25 });
      if (riff) play(second, riff.midi - 12, riff.length, time, { velocity: 0.45, gate: 0.75 });
    } else if (riff) {
      leadNote(riff, time, { duty: QUARTER, gate: 0.8 });
      if (phase === 2) play(second, riff.midi - 12, riff.length, time, { velocity: 0.6, gate: 0.75 });
    }
    arpeggio(time, bar, step, c, "chug", 0.8);
    bassLine(time, step, BASS.boss, c, next, { gate: 0.7 });

    if (step === 0 && b % 8 === 0) crash(time, b === 0 ? 1 : 0.7);
    groove(time, b, step, phase === 0 ? GROOVES.boss : GROOVES.bossB);
  }

  // The last bar of the boss: three explosions, the boss falling, then
  // a rising slide and a snare roll into the victory.
  function defeat(time, step, c) {
    if (step === 0) {
      kick(time);
      crash(time);
      explode(time, 1);
      slide(93, 57, time, steps(8), 0.7, 3); // A6 tumbling down to A3
      bass.triggerAttackRelease(hz(c.bass), steps(8), time);
      bass.frequency.exponentialRampToValueAtTime(hz(c.bass - 12), time + steps(8));
    }
    if (step === 4) explode(time, 0.7);
    if (step === 8) {
      explode(time, 0.45);
      slide(62, 86, time, steps(8), 0.55, 1); // D4 up to D6: here comes D major
    }
    if (step >= 12) snare(time, 0.4 + (step - 12) * 0.15);
  }

  function victory({ time, bar, step, section }) {
    const b = section.bar;
    const t = section.transpose;
    const c = chordAt(LEVEL_CHORDS, b, step, t);
    const next = chordAt(LEVEL_CHORDS, b + 1, 0, t);
    const n = noteIn(VICTORY_MELODY, b, step, t);
    if (n) {
      leadNote(n, time, { duty: HALF, longDuty: QUARTER, echo: { delay: 3, level: 0.3 } });
      play(second, below(n.midi, c), n.length, time, { velocity: 0.55 });
    }
    arpeggio(time, bar, step, c, b < 8 ? "run" : "shimmer");
    bassLine(time, step, BASS.drive, c, next);

    if (step === 0 && (b === 0 || b === 8)) crash(time, b === 0 ? 1 : 0.6);
    if (b === section.bars - 1 && step >= 8) return fill(time, step, 0.8);
    groove(time, b, step, GROOVES.drive);
  }

  function credits({ time, bar, step, section }) {
    const b = section.bar;
    const c = chordAt(CREDIT_CHORDS, b, step);
    const next = chordAt(CREDIT_CHORDS, b + 1, 0);
    const lastBar = b === section.bars - 1;

    // Soft 50% lead with long releases and a long echo; pulse 2 joins
    // in harmony the second time round
    const n = noteIn(CREDITS_MELODY, Math.floor(b / 2), (b % 2) * 16 + step);
    if (n) {
      leadNote(n, time, {
        duty: HALF,
        gate: 0.95,
        velocity: 0.8,
        release: 0.3,
        echo: { delay: 6, level: 0.45 },
      });
      if (b >= 8 && b < 18) {
        play(second, below(n.midi, c), n.length, time, { velocity: 0.4, gate: 0.95, release: 0.3 });
      }
    }

    // Slow 8th-note arpeggios, then a last rising chime on the final bar
    if (!lastBar) arpeggio(time, bar, step, c, "slow", 0.9);
    else if (step < 4) arp.synth.triggerAttackRelease(hz([74, 78, 81, 86][step]), steps(step === 3 ? 6 : 0.75), time, 0.9);

    const pattern = lastBar ? BASS.end : b === section.bars - 2 ? BASS.whole : b % 2 ? BASS.half2 : BASS.half;
    bassLine(time, step, pattern, c, next, { gate: 0.95 });

    // Half-time drums that drop out for the last chords
    if (b === 0 && step === 0) crash(time, 0.5);
    if (b < 15 || (b === 15 && step < 12)) groove(time, b, step, GROOVES.credits, { kick: 0.85, snare: 0.6, hats: 0.6 });
    else if (b === 15) tom(time, ["C3", "A2", "F2", "D2"][step - 12], 0.5);
    else if (b < 18) {
      if (step === 0) kick(time, 0.6);
      if (step % 4 === 2) hat(time, 0.3);
    } else if (b === 18 && step === 0) {
      kick(time, 0.7);
      crash(time, 0.45);
    }
  }

  const PLAY = { title, level, underground, boss, victory, credits };

  // ── The conductor: runs on every 16th note ──────────────────
  add(
    everyStep(({ time, bar, step }) => {
      if (bar >= info.length) return;
      const section = sectionAt(info, bar);
      const position = bar + step / 16;

      // Follow the automation lanes.
      const glide = steps(1);
      busFilter.frequency.rampTo(BUS_CUTOFF(position), glide, time);
      pulseSend.gain.rampTo(REVERB_SEND(position), glide, time);
      arp.level.gain.rampTo(ARP_LEVEL(position), glide, time);
      out.gain.rampTo(FADE_OUT(position), glide, time);

      PLAY[section.type]({ time, bar, step, section });
    }),
  );

  return dispose;
}
