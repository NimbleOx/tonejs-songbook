// ─────────────────────────────────────────────────────────────
//  Lime & Linen: bossa nova in D major, 132 bpm, felt in 2.
//
//  A breezy café terrace by the sea: linen shirts, a slice of lime in
//  the glass, an afternoon going nowhere in particular. A nylon-string
//  guitar keeps the bossa pattern going the whole way, a soft bass
//  plays roots and fifths in 2, brushes, a cross-stick clave and a
//  shaker sit underneath, and a breathy flute sings the tune.
//
//  Form (bar numbers count from 0, like info.sections; the player shows +1):
//     0  Intro    the guitar alone: thumb on the low strings, fingers on the chords
//     8  A        the band slips in (bass, clave, shaker, soft kick) and the flute
//                 plays the tune; the brushes join halfway
//    24  A2       the tune with little turns, the guitar busier, the piano answering
//    40  B        the bridge: up a minor third to F major, longer notes, a ringing
//                 guitar and the clave turned around; it slides home via Bbm6 → A7
//    52  A3       home again; the piano answers, then doubles the flute's climb
//    68  Solo     a short piano solo over the A changes, the comping gets busier
//    80  B2       the bridge again, flute and piano in octaves
//    92  Final A  the tune one last time over gentle strings; the last note hangs
//   108  Coda     the band stops on the downbeat, the flute sighs the motif once
//                 more, and the guitar fades out alone on a rolled Dmaj9
//
//  Harmony: the A section is 16 bars of maj9, m9 and 13th chords with
//  chromatic side steps: Cmaj7#11 and B9b13 on the way to Em9, Gm6 →
//  F#m7 → F7#11 walking down to Em9, and Ebmaj7#11 sliding into D.
//  The guitar's four fingers move from chord to chord mostly by half and
//  whole steps (see CHORDS). The bridge's ii-V into F major turns back
//  home through Bbmaj9 → Bbm6 → A7, the minor iv borrowed from F.
//
//  Like Gravity Well, one function (the conductor, at the bottom) runs
//  on every 16th note and works everything out from (bar, step, section),
//  so playback can start at any section. Slow changes (levels, the
//  guitar's tone, the fade) are automation lanes.
// ─────────────────────────────────────────────────────────────
import * as Tone from "tone";
import { automation, collector, everyStep, hit, lineAt, noteAt, sectionAt, steps } from "../lib/music.js";

// role: which statement of the tune an A or B section is (the arrangement
// grows with each one; see aSection and bSection in createSong).
export const info = {
  title: "Lime & Linen",
  description:
    "Bossa nova in D major, 132 bpm in 2: nylon guitar comping, a breathy flute, brushes and a cross-stick clave, a piano solo and gentle strings.",
  style: "Bossa nova", // a short label for the song list
  bpm: 132,
  swing: 0.12, // a breath of lilt on the off 16ths (the shaker), still mostly straight
  tags: ["chill", "acoustic", "global", "jazzy", "opus-5-5-extra"],
  length: 116, // bars: 116 × 240 / 132 ≈ 3:31
  sections: [
    { name: "Intro", start: 0, type: "intro" },
    { name: "A", start: 8, type: "a", role: "first" },
    { name: "A2", start: 24, type: "a", role: "second" },
    { name: "B", start: 40, type: "b", role: "first" },
    { name: "A3", start: 52, type: "a", role: "third" },
    { name: "Solo", start: 68, type: "solo" },
    { name: "B2", start: 80, type: "b", role: "second" },
    { name: "Final A", start: 92, type: "a", role: "last" },
    { name: "Coda", start: 108, type: "coda" },
  ],
};

// ── Harmony ──────────────────────────────────────────────────
// root: the bass note. v: the guitar's four fingers, low to high (the
// thumb adds the root and fifth below in the intro and coda; the bass
// takes them over when the band plays). pedal: keep the bass on the root.
const CHORDS = {
  D9: { root: "D", v: ["F#3", "A3", "C#4", "E4"] }, // Dmaj9
  D9low: { root: "D", v: ["C#3", "F#3", "A3", "E4"] }, // Dmaj9, lower, at cadences
  D69: { root: "D", v: ["F#3", "A3", "B3", "E4"] }, // D6/9
  C7s11: { root: "C", v: ["E3", "G3", "B3", "F#4"] }, // Cmaj7#11, borrowed bVII
  B9b13: { root: "B", v: ["D#3", "A3", "C#4", "G4"] }, // B9(b13), pulling to Em
  Em9: { root: "E", v: ["D3", "G3", "B3", "F#4"] },
  Gm6: { root: "G", v: ["D3", "G3", "Bb3", "E4"] }, // the minor iv
  Gm6D: { root: "D", v: ["G3", "Bb3", "D4", "E4"], pedal: true }, // Gm6 over a D pedal
  Fsm7: { root: "F#", v: ["E3", "A3", "C#4", "F#4"] },
  F7s11: { root: "F", v: ["Eb3", "A3", "B3", "F4"] }, // F7#11, a chromatic step to Em9
  A13: { root: "A", v: ["C#3", "G3", "B3", "F#4"] },
  Fsm11: { root: "F#", v: ["E3", "A3", "B3", "F#4"] },
  B7b9: { root: "B", v: ["D#3", "A3", "C4", "F#4"] },
  Eb7s11: { root: "Eb", v: ["D3", "G3", "A3", "F4"] }, // Ebmaj7#11, slides down into D
  A7b9: { root: "A", v: ["C#3", "G3", "Bb3", "E4"] },
  Am9: { root: "A", v: ["G3", "C4", "E4", "B4"] }, // Am9 → D7b9: ii-V into the bridge
  D7b9: { root: "D", v: ["F#3", "C4", "Eb4", "A4"] },
  // The bridge, in F major
  Gm9: { root: "G", v: ["F3", "Bb3", "D4", "A4"] },
  C13: { root: "C", v: ["E3", "Bb3", "D4", "A4"] },
  F9: { root: "F", v: ["E3", "A3", "C4", "G4"] }, // Fmaj9
  Am7: { root: "A", v: ["G3", "C4", "E4", "A4"] },
  Bb9: { root: "Bb", v: ["F3", "C4", "D4", "A4"] }, // Bbmaj9
  Bbm6: { root: "Bb", v: ["F3", "C4", "Db4", "G4"] }, // Bbm6/9: the bittersweet turn home
  A9sus: { root: "A", v: ["E3", "B3", "D4", "G4"] },
  A7b9B: { root: "A", v: ["E3", "Bb3", "C#4", "G4"] }, // A7b9, voiced to lead out of the bridge
};

