// ─────────────────────────────────────────────────────────────
//  Mirage Engine: psytrance in E Phrygian dominant, 142 bpm.
//
//  A machine rolling across a desert at night, and a violin singing
//  above it. Just over five minutes (bar numbers count from 0, like
//  info.sections and the automation lanes; the player shows +1):
//
//    0   Dunes           wind, a harmonium drone, frame drums and a harp; the
//                        kick and bass arrive muffled at bar 8
//    16  Ignition        the engine opens up: kick, rolling bass, hats, claps, an arp
//    32  Caravan         drop 1: the squelching lead plays the theme, a harp answers
//    64  Mirage          breakdown: no kick. The violin sings over harp and drone
//    88  Build           snare roll, rising noise, the arp sweeps open, a one-beat gap
//    96  Engine          drop 2: a busier riff, then lead and harp trade bars
//    128 Oasis           a short breath: violin and harp again
//    136 Second Build    the violin climbs an E7 chord over the roll
//    144 Night Crossing  final drop: the violin soars over the engine, then the
//                        lead takes the tune under a descant and they finish together
//    176 Outro           the engine winds down; one last hit, and E rings out
//
//  The scale is E F G♯ A B C D. The step and a half from F to G♯ is
//  its colour, so every melody leans on that pair. Harmony:
//    drop 1       E  E  F  E | E  E  Dm E     (one bar each)
//    drop 2, end  E  E  Am Am | F  F  E  E
//    breakdowns   Am Am F  F | Dm Dm E  E
//
//  The engine is the psytrance one: a kick on every beat and three
//  short bass notes between kicks, moving with the chords (E, F, D, A).
//
//  Recordings (src/lib/samples.js): the violin, the harp, the harmonium
//  drone, frame drums, hand bell and claps, and the orchestral snare,
//  cymbals and gong. The kick, bass, hats, arp and lead are synths, as
//  in the style, and stay exactly on the grid; the recorded players sit
//  a few milliseconds behind it.
//
//  One conductor function runs on every 16th note (at the bottom) and
//  works everything out from the bar and step, so you can jump to any
//  section and it plays right. Slow changes (filters opening, the drone
//  and wind levels) are automation lanes.
// ─────────────────────────────────────────────────────────────
import * as Tone from "tone";
import { automation, collector, everyStep, lineAt, noteAt, sectionAt, steps } from "../lib/music.js";
import { kit, loadSamples, sampler } from "../lib/samples.js";

// The drops are made of 8-bar phrases. Each says who plays what:
//   lead, violin  [line name, bar of the line to start from] (see LINES)
//   mask          which bars of the phrase the lead plays (1) or leaves to the harp (0)
//   octave, level semitones to move the lead, and how loud it plays
//   harp          which set of answering runs (see HARP_RUNS)
//   arp, bass     pattern names (see ARP and BASS)
//   ticks         16th hats;  gap: the engine cuts out for the last beat
export const info = {
  title: "Mirage Engine",
  description:
    "Psytrance in E Phrygian dominant: a rolling bass engine, squelching leads and frame drums, with a solo violin singing over the top.",
  style: "Psytrance", // a short label for the song list
  bpm: 142,
  tags: ["dark", "global", "dance", "hypnotic", "fable-5-2-extra"],
  length: 184, // bars: 184 × 240 / 142 ≈ 5:11
  sections: [
    { name: "Dunes", start: 0, type: "intro" },
    { name: "Ignition", start: 16, type: "ignition" },
    { name: "Caravan", start: 32, type: "drop", harmony: "A", phrases: [
      { lead: ["A", 0], arp: "b", bass: "roll" },
      { lead: ["A2", 0], arp: "b", bass: "shape", gap: true },
      { lead: ["A", 0], harp: "A", arp: "a", bass: "shape", ticks: true },
      { lead: ["A2", 0], harp: "A", arp: "a", bass: "drive", ticks: true },
    ] },
    { name: "Mirage", start: 64, type: "breakdown" },
    { name: "Build", start: 88, type: "build" },
    { name: "Engine", start: 96, type: "drop", harmony: "B", phrases: [
      { lead: ["B", 0], arp: "a", bass: "shape", ticks: true },
      { lead: ["B", 0], harp: "B", arp: "a", bass: "drive", ticks: true, gap: true },
      { lead: ["B", 0], mask: [1, 0, 1, 0, 1, 0, 1, 1], harp: "C", arp: "c", bass: "drive", ticks: true },
      { lead: ["B", 0], harp: "B", arp: "c", bass: "drive", ticks: true },
    ] },
    { name: "Oasis", start: 128, type: "bridge" },
    { name: "Second Build", start: 136, type: "build", violin: true },
    { name: "Night Crossing", start: 144, type: "drop", harmony: "B", phrases: [
      { violin: ["F", 0], harp: "F", arp: "a", bass: "shape", ticks: true },
      { violin: ["F", 8], harp: "F2", arp: "a", bass: "drive", ticks: true, gap: true },
      { lead: ["F", 0], octave: -12, level: 0.8, violin: ["D", 0], arp: "c", bass: "drive", ticks: true },
      { lead: ["F", 8], octave: -12, level: 0.8, violin: ["F", 8], harp: "F2", arp: "c", bass: "drive", ticks: true },
    ] },
    { name: "Outro", start: 176, type: "outro" },
  ],
};

// Levels in dB of every instrument: the first place to look when balancing.
const VOLUME = { kick: -6, bass: -9.4, hat: -24, tick: -32, claps: -14, frame: -2, tek: -9, bell: -10, snare: -13, gong: -13, crash: -18, arp: -15, lead: -11.2, violin: -5, harp: -5, drone: -14, sub: -21.5, wind: -15, riser: -24 };

// ── The scale ────────────────────────────────────────────────
// E Phrygian dominant, in semitones above E. Bass lines and harp runs are
// written in scale steps, so they stay in the scale over every chord.
const SCALE = [0, 1, 4, 5, 7, 8, 10];
const E1 = 28; // MIDI note number
const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const midiOf = (name) => {
  const [, letter, sharp, octave] = /^([A-G])(#?)(-?\d)$/.exec(name);
  return NOTE[letter] + (sharp ? 1 : 0) + 12 * (Number(octave) + 1);
};
const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);
const degreeToMidi = (d) => E1 + 12 * Math.floor(d / 7) + SCALE[((d % 7) + 7) % 7];
const degreeOf = (midi) => 7 * Math.floor((midi - E1) / 12) + SCALE.indexOf((((midi - E1) % 12) + 12) % 12);

