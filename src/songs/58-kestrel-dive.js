// ─────────────────────────────────────────────────────────────
//  Kestrel Dive: orchestral drum & bass in D minor, 174 bpm.
//
//  A film chase with a tune: a kestrel hangs on the wind, folds its
//  wings and drops. An orchestra plays over two-step drums and a
//  rolling reese bass, and for the last dive everything lifts a tone
//  to E minor. About four and a half minutes (bar numbers count from
//  0, like info.sections and the automation lanes; the player shows +1):
//
//    0   Thermals      bouncing strings, a gong, harp; a far-off horn tries the theme
//    24  Climb         snare and timpani rolls, the brass swells, a breath
//    32  Dive          the drop: horns and trombones play the theme in unison
//    48  Open Sky      the violins answer, then the horns take the theme's second half
//    64  Updraft       no drums: harp, a solo horn's slower tune, the violins carry it up
//    88  Second Climb  the rolls again
//    96  Stoop         trumpets take the theme an octave up, violins above, cellos counter
//    112 Talons        brass stabs call, the trumpets answer with the theme's leap
//    128 Glide         half-time: the answer sings alone, then A major steps up to B major
//    144 Kestrel       E minor, 32 bars: all the brass on the theme, the answer woven in
//    176 Landing       the drums thin out, the theme's cadence, one last E minor hit
//
//  Harmony: Dm → B♭ → F → C, then Dm → B♭ → Gm → A, two bars a chord
//  (the A major pulls back to D minor). Updraft moves to B♭ → C → Am → Dm →
//  Gm → B♭ → C → Dm. Glide ends A → B, and B major is the door to E minor:
//  Kestrel and Landing play everything two semitones up (`shift` below).
//
//  The orchestra is all recordings (src/lib/samples.js): bounced and
//  bowed strings, horns, trombones, trumpets, harp, timpani, concert
//  bass drum, cymbals, gong and snare drum; so are the kit's snare,
//  ghost notes, hats, ride, toms and crash. The kick, the snare's body
//  and crack, the sub, the reese and the noise riser are synths.
//  The recorded players sit a few milliseconds behind the beat, a
//  different amount each note; the machines stay on the grid.
//
//  One conductor function runs on every 16th note (at the bottom) and
//  works everything out from the bar and step, so you can jump to any
//  section and it plays right.
// ─────────────────────────────────────────────────────────────
import * as Tone from "tone";
import { automation, collector, everyStep, hit, lineAt, sectionAt, steps } from "../lib/music.js";
import { kit, loadSamples, sampler } from "../lib/samples.js";

// The drops share one function. `bass` picks the line (see BASS), `ride` adds
// the ride cymbal, `shift` moves every note up by semitones, and `halves` says
// what plays in each 8 bars: `brass` (horns and trombones) and `trumpet` name
// a line (see LINES), `violins` plays the answer or the theme an octave up
// ("A8", "B8"), `counter` is the cellos' line, `stabs` the brass hits, and
// `ost` the string ostinato's pattern (see OSTINATO).
export const info = {
  title: "Kestrel Dive",
  description:
    "Orchestral drum & bass in D minor: a horn theme over racing strings, a rolling reese and two-step drums, lifting to E minor for the last dive.",
  style: "Orchestral drum & bass", // a short label for the song list
  bpm: 174,
  tags: ["epic", "cinematic", "bass-heavy", "dance", "fable-5-2-extra"],
  length: 196, // bars: 196 × 240 / 174 ≈ 4:30
  sections: [
    { name: "Thermals", start: 0, type: "intro" },
    { name: "Climb", start: 24, type: "build" },
    { name: "Dive", start: 32, type: "drop", bass: "A", halves: [{ brass: "A" }, { brass: "B" }] },
    { name: "Open Sky", start: 48, type: "drop", bass: "A", halves: [{ violins: "answer" }, { brass: "B", violins: "B8" }] },
    { name: "Updraft", start: 64, type: "breakdown" },
    { name: "Second Climb", start: 88, type: "build" },
    { name: "Stoop", start: 96, type: "drop", bass: "B", ride: true, halves: [
      { trumpet: "A", violins: "A8", counter: "A" },
      { trumpet: "B", violins: "B8", counter: "B" },
    ] },
    { name: "Talons", start: 112, type: "drop", bass: "B", ride: true, halves: [
      { stabs: true, trumpet: "T1", ost: "sixteen" },
      { stabs: true, trumpet: "T2", ost: "sixteen" },
    ] },
    { name: "Glide", start: 128, type: "bridge" },
    { name: "Kestrel", start: 144, type: "drop", bass: "B", ride: true, shift: 2, high: true, halves: [
      { brass: "A", trumpet: "A", violins: "A8" },
      { brass: "B", trumpet: "B", violins: "B8", counter: "B" },
      { brass: "A", trumpet: "A", violins: "answer", ost: "sixteen" },
      { brass: "B", trumpet: "B", violins: "B8", stabs: true, ost: "sixteen" },
    ] },
    { name: "Landing", start: 176, type: "outro", shift: 2 },
  ],
};

// Levels in dB, all on one line: the first place to look when balancing.
// (The measuring harness solos and mutes parts by rewriting this line.)
const VOLUME = { kick: -5.5, snare: -9.5, snap: -18, kitSnare: -7.5, ghosts: -12, hats: -18, ride: -20, toms: -8, crash: -18, sub: -16, reese: -17.5, spiccato: -8, pad: -11, violins: -6, horns: -3, trombones: -6, trumpet: -5, harp: -9, timpani: -10, bassDrum: -9, cymbals: -20, gong: -14, roll: -18, riser: -30 };

// ── Harmony ──────────────────────────────────────────────────
// root: the chord's root as a MIDI note (around the bottom of the treble
// strings); third: 3 semitones for a minor chord, 4 for a major one.
const CHORDS = {
  Dm: { root: 50, third: 3 },
  Bb: { root: 46, third: 4 },
  F: { root: 53, third: 4 },
  C: { root: 48, third: 4 },
  Gm: { root: 55, third: 3 },
  A: { root: 57, third: 4 },
  Am: { root: 57, third: 3 },
  B: { root: 59, third: 4 },
};
// Two bars a chord
const PROGRESSION = {
  intro: ["Dm", "Dm", "Dm", "Dm", "Bb", "Bb", "C", "C", "Dm", "Bb", "Gm", "A"],
  build: ["Gm", "A", "A", "A"],
  drop: ["Dm", "Bb", "F", "C", "Dm", "Bb", "Gm", "A"],
  breakdown: ["Bb", "C", "Am", "Dm", "Gm", "Bb", "C", "Dm", "Bb", "C", "Dm", "Dm"],
  bridge: ["Dm", "Bb", "F", "C", "Gm", "Bb", "A", "B"],
  outro: ["Dm", "Bb", "F", "C", "Dm", "Bb", "Gm", "A", "Dm", "Dm"],
};
const chordAt = (section) => {
  const list = PROGRESSION[section.type];
  return CHORDS[list[Math.floor(section.bar / 2) % list.length]];
};
// The five notes the ostinato bounces between: root, fifth, root, third, fifth
const tones = (chord, shift) => [0, 7, 12, 12 + chord.third, 19].map((i) => chord.root + i + shift);