// One chord per bar; a pair splits the bar in two (a half note each).
const INTRO = ["D9", "Gm6D", "D9", "Gm6D", "Em9", "Eb7s11", "D9low", ["Em9", "A7b9"]];
const A_CHORDS = [
  "D9", "D69", "C7s11", "B9b13",
  "Em9", "Gm6", "Fsm7", "F7s11",
  "Em9", "A13", "Fsm11", "B7b9",
  "Em9", "Eb7s11", "D9low", null, // null: the turnaround (it depends on what comes next)
];
const TURNAROUND = { home: ["Em9", "A7b9"], bridge: ["Am9", "D7b9"] };
const B_CHORDS = [
  "Gm9", "C13", "F9", "D7b9",
  "Gm9", "C13", "Am7", "D7b9",
  "Bb9", "Bbm6", "A9sus", "A7b9B",
];
// The solo blows over the first eight bars of A, then its last four.
const SOLO_BARS = [0, 1, 2, 3, 4, 5, 6, 7, 12, 13, 14, 15];
const CODA = ["D9", "Gm6D", "D9", "Gm6D", "D9", "Eb7s11", "D9", "D9"];

// ── The guitar ───────────────────────────────────────────────
// Two-bar comping rhythms, one character per 16th: x = chord, o = soft
// ghost chord, "-" let it ring, "." mute it with the palm. A chord struck
// in the last two 16ths before a chord change plays the NEW chord early:
// that anticipation is the heart of the bossa feel.
const COMP = {
  clave: "x-----x-----x--- ....x-----x-----", // dotted quarters: the intro's first bars
  main: "x-..x-x-..x-..x- ..x-x-..x-..x-..", // the bossa pattern
  busy: "x-.ox-x-..x-.ox- ..x-x-.ox-..x-.o", // with ghost strokes in between
  legato: "x-----x---x---x- ----x-----x---..", // the bridge: longer, ringing chords
};
// The thumb (intro and coda only): root on beat 1, fifth on beat 3.
// The coda ends with a slow arpeggio up a Dmaj9 and one last rolled chord.
const CODA_ARPEGGIO = ["D3", "F#3", "A3", "C#4", "E4", "A4", "C#5", "E5"];
const LAST_CHORD = ["D2", "A2", "F#3", "C#4", "E4", "A4"];

// ── Bass ─────────────────────────────────────────────────────
// One character per 16th: 1 = root, 5 = fifth, n = the NEXT bar's root,
// pushed in early and held over the bar line, "~" = the root on beat 1
// (unless the push before it is still ringing), "-" holds.
const BASS = {
  bossa: "~-----5---------", // root, then the fifth a 16th before beat 3
  push: "~-----5-------n-", // ...and the next root pushed in on the "and" of 4
  split: "~-----5-1-----n-", // bars with two chords: the second root on beat 3
  hold: "~---------------", // the coda's downbeat: one long root
};

// ── Drums ────────────────────────────────────────────────────
// Cross-stick clave, two bars: "3-2" in the A sections, turned around in the bridge.
const RIM = {
  32: "x.....x.....x... ....x.....x.....",
  23: "....x.....x..... x.....x.....x...",
};
// Soft kick, following the bass: o = lighter
const KICK = { two: "x.......x.......", push: "x.....o.x.....o." };
// Shaker accents for the four 16ths of a beat
const SHAKER = [0.75, 0.3, 0.6, 0.38];

// ── The tune ─────────────────────────────────────────────────
// One line per bar, one token per 16th: "-" holds, "." is silence.
// The motif is four falling notes on the off-beats (the "and" of 2,
// beat 3, the last 16th of beat 3, the "and" of 4), each landing a
// little before you expect it. It comes back down a step in bar 3, on
// Em9 in bar 9 and again in bar 13.
const A_LINES = [
  ".   .   .   .   .   .   F#5 -   E5  -   -   C#5 -   -   A4  -  ", //  Dmaj9
  "-   -   -   -   B4  -   -   -   -   -   .   .   .   .   .   .  ", //  D6/9
  ".   .   .   .   .   .   E5  -   D5  -   -   B4  -   -   G4  -  ", //  Cmaj7#11
  "-   -   -   -   A4  -   -   -   -   -   .   .   .   .   .   .  ", //  B9b13
  ".   .   .   .   .   .   G4  -   B4  -   -   D5  -   -   E5  -  ", //  Em9
  "-   -   -   -   -   -   -   -   .   .   D5  -   Bb4 -   -   -  ", //  Gm6
  "A4  -   -   -   -   -   -   -   .   .   .   .   .   .   C5  -  ", //  F#m7
  "-   -   -   -   B4  -   -   -   A4  -   -   -   -   -   .   .  ", //  F7#11
  ".   .   .   .   .   .   F#5 -   E5  -   -   D5  -   -   B4  -  ", //  Em9
  "-   -   -   -   C#5 -   -   -   .   .   E5  -   F#5 -   A5  -  ", //  A13
  "-   -   -   -   -   -   B5  -   A5  -   -   -   F#5 -   -   -  ", //  F#m11 (the peak)
  ".   .   .   .   D#5 -   -   -   C5  -   -   -   B4  -   -   -  ", //  B7b9
  ".   .   .   .   .   .   F#5 -   E5  -   -   D5  -   -   -   -  ", //  Em9
  "-   -   -   -   -   -   F5  -   G5  -   -   F5  -   -   E5  -  ", //  Ebmaj7#11
  "-   -   -   -   -   -   -   -   -   -   -   -   .   .   .   .  ", //  Dmaj9 (rests on the 9th)
  ".   .   .   .   .   .   .   .   .   .   .   .   .   .   .   .  ", //  turnaround
];
// A2's little turns around the motif's first notes
const A_TURNS = {
  0: ".   .   .   .   .   .   F#5 G5  F#5 E5  -   C#5 -   -   A4  -  ",
  2: ".   .   .   .   .   .   E5  F#5 E5  D5  -   B4  -   -   G4  -  ",
  8: ".   .   .   .   .   .   F#5 G5  F#5 E5  -   D5  -   -   B4  -  ",
};
// The last time through, the final E5 hangs over the turnaround.
const LAST_ENDING = {
  14: "-   -   -   -   -   -   -   -   -   -   -   -   -   -   -   -  ",
  15: "-   -   -   -   -   -   -   -   .   .   .   .   .   .   .   .  ",
};
const MELODY = {
  first: A_LINES.join("\n"),
  second: A_LINES.map((line, i) => A_TURNS[i] ?? line).join("\n"),
  third: A_LINES.join("\n"),
  last: A_LINES.map((line, i) => LAST_ENDING[i] ?? line).join("\n"),
};

