// ─────────────────────────────────────────────────────────────
//  Saffron Courtyard: rumba flamenca in A Phrygian, 112 bpm.
//
//  A warm courtyard at dusk. One nylon guitar strums the rumba (down,
//  chick-up, down-up, chick-up), a second one plays the tunes and the
//  fast picado runs, two groups of people clap along in interlocking
//  patterns (palmas), someone sits on a cajón, and a bass keeps it round.
//
//  The harmony is the Andalusian cadence, Am → G → F → E. It lands on
//  E major, whose F and G# give flamenco its Phrygian-dominant sound.
//  The falseta (the guitar solo) moves to A Phrygian (A Bb C D E F G)
//  and its own cadence, Dm → C → Bb → A, which ends on A major. Theme 2
//  turns to the sunny relative key, C major. The song ends the
//  flamenco way: a roll on Bb falling a half step onto A major.
//
//  Form (bars):
//     0  Intro        solo guitar: rubato phrases over held chords, then a
//                     rasgueado (a fast strummed roll) and the first claps
//     8  Groove       the rumba strum, cajón and palmas; the bass joins at 12
//    16  Theme        the main tune over Am-G-F-E twice, then the chorus
//                     (F-G-Am-Am-F-G-E-E) with a pushier strum
//    32  Falseta      the guitar solo: sextuplet arpeggios over Am-Bb, then
//                     picado runs over Bb-A and Dm-C-Bb-A; everyone stops
//                     together on beat 3 of the last bar (a "remate")
//    48  Theme 2      a new tune in C major, fuller claps
//    64  Break        palmas and cajón only; at bar 72 the guitar comes back
//                     on E-F over an E pedal and the tune is teased
//    76  Final Theme  the tune in thirds as strings fade in, the chorus in
//                     octaves, then a picado climax
//   100  Coda         the tune once more, a broad Andalusian cadence, a long
//                     rasgueado on Bb and a big final strum on A major
//
//  The guitars are short FM plucks, not Tone.PluckSynth: in Tone 15 the
//  PluckSynth's comb filter rounds its delay to whole samples (high notes
//  drift out of tune) and it needs an AudioWorklet. Strums are faked by
//  plucking the six strings a few milliseconds apart (up-strokes run high
//  to low), and each string rings until just before the next stroke that
//  hits it, so the guitar never needs more than about six voices at once.
//
//  Like Gravity Well, one conductor function runs on every 16th note (at
//  the bottom) and works everything out from (bar, step, section), so
//  playback can start at any section.
// ─────────────────────────────────────────────────────────────
import * as Tone from "tone";
import { automation, collector, everyStep, hit, lineAt, noteAt, sectionAt, steps } from "../lib/music.js";

export const info = {
  title: "Saffron Courtyard",
  description:
    "Rumba flamenca in A Phrygian: strummed nylon guitar and rasgueados, picado runs, interlocking palmas, cajón and a warm bass, with a turn to C major.",
  style: "Rumba flamenca", // a short label for the song list
  bpm: 112,
  tags: ["uplifting", "acoustic", "global", "groovy", "opus-5-5-extra"],
  length: 112, // bars: 112 × 240 / 112 = 4:00
  sections: [
    { name: "Intro", start: 0, type: "intro" },
    { name: "Groove", start: 8, type: "groove" },
    { name: "Theme", start: 16, type: "theme" },
    { name: "Falseta", start: 32, type: "falseta" },
    { name: "Theme 2", start: 48, type: "theme2" },
    { name: "Break", start: 64, type: "break" },
    { name: "Final Theme", start: 76, type: "final" },
    { name: "Coda", start: 100, type: "coda" },
  ],
};

// ── Harmony ──────────────────────────────────────────────────
// Scales (pitch classes, C = 0) the second lead voice harmonizes in.
const MINOR = [9, 11, 0, 2, 4, 5, 7]; //          A B  C  D E F G
const HARMONIC = [9, 11, 0, 2, 4, 5, 8]; //       A B  C  D E F G#  (over E)
const PHRYGIAN = [9, 10, 0, 2, 4, 5, 7]; //       A Bb C  D E F G
const PHRYGIAN_DOMINANT = [9, 10, 1, 2, 4, 5, 7]; // A Bb C# D E F G

// strings: guitar voicing, low E string → high E string (null = not played)
// root, third: for the bass (third 3 = minor, 4 = major)
// pad: the strings-section voicing
const CHORDS = {
  Am: { strings: [null, "A2", "E3", "A3", "C4", "E4"], root: "A", third: 3, pad: ["A3", "C4", "E4", "A4"], scale: MINOR },
  G: { strings: ["G2", "B2", "D3", "G3", "B3", "G4"], root: "G", third: 4, pad: ["G3", "B3", "D4", "G4"], scale: MINOR },
  F: { strings: ["F2", "C3", "F3", "A3", "C4", "F4"], root: "F", third: 4, pad: ["F3", "A3", "C4", "F4"], scale: MINOR },
  E: { strings: ["E2", "B2", "E3", "G#3", "B3", "E4"], root: "E", third: 4, pad: ["E3", "G#3", "B3", "E4"], scale: HARMONIC },
  E7: { strings: ["E2", "B2", "D3", "G#3", "B3", "E4"], root: "E", third: 4, pad: ["G#3", "B3", "D4", "E4"], scale: HARMONIC },
  Em: { strings: ["E2", "B2", "E3", "G3", "B3", "E4"], root: "E", third: 3, pad: ["E3", "G3", "B3", "E4"], scale: MINOR },
  Dm: { strings: [null, null, "D3", "A3", "D4", "F4"], root: "D", third: 3, pad: ["D3", "F3", "A3", "D4"], scale: MINOR },
  C: { strings: [null, "C3", "E3", "G3", "C4", "E4"], root: "C", third: 4, pad: ["E3", "G3", "C4", "E4"], scale: MINOR },
  Bb: { strings: [null, "Bb2", "F3", "Bb3", "D4", "F4"], root: "Bb", third: 4, pad: ["F3", "Bb3", "D4", "F4"], scale: PHRYGIAN },
  A: { strings: [null, "A2", "E3", "A3", "C#4", "E4"], root: "A", third: 4, pad: ["E3", "A3", "C#4", "E4"], scale: PHRYGIAN_DOMINANT },
};

const CADENCE = ["Am", "G", "F", "E"]; // the Andalusian cadence
const CHORUS = ["F", "G", "Am", "Am", "F", "G", "E", "E"];

