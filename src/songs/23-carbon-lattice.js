// ─────────────────────────────────────────────────────────────
//  Carbon Lattice: neurofunk drum & bass in F minor, 172 bpm.
//
//  A precision machine: cold and technical, but funky. The star is a
//  "neuro" reese bass: two detuned saws, driven hard, then pushed
//  through a pair of moving formant filters so that every note says
//  something ("wow", "yeah", "aow", a gargling roll, a dive). Short
//  robot stabs answer it, phrase by phrase, over tight two-step drums
//  with shuffled hats and ghost snares. A clean sine sub sits
//  underneath, ducked under the kick. Cold FM bells play the "lattice"
//  motif (a 3+3+3+3+2+2 rhythm) and a dark pad holds the chords in the
//  quiet parts.
//
//  Form (bars):
//     0  Intro       pad, bells and sub; muffled two-step drums at bar 8;
//                    at 16 the reese rumbles behind a wall and a robot
//                    says hello
//    24  Build       snare roll, noise riser, the reese walks up the chords
//    32  Drop 1      call (reese) and response (robot stabs): the main riff,
//                    a rolling riff at 48 (the bells join at 56), the main
//                    riff "saying other words" at 64, a climax at 72, then
//                    the machine powers down
//    80  Breakdown   pad and bells; a muffled half-time beat from bar 88, a
//                    low bell counter-line from 96, robot whispers from 104
//   112  Build 2     the robot counts up into the drop
//   120  Drop 2      new riffs: a 3-3-2 machine walk, then the robot leads
//                    and the reese answers
//   152  Switch Up   the drums switch: half-time gargles, a broken beat,
//                    the main riff back under the bells, a last climax
//   184  Outro       the groove sinks, pad and bells return, F minor rings out
//
//  Like Gravity Well, one conductor function runs on every 16th note
//  (at the bottom) and works everything out from (bar, step, section),
//  so you can jump to any section and it plays right. Slow changes are
//  drawn as automation lanes.
// ─────────────────────────────────────────────────────────────
import * as Tone from "tone";
import { automation, collector, everyStep, hit, lineAt, sectionAt, steps } from "../lib/music.js";

export const info = {
  title: "Carbon Lattice",
  description:
    "Neurofunk drum & bass in F minor: a talking, mutating reese bass, robot stabs, tight two-step drums and cold FM bells.",
  style: "Neurofunk", // a short label for the song list
  bpm: 172,
  tags: ["dark", "bass-heavy", "dance", "opus-5-5-extra"],
  length: 216, // bars: 216 × 240 / 172 ≈ 5:01
  sections: [
    { name: "Intro", start: 0, type: "intro" },
    { name: "Build", start: 24, type: "build", kit: "two", lines: "one" },
    {
      name: "Drop 1", start: 32, type: "drop",
      // One entry per 8 bars:
      grooves: ["A", "A", "B", "B", "A", "C"], //  bass grooves (GROOVES)
      kits: ["two", "two", "busy", "busy", "two", "busy"], //  drum kits (KITS)
      hats: ["shuffle", "roll", "roll", "open", "shuffle", "roll"], //  hat patterns (HATS)
      voices: ["A", "A", "A", "B", "B", "A"], //  vowel sets: the same riff "says" other words
      bells: [null, "chirp", null, "motif", "chirp", "chirp"], //  what the FM bells do
      // Fills by bar (every other 8th bar gets a fill picked by hash)
      fills: { 15: "dropout", 31: "dropout", 47: "powerdown" },
    },
    { name: "Breakdown", start: 80, type: "breakdown" },
    { name: "Build 2", start: 112, type: "build", kit: "half", lines: "two" },
    {
      name: "Drop 2", start: 120, type: "drop",
      grooves: ["D", "D", "E", "E"],
      kits: ["two", "busy", "two", "busy"],
      hats: ["roll", "shuffle", "open", "roll"],
      voices: ["A", "B", "A", "B"],
      bells: [null, "chirp", "motif", "chirp"],
      fills: { 15: "dropout", 31: "rush" },
    },
    {
      name: "Switch Up", start: 152, type: "drop",
      grooves: ["F", "G", "A", "C"],
      kits: ["half", "broken", "broken", "busy"],
      hats: ["open", "shuffle", "roll", "roll"],
      voices: ["A", "B", "B", "A"],
      bells: ["chirp", null, "motif", "chirp"],
      fills: { 7: "tri", 15: "dropout", 31: "toms" },
    },
    { name: "Outro", start: 184, type: "outro" },
  ],
};

// ── Harmony (intro, builds, breakdown, outro) ─────────────────
// Two bars per chord. The drops stay on F and let the bass talk.
// The pad plays the voicing; the sub plays the root.
const CHORDS = [
  { name: "Fm(add9)", pad: ["F3", "Ab3", "C4", "G4"], root: "F1" },
  { name: "Dbmaj7", pad: ["Db3", "F3", "Ab3", "C4"], root: "Db2" },
  { name: "Gbmaj7", pad: ["Gb3", "Bb3", "Db4", "F4"], root: "Gb1" },
  { name: "C7(b9)", pad: ["E3", "G3", "Bb3", "Db4"], root: "C2" },
];
const chordAt = (bar) => CHORDS[Math.floor(bar / 2) % CHORDS.length];
// The sub drone under a chord. Where the reese teases the same note (Db2
// and C2 are in the sub's octave), the sub backs off so they don't stack.
const droneLevel = (chord) => (chord.root.endsWith("2") ? 0.32 : 0.5);

// Melody lines: one token per 16th, "-" holds, "." is silence, "|" marks beats.
const REST = ". . . . | . . . . | . . . . | . . . .";

// The lattice motif on the FM bells, one line per bar over the 8-bar
// chord cycle: a rising 3+3+3+3+2+2 figure, then a falling answer.
const MOTIF = [
  "C5  .   .   Ab4 | .   .   F5  .   | .   G5  .   .   | Ab5 .   C6  .  ", //  Fm
  "G5  -   -   -   | -   -   .   .   | Ab5 .   .   F5  | -   -   -   -  ",
  "C5  .   .   Ab4 | .   .   F5  .   | .   Ab5 .   .   | C6  .   Db6 .  ", //  Db
  "C6  -   -   -   | -   -   .   .   | Ab5 .   .   F5  | -   -   -   -  ",
  "Db5 .   .   Bb4 | .   .   F5  .   | .   Gb5 .   .   | Bb5 .   Db6 .  ", //  Gb
  "C6  -   -   -   | -   -   .   .   | Bb5 .   .   F5  | -   -   -   -  ",
  "E5  .   .   C5  | .   .   G5  .   | .   Bb5 .   .   | Db6 .   C6  .  ", //  C7(b9)
  "G5  -   -   -   | -   -   .   .   | E5  .   .   C5  | -   -   -   -  ",
];

// A slow, low counter-line for the second half of the breakdown
const COUNTER = [
  "Ab4 -   -   -   | -   -   -   -   | G4  -   -   -   | -   -   -   -  ",
  "F4  -   -   -   | -   -   -   -   | -   -   -   -   | .   .   .   .  ",
  "F4  -   -   -   | -   -   -   -   | Ab4 -   -   -   | -   -   -   -  ",
  "C5  -   -   -   | -   -   -   -   | -   -   -   -   | .   .   .   .  ",
  "Bb4 -   -   -   | -   -   -   -   | Db5 -   -   -   | -   -   -   -  ",
  "F5  -   -   -   | -   -   -   -   | -   -   -   -   | .   .   .   .  ",
  "E5  -   -   -   | -   -   -   -   | Db5 -   -   -   | -   -   -   -  ",
  "C5  -   -   -   | -   -   -   -   | -   -   -   -   | .   .   .   .  ",
];