// ── Harmony ──────────────────────────────────────────────────
// degree: the root's step in the scale, in the bass register (E1 = 0, D1 = -1)
// arp:    the notes the arp picks from, low to high
// harp:   the breakdown's rolled chord;  drone: the harmonium's root and fifth
const CHORDS = {
  E: { degree: 0, arp: ["E4", "G#4", "B4", "D5", "E5", "F5"], harp: ["E2", "B2", "E3", "G#3", "B3", "E4"], drone: ["E2", "B2", "E3"] },
  F: { degree: 1, arp: ["F4", "A4", "C5", "E5", "F5", "A5"], harp: ["F2", "C3", "F3", "A3", "C4", "F4"], drone: ["F2", "C3", "F3"] },
  Dm: { degree: -1, arp: ["D4", "F4", "A4", "C5", "D5", "F5"], harp: ["D2", "A2", "D3", "F3", "A3", "D4"], drone: ["D2", "A2", "D3"] },
  Am: { degree: 3, arp: ["E4", "A4", "C5", "E5", "G#5", "A5"], harp: ["A2", "E3", "A3", "C4", "E4", "A4"], drone: ["A2", "E3", "A3"] },
};
const HARMONY = {
  A: ["E", "E", "F", "E", "E", "E", "Dm", "E"],
  B: ["E", "E", "Am", "Am", "F", "F", "E", "E"],
  C: ["Am", "Am", "F", "F", "Dm", "Dm", "E", "E"],
};
const chordAt = (name, bar) => CHORDS[HARMONY[name][bar % 8]];

// ── The engine: kick and rolling bass ────────────────────────
// One character per 16th. The kick takes the first 16th of every beat (".")
// and the bass the other three. Digits are scale steps from the chord's root:
// 1 = root, 2 = the next note up (F over E: the flick that says "Phrygian"),
// 5 = fifth, 7 = the note below the root, 8 = octave.
const BASS_STEPS = { 1: 0, 2: 1, 5: 4, 7: -1, 8: 7 };
const BASS = {
  roll: [".111 .111 .111 .111"],
  shape: [".111 .111 .111 .118", ".111 .118 .111 .181"],
  drive: [".111 .118 .111 .121", ".111 .811 .118 .157"],
};

// ── Arp: gated 16ths; digits pick from the chord's arp notes ──
const ARP = {
  a: ["0120 3120 4120 3125", "0120 3120 4321 0123"],
  b: ["0.21 .32. 43.2 1.05", "0.21 .32. 4534 2.10"],
  c: ["0245 4245 0245 4235", "0245 4254 3245 4210"],
};

// ── Frame drums ──────────────────────────────────────────────
// D = dum (the open drum), t = tek (muted, at the rim), k = a soft tek.
// The intro is a maqsum; in the drops the kick is the dum, so only teks play.
const FRAME = {
  intro: ["D.tk .kt. D.k. t.k.", "D.tk .kt. D.D. t.kk"],
  drop: ["..tk .kt. ..kt .tk.", "..tk .kt. ..k. t.kt"],
  soft: ["D... ..t. D... t...", "D... ..t. D.k. t.k."],
};

