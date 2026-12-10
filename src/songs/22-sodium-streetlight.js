// ─────────────────────────────────────────────────────────────
//  Sodium Streetlight: UK garage 2-step in G minor, 132 bpm, swung 16ths.
//
//  The night bus home under orange streetlights: a little melancholy,
//  still dancing. A skippy 2-step beat (the kick skips past beat three,
//  snare and clap land on 2 and 4, rimshots and hats shuffle around
//  them), an organ bass that "bubbles" (every note scoops up into pitch),
//  warm minor-7th chord stabs, and two chopped "voices": formant plucks
//  that call and answer each other from left and right. Halfway through
//  the night turns darker: a speed garage section with a detuned bass
//  that scoops and dives over four-on-the-floor.
//
//  Form (bars):
//     0  Intro      pad chords and rimshots through a closed filter, like a club
//                   heard from the street; hats at bar 4, then a muffled kick and
//                   the organ bass at bar 8; the voices hint at the hook
//    16  Groove     the full 2-step with a sub drop; bubblier bass and chord stabs
//                   at bar 8, a bass break at bar 15, the voices start calling
//                   and answering at bar 16
//    40  Hook       the hook: the left voice climbs (Eb F G, F G A, G A Bb), the
//                   right voice falls back down, over Cm9, Dm11, Ebmaj9; the pad
//                   sits quietly underneath and swells for the second half
//    56  Breakdown  drums out: a soft pad, slow "ooh"s and echoes; a half-time beat
//                   comes back at bar 8, then a 4-bar build and a bass scoop
//    72  Speed      the dark detour: four-on-the-floor, a detuned speed garage bass
//                   (G, G, Ab, F) and one voice chanting; the 2-step kick returns
//                   at bar 16, then a build
//    96  Hook 2     the hook with the pad, busier stabs in the middle 8 bars; for
//                   the last 8 the voices swap parts and the dark bass rumbles
//                   under the organ
//   120  Outro      the beat thins out and the filters close; a last Gm9 rings out
//
//  Like Gravity Well, one conductor function runs on every 16th note
//  (at the bottom) and works everything out from (bar, step, section),
//  so you can jump to any section and it plays right. The drums go
//  through a little "strike" queue that plays each drum at most once
//  per moment, so a fill and a groove can never trip over each other.
// ─────────────────────────────────────────────────────────────
import * as Tone from "tone";
import {
  automation,
  collector,
  everyStep,
  hit,
  lineAt,
  noteAt,
  sectionAt,
  steps,
} from "../lib/music.js";

export const info = {
  title: "Sodium Streetlight",
  description:
    "UK garage 2-step in G minor, swung: a bubbling organ bass, warm minor-7th stabs, chopped vocal plucks and a darker speed garage detour.",
  style: "UK garage", // a short label for the song list
  bpm: 132,
  swing: 0.3,
  tags: ["night", "bass-heavy", "dance", "groovy", "opus-5-5-extra"],
  length: 132, // bars: 132 × 240 / 132 = 4:00
  // build: the section bar where a 4-bar build-up starts. last: Hook 2.
  sections: [
    { name: "Intro", start: 0, type: "intro" },
    { name: "Groove", start: 16, type: "groove" },
    { name: "Hook", start: 40, type: "hook" },
    { name: "Breakdown", start: 56, type: "breakdown", build: 12 },
    { name: "Speed", start: 72, type: "speed", build: 20 },
    { name: "Hook 2", start: 96, type: "hook", last: true },
    { name: "Outro", start: 120, type: "outro" },
  ],
};

// ── Harmony (G minor) ────────────────────────────────────────
// root: the bass note. stab: the chord voicing (rootless, so the
// bass gives the root). The stab voicings barely move from chord to
// chord: that smoothness is half of the garage sound.
// chant: the note the speed section's voice repeats.
const CHORDS = {
  Gm9: { root: "G1", stab: ["Bb3", "D4", "F4", "A4"] },
  Ebmaj9: { root: "Eb2", stab: ["Bb3", "D4", "F4", "G4"] },
  Cm9: { root: "C2", stab: ["Bb3", "D4", "Eb4", "G4"] },
  Dm11: { root: "D2", stab: ["A3", "C4", "F4", "G4"] },
  D7b9: { root: "D2", stab: ["F#3", "C4", "Eb4", "A4"] }, // the pull back home
  // The speed section: lower, darker voicings
  Gm7: { root: "G1", stab: ["G3", "Bb3", "D4", "F4"], chant: "D5" },
  Abmaj7: { root: "Ab1", stab: ["Ab3", "C4", "Eb4", "G4"], chant: "Eb5" },
  F7: { root: "F1", stab: ["F3", "A3", "C4", "Eb4"], chant: "C5" },
};
const { Gm9, Ebmaj9, Cm9, Dm11, D7b9, Gm7, Abmaj7, F7 } = CHORDS;

const MAIN = [Gm9, Ebmaj9, Cm9, Dm11]; // intro, groove, outro: one chord a bar
const HOOK = [Cm9, Dm11, Ebmaj9, Dm11, Cm9, Dm11, Ebmaj9, D7b9]; // the bass climbs C, D, Eb
const BREAK = [Ebmaj9, Ebmaj9, Gm9, Gm9, Cm9, Cm9, Dm11, D7b9]; // two bars each
const SPEED = [Gm7, Gm7, Abmaj7, F7]; // the Ab is the dark note

// ── Organ bass ───────────────────────────────────────────────
// One token per 16th: a note name plays, "-" holds, "." rests.
// Every note scoops up into pitch (the "bubble"); "~" makes a big
// bubble that overshoots and settles, like a drop of water.
const ORGAN_MAIN = [
  "G1  -  -  .    .  .  G2  .    .  .  G1  -    .  F1  G1  .",
  "Eb2 -  -  .    .  .  Eb3 .    .  .  Eb2 -    .  D2  Eb2 .",
  "C2  -  -  .    .  .  C3  .    .  .  C2  -    .  Bb1 C2  .",
  "D2  -  -  .    .  .  D3  .    .  .  D2  .    C2 .   A1  -",
];
// Groove bars 8–15: octave pops on the swung 16th, more bubbles
const ORGAN_BUBBLE = [
  "G1  -  .  G2~  .  .  G1  -    .  .  Bb1 -    .  G1  D2  .",
  "Eb2 -  .  Eb3~ .  .  Eb2 -    .  .  Bb1 -    .  Eb2 D2  .",
  "C2  -  .  C3~  .  .  C2  -    .  .  G1  -    .  C2  Eb2 .",
  "D2  -  .  D3~  .  .  D2  -    .  .  F2  .    D2 .   A1  -",
];
// The hook: the plain shape first, then the bubbly one. The last note
// of each bar leads into the next bar's root.
const ORGAN_HOOK = [
  "C2  -  -  .    .  .  C3~ .    .  .  C2  -    .  G1  C2  .",
  "D2  -  -  .    .  .  D3~ .    .  .  D2  -    .  A1  D2  .",
  "Eb2 -  -  .    .  .  Eb3~ .   .  .  Eb2 -    .  Bb1 Eb2 .",
  "D2  -  -  .    .  .  D3  .    .  .  D2  .    F2 .   C2  -",
  "C2  -  .  C3~  .  .  C2  -    .  .  G1  -    .  C2  Eb2 .",
  "D2  -  .  D3~  .  .  D2  -    .  .  A1  -    .  D2  F2  .",
  "Eb2 -  .  Eb3~ .  .  Eb2 -    .  .  Bb1 -    .  Eb2 G2  .",
  "D2  -  -  .    .  .  D3~ .    .  .  D2  .    C2 .   A1  -",
];
// Breakdown bars 8–11: just the root, lazily (x = play the chord's root)
const HALF_BASS = "x--. .... ..x- ....";