// Short robot "beeps" on the bells, answering the bass in the drops
const CHIRPS = {
  answer: ". . . . | . . . . | . . . . | C6 . Ab5 F5", //  end of every 4th bar
  gap: ". . . . | . . . . | . . . . | F5 Ab5 C6 Ab5", //  fills a dropout
  down: ". . . . | . . . . | C6 . Ab5 . | F5 . C5 .", //  the power-down
};

// The bells' goodbye over the last F minor chord
const OUTRO_BELLS = [
  MOTIF[0],
  MOTIF[1],
  "F4  .   .   .   | .   .   C5  .   | .   .   .   .   | F5  -   -   -  ",
  REST,
  "Ab4 .   .   .   | .   .   C5  .   | .   .   .   .   | G5  -   -   -  ",
  REST,
  "F5  -   -   -   | -   -   -   -   | .   .   .   .   | .   .   .   .  ",
  REST,
];

// ── The bass ─────────────────────────────────────────────────
// Each token is a note plus a "shape", the word the note says:
//   w  "wow"   the vowel opens oo → ah and closes to oh
//   y  "yeah"  starts bright (ee) and falls open (ah)
//   o  "aow"   open, then closing to oo
//   i  "wee"   oo rising to ee
//   s  a short, punchy "uh"
//   r  a gargling roll: oo/ah alternating in 16th-note triplets
//   g  a growl: oh/ee alternating every 16th
//   d  a dive: the pitch falls an octave as the vowel closes
//   b  a bend: slides up into the note from three semitones below
// The reese (two detuned saws) calls; the robot stabs (FM, mid-bass)
// answer. The sub follows whichever is playing, in its own octave.
//
// A groove is four bars (call, answer, call, answer) played twice in an
// 8-bar phrase; on the second time its "turn" replaces the last bar.
const GROOVES = {
  // The main riff: the reese calls for a bar, the robot answers for a bar
  A: {
    reese: [
      "F2w -   -   -   | -   -   .   F2s | .   .   Ab2y -  | -   .   Gb2o -  ",
      "F2s .   .   .   | .   .   .   .   | .   .   .   .   | .   .   .   .  ",
      "F2w -   -   -   | -   -   .   Ab2s | .   .   C3y -   | -   .   E2d -  ",
      "F2s .   .   .   | .   .   .   .   | .   .   .   .   | Db2w -  -   -  ",
    ],
    stab: [
      REST,
      ".   .   F3y .   | .   F3y .   Ab3w | -   .   .   F3o | .   Eb3y .  .  ",
      REST,
      ".   .   C3y .   | .   C3y .   Eb3w | -   .   .   .   | .   .   .   .  ",
    ],
    turn: {
      reese: "F2s .   .   .   | .   .   .   .   | .   .   F2r -   | -   -   -   -  ",
      stab: ".   .   F3y .   | F3y .   F3y .   | Ab3i -  .   .   | .   .   .   .  ",
    },
  },

  // Rolling: the reese gargles for half a bar, the robot answers the other half
  B: {
    reese: [
      "F2r -   -   -   | -   -   -   .   | .   .   .   .   | .   .   .   .  ",
      "Ab2r -  -   -   | -   -   -   .   | .   .   .   .   | .   .   .   .  ",
      "F2r -   -   -   | -   -   -   .   | .   .   .   .   | .   .   .   .  ",
      "Gb2w -  -   -   | .   .   E2w -   | -   -   .   .   | F2g -   -   -  ",
    ],
    stab: [
      ".   .   .   .   | .   .   .   .   | F3y .   Ab3y .  | .   F3w -   .  ",
      ".   .   .   .   | .   .   .   .   | Eb3y .  C3y .   | .   Db3o -  .  ",
      ".   .   .   .   | .   .   .   .   | F3y .   Ab3y .  | .   C4i -   .  ",
      REST,
    ],
    turn: {
      reese: "Gb2w -  -   -   | .   .   E2s .   | E2s .   Db2d -  | -   -   -   -  ",
      stab: REST,
    },
  },

  // Climax: growls, stabs and dives, both voices busy
  C: {
    reese: [
      "F2g -   -   .   | F2s .   .   F2y | -   .   Ab2g -  | -   .   Gb2s .  ",
      "F2w -   -   -   | -   -   .   .   | .   .   E2r -   | -   -   -   -  ",
      "F2g -   -   .   | F2s .   .   F2y | -   .   C3g -   | -   .   Db3s .  ",
      "F2d -   -   -   | -   -   -   -   | .   .   .   .   | .   .   .   .  ",
    ],
    stab: [
      REST,
      ".   .   .   .   | .   .   F3y .   | Ab3y .  .   .   | .   .   .   .  ",
      REST,
      ".   .   .   .   | .   .   .   .   | F3y .   F3y .   | Ab3w -  C4i -  ",
    ],
    turn: {
      reese: "F2w -   -   -   | -   -   .   .   | F2s .   F2s .   | F2r -   -   -  ",
      stab: ".   .   .   .   | .   .   Ab3y .  | .   .   .   .   | .   .   .   .  ",
    },
  },

  // Drop 2: a 3-3-2 machine walk
  D: {
    reese: [
      "F2w -   -   F2s | -   -   Ab2w -  | .   .   F2s -   | .   .   E2y -  ",
      "F2r -   -   -   | -   -   -   -   | .   .   .   .   | .   .   .   .  ",
      "F2w -   -   F2s | -   -   C3w -   | .   .   Bb2s -  | .   .   Ab2y - ",
      "Gb2d -  -   -   | -   -   -   -   | .   .   .   .   | .   .   .   .  ",
    ],
    stab: [
      REST,
      ".   .   .   .   | .   .   .   .   | Ab3y .  F3y .   | .   Eb3w -  .  ",
      REST,
      ".   .   .   .   | .   .   .   .   | C3y .   Eb3y .  | F3y .   Ab3i - ",
    ],
    turn: {
      reese: "Gb2w -  -   Gb2s | -   -   E2w -   | .   .   E2s -   | E2g -   -   - ",
      stab: REST,
    },
  },

  // Drop 2: the roles swap, the robot leads and the reese answers
  E: {
    reese: [
      ".   .   .   .   | .   .   .   .   | .   .   .   .   | F2s .   Gb2b - ",
      "F2w -   -   -   | -   -   -   -   | Ab2r -  -   -   | Gb2s .   E2s . ",
      ".   .   .   .   | .   .   .   .   | .   .   .   .   | Db2s .   C2b -  ",
      "F2g -   -   -   | -   -   -   -   | E2w -   -   -   | -   -   -   -  ",
    ],
    stab: [
      "F3y .   .   F3y | .   .   F3w -   | .   .   Ab3o .  | .   .   .   .  ",
      REST,
      "Eb3y .  .   Eb3y | .   .   Db3w -  | .   .   C3o .   | .   .   .   . ",
      REST,
    ],
    turn: {
      reese: "F2g -   -   -   | -   -   -   -   | E2d -   -   -   | -   -   -   -  ",
      stab: REST,
    },
  },

  // Switch Up, half-time: long gargles and dives with room around them.
  // Fewer kicks duck these long notes, so the groove plays a little softer.
  F: {
    level: 0.82,
    reese: [
      "F2r -   -   -   | -   -   -   -   | -   -   -   -   | .   .   Ab2s . ",
      "Gb2r -  -   -   | -   -   -   -   | E2d -   -   -   | -   -   -   -  ",
      "F2r -   -   -   | -   -   -   -   | -   -   -   -   | .   .   C3s .  ",
      "Db2w -  -   -   | -   -   -   -   | C2b -   -   -   | -   -   -   -  ",
    ],
    stab: [
      ".   .   .   .   | .   .   .   .   | .   .   .   .   | F3y .   .   .  ",
      REST,
      ".   .   .   .   | .   .   .   .   | .   .   .   .   | Ab3y .  .   .  ",
      REST,
    ],
    turn: {
      reese: "Db2w -  -   -   | -   -   -   -   | E2r -   -   -   | -   -   -   -  ",
      stab: REST,
    },
  },

  // Switch Up, broken beat: staccato chatter between the two voices
  G: {
    reese: [
      "F2s .   F2s .   | .   F2w -   -   | .   Ab2s .   .  | Gb2y -   -   . ",
      "F2s .   .   .   | .   .   .   .   | .   .   .   .   | E2w -   -   -  ",
      "F2s .   F2s .   | .   F2w -   -   | .   C3s .   .   | Db3y -   -   . ",
      "F2s .   .   .   | .   .   .   .   | .   .   .   .   | Gb2d -   -   - ",
    ],
    stab: [
      REST,
      ".   .   F3y .   | Ab3y .  F3o .   | .   Eb3y .  F3w | .   .   .   .  ",
      REST,
      ".   .   Ab3y .  | F3y .   Eb3o .  | .   C3y .   Db3w | .   .   .   . ",
    ],
    turn: {
      reese: "F2s .   F2s .   | F2s .   F2s .   | E2r -   -   -   | -   -   -   -  ",
      stab: REST,
    },
  },
};