// ── Melodies ─────────────────────────────────────────────────
// One note per 16th ("-" holds, "." is silence), 16 to a line, one line per
// bar. On the violin, "/" scoops up into a note and ">" slides from the last one.
const LINES = {
  // The theme (drop 1), in the 3+3+2 rhythm the frame drums play
  A: `
    E5  -  -  F5  -  -  G#5 -  -   -  -   -  F5  -  E5 -
    D5  -  -  E5  -  -  F5  -  E5  -  -   -  -   -  .  .
    A5  -  -  G#5 -  -  F5  -  -   -  G#5 -  A5  -  -  -
    G#5 -  -  F5  -  -  E5  -  -   -  -   -  -   -  .  .
    E5  -  -  F5  -  -  G#5 -  -   -  -   -  A5  -  B5 -
    C6  -  -  B5  -  -  A5  -  G#5 -  -   -  -   -  .  .
    A5  -  -  F5  -  -  D5  -  -   -  F5  -  A5  -  -  -
    G#5 -  -  F5  -  -  E5  -  -   -  -   -  -   -  -  -`,
  // Its answer: starts from the top and comes down to rest on E
  A2: `
    B5  -  -  C6  -  -  B5  -  -   -  G#5 -  F5  -  E5 -
    F5  -  -  G#5 -  -  B5  -  -   -  -   -  -   -  .  .
    C6  -  -  A5  -  -  F5  -  -   -  A5  -  C6  -  -  -
    B5  -  -  G#5 -  -  E5  -  -   -  -   -  -   -  .  .
    E5  -  -  F5  -  -  G#5 -  -   -  -   -  A5  -  B5 -
    D6  -  -  C6  -  -  B5  -  G#5 -  -   -  -   -  .  .
    A5  -  -  F5  -  -  D5  -  -   -  E5  -  F5  -  -  -
    E5  -  -  -   -  -  -   -  -   -  -   -  .   .  .  .`,
  // Drop 2's riff: the same notes, chopped into 16ths
  B: `
    E5  .  E5  F5  .  G#5 .  F5 E5  .  D5 E5 .   .  B4 .
    E5  .  E5  F5  .  G#5 .  A5 B5  -  -  -  G#5 -  F5 -
    A5  .  A5  B5  .  C6  .  B5 A5  .  E5 A5 .   .  C6 .
    B5  .  A5  G#5 .  A5  .  E5 -   -  -  -  .   .  .  .
    F5  .  F5  A5  .  C6  .  A5 F5  .  E5 F5 .   .  C5 .
    F5  .  A5  C6  .  D6  .  C6 A5  -  -  -  G#5 -  A5 -
    B5  .  G#5 F5  .  E5  .  F5 G#5 .  F5 E5 .   D5 .  E5
    E5  -  -   -   -  -   .  .  .   .  .  .  .   .  .  .`,
  // The violin in the breakdown: three 8-bar phrases, each reaching higher
  V: `
    E5   -  -  -  -   -  -   -   A5  -  -   -   -   -  B5  C6
    B5   -  -  -  A5  -  -   -   -   -  -   -   .   .  .   .
    /A5  -  -  -  -   -  G#5 A5  C6  -  -   -   -   -  -   -
    A5   -  -  -  -   -  -   -   F5  -  -   -   .   .  .   .
    D5   -  -  -  -   -  F5  -   A5  -  -   -   -   -  G#5 F5
    >E5  -  -  -  F5  -  -   -   D5  -  -   -   .   .  .   .
    /G#5 -  -  -  -   -  F5  E5  >F5 -  -   -   G#5 -  -   -
    >E5  -  -  -  -   -  -   -   -   -  -   -   .   .  .   .
    A5   -  -  -  C6  -  B5  A5  E6  -  -   -   -   -  D6  C6
    B5   -  C6 B5 A5  -  -   -   -   -  -   -   .   .  .   .
    /C6  -  -  -  -   -  A5  C6  >F6 -  -   -   -   -  E6  -
    C6   -  -  -  A5  -  G#5 A5  F5  -  -   -   .   .  .   .
    D5   F5 A5 -  -   -  D6  -   C6  -  -   -   -   -  A5  -
    G#5  -  A5 G#5 F5 -  -   -   -   -  -   -   .   .  E5  F5
    /G#5 -  -  -  B5  -  -   -   D6  -  C6  B5  >C6 -  B5  G#5
    >B5  -  -  -  -   -  -   -   -   -  -   -   .   .  .   .
    E6   -  -  -  -   -  -   -   -   -  D6  C6  B5  -  A5  -
    C6   -  -  -  -   -  -   -   -   -  -   -   .   .  .   .
    F6   -  -  -  -   -  -   -   -   -  E6  D6  C6  -  A5  -
    C6   -  -  -  -   -  -   -   .   .  .   .   A5  -  C6  -
    D6   -  -  -  -   -  -   -   F6  -  -   -   -   -  E6  D6
    >E6  -  -  -  D6  -  -   -   A5  -  -   -   .   .  .   .
    /G#5 -  -  -  B5  -  -   -   D6  -  -   -   F6  -  -   -
    >E6  -  -  -  -   -  -   -   -   -  -   -   -   -  -   -`,
  // Oasis: eight bars of it again, from the high phrase
  O: `
    A5   -  -  -  -   -  C6  -   E6  -  -   -   -   -  D6  C6
    B5   -  C6 B5 A5  -  -   -   -   -  -   -   .   .  .   .
    C6   -  -  -  -   -  A5  -   F6  -  -   -   -   -  E6  -
    >D6  -  C6 -  A5  -  -   -   -   -  -   -   .   .  .   .
    D6   -  -  -  -   -  F6  -   E6  -  D6  -   A5  -  -   -
    G#5  -  A5 -  F5  -  -   -   -   -  -   -   .   .  E5  F5
    /G#5 -  -  -  B5  -  -   -   D6  -  -   -   F6  -  -   -
    >E6  -  -  -  -   -  -   -   -   -  -   -   -   -  -   -`,
  // Second Build: climbing an E7 chord, two bars a note, to the flat ninth
  BUILD: `
    E5   -  -  -  -   -  -   -   -   -  -   -   -   -  -   -
    -    -  -  -  -   -  -   -   -   -  -   -   -   -  -   -
    /G#5 -  -  -  -   -  -   -   -   -  -   -   -   -  -   -
    -    -  -  -  -   -  -   -   -   -  -   -   -   -  -   -
    /B5  -  -  -  -   -  -   -   -   -  -   -   -   -  -   -
    -    -  -  -  -   -  -   -   -   -  -   -   -   -  -   -
    D6   -  -  -  -   -  -   -   F6  -  -   -   -   -  -   -
    >E6  -  -  -  -   -  -   -   -   -  -   -   .   .  .   .`,
  // The final drop's tune, 16 bars: the theme's first three notes, set free
  F: `
    E5   -  -  F5  -  -  G#5 -   -   -  -   -   B5  -  -   -
    D6   -  -  C6  -  -  B5  -   -   -  -   -   G#5 -  B5  -
    C6   -  -  -   -  -  B5  A5  E6  -  -   -   -   -  -   -
    D6   -  C6 -   B5 -  A5  -   -   -  -   -   .   .  .   .
    A5   -  -  C6  -  -  F6  -   -   -  -   -   E6  -  C6  -
    >D6  -  -  C6  -  -  A5  -   -   -  -   -   G#5 -  A5  -
    /B5  -  -  -   G#5 - F5  E5  >F5 -  -   -   G#5 -  -   -
    >E5  -  -  -   -  -  -   -   -   -  -   -   .   .  .   .
    B5   -  -  C6  -  -  B5  -   -   -  G#5 -   F5  -  G#5 -
    B5   -  -  D6  -  -  E6  -   -   -  -   -   -   -  .   .
    E6   -  -  D6  -  -  C6  -   -   -  B5  -   A5  -  C6  -
    E6   -  -  -   -  -  -   -   -   -  -   -   .   .  .   .
    F6   -  -  E6  -  -  C6  -   -   -  A5  -   C6  -  F6  -
    E6   -  -  -   -  -  C6  -   A5  -  -   -   .   .  G#5 A5
    /B5  -  -  -   D6 -  -   -   F6  -  E6  D6  >E6 -  -   -
    /E6  -  -  -   -  -  -   -   -   -  -   -   -   -  .   .`,
  // The violin's descant while the lead has the tune
  D: `
    B5   -  -  -  -   -  -   -   -   -  -   -   -   -  -   -
    -    -  -  -  -   -  -   -   D6  -  -   -   -   -  -   -
    E6   -  -  -  -   -  -   -   -   -  -   -   -   -  -   -
    -    -  -  -  -   -  -   -   C6  -  -   -   B5  -  A5  -
    C6   -  -  -  -   -  -   -   -   -  -   -   -   -  -   -
    -    -  -  -  -   -  -   -   F6  -  -   -   -   -  E6  -
    D6   -  -  -  -   -  -   -   B5  -  -   -   G#5 -  -   -
    /E6  -  -  -  -   -  -   -   -   -  -   -   .   .  .   .`,
  // Outro: the first bar of the theme once more, then down to E
  OUT: `
    .    .  .  .   .  .  .   .   .   .  .   .   .   .  .   .
    .    .  .  .   .  .  .   .   .   .  .   .   .   .  .   .
    E5   -  -  F5  -  -  G#5 -   -   -  -   -   F5  -  E5  -
    D5   -  -  E5  -  -  F5  -   >E5 -  -   -   -   -  -   -
    -    -  -  -   -  -  -   -   .   .  .   .   .   .  .   .
    /G#5 -  -  -   -  -  -   -   F5  -  -   -   -   -  -   -
    >E5  -  -  -   -  -  -   -   -   -  -   -   -   -  -   -
    -    -  -  -   -  -  -   -   -   -  -   -   -   -  -   -`,
  // The harp in the intro: E, then F major over the E drone
  INTRO: `
    E3 .  .  .  B3 .  .  .  E4 .  F4  .  G#4 .  .   .
    .  .  .  .  .  .  .  .  .  .  .   .  .   .  .   .
    E3 .  .  .  B3 .  .  .  E4 .  F4  .  G#4 .  A4  .
    B4 .  .  .  .  .  .  .  .  .  .   .  .   .  .   .
    F3 .  .  .  C4 .  .  .  F4 .  G#4 .  A4  .  .   .
    .  .  .  .  .  .  .  .  .  .  .   .  .   .  .   .
    E3 .  .  .  B3 .  .  .  D4 .  E4  .  F4  .  G#4 .
    E4 .  .  .  .  .  .  .  .  .  .   .  .   .  .   .`,
};