// The bridge: longer notes climbing through F major, then the turn home
// (F on Bbmaj9 becomes the Db of Bbm6, rises to D over A9sus, falls to C#).
const MELODY_B = `
  Bb4 -   -   -   -   -   D5  -   -   -   -   -   F5  -   A5  -
  -   -   -   -   -   -   G5  -   -   -   -   -   E5  -   -   -
  -   -   -   -   -   -   .   .   G5  -   -   -   A5  -   -   -
  F#5 -   -   -   -   -   Eb5 -   -   -   -   -   .   .   D5  -
  -   -   -   -   -   -   F5  -   -   -   -   -   A5  -   Bb5 -
  -   -   -   -   -   -   A5  -   -   -   -   -   G5  -   -   -
  -   -   -   -   -   -   E5  -   -   -   -   -   C5  -   -   -
  .   .   .   .   Eb5 -   -   -   D5  -   -   -   C5  -   A4  -
  -   -   -   -   -   -   C5  -   -   -   -   -   D5  -   F5  -
  -   -   -   -   -   -   Db5 -   -   -   -   -   .   .   .   .
  .   .   .   .   .   .   D5  -   -   -   -   -   E5  -   -   -
  C#5 -   -   -   -   -   -   -   .   .   E5  -   -   -   -   -`;

// The coda: the motif one last time, settling on the 6th
const CODA_FLUTE = `
  .   .   .   .   .   .   F#5 -   E5  -   -   C#5 -   -   A4  -
  -   -   -   -   B4  -   -   -   -   -   -   -   -   -   .   .`;

// ── Piano ────────────────────────────────────────────────────
// The solo: twelve bars that start from the motif (up a third) and
// wander off in eighth notes, chromatic steps leading into each chord.
const SOLO = `
  .   .   .   .   .   .   A5  -   F#5 -   -   E5  -   -   C#5 -
  -   -   B4  -   D5  -   E5  -   F#5 -   A5  -   B5  -   A5  -
  G5  -   -   -   F#5 -   E5  -   D5  -   B4  -   C5  -   D#5 -
  -   -   -   -   C#5 -   B4  -   A4  -   G4  -   -   -   F#4 -
  -   -   G4  -   B4  -   D5  -   F#5 -   -   E5  -   B4  Bb4 -
  -   -   -   -   D5  -   E5  -   G5  -   -   Bb5 -   -   A5  -
  -   -   -   -   -   -   F#5 E5  C#5 -   A4  -   .   .   C5  -
  -   -   B4  -   A4  -   F4  -   Eb4 -   F4  -   A4  -   B4  -
  -   -   -   -   D5  -   F#5 -   A5  -   G5  -   F#5 -   D5  -
  -   -   -   -   F5  -   G5  -   A5  -   Bb5 -   A5  -   F#5 -
  -   -   -   -   E5  -   C#5 -   A4  -   -   -   .   .   .   .
  .   .   C5  -   E5  -   G5  -   F#5 -   Eb5 -   C5  -   A4  -`;

// Answers in the gaps the flute leaves (by bar of the A section)
const FILLS = {
  1: ".   .   .   .   .   .   .   .   .   .   B5  A5  F#5 -   E5  -",
  3: ".   .   .   .   .   .   .   .   .   .   A5  G5  D#5 -   B4  -",
  home: ".   .   .   .   B4  D5  F#5 -   A5  -   G5  -   E5  -   C#5 -", // Em9 → A7b9
  bridge: ".   .   .   .   B4  C5  E5  -   F#5 -   Eb5 -   C5  -   A4  -", // Am9 → D7b9
};

// ── Strings (the final A) ────────────────────────────────────
// A slow inner line that creeps by half steps (C#, C, B, Bb, A in the
// second half) under the flute; the pad holds the guitar's top three notes.
const STRINGS_LINE = `
  A4  -   -   -   -   -   -   -   -   -   -   -   -   -   -   -
  B4  -   -   -   -   -   -   -   A4  -   -   -   -   -   -   -
  B4  -   -   -   -   -   -   -   -   -   -   -   -   -   -   -
  A4  -   -   -   -   -   -   -   -   -   -   -   -   -   -   -
  G4  -   -   -   -   -   -   -   -   -   -   -   -   -   -   -
  -   -   -   -   -   -   -   -   Bb4 -   -   -   -   -   -   -
  A4  -   -   -   -   -   -   -   -   -   -   -   -   -   -   -
  -   -   -   -   -   -   -   -   B4  -   -   -   -   -   -   -
  -   -   -   -   -   -   -   -   -   -   -   -   -   -   -   -
  C#5 -   -   -   -   -   -   -   -   -   -   -   -   -   -   -
  -   -   -   -   -   -   -   -   -   -   -   -   -   -   -   -
  C5  -   -   -   -   -   -   -   -   -   -   -   -   -   -   -
  B4  -   -   -   -   -   -   -   -   -   -   -   -   -   -   -
  Bb4 -   -   -   -   -   -   -   A4  -   -   -   -   -   -   -
  -   -   -   -   -   -   -   -   -   -   -   -   -   -   -   -
  -   -   -   -   -   -   -   -   G4  -   -   -   -   -   -   -`;
const CODA_STRINGS = `
  F#4 -   -   -   -   -   -   -   -   -   -   -   -   -   -   -
  -   -   -   -   -   -   -   -   -   -   -   -   -   -   .   .`;

// ── Automation ───────────────────────────────────────────────
// [bar, value] points; the conductor reads these on every 16th note.

