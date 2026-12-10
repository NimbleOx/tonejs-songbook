// ─────────────────────────────────────────────────────────────
//  Glacier Heart: melodic dubstep in E minor, 150 bpm, half-time
//  (the snare lands on beat three), thawing into G major.
//
//  A slow tune for a piano, first played alone in the cold, then
//  carried by supersaws over a heavy half-time beat. A growl bass
//  learns to answer it, strings and a violin take it under the ice,
//  and the last drop plays it an octave up over major chords: the
//  same notes, with the sun on them. About four and a half minutes
//  (bar numbers count from 0; the player shows +1):
//
//    0   Snowfield        piano alone: the theme, then its answer over strings
//    16  Meltwater        a soft half-time beat and the sub; the piano's second tune
//    32  Build            snare roll, timpani, a climbing line, one beat of silence
//    40  Drop             supersaw chords, the theme on the lead, the full kit
//    56  Crevasse         the bass takes a tune of its own (a mellow growl), piano stabs
//    72  Build 2          the growl revs up under the roll
//    80  Call & Response  lead and growl trade two bars each, then play together
//    104 Under the Ice    no drums: a solo violin plays the theme over piano and strings
//    120 Final Build      strings and violin climb with the lead
//    128 Thaw             G major: the theme an octave up, a counter-melody, horn, violin
//    152 Open Water       the beat thins, the piano plays the theme home, one last G chord
//
//  Harmony: the drops move Em → C → G → D (two bars each), with a Bm
//  turn the first time round and G/B → Am → D the second. The bridge
//  starts away from home (Cmaj7 → G/D → Em → G/B) and climbs back
//  (Am → G/B → C → D). The last drop keeps the theme's notes and puts
//  major chords under them: G → C → Em → D.
//
//  Recordings (see src/lib/samples.js): the piano, the string section,
//  the solo violin, the horn, the timpani, and the orchestral snare,
//  cymbals and gong. The kick, snare, hats, sub, growl, supersaws and
//  leads are synths, as in the style. The recorded players sit a few
//  milliseconds behind the beat, each note by a different amount.
//
//  One conductor function runs on every 16th note (at the bottom) and
//  works everything out from the bar and step, so you can jump to any
//  section and it plays right. Slow changes are automation lanes.
// ─────────────────────────────────────────────────────────────
import * as Tone from "tone";
import { automation, collector, everyStep, hit, lineAt, sectionAt, steps } from "../lib/music.js";
import { roomImpulse } from "../lib/room.js";
import { kit, loadSamples, sampler } from "../lib/samples.js";

// Each section names its chord sequence (see PROGRESSIONS) and the function that plays it.
export const info = {
  title: "Glacier Heart",
  description:
    "Melodic dubstep in E minor that thaws into G major: a piano theme, supersaw drops, a growl bass that answers back, and a violin under the ice.",
  style: "Melodic dubstep",
  bpm: 150,
  tags: ["epic", "melancholy", "bass-heavy", "half-time", "fable-5-2-extra"],
  length: 168, // bars: 168 × 240 / 150 ≈ 4:29
  sections: [
    { name: "Snowfield", start: 0, type: "intro", chords: "minor" },
    { name: "Meltwater", start: 16, type: "verse", chords: "minor" },
    { name: "Build", start: 32, type: "build", chords: "build1" },
    { name: "Drop", start: 40, type: "drop", chords: "minor" },
    { name: "Crevasse", start: 56, type: "crevasse", chords: "crevasse" },
    { name: "Build 2", start: 72, type: "build", chords: "build2" },
    { name: "Call & Response", start: 80, type: "drop2", chords: "minor" },
    { name: "Under the Ice", start: 104, type: "bridge", chords: "bridge" },
    { name: "Final Build", start: 120, type: "build", chords: "build3" },
    { name: "Thaw", start: 128, type: "thaw", chords: "major" },
    { name: "Open Water", start: 152, type: "outro", chords: "outro" },
  ],
};

// Levels in dB of every instrument: the first place to look when balancing.
// (One line, numbers only: the measuring harness solos parts by rewriting it.)
const VOLUME = { kick: -6.8, snare: -13.3, hat: -30, sub: -13.8, growl: -6.5, saws: -17.3, lead: -12.8, body: -20, bell: -16.3, counter: -23.3, riser: -30, piano: -4, strings: -9, violin: -3, horn: -8, timpani: -7, roll: -16, cymbals: -17, gong: -13 };

// How loud the shared room comes back
const ROOM_RETURN = 1.6;

// ── Harmony ──────────────────────────────────────────────────
// sub: the bass note (the timpani and the growl play it an octave up)
// saw: the supersaw voicing, which the strings share
// lh:  the pianist's left hand, low to high
const CHORDS = {
  Em: { sub: "E1", saw: ["E3", "B3", "E4", "G4", "B4"], lh: ["E2", "B2", "E3", "G3", "B3"] },
  C: { sub: "C2", saw: ["C3", "G3", "E4", "G4", "C5"], lh: ["C2", "G2", "C3", "E3", "G3"] },
  G: { sub: "G1", saw: ["G3", "B3", "D4", "G4", "B4"], lh: ["G2", "D3", "G3", "B3", "D4"] },
  D: { sub: "D2", saw: ["D3", "A3", "D4", "F#4", "A4"], lh: ["D2", "A2", "D3", "F#3", "A3"] },
  Bm: { sub: "B1", saw: ["B2", "F#3", "A3", "D4", "F#4"], lh: ["B1", "F#2", "B2", "D3", "F#3"] },
  Am: { sub: "A1", saw: ["A2", "G3", "C4", "E4", "A4"], lh: ["A1", "E2", "A2", "C3", "E3"] },
  "G/B": { sub: "B1", saw: ["B2", "G3", "D4", "G4", "B4"], lh: ["B1", "G2", "B2", "D3", "G3"] },
  "D/F#": { sub: "F#1", saw: ["F#3", "A3", "D4", "F#4", "A4"], lh: ["F#2", "D3", "F#3", "A3", "D4"] },
  "C/E": { sub: "E1", saw: ["E3", "G3", "C4", "E4", "G4"], lh: ["E2", "C3", "E3", "G3", "C4"] },
  Cmaj7: { sub: "C2", saw: ["C3", "G3", "B3", "E4", "G4"], lh: ["C2", "G2", "B2", "E3", "G3"] },
  "G/D": { sub: "D2", saw: ["D3", "G3", "B3", "D4", "G4"], lh: ["D2", "G2", "B2", "D3", "G3"] },
  Dsus: { sub: "D2", saw: ["D3", "A3", "D4", "G4", "A4"], lh: ["D2", "A2", "D3", "G3", "A3"] },
};

// One chord per bar; a sequence loops if its section is longer.
const PROGRESSIONS = {
  minor: ["Em", "Em", "C", "C", "G", "G", "D", "Bm", "Em", "Em", "C", "C", "G", "G/B", "Am", "D"],
  major: ["G", "G", "C", "C", "Em", "Em", "D", "D/F#", "G", "G", "C", "C", "G/B", "G/B", "Am", "D"],
  crevasse: ["Em", "Em", "G", "G", "C", "C", "D", "D", "Em", "Em", "G", "G", "Am", "Am", "Bm", "Bm"],
  bridge: ["Cmaj7", "Cmaj7", "G/D", "G/D", "Em", "Em", "G/B", "G/B", "Am", "Am", "G/B", "G/B", "C", "C", "Dsus", "D"],
  build1: ["C", "C", "D", "D", "Em", "Em", "D/F#", "D/F#"],
  build2: ["Am", "Am", "Bm", "Bm", "C", "C", "D", "D"],
  build3: ["C", "C", "D", "D", "C/E", "C/E", "D/F#", "D/F#"],
  outro: ["G", "G", "C", "C", "Em", "Em", "D", "D", "G", "G", "C", "C", "G", "G", "G", "G"],
};

