// ─────────────────────────────────────────────────────────────
//  Rude Junction: ragga jungle in D minor, 164 bpm, about five minutes.
//
//  A railway arch on a wet night. Outside, the rain; inside, a
//  soundsystem shaking the bricks. The song starts in the street,
//  hearing the beat through the wall (the whole drum kit behind a
//  closed lowpass filter), walks in for the first drop, sinks into a
//  half-time dub breakdown, rolls back up into a harder second drop,
//  and walks back out into the rain as a train rumbles over the junction.
//
//  The drums are a breakbeat built from scratch: a two-bar break (kick,
//  snare with lots of ghost notes, ride and hats, each on its own synth)
//  cut into eight one-beat slices. Every two bars the slices are put in
//  a new order, and single beats are re-edited: stuttered, reversed,
//  played at half speed, or turned into snare rolls. A small hash of
//  (bar, beat) picks the edits, so a bar always plays the same way.
//
//  Form (bars):
//     0  Intro      rain, a dark pad and sirens; the break through the wall,
//                   the sub creeps in (4), stab riff teasers in the echo
//                   (16), the wall opens up (24), a riser and a breath
//    32  Drop 1     the full break, the dub sub with its slides and the ragga
//                   stab riff; busier edits and sub dives (48), stabs only in
//                   the echo (56), a dub-out with holes in the beat (64),
//                   everything back (72) and a tape stop
//    80  Breakdown  pad, sub and echoes; the break comes back at half speed,
//                   muffled (84), then brighter with the riff in half time (96)
//   112  Build      the break at full speed with more and more edits, then a
//                   snare roll that speeds up, a riser, a siren and a breath
//   128  Drop 2     a new bass line with a gritty "reese" layer and harder
//                   edits; stabs only as echo throws (144), a half-time
//                   switch (152), and the heaviest edits to the end (160)
//   176  Outro      the filter closes as you walk out, the pad returns, a
//                   train passes over (192) and the last chord rings out
//
//  Like Gravity Well, one conductor function (at the bottom) runs on every
//  16th note and works everything out from (bar, step, section), so the
//  song plays right wherever you start it.
// ─────────────────────────────────────────────────────────────
import * as Tone from "tone";
import { automation, collector, everyStep, lineAt, sectionAt, steps } from "../lib/music.js";

export const info = {
  title: "Rude Junction",
  description:
    "Ragga jungle in D minor: chopped breakbeats, a deep dub sub with slides, minor stabs, sirens and echo throws.",
  style: "Ragga jungle", // a short label for the song list
  bpm: 164,
  tags: ["dark", "bass-heavy", "dance", "opus-5-5-extra"],
  length: 204, // bars: 204 × 240 / 164 = 4:59
  sections: [
    { name: "Intro", start: 0, type: "intro" },
    { name: "Drop 1", start: 32, type: "drop1" },
    { name: "Breakdown", start: 80, type: "breakdown" },
    { name: "Build", start: 112, type: "build" },
    { name: "Drop 2", start: 128, type: "drop2" },
    { name: "Outro", start: 176, type: "outro" },
  ],
};

// ── The break ────────────────────────────────────────────────
// Two bars, one character per 16th note (spaces and | are for reading).
//   X = accent, x = hit, o = soft, g = ghost note, O = open hat, . = rest
const BREAK = {
  kick: "X... .... ..x. .... | X.x. .... ..xx ....",
  snare: ".... X..g .o.. X..g | .g.. X..o .g.. X.og",
  hat: "..x. ..x. ..x. ..o. | ..x. ..x. ..x. ..xO",
  ride: "X.o. x.o. x.o. x.o. | X.o. x.o. x.o. x.o.",
};
const VEL = { X: 1, x: 0.8, o: 0.45, g: 0.26, O: 0.7 };
const GRID = Object.fromEntries(Object.entries(BREAK).map(([k, v]) => [k, v.replace(/[\s|]/g, "")]));
const cell = (drum, i) => GRID[drum][((i % 32) + 32) % 32];

// The break is cut into eight slices, one beat each. Every two bars the
// edit picks one of these orders (slices 1, 3, 5 and 7 start on a snare).
const ORDERS = [
  [0, 1, 2, 3, 4, 5, 6, 7], // as played
  [0, 1, 2, 3, 0, 1, 6, 7], // the opening twice
  [0, 1, 6, 3, 4, 5, 2, 7], // third beats swapped
  [4, 1, 2, 3, 0, 5, 6, 7], // the busy kick first
  [0, 3, 2, 1, 4, 7, 6, 5], // backbeats swapped, so the ghost notes move
  [0, 1, 0, 1, 4, 5, 6, 7], // a two-step bar
  [0, 1, 2, 3, 6, 7, 6, 7], // the break's ending twice
  [6, 5, 2, 3, 4, 1, 6, 7], // starts off the beat: a stumble
];

// Ways to re-edit a single beat, from gentle to wild:
//   stutter8  the slice's first 8th twice     reverse  the slice backwards
//   half      the slice at half speed          stutter  its first 16th, four times
//   roll      a 32nd-note snare roll           gap      silence (room for the sub)
//   roll64    two 16ths, then a 64th roll      drill    a 32nd-triplet machine gun
//   kicks     kick drum on 8ths
const EDITS_GENTLE = ["stutter8", "reverse", "half"];
const EDITS_MEDIUM = [...EDITS_GENTLE, "stutter", "roll", "gap"];
const EDITS_HARD = [...EDITS_MEDIUM, "roll64", "drill", "kicks", "stutter"];
const EDITS_DOWNBEAT = ["stutter8", "half", "stutter"]; // these keep the "one"

// How the break is played in each part of the song.
//   edits: how often it gets re-edited (0-1)   ghosts: extra ghost notes (0-1)
//   fills: rolls at the ends of phrases         throws: fills go into the echo
//   hard: allow the wildest edits               hats: false = hats out
//   holes: drop the third beat now and then     speed: "half" = half-time
const STYLE = {
  wall: { edits: 0.12, ghosts: 0.15, fills: true },
  intro: { edits: 0.22, ghosts: 0.25, fills: true },
  drop1: { edits: 0.35, ghosts: 0.35, fills: true, throws: true },
  drop1b: { edits: 0.5, ghosts: 0.45, fills: true, throws: true },
  bare: { edits: 0.5, ghosts: 0.35, fills: true, throws: true, hats: false },
  dub: { edits: 0.45, ghosts: 0.15, fills: true, throws: true, hats: false, holes: true },
  half: { speed: "half", ghosts: 0.2, fills: true },
  halfDub: { speed: "half", ghosts: 0.3, fills: true, throws: true },
  halfHard: { speed: "half", ghosts: 0.35, fills: true, throws: true, hard: true },
  build: { edits: 0.3, ghosts: 0.3, fills: true },
  drop2: { edits: 0.6, ghosts: 0.4, fills: true, throws: true, hard: true },
  drop2b: { edits: 0.75, ghosts: 0.45, fills: true, throws: true, hard: true },
  drop2max: { edits: 0.85, ghosts: 0.45, fills: true, throws: true, hard: true },
};

// The build's snare roll, one entry per bar for its last eight bars:
// hits every n 16ths, hits per 16th, kick on the beat, loudness, pitch up.
// (Fast rolls stack up even at modest velocities, so they top out at 0.7.)
const BUILD_ROLLS = [
  { every: 2, per: 1, kick: true, from: 0.3, to: 0.36, pitch: 0 },
  { every: 2, per: 1, kick: true, from: 0.36, to: 0.42, pitch: 1 },
  { every: 1, per: 1, kick: true, from: 0.38, to: 0.44, pitch: 2 },
  { every: 1, per: 1, kick: true, from: 0.44, to: 0.5, pitch: 3 },
  { every: 1, per: 2, kick: true, from: 0.44, to: 0.54, pitch: 5 },
  { every: 1, per: 2, kick: true, from: 0.5, to: 0.6, pitch: 7 },
  { every: 1, per: 2, kick: false, from: 0.54, to: 0.65, pitch: 9 },
  { every: 1, per: 4, kick: false, from: 0.58, to: 0.7, pitch: 12, stopAt: 12 }, // then a breath
];

