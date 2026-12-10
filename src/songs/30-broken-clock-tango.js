// ─────────────────────────────────────────────────────────────
//  Tango for a Broken Clock: tango nuevo in D minor, 118 bpm.
//
//  A clockmaker's workshop at midnight. Every clock on the wall ticks
//  at its own speed: a pendulum on the beat, a pocket watch every
//  dotted eighth, a broken one every five sixteenths and always a
//  little late. Among them a small tango band plays: a reedy
//  bandoneón, a violin that slides between its notes, a pizzicato
//  double bass and a piano hammering out the 3-3-2 rhythm, with a
//  "chicharra" (a chopped, scratchy noise, like a bow dragged behind
//  the bridge) on the back beats.
//
//  Form (bars):
//     0  Tick       the clocks and a bandoneón alone: a slow, aching
//                   version of the main motif; then the clocks fall into
//                   step and the bandoneón starts biting out 3-3-2 chords
//    12  Marcato    piano and bass in 3-3-2, the bandoneón theme (three
//                   repeated notes, a chromatic turn, a leap); the violin
//                   takes a second theme over marcato chords; then both
//                   together, ending on three hits and a held chord
//    36  Lament     slow: the violin sings over breathing bandoneón chords
//                   and a falling bass; the clocks slow to a pendulum, and
//                   at the end someone winds the big clock
//    56  Clockwork  a little fugue: the motif enters in the bass, then the
//                   piano, bandoneón and violin, four bars apart, while the
//                   ticks get faster (quarters → eighths → triplets →
//                   sixteenths); then everything piles up on an A pedal
//    76  Marcato 2  the violin takes the main theme, the bandoneón the
//                   second, and a fast "variación" run leads into ...
//    92  Final      everything, in octaves; the piano chords speed up
//                   (eighths → triplets → sixteenths), a crescendo on the
//                   dominant, one beat of silence, the last chord, and a
//                   single tick
//
//  Speeding up is written into the notes (denser subdivisions), never
//  into the tempo. Like Gravity Well, one conductor (at the bottom) runs
//  on every 16th note and works everything out from (bar, step,
//  section), so you can start at any section and it plays right.
// ─────────────────────────────────────────────────────────────
import * as Tone from "tone";
import { automation, collector, everyStep, hit, lineAt, sectionAt, steps } from "../lib/music.js";

export const info = {
  title: "Tango for a Broken Clock",
  description:
    "Tango nuevo in D minor: a biting bandoneón, a sliding violin, pizzicato bass and 3-3-2 piano in a workshop where every clock ticks out of time.",
  style: "Tango nuevo", // a short label for the song list
  bpm: 118,
  tags: ["dark", "acoustic", "global", "opus-5-5-extra"],
  length: 116, // bars: 116 × 240 / 118 = 3:56
  // plan: which PLANS entry the groove follows (one entry per 8 bars)
  sections: [
    { name: "Tick", start: 0, type: "tick" },
    { name: "Marcato", start: 12, type: "groove", plan: "marcato" },
    { name: "Lament", start: 36, type: "lament" },
    { name: "Clockwork", start: 56, type: "clockwork" },
    { name: "Marcato 2", start: 76, type: "groove", plan: "marcato2" },
    { name: "Final", start: 92, type: "final", plan: "final" },
  ],
};

// ── Harmony ──────────────────────────────────────────────────
// root:  the double bass note (the piano's left hand doubles it an octave up)
// rh:    the piano's right hand, and the top of the bandoneón's chords
// fifth: the bass's other note, in semitones above the root (default 7)
// then:  a second chord for the second half of the bar
const Dm = { root: "D2", rh: ["F4", "A4", "D5"] };
const DmMaj7 = { root: "C#2", rh: ["F4", "A4", "D5"], fifth: 8 }; // the bass starts to fall: D C# C B Bb
const Dm7 = { root: "C2", rh: ["F4", "A4", "D5"], fifth: 9 };
const Bm7b5 = { root: "B1", rh: ["F4", "A4", "D5"], fifth: 6 };
const Bbmaj7 = { root: "Bb1", rh: ["F4", "A4", "D5"] };
const Gm6 = { root: "G1", rh: ["E4", "Bb4", "D5"] };
const Em7b5 = { root: "E2", rh: ["D4", "G4", "Bb4"], fifth: 6 };
const A7b9 = { root: "A1", rh: ["C#4", "G4", "Bb4"] }; // the tango dominant: the Bb aches
const A7 = { root: "A1", rh: ["C#4", "E4", "G4"] };
const A7sus = { root: "A1", rh: ["D4", "E4", "G4"] };
const A7overCs = { root: "C#2", rh: ["E4", "G4", "A4"], fifth: 3 };
const Gm = { root: "G1", rh: ["G4", "Bb4", "D5"] };
const GmOverBb = { root: "Bb1", rh: ["D4", "G4", "Bb4"], fifth: 9 };
const C7 = { root: "C2", rh: ["E4", "G4", "Bb4"] };
const Cmaj = { root: "C2", rh: ["E4", "G4", "C5"] };
const Fmaj7 = { root: "F2", rh: ["A4", "C5", "E5"] };
const Eb = { root: "Eb2", rh: ["G4", "Bb4", "Eb5"] }; // the Neapolitan: Eb major in D minor
const DmOverF = { root: "F2", rh: ["D4", "A4", "D5"], fifth: 4 };
const DmOverA = { root: "A1", rh: ["D4", "F4", "A4"], fifth: 5 };
const BbOverA = { root: "A1", rh: ["D4", "F4", "Bb4"], fifth: 5 };
const then = (first, second) => ({ ...first, then: second });

// One chord per bar.
const PROG = {
  // A: the main theme. The right hand stays put while the bass falls chromatically.
  A: [Dm, DmMaj7, Dm7, Bm7b5, Bbmaj7, Gm6, Em7b5, A7b9],
  // B: the second theme, round the circle of fifths, with the Neapolitan at the end
  B: [Gm, C7, Fmaj7, Bbmaj7, Em7b5, A7, Dm, then(Eb, A7b9)],
  // Lament: the falling "Andalusian" bass D C Bb A, then G F E A
  L: [Dm, Cmaj, Bbmaj7, A7, Gm, DmOverF, Em7b5, then(A7sus, A7)],
  // Tick: the bandoneón's solo, then four bars of 3-3-2 chords
  T: [Dm, Dm, A7overCs, A7, GmOverBb, Em7b5, then(A7sus, A7), A7b9, Dm, A7b9, Dm, then(Eb, A7b9)],
  W: [DmOverA, A7, DmOverA, A7b9], // end of the Lament: the clock is wound
  F: [Dm, Gm, A7, Dm], // the fugue's four-bar cycle
  P: [DmOverA, A7b9, BbOverA, A7b9], // the A pedal before Marcato 2
  X: [Bbmaj7, Eb, A7b9, A7b9], // the climax of the Final
};
const at = (chord, step) => (step >= 8 && chord.then) || chord;
const fifthOf = (chord) => tr(chord.root, chord.fifth ?? 7);

// ── Melodies ─────────────────────────────────────────────────
// One token per 16th note: "-" holds, "." is silence. A "~" in front of a
// note makes the violin slide into it.