// E natural minor (the same notes as G major), in semitones above E
const SCALE = [0, 2, 3, 5, 7, 8, 10];

// ── The theme ────────────────────────────────────────────────
// Sixteen bars, one token per 16th ("-" holds, "." is silence). Three
// times it climbs the same way, a step higher each time (to G, to A, to B),
// then falls back. The second eight bars answer: the climb turns round in
// the middle and reaches up to D before it settles.
const THEME = `
  B4  -  -  -  E5  -  -  -  G5  -  -  -  -  -  F#5 -
  E5  -  -  -  -   -  -  -  .   .  .  .  C5 -  D5  -
  E5  -  -  -  G5  -  -  -  A5  -  -  -  -  -  G5  -
  E5  -  -  -  -   -  -  -  .   .  .  .  B4 -  C5  -
  D5  -  -  -  G5  -  -  -  B5  -  -  -  -  -  A5  -
  G5  -  -  -  -   -  -  -  .   .  .  .  F#5 - G5  -
  A5  -  -  -  -   -  F#5 - -   -  -  -  D5 -  -   -
  F#5 -  -  -  -   -  E5 -  D5  -  -  -  -  -  .   .
  B4  -  -  -  E5  -  -  -  G5  -  -  -  -  -  F#5 -
  E5  -  -  -  -   -  -  -  .   .  .  .  E5 -  G5  -
  A5  -  -  -  G5  -  -  -  E5  -  -  -  -  -  G5  -
  E5  -  -  -  -   -  -  -  .   .  .  .  D5 -  E5  -
  G5  -  -  -  B5  -  -  -  D6  -  -  -  -  -  B5  -
  B5  -  -  -  -   -  A5 -  G5  -  -  -  -  -  .   .
  E5  -  -  -  G5  -  -  -  A5  -  -  -  -  -  G5  -
  F#5 -  -  -  -   -  -  -  -   -  -  -  .  .  .   .`;

// The verse: the piano's second tune, lower and more restless. It starts
// each phrase after the beat and leaves the long notes for the theme.
const VERSE = `
  .   .  .  .  E4  -  G4 -  B4  -  -  -  A4 -  G4  -
  E4  -  -  -  -   -  -  -  .   .  .  .  .  .  .   .
  .   .  .  .  E4  -  G4 -  C5  -  -  -  B4 -  G4  -
  E4  -  -  -  -   -  -  -  .   .  .  .  .  .  D4  -
  .   .  .  .  D4  -  G4 -  B4  -  -  -  D5 -  B4  -
  A4  -  -  -  G4  -  -  -  .   .  .  .  .  .  .   .
  .   .  .  .  F#4 -  A4 -  D5  -  -  -  C5 -  A4  -
  F#4 -  -  -  -   -  -  -  .   .  .  .  B4 -  D5  -
  E5  -  -  -  D5  -  B4 -  G4  -  -  -  A4 -  B4  -
  E4  -  -  -  -   -  -  -  .   .  .  .  .  .  .   .
  .   .  .  .  E4  -  G4 -  C5  -  -  -  D5 -  E5  -
  G5  -  -  -  -   -  E5 -  -   -  -  -  .  .  .   .
  D5  -  -  -  B4  -  -  -  G4  -  -  -  A4 -  B4  -
  D5  -  -  -  -   -  -  -  .   .  .  .  .  .  .   .
  .   .  .  .  A4  -  C5 -  E5  -  -  -  D5 -  C5  -
  A4  -  -  -  -   -  -  -  -   -  -  -  .  .  .   .`;

// The counter-melody of the last drop (a synth, then the horn with it): it
// holds still while the theme climbs and moves while the theme holds.
const COUNTER = `
  D5  -  -  -  -   -  -  -  -   -  -  -  -  -  -   -
  -   -  -  -  .   .  .  .  B4  -  C5 -  D5 -  -   -
  C5  -  -  -  -   -  -  -  -   -  -  -  -  -  -   -
  -   -  -  -  .   .  .  .  C5  -  D5 -  E5 -  -   -
  B4  -  -  -  -   -  -  -  -   -  -  -  -  -  -   -
  -   -  -  -  .   .  .  .  B4  -  A4 -  G4 -  -   -
  A4  -  -  -  -   -  -  -  -   -  -  -  D5 -  -   -
  -   -  -  -  C5  -  -  -  B4  -  -  -  A4 -  -   -
  D5  -  -  -  -   -  -  -  -   -  -  -  -  -  -   -
  -   -  -  -  .   .  .  .  B4  -  C5 -  D5 -  -   -
  C5  -  -  -  -   -  -  -  E5  -  -  -  -  -  -   -
  -   -  -  -  .   .  .  .  E5  -  D5 -  C5 -  -   -
  B4  -  -  -  -   -  -  -  D5  -  -  -  -  -  -   -
  -   -  -  -  -   -  -  -  E5  -  -  -  D5 -  -   -
  C5  -  -  -  -   -  -  -  -   -  -  -  E5 -  -   -
  D5  -  -  -  -   -  -  -  -   -  -  -  .  .  .   .`;

// The builds: the lead climbs the scale in half notes for the last four
// bars and stops a beat early, on the note below the theme's first
const CLIMB = `
  B4  -  -  -  -   -  -  -  C5  -  -  -  -  -  -   -
  D5  -  -  -  -   -  -  -  E5  -  -  -  -  -  -   -
  F#5 -  -  -  -   -  -  -  G5  -  -  -  -  -  -   -
  A5  -  -  -  -   -  -  -  -   -  -  -  .  .  .   .`;

// The horn's line in the second half of the bridge: one note for every two
// bars, rising with the bass
const HORN_RISE = ["A4", "B4", "C5", "D5"];

// ── The sub bass ─────────────────────────────────────────────
// One line per bar of the drops, one token per 8th note. It holds under
// the kick and the snare, then walks to the next chord.
const SUB = {
  minor: [
    "E1 - - - - - E1 -", "E1 - - - G1 - A1 B1",
    "C2 - - - - - C2 -", "C2 - - - B1 - A1 -",
    "G1 - - - - - G1 -", "G1 - - - B1 - C2 -",
    "D2 - - - - - D2 -", "B1 - - - A1 - F#1 -",
    "E1 - - - - - E1 -", "E1 - - - G1 - A1 B1",
    "C2 - - - - - C2 -", "C2 - - - B1 - A1 -",
    "G1 - - - - - G1 -", "B1 - - - - - B1 -",
    "A1 - - - - - C2 -", "D2 - - - - - . .",
  ],
  major: [
    "G1 - - - - - G1 -", "G1 - - - A1 - B1 -",
    "C2 - - - - - C2 -", "C2 - - - B1 - G1 -",
    "E1 - - - - - E1 -", "E1 - - - G1 - B1 -",
    "D2 - - - - - D2 -", "F#1 - - - - - F#1 -",
    "G1 - - - - - G1 -", "G1 - - - A1 - B1 -",
    "C2 - - - - - C2 -", "C2 - - - - - C2 -",
    "B1 - - - - - B1 -", "B1 - - - D2 - B1 -",
    "A1 - - - - - C2 -", "D2 - - - - - D2 -",
  ],
};