// ── Harmony ──────────────────────────────────────────────────
// Ragga stabs: one minor-chord shape moved around, so the chords run in
// parallel (Dm, Cm, Bbm...). The flat notes that brings in are the "rude" part.
const STABS = {
  Dm: ["A3", "D4", "F4", "A4"],
  Cm: ["G3", "C4", "Eb4", "G4"],
  Bbm: ["F3", "Bb3", "Db4", "F4"],
  Am: ["E3", "A3", "C4", "E4"],
  Gm: ["G3", "Bb3", "D4", "G4"],
  Eb: ["G3", "Bb3", "Eb4", "G4"],
  A: ["E3", "A3", "C#4", "E4"],
};

// The pad: a dark D minor cycle, one chord per two bars (A7 pulls home)
const PAD = {
  Dm9: ["D3", "F3", "A3", "E4"],
  Bbmaj7: ["Bb2", "F3", "A3", "D4"],
  Gm9: ["G2", "Bb3", "D4", "A4"],
  Asus4: ["A2", "E3", "G3", "D4"],
  A7: ["A2", "E3", "G3", "C#4"],
};
const PAD_CYCLE = ["Dm9", "Dm9", "Bbmaj7", "Bbmaj7", "Gm9", "Gm9", "Asus4", "A7"];

// ── Bass and stab lines ──────────────────────────────────────
// One string per bar, eight bars to a phrase, one token per 16th:
// a note or chord starts, "-" holds it (across bar lines too), "." is
// silence. "~" before a bass note slides into it; "*" after a stab
// throws it into the echo.
const REST = ". . . . . . . . . . . . . . . .";

// The hook: stabs on 1, the "and" of 2, the "e" of 3... then an answer
// that dips a tone and comes back. The sub slides along under it.
const STABS_A = [
  "Dm  . . Dm  . . Dm  . . . Dm  - .  . .   .",
  ".   . . .   . . Cm  . . Cm  . . Dm - -   .",
  "Dm  . . Dm  . . Dm  . . . Dm  - .  . .   .",
  ".   . . .   . . Bbm . . Bbm . . Cm - -   .",
  "Dm  . . Dm  . . Dm  . . . Dm  - .  . .   .",
  ".   . . .   . . Cm  . . Cm  . . Dm - -   .",
  "Bbm . . Bbm . . Bbm . . . Bbm - .  . .   .",
  "Am  . . Am  . . Am  . . . .   . Cm . Cm* -",
];
const SUB_A = [
  "D2  - - - - - -    - - - - - -   - .   .",
  "D2  - - - - - ~C2  - - - - - ~D2 - -   -",
  "D2  - - - - - -    - - - . . A1  - C2  -",
  "D2  - - - - - ~Bb1 - - - - - ~C2 - -   -",
  "D2  - - - - - -    - - - - - -   - .   .",
  "D2  - - - - - ~C2  - - - - - ~D2 - ~F2 -",
  "Bb1 - - - - - -    - - - - - -   - ~A1 -",
  "A1  - - - - - -    - - - - - ~C2 - -   -",
];

// Drop 1's second half: busier stabs, and the sub dives an octave
const STABS_A2 = [
  "Dm  . . Dm  . . Dm  . . . Dm  - .  . Dm  .",
  ".   . Dm .  . . Cm  . . Cm  . . Dm - -   .",
  "Dm  . . Dm  . . Dm  . . . Dm  - .  . Dm  .",
  ".   . Dm .  . . Bbm . . Bbm . . Cm - Cm* -",
  "Dm  . . Dm  . . Dm  . . . Dm  - .  . Dm  .",
  ".   . Dm .  . . Cm  . . Cm  . . Dm - -   .",
  "Bbm . . Bbm . . Bbm . . . Bbm - .  . Bbm .",
  "Am  . . Am  . . Am  . . Am  . . Cm . Cm* -",
];
const SUB_A2 = [
  "D2  - - - - - -    - ~D1  - - - ~D2  - .   .",
  "D2  - - - - - ~C2  - -    - - - ~D2  - -   -",
  "D2  - - - - - -    - ~D1  - - - A1   - C2  -",
  "D2  - - - - - ~Bb1 - -    - - - ~C2  - -   -",
  "D2  - - - - - -    - ~D1  - - - ~D2  - .   .",
  "D2  - - - - - ~C2  - -    - - - ~D2  - ~F2 -",
  "Bb1 - - - - - -    - ~Bb2 - - - ~Bb1 - ~A1 -",
  "A1  - - - - - -    - ~A2  - - - ~C2  - -   -",
];
// The last bar of Drop 1: one stab thrown into the echo as the tape stops
const STABS_A_END = [...STABS_A.slice(0, 7), "Am . . Am . . Am . Am* - - - . . . ."];

// Drop 2: a new bass line that leans on E flat (the dark flat second),
// with the same hook re-harmonised over it
const STABS_B = [
  "Dm  . . Dm  . . Dm  . . . Dm  - . . .   .",
  ".   . . .   . . Eb  . . Eb  . . Dm - -   .",
  "Eb  . . Eb  . . Eb  . . . Eb  - . . .   .",
  ".   . . .   . . Cm  . . Cm  . . Dm - -   .",
  "Dm  . . Dm  . . Dm  . . . Dm  - . . .   .",
  ".   . . .   . . Gm  . . Gm  . . Dm - -   .",
  "Bbm . . Bbm . . Bbm . . . Bbm - . . .   .",
  "Am  . . Am  . . .   . Cm . . . Eb* - - .",
];
const SUB_B = [
  "D2  - - - - - -    - - - D1  - ~D2  - -   -",
  "F2  - - - - - ~Eb2 - - - -   - ~D2  - -   -",
  "Eb2 - - - - - -    - - - Eb1 - ~Bb1 - -   -",
  "C2  - - - - - -    - - - -   - ~D2  - -   -",
  "D2  - - - - - -    - - - D1  - ~D2  - -   -",
  "F2  - - - - - ~G2  - - - -   - ~F2  - ~D2 -",
  "Bb1 - - - - - -    - - - Bb2 - ~Bb1 - -   -",
  "A1  - - - - - -    - ~C2 - - - ~Eb2 - ~D2 -",
];
const STABS_B2 = [
  "Dm  . . Dm  . . Dm  . . Dm  . . Dm  . Dm  .",
  ".   . Dm .  . . Eb  . . Eb  . . Dm  - Dm  .",
  "Eb  . . Eb  . . Eb  . . Eb  . . Eb  . Eb  .",
  ".   . Cm .  . . Cm  . . Cm  . . Dm  - Dm* -",
  "Dm  . . Dm  . . Dm  . . Dm  . . Dm  . Dm  .",
  ".   . Dm .  . . Gm  . . Gm  . . Dm  - Dm  .",
  "Bbm . . Bbm . . Bbm . . Bbm . . Bbm . Bbm .",
  "Am  . . Am  . . Am  . Cm  . . Cm  Eb* - - .",
];
const STABS_B_THROWS = [
  ". . . . . . . . . . Dm*  - . . . .",
  REST,
  ". . . . . . . . . . Eb*  - . . . .",
  REST,
  ". . . . . . . . . . Dm*  - . . . .",
  REST,
  ". . . . . . . . . . Bbm* - . . . .",
  ". . . . . . . . Cm  . . . Eb* - - .",
];
// The half-time switch: long notes that dive and climb
const SUB_B2 = [
  "D2  - - - - - - - -   - - - -   - -   -",
  "-   - - - - - - - ~D1 - - - -   - -   -",
  "Eb2 - - - - - - - -   - - - -   - -   -",
  "-   - - - - - - - ~C2 - - - ~D2 - ~F2 -",
  REST, REST, REST, REST,
];