// The main theme (bandoneón): three repeated notes in 3-3-2, a chromatic
// turn, and a leap. Bars 3 and 5 repeat the motif over the falling bass.
const THEME_A = [
  "A4  -  .  A4  -  .  A4  -  Bb4 A4  G#4 A4  F5  -  -  -", // Dm
  "E5  -  -  F5  -  -  E5  -  D5  -   -   -   -   -  .  .", // Dm/C#
  "A4  -  .  A4  -  .  A4  -  Bb4 A4  G#4 A4  E5  -  -  -", // Dm/C
  "F5  -  -  E5  -  -  D5  -  B4  -   -   -   -   -  .  .", // Bm7b5
  "D5  -  .  D5  -  .  D5  -  Eb5 D5  C#5 D5  A5  -  -  -", // Bbmaj7
  "G5  -  -  F5  -  -  E5  -  D5  -   -   -   E5  -  F5 -", // Gm6
  "G5  -  -  -   -  -  F5  -  E5  -   D5  -   Bb4 -  -  -", // Em7b5
  "C#5 -  -  E5  -  -  G5  -  Bb5 -   -   -   A5  -  .  .", // A7b9
];

// The second theme: a long note, a sigh, and a climb, falling by fifths.
const THEME_B = [
  "Bb4 -  -  -  -  -  A4  -  Bb4 -  -  -  D5  -  G5  -", // Gm
  "G5  -  -  -  -  -  F5  -  E5  -  -  -  Bb4 -  C5  -", // C7
  "A4  -  -  -  -  -  G4  -  A4  -  -  -  C5  -  F5  -", // Fmaj7
  "F5  -  -  -  -  -  E5  -  D5  -  -  -  A4  -  Bb4 -", // Bbmaj7
  "G4  -  -  -  -  -  F4  -  G4  -  -  -  Bb4 -  E5  -", // Em7b5
  "E5  -  -  -  -  -  D5  -  C#5 -  -  -  G4  -  Bb4 -", // A7
  "A4  -  -  -  -  -  -   -  D5  -  -  -  F5  -  A5  -", // Dm
  "~Bb5 - -  -  -  -  G5  -  E5  -  -  -  C#5 -  -   -", // Eb → A7b9
];

// A high violin line over the second theme
const DESCANT = [
  "D6   -  -  -  -  -  -  -  -   -  -  -  -  -  C6 -", // Gm
  "Bb5  -  -  -  -  -  -  -  -   -  -  -  -  -  -  -", // C7
  "A5   -  -  -  -  -  -  -  -   -  -  -  C6 -  -  -", // Fmaj7
  "~D6  -  -  -  -  -  -  -  -   -  -  -  C6 -  -  -", // Bbmaj7
  "Bb5  -  -  -  -  -  -  -  -   -  -  -  G5 -  -  -", // Em7b5
  "A5   -  -  -  -  -  -  -  G5  -  -  -  -  -  -  -", // A7
  "~F5  -  -  -  -  -  -  -  A5  -  -  -  D6 -  -  -", // Dm
  "~Eb6 -  -  -  -  -  -  -  C#6 -  -  -  -  -  -  -", // Eb → A7b9
];

// The bandoneón alone at the start: the motif slowed down, then the
// motif itself as the band is about to come in.
const TICK_LINE = [
  ".   .  .  .  A4 -  -  -  -  -  -   -  Bb4 A4 G#4 A4", // Dm
  "F5  -  -  -  -  -  -  -  -  -  E5  -  D5  -  -   -", // Dm
  "E5  -  -  -  -  -  -  -  .  .  C#5 -  D5  -  E5  -", // A7/C#
  "F5  -  -  -  -  -  E5 -  -  -  -   -  -   -  .   .", // A7: F leans on E
  "D5  -  -  -  -  -  -  -  G5 -  F5  -  E5  -  D5  -", // Gm/Bb
  "Bb4 -  -  -  -  -  -  -  -  -  A4  -  G4  -  -   -", // Em7b5
  "D5  -  -  -  -  -  -  -  C#5 - -   -  -   -  -   -", // A7sus4 → A7
  "Bb4 -  -  -  -  -  -  -  A4 -  -   -  -   -  .   .", // A7b9
  "D5  -  -  -  -  -  -  -  -  -  -   -  -   -  -   -", // Dm: held over the 3-3-2 chords
  "C#5 -  -  -  -  -  -  -  Bb4 -  -   -  A4  -  -   -", // A7b9: sinking into ...
  "A4  -  .  A4 -  .  A4 -  Bb4 A4 G#4 A4 F5  -  -   -", // Dm: the motif
  "Eb5 -  -  D5 -  -  C5 -  C#5 - -   -  E5  -  -   -", // Eb → A7b9
];

// The Lament (violin): two eight-bar phrases, the second one higher,
// then four bars sinking while the clock is wound.
const LAMENT_1 = [
  "A4   -  -  -  -  -  -  -  -   -  -   -  D5  -  F5  -", // Dm
  "~E5  -  -  -  -  -  -  -  -   -  D5  -  C5  -  -   -", // C
  "D5   -  -  -  -  -  -  -  ~A5 -  -   -  -   -  G5  F5", // Bbmaj7
  "E5   -  -  -  -  -  -  -  -   -  -   -  .   .  C#5 D5", // A7
  "~Bb5 -  -  -  -  -  -  -  -   -  A5  -  G5  -  -   -", // Gm
  "F5   -  -  -  -  -  -  -  -   -  E5  -  D5  -  -   -", // Dm/F
  "G5   -  -  -  -  -  -  -  F5  -  -   -  E5  -  Bb4 -", // Em7b5
  "D5   -  -  -  -  -  -  -  C#5 -  -   -  -   -  -   -", // A7sus4 → A7
];
const LAMENT_2 = [
  "F5   -  -  -  -  -  -  -  -    -  -   -  A5  -  D6  -", // Dm
  "~C6  -  -  -  -  -  -  -  -    -  Bb5 -  A5  -  G5  -", // C
  "~A5  -  -  -  -  -  -  -  -    -  -   -  F5  -  D5  -", // Bbmaj7
  "~E5  -  -  -  -  -  -  -  F5   -  E5  -  D5  -  C#5 -", // A7
  "D5   -  -  -  -  -  -  -  ~Bb5 -  -   -  -   -  A5  -", // Gm
  "A5   -  -  -  -  -  -  -  -    -  G5  -  F5  -  -   -", // Dm/F
  "~Bb5 -  -  -  -  -  -  -  G5   -  -   -  E5  -  -   -", // Em7b5
  "~D6  -  -  -  -  -  -  -  C#6  -  -   -  -   -  -   -", // A7sus4 → A7
];
const WIND = [
  "A5  -  -  -  -  -  -  -  -  -  -  -  G5 -  F5 -", // Dm/A
  "E5  -  -  -  -  -  -  -  -  -  -  -  .  .  .  .", // A7
  "F5  -  -  -  -  -  -  -  -  -  -  -  E5 -  D5 -", // Dm/A
  "C#5 -  -  -  -  -  -  -  -  -  -  -  .  .  .  .", // A7b9
];

// The fugue subject (the main motif, in D) and its countersubject, written
// so any instrument can play either in any octave over Dm | Gm | A7 | Dm.
const SUBJECT = [
  "D4  -  .  D4  -  .  D4  -  Eb4 D4  C#4 D4  A4  -  -   -",
  "Bb4 -  -  A4  -  -  G4  -  D4  -   -   -   G4  -  Bb4 -",
  "A4  -  -  G4  -  -  F4  -  E4  -   C#4 -   E4  -  G4  -",
  "F4  -  E4 -   D4 -  -   -  .   .   .   .   .   .  .   .",
];
const COUNTER = [
  "F5  -  -  -  -  -  -   -  -  -  -  -  E5  D5 E5 F5",
  "G5  -  -  -  -  -  Bb5 -  A5 -  -  -  G5  -  D5 -",
  "C#5 -  -  -  -  -  D5  -  E5 -  -  -  Bb5 -  A5 -",
  "A5  -  -  -  -  -  -   -  F5 -  E5 -  D5  -  -  -",
];
// The violin climbs over the A pedal at the end of the Clockwork
const CLIMB = [
  "~D5 -  -  -  -  -  -  -  -  -  -  -  F5  -  -  -",
  "~E5 -  -  -  -  -  -  -  -  -  -  -  G5  -  -  -",
  "~F5 -  -  -  -  -  -  -  -  -  -  -  Bb5 -  -  -",
  "~A5 -  -  -  -  -  -  -  -  -  -  -  .   .  .  .",
];