// ── The growl bass ───────────────────────────────────────────
// One token per 16th: a digit for the note (scale steps above the chord's
// root: 1 = root, 3 = third, 5 = fifth, 7 = seventh, 8 = octave) and a
// letter for the mouth shape:
//   o  closed and dark          w  "wow": opens and closes over the note
//   y  "yah": snaps open        r  a fast wobble for as long as the note lasts
const GROWL = {
  // Crevasse: the bass's own tune, up the chord and back down (two bars)
  riff: ["1o - - - . . 1o - 3w - - - 5o - . .", "8w - - - 7o - 5o - . . 3o - 1w - - -"],
  // Call & Response: its two answers to the lead (two bars each)
  calls: [
    ["1w - - - . . 1y - 1y - . . 3w - - -", "5w - - - - - . . 1r - - - - - - -"],
    ["1w - - - . . 1y - 3y - . . 5w - - -", "1w - - - - - . . 1r - - - 5y - 8y -"],
  ],
  // ...then under the lead, out of its way
  under: ["1w - - - . . . . . . 1y - 5y - . .", "1w - - - . . 8y - . . . . 1r - - -"],
  // ...and in the gaps the theme leaves on beat three of its held bars
  fill: ". . . . . . . . 1y - 8y - . . . .",
};
const VOWELS = { a: [730, 1090, 2440], o: [570, 840, 2410], u: [300, 870, 2240], i: [270, 2290, 3010] };

// ── Drums ────────────────────────────────────────────────────
// Half-time: the snare is always on beat three (step 8). Kick grids are
// two bars long: x = hit, o = soft hit.
const KICK = {
  verse: ["x... .... .... ....", "x... .... ..x. ...."],
  crevasse: ["x... .... ..x. ....", "x... .x.. .... ..x."],
  drop: ["x... .... ..x. ....", "x... ..x. .... ..o."],
};
// Hats: x = hit, o = soft, r = two quick ones, t = a triplet across the beat
const grid = (pattern) => pattern.replace(/\s/g, "");
const HATS = {
  verse: [grid("x... x... x... x.o.")],
  sixteenths: [grid("xoxo xoxo xoxo xoxo"), grid("xoxo xoxo xoxo xor.")],
  drop: [grid("x.o. x.o. x.o. x.ox"), grid("x.o. x.ox x.o. t...")],
  busy: [grid("xoxo x.xo xoxo x.xx"), grid("xoxo x.xo xoxo t...")],
};
// The builds' snare roll: a hit every this many 16ths, bar by bar (16 = beat three only)
const ROLL = [16, 16, 8, 8, 4, 2, 2, 1];

// The piano: its left hand's broken chords (which chord note on each 8th, by
// bar of the chord) and its stabs in the Crevasse
const FLOW = [[0, 1, 2, 3, 4, 3, 2, 1], [0, 2, 3, 4, 3, 2, 3, 1]];
const STABS = [".... ..x. .... x...", ".... ..x. ..x. ...."];

// ── Automation ───────────────────────────────────────────────
// [bar, value] points; the conductor reads these on every 16th note.
// Repeating a bar makes an instant jump.

// The supersaws: a quiet pad in the verses, swelling through the builds
const SAW_LEVEL = automation([
  [0, 0], [23.9, 0], [24, 0.3], [32, 0.35], [39.75, 0.95], [40, 1], [56, 1], [56, 0.3],
  [72, 0.35], [79.75, 0.95], [80, 1], [104, 1], [104, 0], [120, 0], [120, 0.35],
  [127.75, 0.95], [128, 0.95], [152, 0.95], [152, 0.5], [160, 0.25], [164, 0],
]);
// ...and their filter, which the builds sweep open
const SAW_CUTOFF = automation(
  [
    [0, 600], [24, 600], [32, 800], [39.75, 4000], [40, 3600], [48, 4000], [56, 4200], [56, 700],
    [64, 900], [72, 900], [79.75, 4200], [80, 3600], [96, 4200], [104, 4200], [120, 700],
    [127.75, 4500], [128, 4000], [144, 4600], [152, 4600], [152, 2200], [164, 900],
  ],
  { exponential: true },
);
// The growl's top: muffled while it carries the Crevasse, open for its answers
const GROWL_CUTOFF = automation(
  [[0, 1000], [56, 1000], [64, 1300], [72, 1500], [79.75, 2800], [80, 3000]],
  { exponential: true },
);
// Drum lowpass: soft in the verses and at the end
const DRUM_CUTOFF = automation(
  [
    [0, 3000], [16, 3000], [24, 5000], [32, 9000], [40, 18000], [56, 18000], [56, 9000],
    [72, 12000], [80, 18000], [152, 18000], [152, 7000], [160, 3000],
  ],
  { exponential: true },
);
// The piano: up front when it is alone, tucked in when the band is loud
const PIANO_LEVEL = automation([
  [0, 1.5], [14, 1.5], [16, 1.3], [32, 1.1], [40, 0.8], [56, 0.8], [56, 1], [72, 1], [80, 0.8],
  [104, 0.8], [104, 1.3], [119, 1.3], [120, 1], [128, 0.9], [152, 0.9], [152, 1.1], [168, 1.2],
]);
const STRINGS_LEVEL = automation([
  [0, 0.6], [16, 0.7], [32, 0.9], [64, 0.7], [72, 0.9], [104, 0.65], [112, 0.7], [119.5, 0.95],
  [120, 0.9], [127.75, 1.3], [128, 0.8], [152, 0.8], [160, 1], [168, 0.9],
]);
// Thins the whole mix out at the top of each build, so the drop hits harder
const MIX_HIGHPASS = automation(
  [
    [38.5, 20], [39.75, 260], [40, 20], [78.5, 20], [79.75, 260], [80, 20],
    [126.5, 20], [127.75, 300], [128, 20],
  ],
  { exponential: true },
);
// A gentle fade under the last chord
const FADE_OUT = automation([[165, 0.97], [168, 0.34]], { exponential: true }); // the level before the fade is the song's overall trim

// ── Little helpers ───────────────────────────────────────────
const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);
const midiOf = (note) => Tone.Frequency(note).toMidi();
const up = (note, semitones) => (semitones ? Tone.Frequency(note).transpose(semitones).toNote() : note);
// A note `stepsUp` scale steps above `midi` (which must be in the scale)
function scaleUp(midi, stepsUp) {
  const degree = SCALE.indexOf((((midi - 40) % 12) + 12) % 12);
  const target = degree + stepsUp;
  return midi - SCALE[degree] + 12 * Math.floor(target / 7) + SCALE[target % 7];
}