// The last bar of Drop 1: the whole machine winds down an octave
const POWERDOWN = "F2d -   -   -   | -   -   -   -   | -   -   -   -   | -   -   -   -  ";

// The reese teasing behind the wall in the intro (bars 16-23), and the
// robot saying hello. Both follow the chords.
const INTRO_REESE = [
  "F2w -   -   -   | -   -   -   -   | -   -   -   -   | -   -   .   .  ",
  REST,
  "Db2w -  -   -   | -   -   -   -   | -   -   -   -   | -   -   .   .  ",
  REST,
  "Gb2w -  -   -   | -   -   -   -   | -   -   -   -   | -   -   .   .  ",
  REST,
  "C2w -   -   -   | -   -   -   -   | -   -   -   -   | -   -   .   .  ",
  ".   .   .   .   | .   .   .   .   | C2s .   C2s .   | C2r -   -   -  ",
];
const INTRO_STAB = [
  REST,
  ".   .   .   .   | .   .   .   .   | F3y .   .   Ab3w | -   .   .   . ",
  REST,
  ".   .   .   .   | .   .   .   .   | F3y .   .   Db3w | -   .   .   . ",
  REST,
  ".   .   .   .   | .   .   .   .   | Bb3y .  .   Gb3w | -   .   .   . ",
  REST,
  ".   .   E3y .   | .   G3y .   .   | .   .   .   .   | .   .   .   .  ",
];

// The builds: the reese walks up the chords and gets busier; in Build 2
// the robot counts up (stabs climbing in 8ths, then 16ths).
const BUILD_REESE = [
  "F2w -   -   -   | -   -   -   -   | -   -   -   -   | -   -   .   .  ",
  ".   .   .   .   | .   .   .   .   | F2s .   .   F2s | .   .   F2y -  ",
  "Db2w -  -   -   | -   -   -   -   | -   -   -   -   | -   -   .   .  ",
  ".   .   .   .   | .   .   .   .   | Db2s .  .   Db2s | .   .   Db2y - ",
  "Gb2w -  -   -   | -   -   -   -   | Gb2s .  Gb2s .  | Gb2w -  -   -  ",
  "Gb2s .  Gb2s .  | Gb2s .  Gb2s .  | Gb2g -  -   -   | -   -   -   -  ",
  "C2s .   C2s .   | C2s .   C2s .   | C2s .   C2s .   | C2s .   C2s .  ",
  "C3g -   -   -   | -   -   -   -   | -   -   -   -   | .   .   .   .  ",
];
const BUILDS = {
  one: { reese: BUILD_REESE, stab: [] },
  two: {
    reese: [
      ...BUILD_REESE.slice(0, 6),
      "C3w -   -   -   | -   -   -   -   | -   -   -   -   | -   -   -   -  ",
      "C3r -   -   -   | -   -   -   -   | -   -   -   -   | .   .   .   .  ",
    ],
    stab: [
      REST, REST, REST, REST,
      ".   .   F3y .   | .   .   F3y .   | .   .   F3y .   | .   .   F3y .  ",
      ".   .   Gb3y .  | .   .   Gb3y .  | .   .   Gb3y .  | Gb3y .  Gb3y . ",
      "C3y .   C3y .   | C3y .   C3y .   | E3y .   E3y .   | E3y .   E3y .  ",
      "E3y E3y F3y F3y | F3y F3y G3y G3y | G3y G3y Ab3y Ab3y | .  .   .   . ",
    ],
  },
};

// ── Vowels ───────────────────────────────────────────────────
// The first two formants (Hz) of each vowel, pitched low for a big robot.
const VOWELS = {
  oo: [280, 720],
  oh: [430, 860],
  uh: [560, 1150],
  ah: [760, 1220],
  ae: [660, 1700],
  ee: [320, 2150],
};

// Each shape is a path through vowels: [vowel, when (0-1 of the note)].
// r and g alternate between two vowels every `every` 16ths instead.
const SHAPES = {
  w: [["oo", 0], ["ah", 0.4], ["oh", 1]],
  y: [["ee", 0], ["ah", 0.3], ["uh", 1]],
  o: [["ah", 0], ["oo", 1]],
  i: [["oo", 0], ["ee", 0.7], ["ae", 1]],
  s: [["uh", 0], ["oo", 1]],
  d: [["ah", 0], ["oo", 1]],
  b: [["oh", 0], ["ae", 0.5], ["oh", 1]],
  r: { roll: ["oo", "ah"], every: 2 / 3 },
  g: { roll: ["oh", "ee"], every: 1 },
};

// Vowel sets: set B swaps every vowel for another, so the same rhythm
// "says" different words. This is how the riffs mutate between phrases.
const VOWEL_SETS = {
  A: {},
  B: { oo: "ee", ee: "oo", ah: "ae", ae: "ah", oh: "uh", uh: "oh" },
};

// ── Drums ────────────────────────────────────────────────────
// Kick and snare: x = hit, o = soft. Two one-bar variations, alternating.
const KITS = {
  // Two-step: kick on 1 and the "and" of 3, snare on 2 and 4
  two: {
    kick: ["x... .... ..x. ....", "x... .... ..x. ...."],
    snare: [".... x... .... x...", ".... x... .... x..."],
    ghost: [".... ...o .o.. ....", "..o. ...o .o.. ..o."],
  },
  // Busier: an extra kick and more ghost notes
  busy: {
    kick: ["x... .... ..x. ....", "x... ...x ..x. ...."],
    snare: [".... x... .... x...", ".... x... .... x..o"],
    ghost: ["..o. ...o .o.o ...o", ".o.. .o.o ..o. .o.."],
  },
  // Half-time: the snare only on beat 3
  half: {
    kick: ["x... .... .... ..x.", "x... .... ..x. ...."],
    snare: [".... .... x... ....", ".... .... x... ...."],
    ghost: [".... .o.. .... .o..", "..o. .... .... o.o."],
  },
  // The switch-up: kicks pushed off the grid, a snare that stumbles
  broken: {
    kick: ["x... ...x ..x. ....", "x.x. .... ..x. .x.."],
    snare: [".... x... .... x...", ".... x... ...o x..."],
    ghost: ["..o. .o.. .o.. .o.o", ".... ..o. o... ..o."],
  },
};