// Sub under the pad: long notes on the chord roots, sliding between them
const SUB_PAD = [
  "~D2  - - - - - - - -    - - - -    - - -",
  "-    - - - - - - - -    - - - ~C2  - - -",
  "~Bb1 - - - - - - - -    - - - -    - - -",
  "-    - - - - - - - -    - - - ~A1  - - -",
  "~G1  - - - - - - - -    - - - -    - - -",
  "-    - - - - - - - ~Bb1 - - - ~A1  - - -",
  "A1   - - - - - - - -    - - - -    - - -",
  "-    - - - - - - - -    - - - ~C#2 - - -",
];
// Stabs that fit the pad: the hook on Dm, Dm (over Bb) and Gm, echoing away
const STABS_INTRO = [
  "Dm . . Dm . . Dm . . . Dm* - . . . .",
  REST,
  "Dm . . Dm . . Dm . . . Dm* - . . . .",
  REST,
  "Gm . . Gm . . Gm . . . Gm* - . . . .",
  REST,
  REST,
  ". . . . . . . . . . . . A* - - -",
];
const STABS_TEASE = [". . . . . . . . Dm* - . . . . . .", REST, REST, REST, REST, REST, REST, REST];
const STABS_FINAL = ["Dm* - - - . . . . . . . . . . . .", REST, REST, REST, REST, REST, REST, REST];
// Breakdown: single stabs thrown into the echo, then the hook in half time
const STABS_DUB = [
  REST,
  ". . . . . . . . Dm* - . . . . . .",
  REST,
  ". . . . . . . . . . Dm* - . . . .",
  REST,
  ". . . . . . . . Gm* - . . . . . .",
  REST,
  ". . . . . . . . . . . . A* - - -",
];
const STABS_HALF = [
  "Dm . . . .   . Dm . . . . . Dm . . .",
  ".  . . . Dm* - -  . . . . . .  . . .",
  "Dm . . . .   . Dm . . . . . Dm . . .",
  ".  . . . Dm* - -  . . . . . .  . . .",
  "Gm . . . .   . Gm . . . . . Gm . . .",
  ".  . . . Gm* - -  . . . . . .  . . .",
  REST,
  ".  . . . .   . .  . A . . . A* - - -",
];

// Build: a pedal on D that dives, then pumps on the beat
const SUB_BUILD = [
  "D2 - - - - - - - -   - - - -   - -   -",
  "-  - - - - - - - -   - - - ~D1 - -   -",
  "D2 - - - - - - - -   - - - -   - -   -",
  "-  - - - - - - - ~C2 - - - ~D2 - -   -",
  "D2 - - - - - - - -   - - - -   - -   -",
  "-  - - - - - - - -   - - - ~D1 - -   -",
  "D2 - - - - - - - -   - - - -   - -   -",
  "-  - - - - - - - ~C2 - - - ~D2 - ~F2 -",
];
const PUMP = "D2 - - . D2 - - . D2 - - . D2 - - .";
const SUB_PUMP = [PUMP, PUMP, PUMP, PUMP, PUMP, PUMP, REST, REST];
const STABS_BUILD_A = [
  REST, REST, REST, REST,
  "Dm . . Dm . . Dm . . . Dm - . . . .",
  ". . . . . . Cm . . Cm . . Dm - - .",
  "Dm . . Dm . . Dm . . . Dm - . . . .",
  ". . . . . . Cm . . Cm . . Dm - Dm .",
];
const STABS_BUILD_B = [
  "Dm . . Dm . . Dm . . . Dm . . . . .",
  ". . . . . . Cm . . Cm . . Dm - - .",
  "Dm . . Dm . . Dm . . . Dm . . . . .",
  ". . . . . . Cm . . Cm . . Dm - - .",
  "Dm . . Dm . . Dm . . Dm . . Dm . Dm .",
  "Dm . Dm . Dm . Dm . Dm . Dm . Dm . Dm .",
  REST,
  ". . . . . . . . . . . . Dm* - - -", // rings out through the breath
];
const SUB_FINAL = [
  "D2 - - - - - - - - - - - - - - -",
  "-  - - - - - - - - - - - - - - -",
  "-  - - - - - - - - - - - - - - -",
  "-  - - - - - - - - - - - . . . .",
  REST, REST, REST, REST,
];

// ── One-off events ───────────────────────────────────────────
// Dub sirens: [bar, step, kind]. wail = quick swoops up, warble = two
// tones, fall = a slow dive, whoop = one swoop, rise = a long climb.
const SIRENS = new Map(
  [
    [0, 8, "wail"], [6, 8, "fall"], [12, 0, "warble"], [20, 0, "wail"], [26, 8, "whoop"], [30, 0, "rise"],
    [40, 0, "wail"], [52, 8, "whoop"], [64, 0, "warble"], [68, 0, "wail"], [76, 8, "whoop"],
    [80, 8, "fall"], [88, 0, "wail"], [100, 0, "warble"], [106, 8, "whoop"], [126, 0, "rise"],
    [136, 0, "wail"], [144, 0, "warble"], [150, 8, "whoop"], [160, 0, "wail"], [168, 0, "warble"],
    [180, 0, "wail"], [188, 8, "fall"], [200, 8, "fall"],
  ].map(([bar, step, kind]) => [bar * 16 + step, kind]),
);
const CRASHES = { 32: 0.8, 48: 0.6, 64: 0.5, 72: 0.8, 96: 0.4, 112: 0.45, 128: 0.8, 144: 0.7, 160: 0.8, 176: 0.8 };
const BOOMS = new Set([32, 128]); // a pitched-down boom under the first beat of each drop
const RISERS = [[28, 31.75], [111, 112], [116, 127.75]]; // [from bar, to bar]
const DRIPS = ["E6", "G6", "B5", "D6", "A6", "F#6"]; // water dripping off the bricks

// ── Automation ───────────────────────────────────────────────
// [bar, value] points; the conductor reads these on every 16th note.
// Repeating a bar makes an instant jump.