// ── Speed garage bass ────────────────────────────────────────
// "^" scoops up from an octave below ("wow"), "v" dives an octave
// down over the note ("pew").
const SPEED_BASS = [
  "G1  -  -  .    .  .  G2  -    .  .  G1  -    .  G2  G1  .",
  "G1  -  -  .    .  .  G2^ -    -  .  Bb1 -    .  .   G2v -",
  "Ab1 -  -  .    .  .  Ab2 -    .  .  Ab1 -    .  Ab2 Ab1 .",
  "F1  -  -  .    .  .  F2^ -    -  .  F1  -    .  .   G2v -",
];
// Speed bars 16–19: rolling eighths
const SPEED_ROLL = [
  "G1  -  G2  -   G1  - G2^ -    .  .  G1  -    Bb1 -  G2v -",
  "G1  -  G2  -   G1  - Bb1 -    .  .  C2  -    Bb1 -  G1  -",
  "Ab1 -  Ab2 -   Ab1 - Ab2^ -   .  .  Ab1 -    C2  -  Ab2v -",
  "F1  -  F2  -   F1  - F2^ -    .  .  F1  -    Eb2 -  G2v -",
];

// ── The voices ───────────────────────────────────────────────
// Two chopped vocal plucks. The left voice calls on a "da-da-daa"
// rhythm (steps 0, 3, 6); the right voice answers on the swung 16ths
// (9, 11, 14). "*" chops a note in two ("y-yeah").
const HOOK_CALL = [
  "Eb5 - .  F5    - .  G5  -    - .  .  .    .  .  .  .",
  "F5  - .  G5    - .  A5  -    - .  .  .    .  .  .  .",
  "G5  - .  A5    - .  Bb5 -    - .  .  .    .  .  .  .",
  "Bb5 - .  A5    - -  -   -    .  .  .  .    .  .  .  .",
  "Eb5 - .  F5    - .  G5  -    - .  .  .    .  .  .  .",
  "F5  - .  G5    - .  A5  -    - .  .  .    .  .  .  .",
  "G5  - .  A5    - .  Bb5 -    - .  .  .    .  .  .  .",
  "G5  - .  F#5   - .  A5  -    - -  .  .    .  .  .  .",
];
const HOOK_ANSWER = [
  ".  .  .  .    .  .  .  .    .  F5  .   Eb5    -  .  C5  -",
  ".  .  .  .    .  .  .  .    .  G5  .   F5     -  .  D5  -",
  ".  .  .  .    .  .  .  .    .  A5  .   G5     -  .  Eb5 -",
  ".  .  .  .    .  .  .  .    .  .   G5  .      F5 .  D5  -",
  ".  .  .  .    .  .  .  .    .  F5* .   Eb5    -  .  C5  -",
  ".  .  .  .    .  .  .  .    .  G5* .   F5     -  .  D5  -",
  ".  .  .  .    .  .  .  .    .  A5* .   G5     -  .  Eb5 -",
  ".  .  .  .    .  .  .  .    .  .   Eb5 .      D5 .  A4  -",
];
// The same idea over the groove's chords (Gm9, Ebmaj9, Cm9, Dm11)
const TEASE_CALL = [
  "D5  - .  F5    - .  G5  -    - .  .  .    .  .  .  .",
  "D5  - .  F5    - .  G5  -    - .  .  .    .  .  .  .",
  "Eb5 - .  F5    - .  G5  -    - .  .  .    .  .  .  .",
  "F5  - .  G5    - .  A5  -    - -  -  .    .  .  .  .",
];
const TEASE_ANSWER = [
  ".  .  .  .    .  .  .  .    .  F5  .  D5     -  .  Bb4 -",
  ".  .  .  .    .  .  .  .    .  F5  .  D5     -  .  Bb4 -",
  ".  .  .  .    .  .  .  .    .  F5  .  Eb5    -  .  C5  -",
  ".  .  .  .    .  .  .  .    .  .   .  .      G5 F5 D5  -",
];
// Breakdown: long "ooh"s on the left, slow answers on the right
const BREAK_A = [
  "G5  - - -    - - . .    F5  - - .    D5  - - .",
  ".   . . .    . . . .    .   . . .    .   . . .",
  "F5  - - -    - - . .    D5  - - .    Bb4 - - .",
  ".   . . .    . . . .    .   . . .    .   . . .",
  "G5  - - -    - - . .    Eb5 - - .    D5  - - .",
  ".   . . .    . . . .    .   . . .    .   . . .",
  "A5  - - -    - - . .    G5  - - .    F5  - - .",
  "F#5 - - -    - - - -    .   . . .    .   . . .",
];
const BREAK_B = [
  ".  .  .   .    .  .  .   .    .  .  .   .    .  .  .  .",
  ".  .  F5  -    .  .  D5  -    .  .  Bb4 -    -  -  .  .",
  ".  .  .   .    .  .  .   .    .  .  .   .    .  .  .  .",
  ".  .  D5  -    .  .  Bb4 -    .  .  G4  -    -  -  .  .",
  ".  .  .   .    .  .  .   .    .  .  .   .    .  .  .  .",
  ".  .  F5  -    .  .  Eb5 -    .  .  C5  -    -  -  .  .",
  ".  .  .   .    .  .  .   .    .  .  .   .    .  .  .  .",
  ".  .  .   .    .  .  .   .    .  .  Eb5 -    D5 -  A4 -",
];
// Speed: the call turned upside down (falling instead of climbing)
const SPEED_CALL = [
  "D5  - .  Bb4   - .  G4  -    - .  .  .    .  .  .  .",
  ".   . .  .     . .  .   .    . .  .  .    .  .  .  .",
  "Eb5 - .  C5    - .  Ab4 -    - .  .  .    .  .  .  .",
  "C5  - .  A4    - .  F4  -    - .  .  .    .  G4 -  -",
];
// Speed: the right voice chants one note (x), sometimes chopped (s)
const SPEED_CHOP = ["..x. .x.. ..s- .x..", "..x. .x.. ..x. ..s-"];

// Formants (two resonances) that make a vowel, in Hz
const VOWELS = {
  ah: [850, 1250],
  oh: [550, 900],
  oo: [380, 800],
  eh: [600, 1900],
  ee: [330, 2350],
};
// Each chop "says" a word: start, middle and end vowel
const WORDS = {
  ya: ["ee", "ah", "ah"],
  yeah: ["ee", "eh", "ah"],
  hey: ["eh", "eh", "ee"],
  oh: ["oh", "oh", "oo"],
  wo: ["oo", "oh", "ah"],
  ah: ["ah", "ah", "oh"],
  ooh: ["oo", "oo", "oh"],
};
const CALL_WORDS = ["ya", "yeah", "hey"]; // the bright left voice
const ANSWER_WORDS = ["oh", "wo", "ah"]; // the rounder right voice

// The voices' filters: how narrow each formant is (Q) and how loud.
// Narrow, loud formants sound more vocal but make some notes spike.
const FORMANT = { q: [3, 4], gain: [1.2, 0.9], body: 0.22, bodyCutoff: 900 };

// Roughly how loud a saw at this pitch comes out of the formant filters
// for one vowel: its harmonics added up (the nth is 1/n as loud), each
// weighted by how close it lands to a formant. When a strong low harmonic
// lands right on a formant, that note rings much louder than its
// neighbours, so say() turns those notes down to VOX_CEILING.
function formantLevel(freq, [f1, f2]) {
  const band = (f, center, q) => 1 / Math.sqrt(1 + q * q * (f / center - center / f) ** 2);
  let level = 0;
  for (let n = 1; n * freq < 6000; n++) {
    const f = n * freq;
    const body = 1 / Math.sqrt(1 + (f / FORMANT.bodyCutoff) ** 4);
    level +=
      (FORMANT.gain[0] * band(f, f1, FORMANT.q[0]) + FORMANT.gain[1] * band(f, f2, FORMANT.q[1]) + FORMANT.body * body) / n;
  }
  return level;
}
const VOX_CEILING = 2.15; // about the level of a typical chop