// Hats: X loud, x normal, o soft, g ghost, O open. Odd 16ths are pushed
// late by SHUFFLE (in 16ths), which is where the funk comes from.
const HATS = {
  eighth: "x.o. x.o. x.o. x.o.",
  shuffle: "xgxo xgxo xgxo xgog",
  roll: "xgog xgog xgog xgox",
  open: "x.O. x.O. x.O. xgOg",
};
const LEVELS = { X: 1, x: 0.8, o: 0.5, g: 0.3, O: 0.65 };
const SHUFFLE = 0.17;

// Fills take over the end of a bar, from step `from` on.
const FILLS = {
  roll: { from: 12, snare: ".... .... .... oxxX" },
  rush: { from: 8, kick: ".... .... x... ....", snare: ".... .... gogo xoxX" },
  toms: { from: 8, kick: ".... .... x... ....", toms: ".... .... x.xx .xxX" },
  tri: { from: 12, triplet: true }, //  six snares across the last beat
  dropout: { from: 12, silent: true, chirp: "gap" }, //  everything stops, the robot beeps
  powerdown: { from: 8, silent: true, chirp: "down" }, //  the end of Drop 1
};
const RANDOM_FILLS = ["roll", "rush", "toms", "tri"];

// ── Automation ───────────────────────────────────────────────
// [bar, value] points; the conductor reads these on every 16th note.
// Repeating a bar makes a jump.

// Drums: muffled in the intro and breakdown, opening through each build
const DRUM_CUTOFF = automation(
  [
    [0, 500], [8, 600], [16, 1500], [23.75, 4000], [24, 4000], [31.75, 10000], [32, 18000],
    [80, 18000], [80, 900], [88, 1200], [96, 2500], [104, 5000], [111.75, 9000],
    [112, 8000], [119.75, 10000], [120, 18000],
    [184, 18000], [192, 1800], [200, 700], [216, 500],
  ],
  { exponential: true },
);

// The whole bass bus: the reese hides behind a wall in the intro and
// the breakdown, and opens through each build (the sub is never touched)
const BASS_CUTOFF = automation(
  [
    [0, 450], [16, 450], [23.75, 700], [24, 650], [31.75, 3500], [32, 18000],
    [80, 18000], [80, 1000], [111, 1000], [112, 650], [119.75, 3500], [120, 18000],
    [184, 18000], [192, 600], [216, 300],
  ],
  { exponential: true },
);

// How bright the reese and stabs "speak": scales every formant.
// It drifts phrase by phrase, so the bass keeps mutating.
const NEURO_TONE = automation(
  [
    [0, 0.6], [16, 0.6], [24, 0.65], [31.75, 1.05], [32, 0.85], [48, 1], [64, 1.1], [72, 1.25],
    [80, 1.2], [80, 0.7], [112, 0.7], [119.75, 1.1], [120, 0.95], [136, 1.1], [152, 0.9],
    [168, 1.05], [176, 1.3], [184, 1.1], [192, 0.7], [216, 0.6],
  ],
  { exponential: true },
);

// Pad: dark, opening through each build; silent in the drops
const PAD_CUTOFF = automation(
  [
    [0, 450], [8, 700], [16, 1000], [24, 1100], [31.75, 3500], [32, 600],
    [80, 600], [88, 900], [96, 1300], [104, 1600], [112, 1600], [119.75, 4000], [120, 600],
    [184, 600], [192, 1000], [200, 1300], [216, 450],
  ],
  { exponential: true },
);
const PAD_LEVEL = automation([
  [0, 1], [31.75, 1], [32, 0], [80, 0], [80, 1], [119.75, 1], [120, 0], [192, 0], [192, 1],
]);

// Bells: full in the quiet parts, a little lower in the drops (just beeps)
const BELL_LEVEL = automation([
  [0, 1], [24, 1], [30, 0.35], [31.75, 0], [32, 0.8], [80, 0.8], [80, 1],
  [112, 1], [116, 0.4], [119, 0], [120, 0.8], [184, 0.8], [184, 1],
]);

// Thins the whole mix out at the end of each build, so the drop lands
const MIX_HIGHPASS = automation(
  [[28, 20], [31.75, 240], [32, 20], [115, 20], [119.75, 240], [120, 20]],
  { exponential: true },
);

// Drum level: up in the drops so they land, down in the builds
const DRUM_LEVEL = automation([
  [0, 1], [24, 1], [24, 0.88], [32, 0.88], [32, 1.12], [80, 1.12], [80, 1],
  [112, 1], [112, 0.88], [120, 0.88], [120, 1.12], [184, 1.12], [184, 0.95],
]);

const FADE_OUT = automation([[206, 1], [216, 0.04]], { exponential: true });

// Noise sweeps (in bars): risers before drops, downlifters after them.
// They stay under 4.5 kHz (and pass a steep lowpass there): white noise
// any higher sounds scratchy.
const SWEEPS = [
  { from: 22, to: 31.75, f0: 300, f1: 4500, v0: -46, v1: -21 }, //  into Drop 1
  { from: 80, to: 83, f0: 4500, f1: 250, v0: -24, v1: -46 }, //  into the breakdown
  { from: 110, to: 119.75, f0: 280, f1: 4500, v0: -46, v1: -22 }, //  into Drop 2
  { from: 150, to: 152, f0: 600, f1: 4200, v0: -40, v1: -26 }, //  into the switch-up
  { from: 184, to: 187, f0: 4500, f1: 250, v0: -28, v1: -46 }, //  into the outro
];

// ── Small helpers ────────────────────────────────────────────

// Deterministic "random" number in [0, 1) for (a, b, c):
// the same bar always plays the same way.
function hash(a, b = 0, c = 0) {
  let h = Math.imul(a + 0x3c6e, 0x85ebca6b) ^ Math.imul(b + 0x1b87, 0xc2b2ae35) ^ Math.imul(c + 0x2f19, 0x27d4eb2f);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}