// The wall: the drum kit's lowpass. Closed outside (intro and outro),
// open inside, muffled in the breakdown, and again at the start of the build.
const DRUM_CUTOFF = automation(
  [
    [0, 240], [15, 240], [24, 1300], [30, 4500], [31.75, 9000], [32, 16000],
    [79.5, 16000], [80, 1400], [92, 2000], [96, 2400], [97, 7000], [111.94, 9000],
    [112, 2000], [119, 12000], [120, 16000],
    [176, 16000], [180, 6000], [184, 1600], [190, 450], [196, 240],
  ],
  { exponential: true },
);
// The snare noise's lowpass: darker through the Build's rolls
const SNARE_TONE = automation([[0, 5000], [111.9, 5000], [112, 3500], [127.9, 3500], [128, 5000]], { exponential: true });
const PAD_LEVEL = automation([
  [0, 0.85], [26, 0.85], [31.75, 0], [64, 0], [65, 0.5], [71, 0.5], [72, 0],
  [80, 0], [80, 1.3], [108, 1.3], [112, 0.7], [120, 0.35], [124, 0],
  [184, 0], [186, 0.8], [204, 0.9],
]);
const PAD_CUTOFF = automation(
  [
    [0, 450], [16, 700], [30, 1400], [32, 1400], [64, 800], [72, 800],
    [80, 500], [96, 1200], [111, 1800], [112, 1400], [124, 3000], [184, 600], [204, 320],
  ],
  { exponential: true },
);
// Stabs: dry level, echo send, and how bright each stab's filter opens
const STAB_DRY = automation([
  [0, 0.3], [16, 0.35], [28, 0.6], [32, 1], [56, 1], [56, 0], [60, 0], [60, 1],
  [80, 1], [80, 0.55], [112, 0.55], [120, 0.85], [128, 1], [176, 1], [184, 0.35], [204, 0.3],
]);
const STAB_ECHO = automation([
  [0, 0.75], [24, 0.5], [32, 0.1], [56, 0.1], [56, 0.85], [60, 0.85], [60, 0.1],
  [80, 0.6], [112, 0.4], [128, 0.1], [176, 0.1], [184, 0.65], [204, 0.75],
]);
const STAB_PEAK = automation(
  [
    [0, 650], [16, 800], [30, 2200], [32, 3200], [80, 3200], [80, 1500],
    [112, 900], [127, 3000], [128, 3400], [176, 3400], [184, 1400], [204, 700],
  ],
  { exponential: true },
);
// The sub: full in the drops, pulled well back in the breakdown for contrast
const SUB_LEVEL = automation([
  [0, 0.34], [8, 0.45], [24, 0.45], [32, 1], [80, 1], [80, 0.38], [95, 0.38], [97, 0.48], [111, 0.5],
  [112, 0.6], [127, 0.75], [128, 0.95], [176, 0.95], [176, 0.9], [184, 0.75], [196, 0.6],
]);
// The reese's filter: opens up through Drop 2
const REESE_CUTOFF = automation(
  [[128, 1200], [144, 1200], [146, 2200], [152, 2200], [156, 1500], [160, 1800], [172, 2600], [176, 2600]],
  { exponential: true },
);
const ECHO_FEEDBACK = automation([
  [0, 0.58], [30, 0.58], [32, 0.45], [64, 0.45], [64, 0.58], [72, 0.45], [79, 0.5], [80, 0.62],
  [111, 0.62], [112, 0.5], [128, 0.45], [176, 0.45], [184, 0.58], [204, 0.66],
]);
// Echo time as a multiple of a dotted 8th. Moving it while echoes ring
// bends their pitch, like grabbing the knob on a tape echo.
const ECHO_BEND = automation([[0, 1], [79.5, 1], [80.5, 1.6], [82, 1], [91.5, 1], [92, 0.8], [92.75, 1], [199, 1], [203.5, 1.5]]);
const RAIN_LEVEL = automation([
  [0, 0.9], [28, 0.9], [32, 0.15], [79, 0.15], [81, 0.8], [110, 0.8], [114, 0.2],
  [128, 0.12], [176, 0.12], [190, 0.9], [204, 0.9],
]);
// A train crossing the junction overhead (low rumble)
const RUMBLE_LEVEL = automation([[0, 0], [3, 0], [6, 1.4], [8, 1], [11, 0], [191, 0], [194, 1.8], [196, 1.8], [199, 0.2], [200, 0]]);
// Thins the whole mix out just before each drop
const MIX_HIGHPASS = automation(
  [[0, 18], [28, 18], [31.75, 150], [32, 18], [124, 18], [127.75, 280], [128, 18]],
  { exponential: true },
);
const OUT_LEVEL = automation([[0, 1], [198, 1], [204, 0.03]], { exponential: true });