// One chord per bar for the whole song (null = no chord).
const CHART = [
  ...["Am", "Am", "Am", "Am", "F", "F", "E", "E"], //            0 Intro
  ...CADENCE, ...CADENCE, //                                       8 Groove
  ...CADENCE, ...CADENCE, ...CHORUS, //                           16 Theme
  ...["Am", "Bb", "Am", "Bb", "Dm", "C", "Bb", "A"], //           32 Falseta: arpeggios
  ...["Bb", "A", "Bb", "A", "Dm", "C", "Bb", "A"], //             40          picado
  ...["C", "G", "Am", "Em", "F", "C", "Dm", "G"], //              48 Theme 2
  ...["C", "E7", "Am", "G", "F", "G", "E", "E"], //               56
  ...Array(8).fill(null), "E", "F", "E", "E", //                  64 Break (E-F-E over an E pedal)
  ...CADENCE, ...CADENCE, ...CHORUS, ...CADENCE, ...CADENCE, //   76 Final Theme
  ...CADENCE, ...CADENCE, "Bb", "A", "A", "A", //                100 Coda
];

// ── Melodies ─────────────────────────────────────────────────
// One line per bar, one token per 16th ("|" marks the beats): a note,
// "-" to hold, "." for silence. Notes joined by ":" share their slot
// evenly, which is how the fast picado runs are written:
// "F5:E5:D5:C5 -" is four 32nd notes, "A4:D5:F5 -" a 16th-note triplet.

// The main tune. Its hook: up the A minor chord, a syncopated high A
// on the last 16th of beat 2, then down through G and F.
const THEME_A = [
  "A4 - C5 - | E5 - . A5 | - - G5 F5 | - E5 - -", //                         Am
  "D5 - - - | . . B4 - | D5 - G5 - | F5 - D5 -", //                          G
  "C5 - - - | . . A4 - | C5 - F5 - | E5 - C5 -", //                          F
  "B4 - - G#4 | - - E4 - | . . F4:G#4:A4:B4 - | C5:B4:A4:G#4 - . .", //       E
  "A4 - C5 - | E5 - . A5 | - - G5 F5 | - E5 - -", //                         Am
  "D5 - - - | . . B4 - | D5 - G5 - | A5 - B5 -", //                          G
  "A5 - - - | F5 - - - | C5 - F5 - | E5 D5 - -", //                          F
  "E5:F5:E5:D5 - C5:B4:A4:G#4 - | A4 - B4 - | G#4 - - - | . . . .", //       E
];

// The chorus: long high notes, each bar a step lower.
const THEME_B = [
  "A5 - - - | - - G5 A5 | - - G5 - | F5 - - -", //                           F
  "G5 - - - | - - F5 G5 | - - F5 - | E5 - D5 -", //                          G
  "E5 - - - | - - - - | . . C5 - | D5 - E5 -", //                            Am
  "C5 - - - | A4 - - - | . . . . | . . E5:F5:G5 -", //                       Am
  "A5 - - - | - - G5 A5 | - - G5 - | F5 - A5 -", //                          F
  "B5 - - - | - - A5 B5 | - - A5 - | G5 - F5 -", //                          G
  "G#5 - - - | - - F5 E5 | - - D5 - | C5 - B4 -", //                         E
  "A5:G#5:F5:E5 - D5:C5:B4:A4 - | G#4 - - - | - - - - | . . . .", //          E
];

// The intro: free phrases played with rubato (see INTRO_RUBATO).
const INTRO_LEAD = [
  ". . . . | E5 - - - | F5 - E5 - | D5 - C5 -", //                           Am
  "Bb4 - - - | C5 Bb4 A4 - | - - - - | - - . .", //                          Am
  ". . . . | A4:C5:E5 - A5 - | - - G5 - | F5 - E5 -", //                     Am
  "F5:E5:D5:C5 - Bb4:A4:G4:F4 - | E4 - - - | - - - - | - - - -", //           Am
  ". . . . | C5 - - - | D5 - C5 - | A4 - C5 -", //                           F
  "F5 - - - | E5 - - - | D5:E5:F5 - G5 - | A5 - - -", //                     F
  "G#5 - - - | F5 - - - | E5 - D5 - | C5 - B4 -", //                         E
  "A4:G#4:F4:E4 - - - | . . . . | . . . . | . . . .", //                     E
];
// How much each intro bar bends time: slow start, rushing middle,
// broad ending. 0 = strictly in time.
const INTRO_RUBATO = [0.35, 0.25, 0.4, 0.3, 0.35, 0.3, 0.35, 0.15];

// Falseta, first half: the top note of each beat. The guitar fills in
// a six-note arpeggio under it (thumb, index, middle, ring, middle, index).
const FALSETA_TOP = [
  ["E5", "E5", "F5", "E5"], //   Am
  ["D5", "D5", "F5", "D5"], //   Bb
  ["C5", "E5", "D5", "C5"], //   Am
  ["Bb4", "D5", "C5", "Bb4"], // Bb
  ["A4", "D5", "F5", "A5"], //   Dm
  ["G5", "E5", "C5", "E5"], //   C
  ["F5", "D5", "Bb4", "D5"], //  Bb
  ["C#5", "E5", null, null], //  A (then a rasgueado takes over)
];

// Falseta, second half: picado runs in A Phrygian dominant.
const PICADO = [
  "D5 - - - | D5:C5:Bb4:A4 - Bb4:C5:D5:E5 - | F5 - - - | E5:F5:E5:D5 - C5 -", //          Bb
  "C#5 - - - | Bb4:A4 - G4:F4 - | E4 - - - | F4:G4:A4:Bb4 - C#5:D5:E5:F5 -", //           A
  "G5 - - - | F5:E5:D5:C5 - D5:E5:F5:G5 - | A5 - - - | G5:F5:E5:D5 - C5:Bb4:A4:G4 -", //  Bb
  "F4:G4:A4:Bb4 - C#5:D5:E5:F5 - | G5:F5:E5:D5 - C#5:Bb4:A4:G4 - | A4 - - - | - - . .", // A
  "A4:D5:F5 - A5 - | - - . . | F5:E5:D5:C#5 - D5 - | - - . .", //                       Dm
  "G4:C5:E5 - G5 - | - - . . | E5:D5:C5:Bb4 - C5 - | - - . .", //                       C
  "F5:E5:D5:C5 - Bb4:A4:G4:F4 - | E4:F4:G4:A4 - Bb4:C5:D5:E5 - | F5 - - - | E5 - - -", // Bb
  "Bb4 - - A4 | - - - - | . . . . | . . . .", //                                         A
];