// ── The theme ────────────────────────────────────────────────
// One note per 16th: "-" holds, "." is silence. Each line is eight bars.
// Written around middle C: horns and trombones play it an octave down,
// trumpets as written, violins an octave up.
// A: a leap of a fifth, a step back down, then up to the high D (Dm B♭ F C)
const THEME_A = `
  D4 -  -  -  -  -  A4 -  -  -  -  -  -  -  -  -
  -  -  -  -  G4 -  F4 -  E4 -  -  -  F4 -  -  -
  D5 -  -  -  -  -  -  -  Bb4 - -  -  -  -  A4 -
  F4 -  -  -  -  -  -  -  -  -  .  .  G4 -  A4 -
  C5 -  -  -  -  -  A4 -  -  -  -  -  F4 -  -  -
  A4 -  -  -  -  -  -  -  C5 -  -  -  -  -  -  -
  G4 -  -  -  -  -  E4 -  -  -  -  -  G4 -  -  -
  E4 -  -  -  -  -  -  -  -  -  -  -  .  .  .  .`;
// B: the same leap, but reaching the high F, then climbing the A major chord (Dm B♭ Gm A)
const THEME_B = `
  D4 -  -  -  -  -  A4 -  -  -  -  -  -  -  -  -
  -  -  -  -  G4 -  F4 -  E4 -  -  -  F4 -  A4 -
  F5 -  -  -  -  -  -  -  D5 -  -  -  -  -  Bb4 -
  D5 -  -  -  -  -  -  -  -  -  .  .  C5 -  Bb4 -
  Bb4 - -  -  -  -  A4 -  -  -  -  -  G4 -  -  -
  D5 -  -  -  -  -  -  -  Bb4 - -  -  G4 -  -  -
  A4 -  -  -  -  -  C#5 - -  -  -  -  E5 -  -  -
  -  -  -  -  -  -  -  -  .  .  .  .  .  .  .  .`;
// The violins' answer: a line that glides down in steps where the theme leapt (Dm B♭ F C)
const ANSWER = `
  F5 -  -  -  -  -  E5 -  D5 -  -  -  -  -  -  -
  A5 -  -  -  -  -  -  -  -  -  -  -  G5 -  F5 -
  G5 -  -  -  -  -  F5 -  D5 -  -  -  -  -  -  -
  Bb5 - -  -  -  -  -  -  -  -  -  -  A5 -  G5 -
  A5 -  -  -  -  -  G5 -  F5 -  -  -  -  -  -  -
  C6 -  -  -  -  -  -  -  -  -  -  -  A5 -  F5 -
  G5 -  -  -  -  -  E5 -  C5 -  -  -  -  -  -  -
  D5 -  -  -  -  -  -  -  E5 -  -  -  -  -  -  -`;
// The cellos' counter-lines: they move where the theme holds
const COUNTER_A = `
  .  .  .  .  .  .  .  .  F3 -  -  -  -  -  A3 -
  D4 -  -  -  -  -  -  -  -  -  -  -  A3 -  -  -
  .  .  .  .  .  .  .  .  F3 -  -  -  -  -  Bb3 -
  D4 -  -  -  -  -  -  -  C4 -  -  -  Bb3 - -  -
  A3 -  -  -  -  -  -  -  C4 -  -  -  -  -  -  -
  F4 -  -  -  -  -  -  -  -  -  -  -  E4 -  D4 -
  E4 -  -  -  -  -  -  -  C4 -  -  -  -  -  -  -
  G3 -  -  -  -  -  -  -  Bb3 - -  -  C4 -  -  -`;
const COUNTER_B = `
  .  .  .  .  .  .  .  .  F3 -  -  -  -  -  A3 -
  D4 -  -  -  -  -  -  -  -  -  -  -  F4 -  -  -
  F4 -  -  -  -  -  -  -  D4 -  -  -  -  -  -  -
  Bb3 - -  -  -  -  -  -  -  -  -  -  D4 -  -  -
  D4 -  -  -  -  -  -  -  Bb3 - -  -  -  -  -  -
  G3 -  -  -  -  -  -  -  -  -  -  -  Bb3 - -  -
  A3 -  -  -  -  -  -  -  C#4 - -  -  -  -  -  -
  E4 -  -  -  -  -  -  -  -  -  -  -  .  .  .  .`;
// Talons: the trumpets answer the brass stabs with the theme's leap, higher each chord...
const TALONS_1 = `
  .  .  .  .  .  .  .  .  D5 -  -  -  -  -  A5 -
  -  -  -  -  -  -  -  -  -  -  -  -  .  .  .  .
  .  .  .  .  .  .  .  .  D5 -  -  -  -  -  Bb5 -
  -  -  -  -  -  -  -  -  -  -  A5 -  G5 -  F5 -
  .  .  .  .  .  .  .  .  F5 -  -  -  -  -  C6 -
  -  -  -  -  -  -  -  -  -  -  -  -  .  .  .  .
  .  .  .  .  .  .  .  .  E5 -  -  -  -  -  G5 -
  -  -  -  -  -  -  -  -  E5 -  -  -  D5 -  -  -`;
// ...then they play with the stabs, a leap every bar, and hold the A that wants to resolve
const TALONS_2 = `
  D5 -  -  -  -  -  A5 -  -  -  -  -  -  -  -  -
  F5 -  -  -  -  -  A5 -  -  -  -  -  -  -  -  -
  D5 -  -  -  -  -  Bb5 - -  -  -  -  -  -  -  -
  F5 -  -  -  -  -  Bb5 - -  -  A5 -  G5 -  F5 -
  G5 -  -  -  -  -  Bb5 - -  -  -  -  A5 -  G5 -
  D5 -  -  -  -  -  G5 -  -  -  -  -  -  -  -  -
  E5 -  -  -  -  -  A5 -  -  -  -  -  -  -  -  -
  -  -  -  -  -  -  -  -  -  -  -  -  .  .  .  .`;
const LINES = { A: THEME_A, B: THEME_B, T1: TALONS_1, T2: TALONS_2 };

// Updraft: the solo horn's slower tune (eight bars over B♭ C Am Dm). It opens
// with the theme's leap, D to A, at half the speed.
const BREAK_HORN = `
  D4 -  -  -  -  -  -  -  A4 -  -  -  -  -  -  -
  -  -  -  -  -  -  -  -  Bb4 - -  -  A4 -  -  -
  G4 -  -  -  -  -  -  -  -  -  -  -  E4 -  -  -
  G4 -  -  -  -  -  -  -  -  -  -  -  .  .  .  .
  E4 -  -  -  -  -  -  -  C5 -  -  -  -  -  -  -
  -  -  -  -  -  -  -  -  A4 -  -  -  G4 -  -  -
  F4 -  -  -  -  -  -  -  -  -  -  -  E4 -  -  -
  D4 -  -  -  -  -  -  -  -  -  -  -  .  .  .  .`;