// ── Little helpers ───────────────────────────────────────────
// A repeatable "random" number in [0, 1) for each (bar, step, salt)
function hash(bar, step, salt = 0) {
  let h = Math.imul(bar + 1, 73856093) ^ Math.imul(step + 1, 19349663) ^ Math.imul(salt + 1, 83492791);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
const choose = (list, bar, step, salt) => list[Math.floor(hash(bar, step, salt) * list.length)];

// An 8-bar line is joined into one long line, so "-" holds across bar lines
const joined = new Map();
const lineOf = (lines) => joined.get(lines) ?? joined.set(lines, lines.join(" ")).get(lines);
const phraseStep = (lines, bar, step) => (bar % lines.length) * 16 + step;
const noteIn = (lines, bar, step) => lineAt(lineOf(lines), phraseStep(lines, bar, step));

// The note sounding on this step (started now or earlier), if any
function heldNote(lines, bar, step) {
  const line = lineOf(lines);
  const pos = phraseStep(lines, bar, step);
  for (let k = pos; k >= 0; k--) {
    const n = lineAt(line, k);
    if (n) return k + n.length > pos ? n : null;
  }
  return null;
}

// ── The break engine ─────────────────────────────────────────
// Which slice plays on a beat: the order changes every two bars
function sliceFor(style, bar, beat) {
  if (bar % 8 === 0 && beat === 0) return 0; // every 8-bar phrase starts on the real "one"
  const pair = Math.floor(bar / 2);
  const order = hash(pair, 0, 1) < style.edits ? ORDERS[1 + Math.floor(hash(pair, 0, 2) * (ORDERS.length - 1))] : ORDERS[0];
  return order[(bar % 2) * 4 + beat];
}

// How a beat is edited: fills at the ends of phrases, otherwise now and then
function modeFor(style, bar, beat) {
  if (bar % 8 === 0 && beat === 0) return "play";
  if (style.fills) {
    if (bar % 8 === 7 && beat === 3) return choose(["roll64", "drill", "roll"], bar, beat, 3);
    if (bar % 8 === 7 && beat === 2) return choose(["stutter", "half", "roll", "stutter8"], bar, beat, 4);
    if (bar % 4 === 3 && beat === 3) return choose(style.hard ? ["roll", "stutter", "drill", "roll64"] : ["roll", "stutter", "stutter8"], bar, beat, 5);
  }
  if (style.holes && beat === 2 && hash(bar, beat, 9) < 0.4) return "gap";
  if (hash(bar, beat, 6) < style.edits * 0.4) {
    const pool = beat === 0 ? EDITS_DOWNBEAT : style.hard ? EDITS_HARD : style.edits >= 0.3 ? EDITS_MEDIUM : EDITS_GENTLE;
    return choose(pool, bar, beat, 7);
  }
  return "play";
}

// What the drums play on one 16th note: for each drum a list of
// [offset in 16ths (0 to under 1), velocity], so rolls stay inside the
// step and no drum is ever hit twice at the same moment.
function breakStep(style, bar, step) {
  const out = { kick: [], snare: [], hat: [], ride: [], thrown: false, pitch: 0 };
  const beat = Math.floor(step / 4);
  const i = step % 4;
  const vary = (salt) => 0.88 + 0.24 * hash(bar, step, salt); // humanize

  if (style.roll) {
    // The build's snare roll
    const r = style.roll;
    out.pitch = r.pitch;
    if (step >= (r.stopAt ?? 16)) return out;
    if (r.kick && i === 0) out.kick.push([0, 0.95]);
    if (step % r.every === 0) {
      for (let n = 0; n < r.per; n++) out.snare.push([n / r.per, r.from + ((r.to - r.from) * (step * r.per + n)) / (16 * r.per)]);
    }
    if (i % 2 === 0) out.hat.push([0, 0.3, false]);
    return out;
  }

  if (step >= (style.stopAt ?? 16)) {
    // The drums stop; optionally with one last hit thrown into the echo
    if (style.lastHit && step === style.stopAt) {
      out.kick.push([0, 1]);
      out.snare.push([0, 1]);
      out.thrown = true;
    }
    return out;
  }

  // Play one 16th of the source break, now (plus an offset)
  function tap(src, off = 0, gain = 1, hats = true) {
    const k = VEL[cell("kick", src)] ?? 0;
    const s = VEL[cell("snare", src)] ?? 0;
    const h = cell("hat", src);
    const r = VEL[cell("ride", src)] ?? 0;
    if (k) out.kick.push([off, Math.min(1, k * gain * vary(1))]);
    if (s) out.snare.push([off, Math.min(1, s * gain * vary(2))]);
    else if (!k && src % 2 === 1 && hash(bar, step, 3) < style.ghosts) {
      out.snare.push([off, 0.12 + 0.12 * hash(bar, step, 4)]); // an extra ghost note
    }
    if (hats && VEL[h]) out.hat.push([off, VEL[h] * gain * vary(5), h === "O"]);
    if (r) out.ride.push([off, r * gain * vary(6)]);
  }
  // A run of snare hits filling this 16th, getting louder across the beat
  function roll(count, from, to) {
    for (let n = 0; n < count; n++) out.snare.push([n / count, from + ((to - from) * (i * count + n)) / (4 * count - 1)]);
  }

  let mode;
  let base; // the source step the beat's slice starts on
  if (style.speed === "half") {
    // Half-time: the two-bar break stretched over four bars
    const n = (bar % 4) * 16 + step;
    base = Math.floor(((bar % 4) * 16 + beat * 4) / 2);
    if (style.fills && bar % 4 === 3 && beat === 3) {
      mode = choose(style.hard ? ["roll", "drill", "roll64"] : ["roll", "drill", "stutter"], bar, beat, 8);
    } else {
      if (n % 2 === 0) tap(n / 2, 0, 1, false);
      const h = cell("hat", (bar % 2) * 16 + step); // hats keep full speed
      if (style.hats !== false && VEL[h]) out.hat.push([0, VEL[h] * 0.8 * vary(5), h === "O"]);
      mode = "done";
    }
  } else {
    base = sliceFor(style, bar, beat) * 4;
    mode = modeFor(style, bar, beat);
  }

  switch (mode) {
    case "play": tap(base + i); break;
    case "reverse": tap(base + 3 - i); break;
    case "half": if (i % 2 === 0) tap(base + i / 2); break;
    case "stutter": tap(base, 0, [1, 0.7, 0.8, 0.9][i]); break;
    case "stutter8": tap(base + (i % 2)); break;
    case "kicks": if (i % 2 === 0) out.kick.push([0, 0.85]); break;
    case "roll":
      if (i === 0 && VEL[cell("kick", base)]) out.kick.push([0, 1]);
      roll(2, 0.3, 0.9);
      break;
    case "roll64":
      if (i < 2) tap(base + i);
      else roll(4, 0.25, 1);
      break;
    case "drill":
      if (i === 0) tap(base);
      else roll(3, 0.35, 0.95);
      break;
    default: break; // "gap", or already played ("done")
  }
  if (style.hats === false) out.hat.length = 0;

  // Fills at the ends of phrases go into the echo
  const fill = (bar % 4 === 3 && beat === 3) || (bar % 8 === 7 && beat === 2);
  out.thrown = Boolean(style.throws && fill && out.snare.length);
  return out;
}

// ── Arrangement: what plays in each bar ──────────────────────
// Everything is worked out from the section and the bar, so the song
// plays right wherever you start it.
function arrange(section, bar) {
  const b = section.bar; // bar within the section
  const p = {
    drums: null, // a STYLE (or a roll), or null for no drums
    bass: null, // 8-bar sub line
    reese: false, // the gritty layer doubles the sub (Drop 2 only)
    stabs: null, // 8-bar stab line
    pad: null, // "cycle", "drone" (Dm9, retriggered every 4 bars) or "final"
    tapeStop: false, // the sub dives two octaves from beat 3
    drips: 0, // chance of a water drip per 16th
    clacks: false, // train wheels over the junction
  };

  switch (section.type) {
    case "intro":
      // Outside the arch: the beat through the wall, which opens up from bar 16
      p.drums = b === 31 ? { ...STYLE.intro, stopAt: 12 } : b >= 16 ? STYLE.intro : STYLE.wall;
      p.pad = "cycle";
      p.bass = b >= 4 ? SUB_PAD : null;
      p.stabs = b >= 16 ? STABS_INTRO : b >= 8 ? STABS_TEASE : null;
      p.drips = b < 24 ? 0.05 : 0;
      break;

    case "drop1":
      if (b < 16) {
        p.drums = STYLE.drop1;
        p.bass = SUB_A;
        p.stabs = STABS_A;
      } else if (b < 32) {
        // Busier; bars 56-59 lose their hats while the stabs go to the echo
        p.drums = b >= 24 && b < 28 ? STYLE.bare : STYLE.drop1b;
        p.bass = SUB_A2;
        p.stabs = STABS_A2;
      } else if (b < 40) {
        // Dub-out: no stabs, a pad drone, holes in the beat
        p.drums = STYLE.dub;
        p.bass = SUB_A;
        p.pad = "drone";
      } else {
        // Everything back, then a tape stop on the last bar
        const last = b === section.bars - 1;
        p.drums = last ? { ...STYLE.drop1b, stopAt: 8, lastHit: true } : STYLE.drop1b;
        p.bass = SUB_A;
        p.stabs = last ? STABS_A_END : STABS_A;
        p.tapeStop = last;
      }
      break;

    case "breakdown":
      // Pad, sub and echoes; the break at half speed from bar 4
      p.pad = "cycle";
      p.bass = SUB_PAD;
      p.drips = 0.06;
      p.drums = b < 4 ? null : b < 16 ? STYLE.half : STYLE.halfDub;
      p.stabs = b < 16 ? STABS_DUB : STABS_HALF;
      break;

    case "build":
      p.pad = b < 12 ? "drone" : null;
      if (b < 8) {
        // The break at full speed, re-edited more and more
        p.drums = { ...STYLE.build, edits: 0.3 + 0.07 * b };
        p.bass = SUB_BUILD;
        p.stabs = STABS_BUILD_A;
      } else {
        p.drums = { roll: BUILD_ROLLS[b - 8] };
        p.bass = SUB_PUMP;
        p.stabs = STABS_BUILD_B;
      }
      break;

    case "drop2":
      p.reese = true;
      if (b < 16) {
        p.drums = STYLE.drop2;
        p.bass = SUB_B;
        p.stabs = STABS_B;
      } else if (b < 24) {
        p.drums = STYLE.drop2b;
        p.bass = SUB_B;
        p.stabs = STABS_B_THROWS;
      } else if (b < 28) {
        // The half-time switch
        p.drums = STYLE.halfHard;
        p.bass = SUB_B2;
        p.stabs = STABS_B_THROWS;
      } else if (b < 32) {
        p.drums = STYLE.drop2b;
        p.bass = SUB_B;
        p.stabs = STABS_B;
      } else {
        p.drums = STYLE.drop2max;
        p.bass = SUB_B;
        p.stabs = STABS_B2;
      }
      break;

    case "outro":
      if (b < 8) {
        // Walking out: Drop 1's groove while the wall closes in
        p.drums = STYLE.drop1;
        p.bass = SUB_A;
        p.stabs = STABS_A;
      } else if (b < 24) {
        // Back in the street: muffled thumps, pad, the stabs in the echo
        p.drums = b < 20 ? STYLE.wall : null;
        p.bass = SUB_PAD;
        p.stabs = b < 16 ? STABS_INTRO : STABS_TEASE;
        p.pad = "cycle";
        p.clacks = b >= 16 && b < 23;
        p.drips = p.clacks ? 0 : 0.05;
      } else {
        // The last chord rings out
        p.bass = SUB_FINAL;
        p.stabs = STABS_FINAL;
        p.pad = "final";
        p.drips = 0.04;
      }
      break;
  }
  return p;
}

// Should the pad start a chord on this bar? Returns [chord, length in bars].
function padChord(mode, section, bar, first) {
  if (mode === "cycle") {
    const k = bar % 8;
    const name = PAD_CYCLE[k];
    if (!first && k > 0 && PAD_CYCLE[k - 1] === name) return null;
    let n = 1;
    while (k + n < 8 && PAD_CYCLE[k + n] === name) n++;
    return [name, n];
  }
  if (mode === "drone") return first || bar % 4 === 0 ? ["Dm9", 4 - (bar % 4)] : null;
  if (mode === "final") return first || section.bar === 24 ? ["Dm9", section.bars - section.bar] : null;
  return null;
}

const transpose = (note, semitones) => Tone.Frequency(note).transpose(semitones).toFrequency();

export function createSong() {
  const { add, dispose } = collector();
  const gainTo = (destination, value) => add(new Tone.Gain(value).connect(destination));

  // ── Mixing desk ─────────────────────────────────────────────
  //   drums ─→ drumBus ─→ drumFilter (the wall) ─┐
  //   sub + reese ─→ bassBus (ducks on kicks) ───┤
  //   stabs, pad, siren, rain, effects ──────────┼→ out ─→ mixHighpass ─→ speakers
  //   echo and reverb returns ───────────────────┘
  const mixHighpass = add(new Tone.Filter({ type: "highpass", frequency: 18, rolloff: -24 }));
  mixHighpass.connect(Tone.getDestination());
  const out = add(new Tone.Gain(1).connect(mixHighpass));

  // One reverb: the brick arch
  const verbIn = add(new Tone.Gain(1));
  verbIn.chain(
    add(new Tone.Filter(250, "highpass")),
    add(new Tone.Reverb({ decay: 3.6, preDelay: 0.025, wet: 1 })),
    add(new Tone.Filter({ type: "lowpass", frequency: 5000, rolloff: -24 })),
    gainTo(out, 0.7),
  );

  // Tape echo: a dotted-8th delay whose repeats get darker and thinner
  // each time round, because the filters sit inside the feedback loop.
  const echoIn = add(new Tone.Gain(1));
  const echoDelay = add(new Tone.Delay({ delayTime: 0.27, maxDelay: 2 }));
  const echoTone = add(new Tone.Filter({ type: "lowpass", frequency: 2400 }));
  const echoFeedback = add(new Tone.Gain(0.5));
  echoIn.chain(echoDelay, add(new Tone.Filter({ type: "highpass", frequency: 350 })), echoTone, echoFeedback, echoDelay);
  echoTone.connect(gainTo(out, 0.65));
  echoTone.connect(gainTo(verbIn, 0.15));

  // A mixer channel: dry fader, echo send and reverb send
  function channel(dry, echo, verb) {
    const strip = { input: add(new Tone.Gain(1)), dry: gainTo(out, dry), echo: gainTo(echoIn, echo) };
    strip.input.fan(strip.dry, strip.echo, gainTo(verbIn, verb));
    return strip;
  }

  // ── Drums: each drum is its own synth ───────────────────────
  const drumBus = add(new Tone.Gain(1));
  const drumFilter = add(new Tone.Filter({ type: "lowpass", frequency: 240, rolloff: -24, Q: 0.7 }));
  drumBus.chain(drumFilter, out);
  drumFilter.connect(gainTo(verbIn, 0.08));

  // Punchy kick: starts five octaves up and drops fast, so it clicks then thumps
  const kickSynth = add(
    new Tone.MembraneSynth({
      pitchDecay: 0.03,
      octaves: 5,
      envelope: { attack: 0.001, decay: 0.26, sustain: 0, release: 0.05 },
      volume: -12,
    }).connect(drumBus),
  );

  // Snappy snare: a short pitched body plus a burst of noise. The snare
  // has an echo send that the conductor opens for thrown fills.
  const snareOut = add(new Tone.Gain(1).connect(drumBus));
  const snareEcho = gainTo(echoIn, 0);
  snareOut.connect(snareEcho);
  const snareBody = add(
    new Tone.MembraneSynth({
      pitchDecay: 0.012,
      octaves: 2,
      envelope: { attack: 0.001, decay: 0.11, sustain: 0, release: 0.04 },
      volume: -14,
    }).connect(snareOut),
  );
  const snareNoise = add(
    new Tone.NoiseSynth({
      noise: { type: "white" },
      envelope: { attack: 0.001, decay: 0.14, sustain: 0, release: 0.03 },
      volume: -14,
    }),
  );
  // The snare's tone follows SNARE_TONE: darker through the Build, where fast
  // rolls of white noise would otherwise fill the top end
  const snareTone = add(new Tone.Filter({ type: "lowpass", frequency: 5000, rolloff: -24 }));
  snareNoise.chain(add(new Tone.Filter(1500, "highpass")), snareTone, snareOut);

  // Hats and ride: filtered noise, kept quiet so the top end stays smooth
  const hatSynth = add(
    new Tone.NoiseSynth({ envelope: { attack: 0.001, decay: 0.028, sustain: 0, release: 0.03 }, volume: -33 }),
  );
  hatSynth.chain(add(new Tone.Filter(8000, "highpass")), drumBus);
  const rideSynth = add(
    new Tone.NoiseSynth({ envelope: { attack: 0.002, decay: 0.24, sustain: 0, release: 0.05 }, volume: -36 }),
  );
  rideSynth.chain(
    add(new Tone.Filter(3800, "highpass")),
    add(new Tone.Filter({ type: "lowpass", frequency: 6000, rolloff: -24 })),
    drumBus,
  );

  const crashSynth = add(
    new Tone.NoiseSynth({ envelope: { attack: 0.002, decay: 1.6, sustain: 0, release: 0.3 }, volume: -35 }),
  );
  crashSynth.chain(
    add(new Tone.Filter(3000, "highpass")),
    add(new Tone.Filter({ type: "lowpass", frequency: 6000, rolloff: -24 })),
    drumBus,
  );
  crashSynth.connect(gainTo(verbIn, 0.3));

  // ── Bass ────────────────────────────────────────────────────
  //   sub ─→ subLevel ─┐
  //   reese ─→ ... ────┴→ bassBus (ducks under every kick) ─→ out
  const bassBus = add(new Tone.Gain(1).connect(out));
  const subLevel = gainTo(bassBus, 0.6);

  // Dips just before a kick (deep) or a loud snare (shallower) and eases
  // back, so the drums never pile up on the bass. The conductor sorts and
  // merges each step's ducks first, so they're always scheduled in order.
  function duck(time, depth) {
    const g = bassBus.gain;
    g.cancelAndHoldAtTime(Math.max(0, time - 0.008));
    g.linearRampToValueAtTime(depth, time);
    g.linearRampToValueAtTime(depth, time + 0.035);
    g.linearRampToValueAtTime(1, time + 0.17);
  }

  // The dub sub: a pure sine with long notes that slide (portamento)
  const sub = add(
    new Tone.Synth({
      oscillator: { type: "sine" },
      envelope: { attack: 0.01, decay: 0.3, sustain: 0.92, release: 0.14 },
      volume: -10.5,
    }).connect(subLevel),
  );

  // The reese (Drop 2 only): two detuned saws an octave above the sub,
  // gently driven, then lowpassed so the grit stays in the mids
  const reeseTone = add(new Tone.Filter({ type: "lowpass", frequency: 1200, rolloff: -24 }));
  const reese = add(
    new Tone.MonoSynth({
      oscillator: { type: "fatsawtooth", count: 2, spread: 22 },
      filter: { type: "lowpass", rolloff: -24, Q: 1.2 }, // a -24 filter doubles the Q's peak, so keep it low
      envelope: { attack: 0.008, decay: 0.2, sustain: 0.9, release: 0.12 },
      filterEnvelope: { attack: 0.01, decay: 0.4, sustain: 0.5, release: 0.2, baseFrequency: 180, octaves: 2.5 },
      volume: -14,
    }),
  );
  reese.chain(
    add(new Tone.Distortion({ distortion: 0.3, oversample: "4x" })),
    reeseTone,
    add(new Tone.Filter(130, "highpass")),
    gainTo(bassBus, 0.55), // after the drive, so this really turns it down
  );

  // ── Stabs: short brassy minor chords with a snappy filter ──
  const stabFilter = add(new Tone.Filter({ type: "lowpass", frequency: 800, rolloff: -24, Q: 1.2 }));
  const stabSynth = add(
    new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: "fatsawtooth", count: 3, spread: 16 },
      envelope: { attack: 0.004, decay: 0.16, sustain: 0.2, release: 0.1 },
      volume: -17,
    }),
  );
  stabSynth.maxPolyphony = 20;
  const stabs = channel(0.3, 0.75, 0.2);
  stabSynth.chain(stabFilter, add(new Tone.Filter(180, "highpass")), stabs.input);

  // ── Pad: slow, dark detuned saws behind a lowpass ──────────
  const padFilter = add(new Tone.Filter({ type: "lowpass", frequency: 450, rolloff: -24 }));
  const padLevel = add(new Tone.Gain(0.85));
  const pad = add(
    new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: "fatsawtooth", count: 3, spread: 30 },
      envelope: { attack: 0.8, decay: 1.2, sustain: 0.75, release: 3 },
      volume: -19,
    }),
  );
  pad.maxPolyphony = 20;
  pad.chain(padFilter, padLevel, out);
  padLevel.connect(gainTo(verbIn, 0.5));

  // ── Dub siren: a square wave whose pitch swoops, into the echo ──
  const siren = add(
    new Tone.Synth({
      oscillator: { type: "square" },
      envelope: { attack: 0.03, decay: 0.01, sustain: 1, release: 0.25 },
      volume: -20,
    }),
  );
  siren.chain(add(new Tone.Filter({ type: "lowpass", frequency: 2200, rolloff: -24 })), channel(0.5, 0.7, 0.3).input);

  // ── Transition effects ──────────────────────────────────────
  // Riser: noise through a band-pass that sweeps up
  const riserFilter = add(new Tone.Filter({ type: "bandpass", frequency: 400, Q: 1.2 }));
  const riser = add(
    new Tone.NoiseSynth({ envelope: { attack: 0.4, decay: 0.01, sustain: 1, release: 0.08 }, volume: -38 }),
  );
  const riserTone = add(new Tone.Filter({ type: "lowpass", frequency: 4500, rolloff: -24 }));
  riser.chain(riserFilter, riserTone, out);
  riserTone.connect(gainTo(verbIn, 0.4));

  // Boom: a deep drum hit that drops in pitch, under the first beat of a drop
  const boom = add(
    new Tone.MembraneSynth({
      pitchDecay: 0.3,
      octaves: 3,
      envelope: { attack: 0.002, decay: 1.4, sustain: 0, release: 0.3 },
      volume: -19,
    }).connect(out),
  );

  // ── The street: rain, drips and a train ────────────────────
  // One noise source, started once, feeds the rain hiss and the train rumble.
  const rainLevel = gainTo(out, 0);
  const rumbleLevel = gainTo(out, 0);
  const noise = add(new Tone.Noise({ type: "pink", volume: -16 }));
  noise.chain(
    add(new Tone.Filter(2500, "highpass")),
    add(new Tone.Filter({ type: "lowpass", frequency: 4500, rolloff: -24 })),
    rainLevel,
  );
  noise.chain(add(new Tone.Filter({ type: "lowpass", frequency: 140, rolloff: -24 })), rumbleLevel);
  noise.start(0);

  // Drips off the bricks (high) and the clack of train wheels (low)
  const drip = add(
    new Tone.MembraneSynth({
      pitchDecay: 0.015,
      octaves: 1.5,
      envelope: { attack: 0.001, decay: 0.07, sustain: 0, release: 0.05 },
      volume: -28,
    }),
  );
  const dripTone = add(new Tone.Filter({ type: "lowpass", frequency: 5000, rolloff: -24 }));
  drip.connect(dripTone);
  dripTone.fan(gainTo(out, 0.6), gainTo(verbIn, 0.8));

  // ── Playing the instruments ─────────────────────────────────
  const kick = (time, velocity) => kickSynth.triggerAttackRelease("A1", 0.12, time, velocity);
  function snare(time, velocity, pitch = 0) {
    const ghost = velocity < 0.3;
    snareNoise.envelope.decay = ghost ? 0.05 : 0.1 + 0.06 * velocity;
    snareNoise.triggerAttackRelease(ghost ? 0.05 : 0.12, time, velocity);
    const note = pitch ? transpose("G3", pitch) : "G3";
    snareBody.triggerAttackRelease(note, 0.08, time, velocity * (ghost ? 0.5 : 0.9));
  }
  function hat(time, velocity, open) {
    hatSynth.envelope.decay = open ? 0.17 : 0.028;
    hatSynth.triggerAttackRelease(open ? 0.18 : 0.03, time, velocity);
  }
  const ride = (time, velocity) => rideSynth.triggerAttackRelease(0.25, time, velocity);

  function bassNote(token, length, time, withReese) {
    const slide = token.startsWith("~");
    const note = token.replace("~", "");
    const glide = slide ? steps(2) : 0;
    const duration = steps(length);
    // Undo any tape stop (it has finished sounding by the time a new note starts)
    sub.detune.cancelAndHoldAtTime(Math.max(0, time - 0.01));
    sub.detune.linearRampToValueAtTime(0, time);
    sub.portamento = glide;
    sub.triggerAttackRelease(note, duration, time, 0.9);
    if (withReese) {
      reese.portamento = glide;
      reese.triggerAttackRelease(transpose(note, 12), duration, time, 0.85);
    }
  }

  // The tape stop: the sub slows down and sinks two octaves
  function tapeStop(time, token) {
    const length = steps(6);
    sub.portamento = 0;
    sub.triggerAttackRelease(token.replace("~", ""), length, time, 0.9);
    sub.detune.cancelAndHoldAtTime(time);
    sub.detune.linearRampToValueAtTime(-2400, time + length);
  }

  // Each stab opens the filter fast and lets it fall back: the "bwap"
  function stab(time, name, length, velocity, peak) {
    const f = stabFilter.frequency;
    f.cancelAndHoldAtTime(time);
    f.exponentialRampToValueAtTime(peak, time + 0.006);
    f.exponentialRampToValueAtTime(Math.max(220, peak * 0.25), time + 0.22);
    stabSynth.triggerAttackRelease(STABS[name], Math.max(0.06, steps(length) * 0.8), time, velocity);
  }

  function sirenEvent(time, kind) {
    const f = siren.frequency;
    f.cancelAndHoldAtTime(time);
    if (kind === "wail") {
      // Eight quick swoops up: the classic dub siren
      const period = steps(2);
      siren.triggerAttack(440, time, 0.6);
      for (let k = 0; k < 8; k++) {
        const t = time + k * period;
        f.exponentialRampToValueAtTime(1180, t + period * 0.75);
        f.exponentialRampToValueAtTime(440, t + period);
      }
      siren.triggerRelease(time + 8 * period);
    } else if (kind === "warble") {
      // Two tones swapping every 16th, each change a quick glide
      siren.triggerAttack(620, time, 0.5);
      for (let k = 1; k < 16; k++) {
        const t = time + steps(k);
        f.linearRampToValueAtTime(k % 2 ? 620 : 930, t); // hold until here
        f.exponentialRampToValueAtTime(k % 2 ? 930 : 620, t + 0.015);
      }
      siren.triggerRelease(time + steps(16));
    } else if (kind === "fall") {
      siren.triggerAttack(1300, time, 0.55);
      f.exponentialRampToValueAtTime(140, time + steps(16));
      siren.triggerRelease(time + steps(15));
    } else if (kind === "whoop") {
      siren.triggerAttack(300, time, 0.6);
      f.exponentialRampToValueAtTime(1250, time + steps(5));
      siren.triggerRelease(time + steps(6));
    } else {
      // "rise": a long climb into a drop
      siren.triggerAttack(220, time, 0.5);
      f.exponentialRampToValueAtTime(1500, time + steps(28));
      siren.triggerRelease(time + steps(28));
    }
  }

  // ── Moving the faders ───────────────────────────────────────
  // Only sends a new value when it changes. On the very first step (after
  // a play or a jump) every fader snaps into place just before the music.
  const sent = new Map();
  let first = true;
  function setParam(param, value, time, glide) {
    if (Math.abs(sent.get(param) - value) < 1e-4) return;
    sent.set(param, value);
    if (first) param.rampTo(value, 0.005, Math.max(0, time - 0.04));
    else param.rampTo(value, glide, Math.max(0, time));
  }
  const level = (param, value, time) => setParam(param, value, time, 0.03);
  const sweep = (param, value, time) => setParam(param, value, time, steps(1));
  const send = (param, value, time) => setParam(param, value, time - 0.012, 0.012); // opens just before the hit

  // Arrangements are worked out once per bar
  const plans = new Map();
  const planFor = (section, bar) => plans.get(bar) ?? plans.set(bar, arrange(section, bar)).get(bar);
  let riserOn = false;

  // ── The conductor: runs on every 16th note ──────────────────
  add(
    everyStep(({ time, bar, step }) => {
      if (bar >= info.length) return;
      const section = sectionAt(info, bar);
      const position = bar + step / 16;
      const p = planFor(section, bar);

      // Follow the automation lanes
      const cutoff = DRUM_CUTOFF(position);
      sweep(drumFilter.frequency, cutoff, time);
      sweep(snareTone.frequency, SNARE_TONE(position), time);
      sweep(padFilter.frequency, PAD_CUTOFF(position), time);
      sweep(reeseTone.frequency, REESE_CUTOFF(position), time);
      sweep(mixHighpass.frequency, MIX_HIGHPASS(position), time);
      level(padLevel.gain, PAD_LEVEL(position), time);
      level(stabs.dry.gain, STAB_DRY(position), time);
      level(subLevel.gain, SUB_LEVEL(position), time);
      level(rainLevel.gain, RAIN_LEVEL(position), time);
      level(rumbleLevel.gain, RUMBLE_LEVEL(position), time);
      level(echoFeedback.gain, ECHO_FEEDBACK(position), time);
      level(out.gain, OUT_LEVEL(position), time);
      sweep(echoDelay.delayTime, Math.min(1.9, steps(3) * ECHO_BEND(position)), time);

      // Drums (hats and ride only when the wall lets them through)
      let snareThrown = false;
      if (p.drums) {
        const hits = breakStep(p.drums, bar, step);
        const bright = cutoff > 2500;
        const boomNow = step === 0 && BOOMS.has(bar); // don't stack a full kick on the boom
        const ducks = [];
        for (const [off, v] of hits.kick) {
          const t = time + steps(off);
          kick(t, off === 0 && boomNow ? v * 0.7 : v);
          ducks.push([t, 1 - 0.85 * Math.min(1, v)]);
        }
        for (const [off, v] of hits.snare) {
          const t = time + steps(off);
          snare(t, v, hits.pitch);
          if (v >= 0.6) ducks.push([t, 0.55]);
        }
        // Duck the bass in time order; hits at the same moment take the deepest dip
        ducks.sort((a, b) => a[0] - b[0]);
        ducks.forEach(([t, depth], k) => {
          const next = ducks[k + 1];
          if (next && next[0] - t < 0.005) next[1] = Math.min(next[1], depth);
          else duck(t, depth);
        });
        if (bright) {
          for (const [off, v, open] of hits.hat) hat(time + steps(off), v, open);
          for (const [off, v] of hits.ride) ride(time + steps(off), v);
        }
        snareThrown = hits.thrown;
      }

      // Sub (and reese)
      if (p.bass) {
        if (p.tapeStop && step >= 8) {
          if (step === 8) tapeStop(time, heldNote(p.bass, bar, step)?.note ?? "D2");
        } else {
          const n = noteIn(p.bass, bar, step);
          if (n) bassNote(n.note, n.length, time, p.reese);
        }
      }

      // Stabs
      let stabThrown = false;
      if (p.stabs) {
        const n = noteIn(p.stabs, bar, step);
        if (n) {
          const accent = step === 0 ? 1 : 0.82 + 0.12 * hash(bar, step, 20);
          stab(time, n.note.replace("*", ""), n.length, accent, STAB_PEAK(position));
        }
        stabThrown = Boolean(heldNote(p.stabs, bar, step)?.note.endsWith("*"));
      }

      // Pad
      if (p.pad && step === 0) {
        const chord = padChord(p.pad, section, bar, first);
        if (chord) {
          const [name, bars] = chord;
          const length = p.pad === "final" ? steps(bars * 16 - 8) : steps(bars * 16);
          pad.triggerAttackRelease(PAD[name], length, time, 0.6);
        }
      }

      // One-off events
      const sirenKind = SIRENS.get(bar * 16 + step);
      if (sirenKind) sirenEvent(time, sirenKind);
      if (step === 0 && CRASHES[bar]) crashSynth.triggerAttackRelease(1.6, time, CRASHES[bar]);
      if (step === 0 && BOOMS.has(bar)) boom.triggerAttackRelease("D1", 1, time);

      // Riser: on through each riser region, sweeping up and getting louder
      const region = RISERS.find(([from, to]) => position >= from && position < to);
      if (region) {
        const progress = (position - region[0]) / (region[1] - region[0]);
        if (!riserOn) {
          riser.triggerAttack(time);
          riserOn = true;
        }
        riserFilter.frequency.rampTo(400 * 2 ** (progress * 3.3), steps(1), time); // up to about 4 kHz
        riser.volume.rampTo(-38 + 20 * progress, steps(1), time);
      } else if (riserOn) {
        riser.triggerRelease(time);
        riserOn = false;
      }

      // The street: drips, and the train's wheels ("da-dum") as it passes
      if (p.clacks && (step === 0 || step === 3)) {
        drip.triggerAttackRelease("A2", 0.05, time, 0.25 + 0.3 * Math.min(1, RUMBLE_LEVEL(position)));
      } else if (p.drips && hash(bar, step, 40) < p.drips) {
        drip.triggerAttackRelease(choose(DRIPS, bar, step, 41), 0.05, time, 0.3 + 0.4 * hash(bar, step, 42));
      }

      // The dub mix: open the echo sends for thrown hits
      send(snareEcho.gain, snareThrown ? 0.85 : 0, time);
      send(stabs.echo.gain, stabThrown ? 1 : STAB_ECHO(position), time);

      first = false;
    }),
  );

  return dispose;
}