// Theme 2, in C major: the main tune's rhythm with new, brighter notes.
const THEME_2 = [
  "G4 - C5 - | E5 - . G5 | - - F5 E5 | - D5 - -", //                         C
  "D5 - - - | . . B4 - | D5 - G5 - | - - . .", //                            G
  "A4 - C5 - | E5 - . A5 | - - G5 E5 | - C5 - -", //                         Am
  "B4 - - - | . . G4 - | B4 - E5 - | D5 - B4 -", //                          Em
  "A4 - C5 - | F5 - . A5 | - - G5 F5 | - E5 - -", //                         F
  "E5 - - - | . . C5 - | E5 - G5 - | - - . .", //                            C
  "F5 - - - | D5 - F5 - | A5 - - - | G5 - F5 -", //                          Dm
  "D5 - - - | - - - - | B4:C5:D5 - E5:F5:G5 - | . . . .", //                 G
  "G4 - C5 - | E5 - . G5 | - - F5 E5 | - D5 - -", //                         C
  "G#4 - B4 - | D5 - . E5 | - - D5 B4 | - G#4 - -", //                       E7
  "A4 - C5 - | E5 - . A5 | - - G5 E5 | - C5 - -", //                         Am
  "B4 - D5 - | G5 - . B5 | - - A5 G5 | - F5 - -", //                         G
  "A5 - - - | - - G5 A5 | - - G5 - | F5 - - -", //                           F
  "B5 - - - | - - A5 B5 | - - A5 - | G5 - F5 -", //                          G
  "G#5 - - - | - - F5 E5 | - - D5 - | C5 - B4 -", //                         E
  "E5:F5:E5:D5 - C5:B4:A4:G#4 - | A4:G#4:F4:E4 - - - | . . . . | . . . .", // E
];

// Break: the guitar teases the hook, then runs up into the final theme.
const BREAK_LEAD = {
  9: ". . . . | . . . A5 | - - G5 F5 | - E5 - -", //                         F over E
  10: ". . . . | . . . G#5 | - - F5 E5 | - D5 - -", //                       E
  11: ". . . . | . . . . | E4:F4:G#4:A4 - B4:C5:D5:E5 - | F5 - E5 -", //     E
};

// The climax of the final theme: picado runs answering the hook.
const CLIMAX = [
  "A5 - - - | G5:F5:E5:D5 - C5:B4:A4:G#4 - | A4 - C5 - | E5 - A5 -", //               Am
  "B5 - - - | A5:G5:F5:E5 - D5:C5:B4:A4 - | G4 - B4 - | D5 - G5 -", //                G
  "A5 - - - | G5:F5:E5:D5 - C5:Bb4:A4:G4 - | F4 - A4 - | C5 - F5 -", //               F
  "E5:F5:E5:D5 - C5:B4:A4:G#4 - | A4:B4:C5:D5 - E5:F5:G#5:A5 - | B5 - - - | G#5 - - -", // E
  "C6 - - - | B5:A5:G#5:A5 - E5 - | - - . . | A4:C5:E5:A5 - . .", //                   Am
  "B5 - - - | A5:G5:A5:B5 - D5 - | - - . . | G4:B4:D5:G5 - . .", //                    G
  "A5:G5:F5:E5 - F5:E5:D5:C5 - | D5:C5:Bb4:A4 - C5:Bb4:A4:G4 - | A4:G4:F4:E4 - F4 - | A4 - C5 -", // F
  "E5:F5:G#5:A5 - B5 - | - - G#5:F5:E5:D5 - | C5:B4:A4:G#4 - A4:G#4:F4:E4 - | - - . .", // E
];

// Coda, from bar 104: the top line of the cadence, broad, then Bb → A.
const CODA_LEAD = [
  "E5 - - - | - - - - | C5 - - - | - - - -", //                              Am
  "D5 - - - | - - - - | B4 - - - | - - - -", //                              G
  "C5 - - - | - - - - | A4 - - - | - - - -", //                              F
  "B4 - - - | - - - - | G#4:A4:B4:C5 - D5:E5:F5:G#5 - | . . . .", //         E
  "A5:G5:F5:E5 - D5:C5:Bb4:A4 - | Bb4 - - - | - - - - | . . . .", //         Bb
  "A4 - - - | - - - - | - - - - | - - - -", //                               A
];

// ── Rhythm guitar ────────────────────────────────────────────
// One character per 16th:
//   D d  down-stroke, accented / soft        U u  up-stroke (top 3 strings)
//   X    "chick": the strumming hand slaps the strings dead
//   R    rasgueado: a fast roll of strokes for as long as it's held (R---)
//   S s  slow, harp-like strum (intro)        F    the big final strum
const STRUM = {
  rumba: "D... X.u. D.u. X.u.", //  the basic rumba
  drive: "D..u X.u. D.uD X.u.", //  pushier: extra 16th ups and an anticipation
  light: "d... X... ..u. X...", //  under the falseta's arpeggios
  fill: "D... X.u. R--- D.X.", //   a roll on beat 3 into an accent on beat 4
  big: "R--- D.u. R--- D.X.", //    two rolls: the end of a big section
  remate: "R--- R--- D... ....", // roll, roll, accent ... and a beat of silence
  cut: "D... X.u. R--- L...", //    the last chord rings into the break
  entry: "R--- X.u. D.u. X.u.", //  the guitar comes back with a roll
  broad: "R--- D... .... X...", //  the coda's slow, wide strums
  broad2: "R--- D... R--- D...",
  roll: "R--- ---- ---- ----", //   one rasgueado across the whole bar
  final: "F... .... .... ....",
};
const INTRO_STRUMS = [
  "S... .... .... ....", // Am, struck slowly and left to ring
  ".... .... s... ....", // brushed again, softly, under the held note
  "S... .... .... ....",
  ".... .... s... ....",
  "S... .... .... ....", // F
  ".... .... s... ....",
  "R-S. .... .... ....", // E, with a little roll into it
  ".... .... R--- D.X.", // the rasgueado that counts the band in
];
const CODA_STRUMS = ["rumba", "rumba", "rumba", "fill", "broad", "broad", "broad", "broad2", "roll", "final"];

// ── Palmas and cajón ─────────────────────────────────────────
// Palmas: "claras" are bright, flat-palm claps; "sordas" muted,
// cupped-hand claps, lower and softer. They interlock: where one
// group rests, the other claps. x = clap, o = soft.
const PALMAS = {
  cue: { claras: ".... .... o... x...", sordas: ".... .... .... ...." },
  basic: { claras: "..x. ..x. ..x. ..x.", sordas: ".... x... .... x..." },
  theme: { claras: "..x. ..x. ..x. ..x.", sordas: "x..x .... x..x ...." },
  full: { claras: "..x. ..xo ..x. ..xo", sordas: "x..x .x.. x..x .x.." },
  light: { claras: ".... .... .... ....", sordas: ".... o... .... o..." },
  call: { claras: "x..x ..x. ..x. x...", sordas: "..x. x..x .x.. ..x." },
  fill: { claras: "..x. ..x. x.x. xxxx", sordas: "x..x .... x... x..." },
  remate: { claras: "..x. ..x. x... ....", sordas: "x..x .... x... ...." },
  roll: { claras: "x.x. x.x. xxxx xxxx", sordas: "x... x... x.x. x.x." }, // gets louder
  broad: { claras: "x... .... x... ....", sordas: ".... .... .... ...." },
  final: { claras: "x... .... .... ....", sordas: "x... .... .... ...." },
};