// A small deterministic "random" number from 0 to 1 for (bar, step, salt), so
// the same bar always plays the same way.
function hash(bar, step, salt = 0) {
  let h = Math.imul(bar + 1, 73856093) ^ Math.imul(step + 1, 19349663) ^ Math.imul(salt + 1, 83492791);
  h = Math.imul(h ^ (h >>> 15), 2246822519);
  h = Math.imul(h ^ (h >>> 13), 3266489917);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
// A player's feel: up to `ms` milliseconds behind the beat, a different
// amount for every note. Only the recorded instruments get it.
const late = (ms, bar, step, salt) => (ms / 1000) * hash(bar, step, salt);

// The recordings the song plays; the player loads them before it starts.
export const load = () =>
  Promise.all(["piano", "strings", "violin", "horn", "timpani", "orchestral-percussion"].map(loadSamples));

export function createSong() {
  const { add, dispose } = collector();

  // ── Mixing ──────────────────────────────────────────────────
  //   drums ─→ drumBus (a lowpass, see DRUM_CUTOFF) ──┐
  //   sub, growl ─→ bassDuck (ducks under the kick) ──┤
  //   supersaws ─→ filter ─→ level ─→ sawPump ────────┼→ out ─→ mixHighpass ─→ speakers
  //   lead, counter, strings, violin, horn ─→ lean ───┤
  //   piano, bell, percussion, effects ───────────────┘
  // One room and one echo, fed by send gains.
  const mixHighpass = add(new Tone.Filter({ type: "highpass", frequency: 20, rolloff: -12 }).toDestination());
  const out = add(new Tone.Gain(1).connect(mixHighpass));

  const roomIn = add(new Tone.Filter(160, "highpass"));
  const room = add(new Tone.Convolver(roomImpulse(4.2, { preDelay: 0.03, bright: 6500, dark: 1300 })));
  roomIn.chain(room, add(new Tone.Gain(ROOM_RETURN)), out);
  const toRoom = (from, amount) => from.connect(add(new Tone.Gain(amount).connect(roomIn)));

  const echoIn = add(new Tone.Filter(250, "highpass"));
  const echo = add(new Tone.FeedbackDelay({ delayTime: "8n.", feedback: 0.32, wet: 1 }));
  const echoTone = add(new Tone.Filter({ type: "lowpass", frequency: 3200, rolloff: -12 }));
  echoIn.chain(echo, echoTone, out);
  toRoom(echoTone, 0.25);
  const toEcho = (from, amount) => from.connect(add(new Tone.Gain(amount).connect(echoIn)));

  const drumBus = add(new Tone.Filter({ type: "lowpass", frequency: 18000, rolloff: -12 }).connect(out));
  const bassDuck = add(new Tone.Gain(1).connect(out));
  const sawPump = add(new Tone.Gain(1).connect(out));
  // The tunes lean back a little under the drops' kick and snare (see beat)
  const lean = add(new Tone.Gain(1).connect(out));

  // A smooth gain dip that eases back: the sidechain "pump".
  function dip(param, time, depth, recover) {
    param.cancelAndHoldAtTime(Math.max(0, time - 0.01));
    param.linearRampToValueAtTime(depth, time);
    param.linearRampToValueAtTime(depth, time + 0.025);
    param.linearRampToValueAtTime(depth + (1 - depth) * 0.7, time + recover * 0.5);
    param.linearRampToValueAtTime(1, time + recover);
  }

  // ── Drums ───────────────────────────────────────────────────
  // Kick: a sine that drops fast in pitch, tuned to G (in both keys' chords)
  const kickSynth = add(
    new Tone.MembraneSynth({
      pitchDecay: 0.05, octaves: 6, volume: VOLUME.kick,
      envelope: { attack: 0.001, decay: 0.42, sustain: 0, release: 0.05 },
    }).connect(drumBus),
  );
  function kick(time, velocity = 1) {
    kickSynth.triggerAttackRelease("G1", 0.32, time, velocity);
    dip(bassDuck.gain, time, 0.3, 0.2); // the bass gets out of the kick's way
  }

  // Snare: bright noise, a tuned body and a mid crack, with a long tail in the room
  const snareTone = add(new Tone.Filter({ type: "lowpass", frequency: 6000, rolloff: -24 }).connect(drumBus));
  toRoom(snareTone, 0.32);
  const snareNoise = add(
    new Tone.NoiseSynth({
      noise: { type: "white" }, volume: VOLUME.snare,
      envelope: { attack: 0.001, decay: 0.22, sustain: 0, release: 0.03 },
    }),
  );
  snareNoise.chain(add(new Tone.Filter(350, "highpass")), snareTone);
  const snareBody = add(
    new Tone.MembraneSynth({
      pitchDecay: 0.02, octaves: 2.5, volume: VOLUME.snare + 2,
      envelope: { attack: 0.001, decay: 0.16, sustain: 0, release: 0.03 },
    }).connect(snareTone),
  );
  const snareCrack = add(
    new Tone.NoiseSynth({
      noise: { type: "pink" }, volume: VOLUME.snare + 3,
      envelope: { attack: 0.001, decay: 0.09, sustain: 0, release: 0.02 },
    }),
  );
  snareCrack.chain(add(new Tone.Filter({ type: "bandpass", frequency: 1500, Q: 0.9 })), snareTone);
  function snare(time, velocity = 1) {
    snareNoise.triggerAttackRelease(0.22, time, velocity);
    snareBody.triggerAttackRelease("G3", 0.12, time, velocity);
    snareCrack.triggerAttackRelease(0.09, time, velocity);
    dip(bassDuck.gain, time, 0.6, 0.15); // the bass leans out of the snare's way too
  }

  // Hats: white noise through a highpass, short and quiet, a touch to the right
  const hatSynth = add(
    new Tone.NoiseSynth({
      noise: { type: "white" }, volume: VOLUME.hat,
      envelope: { attack: 0.001, decay: 0.035, sustain: 0, release: 0.02 },
    }),
  );
  hatSynth.chain(
    add(new Tone.Filter(8000, "highpass")),
    add(new Tone.Filter(11000, "lowpass")), // takes the sizzle off
    add(new Tone.Panner(0.15)),
    drumBus,
  );
  function hatCell(cell, time, level) {
    const at = (offset, velocity) => hatSynth.triggerAttackRelease(0.035, time + steps(offset), velocity * level);
    if (cell === "x") at(0, 0.8);
    else if (cell === "o") at(0, 0.42);
    else if (cell === "r") [0, 0.5].forEach((o, i) => at(o, 0.6 - i * 0.15));
    else if (cell === "t") [0, 4 / 3, 8 / 3].forEach((o, i) => at(o, 0.5 + i * 0.13));
  }

  // The half-time kit: kick pattern, snare on three, hats
  // (pump: the lead and the orchestra dip under each full kick and the snare)
  function beat(time, bar, step, { kicks, hats = null, kickLevel = 1, snareLevel = 1, hatLevel = 1, pump = false }) {
    const k = hit(kicks[bar % kicks.length], step);
    const onSnare = step === 8 && snareLevel > 0;
    if (k) kick(time, kickLevel * (k === 1 ? 1 : 0.6));
    if (onSnare) snare(time, snareLevel);
    if (pump && (k === 1 || onSnare)) dip(lean.gain, time, 0.6, 0.24);
    if (hats) hatCell(hats[bar % hats.length][step], time, hatLevel * (0.85 + 0.15 * hash(bar, step, 1)));
  }
  // The end of a section: three snare hits climbing into the next one, around
  // the kick's pickup on step 14
  function fill(time, step, level = 1) {
    if (step === 12 || step === 13 || step === 15) snare(time, level * (0.5 + (step - 12) * 0.13));
  }

  // The orchestra's percussion (recorded): the builds' snare roll, a pair of
  // crash cymbals on the big downbeats, and a gong
  const roll = add(kit("orchestral-percussion", { volume: VOLUME.roll }).connect(out));
  toRoom(roll, 0.3);
  const cymbalTone = add(new Tone.Filter(9000, "lowpass").connect(out));
  toRoom(cymbalTone, 0.35);
  const cymbals = add(kit("orchestral-percussion", { volume: VOLUME.cymbals }).connect(cymbalTone));
  const gong = add(kit("orchestral-percussion", { volume: VOLUME.gong }).connect(out));
  toRoom(gong, 0.4);
  const crash = (time, velocity) => cymbals.play("cymbals", time, velocity);

  const timpani = add(sampler("timpani", { volume: VOLUME.timpani }).connect(out));
  toRoom(timpani, 0.3);
  const timp = (chord, time, bar, velocity) =>
    timpani.triggerAttackRelease(up(chord.sub, 12), 1.6, time + late(4, bar, 0, 61), velocity);

  // ── Sub: a sine with a little drive, so small speakers hear it too ──
  const sub = add(
    new Tone.Synth({
      oscillator: { type: "sine" }, volume: VOLUME.sub,
      envelope: { attack: 0.006, decay: 0.5, sustain: 0.8, release: 0.1 },
    }),
  );
  sub.chain(
    add(new Tone.Distortion({ distortion: 0.1, oversample: "4x" })),
    add(new Tone.Filter({ type: "lowpass", frequency: 600, rolloff: -24 })),
    bassDuck,
  );
  const subNote = (note, time, length, velocity = 1) =>
    sub.triggerAttackRelease(note, Math.max(0.08, length - 0.03), time, velocity);
  // The drops' bass line (see SUB): 8th notes, read on the even 16ths
  function subLine(time, step, line, velocity = 1) {
    if (step % 2) return;
    const n = lineAt(line, step / 2);
    if (n) subNote(n.note, time, steps(n.length * 2), velocity);
  }

  // ── Growl: three saws, driven, through three band-pass "formant" filters
  //    that move like a mouth (see GROWL), then a lowpass ──
  const growlSynth = add(
    new Tone.Synth({
      oscillator: { type: "fatsawtooth", count: 3, spread: 22 }, volume: VOLUME.growl,
      envelope: { attack: 0.008, decay: 0.1, sustain: 0.9, release: 0.05 },
    }),
  );
  const growlDrive = add(new Tone.Distortion({ distortion: 0.3, oversample: "4x" }));
  const growlSum = add(new Tone.Gain(1));
  const growlTone = add(new Tone.Filter({ type: "lowpass", frequency: 1000, rolloff: -24, Q: 0.7 }));
  growlSynth.connect(growlDrive);
  const formants = [0, 1, 2].map((i) => {
    const band = add(new Tone.Filter({ type: "bandpass", frequency: VOWELS.o[i], Q: [4, 5, 6][i] }));
    growlDrive.chain(band, add(new Tone.Gain([1, 0.7, 0.3][i])), growlSum);
    return band;
  });
  // ...and some of the low end straight through, for body under the vowel
  growlDrive.chain(add(new Tone.Filter({ type: "lowpass", frequency: 240, rolloff: -12 })), add(new Tone.Gain(0.5)), growlSum);
  growlSum.chain(growlTone, add(new Tone.Filter(70, "highpass")), bassDuck);
  toRoom(growlTone, 0.08);

  const mouth = (vowel, glide, time) =>
    VOWELS[vowel].forEach((f, i) => formants[i].frequency.exponentialRampTo(f, glide, time));
  function growlNote(midi, time, length, shape, velocity = 1) {
    growlSynth.triggerAttackRelease(hz(midi), Math.max(0.05, length - 0.02), time, velocity);
    if (shape === "o") mouth("o", 0.02, time);
    else if (shape === "y") {
      mouth("i", 0.01, time);
      mouth("a", 0.07, time + 0.012);
    } else if (shape === "w") {
      mouth("u", 0.01, time);
      mouth("a", length * 0.4, time + 0.012);
      mouth("o", length * 0.5, time + 0.012 + length * 0.4);
    } else {
      // r: an 8th-note-triplet wobble
      const period = steps(4 / 3);
      for (let t = 0; t < length - 0.02; t += period) {
        mouth("a", period * 0.45, time + t);
        mouth("u", period * 0.45, time + t + period * 0.5);
      }
    }
  }
  // Plays a GROWL pattern over a chord (rootMidi is the chord's bass note, an octave up)
  function growlLine(time, pattern, step, rootMidi, level = 1) {
    const n = lineAt(pattern, step);
    if (!n) return;
    const [digit, shape] = n.note;
    growlNote(scaleUp(rootMidi, Number(digit) - 1), time, steps(n.length), shape, level);
  }

  // ── Supersaws: detuned saw chords through a lowpass (SAW_CUTOFF), a level
  //    (SAW_LEVEL) and the sidechain pump ──
  const sawFilter = add(new Tone.Filter({ type: "lowpass", frequency: 600, rolloff: -24, Q: 0.6 }));
  const sawLevel = add(new Tone.Gain(0));
  const saws = add(
    new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: "fatsawtooth", count: 3, spread: 30 }, volume: VOLUME.saws,
      envelope: { attack: 0.01, decay: 0.3, sustain: 0.8, release: 0.25 },
    }),
  );
  saws.maxPolyphony = 16;
  saws.chain(add(new Tone.Filter(150, "highpass")), sawFilter, sawLevel, sawPump);
  toRoom(sawLevel, 0.22);
  const sawChord = (chord, time, length, velocity = 0.8) => saws.triggerAttackRelease(chord.saw, length, time, velocity);
  // A bar of drop chords: struck on the downbeat, with two stabs at the end
  // of every second bar, pumping on every beat (hardest under kick and snare)
  function sawBar(time, bar, step, chord, level = 1) {
    const second = bar % 2 === 1;
    if (step === 0) sawChord(chord, time, steps(second ? 11.5 : 15.5), 0.8 * level);
    if (second && (step === 12 || step === 14)) sawChord(chord, time, steps(1.5), 0.7 * level);
    if (step % 4 === 0) dip(sawPump.gain, time, step % 8 === 0 ? 0.3 : 0.6, 0.32);
  }

  // ── The lead: a singing saw with a little glide and vibrato, and a
  //    triangle "body" that keeps the lower octave when the lead goes up ──
  const leadTone = add(new Tone.Filter({ type: "lowpass", frequency: 3600, rolloff: -24, Q: 0.6 }).connect(lean));
  toEcho(leadTone, 0.2);
  toRoom(leadTone, 0.28);
  const lead = add(
    new Tone.Synth({
      oscillator: { type: "fatsawtooth", count: 3, spread: 16 }, portamento: 0.045, volume: VOLUME.lead,
      envelope: { attack: 0.025, decay: 0.25, sustain: 0.8, release: 0.3 },
    }).connect(leadTone),
  );
  add(new Tone.LFO({ frequency: 5.3, min: -9, max: 9 }).start()).connect(lead.detune);
  const body = add(
    new Tone.Synth({
      oscillator: { type: "triangle" }, portamento: 0.045, volume: VOLUME.body,
      envelope: { attack: 0.025, decay: 0.25, sustain: 0.8, release: 0.3 },
    }).connect(leadTone),
  );
  // Plays `line` at `index` 16ths from its start; returns the note it began, if any
  function leadLine(time, line, index, { shift = 0, level = 1, withBody = false } = {}) {
    const n = lineAt(line, index);
    if (!n) return null;
    const length = steps(n.length) - 0.03;
    lead.triggerAttackRelease(up(n.note, shift), length, time, 0.9 * level);
    if (withBody) body.triggerAttackRelease(n.note, length, time, 0.8 * level);
    return n;
  }

  // Bell: a glassy FM tone that doubles a tune an octave up
  const bellTone = add(new Tone.Filter({ type: "lowpass", frequency: 5000, rolloff: -12 }).connect(out));
  toRoom(bellTone, 0.45);
  toEcho(bellTone, 0.25);
  const bell = add(
    new Tone.FMSynth({
      harmonicity: 3, modulationIndex: 6, volume: VOLUME.bell,
      oscillator: { type: "sine" }, modulation: { type: "sine" },
      envelope: { attack: 0.003, decay: 1.6, sustain: 0, release: 1.2 },
      modulationEnvelope: { attack: 0.002, decay: 0.5, sustain: 0.05, release: 0.5 },
    }).connect(bellTone),
  );
  const bellNote = (note, time, length, velocity) => bell.triggerAttackRelease(note, length, time, velocity);

  // Counter-melody: a soft square with vibrato (the horn joins it later)
  const counterTone = add(new Tone.Filter({ type: "lowpass", frequency: 2200, rolloff: -24, Q: 0.7 }).connect(lean));
  toRoom(counterTone, 0.3);
  const counter = add(
    new Tone.Synth({
      oscillator: { type: "square" }, portamento: 0.03, volume: VOLUME.counter,
      envelope: { attack: 0.05, decay: 0.3, sustain: 0.75, release: 0.35 },
    }).connect(counterTone),
  );
  add(new Tone.LFO({ frequency: 4.8, min: -10, max: 10 }).start()).connect(counter.detune);

  // Riser: noise through a bandpass. It runs all the time; its gain is up
  // only for the swells into sections and the long rise of each build.
  const riserGain = add(new Tone.Gain(0).connect(out));
  toRoom(riserGain, 0.4);
  const riserFilter = add(new Tone.Filter({ type: "bandpass", frequency: 400, Q: 1.2 }));
  const riser = add(new Tone.Noise({ type: "white", volume: VOLUME.riser }));
  riser.chain(riserFilter, riserGain);
  riser.start();
  function swell(time, length, top = 0.4) {
    riserFilter.frequency.exponentialRampTo(350, 0.02, time);
    riserFilter.frequency.exponentialRampTo(3200, length - 0.03, time + 0.03);
    riserGain.gain.rampTo(top, length - 0.05, time);
    riserGain.gain.rampTo(0, 0.12, time + length - 0.04);
  }

  // ── The piano (recorded) ────────────────────────────────────
  const pianoLevel = add(new Tone.Gain(1).connect(out));
  toRoom(pianoLevel, 0.2);
  const piano = add(sampler("piano", { release: 0.9, volume: VOLUME.piano }).connect(pianoLevel));
  const pianoNote = (note, time, length, velocity) => piano.triggerAttackRelease(note, length, time, Math.min(1, velocity));

  // Left hand. open: a rolled fifth and octave on the downbeat, the tenth on
  // beat three; flow: broken chords in 8ths (see FLOW); pulse: octaves in 8ths
  function leftHand(time, bar, step, chord, style, level = 1) {
    const v = level * (0.9 + 0.2 * hash(bar, step, 21));
    const t = time + late(6, bar, step, 22);
    if (style === "open") {
      if (step === 0) [0, 1, 2].forEach((k, i) => pianoNote(chord.lh[k], t + i * 0.035, steps(15), v * (0.6 - i * 0.05)));
      if (step === 8) pianoNote(chord.lh[3], t, steps(8), v * 0.42);
    } else if (style === "flow" && step % 2 === 0) {
      const k = FLOW[bar % 2][step / 2];
      pianoNote(chord.lh[k], t, steps(k === 0 ? 8 : 3), v * (step === 0 ? 0.6 : step % 4 === 0 ? 0.46 : 0.38));
    } else if (style === "pulse" && step % 2 === 0) {
      pianoNote(chord.lh[step % 4 === 0 ? 0 : 2], t, steps(2), v * 0.55);
    }
  }
  // Right hand: a melody line, read at `index` 16ths from its start
  function rightHand(time, bar, step, line, index, level = 1) {
    const n = lineAt(line, index);
    if (n) pianoNote(n.note, time + late(12, bar, step, 23), steps(n.length) + 0.12, level * (0.62 + 0.16 * hash(bar, step, 24)));
  }

  // ── Strings, solo violin and horn (recorded) ────────────────
  const stringsLevel = add(new Tone.Gain(1).connect(lean));
  toRoom(stringsLevel, 0.35);
  const stringsTone = add(new Tone.Filter({ type: "lowpass", frequency: 6500, rolloff: -12 }).connect(stringsLevel));
  const strings = add(sampler("strings", { attack: 0.5, release: 1.4, volume: VOLUME.strings }).connect(stringsTone));
  const stringChord = (chord, time, length, velocity = 0.55) =>
    strings.triggerAttackRelease([chord.saw[0], chord.saw[2], chord.saw[3], chord.saw[4]], length, time, velocity);

  const violinPan = add(new Tone.Panner(-0.15).connect(lean));
  toRoom(violinPan, 0.35);
  toEcho(violinPan, 0.08);
  // (a lowpass keeps the bow noise of the high notes soft, in the room too)
  const violinTone = add(new Tone.Filter({ type: "lowpass", frequency: 6000, rolloff: -12, Q: 0.7 }).connect(violinPan));
  const violin = add(sampler("violin", { attack: 0.04, release: 0.4, volume: VOLUME.violin }).connect(violinTone));
  // The violin leans into its long notes from just below
  function violinLine(time, bar, step, line, index, { shift = 0, level = 1 } = {}) {
    const n = lineAt(line, index);
    if (!n) return;
    const options = n.length >= 6 ? { bend: [[0, -35], [0.09, 0]] } : undefined;
    const velocity = level * (0.64 + 0.14 * hash(bar, step, 32));
    violin.triggerAttackRelease(up(n.note, shift), steps(n.length) + 0.08, time + late(14, bar, step, 31), velocity, options);
  }

  const hornPan = add(new Tone.Panner(0.2).connect(lean));
  toRoom(hornPan, 0.35);
  const horn = add(sampler("horn", { attack: 0.05, release: 0.5, volume: VOLUME.horn }).connect(hornPan));
  const hornNote = (note, time, bar, step, length, velocity) =>
    horn.triggerAttackRelease(note, length, time + late(12, bar, step, 41), velocity * (0.92 + 0.12 * hash(bar, step, 42)));

  function counterLine(time, bar, step, index, withHorn) {
    const n = lineAt(COUNTER, index);
    if (!n) return;
    counter.triggerAttackRelease(n.note, steps(n.length) - 0.03, time, 0.8);
    if (withHorn) hornNote(n.note, time, bar, step, steps(n.length) + 0.05, 0.68);
  }

  // ── Sections ────────────────────────────────────────────────
  // Each gets { time, bar, step, section, sb, progress, chord, changed, hold, last }:
  // sb counts bars from the section's start, progress goes 0 → 1 across it,
  // changed says the chord is new this bar, hold how many bars it lasts.

  // Snowfield: the piano alone, then strings and a low hum under the answer
  function intro({ time, bar, step, sb, chord, changed, hold, last }) {
    leftHand(time, bar, step, chord, sb < 8 ? "open" : "flow");
    rightHand(time, bar, step, THEME, sb * 16 + step);
    if (sb >= 8 && changed && step === 0) {
      stringChord(chord, time, steps(hold * 16), 0.5);
      subNote(chord.sub, time, steps(hold * 16 - 2), 0.45);
    }
    if (last && step === 0) swell(time, steps(16), 0.3);
  }

  // Meltwater: the beat arrives softly; the piano plays its second tune, a
  // bell joins it an octave up, and the supersaws creep in as a pad
  function verse({ time, bar, step, sb, chord, changed, hold, last }) {
    if (sb === 0 && step === 0) crash(time, 0.35);
    beat(time, bar, step, { kicks: KICK.verse, hats: sb >= 4 ? HATS.verse : null, kickLevel: 0.85, snareLevel: 0.6, hatLevel: 0.8 });
    if (last) {
      fill(time, step, 0.7);
      if (step === 0) swell(time, steps(16));
    }
    if (step === 0) subNote(chord.sub, time, steps(14), 0.55);
    leftHand(time, bar, step, chord, "flow", 0.9);
    rightHand(time, bar, step, VERSE, sb * 16 + step, 0.95);
    if (sb >= 8) {
      const n = lineAt(VERSE, sb * 16 + step);
      if (n) bellNote(up(n.note, 12), time, steps(n.length), 0.4);
      if (changed && step === 0) {
        stringChord(chord, time, steps(hold * 16), 0.5);
        sawChord(chord, time, steps(hold * 16 - 0.5), 0.6);
      }
    }
  }

  // The three builds: a recorded snare roll that doubles in speed, timpani on
  // each new chord and rolling in the last bar, a noise riser, the lead
  // climbing for the last four bars, and one silent beat before the drop.
  function build({ time, bar, step, section, sb, progress, chord, changed, hold, last }) {
    if (last && step >= 12) {
      if (step === 12) riserGain.gain.rampTo(0, 0.06, time);
      return;
    }
    riserGain.gain.rampTo(0.8 * progress ** 1.6, steps(1), time);
    riserFilter.frequency.rampTo(300 * 2 ** (progress * 3.4), steps(1), time);

    if (changed && step === 0) {
      const breath = sb + hold >= section.bars ? 4 : 0; // the last chord stops for the silent beat
      sawChord(chord, time, steps(hold * 16 - breath - 0.5), 0.75);
      if (section.chords !== "build1") stringChord(chord, time, steps(hold * 16 - breath), 0.6 + 0.3 * progress);
      timp(chord, time, bar, 0.5 + 0.4 * progress);
    }
    // A heartbeat for six bars, then the floor drops away
    if (sb < 6 && step === 0) {
      kick(time, 0.8 + 0.2 * progress);
      subNote(chord.sub, time, steps(10), 0.7 - 0.25 * progress);
    }
    leftHand(time, bar, step, chord, "pulse", 0.6 + 0.6 * progress);

    const every = ROLL[sb];
    if (every === 16 ? step === 8 : step % every === 0) {
      roll.play("snare", time + late(3, bar, step, 51), Math.min(1, 0.3 + 0.65 * progress));
    }
    if (last) timpani.triggerAttackRelease(up(chord.sub, 12), 0.5, time + late(3, bar, step, 62), 0.35 + 0.045 * step);

    if (sb >= 4) {
      const index = (sb - 4) * 16 + step;
      leadLine(time, CLIMB, index, { level: 0.6 + 0.4 * progress });
      if (section.chords === "build3") violinLine(time, bar, step, CLIMB, index, { shift: 12, level: 0.95 });
    }
    // Build 2: the growl revs under it all
    if (section.chords === "build2" && sb >= 4 && step === 0) {
      growlNote(midiOf(chord.sub) + 12, time, steps(sb === 7 ? 12 : 16), "r", 0.5 + 0.12 * (sb - 4));
    }
  }

  // Drop: the full kit, the walking sub, pumping supersaws and the theme.
  // The second time round a bell doubles the lead an octave up.
  function drop({ time, bar, step, sb, chord, last }) {
    if (step === 0 && sb % 8 === 0) crash(time, sb === 0 ? 0.9 : 0.55);
    if (step === 0 && sb === 0) timp(chord, time, bar, 0.8);
    beat(time, bar, step, { kicks: KICK.drop, hats: HATS.drop, pump: true });
    if (last) {
      fill(time, step);
      if (step === 0) swell(time, steps(16));
    }
    subLine(time, step, SUB.minor[sb % 16]);
    sawBar(time, bar, step, chord);
    const n = leadLine(time, THEME, (sb % 16) * 16 + step);
    if (n && sb >= 8) bellNote(up(n.note, 12), time, steps(n.length), 0.45);
  }

  // Crevasse: the growl, muffled, plays the bass's own tune; the piano stabs
  // chords around it; strings and the theme's first notes return halfway
  function crevasse({ time, bar, step, sb, chord, changed, hold, last }) {
    if (sb === 0 && step === 0) crash(time, 0.5);
    beat(time, bar, step, { kicks: KICK.crevasse, hats: HATS.sixteenths, snareLevel: 0.85, hatLevel: 0.6 });
    if (last) {
      fill(time, step, 0.8);
      if (step === 0) swell(time, steps(16));
    }
    if (step === 0) subNote(chord.sub, time, steps(14), 0.65);
    growlLine(time, GROWL.riff[sb % 2], step, midiOf(chord.sub) + 12, 0.9);
    if (hit(STABS[sb % 2], step)) {
      const t = time + late(8, bar, step, 25);
      chord.saw.slice(2).forEach((note, i) => pianoNote(note, t + i * 0.014, steps(3), 0.5 + 0.1 * hash(bar, step, 26 + i)));
    }
    if (sb >= 8) {
      if (changed && step === 0) {
        stringChord(chord, time, steps(hold * 16), 0.5);
        sawChord(chord, time, steps(hold * 16 - 0.5), 0.6);
      }
      // The theme's first climb on the bell, over Em and Am
      if (sb % 4 < 2 && !(sb % 2 === 1 && step >= 12)) {
        const n = lineAt(THEME, (sb % 2) * 16 + step);
        if (n) bellNote(n.note, time, steps(n.length), 0.55);
      }
    }
  }

  // Call & Response, in three eights: the lead and the growl trade two bars
  // each; then the lead plays the answer with the growl under it; then the
  // theme again with a bell on top and the growl barking in its gaps.
  function drop2({ time, bar, step, sb, chord, last }) {
    const phase = sb < 8 ? "trade" : sb < 16 ? "together" : "lift";
    if (step === 0 && sb % 8 === 0) crash(time, sb === 0 ? 0.9 : 0.6);
    if (step === 0 && sb % 16 === 0) timp(chord, time, bar, 0.8);
    // Into the bridge the beat ends on the last snare and lets it ring
    if (!(last && step > 8)) beat(time, bar, step, { kicks: KICK.drop, hats: phase === "lift" ? HATS.busy : HATS.drop, pump: true });
    if (last && step === 0) swell(time, steps(16), 0.45);
    subLine(time, step, SUB.minor[sb % 16]);

    const index = (sb % 16) * 16 + step;
    const root = midiOf(chord.sub) + 12;
    if (phase === "trade" && Math.floor(sb / 2) % 2 === 1) {
      // The growl's turn: the chords only mark each bar
      if (step === 0) sawChord(chord, time, steps(3), 0.6);
      growlLine(time, GROWL.calls[Math.floor(sb / 4) % 2][sb % 2], step, root);
      return;
    }
    sawBar(time, bar, step, chord);
    if (phase === "trade") {
      // The lead's turn: no pickup notes, the growl has the next bar
      if (!(sb % 2 === 1 && step >= 12)) leadLine(time, THEME, index);
    } else if (phase === "together") {
      leadLine(time, THEME, index);
      growlLine(time, GROWL.under[sb % 2], step, root, 0.7);
    } else {
      const n = leadLine(time, THEME, index);
      if (n) bellNote(up(n.note, 12), time, steps(n.length), 0.45);
      if (sb % 2 === 1) growlLine(time, GROWL.fill, step, root, 0.9);
    }
  }

  // Under the Ice: no drums. A solo violin plays the theme over the piano's
  // broken chords and held strings; the horn and the sub rise under the answer.
  function bridge({ time, bar, step, sb, chord, changed, hold, last }) {
    if (sb === 0 && step === 0) gong.play("gong", time, 0.45);
    leftHand(time, bar, step, chord, "flow", 0.85);
    violinLine(time, bar, step, THEME, sb * 16 + step);
    if (changed && step === 0) stringChord(chord, time, steps(hold * 16), sb < 8 ? 0.5 : 0.62);
    if (sb >= 8) {
      if (changed && step === 0) subNote(chord.sub, time, steps(hold * 16 - 2), 0.4);
      if (sb % 2 === 0 && step === 0) hornNote(HORN_RISE[(sb - 8) / 2], time, bar, step, steps(30), 0.62);
      if (sb >= 12 && step === 0) kick(time, 0.55); // a pulse returns
    }
    if (last) {
      timpani.triggerAttackRelease(up(chord.sub, 12), 0.5, time + late(3, bar, step, 62), 0.25 + 0.03 * step);
      if (step === 0) swell(time, steps(16), 0.3);
    }
  }

  // Thaw: G major. The theme an octave up with the lower octave under it, the
  // counter-melody (the horn joins it after eight bars), strings, and for the
  // last eight bars the violin on the theme. The growl stays out of this one.
  function thaw({ time, bar, step, sb, chord, changed, hold, last }) {
    if (step === 0 && sb % 8 === 0) crash(time, sb === 0 ? 1 : 0.65);
    if (step === 0 && sb === 0) gong.play("gong", time, 0.6);
    if (step === 0 && (sb === 0 || (sb >= 16 && changed))) timp(chord, time, bar, sb === 0 ? 0.8 : 0.65);
    beat(time, bar, step, { kicks: KICK.drop, hats: HATS.busy, hatLevel: 0.7, pump: true });
    if (last) {
      fill(time, step);
      if (step === 0) swell(time, steps(16));
    }
    subLine(time, step, SUB.major[sb % 16], 0.9);
    sawBar(time, bar, step, chord);
    if (changed && step === 0) {
      // The piano's low octaves, for weight
      const t = time + late(5, bar, step, 27);
      pianoNote(up(chord.lh[0], -12), t, steps(12), 0.7);
      pianoNote(chord.lh[0], t + 0.02, steps(12), 0.62);
      if (sb >= 8) stringChord(chord, time, steps(hold * 16), 0.7);
    }
    const index = (sb % 16) * 16 + step;
    leadLine(time, THEME, index, { shift: 12, withBody: true });
    counterLine(time, bar, step, index, sb >= 8);
    if (sb >= 16) violinLine(time, bar, step, THEME, index, { level: 0.95 });
  }

  // Open Water: the beat thins while the piano plays the theme in G major,
  // then only piano and strings, and a last G chord with timpani and gong.
  function outro({ time, bar, step, sb, chord, changed, hold }) {
    if (sb === 0 && step === 0) {
      crash(time, 0.7);
      timp(chord, time, bar, 0.7);
    }
    if (sb < 12) {
      rightHand(time, bar, step, THEME, sb * 16 + step, sb < 8 ? 1 : 0.85);
      leftHand(time, bar, step, chord, sb < 8 ? "flow" : "open", sb < 8 ? 0.95 : 0.85);
      if (changed && step === 0) stringChord(chord, time, steps(hold * 16), 0.6);
    }
    if (sb < 8) {
      beat(time, bar, step, { kicks: KICK.verse, hats: sb < 4 ? HATS.verse : null, kickLevel: 0.7, snareLevel: 0.6 - sb * 0.03, hatLevel: 0.7 });
      if (step === 0) subNote(chord.sub, time, steps(14), 0.6 - sb * 0.03);
      if (changed && step === 0) sawChord(chord, time, steps(hold * 16 - 0.5), 0.6);
    } else if (sb < 12) {
      if (changed && step === 0) subNote(chord.sub, time, steps(hold * 16 - 2), 0.5);
    } else if (sb === 12 && step === 0) {
      // The last chord, rolled from the bottom of the piano
      const t = time + late(6, bar, step, 28);
      ["G1", "D2", "G2", "D3", "G3", "B3", "D4", "G4"].forEach((note, i) => pianoNote(note, t + i * 0.04, steps(60), 0.66 - i * 0.02));
      stringChord(CHORDS.G, time, steps(56), 0.6);
      timp(CHORDS.G, time, bar, 0.75);
      gong.play("gong", time, 0.4);
      subNote("G1", time, steps(40), 0.6);
    } else if (sb === 13 && step % 4 === 0 && step <= 8) {
      // ...and three notes up to the tonic to finish
      const k = step / 4;
      pianoNote(["B4", "D5", "G5"][k], time + late(12, bar, step, 29), steps(k === 2 ? 30 : 6), 0.5 + k * 0.04);
    }
  }

  const PLAY = { intro, verse, build, drop, crevasse, drop2, bridge, thaw, outro };

  // ── The conductor: runs on every 16th note ──────────────────
  // Each automation lane and the parameter it drives.
  const LANES = [
    [SAW_LEVEL, sawLevel.gain],
    [SAW_CUTOFF, sawFilter.frequency],
    [GROWL_CUTOFF, growlTone.frequency],
    [DRUM_CUTOFF, drumBus.frequency],
    [PIANO_LEVEL, pianoLevel.gain],
    [STRINGS_LEVEL, stringsLevel.gain],
    [MIX_HIGHPASS, mixHighpass.frequency],
    [FADE_OUT, out.gain],
  ];
  let first = true; // the first step after (re)building: set the lanes, don't glide
  add(
    everyStep(({ time, bar, step }) => {
      if (bar >= info.length) return;
      const section = sectionAt(info, bar);
      const sb = section.bar;
      const position = bar + step / 16;

      // Follow the automation lanes. A lane is only sent when it moves, which
      // keeps the number of scheduled automation events (and the CPU) down.
      for (const [lane, param] of LANES) {
        const value = lane(position);
        if (first) param.setValueAtTime(value, time);
        else if (value !== lane(position - 1 / 16)) param.rampTo(value, steps(1), time);
      }
      first = false;

      // This bar's chord, whether it is new, and how many bars it lasts
      const names = PROGRESSIONS[section.chords];
      const name = names[sb % names.length];
      const changed = sb === 0 || names[(sb - 1) % names.length] !== name;
      let hold = 1;
      while (hold < 4 && sb + hold < section.bars && names[(sb + hold) % names.length] === name) hold++;

      PLAY[section.type]({
        time, bar, step, section, sb,
        progress: (sb * 16 + step) / (section.bars * 16),
        chord: CHORDS[name], changed, hold,
        last: sb === section.bars - 1,
      });
    }),
  );

  return dispose;
}