// The bandoneón's "variación": the theme dissolved into fast sixteenths
const VARIACION = [
  "A4  D5 F5  A5 G5  F5 E5 D5  C#5 D5 E5 F5  E5 D5 C#5 D5", // Dm
  "Eb5 G5 Bb5 G5 Eb5 D5 C5 Bb4 C#5 E5 G5 Bb5 A5 G5 F5  E5", // Eb → A7b9
];

// The Final's climax: the motif climbs a fourth, then the dominant trembles
const CLIMAX_BANDO = [
  "D5 -  .  D5 -  .  D5 -  Eb5 D5 C#5 D5 A5  -  -  -", // Bbmaj7
  "G5 -  .  G5 -  .  G5 -  Ab5 G5 F#5 G5 Bb5 -  -  -", // Eb
  "A5 -  -  -  -  -  -  -  -   -  -   -  -   -  -  -", // A7b9
  "A5 -  -  -  -  -  -  -  -   -  -   -  .   .  .  .", // A7b9, cut on beat 4
];
const CLIMAX_VIOLIN = [
  "~F5  -  -  -  -  -  -  -  -  -  -  -  A5 -  D6 -",
  "~Eb6 -  -  -  -  -  -  -  -  -  -  -  D6 -  C6 -",
  "Bb5  -  -  -  -  -  -  -  A5 -  -  -  -  -  -  -", // bowed tremolo
  "C#6  -  -  -  -  -  -  -  -  -  -  -  .  .  .  .", // bowed tremolo
];
const LINES = { A: THEME_A, B: THEME_B, D: DESCANT };

// ── Rhythms ──────────────────────────────────────────────────
// Piano: X = left hand + right hand (accent), x = right hand, o = soft right hand.
// Two versions: the second (odd bars) adds pickups into the next bar.
const PIANO = {
  "332": ["X . . . . . X . . . . . X . . .", "X . . . . . X . . . . . X . o o"],
  marc4: ["X . . . o . . . X . . . o . . .", "X . . . o . . . X . . . o . o ."],
};
// Bass: R = root, 5 = fifth above, a = a half step below the next bar's root
const BASS = {
  "332": "R . . . . . 5 . . . . . R . . .",
  marc4: "R . . . R . . . 5 . . . a . . .",
  eighths: "R . 5 . R . 5 . R . 5 . R . a .",
};
// Bandoneón chords: x = accent, o = soft
const STABS = {
  "332": ["x . . . . . x . . . . . x . . .", "x . . . . . x . . . . . x . o o"],
  marc4: ["x . . . o . . . x . . . o . . .", "x . . . o . . . x . . . o . o ."],
};
const CHICHARRA = {
  back: ". . . . x . . . . . . . x . . .", // beats 2 and 4
  eighths: ". . x . . . x . . . x . . . x .", // every offbeat
};
const GOLPE = ". . . . . . . . . . . . . . x ."; // a slap on the bass body into the next bar
const THREE_THREE_TWO = "x . . x . . x . x . . x . . x ."; // 3-3-2 in sixteenths, twice a bar
const HITS = "x . . . . . x . . . . . x . . ."; // 3-3-2 in eighths

// The grooves, eight bars per entry.
//   prog: chords; band / violin: which line (A, B or D = descant) and octave;
//   stabs, piano, bass, chicharra: rhythms; knock: bass golpes;
//   clocks: how the ticks run;
//   end: what the eighth bar does (drag = a bandoneón chord dragged into the
//        next downbeat, stop = three hits and a held chord, variacion = the fast run);
//   next: the root of the bar after the eighth, when the bass walks into something new
const PLANS = {
  marcato: [
    { prog: "A", band: "A", piano: "332", bass: "332", chicharra: "back", clocks: "beat", end: "drag" },
    { prog: "B", violin: "B", stabs: "marc4", piano: "marc4", bass: "marc4", chicharra: "back", clocks: "beat", end: "drag", next: "D2" },
    { prog: "A", band: "A", violin: "A", piano: "332", bass: "332", chicharra: "back", clocks: "eighth", end: "stop" }, // violin and bandoneón in unison
  ],
  marcato2: [
    { prog: "A", violin: "A", stabs: "332", piano: "332", bass: "332", chicharra: "back", knock: true, clocks: "eighth", end: "drag" },
    { prog: "B", band: "B", violin: "D", piano: "marc4", bass: "marc4", chicharra: "back", knock: true, clocks: "triplet", end: "variacion" },
  ],
  final: [
    { prog: "A", band: "A", bandOctave: -12, violin: "A", stabs: "332", piano: "332", bass: "332", chicharra: "back", knock: true, clocks: "eighth", end: "drag" },
    { prog: "B", band: "B", violin: "D", stabs: "332", piano: "accel", bass: "accel", chicharra: "accel", knock: true, clocks: "accel", end: "drag", next: "Bb1" },
  ],
};
// The accelerando in the Final: the piano's chords every n sixteenths, bar by bar
const ACCEL = [2, 2, 4 / 3, 4 / 3, 1, 1, 1, 1];

// The bandoneón's reed: a narrow pulse wave (30%), nasal like a free reed.
// partials[n-1] = |2·sin(nπd)/(nπ)| for a pulse of duty cycle d.
const REED = Array.from({ length: 32 }, (_, i) => Math.abs((2 * Math.sin((i + 1) * Math.PI * 0.3)) / ((i + 1) * Math.PI)));

// ── Automation ───────────────────────────────────────────────
const BANDO_CUTOFF = automation(
  [[0, 2300], [8, 2300], [12, 3300], [35, 3300], [36, 2500], [56, 2600], [72, 3200], [76, 3500], [92, 3900], [112, 3900], [114, 1800]],
  { exponential: true },
);
const PIANO_CUTOFF = automation([[0, 3000], [36, 2200], [56, 2800], [76, 3400], [92, 4000]], { exponential: true });
// The reverb: a big dark room in the quiet parts, drier when the band plays
const ROOM = automation([[0, 1.3], [11, 1.2], [12, 0.85], [35, 0.85], [36, 1.3], [55, 1.2], [56, 0.9], [76, 0.75], [111, 0.85], [112, 1.4]]);
// The clocks: up front when they're the story, further back under the band
const CLOCKS = automation([[0, 1], [11, 1], [12, 0.6], [35, 0.6], [36, 0.8], [55, 0.9], [56, 1], [75, 1], [76, 0.6], [107, 0.6], [108, 0.85], [114, 1]]);
// Phantom ticks (a dotted-eighth echo on the clocks), gone for the last tick
const ECHO = automation([[0, 0.3], [111, 0.3], [112, 0]]);

// ── Small helpers ────────────────────────────────────────────
const tr = (note, semitones) => Tone.Frequency(note).transpose(semitones).toNote();
const midi = (note) => Tone.Frequency(note).toMidi();
const clean = (note) => note.replace("~", "");