// The harp's answers in the drops: runs up or down the scale, a 16th a note.
// bar: which bar of the 8-bar phrase; dir: 1 climbs, -1 falls.
const HARP_RUNS = {
  A: [
    { bar: 1, step: 12, from: "B4", count: 4, dir: 1 },
    { bar: 3, step: 8, from: "E4", count: 8, dir: 1 },
    { bar: 5, step: 10, from: "G#5", count: 6, dir: -1 },
    { bar: 7, step: 8, from: "E5", count: 8, dir: -1 },
  ],
  B: [
    { bar: 3, step: 10, from: "A4", count: 6, dir: 1 },
    { bar: 7, step: 6, from: "E4", count: 10, dir: 1 },
  ],
  // Trading bars with the lead (see `mask` in info.sections)
  C: [
    { bar: 1, step: 0, from: "B4", count: 8, dir: 1 },
    { bar: 1, step: 8, from: "C6", count: 8, dir: -1 },
    { bar: 3, step: 0, from: "E5", count: 8, dir: -1 },
    { bar: 3, step: 8, from: "A4", count: 8, dir: 1 },
    { bar: 5, step: 0, from: "F4", count: 8, dir: 1 },
    { bar: 5, step: 8, from: "A5", count: 8, dir: -1 },
    { bar: 7, step: 6, from: "E4", count: 10, dir: 1 },
  ],
  F: [
    { bar: 3, step: 10, from: "A5", count: 6, dir: -1 },
    { bar: 7, step: 8, from: "E4", count: 8, dir: 1 },
  ],
  F2: [
    { bar: 3, step: 8, from: "E5", count: 8, dir: 1 },
    { bar: 7, step: 12, from: "B5", count: 4, dir: 1 },
  ],
};
// The breakdown's rolled chords: which of the chord's six harp notes, in 8ths
const HARP_ROLL = [[0, 1, 2, 3, 4, 5, 4, 3], [0, 2, 3, 4, 5, 4, 3, 2]];

// ── Automation ───────────────────────────────────────────────
// [bar, value] points; the conductor reads these on every 16th note.
// Repeating a bar makes an instant jump.

// Kick and hats lowpass: the kick starts as a thump under the sand
const DRUM_CUTOFF = automation(
  [[8, 220], [14, 1200], [16, 6000], [20, 18000], [176, 18000], [180, 2500], [182, 500]],
  { exponential: true },
);

// The bass's filter: shut in the intro, open in the drops, and each build
// closes it and opens it again
const BASS_TONE = automation(
  [
    [8, 110], [16, 240], [30, 800], [32, 950], [64, 950], [88, 170], [94, 700], [96, 1000],
    [128, 1000], [136, 190], [142, 800], [144, 1100], [176, 1100], [180, 320], [182, 140],
  ],
  { exponential: true },
);

// The arp's filter
const ARP_CUTOFF = automation(
  [
    [16, 350], [24, 450], [32, 1300], [48, 2000], [64, 2400], [64, 350], [80, 350], [88, 650],
    [95.75, 3600], [96, 2300], [112, 3000], [128, 3000], [136, 500], [143.75, 3800], [144, 2600],
    [160, 3400], [176, 2800], [180, 500],
  ],
  { exponential: true },
);

// The lead's top: a little more open each time the tune comes round
const LEAD_TONE = automation(
  [[32, 1500], [48, 2300], [64, 3000], [88, 900], [95.75, 2600], [96, 2100], [112, 3400], [128, 3600], [136, 900], [143.75, 2600], [144, 2800], [168, 4000]],
  { exponential: true },
);

// The harmonium drone: the bed of the quiet sections, gone in the drops
const DRONE_LEVEL = automation([
  [0, 1], [14, 1], [18, 0.5], [30, 0.3], [32, 0], [63.5, 0], [64, 1.2], [86, 1.2], [88, 0.8], [95, 0.5], [96, 0],
  [127.5, 0], [128, 1.2], [136, 0.8], [143, 0.5], [144, 0], [175.5, 0], [176, 0.5], [182, 1],
]);

// Wind: always blowing a little, up in the quiet sections
const WIND_LEVEL = automation([
  [0, 1], [14, 0.8], [20, 0.25], [64, 0.25], [65, 1], [84, 0.9], [88, 0.5], [96, 0.2],
  [128, 0.2], [129, 0.9], [136, 0.5], [144, 0.2], [176, 0.3], [180, 0.9],
]);

// Thins the whole mix out at the top of each build, so the drop hits harder
const MIX_HIGHPASS = automation(
  [[30.5, 20], [31.75, 180], [32, 20], [93.5, 20], [95.75, 280], [96, 20], [141.5, 20], [143.75, 300], [144, 20]],
  { exponential: true },
);

// A fade under the last ringing chord
const FADE_OUT = automation([[182.5, 0.96], [184, 0.29]], { exponential: true }); // the level before the fade is the song's overall trim

// ── Little helpers ───────────────────────────────────────────
const pick = (patterns, bar) => patterns[bar % patterns.length];