// "Ab2y" → { pitch: "Ab2", shape: "y" }
const tokens = new Map();
function voiceAt(line, step) {
  const n = lineAt(line, step);
  if (!n) return undefined;
  if (!tokens.has(n.note)) {
    const [, pitch, shape] = /^([A-G][b#]?-?\d)([a-z]?)$/.exec(n.note) ?? [null, n.note, "s"];
    tokens.set(n.note, { pitch, shape: shape || "s" });
  }
  return { ...tokens.get(n.note), length: n.length };
}

const stripped = new Map();
function symbolAt(pattern, step) {
  if (!stripped.has(pattern)) stripped.set(pattern, pattern.replace(/\s/g, ""));
  return stripped.get(pattern)[step] ?? ".";
}
const level = (pattern, step) => LEVELS[symbolAt(pattern, step)] ?? 0;
const up = (note, semitones) => Tone.Frequency(note).transpose(semitones).toFrequency();

// The sub plays every note between F1 and E2, whatever octave it's written in.
function subOf(note) {
  let midi = Tone.Frequency(note).toMidi();
  while (midi > 40) midi -= 12;
  while (midi < 29) midi += 12;
  return Tone.Frequency(midi, "midi").toFrequency();
}

function fillFor(section, bar) {
  let name = section.fills?.[bar];
  if (!name && bar % 16 === 7) name = RANDOM_FILLS[Math.floor(hash(section.start + bar, 3) * RANDOM_FILLS.length)];
  if (!name && bar % 8 === 3 && hash(section.start + bar, 4) < 0.5) name = "roll";
  return name ? FILLS[name] : null;
}

export function createSong() {
  const { add, dispose } = collector();

  // ── Mixing ──────────────────────────────────────────────────
  //   kick, snare, ghosts, hats → drumBus → drumFilter ─┐
  //   sub → subDuck ─┐                                  │
  //   reese, stabs → midDuck ─┴→ bassBus → bassFilter ──┤
  //   pad, bells → music ───────────────────────────────┤
  //   crash, boom, sweeps ──────────────────────────────┴→ out → mixHighpass → speakers
  // One reverb and one ping-pong delay, fed by send gains.
  // subDuck dips deep under every kick; midDuck dips a little.
  const mixHighpass = add(new Tone.Filter(20, "highpass").toDestination());
  const out = add(new Tone.Gain(1).connect(mixHighpass));
  const reverb = add(new Tone.Reverb({ decay: 5, preDelay: 0.02, wet: 1 }));
  reverb.chain(
    add(new Tone.Filter(200, "highpass")),
    add(new Tone.Filter({ type: "lowpass", frequency: 5000, rolloff: -24 })),
    out,
  );
  const delay = add(new Tone.PingPongDelay({ delayTime: "8n.", feedback: 0.3, wet: 1 }));
  const delayTone = add(new Tone.Filter(3200, "lowpass"));
  delay.chain(delayTone, out);
  const toReverb = (amount) => add(new Tone.Gain(amount).connect(reverb));
  const toDelay = (amount) => add(new Tone.Gain(amount).connect(delay));
  delayTone.connect(toReverb(0.3));

  const drumFilter = add(new Tone.Filter({ type: "lowpass", frequency: 18000, rolloff: -24 }).connect(out));
  const drumBus = add(new Tone.Gain(1).connect(drumFilter));
  const bassFilter = add(new Tone.Filter({ type: "lowpass", frequency: 18000, rolloff: -24 }).connect(out));
  const bassBus = add(new Tone.Gain(1).connect(bassFilter));
  const subDuck = add(new Tone.Gain(1).connect(bassBus));
  const midDuck = add(new Tone.Gain(1).connect(bassBus));
  const music = add(new Tone.Gain(1).connect(out));

  // The sidechain: a smooth dip just before the hit that eases back.
  function duck(node, time, depth, recover) {
    const g = node.gain;
    g.cancelAndHoldAtTime(Math.max(0, time - 0.008));
    g.linearRampToValueAtTime(depth, time);
    g.linearRampToValueAtTime(depth, time + 0.02);
    g.linearRampToValueAtTime(1, time + recover);
  }

  // A mono synth can't start two notes at the same moment (Tone throws),
  // so each one gets a gate that only lets the first one through.
  const gate = () => {
    let last = -1;
    return (time) => (time > last + 0.001 ? ((last = time), true) : false);
  };

  // ── Drums: a separate synth for every part ──────────────────
  const kickSynth = add(
    new Tone.MembraneSynth({
      pitchDecay: 0.028,
      octaves: 5.5,
      envelope: { attack: 0.001, decay: 0.26, sustain: 0, release: 0.05 },
      volume: -7,
    }).connect(drumBus),
  );

  // Snare: a short pitched body plus a noise crack (with a bump at 2.2 kHz)
  const snareBody = add(
    new Tone.MembraneSynth({
      pitchDecay: 0.012,
      octaves: 2.2,
      envelope: { attack: 0.001, decay: 0.11, sustain: 0, release: 0.04 },
      volume: -15,
    }).connect(drumBus),
  );
  const snareNoise = add(
    new Tone.NoiseSynth({
      noise: { type: "white" },
      envelope: { attack: 0.001, decay: 0.14, sustain: 0, release: 0.04 },
      volume: -15,
    }),
  );
  const snareTone = add(new Tone.Filter({ type: "lowpass", frequency: 5000, rolloff: -24 }));
  snareNoise.chain(
    add(new Tone.Filter(450, "highpass")),
    add(new Tone.Filter({ type: "peaking", frequency: 2200, Q: 1, gain: 4 })),
    snareTone,
    drumBus,
  );
  snareTone.connect(toReverb(0.12));

  // Ghost snares: their own short, papery noise
  const ghostSynth = add(
    new Tone.NoiseSynth({
      noise: { type: "white" },
      envelope: { attack: 0.001, decay: 0.05, sustain: 0, release: 0.03 },
      volume: -23,
    }),
  );
  ghostSynth.chain(add(new Tone.Filter({ type: "bandpass", frequency: 1900, Q: 0.8 })), drumBus);

  // Hats: very short noise, high-passed, kept quiet
  const hatSynth = add(
    new Tone.NoiseSynth({
      noise: { type: "white" },
      envelope: { attack: 0.001, decay: 0.03, sustain: 0, release: 0.03 },
      volume: -29,
    }),
  );
  hatSynth.chain(add(new Tone.Filter(8000, "highpass")), drumBus);

  // Crash: outside the drum filter, so it stays bright at section changes
  const crashSynth = add(
    new Tone.NoiseSynth({
      noise: { type: "white" },
      envelope: { attack: 0.001, decay: 1.6, sustain: 0, release: 0.1 },
      volume: -30,
    }),
  );
  const crashTone = add(new Tone.Filter(8000, "lowpass"));
  crashSynth.chain(add(new Tone.Filter(3000, "highpass")), crashTone, out);
  crashTone.connect(toReverb(0.4));

  // Boom: the low hit on the first beat of a drop
  const boom = add(
    new Tone.MembraneSynth({
      pitchDecay: 0.25,
      octaves: 3,
      envelope: { attack: 0.001, decay: 1.4, sustain: 0, release: 0.3 },
      volume: -13,
    }).connect(out),
  );

  const [kickGate, snareGate, ghostGate, hatGate, crashGate, boomGate] = [gate(), gate(), gate(), gate(), gate(), gate()];

  function kick(time, velocity = 1) {
    if (!kickGate(time)) return;
    kickSynth.triggerAttackRelease("F1", 0.25, time, velocity);
    duck(subDuck, time, 0.08, 0.17);
    duck(midDuck, time, 0.38, 0.11);
  }
  function snare(time, velocity = 1, pitch = "G3") {
    if (!snareGate(time)) return;
    snareNoise.triggerAttackRelease(0.14, time, velocity);
    snareBody.triggerAttackRelease(pitch, 0.1, time, velocity);
    if (velocity > 0.6) {
      duck(midDuck, time, 0.6, 0.08);
      duck(subDuck, time, 0.6, 0.1);
    }
  }
  // Toms are the snare's body, tuned down, with only a little noise
  function tom(time, velocity, i) {
    if (!snareGate(time)) return;
    snareNoise.triggerAttackRelease(0.08, time, velocity * 0.35);
    snareBody.triggerAttackRelease(up("C4", -i * 1.5), 0.16, time, velocity);
  }
  const ghost = (time, velocity) => ghostGate(time) && ghostSynth.triggerAttackRelease(0.05, time, velocity);
  function hat(time, velocity, open = false) {
    if (!hatGate(time)) return;
    hatSynth.envelope.decay = open ? 0.15 : 0.03;
    hatSynth.triggerAttackRelease(open ? 0.12 : 0.025, time, velocity);
  }
  const crash = (time, velocity = 1) => crashGate(time) && crashSynth.triggerAttackRelease(1.6, time, velocity);
  function impact(time, amount = 1) {
    if (boomGate(time)) boom.triggerAttackRelease("F1", 1, time, amount);
    crash(time, amount);
  }

  const shuffled = (time, step) => time + (step % 2 ? steps(SHUFFLE) : 0);

  function playFill(fill, time, step, amount) {
    if (fill.triplet) {
      // Six snares across the last beat, falling in pitch
      if (step === fill.from) {
        for (let i = 0; i < 6; i++) snare(time + steps((i * 2) / 3), (0.4 + i * 0.08) * amount, up("A3", -i));
      }
      return;
    }
    if (fill.kick && hit(fill.kick, step)) kick(time, amount);
    const s = fill.snare ? level(fill.snare, step) : 0;
    if (s) snare(time, s * amount);
    const t = fill.toms ? level(fill.toms, step) : 0;
    if (t) tom(time, t * amount, step - fill.from);
  }

  // One 16th of the beat: kick, snare, ghosts and hats, with an optional fill.
  function beat(time, bar, step, kitName, hatName, fill, amount = 1) {
    const kit = KITS[kitName];
    const v = bar % 2;
    if (fill && step >= fill.from) {
      if (fill.silent) return;
      playFill(fill, time, step, amount);
    } else {
      const k = hit(kit.kick[v], step);
      if (k) kick(time, k * amount);
      const s = hit(kit.snare[v], step);
      if (s) snare(time, s * amount);
      const g = hit(kit.ghost[v], step);
      if (g) ghost(shuffled(time, step), amount * (0.6 + 0.4 * hash(bar, step, 1)));
    }
    const h = symbolAt(HATS[hatName], step);
    if (h !== ".") hat(shuffled(time, step), LEVELS[h] * amount * (0.8 + 0.2 * hash(bar, step, 2)), h === "O");
  }

  // ── Sub: a clean sine, ducked hard under every kick ─────────
  const sub = add(
    new Tone.Synth({
      oscillator: { type: "sine" },
      envelope: { attack: 0.005, decay: 0.1, sustain: 1, release: 0.06 },
      volume: -14,
    }).connect(subDuck),
  );
  const subGate = gate();
  function subNote(time, note, length, velocity = 0.9) {
    if (subGate(time)) sub.triggerAttackRelease(subOf(note), length, time, velocity);
  }

  // Two bandpass filters at the first two formants of a vowel, mixed back
  // together. Gliding them from one vowel to another makes a sound "talk".
  function formants(input, output, gains) {
    const f1 = add(new Tone.Filter({ type: "bandpass", frequency: 400, Q: 5 }));
    const f2 = add(new Tone.Filter({ type: "bandpass", frequency: 1000, Q: 6 }));
    input.fan(f1, f2);
    f1.connect(add(new Tone.Gain(gains[0])).connect(output));
    f2.connect(add(new Tone.Gain(gains[1])).connect(output));
    return [f1, f2];
  }

  // Move a pair of formant filters along a shape's vowel path.
  // Every move is a ramp, never a jump, so there are no clicks.
  function talk([f1, f2], shapeName, time, length, scale, set) {
    const shape = SHAPES[shapeName] ?? SHAPES.s;
    const swap = VOWEL_SETS[set] ?? {};
    const end = time + Math.max(length, 0.03);
    [f1, f2].forEach((filter, i) => {
      const f = filter.frequency;
      const hz = (vowel) => Math.min(4000, Math.max(120, VOWELS[swap[vowel] ?? vowel][i] * scale));
      f.cancelAndHoldAtTime(time);
      if (shape.roll) {
        const [a, b] = shape.roll;
        const period = steps(shape.every);
        f.exponentialRampToValueAtTime(hz(a), time + 0.008);
        for (let t = time; t + period * 0.5 < end; t += period) {
          f.exponentialRampToValueAtTime(hz(b), t + period * 0.5);
          f.exponentialRampToValueAtTime(hz(a), Math.min(t + period, end));
        }
      } else {
        f.exponentialRampToValueAtTime(hz(shape[0][0]), time + 0.008);
        for (const [vowel, when] of shape.slice(1)) {
          f.exponentialRampToValueAtTime(hz(vowel), time + Math.max(0.012, when * length));
        }
      }
    });
  }

  // ── The neuro reese: two detuned saws (they beat slowly against
  //    each other), driven, then split three ways: two formant
  //    bandpasses that talk, and a low body that keeps the weight ──
  const reese = add(
    new Tone.Synth({
      oscillator: { type: "fatsawtooth", count: 2, spread: 28 },
      envelope: { attack: 0.004, decay: 0.25, sustain: 0.85, release: 0.05 },
      volume: -9, // hot into the drive, for grit
    }),
  );
  const reeseDrive = add(new Tone.Distortion({ distortion: 0.35, oversample: "4x" }));
  const reeseSum = add(new Tone.Gain(1));
  const reeseBody = add(new Tone.Filter({ type: "lowpass", frequency: 210, rolloff: -24 }));
  reese.connect(reeseDrive);
  const reeseVowel = formants(reeseDrive, reeseSum, [3.6, 3.2]);
  reeseDrive.connect(reeseBody);
  reeseBody.connect(add(new Tone.Gain(0.45)).connect(reeseSum)); // the talk leads, the body supports
  reeseSum.chain(
    add(new Tone.Filter({ type: "lowpass", frequency: 4500, rolloff: -24 })), //  no fizz after the drive
    add(new Tone.Filter(55, "highpass")),
    midDuck,
  );

  const reeseGate = gate();
  function reeseNote(time, note, length, { tone = 1, set = "A", velocity = 0.9, withSub = true, hold = length } = {}) {
    if (!reeseGate(time)) return;
    const f = Tone.Frequency(note.pitch).toFrequency();
    talk(reeseVowel, note.shape, time, length, tone, set);
    if (note.shape === "b") {
      // Bend: start three semitones low and slide up
      reese.triggerAttackRelease(f * 2 ** (-3 / 12), length * 0.94, time, velocity);
      reese.frequency.exponentialRampToValueAtTime(f, time + Math.min(0.09, length * 0.5));
    } else {
      reese.triggerAttackRelease(f, length * 0.94, time, velocity);
      // Dive: the pitch falls an octave over the note
      if (note.shape === "d") reese.frequency.exponentialRampToValueAtTime(f / 2, time + length);
    }
    // From C2 up the reese sits in the sub's own octave and its body already
    // carries that note; a full sub on top would stack into peaks.
    const unison = Math.abs(subOf(note.pitch) - f) < 1;
    if (withSub) subNote(time, note.pitch, note.shape === "d" ? length * 0.5 : hold, unison ? 0.5 : 0.9);
  }

  // ── Robot stabs: a short FM "yap" (the modulation swells on each
  //    note), driven, through its own pair of formant filters ────
  const stab = add(
    new Tone.FMSynth({
      harmonicity: 1,
      modulationIndex: 4,
      oscillator: { type: "sine" },
      modulation: { type: "sine" },
      envelope: { attack: 0.003, decay: 0.12, sustain: 0.75, release: 0.04 },
      modulationEnvelope: { attack: 0.003, decay: 0.2, sustain: 1, release: 0.05 },
      volume: -12.5,
    }),
  );
  const stabDrive = add(new Tone.Distortion({ distortion: 0.3, oversample: "4x" }));
  const stabSum = add(new Tone.Gain(1));
  const stabBody = add(new Tone.Filter({ type: "lowpass", frequency: 300, rolloff: -24 }));
  stab.connect(stabDrive);
  const stabVowel = formants(stabDrive, stabSum, [2.2, 2.6]);
  stabDrive.connect(stabBody);
  stabBody.connect(add(new Tone.Gain(0.7)).connect(stabSum));
  stabSum.chain(
    add(new Tone.Filter({ type: "lowpass", frequency: 4000, rolloff: -24 })),
    add(new Tone.Filter(90, "highpass")),
    midDuck,
  );

  const stabGate = gate();
  function stabNote(time, note, length, { tone = 1, set = "A", velocity = 0.85, withSub = true, hold = length } = {}) {
    if (!stabGate(time)) return;
    talk(stabVowel, note.shape, time, length, tone * 1.1, set);
    const m = stab.modulationIndex;
    m.cancelAndHoldAtTime(time);
    m.linearRampToValueAtTime(3, time + 0.005);
    m.linearRampToValueAtTime(11, time + length * 0.35);
    m.linearRampToValueAtTime(4, time + length);
    stab.triggerAttackRelease(note.pitch, length * 0.85, time, velocity);
    if (withSub) subNote(time, note.pitch, hold, 0.85);
  }

  // Play one bar of a reese line and a stab line (the call and the answer).
  // `cut` stops notes early, where a dropout fill silences the bar.
  // The sub holds each note until the next one starts in either line, so
  // the low end never drops out between the call and the answer.
  function bass(time, step, reeseLine, stabLine, opts = {}, cut = 16) {
    if (step >= cut) return;
    let next = step + 1;
    while (next < cut && !(reeseLine && voiceAt(reeseLine, next)) && !(stabLine && voiceAt(stabLine, next))) next++;
    const hold = steps(next - step);
    const r = reeseLine && voiceAt(reeseLine, step);
    if (r) reeseNote(time, r, steps(Math.min(r.length, cut - step)), { ...opts, hold });
    const s = stabLine && voiceAt(stabLine, step);
    if (s) stabNote(time, s, steps(Math.min(s.length, cut - step)), { ...opts, hold, velocity: opts.stabVelocity ?? 0.85 });
  }

  // ── Cold FM bells: an inharmonic 3.5 ratio and a fast-fading
  //    modulator give a glassy strike that rings out ────────────
  const bellLevel = add(new Tone.Gain(1));
  const bells = add(
    new Tone.PolySynth(Tone.FMSynth, {
      harmonicity: 3.5,
      modulationIndex: 4, // higher indexes push sidebands past Nyquist (aliasing)
      oscillator: { type: "sine" },
      modulation: { type: "sine" },
      envelope: { attack: 0.003, decay: 1.6, sustain: 0, release: 1.2 },
      modulationEnvelope: { attack: 0.002, decay: 0.3, sustain: 0.08, release: 0.5 },
      volume: -19,
    }),
  );
  // Voices stay claimed until their release has ended: leave plenty of room.
  bells.maxPolyphony = 16;
  bells.chain(add(new Tone.Filter({ type: "lowpass", frequency: 4500, rolloff: -24 })), bellLevel, music);
  bellLevel.connect(toDelay(0.28));
  bellLevel.connect(toReverb(0.4));

  function bellLine(time, bar, line, step, velocity = 0.6) {
    const n = lineAt(line, step);
    if (!n) return;
    const length = steps(Math.min(n.length, 6)) * 0.9;
    bells.triggerAttackRelease(n.note, length, time, velocity * (0.85 + 0.15 * hash(bar, step, 5)));
  }

  // ── Dark pad: wide detuned saws, slow attack, under a lowpass ──
  const padFilter = add(new Tone.Filter({ type: "lowpass", frequency: 450, rolloff: -24 }));
  const padLevel = add(new Tone.Gain(1));
  const pad = add(
    new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: "fatsawtooth", count: 3, spread: 36 },
      envelope: { attack: 0.6, decay: 1.2, sustain: 0.7, release: 2.4 },
      volume: -17,
    }),
  );
  pad.maxPolyphony = 16; // two chords overlap in their long release
  pad.chain(padFilter, padLevel, music);
  padLevel.connect(toReverb(0.5));

  const padChord = (time, chord, length = 31, velocity = 0.6) =>
    pad.triggerAttackRelease(chord.pad, steps(length), time, velocity);

  // ── Sweeps: one noise voice for risers and downlifters ──────
  const sweepFilter = add(new Tone.Filter({ type: "bandpass", frequency: 400, Q: 1.6 }));
  const sweep = add(
    new Tone.NoiseSynth({
      noise: { type: "white" },
      envelope: { attack: 0.08, decay: 0.05, sustain: 1, release: 0.25 },
      volume: -46,
    }),
  );
  const sweepTone = add(new Tone.Filter({ type: "lowpass", frequency: 4500, rolloff: -24 }));
  sweep.chain(sweepFilter, sweepTone, out);
  sweepTone.connect(toReverb(0.4));

  // Starts the sweep we're inside (even when playback jumps into its
  // middle), then follows its frequency and level on every 16th.
  let sweeping = null;
  function sweepLane(time, position) {
    const s = SWEEPS.find((s) => position >= s.from && position < s.to);
    if (!s) {
      sweeping = null;
      return;
    }
    const t = (position - s.from) / (s.to - s.from);
    const frequency = s.f0 * (s.f1 / s.f0) ** t;
    const volume = s.v0 + (s.v1 - s.v0) * t ** 1.3;
    if (sweeping !== s) {
      sweeping = s;
      sweepFilter.frequency.cancelAndHoldAtTime(time);
      sweepFilter.frequency.exponentialRampToValueAtTime(frequency, time + 0.01);
      sweep.volume.cancelAndHoldAtTime(time);
      sweep.volume.linearRampToValueAtTime(volume, time + 0.01);
      sweep.triggerAttackRelease(steps((s.to - position) * 16), time);
    } else {
      sweepFilter.frequency.rampTo(frequency, steps(1), time);
      sweep.volume.rampTo(volume, steps(1), time);
    }
  }

  // ── Sections ────────────────────────────────────────────────
  // Each gets { time, step, section, progress, tone }: section.bar counts
  // from the start of the section; tone is the NEURO_TONE lane.

  function intro({ time, step, section, tone }) {
    const bar = section.bar;
    const chord = chordAt(bar);
    if (step === 0 && bar % 2 === 0) {
      padChord(time, chord);
      subNote(time, chord.root, steps(30), droneLevel(chord));
    }
    bellLine(time, bar, MOTIF[bar % 8], step, bar < 8 ? 0.6 : 0.5);
    // Filtered drums from bar 8 (see DRUM_CUTOFF)
    if (bar >= 8) {
      const fill = bar === 15 ? FILLS.roll : bar === 23 ? FILLS.rush : null;
      beat(time, bar, step, "two", bar < 16 ? "eighth" : "shuffle", fill, bar < 16 ? 0.7 : 0.85);
    }
    // The reese behind the wall (see BASS_CUTOFF), and the robot's hello
    if (bar >= 16) {
      bass(time, step, INTRO_REESE[bar - 16], INTRO_STAB[bar - 16], { tone, velocity: 0.8, stabVelocity: 0.6, withSub: false });
    }
  }

  function build({ time, step, section, tone }) {
    const bar = section.bar;
    const chord = chordAt(bar);
    const last = bar === section.bars - 1;
    if (step === 0 && bar % 2 === 0) {
      // The last chord stops for the beat of silence before the drop
      const length = bar === section.bars - 2 ? 28 : 31;
      padChord(time, chord, length);
      subNote(time, chord.root, steps(length - 1), droneLevel(chord));
    }
    if (last && step >= 12) return; // the breath before the drop
    bellLine(time, bar, MOTIF[bar % 8], step, 0.5); // fading out (BELL_LEVEL)
    const lines = BUILDS[section.lines];
    bass(time, step, lines.reese[bar], lines.stab[bar], { tone, set: section.lines === "two" ? "B" : "A", velocity: bar < 6 ? 0.72 : 0.65, stabVelocity: 0.42 + 0.02 * bar, withSub: false });

    // Drums: the groove for four bars, then a snare roll that speeds up
    if (bar < 4) {
      beat(time, bar, step, section.kit, "roll", bar === 3 ? FILLS.roll : null, 0.9);
      return;
    }
    const roll = (bar - 4 + step / 16) / 4; // 0 → 1 across the roll
    if (bar < 6 && step % 4 === 0) kick(time, 0.85);
    if (step % 2 === 0) hat(time, 0.4 + 0.4 * roll);
    const every = [4, 2, 1, 1][bar - 4];
    if (step % every === 0) {
      const pitch = up("G3", Math.round(roll * 12));
      const velocity = 0.3 + 0.38 * roll;
      snare(time, velocity, pitch);
      if (last && step >= 8) snare(time + steps(0.5), velocity * 0.7, pitch);
    }
  }

  function drop({ time, step, section, tone }) {
    const bar = section.bar;
    const phrase = Math.floor(bar / 8);
    const groove = GROOVES[section.grooves[phrase]];
    const fill = fillFor(section, bar);
    const turn = bar % 8 === 7;

    if (step === 0) {
      if (bar === 0) {
        // Into a drop from a build: boom and crash. From another drop: smaller.
        const previous = info.sections[section.index - 1];
        impact(time, previous.type === "build" ? 1 : 0.6);
      } else if (bar % 8 === 0) {
        crash(time, bar % 16 === 0 ? 0.7 : 0.5);
      }
    }

    beat(time, bar, step, section.kits[phrase], section.hats[phrase], fill);

    // The bass: the reese calls, the robot answers
    const opts = { tone, set: section.voices[phrase], velocity: 0.9 * (groove.level ?? 1), stabVelocity: 0.85 * (groove.level ?? 1) };
    if (fill === FILLS.powerdown) {
      bass(time, step, POWERDOWN, null, opts);
    } else {
      const reeseLine = turn ? groove.turn.reese : groove.reese[bar % 4];
      const stabLine = turn ? groove.turn.stab : groove.stab[bar % 4];
      bass(time, step, reeseLine, stabLine, opts, fill?.silent ? fill.from : 16);
    }

    // Bells: beeps that answer the bass, or the motif over the top
    const mode = section.bells[phrase];
    if (fill?.chirp && step >= fill.from) bellLine(time, bar, CHIRPS[fill.chirp], step, 0.5);
    else if (mode === "chirp" && bar % 4 === 3) bellLine(time, bar, CHIRPS.answer, step, 0.45);
    else if (mode === "motif") bellLine(time, bar, MOTIF[bar % 4], step, 0.5);
  }

  function breakdown({ time, step, section }) {
    const bar = section.bar;
    const chord = chordAt(bar);
    const last = bar === section.bars - 1;
    if (step === 0) {
      if (bar === 0) crash(time, 0.5);
      if (bar % 2 === 0) {
        padChord(time, chord);
        subNote(time, chord.root, steps(30), 0.5);
      }
    }
    bellLine(time, bar, MOTIF[bar % 8], step, bar < 16 ? 0.6 : 0.5);
    if (bar >= 16) bellLine(time, bar, COUNTER[bar % 8], step, 0.45); // the low counter-line
    // A half-time beat, coming up from underwater (DRUM_CUTOFF)
    if (bar >= 8) {
      const fill = last ? FILLS.roll : bar % 8 === 7 ? FILLS.tri : null;
      beat(time, bar, step, "half", bar < 16 ? "eighth" : bar < 24 ? "shuffle" : "roll", fill, bar < 16 ? 0.75 : 0.9);
    }
    // Robot whispers: the answers from the main riff, quiet and muffled
    if (bar >= 24 && bar % 2 === 1) {
      bass(time, step, null, GROOVES.A.stab[bar % 4], { tone: 0.8, stabVelocity: 0.5, withSub: false });
    }
  }

  function outro({ time, step, section, tone }) {
    const bar = section.bar;
    if (bar < 8) {
      // The groove carries on while its filters close (see the automation)
      if (step === 0 && bar === 0) crash(time, 0.55);
      beat(time, bar, step, "two", "shuffle", bar === 7 ? FILLS.roll : null);
      bass(time, step, GROOVES.A.reese[bar % 4], GROOVES.A.stab[bar % 4], { tone, velocity: 0.8, stabVelocity: 0.75 });
      bellLine(time, bar, MOTIF[bar % 4], step, 0.5);
      return;
    }
    if (bar < 24) {
      // Pad, sub and bells over a soft half-time beat that fades away
      const chord = chordAt(bar);
      if (step === 0 && bar % 2 === 0) {
        padChord(time, chord);
        subNote(time, chord.root, steps(30), 0.5);
      }
      bellLine(time, bar, MOTIF[bar % 8], step, 0.55);
      if (bar >= 16) bellLine(time, bar, COUNTER[bar % 8], step, 0.4);
      if (bar < 16) beat(time, bar, step, "half", "eighth", null, 0.7);
      return;
    }
    // Home: one long F minor chord and the bells' goodbye
    if (step === 0 && bar === 24) {
      padChord(time, CHORDS[0], (section.bars - 24) * 16 - 4, 0.6);
      subNote(time, CHORDS[0].root, steps((section.bars - 24) * 16 - 4), 0.45);
    }
    bellLine(time, bar, OUTRO_BELLS[bar - 24], step, 0.55);
  }

  const PLAY = { intro, build, drop, breakdown, outro };

  // ── The conductor: runs on every 16th note ──────────────────
  add(
    everyStep(({ time, bar, step }) => {
      if (bar >= info.length) return;
      const section = sectionAt(info, bar);
      const position = bar + step / 16;
      const progress = (section.bar * 16 + step) / (section.bars * 16);

      // Follow the automation lanes.
      const glide = steps(1);
      drumFilter.frequency.rampTo(DRUM_CUTOFF(position), glide, time);
      drumBus.gain.rampTo(DRUM_LEVEL(position), glide, time);
      bassFilter.frequency.rampTo(BASS_CUTOFF(position), glide, time);
      padFilter.frequency.rampTo(PAD_CUTOFF(position), glide, time);
      padLevel.gain.rampTo(PAD_LEVEL(position), glide, time);
      bellLevel.gain.rampTo(BELL_LEVEL(position), glide, time);
      mixHighpass.frequency.rampTo(MIX_HIGHPASS(position), glide, time);
      out.gain.rampTo(FADE_OUT(position), glide, time);
      sweepLane(time, position);

      PLAY[section.type]({ time, step, section, progress, tone: NEURO_TONE(position) });
    }),
  );

  return dispose;
}