// Cajón: "thump" is the bass tone from the middle of the front panel,
// "slap" the crack (with snare wires) from the top edge. o = ghost note.
const CAJON = {
  cue: { thump: ".... .... .... ....", slap: ".... .... .... ..xo" },
  basic: { thump: "x... ...x x... ....", slap: ".... x... .... x..." },
  groove: { thump: "x... ..x. x..x ....", slap: ".... x..o ..o. x.oo" },
  light: { thump: "x... .... x... ....", slap: ".... o... .... o..." },
  call: { thump: "x... ..x. ..x. ....", slap: "..o. x..o .o.. x.ox" },
  solo: { thump: "x..x .... x..x ....", slap: ".xo. xoxo .xo. xxxx" },
  fill: { thump: "x... .... x... ....", slap: ".... x..o xoxo xxxx" },
  remate: { thump: "x... .... x... ....", slap: ".... x... x... ...." },
  roll: { thump: "x... .... x... ....", slap: "..o. o.o. xoxo xxxx" }, // gets louder
  broad: { thump: "x... .... .... ....", slap: ".... .... x... ...." },
  final: { thump: "x... .... .... ....", slap: "x... .... .... ...." },
};
const BREAK_PALMAS = ["theme", "theme", "theme", "fill", "call", "call", "call", "roll", "full", "full", "full", "fill"];
const BREAK_CAJON = ["basic", "basic", "groove", "fill", "call", "call", "solo", "roll", "groove", "groove", "groove", "fill"];
const CODA_PALMAS = ["full", "full", "full", "fill", "broad", "broad", "broad", "broad", "roll", "final"];
const CODA_CAJON = ["groove", "groove", "groove", "fill", "broad", "broad", "broad", "broad", "roll", "final"];

// ── Bass ─────────────────────────────────────────────────────
//   R root   5 fifth   8 octave   3 third
//   a  approach: slides into the next bar's root by a half step
//   -  hold   .  silence
const BASS = {
  groove: "R--. ..R. 5--. ..a.",
  walk: "R--. ..5. 8--. 5.a.",
  long: "R--- ---- ---- ..a.",
  theme2: "R--. ..3. 5--. 8.a.",
  pedal: "R--. ..R. R--. ..5.",
  remate: "R--- ---- R--. ....",
  cut: "R--. ..5. R--- ----",
  whole: "R--- ---- ---- ----",
};

// ── Mix ──────────────────────────────────────────────────────
// How hard each player plays in each section (scales velocities).
const MIX = {
  intro: { guitar: 1.2, lead: 1, palmas: 0.55, cajon: 0.7, bass: 0 },
  groove: { guitar: 1.1, lead: 0.8, palmas: 0.8, cajon: 0.85, bass: 0.85 },
  theme: { guitar: 0.8, lead: 0.85, palmas: 0.75, cajon: 0.85, bass: 0.9 },
  falseta: { guitar: 0.75, lead: 0.85, palmas: 0.7, cajon: 0.75, bass: 0.8 },
  theme2: { guitar: 0.8, lead: 0.85, palmas: 0.85, cajon: 0.9, bass: 0.9 },
  break: { guitar: 0.9, lead: 0.85, palmas: 1, cajon: 1, bass: 0.9 },
  final: { guitar: 0.85, lead: 0.9, palmas: 0.85, cajon: 1, bass: 1 },
  coda: { guitar: 0.95, lead: 0.85, palmas: 0.85, cajon: 0.95, bass: 1 },
};

// ── Automation ───────────────────────────────────────────────
// [bar, value] points; the conductor reads these on every 16th note.
const STRINGS_LEVEL = automation([[76, 0], [80, 0.55], [84, 0.6], [86, 0.85], [104, 0.85], [106, 1], [109, 1], [112, 0.3]]);
// More room in the intro and at the very end
const REVERB_LEVEL = automation([[0, 1.3], [8, 1], [64, 1], [72, 1], [104, 1], [110, 1.5]]);
// The cajón plays out in the break, where it's alone with the palmas
const CAJON_LEVEL = automation([[63.75, 1], [64, 1.4], [71.5, 1.4], [72, 1.1], [76, 1]]);
// The final chord rings, then everything fades
const FADE = automation([[109.5, 1], [112, 0.05]], { exponential: true });