// A small deterministic "random" number from 0 to 1 for (a, b, salt), so the
// same bar always plays the same way.
function hash(a, b, salt = 0) {
  let h = Math.imul(a + 1, 73856093) ^ Math.imul(b + 1, 19349663) ^ Math.imul(salt + 1, 83492791);
  h = Math.imul(h ^ (h >>> 15), 2246822519);
  h = Math.imul(h ^ (h >>> 13), 3266489917);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
// A player's feel: up to `ms` milliseconds behind the beat, a different amount
// each time. Only the recorded players get it; the machines stay on the grid.
const late = (ms, a, b, salt) => (ms / 1000) * hash(a, b, salt);

// "/E5" scoops into the note, ">E5" slides from the last one
function ornament(token) {
  const scoop = token[0] === "/";
  const slide = token[0] === ">";
  return { note: scoop || slide ? token.slice(1) : token, scoop, slide };
}

// The recordings the song plays; the player loads them before it starts.
export const load = () =>
  Promise.all(["violin", "harp", "harmonium", "hand-percussion", "orchestral-percussion"].map(loadSamples));

export function createSong() {
  const { add, dispose } = collector();

  // ── Mixing ──────────────────────────────────────────────────
  //   kick, hats ─→ drumFilter ─────────────┐
  //   bass ─→ bassTone ─→ bassBus (ducks) ──┤
  //   arp, lead, drone ─→ musicBus (pumps) ─┼→ out ─→ mixHighpass ─→ speakers
  //   violin, harp, percussion, effects ────┘
  const mixHighpass = add(new Tone.Filter({ type: "highpass", frequency: 20, rolloff: -12 }).toDestination());
  const out = add(new Tone.Gain(1).connect(mixHighpass));

  // One shared reverb and one shared ping-pong echo, fed by send gains.
  const reverbIn = add(new Tone.Filter(200, "highpass"));
  const reverb = add(new Tone.Reverb({ decay: 4.2, preDelay: 0.02, wet: 1 }));
  reverbIn.chain(reverb, out);
  const verbSend = (amount) => add(new Tone.Gain(amount).connect(reverbIn));

  const delayIn = add(new Tone.Filter(300, "highpass"));
  const delay = add(new Tone.PingPongDelay({ delayTime: "8n.", feedback: 0.38, wet: 1 }));
  const delayTone = add(new Tone.Filter({ type: "lowpass", frequency: 3200, rolloff: -12 }));
  delayIn.chain(delay, delayTone, out);
  delayTone.connect(verbSend(0.15));
  const delaySend = (amount) => add(new Tone.Gain(amount).connect(delayIn));

  // (one stage and no resonance: a steeper filter boosts the kick where it closes)
  const drumFilter = add(new Tone.Filter({ type: "lowpass", frequency: 18000, rolloff: -12, Q: 0 }).connect(out));
  const bassBus = add(new Tone.Gain(1).connect(out));
  const musicBus = add(new Tone.Gain(1).connect(out));

  // Smooth sidechain: dips just before the kick and eases back.
  function duck(gain, time, depth, recover) {
    gain.cancelAndHoldAtTime(Math.max(0, time - 0.008));
    gain.linearRampToValueAtTime(depth, time);
    gain.linearRampToValueAtTime(depth, time + 0.03);
    gain.linearRampToValueAtTime(1, time + recover);
  }

  // ── Drums ───────────────────────────────────────────────────
  // Kick: a sine that drops fast in pitch to E, short and tight so the
  // three bass notes have room before the next one
  const kickSynth = add(
    new Tone.MembraneSynth({
      pitchDecay: 0.032,
      octaves: 5.5,
      envelope: { attack: 0.001, decay: 0.24, sustain: 0, release: 0.04 },
      volume: VOLUME.kick,
    }).connect(drumFilter),
  );
  function kick(time, velocity = 1) {
    kickSynth.triggerAttackRelease("E1", 0.2, time, velocity);
    duck(bassBus.gain, time, 0.25, 0.1);
    duck(musicBus.gain, time, 0.7, 0.24);
  }

  // Open hat on the off-beats, and soft 16th ticks between
  const hatTone = add(new Tone.Filter({ type: "lowpass", frequency: 9500, rolloff: -12 }));
  hatTone.chain(add(new Tone.Panner(0.15)), drumFilter);
  const hatSynth = add(
    new Tone.NoiseSynth({
      noise: { type: "white" },
      envelope: { attack: 0.002, decay: 0.09, sustain: 0, release: 0.03 },
      volume: VOLUME.hat,
    }),
  );
  hatSynth.chain(add(new Tone.Filter(7500, "highpass")), hatTone);
  const hat = (time, velocity = 1) => hatSynth.triggerAttack(time, velocity);
  const tickSynth = add(
    new Tone.NoiseSynth({
      noise: { type: "white" },
      envelope: { attack: 0.001, decay: 0.025, sustain: 0, release: 0.01 },
      volume: VOLUME.tick,
    }),
  );
  tickSynth.chain(add(new Tone.Filter(8500, "highpass")), hatTone);
  const tick = (time, velocity = 1) => tickSynth.triggerAttack(time, velocity);

  // Recorded hands: frame drums and the bell a little left, claps in the middle
  const handsPan = add(new Tone.Panner(-0.18).connect(out));
  handsPan.connect(verbSend(0.16));
  const hands = add(
    kit("hand-percussion", { levels: { frameDrum: VOLUME.frame, frameDrumMuted: VOLUME.tek, handBell: VOLUME.bell } }),
  );
  hands.chain(add(new Tone.Filter({ type: "lowpass", frequency: 8000, rolloff: -12 })), handsPan);
  const FRAME_SOUND = { D: ["frameDrum", 0.9], t: ["frameDrumMuted", 0.78], k: ["frameDrumMuted", 0.38] };
  function frames(time, bar, step, name, level = 1) {
    const p = noteAt(pick(FRAME[name], bar), step);
    if (!p) return;
    const [drum, velocity] = FRAME_SOUND[p.symbol];
    hands.play(drum, time + late(6, bar, step, 21), velocity * level * (0.85 + 0.3 * hash(bar, step, 7)));
  }
  const tek = (time, velocity) => hands.play("frameDrumMuted", time, velocity);
  const bell = (time, bar, velocity = 0.7) => hands.play("handBell", time + late(5, bar, 0, 22), velocity);

  const clapKit = add(kit("hand-percussion", { levels: { claps: VOLUME.claps } }));
  clapKit.chain(add(new Tone.Filter({ type: "lowpass", frequency: 7500, rolloff: -12 })), out);
  clapKit.connect(verbSend(0.2));
  const clap = (time, bar, step, velocity = 0.85) =>
    clapKit.play("claps", time + late(4, bar, step, 23), velocity * (0.9 + 0.2 * hash(bar, step, 8)));

  // Orchestral snare (the build's roll), cymbals and gong (the hits on the drops)
  const orch = add(
    kit("orchestral-percussion", { levels: { snare: VOLUME.snare, gong: VOLUME.gong, cymbals: VOLUME.crash } }),
  );
  const orchTone = add(new Tone.Filter({ type: "lowpass", frequency: 8000, rolloff: -12 }).connect(out));
  orch.connect(orchTone);
  orchTone.connect(verbSend(0.3));
  const snare = (time, velocity) => orch.play("snare", time, velocity);
  const crash = (time, velocity = 0.6) => orch.play("cymbals", time, velocity);
  const gong = (time, velocity = 0.7) => orch.play("gong", time, velocity);

  // The groove every loud section shares; options switch parts on and off.
  function groove(time, bar, step, chord, options = {}) {
    const { kicks = true, kickLevel = 1, bass = "roll", bassLevel = 1, hats = true, ticks = false, claps = true, frame = "drop", frameLevel = 1 } = options;
    if (kicks && step % 4 === 0) kick(time, kickLevel);
    if (bass) bassline(time, bar, step, bass, chord, bassLevel);
    if (hats && step % 4 === 2) hat(time, 0.75 + 0.25 * hash(bar, step, 1));
    if (ticks && step % 2 === 1) tick(time, 0.5 + 0.5 * hash(bar, step, 2));
    if (claps && (step === 4 || step === 12)) clap(time, bar, step);
    if (frame) frames(time, bar, step, frame, frameLevel);
  }

  // ── Bass: a short filtered saw, three to a beat ─────────────
  // Each note starts with a spike as its filter snaps shut. A gentle soft
  // clip rounds the spikes off, so the bass can be loud without using up
  // the headroom; the lane's lowpass after it smooths the result, and the
  // level is set last (so it doesn't change how hard the clip is driven).
  const bassTone = add(new Tone.Filter({ type: "lowpass", frequency: 950, rolloff: -12 }));
  const bassClip = add(new Tone.WaveShaper((x) => Math.tanh(2.2 * x) / Math.tanh(2.2), 2048));
  bassClip.oversample = "4x";
  const bassSynth = add(
    new Tone.MonoSynth({
      oscillator: { type: "sawtooth" },
      filter: { type: "lowpass", Q: 1, rolloff: -24 },
      envelope: { attack: 0.002, decay: 0.1, sustain: 0.8, release: 0.025 },
      filterEnvelope: {
        attack: 0.003, decay: 0.09, sustain: 0.25, release: 0.03,
        baseFrequency: 80, octaves: 2.6, exponent: 2,
      },
    }),
  );
  bassSynth.chain(add(new Tone.Gain(0.6)), bassClip, bassTone, add(new Tone.Volume(VOLUME.bass)), bassBus);
  // The three notes of a beat lean on the first, like a gallop
  const BASS_ACCENT = [0, 1, 0.82, 0.9];
  function bassline(time, bar, step, name, chord, level = 1) {
    const b = noteAt(pick(BASS[name], bar), step);
    if (!b) return;
    const midi = degreeToMidi(chord.degree + BASS_STEPS[b.symbol]);
    bassSynth.triggerAttackRelease(hz(midi), steps(1) * 0.78, time, level * BASS_ACCENT[step % 4]);
  }

  // A plain sine under the quiet sections, in one fixed octave (E1 to D♯2)
  const sub = add(
    new Tone.Synth({
      oscillator: { type: "sine" },
      envelope: { attack: 0.08, decay: 0.2, sustain: 0.9, release: 0.6 },
      volume: VOLUME.sub,
    }).connect(bassBus),
  );
  function subNote(chord, time, length, velocity = 0.7) {
    const midi = degreeToMidi(chord.degree);
    sub.triggerAttackRelease(hz(E1 + ((((midi - E1) % 12) + 12) % 12)), length, time, velocity);
  }

  // ── Arp: a gated saw pluck through a filter that the lanes sweep ──
  const arpFilter = add(new Tone.Filter({ type: "lowpass", frequency: 350, rolloff: -12, Q: 0.8 }));
  const arpPan = add(new Tone.Panner(0.22).connect(musicBus));
  arpPan.connect(delaySend(0.22));
  arpPan.connect(verbSend(0.1));
  const arpSynth = add(
    new Tone.Synth({
      oscillator: { type: "sawtooth" },
      envelope: { attack: 0.004, decay: 0.08, sustain: 0.3, release: 0.05 },
      volume: VOLUME.arp,
    }),
  );
  arpSynth.chain(arpFilter, add(new Tone.Filter({ type: "lowpass", frequency: 4500, rolloff: -12 })), arpPan);
  function arpLine(time, bar, step, name, chord, level = 1) {
    const symbol = pick(ARP[name], bar).replace(/\s/g, "")[step];
    if (symbol === ".") return;
    const accent = [0.82, 0.78, 1, 0.78][step % 4]; // leaning on the off-beat, clear of the kick
    arpSynth.triggerAttackRelease(chord.arp[Number(symbol)], steps(1) * 0.55, time, level * accent * (0.9 + 0.1 * hash(bar, step, 3)));
  }

  // ── Lead: a resonant saw that squelches on every note ───────
  const leadTone = add(new Tone.Filter({ type: "lowpass", frequency: 1500, rolloff: -12 }));
  const leadPan = add(new Tone.Panner(-0.1).connect(musicBus));
  leadPan.connect(delaySend(0.24));
  leadPan.connect(verbSend(0.14));
  const lead = add(
    new Tone.MonoSynth({
      oscillator: { type: "sawtooth" },
      filter: { type: "lowpass", Q: 2, rolloff: -12 },
      envelope: { attack: 0.004, decay: 0.2, sustain: 0.7, release: 0.09 },
      filterEnvelope: {
        attack: 0.004, decay: 0.15, sustain: 0.3, release: 0.1,
        baseFrequency: 450, octaves: 2.3, exponent: 2,
      },
      portamento: 0.025,
      volume: VOLUME.lead,
    }),
  );
  lead.chain(leadTone, leadPan);
  function leadLine(time, bar, step, name, octave = 0, level = 1) {
    const n = lineAt(LINES[name], bar * 16 + step);
    if (!n) return;
    const midi = midiOf(ornament(n.note).note) + octave;
    lead.triggerAttackRelease(hz(midi), Math.max(0.05, steps(n.length) * 0.85), time, level * (0.82 + 0.18 * hash(bar, step, 5)));
  }

  // ── Violin (recorded): the human voice of the song ──────────
  const violinTone = add(new Tone.Filter({ type: "lowpass", frequency: 5500, rolloff: -12, Q: 0 }).connect(out));
  violinTone.connect(verbSend(0.42));
  violinTone.connect(delaySend(0.14));
  const violin = add(sampler("violin", { attack: 0.03, release: 0.3, volume: VOLUME.violin }).connect(violinTone));
  let lastViolin = null; // the last note's MIDI number, for slides
  // index: which 16th of the line (bar × 16 + step)
  function violinLine(time, index, name, level = 0.85) {
    const n = lineAt(LINES[name], index);
    if (!n) return;
    const { note, scoop, slide } = ornament(n.note);
    const midi = midiOf(note);
    let bend;
    if (scoop) bend = [[0, -90], [0.1, 0]];
    else if (slide && lastViolin !== null && lastViolin !== midi && Math.abs(lastViolin - midi) <= 4) {
      bend = [[0, (lastViolin - midi) * 100], [0.13, 0]];
    }
    lastViolin = midi;
    const velocity = level * (0.9 + 0.1 * hash(index, n.length, 9));
    violin.triggerAttackRelease(note, steps(n.length) + 0.06, time + late(12, index, n.length, 41), velocity, { bend });
  }

  // ── Harp (recorded): rolled chords, and runs that answer the tune ──
  const harpPan = add(new Tone.Panner(0.2).connect(out));
  harpPan.connect(verbSend(0.32));
  harpPan.connect(delaySend(0.1));
  const harp = add(sampler("harp", { release: 1, volume: VOLUME.harp }).connect(harpPan));
  function harpRoll(time, bar, step, chord, level = 1) {
    if (step % 2) return;
    const note = chord.harp[HARP_ROLL[bar % 2][step / 2]];
    const accent = step % 8 === 0 ? 1.15 : 1;
    harp.triggerAttackRelease(note, steps(6), time + late(8, bar, step, 42), level * accent * (0.55 + 0.15 * hash(bar, step, 10)));
  }
  function harpRuns(time, bar, step, name, level = 0.8) {
    for (const run of HARP_RUNS[name]) {
      const k = step - run.step;
      if (run.bar !== bar || k < 0 || k >= run.count) continue;
      const midi = degreeToMidi(degreeOf(midiOf(run.from)) + run.dir * k);
      harp.triggerAttackRelease(hz(midi), steps(4), time + late(6, bar, step, 43), level * (0.6 + (0.35 * k) / run.count));
    }
  }
  function harpLine(time, index, name, level = 0.7) {
    const n = lineAt(LINES[name], index);
    if (n) harp.triggerAttackRelease(n.note, steps(8), time + late(8, index, 1, 44), level * (0.85 + 0.15 * hash(index, 2, 11)));
  }
  // A chord rolled from the bottom up
  function harpChord(time, notes, velocity = 0.8) {
    notes.forEach((note, i) => harp.triggerAttackRelease(note, steps(24), time + i * 0.045, velocity));
  }

  // ── Drone (recorded harmonium): root and fifth, breathing every two bars ──
  const droneGain = add(new Tone.Gain(0).connect(musicBus));
  droneGain.connect(verbSend(0.35));
  const drone = add(sampler("harmonium", { attack: 0.5, release: 1.2, volume: VOLUME.drone }));
  drone.chain(add(new Tone.Filter({ type: "lowpass", frequency: 1800, rolloff: -12 })), droneGain);
  function droneChord(time, bar, step, chord) {
    if (step !== 0 || bar % 2 || (DRONE_LEVEL(bar) < 0.01 && DRONE_LEVEL(bar + 1.9) < 0.01)) return;
    drone.triggerAttackRelease(chord.drone, steps(32) - 0.3, time, 0.7);
  }

  // Wind: pink noise through a slowly wandering bandpass. It runs all the
  // time; WIND_LEVEL decides how much you hear.
  const windGain = add(new Tone.Gain(0).connect(out));
  windGain.connect(verbSend(0.4));
  const windFilter = add(
    new Tone.AutoFilter({
      frequency: 0.07,
      depth: 1,
      baseFrequency: 350,
      octaves: 2.6,
      filter: { type: "bandpass", rolloff: -12, Q: 1.4 },
      wet: 1,
    }).start(),
  );
  const wind = add(new Tone.Noise({ type: "pink", volume: VOLUME.wind }));
  wind.chain(windFilter, windGain);
  wind.start();

  // Riser: white noise through a bandpass that climbs. It also runs all the
  // time, silent until a swell or a build opens its gain.
  const riserFilter = add(new Tone.Filter({ type: "bandpass", frequency: 400, Q: 1.2 }));
  const riserGain = add(new Tone.Gain(0).connect(out));
  riserGain.connect(verbSend(0.4));
  const riser = add(new Tone.Noise({ type: "white", volume: VOLUME.riser }));
  riser.chain(riserFilter, riserGain);
  riser.start();
  // One rising breath into the next section
  function swell(time, length, peak = 0.5) {
    const g = riserGain.gain;
    g.cancelAndHoldAtTime(time);
    g.linearRampToValueAtTime(0.02, time + 0.02);
    g.linearRampToValueAtTime(peak, time + length);
    g.linearRampToValueAtTime(0, time + length + 0.1);
    const f = riserFilter.frequency;
    f.cancelAndHoldAtTime(time);
    f.exponentialRampToValueAtTime(400, time + 0.02);
    f.exponentialRampToValueAtTime(3200, time + length);
  }

  // ── Sections ────────────────────────────────────────────────
  // Each gets { time, bar, step, section, progress }: section.bar counts
  // from the start of the section, progress goes 0 → 1 across it.
  const isLastBar = (section) => section.bar === section.bars - 1;

  // Last bar of a loud section: a swell, and the snare rolls through the second half.
  function fill(time, step) {
    if (step === 0) swell(time, steps(16));
    if (step >= 8) snare(time, 0.3 + (step - 8) * 0.06);
  }

  function intro({ time, bar, step, section }) {
    const sb = section.bar;
    const last = isLastBar(section);
    droneChord(time, bar, step, CHORDS.E);
    if (step === 0 && sb % 4 === 0) bell(time, bar, 0.7);
    // The frame drums play a maqsum from the first bar; the harp answers them
    if (!(last && step >= 12)) frames(time, bar, step, "intro", Math.min(1, 0.75 + sb * 0.03));
    harpLine(time, (sb % 8) * 16 + step, "INTRO");
    // The engine starts under the sand (see DRUM_CUTOFF and BASS_TONE)
    if (sb >= 8) {
      const level = 0.65 + (sb - 8) * 0.045;
      groove(time, bar, step, CHORDS.E, { hats: false, claps: false, frame: null, kickLevel: level, bassLevel: level });
    }
    if (last) {
      if (step === 0) swell(time, steps(16), 0.4);
      if (step >= 12) tek(time, 0.4 + (step - 12) * 0.15);
    }
  }

  function ignition({ time, bar, step, section }) {
    const sb = section.bar;
    const last = isLastBar(section);
    const chord = chordAt("A", sb);
    if (sb === 0 && step === 0) crash(time, 0.5);
    if (step === 0 && sb % 4 === 0) bell(time, bar, 0.55);
    droneChord(time, bar, step, CHORDS.E);
    // Hats after four bars, claps and the arp after eight
    groove(time, bar, step, chord, {
      hats: sb >= 4,
      claps: sb >= 8 && !(last && step >= 8),
      bass: sb < 8 ? "roll" : "shape",
    });
    if (sb >= 8) arpLine(time, bar, step, "b", chord, 0.55 + ((sb - 8) * 0.45) / 8);
    if (last) fill(time, step);
  }

  // Caravan, Engine and Night Crossing (see `phrases` in info.sections)
  function drop({ time, bar, step, section }) {
    const sb = section.bar;
    const pb = sb % 8; // bar within the phrase
    const phrase = section.phrases[Math.floor(sb / 8)];
    const chord = chordAt(section.harmony, sb);
    const last = isLastBar(section);
    const next = info.sections[section.index + 1];
    const intoQuiet = last && (next.type === "breakdown" || next.type === "bridge");
    const gap = phrase.gap && pb === 7 && step >= 12; // the engine holds its breath for a beat
    const cut = gap || (intoQuiet && step >= 8);

    if (step === 0 && pb === 0) {
      crash(time, sb === 0 ? 0.75 : 0.45);
      if (sb === 0) gong(time, 0.75);
      else bell(time, bar, 0.6);
    }

    groove(time, bar, step, chord, {
      kicks: !cut,
      bass: cut ? null : phrase.bass,
      hats: !cut,
      ticks: phrase.ticks && !cut,
      claps: !cut && !(last && step >= 8),
      frame: last && step >= 8 ? null : "drop",
    });
    arpLine(time, bar, step, phrase.arp, chord, cut ? 0.6 : 1);

    if (phrase.lead && (phrase.mask?.[pb] ?? 1)) {
      leadLine(time, phrase.lead[1] + pb, step, phrase.lead[0], phrase.octave ?? 0, phrase.level ?? 1);
    }
    if (phrase.violin) violinLine(time, (phrase.violin[1] + pb) * 16 + step, phrase.violin[0], 0.92);
    if (phrase.harp) harpRuns(time, pb, step, phrase.harp);

    // Ends of phrases: a gap with a swell, a tek roll, or the section's fill
    if (phrase.gap && pb === 7 && step === 8) swell(time, steps(8), 0.4);
    if (intoQuiet) {
      if (step === 0) swell(time, steps(16), 0.45);
      // ...and the harp tumbles down two octaves into the quiet
      if (step >= 8) harp.triggerAttackRelease(hz(degreeToMidi(degreeOf(midiOf("E6")) - (step - 8) * 2)), steps(6), time, 0.7);
    } else if (last) {
      fill(time, step);
    } else if (pb === 7 && step >= 12) {
      tek(time, 0.35 + (step - 12) * 0.15);
    }
  }

  // Mirage and Oasis: no kick. The violin over rolled harp chords and the drone.
  function quiet({ time, bar, step, section }, line, violinLevel) {
    const sb = section.bar;
    const chord = chordAt("C", sb);
    if (step === 0 && sb === 0) {
      crash(time, 0.4);
      gong(time, 0.45);
    }
    if (step === 0 && sb % 4 === 0) bell(time, bar, 0.6);
    droneChord(time, bar, step, chord);
    if (step === 0 && sb % 2 === 0) subNote(chord, time, steps(30), 0.7);
    harpRoll(time, bar, step, chord, sb < 8 ? 0.9 : 1);
    violinLine(time, sb * 16 + step, line, violinLevel(sb));
    return { sb, chord };
  }

  function breakdown(at) {
    const { time, bar, step } = at;
    // Three phrases: soft, then fuller, then reaching up into the build
    const { sb, chord } = quiet(at, "V", (b) => (b < 8 ? 0.62 : b < 16 ? 0.85 : 0.95));
    if (sb >= 8) frames(time, bar, step, "soft", 0.8);
    // The arp wakes under the last phrase, still shut (see ARP_CUTOFF)
    if (sb >= 16) arpLine(time, bar, step, "b", chord, 0.5 + ((sb - 16) * 0.4) / 8);
    if (isLastBar(at.section) && step === 0) swell(time, steps(16), 0.35);
  }

  function bridge(at) {
    const { time, bar, step } = at;
    const { chord } = quiet(at, "O", () => 0.9);
    frames(time, bar, step, "soft", 0.8);
    arpLine(time, bar, step, "b", chord, 0.5);
    if (isLastBar(at.section) && step === 0) swell(time, steps(16), 0.35);
  }

  function build({ time, bar, step, section, progress }) {
    const sb = section.bar;
    const chord = CHORDS.E;

    // The breath before the drop: the last beat is silent.
    if (isLastBar(section) && step >= 12) {
      if (step === 12) riserGain.gain.rampTo(0, 0.04, time);
      return;
    }

    // Noise riser: louder and higher all the way up, climbing hardest at the top.
    riserGain.gain.rampTo(0.9 * progress ** 1.6, steps(1), time);
    riserFilter.frequency.rampTo(300 * 2 ** (progress * 3.4), steps(1), time);

    // The engine runs for six bars with the bass shut (see BASS_TONE), then stops.
    droneChord(time, bar, step, chord);
    if (sb < 6) {
      groove(time, bar, step, chord, { hats: true, claps: false, frame: null, bassLevel: 0.75 + progress * 0.25 });
    }

    // Snare roll that doubles in speed every two bars, and 32nds at the very end.
    const every = [8, 8, 4, 4, 2, 2, 1, 1][sb];
    if ((step - (every === 8 ? 4 : 0)) % every === 0) snare(time, Math.min(0.95, 0.25 + progress * 0.75));
    if (sb === 7 && step >= 8) snare(time + steps(0.5), 0.5 + progress * 0.4);
    // Teks on the 8ths keep the hands in it
    if (step % 2 === 0) tek(time + late(5, bar, step, 24), 0.3 + progress * 0.45);

    // The arp sweeps open (ARP_CUTOFF) and the theme's first bar circles round.
    arpLine(time, bar, step, "a", chord, 0.6 + progress * 0.4);
    if (sb >= 4) leadLine(time, 0, step, "A", 0, 0.5 + progress * 0.4);
    if (section.violin) violinLine(time, sb * 16 + step, "BUILD", 0.7 + progress * 0.25);
  }

  function outro({ time, bar, step, section }) {
    const sb = section.bar;
    const chord = CHORDS.E;
    if (sb === 0 && step === 0) crash(time, 0.5);
    droneChord(time, bar, step, chord);

    if (sb < 6) {
      // The engine winds down: hats go after two bars, bass and arp after
      // four, leaving the kick under the frame drums' maqsum.
      groove(time, bar, step, chord, {
        kickLevel: 1 - sb * 0.07,
        bass: sb < 4 ? "roll" : null,
        bassLevel: 1 - sb * 0.1,
        hats: sb < 2,
        claps: false,
        frame: "intro",
        frameLevel: 0.9,
      });
      if (sb < 4) arpLine(time, bar, step, "b", chord, 0.7 - sb * 0.14);
    } else if (sb === 6 && step === 0) {
      // The last hit: kick and gong, the harp rolls an E chord, and E rings out.
      kick(time, 0.8);
      gong(time, 0.7);
      bell(time, bar, 0.6);
      harpChord(time, ["E2", "B2", "E3", "G#3", "B3", "E4", "G#4", "E5"], 0.7);
      subNote(chord, time, steps(26), 0.8);
    }
    // The violin remembers the theme, and comes to rest on E.
    violinLine(time, sb * 16 + step, "OUT", 0.72);
  }

  const PLAY = { intro, ignition, drop, breakdown, bridge, build, outro };

  // ── The conductor: runs on every 16th note ──────────────────
  // Each automation lane and the parameter it drives.
  const LANES = [
    [DRUM_CUTOFF, drumFilter.frequency],
    [BASS_TONE, bassTone.frequency],
    [ARP_CUTOFF, arpFilter.frequency],
    [LEAD_TONE, leadTone.frequency],
    [DRONE_LEVEL, droneGain.gain],
    [WIND_LEVEL, windGain.gain],
    [MIX_HIGHPASS, mixHighpass.frequency],
    [FADE_OUT, out.gain],
  ];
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
      first = false;

      PLAY[section.type]({ time, bar, step, section, progress });
    }),
  );

  return dispose;
}