// ── Drums (2-bar patterns; x = hit, o = ghost / soft) ────────
const BEATS = {
  // The 2-step: kick on the one, skipping past beat three
  twoStep: {
    kick: ["x... .... ..x. ....", "x... .... .x.. ..x."],
    snare: [".... x... .... x...", ".... x... .... x..."],
    rim: ["...x .... ...x .x..", "..x. ...x .... .x.x"],
    hat: ["o.xo o.xo o.xo o.xo", "o.xo o.xo o.xo o.x."],
    open: [".... .... .... ....", ".... .... .... ..x."],
  },
  // Hook: an extra kick, ghost snares, an open hat closing each bar
  hook: {
    kick: ["x... .... ..x. ..x.", "x... ...x ..x. ...."],
    snare: [".... x..o .... x...", ".... x... ..o. x..o"],
    rim: ["...x ..x. ...x .x..", "..x. ...x .x.. .x.x"],
    hat: ["o.xo o.xo o.xo o.x.", "o.xo o.xo o.xo oxx."],
    open: [".... .... .... ..x.", ".... .... .... ..x."],
  },
  // Speed garage: four on the floor, open hats on every off-beat
  speed: {
    kick: ["x... x... x... x...", "x... x... x... x..."],
    snare: [".... x... .... x...", ".... x... .... x.o."],
    rim: [".... ...x .... ....", "...x .... ..x. ...x"],
    hat: ["o..o o..o o..o o..o", "o..o o..o o..o o.oo"],
    open: ["..x. ..x. ..x. ..x.", "..x. ..x. ..x. ..x."],
  },
  // Breakdown: half-time and far away
  half: {
    kick: ["x... .... .... ....", "x... .... ..x. ...."],
    snare: [".... .... x... ....", ".... .... x... ...."],
    rim: ["...x .... ...x ....", "...x .... .x.. ..x."],
    hat: ["..o. ..o. ..o. ..o.", "..o. ..o. ..o. .oo."],
  },
};
// Fills over the second half of a bar (steps 8–15)
const FILLS = {
  rims: { kick: "x... ....", snare: ".... x...", rim: "x.xx .xx.", hat: "..x. ..x." },
  snare: { kick: "x... ....", snare: "..xx xxxx", rim: "x... ....", hat: "" },
};

// ── Chord stab rhythms (x = stab, o = soft stab, - = hold) ───
// A stab on step 14 or 15 plays the next bar's chord early (an anticipation).
const STABS = {
  sparse: ["x--. .... .... ....", ".... .... .... ..o-"],
  groove: ["..x- ...x .... x-..", "..x- .... ..x. ...o"],
  hook: ["x-.. ...x .... ....", "x-.. .... ..o. ..x-"],
  speed: ["..x. .... .... ....", "..x. .... ..o. ...."],
};
const BREAK_STABS = "x..x ..x-"; // the groove's bass break (steps 8–15)

// ── Automation ───────────────────────────────────────────────
// [bar, value] points, read by the conductor on every 16th.
// Repeating a bar makes an instant jump.

// Kick, snare, clap and bass: muffled at first, opening into the groove;
// underwater in the breakdown; closing in the outro
const BEAT_CUTOFF = automation(
  [
    [0, 450], [8, 650], [12, 1500], [15.5, 8000], [16, 18000],
    [56, 18000], [56, 650], [64, 900], [68, 1600], [71.75, 12000], [72, 18000],
    [120, 18000], [124, 5000], [127.75, 1400], [128, 5000], [132, 700],
  ],
  { exponential: true },
);

// Stabs, pad and voices: dull at first, darker in the speed section
const MUSIC_CUTOFF = automation(
  [
    [0, 1000], [8, 1800], [14, 5000], [16, 12000],
    [72, 12000], [72, 5500], [95, 5500], [96, 12000],
    [122, 12000], [131, 1200],
  ],
  { exponential: true },
);

// The pad's own filter: it opens across the breakdown's build
const PAD_CUTOFF = automation(
  [
    [0, 600], [14, 1700], [47, 1700], [48, 1500], [56, 1500],
    [56, 750], [64, 1600], [71.75, 3800], [72, 1500],
    [120, 1500], [128, 1900], [132, 450],
  ],
  { exponential: true },
);

// How loud the pad is (0 = not playing)
const PAD_LEVEL = automation([
  [0, 1], [13, 1], [16, 0],
  [40, 0], [40, 0.4], [47.9, 0.4], [48, 0.62], [56, 0.62], [56, 1], [71.75, 1], [72, 0],
  [96, 0], [96, 0.62], [111.9, 0.62], [112, 0.75], [120, 0.75], [120, 0.4], [126, 0.6], [128, 1],
]);

// How much of the voices goes into the echo
const VOX_ECHO = automation([
  [0, 0.5], [15.9, 0.5], [16, 0.2],
  [55.9, 0.2], [56, 0.45], [71.9, 0.45], [72, 0.25],
  [95.9, 0.25], [96, 0.2], [119.9, 0.2], [120, 0.3], [127, 0.3], [128, 0.55],
]);

// How far the speed bass's filter opens on each note
const REESE_OPEN = automation(
  [[72, 1000], [84, 1300], [88, 1600], [92, 1100], [95.75, 3400], [96, 600]],
  { exponential: true },
);

// Thins the whole mix out through each build so the next section lands harder
const MIX_HIGHPASS = automation(
  [[36, 20], [39.75, 200], [40, 20], [68, 20], [71.75, 320], [72, 20], [92, 20], [95.75, 320], [96, 20]],
  { exponential: true },
);

// The whole mix a little lower in the quieter sections, so the dance
// sections stand out: the intro rises into the groove, the breakdown
// swells back up through its build, the outro settles
const SECTION_TRIM = automation([
  [0, 0.8], [15, 0.88], [16, 1],
  [56, 1], [56, 0.75], [68, 0.75], [71.75, 0.95], [72, 1],
  [120, 1], [120, 0.92], [127.9, 0.85], [128, 0.72],
]);

const FADE_OUT = automation([[129, 1], [132, 0.04]], { exponential: true });

// ── Small helpers (plain data, no Tone nodes) ────────────────
const transpose = (note, semitones) => Tone.Frequency(note).transpose(semitones).toFrequency();

// The sub plays the bass note, folded down below 82 Hz
const subFreq = (note) => {
  let f = Tone.Frequency(note).toFrequency();
  while (f > 82) f /= 2;
  return f;
};