// ...and the violins carry it upward (sixteen bars over Gm B♭ C Dm, B♭ C Dm Dm)
const BREAK_VIOLINS = `
  Bb4 - -  -  D5 -  -  -  G5 -  -  -  -  -  -  -
  -  -  -  -  -  -  -  -  F5 -  -  -  D5 -  -  -
  F5 -  -  -  -  -  -  -  -  -  -  -  D5 -  -  -
  Bb4 - -  -  -  -  -  -  D5 -  -  -  F5 -  -  -
  G5 -  -  -  -  -  -  -  E5 -  -  -  -  -  -  -
  C5 -  -  -  -  -  -  -  E5 -  -  -  G5 -  -  -
  A5 -  -  -  -  -  -  -  -  -  -  -  -  -  -  -
  -  -  -  -  -  -  -  -  F5 -  -  -  D5 -  -  -
  F5 -  -  -  -  -  -  -  -  -  -  -  -  -  -  -
  -  -  -  -  -  -  -  -  -  -  -  -  -  -  -  -
  G5 -  -  -  -  -  -  -  -  -  -  -  -  -  -  -
  -  -  -  -  -  -  -  -  -  -  -  -  -  -  -  -
  A5 -  -  -  -  -  -  -  -  -  -  -  -  -  -  -
  -  -  -  -  -  -  -  -  -  -  -  -  -  -  -  -
  -  -  -  -  -  -  -  -  -  -  -  -  -  -  -  -
  -  -  -  -  -  -  -  -  .  .  .  .  .  .  .  .`;
// Glide's second half: the violins climb Gm and B♭, then sit on top of A major and B major
const PIVOT = `
  D5 -  -  -  -  -  -  -  G5 -  -  -  -  -  -  -
  Bb5 - -  -  -  -  -  -  -  -  -  -  A5 -  G5 -
  F5 -  -  -  -  -  -  -  Bb5 - -  -  -  -  -  -
  D6 -  -  -  -  -  -  -  -  -  -  -  C6 -  Bb5 -
  A5 -  -  -  -  -  -  -  -  -  -  -  -  -  -  -
  C#6 - -  -  -  -  -  -  -  -  -  -  -  -  -  -
  B5 -  -  -  -  -  -  -  -  -  -  -  -  -  -  -
  D#6 - -  -  -  -  -  -  -  -  -  -  .  .  .  .`;

// ── Bass ─────────────────────────────────────────────────────
// Sixteen bars (one turn of the chords), one note per 16th. The reese plays
// these notes an octave up; the sub folds them into E1 to E♭2.
const BASS = {
  // A: a long root, a push before beat three, and a walk into the next chord
  A: `
  D2 -  -  -  -  -  D2 -  -  -  .  .  A1 -  D2 -
  D2 -  -  -  -  -  .  .  F2 -  E2 -  D2 -  C2 -
  Bb1 - -  -  -  -  Bb1 - -  -  .  .  F1 -  Bb1 -
  Bb1 - -  -  -  -  .  .  D2 -  Bb1 - A1 -  G1 -
  F1 -  -  -  -  -  F1 -  -  -  .  .  C2 -  F1 -
  F1 -  -  -  -  -  .  .  F1 -  A1 -  Bb1 - B1 -
  C2 -  -  -  -  -  C2 -  -  -  .  .  G1 -  C2 -
  C2 -  -  -  -  -  .  .  E2 -  D2 -  C2 -  C#2 -
  D2 -  -  -  -  -  D2 -  -  -  .  .  A1 -  D2 -
  D2 -  -  -  -  -  .  .  F2 -  E2 -  D2 -  C2 -
  Bb1 - -  -  -  -  Bb1 - -  -  .  .  F1 -  Bb1 -
  Bb1 - -  -  -  -  .  .  D2 -  C2 -  Bb1 - A1 -
  G1 -  -  -  -  -  G1 -  -  -  .  .  D2 -  G1 -
  G1 -  -  -  -  -  .  .  Bb1 - A1 -  G1 -  G#1 -
  A1 -  -  -  -  -  A1 -  -  -  .  .  E2 -  A1 -
  A1 -  -  -  -  -  .  .  A1 -  C#2 - E2 -  C#2 -`,
  // B: busier, the root stuttering against the kick, with a jump of a third
  B: `
  D2 -  -  -  D2 -  D2 -  -  -  .  .  A1 -  C2 -
  D2 -  -  D2 -  -  F2 -  -  -  E2 -  D2 -  C2 -
  Bb1 - -  -  Bb1 - Bb1 - -  -  .  .  F1 -  A1 -
  Bb1 - -  Bb1 - -  D2 -  -  -  Bb1 - A1 -  G1 -
  F1 -  -  -  F1 -  F1 -  -  -  .  .  C2 -  A1 -
  F1 -  -  F1 -  -  A1 -  -  -  A1 -  Bb1 - B1 -
  C2 -  -  -  C2 -  C2 -  -  -  .  .  G1 -  Bb1 -
  C2 -  -  C2 -  -  E2 -  -  -  D2 -  C2 -  C#2 -
  D2 -  -  -  D2 -  D2 -  -  -  .  .  A1 -  C2 -
  D2 -  -  D2 -  -  F2 -  -  -  E2 -  D2 -  C2 -
  Bb1 - -  -  Bb1 - Bb1 - -  -  .  .  F1 -  A1 -
  Bb1 - -  Bb1 - -  D2 -  -  -  C2 -  Bb1 - A1 -
  G1 -  -  -  G1 -  G1 -  -  -  .  .  D2 -  Bb1 -
  G1 -  -  G1 -  -  Bb1 - -  -  A1 -  G1 -  G#1 -
  A1 -  -  -  A1 -  A1 -  -  -  .  .  E2 -  C#2 -
  A1 -  -  A1 -  -  C#2 - -  -  E2 -  C#2 - E2 -`,
};
// The sub's octave: E1 (41 Hz) to E♭2 (78 Hz), whatever the line does
const foldSub = (midi) => 28 + ((((midi - 28) % 12) + 12) % 12);

// ── The string ostinato ──────────────────────────────────────
// One character per 16th: a digit picks one of the chord's five notes
// (see tones()), "." is silence. Each bar takes the next pattern.
const OSTINATO = {
  calm: ["0.1.2.1.3.1.2.1."],
  drive: ["0.2.3.2.4.2.3.2.", "0.2.3.2.4.3.2.1."],
  sixteen: ["0232423202324232"],
};

// ── Drums ────────────────────────────────────────────────────
// x = hit, o = soft hit. Two-step: kick on one and the "and" of three,
// snare on two and four.
const KICK = "x... .... ..x. ....";
const KICK_ALT = "x... ..x. ..x. ...."; // every fourth bar
const SNARE = ".... x... .... x...";
const GHOST = [".... ...o .o.. ...o", ".... ...o .o.. .o.."]; // recorded ghost notes
const HATS = "x.o. x.o. x.o. x.oo";
const FILL = ".... .... h.hh .lll"; // toms at the end of every eight bars: h = high, l = low
const FILL_STEPS = FILL.replace(/\s/g, "");
// The brass stabs in Talons and at the end of Kestrel (two bars)
const STABS = ["x..x ..x. .... ....", "x..x ..x. ..x. x..."];
// Harp arpeggios: which of eight chord notes (two octaves) each 8th plays
const HARP = [[0, 1, 2, 3, 4, 5, 6, 5], [7, 6, 5, 4, 3, 4, 2, 1]];

// ── Automation ───────────────────────────────────────────────
// [bar, value] points; the conductor reads these on every 16th note.
// Repeating a bar makes an instant jump.

// The ostinato's brightness: dark at the start, open in the drops
const OSTINATO_CUTOFF = automation(
  [
    [0, 1700], [16, 2200], [24, 2400], [31.5, 4800], [32, 4200], [64, 4200], [64, 1400],
    [88, 2200], [95.5, 4800], [96, 4400], [128, 4400], [128, 2200], [140, 3000], [143.5, 4800],
    [144, 4200], [176, 4200], [184, 2500], [192, 1500],
  ],
  { exponential: true },
);
const OSTINATO_LEVEL = automation([
  [0, 0.9], [16, 0.9], [24, 0.8], [31, 1.05], [32, 0.9], [64, 0.9], [64, 0.5], [88, 0.7],
  [95, 1.05], [96, 0.9], [128, 0.9], [128, 0.55], [140, 0.7], [143, 1], [144, 0.72], [176, 0.72],
  [176, 0.8], [192, 0.4],
]);