// ── Helpers ──────────────────────────────────────────────────
const PITCH = { C: 0, "C#": 1, Db: 1, D: 2, "D#": 3, Eb: 3, E: 4, F: 5, "F#": 6, Gb: 6, G: 7, "G#": 8, Ab: 8, A: 9, "A#": 10, Bb: 10, B: 11 };
const NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "Bb", "B"];
const midiOf = (note) => {
  const [, name, octave] = note.match(/^([A-G][#b]?)(-?\d)$/);
  return PITCH[name] + (Number(octave) + 1) * 12;
};
const nameOf = (midi) => NAMES[midi % 12] + (Math.floor(midi / 12) - 1);
const transpose = (note, semitones) => nameOf(midiOf(note) + semitones);

// The bass plays each root between E1 and D#2.
const bassRoot = (pitchName) => 28 + ((PITCH[pitchName] - 4 + 12) % 12);

// Slide into the next root by a half step; if it's only a half step
// away (or the same), play the fifth instead.
function approach(from, to) {
  if (Math.abs(to - from) <= 1) return from + 7;
  return to < from ? to + 1 : to - 1;
}

// The second lead voice: a third below inside the chord's scale, unless
// that note would rub a half step against the chord (an F under the hook's
// A, against the guitar's E); then the nearest chord tone below instead.
function secondVoice(note, chordName) {
  const { scale, strings } = CHORDS[chordName];
  const tones = strings.filter(Boolean).map((n) => midiOf(n) % 12);
  const m = midiOf(note);
  let third = m - 3;
  if (scale.includes(m % 12)) {
    let found = 0;
    for (let x = m - 1; x > m - 6; x--) {
      if (scale.includes(x % 12) && ++found === 2) {
        third = x;
        break;
      }
    }
  }
  const rubs = (pc) => !tones.includes(pc) && tones.some((t) => (pc - t + 12) % 12 === 1 || (t - pc + 12) % 12 === 1);
  if (!rubs(third % 12)) return nameOf(third);
  for (let x = m - 3; x > m - 9; x--) if (tones.includes(x % 12)) return nameOf(x);
  return nameOf(third);
}

// A small deterministic hash: the same bar always plays the same way.
function hash(bar, step, salt = 0) {
  let h = Math.imul(bar + 1, 374761393) ^ Math.imul(step + 1, 668265263) ^ Math.imul(salt + 1, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// ── Arrangement: what each player reads in each bar ──────────
// Plain functions of the bar number, so the guitar can look ahead to
// see when a string will next be struck, and any bar can be started cold.
function strumAt(bar) {
  if (bar < 0 || bar >= info.length) return null;
  const s = sectionAt(info, bar);
  const phraseEnd = s.bar % 8 === 7;
  const last = s.bar === s.bars - 1;
  switch (s.type) {
    case "intro": return INTRO_STRUMS[s.bar];
    case "groove": return last ? STRUM.fill : STRUM.rumba;
    case "theme": return phraseEnd ? STRUM.fill : s.bar < 8 ? STRUM.rumba : STRUM.drive;
    case "falseta": return last ? STRUM.remate : phraseEnd ? STRUM.fill : s.bar < 8 ? STRUM.light : STRUM.rumba;
    case "theme2": return last ? STRUM.cut : phraseEnd ? STRUM.fill : STRUM.drive;
    case "break": return s.bar < 8 ? null : s.bar === 8 ? STRUM.entry : last ? STRUM.big : STRUM.rumba;
    case "final": return last ? STRUM.big : phraseEnd ? STRUM.fill : s.bar < 8 ? STRUM.rumba : STRUM.drive;
    case "coda": return STRUM[CODA_STRUMS[s.bar]] ?? null;
  }
  return null;
}

function palmasAt(bar) {
  const s = sectionAt(info, bar);
  const phraseEnd = s.bar % 8 === 7;
  const last = s.bar === s.bars - 1;
  switch (s.type) {
    case "intro": return last ? PALMAS.cue : null;
    case "groove": return last ? PALMAS.fill : s.bar < 4 ? PALMAS.basic : PALMAS.theme;
    case "theme": return phraseEnd ? PALMAS.fill : PALMAS.theme;
    case "falseta": return last ? PALMAS.remate : s.bar < 8 ? PALMAS.light : PALMAS.basic;
    case "theme2": return phraseEnd ? PALMAS.fill : s.bar < 8 ? PALMAS.theme : PALMAS.full;
    case "break": return PALMAS[BREAK_PALMAS[s.bar]];
    case "final": return phraseEnd ? PALMAS.fill : s.bar < 8 ? PALMAS.theme : PALMAS.full;
    case "coda": return PALMAS[CODA_PALMAS[s.bar]] ?? null;
  }
  return null;
}

function cajonAt(bar) {
  const s = sectionAt(info, bar);
  const phraseEnd = s.bar % 8 === 7;
  const last = s.bar === s.bars - 1;
  switch (s.type) {
    case "intro": return last ? CAJON.cue : null;
    case "groove": return last ? CAJON.fill : s.bar < 4 ? CAJON.basic : CAJON.groove;
    case "theme": return phraseEnd ? CAJON.fill : CAJON.groove;
    case "falseta": return last ? CAJON.remate : phraseEnd ? CAJON.fill : s.bar < 8 ? CAJON.light : CAJON.basic;
    case "theme2": return phraseEnd ? CAJON.fill : CAJON.groove;
    case "break": return CAJON[BREAK_CAJON[s.bar]];
    case "final": return phraseEnd ? CAJON.fill : CAJON.groove;
    case "coda": return CAJON[CODA_CAJON[s.bar]] ?? null;
  }
  return null;
}

function bassAt(bar) {
  const s = sectionAt(info, bar);
  const last = s.bar === s.bars - 1;
  switch (s.type) {
    case "groove": return s.bar < 4 ? null : BASS.groove; // joins at bar 12
    case "theme": return s.bar < 8 ? BASS.groove : BASS.walk;
    case "falseta": return last ? BASS.remate : s.bar < 8 ? BASS.long : BASS.groove;
    case "theme2": return last ? BASS.cut : BASS.theme2;
    case "break": return s.bar < 8 ? null : BASS.pedal;
    case "final": return s.bar < 8 ? BASS.groove : BASS.walk;
    case "coda": return s.bar < 4 ? BASS.groove : s.bar < 10 ? BASS.whole : null;
  }
  return null;
}

// Strokes: which strings they hit, which way, how hard, how spread out
// in time (seconds between strings), and the longest they ring (16ths).
// Only the held chords (S, s, L, F) ring long; a strummed string is
// stopped by the next stroke, or by the hand after half a bar.
const ALL = [0, 1, 2, 3, 4, 5];
const TOP = [3, 4, 5];
const STROKES = {
  D: { strings: ALL, up: false, velocity: 0.85, spread: 0.01, cap: 8 },
  d: { strings: ALL, up: false, velocity: 0.55, spread: 0.011, cap: 8 },
  U: { strings: TOP, up: true, velocity: 0.7, spread: 0.007, cap: 8 },
  u: { strings: TOP, up: true, velocity: 0.5, spread: 0.007, cap: 8 },
  L: { strings: ALL, up: false, velocity: 0.85, spread: 0.012, cap: 24 },
  S: { strings: ALL, up: false, velocity: 0.8, spread: 0.045, cap: 32 },
  s: { strings: ALL, up: false, velocity: 0.55, spread: 0.06, cap: 32 },
  F: { strings: ALL, up: false, velocity: 1, spread: 0.02, cap: 40 },
};
const touches = (symbol, string) => ("Uu".includes(symbol) ? string >= 3 : "DdLSsFRX".includes(symbol));

const symbolCache = new Map();
const symbolsOf = (pattern) => {
  if (!symbolCache.has(pattern)) symbolCache.set(pattern, pattern.replace(/[\s|]/g, ""));
  return symbolCache.get(pattern);
};

// How many 16ths a string rings after being struck at (bar, step):
// until the next stroke that hits or mutes it, at most `cap`.
function ringSteps(bar, step, string, cap) {
  for (let n = 1; n <= cap; n++) {
    const at = bar * 16 + step + n;
    const pattern = strumAt(Math.floor(at / 16));
    const symbol = pattern && symbolsOf(pattern)[at % 16];
    if (symbol && touches(symbol, string)) return n;
  }
  return cap;
}

export function createSong() {
  const { add, dispose } = collector();

  // ── Mixing ──────────────────────────────────────────────────
  //   guitar, chick ─→ body EQ ─→ tone ─→ pan ─┐
  //   lead ─→ presence EQ ─→ tone ─→ pan ──────┤
  //   palmas ─→ steep 4.2 kHz lowpass ─────────┤
  //   cajón ─→ cajonBus (louder in the break) ─┼→ out ─→ speakers
  //   bass ─→ bassBus (ducks under the cajón) ─┤
  //   strings ─→ stringsLevel ─────────────────┤
  //   reverb (the courtyard), echo ────────────┘
  const out = add(new Tone.Gain(1).toDestination());
  const reverb = add(new Tone.Reverb({ decay: 2.6, preDelay: 0.02, wet: 1 }));
  const reverbLevel = add(new Tone.Gain(1));
  reverb.chain(add(new Tone.Filter({ type: "lowpass", frequency: 4000, rolloff: -24 })), reverbLevel, out);
  const echo = add(new Tone.FeedbackDelay({ delayTime: steps(2), feedback: 0.18, wet: 1 }));
  echo.chain(add(new Tone.Filter({ type: "lowpass", frequency: 2600 })), out);
  const send = (from, to, amount) => from.connect(add(new Tone.Gain(amount)).connect(to));

  // ── Rhythm guitar: a soft FM pluck, six "strings" ───────────
  // The modulation fades fast, so each note starts bright and settles
  // into a round, nylon-like tone. Tone's exponential decay falls with a
  // time constant of ln(decay + 1) / ln(200) seconds, so decay: 120 rings
  // like a real string (down about 20 dB after 2 s); strummed notes are
  // cut off by the next stroke instead. (FMSynth plays its carrier 10 dB
  // down, hence the high volume.) A steep lowpass keeps the nylon soft.
  const guitar = add(
    new Tone.PolySynth({
      voice: Tone.FMSynth,
      maxPolyphony: 24,
      volume: -8.5,
      options: {
        harmonicity: 1,
        modulationIndex: 1.6,
        oscillator: { type: "sine" },
        modulation: { type: "sine" },
        envelope: { attack: 0.006, decay: 120, sustain: 0, release: 0.03 },
        modulationEnvelope: { attack: 0.004, decay: 0.5, sustain: 0.15, release: 0.03 },
      },
    }),
  );
  const guitarPan = add(new Tone.Panner(-0.18));
  guitar.chain(
    add(new Tone.Filter({ type: "peaking", frequency: 190, Q: 0.8, gain: 2 })), // the wooden body
    add(new Tone.Filter({ type: "lowpass", frequency: 4000, rolloff: -24 })),
    guitarPan,
    out,
  );
  send(guitarPan, reverb, 0.22);

  // The "chick": a burst of filtered noise as the hand mutes the strings
  const chick = add(
    new Tone.NoiseSynth({
      noise: { type: "white" },
      envelope: { attack: 0.002, decay: 0.07, sustain: 0, release: 0.03 },
      volume: -10,
    }),
  );
  chick.chain(
    add(new Tone.Filter({ type: "bandpass", frequency: 1400, Q: 0.8 })),
    add(new Tone.Filter({ type: "lowpass", frequency: 4200, rolloff: -24 })),
    guitarPan,
  );

  const pluck = (note, duration, time, velocity) =>
    guitar.triggerAttackRelease(note, Math.max(0.03, duration), time, Math.min(1, velocity));

  // A string is damped just before it's struck again, so its release has
  // died away (and its voice is free) when the next stroke arrives: six
  // strings, never more than about six voices ringing.
  const DAMP = 0.04;

  // One stroke across the strings, a few milliseconds apart.
  function stroke(time, bar, step, kind, chord, level) {
    const order = kind.strings.filter((i) => chord.strings[i]);
    if (kind.up) order.reverse();
    order.forEach((string, k) => {
      const offset = k * kind.spread;
      const ring = steps(ringSteps(bar, step, string, kind.cap));
      const shape = kind.up ? 1 - 0.1 * k : 0.8 + 0.04 * k; // up-strokes fade toward the bass
      const velocity = kind.velocity * shape * level * (0.9 + 0.1 * hash(bar, step * 6 + string, 2));
      pluck(chord.strings[string], ring - offset - DAMP, time + offset, velocity);
    });
  }

  // The chick: two dead, muted strings plus the noise of the hand.
  function chickStroke(time, chord, level) {
    [2, 3].forEach((string, k) => {
      if (chord.strings[string]) pluck(chord.strings[string], 0.04, time + k * 0.004, 0.15 * level);
    });
    chick.triggerAttackRelease(0.04, time, Math.min(1, 0.9 * level));
  }

  // Rasgueado: six strokes per beat (16th-note sextuplets), every fourth
  // one an up-stroke, getting louder. The fingers flicking through catch
  // the top four strings (an up-stroke, the top three), each a short flick
  // that has died away before the next; the last stroke takes every
  // string and rings on.
  function rasgueado(time, bar, step, length, chord, level) {
    const count = Math.max(2, Math.round(length * 1.5));
    const gap = steps(2 / 3);
    const strings = ALL.filter((i) => chord.strings[i]);
    const top = strings.slice(-4);
    for (let j = 0; j < count; j++) {
      const last = j === count - 1;
      const order = last ? strings : j % 4 === 3 ? top.slice(-3).reverse() : top;
      const velocity = (0.35 + 0.4 * (j / (count - 1))) * level;
      order.forEach((string, k) => {
        const offset = j * gap + k * 0.004;
        const ring = last ? steps(ringSteps(bar, step, string, Math.ceil(length) + 6)) - offset - DAMP : gap - 0.05;
        pluck(chord.strings[string], ring, time + offset, velocity * (0.9 + 0.1 * hash(bar, step * 40 + j * 6 + string, 6)));
      });
    }
  }

  function strum(time, bar, step, level) {
    const pattern = strumAt(bar);
    const chord = CHORDS[CHART[bar]];
    const event = pattern && chord && noteAt(pattern, step);
    if (!event) return;
    const t = time + hash(bar, step, 1) * 0.004; // a human hand is never exactly on the grid
    if (event.symbol === "X") chickStroke(t, chord, level);
    else if (event.symbol === "R") rasgueado(t, bar, step, event.length, chord, level);
    else stroke(t, bar, step, STROKES[event.symbol], chord, level * (step === 0 ? 1 : 0.9));
  }

  // ── Lead guitar: the same pluck, a bit brighter and more forward ──
  const lead = add(
    new Tone.PolySynth({
      voice: Tone.FMSynth,
      maxPolyphony: 16,
      volume: -4.5,
      options: {
        harmonicity: 1,
        modulationIndex: 2.2,
        oscillator: { type: "sine" },
        modulation: { type: "sine" },
        envelope: { attack: 0.004, decay: 10, sustain: 0, release: 0.09 },
        modulationEnvelope: { attack: 0.003, decay: 0.35, sustain: 0.25, release: 0.09 },
      },
    }),
  );
  const leadPan = add(new Tone.Panner(0.15));
  lead.chain(
    add(new Tone.Filter({ type: "peaking", frequency: 1500, Q: 0.8, gain: 2.5 })), // presence
    add(new Tone.Filter({ type: "lowpass", frequency: 4500, rolloff: -24 })),
    leadPan,
    out,
  );
  send(leadPan, reverb, 0.3);
  send(leadPan, echo, 0.1);

  const playLead = (note, duration, time, velocity) =>
    lead.triggerAttackRelease(note, Math.max(0.03, duration), time, Math.min(1, velocity));

  // Plays the line's note(s) starting on this step. harmony: "third" adds a
  // second voice a third below, "octave" doubles an octave below (single
  // notes only: the fast runs stay clean).
  function leadLine(line, time, bar, step, velocity, harmony = null) {
    const n = line && lineAt(line, step);
    if (!n) return;
    const notes = n.note.split(":");
    const each = steps(n.length) / notes.length;
    notes.forEach((note, j) => {
      const t = time + j * each + hash(bar, step * 4 + j, 3) * 0.003;
      const accent = notes.length > 1 ? (j === 0 ? 1 : 0.8) : step % 4 === 0 ? 1 : 0.9;
      const v = velocity * accent * (0.92 + 0.08 * hash(bar, step * 4 + j, 4));
      const duration = notes.length > 1 ? each : steps(n.length) * 0.95;
      playLead(note, duration, t, v);
      if (notes.length === 1 && harmony) {
        const second = harmony === "third" ? secondVoice(note, CHART[bar]) : transpose(note, -12);
        playLead(second, duration, t + 0.006, v * 0.6);
      }
    });
  }

  // Rubato: schedules a whole bar at once, bending time so the phrase
  // starts slow, rushes in the middle and broadens at the end. The bend
  // is 0 at both ends of the bar, so it always lands back on the beat.
  function rubatoLine(line, time, bar, amount, velocity) {
    const bend = (p) => p + amount * (16 / (2 * Math.PI)) * Math.sin((2 * Math.PI * p) / 16);
    for (let step = 0; step < 16; step++) {
      const n = lineAt(line, step);
      if (!n) continue;
      const notes = n.note.split(":");
      notes.forEach((note, j) => {
        const from = bend(step + (j * n.length) / notes.length);
        const to = bend(step + ((j + 1) * n.length) / notes.length);
        const length = steps(to - from);
        const v = velocity * (j === 0 ? 1 : 0.82) * (0.92 + 0.08 * hash(bar, step * 4 + j, 4));
        playLead(note, notes.length > 1 ? length * 1.25 : length * 0.97, time + steps(from), v);
      });
    }
  }

  // Falseta arpeggio for one beat: thumb, index, middle, ring (the
  // melody note on top), middle, index, as 16th-note sextuplets.
  function arpeggio(time, bar, beat, top, velocity) {
    if (!top) return;
    const chord = CHORDS[CHART[bar]];
    const played = chord.strings.filter(Boolean).map(midiOf);
    const peak = midiOf(top);
    const inner = [...new Set(played.flatMap((m) => [m, m + 12]))]
      .filter((m) => m < peak && m > peak - 12 && m % 12 !== peak % 12)
      .sort((a, b) => b - a);
    const middle = inner[0] ?? peak - 4;
    const index = inner[1] ?? peak - 7;
    const thumb = played[beat % 2 === 0 ? 0 : 1]; // root on beats 1 and 3, the next string on 2 and 4
    const slot = steps(2 / 3);
    const fingers = [
      [thumb, 6, 0.75],
      [index, 2, 0.5],
      [middle, 2, 0.55],
      [peak, 3, 0.85],
      [middle, 2, 0.5],
      [index, 2, 0.45],
    ];
    fingers.forEach(([midi, ring, accent], k) => {
      const t = time + k * slot + hash(bar, beat * 8 + k, 5) * 0.004;
      playLead(nameOf(midi), slot * ring, t, velocity * accent);
    });
  }

  // ── Palmas: filtered noise claps ────────────────────────────
  const palmasBus = add(new Tone.Filter({ type: "lowpass", frequency: 4200, rolloff: -48 }));
  palmasBus.connect(out);
  send(palmasBus, reverb, 0.35);
  const claras = add(
    new Tone.NoiseSynth({
      noise: { type: "white" },
      envelope: { attack: 0.001, decay: 0.11, sustain: 0, release: 0.04 },
      volume: -6,
    }),
  );
  claras.chain(
    add(new Tone.Filter({ type: "bandpass", frequency: 1300, Q: 0.8 })), // the "crack" of flat palms
    add(new Tone.Panner(0.32)),
    palmasBus,
  );
  const sordas = add(
    new Tone.NoiseSynth({
      noise: { type: "white" },
      envelope: { attack: 0.002, decay: 0.09, sustain: 0, release: 0.04 },
      volume: -6,
    }),
  );
  sordas.chain(
    add(new Tone.Filter({ type: "bandpass", frequency: 900, Q: 0.9 })), // cupped hands: a hollow "pock"
    add(new Tone.Panner(-0.3)),
    palmasBus,
  );

  // Each clap is two people a hair apart: a group, not a machine.
  function clap(synth, time, bar, step, velocity, salt) {
    synth.triggerAttackRelease(0.05, time, velocity);
    synth.triggerAttackRelease(0.05, time + 0.007 + hash(bar, step, salt) * 0.01, velocity * 0.7);
  }

  function palmas(time, bar, step, level) {
    const pattern = palmasAt(bar);
    if (!pattern) return;
    const swell = pattern === PALMAS.roll ? 0.75 + 0.3 * (step / 15) : 1; // from about the bar before, rising (0.45 dipped 4 dB)
    const c = hit(pattern.claras, step);
    const s = hit(pattern.sordas, step);
    if (c) clap(claras, time + hash(bar, step, 7) * 0.004, bar, step, c * level * swell, 8);
    if (s) clap(sordas, time + 0.003 + hash(bar, step, 9) * 0.005, bar, step, s * level * swell, 10);
  }

  // ── Cajón: a low thump and a slap with snare-wire buzz ──────
  const cajonBus = add(new Tone.Gain(1)); // see CAJON_LEVEL
  cajonBus.connect(out);
  send(cajonBus, reverb, 0.12);
  const thump = add(
    new Tone.MembraneSynth({
      pitchDecay: 0.035,
      octaves: 2,
      envelope: { attack: 0.002, decay: 0.7, sustain: 0, release: 0.05 },
      volume: -14,
    }),
  );
  thump.chain(add(new Tone.Filter({ type: "lowpass", frequency: 900 })), cajonBus);
  const slap = add(
    new Tone.NoiseSynth({
      noise: { type: "white" },
      envelope: { attack: 0.001, decay: 0.16, sustain: 0, release: 0.05 },
      volume: -11,
    }),
  );
  slap.chain(
    add(new Tone.Filter({ type: "bandpass", frequency: 1500, Q: 0.8 })),
    add(new Tone.Filter({ type: "lowpass", frequency: 4200, rolloff: -48 })),
    cajonBus,
  );
  // The wooden knock under the slap
  const knock = add(
    new Tone.MembraneSynth({
      pitchDecay: 0.01,
      octaves: 1.5,
      envelope: { attack: 0.001, decay: 0.1, sustain: 0, release: 0.03 },
      volume: -16,
    }).connect(cajonBus),
  );

  function cajon(time, bar, step, level) {
    const pattern = cajonAt(bar);
    if (!pattern) return;
    const swell = pattern === CAJON.roll ? 0.75 + 0.3 * (step / 15) : 1; // from about the bar before, rising (0.45 dipped 4 dB)
    const th = hit(pattern.thump, step);
    const sl = hit(pattern.slap, step);
    if (th) {
      thump.triggerAttackRelease("C2", 0.25, time, th * level * swell);
      duckBass(time);
    }
    if (sl) {
      const both = th ? 0.7 : 1; // a slap together with the bass note is played lighter
      slap.triggerAttackRelease(0.12, time, sl * level * swell * both);
      knock.triggerAttackRelease("A3", 0.06, time + 0.003, sl * level * swell * both * 0.6);
    }
  }

  // ── Bass: round and warm, roots and approach notes ──────────
  const bassBus = add(new Tone.Gain(1));
  bassBus.connect(out);
  const bass = add(
    new Tone.Synth({
      oscillator: { type: "custom", partials: [1, 0.35, 0.14, 0.06] },
      envelope: { attack: 0.008, decay: 0.9, sustain: 0.5, release: 0.14 },
      volume: -10.5,
    }),
  );
  bass.chain(add(new Tone.Filter({ type: "lowpass", frequency: 850, rolloff: -24 })), bassBus);

  // The bass dips a little under each cajón thump, so the two don't pile up.
  function duckBass(time) {
    const g = bassBus.gain;
    g.cancelAndHoldAtTime(Math.max(0, time - 0.01));
    g.linearRampToValueAtTime(0.55, time);
    g.linearRampToValueAtTime(1, time + 0.16);
  }

  function bassLine(time, bar, step, section, level) {
    const pattern = bassAt(bar);
    const n = pattern && noteAt(pattern, step);
    if (!n) return;
    const chord = CHORDS[section.type === "break" ? "E" : CHART[bar]]; // E pedal in the break
    const root = bassRoot(chord.root);
    const next = CHORDS[CHART[bar + 1]];
    const midi =
      n.symbol === "a"
        ? approach(root, next ? bassRoot(next.root) : root)
        : root + { R: 0, 5: 7, 8: 12, 3: chord.third }[n.symbol];
    const last = section.type === "coda" && CHART[bar] === "A"; // the final note rings on
    const length = last ? steps(28) : steps(n.length) * 0.9;
    const velocity = (step === 0 ? 1 : step % 4 === 0 ? 0.85 : 0.75) * level;
    // A hair behind the beat: it sits under the cajón instead of on top of it
    bass.triggerAttackRelease(nameOf(midi), length, time + 0.012, velocity);
  }

  // ── Strings: a small, soft section for the last part of the song ──
  const strings = add(
    new Tone.PolySynth({
      voice: Tone.Synth,
      maxPolyphony: 12,
      volume: -24,
      options: {
        oscillator: { type: "fatsawtooth", count: 3, spread: 24 },
        envelope: { attack: 1, decay: 0.5, sustain: 0.85, release: 2 },
      },
    }),
  );
  const stringsLevel = add(new Tone.Gain(0)); // see STRINGS_LEVEL
  strings.chain(add(new Tone.Filter({ type: "lowpass", frequency: 2000, rolloff: -24 })), stringsLevel, out);
  send(stringsLevel, reverb, 0.5);

  // A chord is held for as long as it lasts in the chart.
  function stringPad(time, bar, step, section) {
    if (step !== 0 || (section.type !== "final" && section.type !== "coda")) return;
    const name = CHART[bar];
    if (!name || (section.bar > 0 && CHART[bar - 1] === name)) return;
    let bars = 1;
    while (bar + bars < info.length && CHART[bar + bars] === name) bars++;
    strings.triggerAttackRelease(CHORDS[name].pad, steps(bars * 16) - 0.05, time, 0.7);
  }

  // ── What the lead plays in each section ─────────────────────
  function leadPart(time, bar, step, section, velocity) {
    const b = section.bar;
    switch (section.type) {
      case "intro":
        if (step === 0) rubatoLine(INTRO_LEAD[b], time, bar, INTRO_RUBATO[b], velocity);
        break;
      case "theme":
        leadLine(b < 8 ? THEME_A[b] : THEME_B[b - 8], time, bar, step, velocity);
        break;
      case "falseta":
        if (b >= 8) leadLine(PICADO[b - 8], time, bar, step, velocity);
        else if (step % 4 === 0) arpeggio(time, bar, step / 4, FALSETA_TOP[b][step / 4], velocity);
        break;
      case "theme2":
        leadLine(THEME_2[b], time, bar, step, velocity);
        break;
      case "break":
        leadLine(BREAK_LEAD[b], time, bar, step, velocity);
        break;
      case "final":
        if (b < 8) leadLine(THEME_A[b], time, bar, step, velocity, "third");
        else if (b < 16) leadLine(THEME_B[b - 8], time, bar, step, velocity, "octave");
        else leadLine(CLIMAX[b - 16], time, bar, step, velocity);
        break;
      case "coda":
        leadLine(b < 4 ? THEME_A[b] : CODA_LEAD[b - 4], time, bar, step, velocity);
        break;
    }
  }

  // ── The conductor: runs on every 16th note ──────────────────
  add(
    everyStep(({ time, bar, step }) => {
      if (bar >= info.length) return;
      const section = sectionAt(info, bar);
      const position = bar + step / 16;
      const mix = MIX[section.type];

      // Follow the automation lanes.
      const glide = steps(1);
      stringsLevel.gain.rampTo(STRINGS_LEVEL(position), glide, time);
      reverbLevel.gain.rampTo(REVERB_LEVEL(position), glide, time);
      cajonBus.gain.rampTo(CAJON_LEVEL(position), glide, time);
      out.gain.rampTo(FADE(position), glide, time);

      strum(time, bar, step, mix.guitar);
      palmas(time, bar, step, mix.palmas);
      cajon(time, bar, step, mix.cajon);
      bassLine(time, bar, step, section, mix.bass);
      stringPad(time, bar, step, section);
      leadPart(time, bar, step, section, mix.lead);
    }),
  );

  return dispose;
}