// The guitar on its own (intro and coda) plays out; it steps back on the
// band's downbeat, and a little more for the piano solo.
const GUITAR_LEVEL = automation([
  [0, 2.1], [7.875, 2.1], [8, 1], [67.875, 1], [68, 0.75], [79.875, 0.75], [80, 1],
  [108, 1], [109, 1.6],
]);
// The guitar's tone: warm in the intro, open with the band, darkening as it fades
const GUITAR_CUTOFF = automation([[0, 2600], [8, 3300], [113, 3300], [116, 1600]], { exponential: true });
// Strings swell in at the final A and fade over the coda's first two bars
const STRINGS_LEVEL = automation([[92, 0], [94, 1], [108, 1], [110, 0]]);
// The flute floats further back in the bridges and the coda
const FLUTE_VERB = automation([
  [0, 0.22], [40, 0.22], [41, 0.36], [51, 0.36], [52, 0.22],
  [80, 0.22], [81, 0.36], [91, 0.36], [92, 0.26], [108, 0.26], [109, 0.45],
]);
// The last rolled chord rings out, and the song fades over its final bar
const FADE_OUT = automation([[115, 1], [116, 0.2]], { exponential: true });

// The guitar's decay in seconds (Tone's exponential decay is much shorter
// than its number: 2.4 is about -20 dB after half a second)
const GUITAR_DECAY = 2.4;

// ── Little helpers ───────────────────────────────────────────
const PITCH = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const NAMES = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"];
const midiOf = (name) => {
  const [, letter, accidental, octave] = /^([A-G])(#|b)?(-?\d)$/.exec(name);
  return PITCH[letter] + (accidental === "#" ? 1 : accidental === "b" ? -1 : 0) + 12 * (Number(octave) + 1);
};
const nameOf = (midi) => NAMES[midi % 12] + (Math.floor(midi / 12) - 1);
const shift = (name, semitones) => nameOf(midiOf(name) + semitones);
const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);
const pitchClass = (root) => midiOf(root + "4") % 12;

// Bass roots live between A1 and Ab2, so the lines walk by small steps;
// the fifth goes above the root if it fits under Bb2, otherwise below.
const bassRoot = (chord) => 33 + ((pitchClass(chord.root) - 9 + 12) % 12);
const bassFifth = (chord) => {
  const r = bassRoot(chord);
  return chord.pedal ? r : r + 7 <= 45 ? r + 7 : r - 5;
};
// The guitar thumb plays an octave or so higher, between D2 and C#3.
const thumbRoot = (chord) => 38 + ((pitchClass(chord.root) - 2 + 12) % 12);
const thumbFifth = (chord) => {
  const r = thumbRoot(chord);
  return chord.pedal ? r : r + 7 <= 50 ? r + 7 : r - 5;
};