// The reese's filter: it opens through each climb and sits wider in each
// drop. The conductor also swings it up and down every four bars.
const REESE_CUTOFF = automation(
  [
    [24, 180], [31.5, 900], [32, 520], [48, 620], [64, 620], [88, 200], [95.5, 1000], [96, 600],
    [112, 800], [128, 800], [128, 350], [140, 350], [143.5, 900], [144, 750], [176, 850],
    [176, 600], [184, 300],
  ],
  { exponential: true },
);

// The bowed strings' chords: under the drums in the drops, up front without them
const PAD_LEVEL = automation([
  [0, 1.5], [24, 1.3], [32, 0.55], [64, 0.55], [64, 0.85], [88, 0.85], [96, 0.55], [128, 0.55],
  [128, 0.9], [144, 0.45], [176, 0.45], [176, 0.9], [196, 1],
]);

// The brass swells through each climb (a recording can't get louder as it holds),
// and Updraft's solo horn sits in front of the strings
const BRASS_LEVEL = automation([
  [0, 1], [24, 1], [24, 0.35], [31.7, 1], [32, 1], [64, 1], [64, 1.5], [88, 1.5], [88, 0.35], [95.7, 1], [96, 1],
  [140, 1], [140, 0.4], [143.7, 1.05], [144, 1],
]);

// Thins the whole mix out at the top of each climb, so the drop hits harder
const MIX_HIGHPASS = automation(
  [[30, 20], [31.75, 260], [32, 20], [94, 20], [95.75, 260], [96, 20], [142, 20], [143.75, 260], [144, 20]],
  { exponential: true },
);

// The last chord fades under its own ring
const FADE_OUT = automation([[194, 0.93], [196, 0.23]], { exponential: true }); // the level before the fade is the song's overall trim

// ── Little helpers ───────────────────────────────────────────
const pick = (patterns, bar) => patterns[bar % patterns.length];
const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);
const midiOf = new Map();
const midi = (note) => {
  if (!midiOf.has(note)) midiOf.set(note, Tone.Frequency(note).toMidi());
  return midiOf.get(note);
};