// Deterministic "randomness": the same (a, b, c) always gives the same 0–1 number
function hash(a, b = 0, c = 0) {
  let h = Math.imul(a ^ 0x5bd1e995, 0x9e3779b1) ^ Math.imul(b + 0x27d4eb2d, 0x85ebca6b) ^ Math.imul(c + 0x165667b1, 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}

// The chord under any bar of any section (b counts from the section's start)
function harmonyAt(section, b) {
  switch (section.type) {
    case "intro":
    case "groove":
      return MAIN[b % 4];
    case "hook":
      return HOOK[b % 8];
    case "breakdown":
      return BREAK[b % 8];
    case "speed":
      return SPEED[b % 4];
    default: // outro: once more round, then G minor to the end
      return b < 8 ? MAIN[b % 4] : Gm9;
  }
}
const chordAt = (bar) => {
  const section = sectionAt(info, Math.min(bar, info.length - 1));
  return harmonyAt(section, section.bar);
};

export function createSong() {
  const { add, dispose } = collector();

  // ── Mixing ──────────────────────────────────────────────────
  //   kick, snare, clap ─→ drumBus ─→ drumFilter ─┐
  //   rims, hats ─→ percBus ──────────────────────┤
  //   organ, sub, speed bass ─→ bassBus ─→ bassFilter ─┤
  //   stabs, pad, voices ─→ musicBus ─→ musicFilter ───┼→ out ─→ mixHighpass ─→ mixCatch ─→ speakers
  //   one reverb and one ping-pong echo, fed by sends ─┘
  // bassBus ducks hard under every kick; musicBus pumps a little.

  // A fast compressor that only catches peaks above `threshold`. Web Audio
  // compressors add their own make-up gain (about 0.6 × threshold ×
  // (1 − 1/ratio) dB); the gain after it takes that back off, so anything
  // below the threshold comes out exactly as loud as it went in.
  function peakCatcher(threshold, ratio, attack, release) {
    const compressor = add(new Tone.Compressor({ threshold, ratio, attack, release, knee: 0 }));
    const makeup = -0.6 * threshold * (1 - 1 / ratio);
    const output = add(new Tone.Gain(Tone.dbToGain(-makeup)));
    compressor.connect(output);
    return { input: compressor, output };
  }

  // The last safety net: wherever a kick, the bass and a chop line up, the
  // peak is held near -3 dBFS (the loudest kicks touch it by a dB or so)
  const mixCatch = peakCatcher(-3, 20, 0.002, 0.1);
  mixCatch.output.toDestination();
  const mixHighpass = add(new Tone.Filter({ type: "highpass", frequency: 20, Q: 0 }).connect(mixCatch.input));
  const out = add(new Tone.Gain(1).connect(mixHighpass));

  const reverb = add(new Tone.Reverb({ decay: 3, preDelay: 0.02, wet: 1 }));
  reverb.chain(add(new Tone.Filter({ type: "lowpass", frequency: 6000, rolloff: -12 })), out);
  const send = (amount) => add(new Tone.Gain(amount).connect(reverb));
  const delay = add(new Tone.PingPongDelay({ delayTime: "8n.", feedback: 0.3, wet: 1 }));
  const delayTone = add(new Tone.Filter({ type: "lowpass", frequency: 4000, rolloff: -12 }));
  delay.chain(delayTone, out);
  delayTone.connect(send(0.25));
  const echo = (amount) => add(new Tone.Gain(amount).connect(delay));

  const drumFilter = add(new Tone.Filter({ type: "lowpass", frequency: 18000, rolloff: -24, Q: 0 }).connect(out));
  const drumBus = add(new Tone.Gain(1).connect(drumFilter));
  const percBus = add(new Tone.Gain(1).connect(out)); // rims and hats stay clear even when muffled

  const bassFilter = add(new Tone.Filter({ type: "lowpass", frequency: 18000, rolloff: -24, Q: 0 }).connect(out));
  const bassBus = add(new Tone.Gain(1).connect(bassFilter));

  const musicFilter = add(new Tone.Filter({ type: "lowpass", frequency: 12000, rolloff: -12, Q: 0 }).connect(out));
  const musicBus = add(new Tone.Gain(1).connect(musicFilter));

  // Sidechain: a gain dips just before the kick and eases back.
  function duck(param, time, depth, recover) {
    param.cancelAndHoldAtTime(Math.max(0, time - 0.01));
    param.linearRampToValueAtTime(depth, time);
    param.linearRampToValueAtTime(depth, time + 0.025);
    param.linearRampToValueAtTime(1, time + recover);
  }

  // ── Drums ───────────────────────────────────────────────────
  const kickSynth = add(
    new Tone.MembraneSynth({
      pitchDecay: 0.04,
      octaves: 5,
      envelope: { attack: 0.001, decay: 0.3, sustain: 0, release: 0.05 },
      volume: -8,
    }).connect(drumBus),
  );

  // Snare: a noise crack plus a short pitched body
  const snareNoise = add(
    new Tone.NoiseSynth({
      noise: { type: "white" },
      envelope: { attack: 0.001, decay: 0.15, sustain: 0, release: 0.03 },
      volume: -19.5,
    }),
  );
  const snareTone = add(new Tone.Filter({ type: "lowpass", frequency: 7000, rolloff: -12 }));
  snareNoise.chain(add(new Tone.Filter(280, "highpass")), snareTone, drumBus);
  snareTone.connect(send(0.16));
  const snareBody = add(
    new Tone.MembraneSynth({
      pitchDecay: 0.02,
      octaves: 2,
      envelope: { attack: 0.001, decay: 0.12, sustain: 0, release: 0.03 },
      volume: -21.5,
    }).connect(drumBus),
  );

  // Clap: a band of noise opened three times in quick succession, then a
  // short tail. The noise runs all the time; only the gain moves.
  const clapNoise = add(new Tone.Noise({ type: "white", volume: -3 }));
  const clapEnv = add(new Tone.Gain(0));
  clapNoise.chain(
    add(new Tone.Filter({ type: "bandpass", frequency: 1250, Q: 0.9 })),
    add(new Tone.Filter(500, "highpass")),
    clapEnv,
    drumBus,
  );
  clapEnv.connect(send(0.28));
  clapNoise.start();

  function clap(time, velocity) {
    const g = clapEnv.gain;
    const peak = 0.55 * velocity; // kept low: the clap sets the peaks, not the loudness
    g.cancelAndHoldAtTime(time);
    [0, 0.011, 0.022].forEach((offset, i) => {
      g.linearRampToValueAtTime(peak * (i === 2 ? 1 : 0.7), time + offset + 0.0012);
      g.exponentialRampToValueAtTime(peak * 0.12, time + offset + 0.009);
    });
    g.exponentialRampToValueAtTime(0.001, time + 0.2);
    g.linearRampToValueAtTime(0, time + 0.22);
  }

  // Rimshot: a tiny, very fast pitch drop ("tok"), with a little echo
  const rimSynth = add(
    new Tone.MembraneSynth({
      pitchDecay: 0.007,
      octaves: 2.2,
      envelope: { attack: 0.001, decay: 0.05, sustain: 0, release: 0.02 },
      volume: -18.5,
    }),
  );
  const rimPan = add(new Tone.Panner(0.2));
  rimSynth.chain(
    add(new Tone.Filter(350, "highpass")),
    add(new Tone.Filter({ type: "lowpass", frequency: 5000, rolloff: -12 })),
    rimPan,
    percBus,
  );
  rimPan.connect(echo(0.12));

  // Hats: filtered noise; the same synth plays closed and open hats, so
  // a closed hat chokes an open one, like a real hi-hat
  const hatSynth = add(
    new Tone.NoiseSynth({
      noise: { type: "white" },
      envelope: { attack: 0.001, decay: 0.03, sustain: 0, release: 0.02 },
      volume: -27.5,
    }),
  );
  hatSynth.chain(
    add(new Tone.Filter(7500, "highpass")),
    add(new Tone.Filter({ type: "lowpass", frequency: 11000, rolloff: -12 })),
    add(new Tone.Panner(-0.15)),
    percBus,
  );

  // What each drum does when struck. kind: "ghost" / "roll" snares,
  // "open" hats; pitch: semitones up (snare rolls rise).
  const PLAYERS = {
    kick(t, v) {
      kickSynth.triggerAttackRelease("G1", "8n", t, v);
      duck(bassBus.gain, t, 0.25, 0.2);
      duck(musicBus.gain, t, 0.7, 0.2); // stabs, pad and voices pump, so they never peak with the kick
    },
    // The bass makes a little room under a snare and clap without a kick
    room(t) {
      duck(bassBus.gain, t, 0.6, 0.13);
    },
    snare(t, v, kind, pitch) {
      snareNoise.envelope.decay = kind === "ghost" ? 0.06 : kind === "roll" ? 0.1 : 0.15;
      snareNoise.triggerAttackRelease("16n", t, v);
      if (kind !== "ghost") snareBody.triggerAttackRelease(transpose("G3", pitch), "16n", t, v);
    },
    clap(t, v) {
      clap(t, v);
    },
    rim(t, v) {
      rimSynth.triggerAttackRelease("D5", "32n", t, v);
    },
    hat(t, v, kind) {
      const open = kind === "open";
      hatSynth.envelope.decay = open ? 0.22 : 0.03;
      hatSynth.triggerAttackRelease(open ? "8n" : "32n", t, v);
    },
  };

  // The strike queue: parts ask for hits during a step, then flush()
  // plays each drum once per moment (the loudest request wins).
  // offset is in 16ths from the step, for 32nd-note doubles.
  // On a sub drop's downbeat the kick is played softer, so the two
  // don't stack into one big peak.
  let pending = {};
  let dropped = false;
  function strike(channel, velocity, offset = 0, kind = "", pitch = 0) {
    const list = (pending[channel] ??= []);
    const same = list.find((h) => h.offset === offset);
    if (!same) list.push({ offset, velocity, kind, pitch });
    else if (velocity > same.velocity) Object.assign(same, { velocity, kind, pitch });
  }
  function flush(time) {
    for (const [channel, list] of Object.entries(pending)) {
      list.sort((a, b) => a.offset - b.offset);
      for (const h of list) {
        const velocity = channel === "kick" && dropped && h.offset === 0 ? Math.min(h.velocity, 0.7) : h.velocity;
        PLAYERS[channel](time + steps(h.offset), velocity, h.kind, h.pitch);
      }
    }
    pending = {};
    dropped = false;
  }

  function drums(beat, b, step, bar, { level = 1, kick = true, snare = true, hats = true } = {}) {
    const i = b % 2;
    const k = kick ? hit(beat.kick[i], step) : 0;
    const s = snare ? hit(beat.snare[i], step) : 0;
    const r = hit(beat.rim[i], step);
    const o = hats && beat.open ? hit(beat.open[i], step) : 0;
    const h = hats ? hit(beat.hat[i], step) : 0;
    if (k) strike("kick", k * level);
    if (s >= 1) {
      strike("snare", level);
      strike("clap", level);
      if (!k) strike("room", 1);
    } else if (s) {
      strike("snare", 0.35 * level, 0, "ghost");
    }
    if (r) strike("rim", r * level * (0.7 + 0.3 * hash(bar, step, 2)));
    if (o) strike("hat", 0.5 * level, 0, "open");
    else if (h) strike("hat", h * level * (0.7 + 0.3 * hash(bar, step, 3)));
  }

  function fill(kind, step) {
    const i = step - 8;
    const f = FILLS[kind];
    if (hit(f.kick, i)) strike("kick", 0.9);
    if (hit(f.rim, i)) strike("rim", 0.6 + i * 0.05);
    if (f.hat && hit(f.hat, i)) strike("hat", 0.6);
    if (!hit(f.snare, i)) return;
    if (kind === "rims") {
      strike("snare", 1);
      strike("clap", 1);
      strike("room", 1);
    } else {
      const v = 0.35 + i * 0.08;
      strike("snare", v, 0, "roll", i);
      if (i >= 6) strike("snare", v + 0.05, 0.5, "roll", i + 1);
    }
  }

  // ── Sub: a sine under every bass note, felt more than heard ──
  const sub = add(
    new Tone.Synth({
      oscillator: { type: "sine" },
      envelope: { attack: 0.006, decay: 0.08, sustain: 0.9, release: 0.07 },
      portamento: 0.01,
      volume: -11,
    }).connect(bassBus),
  );

  // Moves a synth's pitch at the start of a note: "^" scoops up from an
  // octave below, "v" dives an octave down across the note.
  function bendNote(synth, bend, time, length) {
    const d = synth.detune;
    d.cancelAndHoldAtTime(time);
    if (bend === "^") {
      d.linearRampToValueAtTime(-1200, time + 0.004);
      d.linearRampToValueAtTime(0, time + Math.min(length * 0.6, 0.15));
    } else if (bend === "v") {
      d.linearRampToValueAtTime(0, time + 0.004);
      d.linearRampToValueAtTime(-1200, time + length);
    } else {
      d.linearRampToValueAtTime(0, time + 0.004);
    }
  }

  function subNote(note, time, length, velocity = 1, bend = "") {
    bendNote(sub, bend, time, length);
    sub.triggerAttackRelease(subFreq(note), length, time, velocity);
  }

  // ── Organ bass: drawbar-style harmonics (1, 2, 3, 4, 6 times the
  //    note), a quick filter blip, and a pitch scoop on every note
  const organ = add(
    new Tone.Synth({
      oscillator: { type: "custom", partials: [1, 0.6, 0.32, 0.24, 0.06, 0.12] },
      envelope: { attack: 0.004, decay: 0.2, sustain: 0.7, release: 0.05 },
      volume: -10.5,
    }),
  );
  const organTone = add(new Tone.Filter({ type: "lowpass", frequency: 800, rolloff: -12 }));
  organ.chain(organTone, bassBus);

  function organNote(token, time, length, velocity = 1) {
    const big = token.endsWith("~");
    const note = big ? token.slice(0, -1) : token;
    // The bubble: start a little flat, overshoot, settle
    const d = organ.detune;
    d.cancelAndHoldAtTime(time);
    d.linearRampToValueAtTime(big ? -700 : -240, time + 0.004);
    d.linearRampToValueAtTime(big ? 80 : 25, time + (big ? 0.07 : 0.035));
    d.linearRampToValueAtTime(0, time + (big ? 0.12 : 0.06));
    const f = organTone.frequency;
    f.cancelAndHoldAtTime(time);
    f.exponentialRampToValueAtTime(big ? 2600 : 1700, time + 0.006);
    f.exponentialRampToValueAtTime(750, time + 0.14);
    organ.triggerAttackRelease(note, length, time, velocity);
    subNote(note, time, length, velocity * 0.9);
  }

  function organLine(lines, b, step, time, velocity = 1) {
    const n = lineAt(lines[b % lines.length], step);
    if (n) organNote(n.note, time, steps(n.length) * 0.85, velocity);
  }

  // ── Speed garage bass: detuned saws through a moving lowpass, a
  //    little drive, then a lowpass again so it stays dark, not fizzy
  const reese = add(
    new Tone.Synth({
      oscillator: { type: "fatsawtooth", count: 3, spread: 32 },
      envelope: { attack: 0.006, decay: 0.1, sustain: 0.85, release: 0.07 },
      volume: -14,
    }),
  );
  const reeseFilter = add(new Tone.Filter({ type: "lowpass", frequency: 300, rolloff: -24, Q: 3 }));
  reese.chain(
    reeseFilter,
    add(new Tone.Distortion({ distortion: 0.3, oversample: "4x" })),
    add(new Tone.Filter({ type: "lowpass", frequency: 4200, rolloff: -12 })),
    add(new Tone.Filter(45, "highpass")),
    bassBus,
  );

  // open: how bright the note gets (Hz). withSub: false when the organ
  // already has the sub (the end of Hook 2).
  function reeseNote(token, time, length, velocity = 1, open = 1200, withSub = true) {
    const bend = /[\^v]$/.test(token) ? token.slice(-1) : "";
    const note = bend ? token.slice(0, -1) : token;
    const f = reeseFilter.frequency;
    f.cancelAndHoldAtTime(time);
    f.exponentialRampToValueAtTime(240, time + 0.006);
    f.exponentialRampToValueAtTime(open, time + Math.min(length * 0.45, 0.16));
    f.exponentialRampToValueAtTime(Math.max(260, open * 0.3), time + length);
    bendNote(reese, bend, time, length);
    reese.triggerAttackRelease(note, length, time, velocity);
    if (withSub) subNote(note, time, length, velocity * 0.9, bend);
  }

  // The breakdown's last beat: the speed bass slides up into the drop
  function scoop(time, length) {
    const d = reese.detune;
    d.cancelAndHoldAtTime(time);
    d.linearRampToValueAtTime(-1900, time + 0.004);
    d.linearRampToValueAtTime(0, time + length);
    const f = reeseFilter.frequency;
    f.cancelAndHoldAtTime(time);
    f.exponentialRampToValueAtTime(300, time + 0.006);
    f.exponentialRampToValueAtTime(2600, time + length);
    reese.triggerAttackRelease("G2", length, time, 0.6);
  }

  // ── Sub drop: a sine that falls two octaves at the top of a section
  const dropSynth = add(
    new Tone.Synth({
      oscillator: { type: "sine" },
      envelope: { attack: 0.005, decay: 1.5, sustain: 0, release: 0.3 },
      volume: -16.5,
    }).connect(out),
  );
  function subDrop(root, time, velocity = 1) {
    dropped = true; // the kick on this downbeat plays softer (see flush)
    const from = subFreq(root) * 2;
    dropSynth.triggerAttackRelease(from, steps(14), time, velocity);
    dropSynth.frequency.exponentialRampToValueAtTime(from / 4, time + steps(14));
  }

  // ── Chord stabs: detuned saws, a blip of filter on every stab, and
  //    a chorus (shared with the pad) for width
  const chorus = add(new Tone.Chorus({ frequency: 0.7, delayTime: 3.5, depth: 0.5, wet: 0.35 }).start());
  chorus.connect(musicBus);
  const stabSynth = add(
    new Tone.PolySynth({
      voice: Tone.Synth,
      maxPolyphony: 16,
      options: {
        oscillator: { type: "fatsawtooth", count: 3, spread: 20 },
        envelope: { attack: 0.004, decay: 0.25, sustain: 0.3, release: 0.18 },
      },
      volume: -18.7, // count 3: other counts log timing warnings in a PolySynth
    }),
  );
  const stabFilter = add(new Tone.Filter({ type: "lowpass", frequency: 900, rolloff: -24, Q: 1 }));
  stabSynth.chain(stabFilter, add(new Tone.Filter(170, "highpass")), chorus);
  stabFilter.connect(send(0.22));
  stabFilter.connect(echo(0.08));

  // bright: 0 = soft and dark, 1 = a full bright blip
  function stab(chord, time, length, velocity = 0.8, bright = 0.7) {
    const f = stabFilter.frequency;
    f.cancelAndHoldAtTime(time);
    f.exponentialRampToValueAtTime(800 + 2600 * bright, time + 0.008);
    f.exponentialRampToValueAtTime(450 + 650 * bright, time + 0.008 + Math.min(0.22, length));
    stabSynth.triggerAttackRelease(chord.stab, length, time, velocity);
  }

  function stabs(pattern, b, step, bar, time, velocity = 0.8, bright = 0.7) {
    const n = noteAt(pattern[b % pattern.length], step);
    if (!n) return;
    const chord = chordAt(step >= 14 ? bar + 1 : bar);
    stab(chord, time, steps(n.length) * 0.8, (n.symbol === "o" ? 0.6 : 1) * velocity, bright);
  }

  // ── Pad: slow, soft saws for the breakdown (and quietly behind the
  //    hooks); the bass root an octave up under the stab voicing
  const pad = add(
    new Tone.PolySynth({
      voice: Tone.Synth,
      maxPolyphony: 20,
      options: {
        oscillator: { type: "fatsawtooth", count: 3, spread: 28 },
        envelope: { attack: 0.9, decay: 1, sustain: 0.8, release: 1.8 },
      },
      volume: -20.7,
    }),
  );
  const padFilter = add(new Tone.Filter({ type: "lowpass", frequency: 800, rolloff: -24, Q: 0 }));
  const padLevel = add(new Tone.Gain(0));
  pad.chain(padFilter, padLevel, chorus);
  padLevel.connect(send(0.45));

  function padChord(chord, time, bars) {
    pad.triggerAttackRelease([transpose(chord.root, 12), ...chord.stab], steps(bars * 16) - 0.08, time, 0.55);
  }

  // ── The voices: a saw through two moving bandpass filters (the
  //    vowel's formants) plus a little low body. Each chop glides from
  //    one vowel to another, so it seems to say a word.
  //   voices ─→ voxBus ─→ voxCatch ─→ musicBus, echo, reverb
  // voxCatch (see peakCatcher) grabs the odd chop that still spikes after
  // say() has evened them out.
  const voxBus = add(new Tone.Gain(1));
  const voxCatch = peakCatcher(-9, 6, 0.003, 0.1);
  voxBus.connect(voxCatch.input);
  const voxOut = voxCatch.output.connect(musicBus);
  const voxEcho = add(new Tone.Gain(0.2).connect(delay));
  voxOut.connect(voxEcho);
  voxOut.connect(send(0.25));

  function makeVoice(pan) {
    const synth = add(
      new Tone.Synth({
        oscillator: { type: "sawtooth" },
        envelope: { attack: 0.005, decay: 0.14, sustain: 0.5, release: 0.09 },
        volume: -3.5,
      }),
    );
    const f1 = add(new Tone.Filter({ type: "bandpass", frequency: 600, Q: FORMANT.q[0] }));
    const f2 = add(new Tone.Filter({ type: "bandpass", frequency: 1500, Q: FORMANT.q[1] }));
    const body = add(new Tone.Filter({ type: "lowpass", frequency: FORMANT.bodyCutoff, rolloff: -12 }));
    const sum = add(new Tone.Gain(1));
    synth.fan(f1, f2, body);
    f1.connect(add(new Tone.Gain(FORMANT.gain[0]).connect(sum)));
    f2.connect(add(new Tone.Gain(FORMANT.gain[1]).connect(sum)));
    body.connect(add(new Tone.Gain(FORMANT.body).connect(sum)));
    sum.chain(add(new Tone.Filter({ type: "lowpass", frequency: 5000, rolloff: -12 })), add(new Tone.Panner(pan)), voxBus);
    return { synth, formants: [f1.frequency, f2.frequency] };
  }
  const voiceA = makeVoice(-0.35); // the caller, on the left
  const voiceB = makeVoice(0.35); // the answer, on the right

  // stutter: chop the note in two. slow: a soft attack (the breakdown's "ooh"s).
  function say(voice, note, time, length, velocity, word, { stutter = false, slow = false } = {}) {
    const vowels = WORDS[word].map((v) => VOWELS[v]);
    const [start, middle, end] = vowels;
    // Even out the chops: a note that would ring on a formant plays softer
    const freq = Tone.Frequency(note).toFrequency();
    const level = Math.max(...vowels.map((v) => formantLevel(freq, v)));
    velocity *= Math.min(1, VOX_CEILING / level);
    voice.synth.envelope.attack = slow ? 0.07 : 0.005;
    const chops = stutter
      ? [[0, steps(0.4)], [steps(0.5), Math.max(steps(0.3), length - steps(0.5))]]
      : [[0, length]];
    for (const [offset, len] of chops) {
      const t = time + offset;
      const mid = t + Math.min(0.09, len * 0.4);
      voice.formants.forEach((f, i) => {
        f.cancelAndHoldAtTime(t);
        f.exponentialRampToValueAtTime(start[i], t + 0.006);
        f.exponentialRampToValueAtTime(middle[i], mid);
        f.exponentialRampToValueAtTime(end[i], t + len);
      });
      // a little scoop into the note, like a singer
      const d = voice.synth.detune;
      d.cancelAndHoldAtTime(t);
      d.linearRampToValueAtTime(-60, t + 0.004);
      d.linearRampToValueAtTime(0, t + 0.05);
      voice.synth.triggerAttackRelease(note, len, t, velocity);
    }
  }

  // Plays bar i of a vocal line. The words depend on the bar of the line,
  // so the hook "says" the same thing every time round.
  function voxLine(voice, lines, i, step, time, { velocity = 0.9, words = CALL_WORDS, shift = 0, slow = false } = {}) {
    const bar = i % lines.length;
    const n = lineAt(lines[bar], step);
    if (!n) return;
    const stutter = n.note.endsWith("*");
    const name = stutter ? n.note.slice(0, -1) : n.note;
    const word = slow ? (n.length >= 6 ? "ooh" : "ah") : words[Math.floor(hash(bar, step, 7) * words.length)];
    say(voice, shift ? transpose(name, shift) : name, time, steps(n.length) * 0.9, velocity, word, { stutter, slow });
  }

  // The speed section's chant: one note, over and over
  function chant(pattern, b, step, time, chord, velocity) {
    const n = noteAt(pattern, step);
    if (!n) return;
    const word = hash(b, step, 5) < 0.5 ? "oh" : "wo";
    say(voiceB, chord.chant, time, steps(n.length) * 0.8, velocity, word, { stutter: n.symbol === "s" });
  }

  // ── Transition effects ──────────────────────────────────────
  // Whoosh: pink noise through a rising bandpass
  const whooshFilter = add(new Tone.Filter({ type: "bandpass", frequency: 400, Q: 1.2 }));
  const whooshNoise = add(
    new Tone.NoiseSynth({
      noise: { type: "pink" },
      envelope: { attack: 1, attackCurve: "exponential", decay: 0.01, sustain: 1, release: 0.08 },
      volume: -24,
    }),
  );
  whooshNoise.chain(whooshFilter, out);
  whooshFilter.connect(send(0.35));

  function whoosh(time, length, from, to, velocity = 1) {
    whooshNoise.envelope.attack = length * 0.95;
    const f = whooshFilter.frequency;
    f.cancelAndHoldAtTime(time);
    f.exponentialRampToValueAtTime(from, time + 0.01);
    f.exponentialRampToValueAtTime(to, time + length);
    whooshNoise.triggerAttackRelease(length, time, velocity);
  }

  const crashNoise = add(
    new Tone.NoiseSynth({
      noise: { type: "white" },
      envelope: { attack: 0.001, decay: 1.6, sustain: 0, release: 0.2 },
      volume: -27,
    }),
  );
  const crashTone = add(new Tone.Filter({ type: "lowpass", frequency: 7500, rolloff: -12 }));
  crashNoise.chain(add(new Tone.Filter(3200, "highpass")), crashTone, out);
  crashTone.connect(send(0.35));
  const crash = (time, velocity = 1) => crashNoise.triggerAttackRelease("1m", time, velocity);

  // A 4-bar build (k = 0–3): kick on the beat, a snare roll that speeds
  // up and rises, hats, a long whoosh. Returns true on the silent last
  // beat (the breath before the next section).
  function buildUp(time, step, k) {
    const p = (k * 16 + step) / 64;
    if (k === 0 && step === 0) whoosh(time, steps(62), 250, 8000, 1);
    if (k === 3 && step >= 12) return true;
    if (k < 3 && step % 4 === 0) strike("kick", 0.6 + 0.4 * p);
    if (step % 2 === 0) strike("hat", 0.35 + 0.35 * p);
    if (step % [4, 2, 1, 1][k] === 0) {
      const v = 0.3 + 0.55 * p;
      const pitch = Math.round(p * 12);
      strike("snare", v, 0, "roll", pitch);
      if (k === 3) strike("snare", v, 0.5, "roll", pitch);
    }
    return false;
  }

  // ── Sections ────────────────────────────────────────────────
  // Each gets { time, bar, step, section, b, chord, position }:
  // b counts bars from the start of the section.

  function intro({ time, bar, step, b, chord }) {
    const breath = b === 15 && step >= 12; // the last beat: everything holds its breath
    if (step === 0) padChord(chord, time, 1);
    if (b < 8 && step === 0) subNote(chord.root, time, steps(15), 0.55);
    // Rims from the start, hats and the backbeat from bar 4, the kick
    // and the organ from bar 8, all opening up (see BEAT_CUTOFF)
    if (!breath) {
      drums(BEATS.twoStep, b, step, bar, { kick: b >= 8, snare: b >= 4, hats: b >= 4, level: b < 8 ? 0.7 : 0.85 });
      if (b >= 8) organLine(ORGAN_MAIN, b, step, time, 0.85);
    }
    stabs(b < 12 ? STABS.sparse : STABS.groove, b, step, bar, time, 0.7, 0.5);
    // A hint of the hook, far away in the echo
    if (b >= 12) voxLine(voiceA, TEASE_CALL, b, step, time, { velocity: 0.65 });
  }

  function groove({ time, bar, step, b, chord }) {
    if (step === 0 && b === 0) {
      crash(time, 0.8);
      subDrop(chord.root, time, 0.9);
    }
    if (step === 0 && (b === 8 || b === 16)) crash(time, 0.45);

    // Drums: 2-step, busier from bar 16; fills close each 8 bars
    const fillKind = { 7: "rims", 15: "rims", 23: "snare" }[b];
    if (fillKind && step >= 8) fill(fillKind, step);
    else drums(b < 16 ? BEATS.twoStep : BEATS.hook, b, step, bar);

    // Organ: plain, bubbly from bar 8; a bass break at bar 15
    const bassBreak = (b === 15 && step >= 8) || (b === 23 && step >= 12);
    if (!bassBreak) organLine(b >= 8 && b < 16 ? ORGAN_BUBBLE : ORGAN_MAIN, b, step, time);

    // Stabs: one a bar, then the full syncopated pattern from bar 8
    if (b === 15 && step >= 8) {
      const n = noteAt(BREAK_STABS, step - 8);
      if (n) stab(chordAt(step >= 14 ? bar + 1 : bar), time, steps(n.length) * 0.8, 0.85, 0.8);
    } else {
      stabs(b < 8 ? STABS.sparse : STABS.groove, b, step, bar, time);
    }

    // The voices: the left one starts calling at bar 16, the right answers from bar 20
    if (b >= 16) voxLine(voiceA, TEASE_CALL, b, step, time, { velocity: b < 20 ? 0.7 : 0.85 });
    if (b >= 20) voxLine(voiceB, TEASE_ANSWER, b, step, time, { words: ANSWER_WORDS, velocity: 0.8 });
  }

  function hook({ time, bar, step, section, b, chord, position }) {
    const last = Boolean(section.last); // Hook 2
    const end = b === section.bars - 1;
    if (step === 0 && b === 0) {
      crash(time, 1);
      subDrop(chord.root, time, 1);
    }
    if (step === 0 && b > 0 && b % 8 === 0) crash(time, 0.55);
    if (step === 0 && PAD_LEVEL(position) > 0.01) padChord(chord, time, 1);

    // Hook 1 ends by dropping out under the last answer (into the
    // breakdown); Hook 2 ends with a snare fill (into the outro)
    const dropOut = end && !last && step >= 8;
    const fillKind = end && last ? "snare" : b % 8 === 7 ? "rims" : null;
    if (!dropOut) {
      if (fillKind && step >= 8) fill(fillKind, step);
      else drums(BEATS.hook, b, step, bar);
      if (!(end && step >= 12)) organLine(ORGAN_HOOK, b, step, time);
      // Hook 2's middle 8 bars: the busier groove stabs, for a lift
      const pattern = last && b >= 8 && b < 16 ? STABS.groove : STABS.hook;
      stabs(pattern, b, step, bar, time, 0.85, last ? 0.85 : 0.7);
    }

    if (last && b >= 16) {
      // The last 8 bars: the voices swap parts (the right one calls, an
      // octave down; the left answers) and the speed bass rumbles underneath
      voxLine(voiceB, HOOK_CALL, b, step, time, { shift: -12, words: ANSWER_WORDS, velocity: 0.8 });
      voxLine(voiceA, HOOK_ANSWER, b, step, time, { words: CALL_WORDS, velocity: 0.8 });
      if (step === 0) reeseNote(chord.root, time, steps(14), 0.5, REESE_OPEN(position), false);
    } else {
      voxLine(voiceA, HOOK_CALL, b, step, time, { velocity: 0.9 });
      voxLine(voiceB, HOOK_ANSWER, b, step, time, { words: ANSWER_WORDS, velocity: 0.85 });
    }
  }

  function breakdown({ time, bar, step, section, b, chord }) {
    if (step === 0 && b === 0) {
      crash(time, 0.45);
      subDrop(chord.root, time, 0.6);
    }
    if (step === 0 && b % 2 === 0) padChord(chord, time, 2);
    if (step === 0 && b < 8 && b % 2 === 0) subNote(chord.root, time, steps(30), 0.6);

    // Slow "ooh"s on the left, the answers on the right, lots of echo
    voxLine(voiceA, BREAK_A, b, step, time, { slow: true, velocity: 0.75 });
    voxLine(voiceB, BREAK_B, b, step, time, { words: ANSWER_WORDS, velocity: 0.65 });

    const k = b - section.build; // bar of the build, 0–3
    if (k >= 0) {
      if (buildUp(time, step, k)) {
        if (step === 12) scoop(time, steps(4) - 0.02);
        return;
      }
      // The organ pulses on the root: eighths, then sixteenths
      if (step % (k < 3 ? 2 : 1) === 0) {
        organNote(chord.root, time, steps(k < 3 ? 1.6 : 0.8), 0.55 + 0.35 * ((k * 16 + step) / 64));
      }
      return;
    }

    // Rimshots and a soft hat far away; a half-time beat and a lazy bass from bar 8
    drums(BEATS.half, b, step, bar, { kick: b >= 8, snare: b >= 8, level: b < 8 ? 0.55 : 0.7 });
    if (b >= 8) {
      const n = noteAt(HALF_BASS, step);
      if (n) organNote(chord.root, time, steps(n.length) * 0.85, 0.7);
    }
  }

  function speed({ time, bar, step, section, b, chord, position }) {
    const open = REESE_OPEN(position);
    if (step === 0 && b === 0) {
      crash(time, 1);
      subDrop(chord.root, time, 1);
    }
    if (step === 0 && (b === 8 || b === 16)) crash(time, 0.5);

    const k = b - section.build; // bar of the build, 0–3
    if (k >= 0) {
      if (buildUp(time, step, k)) {
        if (step === 14) say(voiceB, "G5", time, steps(2), 0.8, "hey"); // pick-up into Hook 2
        return;
      }
      // The bass on the root in eighths, then sixteenths, opening up (see REESE_OPEN)
      const p = (k * 16 + step) / 64;
      if (step % (k < 3 ? 2 : 1) === 0) reeseNote(chord.root, time, steps(k < 3 ? 1.6 : 0.8), 0.6 + 0.4 * p, open);
      return;
    }

    // Four on the floor, then the 2-step kick comes back at bar 16
    const fillKind = { 7: "snare", 15: "rims" }[b];
    if (fillKind && step >= 8) fill(fillKind, step);
    else drums(b < 16 ? BEATS.speed : BEATS.twoStep, b, step, bar);

    const n = lineAt((b < 16 ? SPEED_BASS : SPEED_ROLL)[b % 4], step);
    if (n) {
      const token = b === 0 && step === 0 ? n.note + "^" : n.note; // the first note scoops in
      reeseNote(token, time, steps(n.length) * 0.9, 1, open);
    }

    chant(SPEED_CHOP[b % 2], b, step, time, chord, 0.75);
    if (b >= 8 && b < 16) {
      voxLine(voiceA, SPEED_CALL, b, step, time, { words: ANSWER_WORDS, velocity: 0.8 });
      stabs(STABS.speed, b, step, bar, time, 0.7, 0.25);
    }
  }

  function outro({ time, bar, step, b, chord }) {
    if (step === 0 && b === 0) crash(time, 0.7);
    if (b < 8) {
      // Once more round the groove while the filters close; the snare
      // and stabs leave at bar 4, the left voice hands over to the right
      if (step === 0) padChord(chord, time, 1);
      if (!(b === 7 && step >= 12)) {
        drums(BEATS.twoStep, b, step, bar, { snare: b < 4, level: b < 4 ? 0.9 : 0.8 });
        organLine(ORGAN_MAIN, b, step, time, b < 4 ? 1 : 0.8);
      }
      if (b < 4) {
        stabs(STABS.sparse, b, step, bar, time, 0.7, 0.5);
        voxLine(voiceA, TEASE_CALL, b, step, time, { velocity: 0.7 });
      } else {
        voxLine(voiceB, TEASE_ANSWER, b, step, time, { words: ANSWER_WORDS, velocity: 0.65 });
      }
      return;
    }
    // The last chord: G minor rings out with a sub drop and a long "ooh"
    if (b === 8 && step === 0) {
      crash(time, 0.8);
      subDrop("G1", time, 1);
      strike("kick", 1);
      stab(Gm9, time, steps(10), 0.9, 0.7);
      padChord(Gm9, time, 4);
      organNote("G1", time, steps(14), 0.9);
      say(voiceA, "G5", time, steps(12), 0.8, "ooh", { slow: true });
    }
    if (b === 9) voxLine(voiceB, TEASE_ANSWER, 0, step, time, { words: ANSWER_WORDS, velocity: 0.5 });
    if (b === 10 && step === 4) strike("rim", 0.6); // one last tok, echoing away
  }

  const PLAY = { intro, groove, hook, breakdown, speed, outro };

  // ── The conductor: runs on every 16th note ──────────────────
  let firstStep = true; // snap the lanes into place wherever playback starts
  add(
    everyStep(({ time, bar, step }) => {
      if (bar >= info.length) return;
      const section = sectionAt(info, bar);
      const b = section.bar;
      const position = bar + step / 16;
      const chord = harmonyAt(section, b);

      // Follow the automation lanes.
      const glide = firstStep ? 0.005 : steps(1);
      firstStep = false;
      const beatCutoff = BEAT_CUTOFF(position);
      drumFilter.frequency.rampTo(beatCutoff, glide, time);
      bassFilter.frequency.rampTo(beatCutoff, glide, time);
      musicFilter.frequency.rampTo(MUSIC_CUTOFF(position), glide, time);
      padFilter.frequency.rampTo(PAD_CUTOFF(position), glide, time);
      padLevel.gain.rampTo(PAD_LEVEL(position), glide, time);
      voxEcho.gain.rampTo(VOX_ECHO(position), glide, time);
      mixHighpass.frequency.rampTo(MIX_HIGHPASS(position), glide, time);
      out.gain.rampTo(FADE_OUT(position) * SECTION_TRIM(position), glide, time);

      // A half-bar whoosh into the next section (builds have their own)
      if (b === section.bars - 1 && step === 8 && section.build === undefined && bar < info.length - 1) {
        whoosh(time, steps(8), 500, 6500, 0.7);
      }

      PLAY[section.type]({ time, bar, step, section, b, chord, position });
      flush(time);
    }),
  );

  return dispose;
}