// A small deterministic "random" number from 0 to 1 for (bar, step, salt),
// so the same bar always plays the same way. Used to humanize velocities.
function hash(bar, step, salt = 0) {
  let h = Math.imul(bar + 1, 73856093) ^ Math.imul(step + 1, 19349663) ^ Math.imul(salt + 1, 83492791);
  h = Math.imul(h ^ (h >>> 15), 2246822519);
  h = Math.imul(h ^ (h >>> 13), 3266489917);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// The two halves of a bar's harmony, [first half, second half], from the
// section it falls in. Plain data, so it's worked out once per bar.
const harmonies = new Map();
function harmonyAt(bar) {
  const b = Math.max(0, Math.min(bar, info.length - 1));
  if (!harmonies.has(b)) {
    const s = sectionAt(info, b);
    const next = info.sections[s.index + 1]?.type;
    const turnaround = TURNAROUND[next === "b" ? "bridge" : "home"];
    let name;
    if (s.type === "intro") name = INTRO[s.bar];
    else if (s.type === "a") name = A_CHORDS[s.bar] ?? turnaround;
    else if (s.type === "solo") name = A_CHORDS[SOLO_BARS[s.bar]] ?? turnaround;
    else if (s.type === "b") name = B_CHORDS[s.bar];
    else name = CODA[s.bar];
    const [first, second = first] = [name].flat();
    harmonies.set(b, [CHORDS[first], CHORDS[second]]);
  }
  return harmonies.get(b);
}
const chordAt = (bar, step) => harmonyAt(bar)[step < 8 ? 0 : 1];
// The chord a stroke on this step belongs to: the next one if it's an anticipation
const strokeChord = (bar, step) =>
  step % 8 < 6 ? chordAt(bar, step) : step < 8 ? harmonyAt(bar)[1] : harmonyAt(bar + 1)[0];

// Which bass pattern a bar uses (null = no bass)
function bassPatternAt(bar) {
  if (bar < 0 || bar >= info.length) return null;
  const s = sectionAt(info, bar);
  let style = null;
  if (s.type === "a") style = s.role === "first" && s.bar < 8 ? "bossa" : "push";
  else if (s.type === "b") style = "bossa";
  else if (s.type === "solo") style = "push";
  else if (s.type === "coda" && s.bar === 0) style = "hold";
  if (!style) return null;
  const [first, second] = harmonyAt(bar);
  return first !== second && style !== "hold" ? BASS.split : BASS[style];
}

export function createSong() {
  const { add, dispose } = collector();
  let firstBar = null; // the bar playback started on (set by the conductor)

  // ── Mixing ──────────────────────────────────────────────────
  //   guitar ─→ guitarBus ──┐
  //   bass ─→ bassBus ──────┤
  //   drums ─→ drumBus ─────┤
  //   flute, piano, strings ┼→ out (the final fade) ─→ +1 dB ─→ speakers
  //   one reverb and one echo, fed by sends ─┘
  const out = add(new Tone.Gain(1)); // carries the final fade
  out.connect(add(new Tone.Volume(1).toDestination())); // and the whole mix, 1 dB up

  const verbIn = add(new Tone.Filter(220, "highpass"));
  const reverb = add(new Tone.Reverb({ decay: 2.3, preDelay: 0.02, wet: 1 }));
  verbIn.chain(reverb, out);
  const verbSend = (amount) => add(new Tone.Gain(amount).connect(verbIn));

  const echoIn = add(new Tone.Filter(300, "highpass"));
  const echo = add(new Tone.FeedbackDelay({ delayTime: "8n.", feedback: 0.22, wet: 1 }));
  const echoTone = add(new Tone.Filter({ type: "lowpass", frequency: 3500, rolloff: -12 }));
  echoIn.chain(echo, echoTone, out);
  echoTone.connect(verbSend(0.25));
  const echoSend = (amount) => add(new Tone.Gain(amount).connect(echoIn));

  const drumBus = add(new Tone.Gain(1));
  drumBus.chain(add(new Tone.Filter({ type: "lowpass", frequency: 9000, rolloff: -12 })), out);
  drumBus.connect(verbSend(0.1));
  const bassBus = add(new Tone.Gain(1).connect(out));

  // ── Guitar: a soft FM pluck through a body resonance and a gentle
  //    chorus. The modulation dies away in a tenth of a second, so each
  //    note starts with a little bite and settles into a round, nylon-y
  //    tone; it rings for about a second, unless the hand damps it (each
  //    stroke's length). FMSynth plays its carrier and modulator 10 dB
  //    down inside, so the index and volume here are higher than they sound. ──
  const guitarBus = add(new Tone.Gain(1).connect(out));
  guitarBus.connect(verbSend(0.16));
  const guitarTone = add(new Tone.Filter({ type: "lowpass", frequency: 2600, rolloff: -12 }));
  const guitar = add(
    new Tone.PolySynth(Tone.FMSynth, {
      harmonicity: 1,
      modulationIndex: 3,
      oscillator: { type: "custom", partials: [1, 0.5, 0.26, 0.13, 0.07, 0.035] },
      modulation: { type: "sine" },
      envelope: { attack: 0.005, decay: GUITAR_DECAY, sustain: 0, release: 0.14 },
      modulationEnvelope: { attack: 0.003, decay: 0.12, sustain: 0.12, release: 0.1 },
      volume: -10.5,
    }),
  );
  guitar.maxPolyphony = 24; // a few chords ringing into each other, plus the thumb
  guitar.chain(
    add(new Tone.Filter({ type: "peaking", frequency: 210, Q: 1, gain: 3 })), // the wooden body
    guitarTone,
    add(new Tone.Filter(65, "highpass")),
    add(new Tone.Chorus({ frequency: 0.6, delayTime: 3.5, depth: 0.3, wet: 0.25 }).start()),
    add(new Tone.Panner(-0.18)),
    guitarBus,
  );

  // A chord, rolled very slightly from the lowest string up (spread in seconds)
  function strum(time, notes, length, velocity, spread = 0.011) {
    notes.forEach((note, i) => {
      const t = time + i * spread;
      guitar.triggerAttackRelease(note, Math.max(0.05, length - i * spread), t, velocity * (0.92 + 0.08 * (i / 3)));
    });
  }

  // The comping: plays the rhythm named by `pattern` (see COMP)
  function comp(time, bar, step, pattern, level = 1) {
    const n = noteAt(COMP[pattern], (bar % 2) * 16 + step);
    if (!n) return;
    const ghost = n.symbol === "o";
    const velocity = level * (ghost ? 0.32 : 0.7) * (0.88 + 0.24 * hash(bar, step, 1));
    strum(time, strokeChord(bar, step).v, steps(n.length) * 0.9, velocity, ghost ? 0.006 : 0.011);
  }

  // The thumb: root on beat 1, fifth on beat 3 (or the second chord's root)
  function thumb(time, bar, step, level = 1) {
    if (step !== 0 && step !== 8) return;
    const [first, second] = harmonyAt(bar);
    const midi = step === 0 ? thumbRoot(first) : first !== second ? thumbRoot(second) : thumbFifth(first);
    guitar.triggerAttackRelease(nameOf(midi), steps(7), time, level * (0.62 + 0.08 * hash(bar, step, 2)));
  }

  // ── Bass: a round, soft upright-ish tone that decays like a plucked
  //    string; roots and fifths in 2. ──────────────────────────────
  const bassSynth = add(
    new Tone.MonoSynth({
      oscillator: { type: "custom", partials: [1, 0.4, 0.15, 0.06] },
      filter: { type: "lowpass", Q: 1, rolloff: -12 },
      envelope: { attack: 0.01, decay: 0.7, sustain: 0.35, release: 0.1 },
      filterEnvelope: { attack: 0.005, decay: 0.18, sustain: 0.4, release: 0.1, baseFrequency: 180, octaves: 2.2 },
      volume: -8,
    }),
  );
  bassSynth.chain(
    add(new Tone.Filter({ type: "lowpass", frequency: 1000, rolloff: -12 })),
    add(new Tone.Filter(32, "highpass")),
    bassBus,
  );

  function bassline(time, bar, step) {
    const pattern = bassPatternAt(bar);
    const n = pattern && noteAt(pattern, step);
    if (!n) return;
    let midi;
    let length = n.length;
    let velocity = 0.8;
    if (n.symbol === "~") {
      // Already sounding if the bar before pushed it in (unless we started right here)
      if (bar !== firstBar && bassPatternAt(bar - 1)?.[14] === "n") return;
      midi = bassRoot(chordAt(bar, step));
      velocity = 0.9;
    } else if (n.symbol === "1") {
      midi = bassRoot(chordAt(bar, step));
    } else if (n.symbol === "5") {
      midi = bassFifth(chordAt(bar, step));
      velocity = 0.68;
    } else {
      // "n": the next bar's root, early, held through its first beat
      midi = bassRoot(harmonyAt(bar + 1)[0]);
      const following = bassPatternAt(bar + 1);
      if (following) length += noteAt(following, 0)?.length ?? 0;
      velocity = 0.85;
    }
    const duration = Math.max(0.08, steps(length) - 0.04);
    bassSynth.triggerAttackRelease(hz(midi), duration, time, velocity * (0.9 + 0.1 * hash(bar, step, 4)));
  }

  // Gentle sidechain: the bass dips a little under each kick.
  function duck(time, depth = 0.65, recover = 0.12) {
    const g = bassBus.gain;
    g.cancelAndHoldAtTime(Math.max(0, time - 0.01));
    g.linearRampToValueAtTime(depth, time);
    g.linearRampToValueAtTime(1, time + recover);
  }

  // ── Drums ───────────────────────────────────────────────────
  // Kick: a soft, low thump that follows the bass
  const kickSynth = add(
    new Tone.MembraneSynth({
      pitchDecay: 0.035,
      octaves: 3,
      envelope: { attack: 0.002, decay: 0.28, sustain: 0, release: 0.05 },
      volume: -15,
    }).connect(drumBus),
  );
  function kick(time, velocity) {
    kickSynth.triggerAttackRelease("A1", 0.2, time, velocity);
    duck(time);
  }

  // Cross-stick: a woody "tock" (a tiny tuned drum) plus a click of noise, a little left
  const rimPan = add(new Tone.Panner(-0.25).connect(drumBus));
  rimPan.connect(verbSend(0.12));
  const rimBody = add(
    new Tone.MembraneSynth({
      pitchDecay: 0.008,
      octaves: 1.2,
      envelope: { attack: 0.001, decay: 0.06, sustain: 0, release: 0.03 },
      volume: -21,
    }).connect(rimPan),
  );
  const rimClick = add(
    new Tone.NoiseSynth({
      noise: { type: "white" },
      envelope: { attack: 0.001, decay: 0.014, sustain: 0, release: 0.01 },
      volume: -30,
    }),
  );
  rimClick.chain(add(new Tone.Filter({ type: "bandpass", frequency: 3000, Q: 1.2 })), rimPan);
  function rim(time, velocity) {
    rimBody.triggerAttackRelease("B4", 0.04, time, velocity);
    rimClick.triggerAttackRelease(0.012, time, velocity);
  }

  // Shaker: soft 16th-note ticks of band-limited noise, a little right
  const shakerSynth = add(
    new Tone.NoiseSynth({
      noise: { type: "white" },
      envelope: { attack: 0.006, decay: 0.05, sustain: 0, release: 0.02 },
      volume: -33,
    }),
  );
  shakerSynth.chain(
    add(new Tone.Filter(4000, "highpass")),
    add(new Tone.Filter({ type: "lowpass", frequency: 6500, rolloff: -12 })),
    add(new Tone.Panner(0.35)),
    drumBus,
  );
  const shake = (time, velocity) => shakerSynth.triggerAttackRelease(0.03, time, velocity);

  // Brushes: taps on the eighths, and a sweep on 2 and 4
  const brushSynth = add(
    new Tone.NoiseSynth({
      noise: { type: "pink" },
      envelope: { attack: 0.003, decay: 0.09, sustain: 0, release: 0.03 },
      volume: -29,
    }),
  );
  brushSynth.chain(add(new Tone.Filter({ type: "bandpass", frequency: 2600, Q: 0.7 })), add(new Tone.Panner(0.12)), drumBus);
  const brush = (time, velocity) => brushSynth.triggerAttackRelease(0.05, time, velocity);

  const swishSynth = add(
    new Tone.NoiseSynth({
      noise: { type: "pink" },
      envelope: { attack: 0.05, decay: 0.2, sustain: 0, release: 0.08 },
      volume: -30,
    }),
  );
  swishSynth.chain(add(new Tone.Filter({ type: "bandpass", frequency: 1500, Q: 0.5 })), drumBus);
  const swish = (time, velocity) => swishSynth.triggerAttackRelease(0.12, time, velocity);

  // A brushed cymbal to mark the start of a section
  const cymbalSynth = add(
    new Tone.NoiseSynth({
      noise: { type: "white" },
      envelope: { attack: 0.003, decay: 1.6, sustain: 0, release: 0.3 },
      volume: -31,
    }),
  );
  const cymbalTone = add(new Tone.Filter({ type: "lowpass", frequency: 7500, rolloff: -12 }));
  cymbalSynth.chain(add(new Tone.Filter(3200, "highpass")), cymbalTone, drumBus);
  cymbalTone.connect(verbSend(0.3));
  const cymbal = (time, velocity) => cymbalSynth.triggerAttackRelease(1.4, time, velocity);

  // Swell: a brush swirl that rises into the bridges and the final A
  const swellFilter = add(new Tone.Filter({ type: "bandpass", frequency: 400, Q: 1 }));
  const swellNoise = add(
    new Tone.NoiseSynth({
      noise: { type: "pink" },
      envelope: { attack: 1, attackCurve: "exponential", decay: 0.05, sustain: 1, release: 0.1 },
      volume: -31,
    }),
  );
  swellNoise.chain(swellFilter, out);
  swellFilter.connect(verbSend(0.4));
  function swell(time, length) {
    swellNoise.envelope.attack = length;
    const f = swellFilter.frequency;
    f.cancelAndHoldAtTime(time);
    f.exponentialRampToValueAtTime(400, time + 0.01);
    f.exponentialRampToValueAtTime(4000, time + length);
    swellNoise.triggerAttackRelease(length, time, 0.7);
  }

  // The kit. d says what plays: { kick, rim, shaker, taps, swish, fill, pickup }.
  // A fill (the last bar of a section) swaps the second half for a brush
  // roll that grows into the next section; a pickup is a short one on beat 4.
  function drums(time, bar, step, d) {
    const filling = d.fill && step >= 8;
    const k = d.kick ? hit(KICK[d.kick], step) : 0;
    if (k && !(filling && step > 8)) kick(time, k * 0.85);
    if (d.rim && !filling && hit(RIM[d.rim], (bar % 2) * 16 + step)) rim(time, 0.8 + 0.2 * hash(bar, step, 2));
    if (d.shaker) shake(time, d.shaker * SHAKER[step % 4] * (0.85 + 0.3 * hash(bar, step, 3)));
    if (filling) brush(time, 0.25 + 0.07 * (step - 8));
    else if (d.pickup && step >= 12) brush(time, 0.3 + 0.1 * (step - 12));
    else if (d.taps && step % 2 === 0) brush(time, d.taps * (step % 4 === 0 ? 0.75 : 0.45) * (0.85 + 0.3 * hash(bar, step, 5)));
    if (d.swish && (step === 4 || step === 12)) swish(time, d.swish);
  }

  // ── Flute: a sine (with a whisper of overtones) and a breath of
  //    filtered noise that puffs at the start of each note and stays
  //    under it. The vibrato blooms only on longer notes. ──────────
  const fluteBus = add(new Tone.Gain(1));
  const fluteOut = add(new Tone.Panner(0.06).connect(out));
  fluteBus.chain(
    add(new Tone.Filter({ type: "lowpass", frequency: 5200, rolloff: -12 })),
    add(new Tone.Filter(200, "highpass")),
    fluteOut,
  );
  const fluteVerb = verbSend(0.22);
  fluteOut.connect(fluteVerb);
  fluteOut.connect(echoSend(0.1));

  const fluteSynth = add(
    new Tone.Synth({
      oscillator: { type: "custom", partials: [1, 0.12, 0.05, 0.02] },
      envelope: { attack: 0.045, decay: 0.2, sustain: 0.88, release: 0.16 },
      portamento: 0.012,
      volume: -13,
    }).connect(fluteBus),
  );
  // Vibrato: a 5 Hz LFO, its depth (in cents) set per note by vibratoDepth
  const vibratoDepth = add(new Tone.Gain(0).connect(fluteSynth.detune));
  add(new Tone.LFO({ frequency: 5.2, min: -1, max: 1 }).start()).connect(vibratoDepth);

  // Breath: pink noise, always running, through a bandpass that follows the note
  const breathFilter = add(new Tone.Filter({ type: "bandpass", frequency: 1800, Q: 0.9 }));
  const breathEnvelope = add(new Tone.AmplitudeEnvelope({ attack: 0.012, decay: 0.16, sustain: 0.3, release: 0.12 }));
  const breath = add(new Tone.Noise({ type: "pink", volume: -6 }));
  breath.chain(breathFilter, breathEnvelope, add(new Tone.Gain(0.25)), fluteBus);
  breath.start();

  function flute(time, line, index, level = 1) {
    const n = lineAt(line, index);
    if (!n) return;
    const duration = Math.max(0.08, steps(n.length) - 0.03);
    const frequency = hz(midiOf(n.note));
    const velocity = level * (0.8 + 0.15 * hash(index, n.length, 7));
    fluteSynth.triggerAttackRelease(frequency, duration, time, velocity);
    breathFilter.frequency.rampTo(Math.min(4500, Math.max(1200, frequency * 3)), 0.02, time);
    breathEnvelope.triggerAttackRelease(duration, time, velocity);
    // Straight tone at first, then the vibrato eases in
    const depth = vibratoDepth.gain;
    depth.cancelAndHoldAtTime(time);
    depth.linearRampToValueAtTime(0, time + 0.03);
    if (duration > 0.3) {
      depth.linearRampToValueAtTime(3, time + 0.18);
      depth.linearRampToValueAtTime(13, time + Math.min(0.8, duration * 0.7));
    }
  }

  // ── Piano: a warm FM piano, brighter on the attack, a little right ──
  const pianoTone = add(new Tone.Filter({ type: "lowpass", frequency: 4500, rolloff: -12 }));
  const piano = add(
    new Tone.PolySynth(Tone.FMSynth, {
      harmonicity: 1,
      modulationIndex: 2,
      oscillator: { type: "custom", partials: [1, 0.42, 0.2, 0.1, 0.05] },
      modulation: { type: "sine" },
      envelope: { attack: 0.003, decay: 1.6, sustain: 0, release: 0.45 },
      modulationEnvelope: { attack: 0.002, decay: 0.35, sustain: 0.2, release: 0.4 },
      volume: -5,
    }),
  );
  piano.maxPolyphony = 16;
  piano.chain(pianoTone, add(new Tone.Panner(0.22)), out);
  pianoTone.connect(verbSend(0.24));
  pianoTone.connect(echoSend(0.05));

  function pianoLine(time, line, index, level = 0.6, semitones = 0) {
    const n = lineAt(line, index);
    if (!n) return;
    const velocity = level * (0.85 + 0.15 * hash(index, n.length, 11));
    piano.triggerAttackRelease(shift(n.note, semitones), Math.max(0.06, steps(n.length) - 0.02), time, velocity);
  }
  // A soft rolled chord, an octave above the guitar (the first bridge)
  function pianoChord(time, chord, velocity) {
    chord.v.forEach((note, i) => {
      piano.triggerAttackRelease(shift(note, 12), steps(12) - i * 0.025, time + i * 0.025, velocity);
    });
  }

  // ── Strings: soft detuned saws, slow to speak, behind a dark filter ──
  const stringsBus = add(new Tone.Gain(0).connect(out));
  stringsBus.connect(verbSend(0.45));
  const strings = add(
    new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: "fatsawtooth", count: 3, spread: 24 },
      envelope: { attack: 0.8, decay: 0.4, sustain: 0.85, release: 1.6 },
      volume: -27,
    }),
  );
  strings.maxPolyphony = 20; // the pad and the line, plus notes still releasing
  strings.chain(
    add(new Tone.Filter({ type: "lowpass", frequency: 1900, rolloff: -24 })),
    add(new Tone.Filter(170, "highpass")),
    stringsBus,
  );

  // The pad holds the guitar's top three notes. A note that carries on
  // into the next chord is held, not played again, like a real section.
  const stringsOn = (bar) => {
    if (bar < 0 || bar >= info.length) return false;
    const s = sectionAt(info, bar);
    return s.role === "last" || (s.type === "coda" && s.bar < 2);
  };
  const padAt = (bar, half) => (stringsOn(bar) ? harmonyAt(bar)[half].v.slice(1) : []);
  function stringPad(time, bar, step) {
    if (step % 8) return;
    const half = step / 8;
    const before = half ? padAt(bar, 0) : padAt(bar - 1, 1);
    const fresh = bar === firstBar && step === 0;
    for (const note of padAt(bar, half)) {
      if (!fresh && before.includes(note)) continue;
      let run = 1; // how many half bars this note lasts
      while (run < 40 && padAt(bar + Math.floor((half + run) / 2), (half + run) % 2).includes(note)) run++;
      strings.triggerAttackRelease(note, steps(run * 8) - 0.04, time, 0.5);
    }
  }
  function stringLine(time, line, index) {
    const n = lineAt(line, index);
    if (n) strings.triggerAttackRelease(n.note, steps(n.length) - 0.04, time, 0.55);
  }

  // ── Sections ────────────────────────────────────────────────
  // Each gets { time, bar, step, section }: section.bar counts from the
  // start of the section.
  const isLastBar = (section) => section.bar === section.bars - 1;
  const nextSection = (section) => info.sections[section.index + 1];

  function intro({ time, bar, step, section }) {
    // Dotted-quarter strokes first, then the full bossa pattern
    comp(time, bar, step, section.bar < 4 ? "clave" : "main");
    thumb(time, bar, step);
  }

  // A, A2, A3 and the final A (see role in info.sections)
  function aSection({ time, bar, step, section }) {
    const sb = section.bar;
    const role = section.role;
    const last = isLastBar(section);
    const next = nextSection(section);
    const light = role === "first" && sb < 8; // the band's first eight bars

    if (sb === 0 && step === 0) cymbal(time, { first: 0.45, second: 0.6, third: 0.6, last: 0.8 }[role]);

    comp(time, bar, step, role === "first" || role === "last" || sb < 8 ? "main" : "busy");
    bassline(time, bar, step);
    drums(time, bar, step, {
      kick: light ? "two" : "push",
      rim: "32",
      shaker: light ? 0.55 : 0.8,
      taps: light ? 0 : role === "last" && sb < 8 ? 0.6 : 0.8,
      swish: light ? 0 : 0.7,
      fill: last,
      pickup: sb === 7, // a little brush pickup into the second half
    });
    if (last && step === 0 && next.type === "b") swell(time, steps(16));

    flute(time, MELODY[role], sb * 16 + step);

    // Piano: answers in the gaps, then (A3) doubles the climb an octave down
    const fills = { second: [1, 3, 15], third: [1, 3, 15], last: [1, 3] }[role] ?? [];
    if (fills.includes(sb)) {
      const line = sb === 15 ? FILLS[next.type === "b" ? "bridge" : "home"] : FILLS[sb];
      pianoLine(time, line, step, 0.3);
    }
    if (role === "third" && sb >= 8 && sb <= 13) pianoLine(time, MELODY.third, sb * 16 + step, 0.25, -12);

    if (role === "last") {
      stringPad(time, bar, step);
      stringLine(time, STRINGS_LINE, sb * 16 + step);
    }
  }

  // B and B2: the bridge in F major
  function bSection({ time, bar, step, section }) {
    const sb = section.bar;
    if (sb === 0 && step === 0) cymbal(time, 0.7);

    comp(time, bar, step, "legato");
    bassline(time, bar, step);
    drums(time, bar, step, {
      kick: "two", rim: "23", shaker: 0.5, taps: 0.45, swish: 0.9, fill: isLastBar(section), pickup: sb === 7,
    });
    if (isLastBar(section) && step === 0 && nextSection(section).role === "last") swell(time, steps(16));

    flute(time, MELODY_B, sb * 16 + step, 0.82); // a little softer: the bridge's notes are long
    // First time: soft chords from the piano. Second time: piano and flute in octaves.
    if (section.role === "second") pianoLine(time, MELODY_B, sb * 16 + step, 0.24, -12);
    else if (step === 0) pianoChord(time, chordAt(bar, 0), 0.15);
  }

  function solo({ time, bar, step, section }) {
    const sb = section.bar;
    if (sb === 0 && step === 0) cymbal(time, 0.55);
    comp(time, bar, step, "busy", 0.9);
    bassline(time, bar, step);
    drums(time, bar, step, {
      kick: "push", rim: "32", shaker: 0.9, taps: 0.9, swish: 0.7, fill: isLastBar(section), pickup: sb === 7,
    });
    if (isLastBar(section) && step === 0) swell(time, steps(16));
    pianoLine(time, SOLO, sb * 16 + step, 0.9);
  }

  function coda({ time, bar, step, section }) {
    const sb = section.bar;
    // The band's last downbeat: a kick, a soft cymbal, the bass holds D.
    if (sb === 0 && step === 0) {
      cymbal(time, 0.5);
      kick(time, 0.7);
    }
    bassline(time, bar, step);
    if (sb < 2) {
      flute(time, CODA_FLUTE, sb * 16 + step, 0.85);
      stringPad(time, bar, step);
      stringLine(time, CODA_STRINGS, sb * 16 + step);
    }

    // The guitar, alone, winding down
    if (sb < 6) {
      comp(time, bar, step, sb < 4 ? "main" : "clave");
      thumb(time, bar, step);
    } else if (sb === 6) {
      if (step === 0) {
        guitar.set({ envelope: { decay: 12 } }); // let the last notes ring like a harp
        guitar.triggerAttackRelease("D2", steps(15), time, 0.62);
      }
      if (step % 2 === 0) {
        // Notes the last chord plays again stop for it; the top ones ring on.
        const note = CODA_ARPEGGIO[step / 2];
        const ring = LAST_CHORD.includes(note) ? 16 - step : 28 - step;
        guitar.triggerAttackRelease(note, steps(ring), time, 0.5 - step * 0.012);
      }
    } else if (step === 0) {
      strum(time, LAST_CHORD, steps(16), 0.5, 0.045);
    }
  }

  const PLAY = { intro, a: aSection, b: bSection, solo, coda };

  // ── The conductor: runs on every 16th note ──────────────────
  // Each automation lane and the parameter it drives.
  const LANES = [
    [GUITAR_LEVEL, guitarBus.gain],
    [GUITAR_CUTOFF, guitarTone.frequency],
    [STRINGS_LEVEL, stringsBus.gain],
    [FLUTE_VERB, fluteVerb.gain],
    [FADE_OUT, out.gain],
  ];
  let expected = -1; // the 16th we expect next; any other one means playback (re)started
  add(
    everyStep(({ time, bar, step }) => {
      if (bar >= info.length) return;
      const first = bar * 16 + step !== expected;
      expected = bar * 16 + step + 1;
      if (first) {
        firstBar = bar;
        guitar.set({ envelope: { decay: GUITAR_DECAY } }); // in case the coda's long ring is still set
      }
      const section = sectionAt(info, bar);
      const position = bar + step / 16;

      // Follow the automation lanes. A lane is only sent when it moves,
      // which keeps the number of scheduled automation events down.
      for (const [lane, param] of LANES) {
        const value = lane(position);
        if (first) param.rampTo(value, 0.01, time);
        else if (value !== lane(position - 1 / 16)) param.rampTo(value, steps(1), time);
      }

      PLAY[section.type]({ time, bar, step, section });
    }),
  );

  return dispose;
}