// A deterministic "random" number in [0, 1) for (a, b, c).
function hash(a, b = 0, c = 0) {
  let h = (a * 374761393 + b * 668265263 + c * 2246822519) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

// Where a clock that ticks every `period` sixteenths (the first tick at
// sixteenth number `phase`) ticks inside sixteenth number n. Returns
// [{ offset (0–1, in sixteenths), count (which tick of that clock) }].
function clockHits(n, period, phase = 0) {
  const hits = [];
  for (let k = Math.ceil((n - phase) / period - 1e-6); ; k++) {
    const offset = phase + k * period - n;
    if (offset >= 1 - 1e-6) break;
    if (offset >= -1e-6) hits.push({ offset: Math.max(0, offset), count: k });
  }
  return hits;
}

// Grid patterns with more symbols than hit() knows: the character on this step.
const grids = new Map();
function symbolAt(pattern, step) {
  if (!grids.has(pattern)) grids.set(pattern, pattern.replace(/[\s|]/g, ""));
  const p = grids.get(pattern);
  return p[step % p.length];
}

// How far (in semitones) a line leaps into the note on this step
function leapInto(line, step) {
  const here = lineAt(line, step);
  for (let s = step - 1; s >= 0; s--) {
    const before = lineAt(line, s);
    if (before) return Math.abs(midi(clean(here.note)) - midi(clean(before.note)));
  }
  return 0;
}

// Lines lean on the 3-3-2 accents
const accent = (step) => (step === 0 || step === 6 || step === 12 ? 1 : 0.86);

export function createSong() {
  const { add, dispose } = collector();

  // ── Mixing ──────────────────────────────────────────────────
  //   bandoneón, violin, piano, bass, percussion ─→ out ─→ glue compressor ─→ speakers
  //   clocks ─→ clockBus ─→ out, and a dotted-eighth echo (phantom ticks)
  //   one shared reverb, fed by send gains, returns through roomReturn
  const glue = add(new Tone.Compressor({ threshold: -16, ratio: 2, attack: 0.01, release: 0.25, knee: 8 }).toDestination());
  const out = add(new Tone.Gain(1).connect(glue));
  const roomReturn = add(new Tone.Gain(1).connect(out));
  const roomTone = add(new Tone.Filter({ type: "lowpass", frequency: 5000, rolloff: -12 }).connect(roomReturn));
  const reverb = add(new Tone.Reverb({ decay: 3, preDelay: 0.02 }).connect(roomTone));
  const toRoom = (amount) => add(new Tone.Gain(amount).connect(reverb));

  // Mono synths throw if two notes start at the same moment, so every
  // trigger claims its time first; a clash (or an out-of-order time) is skipped.
  const lastStart = new Map();
  function claim(synth, time) {
    if (time <= (lastStart.get(synth) ?? -1) + 0.004) return false;
    lastStart.set(synth, time);
    return true;
  }
  // Percussion that lands between sixteenths is queued, then played in time order.
  let queue = [];
  const later = (time, play) => queue.push([time, play]);
  function flush() {
    queue.sort((a, b) => a[0] - b[0]).forEach(([time, play]) => play(time));
    queue = [];
  }

  // ── Bandoneón ───────────────────────────────────────────────
  // Two slightly detuned reeds (a narrow pulse and a saw) for melodies,
  // plus two chord voices: short biting stabs and long breathing chords.
  // All of it goes through a "reed box": a wide bandpass (the nasal
  // honk) in parallel with a little low body, then a lowpass.
  const bandoIn = add(new Tone.Gain(1));
  const bandoHighpass = add(new Tone.Filter(130, "highpass"));
  const reed = add(new Tone.Filter({ type: "bandpass", frequency: 1250, Q: 0.6 }));
  const body = add(new Tone.Filter({ type: "lowpass", frequency: 700, rolloff: -12 }));
  const bodyLevel = add(new Tone.Gain(0.55));
  const bandoTone = add(new Tone.Filter({ type: "lowpass", frequency: 2300, rolloff: -24 }));
  const bandoPan = add(new Tone.Panner(-0.18));
  bandoIn.connect(bandoHighpass);
  bandoHighpass.chain(reed, bandoTone);
  bandoHighpass.chain(body, bodyLevel, bandoTone);
  bandoTone.chain(bandoPan, out);
  bandoPan.connect(toRoom(0.22));

  // The bellows: long notes swell, like a slowly pulled bellows
  const bellowsGain = add(new Tone.Gain(1).connect(bandoIn));
  const reedVoice = (oscillator, detune, volume) =>
    add(
      new Tone.Synth({
        oscillator,
        detune,
        envelope: { attack: 0.03, decay: 0.2, sustain: 0.82, release: 0.1 },
        volume,
      }).connect(bellowsGain),
    );
  const bandoA = reedVoice({ type: "custom", partials: REED }, -6, -12.5);
  const bandoB = reedVoice({ type: "sawtooth" }, 6, -16.5);

  const bandoStab = add(
    new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: "fatsquare", count: 3, spread: 14 },
      envelope: { attack: 0.006, decay: 0.12, sustain: 0.5, release: 0.07 },
      volume: -18,
    }).connect(bandoIn),
  );
  bandoStab.maxPolyphony = 24;

  const holdLevel = add(new Tone.Gain(1).connect(bandoIn));
  const bandoHold = add(
    new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: "fatsquare", count: 3, spread: 10 },
      envelope: { attack: 0.12, decay: 0.3, sustain: 0.9, release: 0.45 },
      volume: -22,
    }).connect(holdLevel),
  );
  bandoHold.maxPolyphony = 16; // a chord releasing + the next one + headroom

  function bellows(time, duration) {
    const g = bellowsGain.gain;
    g.cancelAndHoldAtTime(time);
    if (duration > 0.45) {
      g.linearRampToValueAtTime(0.72, time + 0.03);
      g.linearRampToValueAtTime(1, time + duration * 0.8);
    } else {
      g.linearRampToValueAtTime(0.92, time + 0.02);
    }
  }

  // One melody note on both reeds. Short notes are clipped for bite.
  function bando(time, note, length, velocity) {
    if (!claim(bandoA, time)) return;
    const duration = steps(length) * (length <= 2 ? 0.7 : 0.93);
    bandoA.triggerAttackRelease(note, duration, time, velocity);
    bandoB.triggerAttackRelease(note, duration, time, velocity);
    bellows(time, duration);
  }

  // rubato: up to this many sixteenths late on notes off the beat
  function bandoLine(time, line, step, { octave = 0, velocity = 0.8, rubato = 0, bar = 0 } = {}) {
    const n = lineAt(line, step);
    if (!n) return;
    const late = rubato && step % 4 !== 0 ? steps(rubato * hash(bar, step, 5)) : 0;
    bando(time + late, tr(clean(n.note), octave), n.length, velocity * accent(step));
  }

  const holdNotes = (chord) => [tr(chord.root, 12), ...chord.rh];
  const stabNotes = (chord) => [tr(chord.root, 24), ...chord.rh];

  function stab(time, chord, velocity, length = 1) {
    bandoStab.triggerAttackRelease(stabNotes(chord), steps(length) * 0.7, time, velocity);
  }

  // A held chord; with swell it breathes in and out like the bellows.
  function holdChord(time, chord, length, velocity, swell = false) {
    const duration = steps(length) * 0.97;
    bandoHold.triggerAttackRelease(holdNotes(chord), duration, time, velocity);
    const g = holdLevel.gain;
    g.cancelAndHoldAtTime(time);
    if (swell) {
      g.linearRampToValueAtTime(0.6, time + 0.08);
      g.linearRampToValueAtTime(1, time + duration * 0.55);
      g.linearRampToValueAtTime(0.8, time + duration);
    } else {
      g.linearRampToValueAtTime(1, time + 0.04);
    }
  }

  // The "arrastre": a chord dragged in with a fast crescendo that lands on
  // the next downbeat. Starts on the last 16ths of a bar.
  function drag(time, chord) {
    const g = holdLevel.gain;
    g.cancelAndHoldAtTime(time);
    g.linearRampToValueAtTime(0.12, time + 0.012);
    g.exponentialRampToValueAtTime(1, time + steps(3));
    bandoHold.triggerAttackRelease(holdNotes(chord), steps(3) - 0.02, time + 0.012, 0.85);
  }

  // ── Violin ──────────────────────────────────────────────────
  // A saw shaped by two body resonances, a gentle top, and vibrato that
  // blooms on long notes. "~" notes slide (portamento) from the last one.
  const violin = add(
    new Tone.Synth({
      oscillator: { type: "sawtooth" },
      envelope: { attack: 0.07, decay: 0.3, sustain: 0.85, release: 0.22 },
      volume: -16.5,
    }),
  );
  const vibrato = add(new Tone.Vibrato({ frequency: 5.6, depth: 0 }));
  const violinLevel = add(new Tone.Gain(1)); // bowed tremolo and the last fade
  const violinPan = add(new Tone.Panner(0.22));
  violin.chain(
    add(new Tone.Filter(220, "highpass")),
    add(new Tone.Filter({ type: "peaking", frequency: 520, Q: 1.4, gain: 4 })),
    add(new Tone.Filter({ type: "peaking", frequency: 2600, Q: 1.2, gain: 1 })),
    // two steep lowpasses: a saw's high notes are otherwise the brightest thing in the mix
    add(new Tone.Filter({ type: "lowpass", frequency: 3200, rolloff: -24 })),
    add(new Tone.Filter({ type: "lowpass", frequency: 3200, rolloff: -24 })),
    vibrato,
    violinLevel,
    violinPan,
    out,
  );
  violinPan.connect(toRoom(0.3));

  function fiddle(time, note, length, velocity, slide = false) {
    if (!claim(violin, time)) return;
    const duration = steps(length) * 0.96;
    violin.portamento = slide ? 0.14 : 0.02;
    violin.triggerAttackRelease(note, duration, time, velocity);
    const d = vibrato.depth;
    d.cancelAndHoldAtTime(time);
    d.linearRampToValueAtTime(0.015, time + 0.04);
    if (duration > 0.4) {
      d.linearRampToValueAtTime(0.03, time + 0.22);
      d.linearRampToValueAtTime(0.17, time + Math.min(duration, 1));
    }
  }

  // autoSlide: slide into long notes after a leap (for the themes, which
  // are written without "~")
  function violinLine(time, line, step, { octave = 0, velocity = 0.8, rubato = 0, bar = 0, autoSlide = false } = {}) {
    const n = lineAt(line, step);
    if (!n) return;
    const slide = n.note.startsWith("~") || (autoSlide && n.length >= 4 && leapInto(line, step) >= 5);
    const late = rubato && step % 4 !== 0 ? steps(rubato * hash(bar, step, 3)) : 0;
    fiddle(time + late, tr(clean(n.note), octave), n.length, velocity * accent(step), slide);
  }

  // Bowed tremolo: the bow shakes the level four times per 16th
  function tremolo(time) {
    const g = violinLevel.gain;
    g.cancelAndHoldAtTime(time);
    for (let i = 1; i <= 4; i++) g.linearRampToValueAtTime(i % 2 ? 0.45 : 1, time + steps(i / 4));
  }

  // ── Piano ───────────────────────────────────────────────────
  // FM with a 1:1 ratio: bright on the hammer, mellowing as it decays.
  const pianoTone = add(new Tone.Filter({ type: "lowpass", frequency: 3000, rolloff: -12 }));
  const pianoPan = add(new Tone.Panner(0.08));
  const piano = add(
    new Tone.PolySynth(Tone.FMSynth, {
      harmonicity: 1,
      modulationIndex: 2.2,
      oscillator: { type: "sine" },
      modulation: { type: "sine" },
      envelope: { attack: 0.003, decay: 1.6, sustain: 0, release: 0.25 },
      modulationEnvelope: { attack: 0.003, decay: 0.35, sustain: 0.15, release: 0.25 },
      volume: -18.5,
    }),
  );
  piano.maxPolyphony = 40; // the accelerando and tremolos stack up short notes
  piano.chain(add(new Tone.Filter(45, "highpass")), pianoTone, pianoPan, out);
  pianoPan.connect(toRoom(0.25));

  function pianoHit(time, chord, { velocity = 0.8, lh = true, rh = true, length = 2 } = {}) {
    const duration = steps(length);
    if (lh) piano.triggerAttackRelease([chord.root, tr(chord.root, 12)], duration, time, velocity * 0.75);
    if (rh) piano.triggerAttackRelease(chord.rh, duration, time, velocity);
  }

  // A soft rolled chord, bottom to top
  function pianoRoll(time, chord, velocity) {
    holdNotes(chord).forEach((note, i) => piano.triggerAttackRelease(note, steps(14), time + i * 0.035, velocity * (1 - i * 0.06)));
  }

  function pianoLine(time, line, step, octave, velocity) {
    const n = lineAt(line, step);
    if (n) piano.triggerAttackRelease(tr(clean(n.note), octave), steps(n.length) * 0.9, time, velocity * accent(step));
  }

  // ── Double bass, pizzicato ──────────────────────────────────
  // A saw through a filter that opens and closes fast: the "thump".
  const bass = add(
    new Tone.MonoSynth({
      oscillator: { type: "sawtooth" },
      filter: { type: "lowpass", rolloff: -24, Q: 1.4 },
      envelope: { attack: 0.009, decay: 0.8, sustain: 0, release: 0.12 },
      filterEnvelope: { attack: 0.006, decay: 0.14, sustain: 0.15, release: 0.12, baseFrequency: 110, octaves: 2.6 },
      volume: -12.5,
    }),
  );
  bass.chain(add(new Tone.Filter(32, "highpass")), out);

  function pluck(time, note, velocity = 0.9, length = 4) {
    if (claim(bass, time)) bass.triggerAttackRelease(note, steps(length) * 0.95, time, velocity);
  }

  function bassLine(time, line, step, octave, velocity) {
    const n = lineAt(line, step);
    if (n) pluck(time, tr(clean(n.note), octave), velocity * accent(step), n.length);
  }

  // A golpe: the player slaps the strings against the body
  const knockSynth = add(
    new Tone.MembraneSynth({
      pitchDecay: 0.025,
      octaves: 2.5,
      oscillator: { type: "sine" },
      envelope: { attack: 0.001, decay: 0.12, sustain: 0, release: 0.05 },
      volume: -16,
    }),
  );
  knockSynth.chain(add(new Tone.Filter({ type: "lowpass", frequency: 1800 })), out);
  function knock(time, velocity = 0.7, note = "A1") {
    if (claim(knockSynth, time)) knockSynth.triggerAttackRelease(note, "16n", time, velocity);
  }

  // ── Chicharra ───────────────────────────────────────────────
  // A scratch "behind the bridge": four tiny bursts of filtered noise in
  // 50 ms, so it chatters ("krrk") instead of hissing.
  const scratch = add(
    new Tone.NoiseSynth({
      noise: { type: "pink" },
      envelope: { attack: 0.001, decay: 0.012, sustain: 0, release: 0.02 },
      volume: -2,
    }),
  );
  scratch.chain(
    add(new Tone.Filter({ type: "bandpass", frequency: 2300, Q: 1.3 })),
    add(new Tone.Filter({ type: "lowpass", frequency: 5000, rolloff: -24 })),
    add(new Tone.Panner(0.3)),
    out,
  );
  function chicharra(time, velocity = 0.7) {
    [0, 0.017, 0.033, 0.052].forEach((offset, i) => {
      const t = time + offset;
      if (claim(scratch, t)) scratch.triggerAttackRelease(0.012, t, velocity * [1, 0.7, 0.85, 0.5][i]);
    });
  }

  // ── The clocks ──────────────────────────────────────────────
  // tick: a click of bandpassed noise (left). tock: a tiny wooden
  // pitch-drop (right). chime: an FM bell, for the clocks striking.
  const clockBus = add(new Tone.Gain(1).connect(out));
  clockBus.connect(toRoom(0.25));
  const echoTone = add(new Tone.Filter({ type: "lowpass", frequency: 4000, rolloff: -12 }).connect(out));
  const echo = add(new Tone.FeedbackDelay({ delayTime: "8n.", feedback: 0.3, wet: 1 }).connect(echoTone));
  const echoSend = add(new Tone.Gain(0.3).connect(echo));
  clockBus.connect(echoSend);

  const tickSynth = add(
    new Tone.NoiseSynth({
      noise: { type: "white" },
      envelope: { attack: 0.001, decay: 0.014, sustain: 0, release: 0.02 },
      volume: -5,
    }),
  );
  tickSynth.chain(
    add(new Tone.Filter({ type: "bandpass", frequency: 3300, Q: 3 })),
    add(new Tone.Filter({ type: "lowpass", frequency: 5500, rolloff: -24 })),
    add(new Tone.Panner(-0.45)),
    clockBus,
  );
  const tockSynth = add(
    new Tone.MembraneSynth({
      pitchDecay: 0.01,
      octaves: 1.5,
      oscillator: { type: "sine" },
      envelope: { attack: 0.001, decay: 0.07, sustain: 0, release: 0.03 },
      volume: -16,
    }),
  );
  tockSynth.chain(add(new Tone.Filter(250, "highpass")), add(new Tone.Panner(0.4)), clockBus);

  const chime = add(
    new Tone.PolySynth(Tone.FMSynth, {
      harmonicity: 3.5,
      modulationIndex: 3.5,
      oscillator: { type: "sine" },
      modulation: { type: "sine" },
      envelope: { attack: 0.002, decay: 2.8, sustain: 0, release: 1.2 },
      modulationEnvelope: { attack: 0.002, decay: 0.5, sustain: 0.15, release: 0.8 },
      volume: -18,
    }),
  );
  chime.maxPolyphony = 12;
  chime.chain(add(new Tone.Filter({ type: "lowpass", frequency: 4500, rolloff: -24 })), clockBus);

  function tick(time, velocity = 0.5) {
    if (claim(tickSynth, time)) tickSynth.triggerAttackRelease(0.012, time, velocity);
  }
  function tock(time, note, velocity = 0.5) {
    if (claim(tockSynth, time)) tockSynth.triggerAttackRelease(note, 0.03, time, velocity);
  }
  const strike = (time, notes, velocity = 0.5) => chime.triggerAttackRelease(notes, 2.2, time, velocity);

  // Each clock works out its own ticks from the sixteenth number n, so it
  // keeps its place however you jump around the song.
  function ticks(time, n, period, phase, velocity, accents = null) {
    for (const { offset } of clockHits(n, period, phase)) {
      const v = accents && offset === 0 ? (hit(accents, n % 16) ? velocity : velocity * 0.55) : velocity;
      later(time + steps(offset), (t) => tick(t, v));
    }
  }
  // The pendulum: tick-tock on two pitches
  function pendulum(time, n, period, velocity) {
    for (const { offset, count } of clockHits(n, period, 0)) {
      later(time + steps(offset), (t) => tock(t, count % 2 ? "D5" : "G5", velocity * (count % 2 ? 0.8 : 1)));
    }
  }
  // The broken clock: every five sixteenths, and late by a different amount each time
  function brokenClock(time, n, velocity) {
    for (const { offset, count } of clockHits(n, 5, 2)) {
      later(time + steps(offset + 0.15 + 0.3 * hash(count, 1, 9)), (t) => tock(t, "C6", velocity));
    }
  }

  // ── Transitions ─────────────────────────────────────────────
  // Swell: noise rising through a bandpass, like a long breath in.
  const swellFilter = add(new Tone.Filter({ type: "bandpass", frequency: 400, Q: 1.2 }));
  const swellNoise = add(
    new Tone.NoiseSynth({
      noise: { type: "white" },
      envelope: { attack: 1, attackCurve: "exponential", decay: 0.05, sustain: 1, release: 0.08 },
      volume: -16,
    }),
  );
  swellNoise.chain(swellFilter, add(new Tone.Filter({ type: "lowpass", frequency: 6000 })), out);
  swellFilter.connect(toRoom(0.4));

  function swell(time, length) {
    swellNoise.envelope.attack = length;
    const f = swellFilter.frequency;
    f.cancelAndHoldAtTime(time);
    f.exponentialRampToValueAtTime(300, time + 0.01);
    f.exponentialRampToValueAtTime(4000, time + length);
    swellNoise.triggerAttackRelease(length, time);
  }

  // Winding the big clock: three pulls of a ratchet, then the spring catches.
  function windUp(time, step) {
    const pull = Math.floor(step / 4);
    const click = step % 4;
    if (pull < 3 && click < 3) {
      for (const offset of [0, 0.5]) later(time + steps(offset), (t) => tick(t, 0.3 + 0.12 * click + 0.06 * pull));
    }
    if (step === 12) later(time, (t) => knock(t, 0.6, "E2"));
  }

  // ── Sections ────────────────────────────────────────────────
  // Each gets { time, bar, step, n, section }: n is the sixteenth number
  // from the start of the song, section.bar counts from the section start.

  function tickSection({ time, bar, step, n, section }) {
    const sb = section.bar;
    const written = PROG.T[sb];
    const chord = at(written, step);
    pendulum(time, n, 4, 0.55);
    if (sb < 8) {
      // Every clock at its own speed
      ticks(time, n, 3, 1, 0.45); // the pocket watch, every dotted eighth
      if (sb >= 2) brokenClock(time, n, 0.35);
      // Bar 4: a clock strikes three, in 3-3-2
      if (sb === 4 && hit(HITS, step)) strike(time, [["A4"], ["F4"], ["D4"]][step / 6], 0.4);
      // The bandoneón alone: left-hand chords breathing under a slow line
      if (step === 0 || (step === 8 && written.then)) holdChord(time, chord, written.then ? 8 : 16, 0.6, true);
      bandoLine(time, TICK_LINE[sb], step, { velocity: 0.75, rubato: 0.35, bar });
    } else {
      // The clocks fall into step, and the bandoneón bites out 3-3-2 chords
      const k = sb - 8;
      if (k < 2) ticks(time, n, 3, 1, 0.4);
      else if (hit(THREE_THREE_TWO, step)) later(time, (t) => tick(t, step % 8 === 0 ? 0.6 : 0.4));
      const v = 0.6 + k * 0.12; // as loud as the solo from the start, then louder
      if (hit(HITS, step)) stab(time, chord, v);
      if (k === 3 && step === 15) stab(time, chord, v * 0.7);
      bandoLine(time, TICK_LINE[sb], step, { velocity: 0.8 });
      if (k === 3 && step === 0) swell(time, steps(16));
      if (k === 3 && step === 13) drag(time, chord);
    }
  }

  // The clocks under the band
  function grooveClocks(kind, time, n, pb) {
    pendulum(time, n, 4, 0.45);
    if (kind === "beat") ticks(time, n, 3, 1, 0.35); // drifting against the beat
    if (kind === "eighth") {
      ticks(time, n, 2, 1, 0.3); // on the offbeat sixteenths
      brokenClock(time, n, 0.3);
    }
    if (kind === "triplet") ticks(time, n, 4 / 3, 0, 0.32);
    if (kind === "accel") {
      ticks(time, n, ACCEL[pb], 0, 0.32, THREE_THREE_TWO);
      if (pb >= 6) ticks(time, n, 2 / 3, 1 / 3, 0.2);
    }
  }

  // The band. Plays one bar (pb, 0–7) of an eight-bar plan entry.
  function groove({ time, bar, step, n }, phrase, pb) {
    const prog = PROG[phrase.prog];
    const chord = at(prog[pb], step);
    const nextRoot = pb === 7 && phrase.next ? phrase.next : prog[(pb + 1) % prog.length].root;
    const ending = pb === 7 ? phrase.end : null;
    const variacion = phrase.end === "variacion" && pb >= 6;
    const stopping = ending === "stop" || variacion;

    grooveClocks(phrase.clocks, time, n, pb);
    if (pb === 0 && step === 0) strike(time, ["D5", "A5"], 0.4);

    // Chicharra and golpes
    if (phrase.chicharra) {
      const pattern = phrase.chicharra === "accel" ? (pb >= 4 ? "eighths" : "back") : phrase.chicharra;
      if (hit(CHICHARRA[pattern], step) && !(ending === "stop" && step > 12)) later(time, (t) => chicharra(t, 0.7));
    }
    if (phrase.knock && hit(GOLPE, step) && !stopping) later(time, (t) => knock(t, 0.55));

    if (stopping) {
      // Three hits in 3-3-2; the last one rings (stop) or the run takes over (variación)
      if (hit(HITS, step)) {
        const last = ending === "stop" && step === 12;
        pianoHit(time, chord, { velocity: 0.95, length: last ? 4 : 3 });
        stab(time, chord, 0.9, last ? 2 : 1);
        pluck(time, chord.root, 1, 4);
        later(time, (t) => knock(t, 0.7));
        if (last) {
          holdChord(time, chord, 4, 0.6);
          strike(time, ["A4", "E5"], 0.45);
        }
      }
    } else {
      // Piano
      if (phrase.piano === "accel") {
        // The accelerando: right-hand chords every 8th, then triplet, then 16th
        for (const { offset } of clockHits(n, ACCEL[pb], 0)) {
          const strong = offset === 0 && hit(HITS, step);
          piano.triggerAttackRelease(chord.rh, steps(0.7), time + steps(offset), strong ? 0.85 : 0.45);
        }
        if (hit(HITS, step)) piano.triggerAttackRelease([chord.root, tr(chord.root, 12)], steps(2), time, 0.65);
      } else {
        const s = symbolAt(PIANO[phrase.piano][pb % 2], step);
        if (s === "X") pianoHit(time, chord, { velocity: 0.85 });
        if (s === "x") pianoHit(time, chord, { velocity: 0.75, lh: false });
        if (s === "o") pianoHit(time, chord, { velocity: 0.42, lh: false, length: 1 });
      }

      // Bass
      const pattern = phrase.bass === "accel" ? (pb >= 4 ? "eighths" : "332") : phrase.bass;
      const b = symbolAt(BASS[pattern], step);
      if (b === "R") pluck(time, chord.root, step % 8 === 0 ? 0.95 : 0.8, 4);
      if (b === "5") pluck(time, fifthOf(chord), 0.75, 4);
      if (b === "a") pluck(time, nextRoot === chord.root ? fifthOf(chord) : tr(nextRoot, -1), 0.7, 2);

      // Bandoneón chords
      if (phrase.stabs) {
        const v = hit(STABS[phrase.stabs][pb % 2], step);
        if (v) stab(time, chord, v === 1 ? 0.8 : 0.45);
      }
    }

    // Melodies
    if (variacion) bandoLine(time, VARIACION[pb - 6], step, { velocity: 0.78 });
    else if (phrase.band) bandoLine(time, LINES[phrase.band][pb], step, { octave: phrase.bandOctave ?? 0, velocity: 0.82 });
    if (phrase.violin && !variacion) {
      violinLine(time, LINES[phrase.violin][pb], step, { octave: phrase.violinOctave ?? 0, velocity: 0.8, autoSlide: true });
    }

    // Into the next phrase
    if (ending === "drag" && step === 13) drag(time, chord);
    if (variacion && pb === 6 && step === 0) swell(time, steps(32));
    if (variacion && pb === 7 && step === 13) drag(time, chord);
  }

  function grooveSection(ctx) {
    const { section } = ctx;
    const plan = PLANS[section.plan];
    groove(ctx, plan[Math.floor(section.bar / 8)], section.bar % 8);
  }

  // Arpeggio for the piano in the Lament's second phrase (index into holdNotes)
  const LAMENT_ARP = [0, null, 1, null, 2, null, 3, null, 2, null, 3, null, 1, null, 2, null];

  function lament({ time, bar, step, n, section }) {
    const sb = section.bar;
    if (sb < 16) {
      const pb = sb % 8;
      const second = sb >= 8;
      const written = PROG.L[pb];
      const chord = at(written, step);
      if (step === 0 || (step === 8 && written.then)) {
        holdChord(time, chord, written.then ? 8 : 16, second ? 0.55 : 0.45, true);
        pluck(time, chord.root, 0.85, 8);
      }
      if (second && step === 8 && !written.then) pluck(time, fifthOf(chord), 0.55, 6);
      // Piano: a soft rolled chord every other bar, then flowing arpeggios
      if (!second && step === 0 && pb % 2 === 0) pianoRoll(time, chord, 0.42);
      if (second && LAMENT_ARP[step] !== null) {
        piano.triggerAttackRelease(holdNotes(chord)[LAMENT_ARP[step]], steps(3), time, step === 0 ? 0.42 : 0.3);
      }
      violinLine(time, (second ? LAMENT_2 : LAMENT_1)[pb], step, { velocity: second ? 0.85 : 0.75, rubato: 0.4, bar });
      // The clocks slow down: a pendulum every half note, and one wayward clock
      pendulum(time, n, 8, 0.4);
      ticks(time, n, 7, 3, 0.28);
      if (pb === 0 && step === 0) strike(time, second ? ["A4", "D5"] : ["D5"], 0.38);
    } else {
      // The violin sinks while someone winds the big clock
      const k = sb - 16;
      const chord = PROG.W[k];
      if (step === 0) {
        holdChord(time, chord, 16, 0.42, true);
        pluck(time, chord.root, 0.75, 8);
      }
      violinLine(time, WIND[k], step, { velocity: 0.72 - k * 0.04, rubato: 0.3, bar });
      pendulum(time, n, k < 2 ? 8 : 4, 0.4);
      if (k < 3) ticks(time, n, 7, 3, 0.28);
      else windUp(time, step);
    }
  }

  function clockwork({ time, bar, step, n, section }) {
    const sb = section.bar;
    const cycle = Math.floor(sb / 4); // a new voice enters every cycle
    const cb = sb % 4;

    // The ticks speed up every four bars: tick-tock, eighths, triplets, sixteenths
    brokenClock(time, n, 0.3);
    if (cycle === 0) ticks(time, n, 4, 2, 0.45);
    if (cycle === 1) ticks(time, n, 2, 0, 0.4);
    if (cycle === 2) ticks(time, n, 4 / 3, 0, 0.38);
    if (cycle >= 3) ticks(time, n, 1, 0, 0.42, THREE_THREE_TWO);
    if (cycle === 4 && cb >= 2) ticks(time, n, 2 / 3, 1 / 3, 0.22);
    pendulum(time, n, cycle === 4 ? 2 : 4, 0.45);
    if (cb === 0 && step === 0) {
      strike(time, [["D5"], ["A4"], ["D5", "F5"], ["A4", "D5", "A5"], ["A4", "C#5", "E5"]][cycle], 0.3 + cycle * 0.05);
    }

    if (cycle < 4) {
      // The fugue: subject in the bass, piano, bandoneón, violin in turn;
      // whoever had it before plays the countersubject or the rhythm.
      const chord = PROG.F[cb];
      const S = SUBJECT[cb];
      const CS = COUNTER[cb];
      if (cycle === 0) bassLine(time, S, step, -24, 0.95);
      if (cycle === 1) pianoLine(time, S, step, -12, 0.75);
      if (cycle === 2) bandoLine(time, S, step, { velocity: 0.8 });
      if (cycle === 3) violinLine(time, S, step, { octave: 12, velocity: 0.85, autoSlide: true });
      if (cycle === 2) pianoLine(time, CS, step, -24, 0.55);
      if (cycle === 3) bandoLine(time, CS, step, { octave: -12, velocity: 0.62 });
      if (cycle >= 1) {
        const b = symbolAt(BASS["332"], step);
        if (b === "R") pluck(time, chord.root, 0.85, 4);
        if (b === "5") pluck(time, fifthOf(chord), 0.7, 4);
      }
      if (cycle === 3) {
        const s = symbolAt(PIANO["332"][cb % 2], step);
        if (s === "X") pianoHit(time, chord, { velocity: 0.55 });
        if (s === "o") pianoHit(time, chord, { velocity: 0.3, lh: false, length: 1 });
      }
      if (cycle === 3 && hit(CHICHARRA.back, step)) later(time, (t) => chicharra(t, 0.45));
    } else {
      // Everything piles up on an A pedal; the last beat breaks off into a drag
      const chord = PROG.P[cb];
      const grow = (cb * 16 + step) / 60;
      if (cb === 3 && step > 12) {
        if (step === 13) drag(time, chord);
        return;
      }
      const every = cb < 2 ? 2 : 1;
      if (step % every === 0) pluck(time, "A1", 0.5 + grow * 0.4 + (step % 4 === 0 ? 0.1 : 0), every * 2);
      if (hit(HITS, step) || (cb >= 2 && step % 2 === 0)) {
        const strong = hit(HITS, step);
        pianoHit(time, chord, { velocity: (strong ? 0.6 : 0.35) + grow * 0.3, lh: strong, length: 1 });
        stab(time, chord, (strong ? 0.55 : 0.3) + grow * 0.35);
      }
      if (hit(CHICHARRA.back, step)) later(time, (t) => chicharra(t, 0.5 + grow * 0.3));
      violinLine(time, CLIMB[cb], step, { velocity: 0.75 + grow * 0.15 });
      if (cb === 2 && step === 0) swell(time, steps(28));
      if (cb >= 2 && hit(HITS, step)) strike(time, ["A5"], 0.25 + grow * 0.15);
      if (cb === 3 && step === 12) later(time, (t) => knock(t, 0.8));
    }
  }

  // The Final's last bars: 108–111 climax, 112 the last chord, 115 the tick
  function climax({ time, step, n }, k) {
    const chord = at(PROG.X[k], step);
    if (k === 3 && step >= 12) return; // the breath before the last chord: silence

    ticks(time, n, 1, 0, 0.4, THREE_THREE_TWO);
    if (k >= 2) ticks(time, n, 2 / 3, 1 / 3, 0.25);
    pendulum(time, n, k >= 2 ? 2 : 4, 0.5);
    bandoLine(time, CLIMAX_BANDO[k], step, { velocity: 0.9 });
    violinLine(time, CLIMAX_VIOLIN[k], step, { velocity: 0.9 });

    if (k < 2) {
      // Tutti hits in 3-3-2, the motif a fourth higher each bar
      if (k === 0 && step === 0) strike(time, ["D5", "A5"], 0.5);
      if (hit(HITS, step)) {
        pianoHit(time, chord, { velocity: 0.95, length: 3 });
        stab(time, chord, 0.95);
        pluck(time, chord.root, 1, 5);
        later(time, (t) => knock(t, 0.75));
      }
      if (k === 1 && step >= 14) {
        pianoHit(time, chord, { velocity: 0.6, lh: false, length: 1 });
        stab(time, chord, 0.6);
      }
      if (hit(CHICHARRA.back, step)) later(time, (t) => chicharra(t, 0.8));
    } else {
      // The dominant trembles and grows: piano and violin tremolo, bass in sixteenths
      const grow = ((k - 2) * 16 + step) / 28;
      if (k === 2 && step === 0) {
        bandoHold.triggerAttackRelease(holdNotes(A7b9), steps(28), time, 0.8);
        const g = holdLevel.gain;
        g.cancelAndHoldAtTime(time);
        g.linearRampToValueAtTime(0.3, time + 0.05);
        g.linearRampToValueAtTime(1, time + steps(28));
        swell(time, steps(28));
      }
      if (k === 3 && step === 0) strike(time, ["A4", "E5"], 0.45);
      if (step % 2 === 0) piano.triggerAttackRelease([chord.root, tr(chord.root, 12)], steps(1), time, 0.3 + grow * 0.45);
      else piano.triggerAttackRelease(chord.rh, steps(1), time, 0.3 + grow * 0.5);
      pluck(time, "A1", 0.45 + grow * 0.5, 1);
      tremolo(time);
      if (step % 4 === 2) later(time, (t) => chicharra(t, 0.4 + grow * 0.4));
    }
  }

  function ending({ time, step }, k) {
    if (k === 0 && step === 0) {
      // The last chord: everyone on D minor, the bell strikes, and it all rings away
      piano.triggerAttackRelease(["D1", "D2", "A3", "D4", "F4", "A4", "D5"], steps(40), time, 0.7);
      bandoStab.triggerAttackRelease(["D4", "F4", "A4", "D5"], steps(1), time, 0.9);
      bandoHold.triggerAttackRelease(["D3", "A3", "D4", "F4", "A4"], steps(38), time, 0.85);
      const g = holdLevel.gain;
      g.cancelAndHoldAtTime(time);
      g.linearRampToValueAtTime(1, time + 0.03);
      g.linearRampToValueAtTime(0.5, time + steps(16));
      g.linearRampToValueAtTime(0, time + steps(38));
      const v = violinLevel.gain;
      v.cancelAndHoldAtTime(time);
      v.linearRampToValueAtTime(1, time + 0.02);
      v.linearRampToValueAtTime(0.4, time + steps(24));
      v.linearRampToValueAtTime(0, time + steps(38));
      fiddle(time, "D6", 38, 0.85);
      pluck(time, "D2", 1, 16);
      later(time, (t) => knock(t, 0.9, "D2"));
      strike(time, ["D4", "A4", "D5"], 0.6);
    }
    // One last tick, alone
    if (k === 3 && step === 0) later(time, (t) => tick(t, 0.8));
  }

  function final(ctx) {
    const sb = ctx.section.bar;
    if (sb < 16) groove(ctx, PLANS.final[Math.floor(sb / 8)], sb % 8);
    else if (sb < 20) climax(ctx, sb - 16);
    else ending(ctx, sb - 20);
  }

  const PLAY = { tick: tickSection, groove: grooveSection, lament, clockwork, final };

  // ── The conductor: runs on every 16th note ──────────────────
  add(
    everyStep(({ time, bar, step }) => {
      if (bar >= info.length) return;
      const section = sectionAt(info, bar);
      const n = bar * 16 + step;
      const position = bar + step / 16;

      // Follow the automation lanes
      const glide = steps(1);
      bandoTone.frequency.rampTo(BANDO_CUTOFF(position), glide, time);
      pianoTone.frequency.rampTo(PIANO_CUTOFF(position), glide, time);
      roomReturn.gain.rampTo(ROOM(position), glide, time);
      clockBus.gain.rampTo(CLOCKS(position), glide, time);
      echoSend.gain.rampTo(ECHO(position), glide, time);

      PLAY[section.type]({ time, bar, step, n, section });
      flush();
    }),
  );

  return dispose;
}