// A small deterministic "random" number from 0 to 1 for (a, b, salt), so the
// same bar always plays the same way. Used for the players' feel.
function hash(a, b, salt = 0) {
  let h = Math.imul(a + 1, 73856093) ^ Math.imul(b + 1, 19349663) ^ Math.imul(salt + 1, 83492791);
  h = Math.imul(h ^ (h >>> 15), 2246822519);
  h = Math.imul(h ^ (h >>> 13), 3266489917);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
// How late a player is this time, in seconds: up to `ms` milliseconds
const late = (ms, a, b, salt) => (ms / 1000) * hash(a, b, salt);

// The recordings the song plays; the player loads them before it starts.
export const load = () =>
  Promise.all(
    ["strings", "strings-spiccato", "horn", "trombone", "trumpet", "harp", "timpani", "orchestral-percussion", "drums"].map(loadSamples),
  );

export function createSong() {
  const { add, dispose } = collector();

  // ── Mixing ──────────────────────────────────────────────────
  //   kick, snare, kit ─→ drumBus ───────────────┐
  //   sub, reese ─→ bassBus (ducks hard) ────────┤
  //   strings, brass, harp ─→ orchBus (a little) ┼→ out ─→ mixHighpass ─→ speakers
  //   timpani, bass drum, cymbals, gong ─────────┘
  const mixHighpass = add(new Tone.Filter({ type: "highpass", frequency: 20, rolloff: -12 }).toDestination());
  const out = add(new Tone.Gain(1).connect(mixHighpass));

  // One hall and one echo, fed by send gains
  const hallIn = add(new Tone.Filter(200, "highpass"));
  const hall = add(new Tone.Reverb({ decay: 3.6, preDelay: 0.02, wet: 1 }));
  hallIn.chain(hall, add(new Tone.Filter({ type: "lowpass", frequency: 6500, rolloff: -12 })), out);
  const toHall = (amount) => add(new Tone.Gain(amount).connect(hallIn));

  const echoIn = add(new Tone.Filter(300, "highpass"));
  const echo = add(new Tone.FeedbackDelay({ delayTime: "8n.", feedback: 0.3, wet: 1 }));
  echoIn.chain(echo, add(new Tone.Filter({ type: "lowpass", frequency: 3500, rolloff: -12 })), out);
  const toEcho = (amount) => add(new Tone.Gain(amount).connect(echoIn));

  const drumBus = add(new Tone.Gain(1).connect(out));
  const bassBus = add(new Tone.Gain(1).connect(out));
  const orchBus = add(new Tone.Gain(1).connect(out));
  const percBus = add(new Tone.Gain(1).connect(out));
  percBus.connect(toHall(0.25));

  // Smooth sidechain: dips just before the kick and eases back.
  function duck(gain, time, depth, recover) {
    gain.cancelAndHoldAtTime(Math.max(0, time - 0.01));
    gain.linearRampToValueAtTime(depth, time);
    gain.linearRampToValueAtTime(depth, time + 0.035);
    gain.linearRampToValueAtTime(1, time + recover);
  }

  // ── Drums ───────────────────────────────────────────────────
  // Kick: a sine that drops fast in pitch, short and hard
  const kickSynth = add(
    new Tone.MembraneSynth({
      pitchDecay: 0.03,
      octaves: 5.5,
      envelope: { attack: 0.001, decay: 0.24, sustain: 0, release: 0.05 },
      volume: VOLUME.kick,
    }).connect(drumBus),
  );
  function kick(time, velocity = 1) {
    kickSynth.triggerAttackRelease("G1", 0.2, time, velocity);
    duck(bassBus.gain, time, 0.35, 0.12);
    duck(orchBus.gain, time, 0.66, 0.2);
  }

  // Snare: a pitched body, a crack of noise, and a recorded snare drum on top
  const snareBody = add(
    new Tone.MembraneSynth({
      pitchDecay: 0.018,
      octaves: 1.6,
      envelope: { attack: 0.001, decay: 0.14, sustain: 0, release: 0.04 },
      volume: VOLUME.snare,
    }).connect(drumBus),
  );
  const snareTone = add(new Tone.Filter({ type: "lowpass", frequency: 4400, rolloff: -12 }).connect(drumBus));
  snareTone.connect(toHall(0.12));
  const snareNoise = add(
    new Tone.NoiseSynth({
      noise: { type: "white" },
      envelope: { attack: 0.001, decay: 0.15, sustain: 0, release: 0.03 },
      volume: VOLUME.snap,
    }),
  );
  snareNoise.chain(add(new Tone.Filter(1100, "highpass")), snareTone);
  const kitSnare = add(kit("drums", { volume: VOLUME.kitSnare }).connect(snareTone));
  function snare(time, velocity = 1) {
    snareBody.triggerAttackRelease("G3", 0.1, time, velocity);
    snareNoise.triggerAttack(time, velocity);
    kitSnare.play("snare", time, velocity * 0.9);
    duck(bassBus.gain, time, 0.55, 0.09);
    duck(orchBus.gain, time, 0.76, 0.14);
  }

  // The rest of the kit is a recorded drummer: ghost notes, hats, ride, toms, crash
  const kitTone = add(new Tone.Filter({ type: "lowpass", frequency: 6000, rolloff: -12 }).connect(drumBus));
  kitTone.connect(toHall(0.06));
  const ghostKit = add(kit("drums", { volume: VOLUME.ghosts }).connect(kitTone));
  const hatKit = add(kit("drums", { volume: VOLUME.hats }));
  hatKit.chain(add(new Tone.Filter(400, "highpass")), add(new Tone.Panner(0.2)), kitTone);
  const rideKit = add(kit("drums", { volume: VOLUME.ride }));
  rideKit.chain(add(new Tone.Panner(-0.25)), kitTone);
  const tomKit = add(kit("drums", { volume: VOLUME.toms }).connect(kitTone));
  const crashKit = add(kit("drums", { volume: VOLUME.crash }));
  const crashTone = add(new Tone.Filter({ type: "lowpass", frequency: 6000, rolloff: -12 }).connect(drumBus));
  crashKit.connect(crashTone);
  crashTone.connect(toHall(0.3));
  const rideHit = (time, bar, step, level = 1) =>
    rideKit.play("ride", time + late(5, bar, step, 3), level * (0.5 + 0.12 * hash(bar, step, 4)));

  // The two-step beat; options switch parts on and off.
  function drums(time, bar, step, { half = false, ghosts = true, hats = 1, ride = false, fill = false, level = 1 } = {}) {
    if (half) {
      // Half-time: the snare waits for beat three
      if (step === 0 || (bar % 2 === 1 && step === 10)) kick(time, step ? 0.7 : 1);
      if (step === 8) snare(time, level);
    } else {
      if (hit(bar % 4 === 3 ? KICK_ALT : KICK, step)) kick(time, level);
      if (hit(SNARE, step)) snare(time, level);
    }
    if (ghosts && hit(pick(GHOST, bar), step)) {
      ghostKit.play("ghost", time + late(6, bar, step, 11), level * (0.4 + 0.2 * hash(bar, step, 12)));
    }
    const h = hit(HATS, step);
    if (hats > 0 && h) {
      const open = bar % 4 === 3 && step === 14;
      hatKit.play(open ? "hatOpen" : "hat", time + late(4, bar, step, 13), hats * level * h * (0.6 + 0.2 * hash(bar, step, 14)));
    }
    if (ride && step % 4 === 0) rideHit(time, bar, step, level);
    if (fill) {
      const tom = FILL_STEPS[step];
      if (tom === "h" || tom === "l") {
        tomKit.play(tom === "h" ? "tom" : "tomLow", time + late(4, bar, step, 15), 0.55 + (step - 8) * 0.05);
      }
    }
  }

  // ── Bass: a sine sub under a reese (detuned saws through a moving lowpass) ──
  const sub = add(
    new Tone.Synth({
      oscillator: { type: "sine" },
      envelope: { attack: 0.008, decay: 0.1, sustain: 0.9, release: 0.08 },
      volume: VOLUME.sub,
    }).connect(bassBus),
  );
  const reeseFilter = add(new Tone.Filter({ type: "lowpass", frequency: 520, rolloff: -24, Q: 0.8 }));
  const reese = add(
    new Tone.Synth({
      oscillator: { type: "fatsawtooth", count: 3, spread: 30 },
      envelope: { attack: 0.012, decay: 0.2, sustain: 0.85, release: 0.07 },
      portamento: 0.025,
      volume: VOLUME.reese,
    }),
  );
  reese.chain(
    reeseFilter,
    add(new Tone.Distortion({ distortion: 0.22, oversample: "4x" })),
    add(new Tone.Filter({ type: "lowpass", frequency: 1900, rolloff: -12 })),
    add(new Tone.Filter(85, "highpass")), // the sub takes care of the very bottom
    bassBus,
  );

  // m is the line's note (MIDI): the sub folds it down, the reese plays it an octave up
  function bassNote(m, time, length, velocity = 1, withReese = true) {
    const duration = Math.max(0.05, length - 0.015);
    sub.triggerAttackRelease(hz(foldSub(m)), duration, time, velocity);
    if (withReese) reese.triggerAttackRelease(hz(m + 12), duration, time, velocity);
  }
  function bassline(time, name, cycleBar, step, shift, velocity = 1) {
    const n = lineAt(BASS[name], cycleBar * 16 + step);
    if (n) bassNote(midi(n.note) + shift, time, steps(n.length), velocity);
  }
  // A long note on the chord's root (everywhere but the drops)
  function bassHold(time, chord, shift, bars, velocity, withReese = false) {
    bassNote(foldSub(chord.root + shift), time, steps(bars * 16) - 0.05, velocity, withReese);
  }

  // ── Strings ─────────────────────────────────────────────────
  // The ostinato: bounced strokes (spiccato), through a lowpass that opens
  // as the music builds
  const ostinatoTone = add(new Tone.Filter({ type: "lowpass", frequency: 1100, rolloff: -12 }));
  const ostinatoLevel = add(new Tone.Gain(0.9));
  const spiccato = add(sampler("strings-spiccato", { volume: VOLUME.spiccato }));
  spiccato.chain(ostinatoTone, ostinatoLevel, orchBus);
  ostinatoLevel.connect(toHall(0.15));

  function ostinato(time, bar, step, name, chord, shift, level = 1, high = false) {
    const c = pick(OSTINATO[name], bar)[step];
    if (c === ".") return;
    const m = tones(chord, shift)[+c];
    const accent = step % 8 === 0 ? 0.92 : step === 6 || step === 12 ? 0.82 : step % 2 ? 0.5 : 0.65;
    const velocity = level * accent * (0.9 + 0.2 * hash(bar, step, 7));
    const at = time + late(4, bar, step, 8);
    spiccato.triggerAttackRelease(hz(m), steps(2), at, velocity);
    // The violins double it an octave up for the last dive
    if (high && step % 2 === 0 && m + 12 <= 86) spiccato.triggerAttackRelease(hz(m + 12), steps(2), at, velocity * 0.42);
  }

  // Bowed chords, slow to speak and slow to let go
  const padLevel = add(new Tone.Gain(1.5));
  const pad = add(sampler("strings", { attack: 0.35, release: 1.1, volume: VOLUME.pad }));
  pad.chain(add(new Tone.Filter({ type: "lowpass", frequency: 3200, rolloff: -12 })), padLevel, orchBus);
  padLevel.connect(toHall(0.4));
  function padChord(time, chord, shift, bars = 2, velocity = 0.6, wide = false) {
    const notes = [0, 7, 12 + chord.third].concat(wide ? [19, 24] : []);
    pad.triggerAttackRelease(notes.map((i) => hz(chord.root + i + shift)), steps(bars * 16) - 0.1, time, velocity);
  }

  // The singing strings: violins for the answer and the high theme, cellos
  // for the counter-lines
  const violinTone = add(new Tone.Filter({ type: "lowpass", frequency: 5000, rolloff: -12 }).connect(orchBus));
  violinTone.connect(toHall(0.4));
  violinTone.connect(toEcho(0.06));
  const violins = add(sampler("strings", { attack: 0.07, release: 0.4, volume: VOLUME.violins }).connect(violinTone));

  // ── Brass ───────────────────────────────────────────────────
  const brassLevel = add(new Tone.Gain(1).connect(orchBus));
  brassLevel.connect(toHall(0.35));
  brassLevel.connect(toEcho(0.06));
  const brassTone = add(new Tone.Filter({ type: "lowpass", frequency: 4200, rolloff: -12 }).connect(brassLevel));
  const horns = add(sampler("horn", { attack: 0.03, release: 0.4, volume: VOLUME.horns }).connect(brassTone));
  const trombones = add(sampler("trombone", { attack: 0.04, release: 0.4, volume: VOLUME.trombones }).connect(brassTone));
  const trumpetTone = add(new Tone.Filter({ type: "lowpass", frequency: 4000, rolloff: -12 }).connect(brassLevel));
  const trumpet = add(sampler("trumpet", { attack: 0.01, release: 0.3, volume: VOLUME.trumpet }).connect(trumpetTone));
  // The horn was recorded loud only up to middle C: higher notes play its
  // softer recordings (which go up to F5), so they're never a sped-up low one.
  const hornVelocity = (m, velocity) => (m > 62 ? Math.min(velocity, 0.54) : velocity);

  // Plays the note of `line` that starts on this 16th (index counts 16ths from the line's start)
  function sing(player, line, index, time, { shift = 0, octave = 0, velocity = 0.7, ms = 10, salt = 0, top = 127 } = {}) {
    const n = lineAt(line, index);
    if (!n) return;
    let m = midi(n.note) + shift + 12 * octave;
    if (m > top) m -= 12;
    let v = velocity * (0.93 + 0.14 * hash(index, m, salt));
    if (player === horns) v = hornVelocity(m, v);
    player.triggerAttackRelease(hz(m), steps(n.length) * 0.96, time + late(ms, index, m, salt + 1), v);
  }

  // A held brass chord (the climbs and the last hit): trombones low, horns above
  function brassHold(time, chord, shift, bars, velocity) {
    const r = chord.root + shift;
    const length = steps(bars * 16) - 0.08;
    trombones.triggerAttackRelease([hz(r - 12), hz(r - 5)], length, time + late(8, r, bars, 41), velocity);
    for (const m of [r, r + 7]) horns.triggerAttackRelease(hz(m), length, time + late(8, m, bars, 42), hornVelocity(m, velocity));
  }
  // A short brass hit: trombones on the root and fifth, trumpets on the third and fifth above
  function stab(time, bar, step, chord, shift, velocity) {
    const r = chord.root + shift;
    const at = time + late(6, bar, step, 43);
    trombones.triggerAttackRelease([hz(r), hz(r + 7)], steps(1.6), at, velocity);
    trumpet.triggerAttackRelease([hz(r + 12 + chord.third), hz(r + 19)], steps(1.4), at, velocity * 0.8);
  }

  // ── Harp ────────────────────────────────────────────────────
  const harpTone = add(new Tone.Filter({ type: "lowpass", frequency: 5000, rolloff: -12 }).connect(orchBus));
  harpTone.connect(toHall(0.5));
  harpTone.connect(toEcho(0.18));
  const harp = add(sampler("harp", { volume: VOLUME.harp }).connect(harpTone));
  // Up through two octaves of the chord and back, in 8ths (sb: the bar within the section)
  function harpArp(time, sb, step, chord, shift, level = 1) {
    if (step % 2) return;
    const notes = [0, 7, 12, 12 + chord.third, 19, 24, 24 + chord.third, 31];
    const m = chord.root + shift + notes[HARP[sb % 2][step / 2]];
    const velocity = level * (step % 8 === 0 ? 0.7 : 0.55) * (0.9 + 0.2 * hash(sb, step, 21));
    harp.triggerAttackRelease(hz(m), steps(8), time + late(8, sb, step, 22), velocity);
  }

  // ── Orchestral percussion ───────────────────────────────────
  // Timpani. The drums go from F2 to G3: each chord's root is played in that octave.
  const timpani = add(sampler("timpani", { volume: VOLUME.timpani }));
  timpani.chain(add(new Tone.Filter({ type: "lowpass", frequency: 3000 })), percBus);
  const timpNote = (chord, shift) => 41 + ((((chord.root + shift - 41) % 12) + 12) % 12);
  const timp = (time, chord, shift, velocity) =>
    timpani.triggerAttackRelease(hz(timpNote(chord, shift)), 1.6, time + late(4, chord.root, Math.round(velocity * 50), 31), velocity);

  const bassDrum = add(kit("orchestral-percussion", { volume: VOLUME.bassDrum }));
  bassDrum.chain(add(new Tone.Filter({ type: "lowpass", frequency: 2200 })), percBus);
  const cymbals = add(kit("orchestral-percussion", { volume: VOLUME.cymbals }));
  cymbals.chain(add(new Tone.Filter(300, "highpass")), add(new Tone.Filter({ type: "lowpass", frequency: 6000, rolloff: -24, Q: 0 })), percBus);
  const gongKit = add(kit("orchestral-percussion", { volume: VOLUME.gong }));
  gongKit.chain(add(new Tone.Filter({ type: "lowpass", frequency: 4500 })), percBus);
  const gong = (time, velocity) => gongKit.play("gong", time, velocity);
  // The concert snare drum, for the rolls in the climbs
  const rollKit = add(kit("orchestral-percussion", { volume: VOLUME.roll }));
  rollKit.chain(add(new Tone.Filter(150, "highpass")), add(new Tone.Filter({ type: "lowpass", frequency: 5500 })), percBus);
  const roll = (time, bar, step, velocity) => rollKit.play("snare", time + late(3, bar, step, 33), velocity * (0.85 + 0.3 * hash(bar, step, 34)));

  // The hit at the top of a section: crash, clash cymbals, bass drum, timpani
  function impact(time, chord, shift, level = 1) {
    crashKit.play("crash", time, 0.65 * level);
    cymbals.play("cymbals", time, 0.5 * level);
    bassDrum.play("bassDrum", time, 0.75 * level);
    timp(time, chord, shift, 0.7 * level);
  }

  // ── Riser: noise through a rising bandpass ──────────────────
  // It stops at 3.4 kHz, so it never hisses. Long in the climbs, one bar
  // as a swell into other sections.
  const riserFilter = add(new Tone.Filter({ type: "bandpass", frequency: 300, Q: 1.2 }));
  const riserGain = add(new Tone.Gain(0).connect(out));
  riserGain.connect(toHall(0.4));
  const riser = add(
    new Tone.NoiseSynth({
      noise: { type: "pink" },
      envelope: { attack: 0.05, decay: 0.01, sustain: 1, release: 0.08 },
      volume: VOLUME.riser,
    }),
  );
  riser.chain(riserFilter, riserGain);
  function swell(time, length, level = 0.5) {
    riserGain.gain.cancelScheduledValues(time);
    riserGain.gain.setValueAtTime(0.02, time);
    riserGain.gain.linearRampToValueAtTime(level, time + length);
    riserFilter.frequency.cancelScheduledValues(time);
    riserFilter.frequency.setValueAtTime(400, time);
    riserFilter.frequency.exponentialRampToValueAtTime(3200, time + length);
    riser.triggerAttackRelease(length, time);
  }

  // ── Sections ────────────────────────────────────────────────
  // Each gets { time, bar, step, section, progress }: section.bar counts
  // from the start of the section, progress goes 0 → 1 across it.
  const isLastBar = (section) => section.bar === section.bars - 1;
  let riserOn = false; // a climb's riser is sounding (reset whenever the song is rebuilt)

  // Thermals: the ostinato alone, then harp and ride, then a far-off horn
  function intro({ time, bar, step, section }) {
    const sb = section.bar;
    const chord = chordAt(section);
    if (sb === 0 && step === 0) {
      gong(time, 0.5);
      timp(time, chord, 0, 0.6);
    }
    ostinato(time, bar, step, sb < 8 ? "calm" : "drive", chord, 0, sb < 8 ? 0.85 : 0.95);
    if (step === 0 && sb % 2 === 0) {
      padChord(time, chord, 0, 2, 0.6, true);
      bassHold(time, chord, 0, 2, sb < 8 ? 0.45 : 0.55);
      if (sb >= 8) timp(time, chord, 0, 0.35 + sb / 60);
    }
    if (sb >= 8 && sb < 16) harpArp(time, sb, step, chord, 0, 0.85);
    if (sb >= 8 && step % 4 === 0) rideHit(time, bar, step, 0.8);
    if (sb >= 16) {
      // The drummer wakes up: hats and ghost notes, no backbeat yet
      const h = hit(HATS, step);
      if (h) hatKit.play("hat", time + late(4, bar, step, 13), 0.55 * h * (0.6 + 0.2 * hash(bar, step, 14)));
      if (hit(pick(GHOST, bar), step)) ghostKit.play("ghost", time + late(6, bar, step, 11), 0.4 + 0.15 * hash(bar, step, 12));
      // The horn tries the theme's first four bars, softly, as written
      if (sb < 20) sing(horns, THEME_A, (sb - 16) * 16 + step, time, { velocity: 0.5, ms: 12, salt: 51 });
    }
    if (isLastBar(section)) {
      if (step === 0) swell(time, steps(15), 0.45);
      if (step === 8 || step === 12 || step === 14) timp(time, chord, 0, 0.5 + step * 0.02);
    }
  }

  // Climb and Second Climb: eight bars of rolls on the dominant
  function build({ time, bar, step, section, progress }) {
    const sb = section.bar;
    const chord = chordAt(section);

    // The breath before the drop: the last beat is silent.
    if (isLastBar(section) && step >= 12) {
      if (step === 12) {
        riser.triggerRelease(time);
        riserOn = false;
      }
      return;
    }
    if (!riserOn) {
      riser.triggerAttack(time);
      riserOn = true;
    }
    riserGain.gain.rampTo(0.08 + 0.92 * progress ** 1.6, steps(1), time);
    riserFilter.frequency.rampTo(300 * 2 ** (progress * 3.5), steps(1), time);

    ostinato(time, bar, step, "sixteen", chord, 0, 0.7 + 0.3 * progress);
    if (step === 0 && sb % 2 === 0) {
      padChord(time, chord, 0, 2, 0.6);
      brassHold(time, chord, 0, 2, 0.7);
      bassHold(time, chord, 0, 2, 0.55 + 0.25 * progress, true);
    }

    // The beat for four bars, then the kick alone under the rolls
    if (sb < 4) drums(time, bar, step, { ghosts: false, level: 0.85 });
    else if (step % 8 === 0) kick(time, 0.8);
    // Snare drum roll: 8ths, then 16ths, louder all the way
    if (sb >= 2 && (sb >= 4 || step % 2 === 0)) roll(time, bar, step, 0.15 + 0.5 * progress);
    // The kit's snare doubles in speed: quarters, 8ths, then 16ths for the last bar
    const every = sb < 4 ? 0 : sb < 6 ? 4 : sb < 7 ? 2 : 1;
    if (every && step % every === 0) kitSnare.play("snare", time, 0.3 + 0.35 * progress);
    // Timpani: two to a bar, then four, then 8ths
    const drumEvery = sb < 4 ? 8 : sb < 6 ? 4 : 2;
    if (step % drumEvery === 0) timp(time, chord, 0, 0.35 + 0.35 * progress);
  }

  // Dive, Open Sky, Stoop, Talons and Kestrel (see `halves` in info.sections)
  function drop({ time, bar, step, section }) {
    const sb = section.bar;
    const shift = section.shift ?? 0;
    const chord = chordAt(section);
    const part = section.halves[Math.floor(sb / 8) % section.halves.length];
    const hb = sb % 8; // the bar within this eight
    const index = hb * 16 + step; // where we are in an eight-bar line
    const last = isLastBar(section);
    const nextType = info.sections[section.index + 1]?.type;
    // Into Updraft and Glide the drums and bass stop half a bar early
    const leaving = last && (nextType === "breakdown" || nextType === "bridge") && step >= 8;

    if (step === 0 && hb === 0) impact(time, chord, shift, sb === 0 ? 1 : 0.6);
    else if (step === 0 && sb % 2 === 0) timp(time, chord, shift, 0.55);

    if (!leaving) {
      drums(time, bar, step, { ride: section.ride, fill: hb === 7 });
      bassline(time, section.bass, sb % 16, step, shift);
    } else {
      // ...and the timpani roll down into the quiet
      if (step === 8) swell(time, steps(7), 0.4);
      if (step % 2 === 0) timp(time, chord, shift, 0.75 - (step - 8) * 0.05);
    }

    ostinato(time, bar, step, part.ost ?? "drive", chord, shift, 1, section.high);
    if (step === 0 && sb % 2 === 0) padChord(time, chord, shift, 2, 0.6, section.high);

    if (part.brass) {
      // Horns and trombones in unison, an octave below the written line
      // (a little softer in Kestrel, where the trumpets double them)
      const velocity = part.trumpet ? 0.74 : 0.8;
      sing(horns, LINES[part.brass], index, time, { shift, octave: -1, velocity, salt: 52 });
      sing(trombones, LINES[part.brass], index, time, { shift, octave: -1, velocity, salt: 54 });
    }
    // (the trumpets ease off a little where the other brass plays with them)
    if (part.trumpet) sing(trumpet, LINES[part.trumpet], index, time, { shift, velocity: part.brass || part.stabs ? 0.71 : 0.8, salt: 56 });
    if (part.violins === "answer") sing(violins, ANSWER, index, time, { shift, velocity: 0.75, ms: 12, salt: 58 });
    // The theme an octave up; above the violins' top recordings it drops back an octave
    else if (part.violins) sing(violins, LINES[part.violins[0]], index, time, { shift, octave: 1, velocity: 0.7, ms: 12, salt: 58, top: 88 });
    if (part.counter) sing(violins, part.counter === "A" ? COUNTER_A : COUNTER_B, index, time, { shift, velocity: 0.7, ms: 12, salt: 60 });
    if (part.stabs && hit(pick(STABS, sb), step) && !leaving) stab(time, bar, step, chord, shift, 0.76);
  }

  // Updraft: harp and held strings; a solo horn, then the violins
  function breakdown({ time, bar, step, section }) {
    const sb = section.bar;
    const chord = chordAt(section);
    if (sb === 0 && step === 0) {
      gong(time, 0.6);
      cymbals.play("cymbals", time, 0.3);
    }
    if (step === 0 && sb % 2 === 0) {
      padChord(time, chord, 0, 2, 0.7, true);
      if (sb >= 8) {
        bassHold(time, chord, 0, 2, 0.5);
        timp(time, chord, 0, 0.3 + sb / 80);
      }
    }
    harpArp(time, sb, step, chord, 0, sb < 8 ? 0.9 : 1);
    if (sb < 8) sing(horns, BREAK_HORN, sb * 16 + step, time, { velocity: 0.52, ms: 14, salt: 62 });
    else sing(violins, BREAK_VIOLINS, (sb - 8) * 16 + step, time, { velocity: 0.75, ms: 14, salt: 64 });
    // The last eight bars start to move again: the ostinato and a ride
    if (sb >= 16) {
      ostinato(time, bar, step, "calm", chord, 0, 0.9);
      if (step % 4 === 0) rideHit(time, bar, step, 0.8);
    }
    if (isLastBar(section) && step === 0) swell(time, steps(15), 0.45);
  }

  // Glide: half-time. The answer and its counter-line, then the climb to B major.
  function bridge({ time, bar, step, section }) {
    const sb = section.bar;
    const chord = chordAt(section);
    // The breath before the last dive
    if (isLastBar(section) && step >= 12) return;

    if (sb === 0 && step === 0) {
      crashKit.play("crash", time, 0.5);
      timp(time, chord, 0, 0.6);
    }
    if (sb < 14) drums(time, bar, step, { half: true, ride: true, hats: 0.8 });
    else if (step % 8 === 0) kick(time, 0.8);
    if (step === 0 && sb % 2 === 0) {
      padChord(time, chord, 0, 2, 0.65, true);
      bassHold(time, chord, 0, 2, 0.7, true);
      if (sb > 0) timp(time, chord, 0, 0.5);
      if (sb >= 12) brassHold(time, chord, 0, 2, 0.7);
    }
    ostinato(time, bar, step, sb < 12 ? "calm" : "sixteen", chord, 0, sb < 12 ? 0.9 : 1);
    if (sb < 8) {
      sing(violins, ANSWER, sb * 16 + step, time, { velocity: 0.75, ms: 12, salt: 66 });
      sing(horns, COUNTER_A, sb * 16 + step, time, { velocity: 0.52, ms: 12, salt: 68 });
    } else {
      sing(violins, PIVOT, (sb - 8) * 16 + step, time, { velocity: 0.78, ms: 12, salt: 70 });
    }
    // Four bars of rolls, over A major and then B major
    if (sb >= 12) {
      const p = ((sb - 12) * 16 + step) / 64;
      if (sb === 12 && step === 0) swell(time, steps(59), 0.7);
      roll(time, bar, step, 0.15 + 0.5 * p);
      if (step % (sb < 14 ? 4 : 2) === 0) timp(time, chord, 0, 0.4 + 0.3 * p);
      if (sb >= 14 && step % (sb < 15 ? 2 : 1) === 0) kitSnare.play("snare", time, 0.3 + 0.35 * p);
    }
  }

  // Landing: the drums thin out, the theme's cadence, and the last chord
  function outro({ time, bar, step, section }) {
    const sb = section.bar;
    const shift = section.shift ?? 0;
    const chord = chordAt(section);
    if (sb >= 16) {
      if (sb > 16 || step > 0) return;
      // The last hit: everyone on E minor, left to ring
      const r = chord.root + shift;
      impact(time, chord, shift, 0.68);
      gong(time, 0.62);
      kick(time, 0.8);
      brassHold(time, chord, shift, 2.5, 0.62);
      trumpet.triggerAttackRelease([hz(r + 12), hz(r + 19), hz(r + 24)], steps(36), time + 0.006, 0.6);
      padChord(time, chord, shift, 3.5, 0.6, true);
      violins.triggerAttackRelease([hz(r + 24), hz(r + 36)], steps(54), time + 0.01, 0.6);
      [0, 7, 12, 15, 19, 24, 27, 31].forEach((i, k) => harp.triggerAttackRelease(hz(r + i), steps(40), time + k * 0.035, 0.6));
      bassNote(foldSub(r), time, steps(36), 0.65, false);
      return;
    }
    if (sb === 0 && step === 0) impact(time, chord, shift, 0.7);
    else if (step === 0 && sb % 2 === 0) timp(time, chord, shift, 0.45);

    if (sb < 8) {
      // Eight more bars of the beat, without the ghost notes after four
      drums(time, bar, step, { ride: true, ghosts: sb < 4, level: 1 - sb * 0.04 });
      bassline(time, "A", sb, step, shift, 0.9);
      // The horns say the theme once more
      sing(horns, THEME_A, sb * 16 + step, time, { shift, octave: -1, velocity: 0.75, salt: 72 });
    } else {
      // The ride keeps time alone, then stops; the harp comes back
      if (sb < 12 && step % 4 === 0) rideHit(time, bar, step, 0.9 - (sb - 8) * 0.12);
      if (step === 0 && sb % 2 === 0) bassHold(time, chord, shift, 2, 0.65);
      harpArp(time, sb, step, chord, shift, 0.9);
      // The violins play the theme's second half, the cadence that wants to come home
      sing(violins, THEME_B, (sb - 8) * 16 + step, time, { shift, octave: 1, velocity: 0.72, ms: 12, salt: 74, top: 88 });
      // A timpani and snare drum roll swells into the last chord
      if (sb >= 14) {
        const p = ((sb - 14) * 16 + step) / 32;
        roll(time, bar, step, 0.1 + 0.6 * p);
        if (step % 2 === 0) timp(time, chord, shift, 0.3 + 0.55 * p);
        if (sb === 15 && step === 0) swell(time, steps(15), 0.5);
      }
    }
    ostinato(time, bar, step, sb < 8 ? "drive" : "calm", chord, shift, 1 - sb * 0.03);
    if (step === 0 && sb % 2 === 0) padChord(time, chord, shift, 2, 0.6, sb >= 8);
  }

  const PLAY = { intro, build, drop, breakdown, bridge, outro };

  // ── The conductor: runs on every 16th note ──────────────────
  // Each automation lane and the parameter it drives.
  const LANES = [
    [OSTINATO_CUTOFF, ostinatoTone.frequency],
    [OSTINATO_LEVEL, ostinatoLevel.gain],
    [PAD_LEVEL, padLevel.gain],
    [BRASS_LEVEL, brassLevel.gain],
    [MIX_HIGHPASS, mixHighpass.frequency],
    [FADE_OUT, out.gain],
  ];
  // The reese's filter: its lane, swung up and down half an octave every four bars
  const reeseCutoff = (position) => REESE_CUTOFF(position) * 2 ** (0.45 * Math.sin((2 * Math.PI * position) / 4));
  let first = true; // the first step after (re)building: set the lanes, don't glide
  add(
    everyStep(({ time, bar, step }) => {
      if (bar >= info.length) return;
      const section = sectionAt(info, bar);
      const position = bar + step / 16;
      const progress = (section.bar * 16 + step) / (section.bars * 16);

      // Follow the automation lanes. A lane is only sent when it moves, which
      // keeps the number of scheduled automation events (and the CPU) down.
      for (const [lane, param] of LANES) {
        const value = lane(position);
        if (first) param.setValueAtTime(value, time);
        else if (value !== lane(position - 1 / 16)) param.rampTo(value, steps(1), time);
      }
      if (first) reeseFilter.frequency.setValueAtTime(reeseCutoff(position), time);
      else reeseFilter.frequency.rampTo(reeseCutoff(position), steps(1), time);
      first = false;

      PLAY[section.type]({ time, bar, step, section, progress });
    }),
  );

  return dispose;
}
