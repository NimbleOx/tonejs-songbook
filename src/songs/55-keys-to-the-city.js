// ─────────────────────────────────────────────────────────────
//  Keys to the City: piano house in A♭ major, 125 bpm.
//
//  Hands in the air on a rooftop at sunset. A real piano plays the
//  riff the whole song stands on: big chords pushed onto the
//  off-beats, each one landing a 16th early. A second riff answers
//  it with gospel neighbour chords, and in the peaks the right hand
//  sings a tune over the top. Bar numbers count from 0, like
//  info.sections and the automation lanes (the player shows +1):
//
//    0   Intro        kick, hats and shaker; the riff from the next room
//    8   Keys         the riff opens up; hand claps and the bass arrive
//    24  Lift         the answering riff, congas, string stabs, a busier bass
//    40  Hands Up     the tune, over everything; a string run led in to it
//    56  Breakdown    the piano alone, slow and free, on new chords;
//                     strings swell under it
//    72  Build        eight bars on an E♭ pedal, climbing; a one-beat gap
//    80  Peak         the tune in octaves, strings answer underneath
//    96  Second Wind  a new tune over F minor, then the first one returns
//    112 Final        everything: octaves, the string line, strings on the tune
//    128 Outro        strips back to the kick; one last A♭ rings out
//
//  Harmony: A♭ – Fm7 – D♭maj7 – E♭, one bar each, then A♭/C – Fm7 –
//  D♭maj7 – E♭. Every sixteenth bar the last two turn to F♭maj7 – G♭,
//  borrowed from A♭ minor, and step up into A♭ again. Second Wind
//  starts from F minor (Fm7 – D♭maj7 – A♭ – E♭/G). The breakdown has
//  its own slower chords, two bars each: Fm9 – D♭maj9 – A♭/C – E♭/G –
//  B♭m9 – E♭11 – F♭maj7 – G♭.
//
//  Recordings (see src/lib/samples.js): the piano (riff, tune and
//  breakdown), the strings (stabs, runs, pad and the answering line),
//  the hand claps, shaker and congas, and the ride, crash and toms of
//  the drum kit. The kick, hats and bass are machines, as in the
//  style. The recorded players sit a few milliseconds behind the
//  beat, by a different amount each note (see late()).
//
//  One conductor function runs on every 16th note (at the bottom) and
//  works everything out from the bar and step, so you can jump to any
//  section and it plays right.
// ─────────────────────────────────────────────────────────────
import * as Tone from "tone";
import { automation, collector, everyStep, lineAt, noteAt, sectionAt, steps } from "../lib/music.js";
import { kit, loadSamples, sampler } from "../lib/samples.js";

// The main sections share one function; `halves` says what plays in each
// 8-bar half: which riff (AB swaps every four bars), bass and string-stab
// patterns, congas, the ride, the tune (A or B), how loud its upper octave
// is, whether the strings play their answering line, and whether they
// double the tune. `run` ends the section with a rising string run.
export const info = {
  title: "Keys to the City",
  description:
    "Piano house in A♭ major: a recorded piano riff pushed onto the off-beats, a bouncing bass, hand claps, congas and disco strings.",
  style: "Piano house", // a short label for the song list
  bpm: 125,
  tags: ["uplifting", "dance", "groovy", "fable-5-2-extra"],
  swing: 0.1,
  length: 144, // bars: 144 × 240 / 125 ≈ 4:36
  sections: [
    { name: "Intro", start: 0, type: "intro", prog: "main" },
    { name: "Keys", start: 8, type: "main", prog: "main", halves: [
      { riff: "A", bass: "A" },
      { riff: "A", bass: "A", congas: "A" },
    ] },
    { name: "Lift", start: 24, type: "main", prog: "main", run: true, halves: [
      { riff: "AB", bass: "A", congas: "A", stabs: "A" },
      { riff: "AB", bass: "B", congas: "A", stabs: "A", ride: true },
    ] },
    { name: "Hands Up", start: 40, type: "main", prog: "main", halves: [
      { riff: "AB", bass: "B", congas: "A", stabs: "A", ride: true, tune: "A", octave: 0.3 },
      { riff: "AB", bass: "B", congas: "B", stabs: "B", ride: true, tune: "A", octave: 0.3 },
    ] },
    { name: "Breakdown", start: 56, type: "breakdown", prog: "breakdown" },
    { name: "Build", start: 72, type: "build", prog: "build" },
    { name: "Peak", start: 80, type: "main", prog: "main", halves: [
      { riff: "AB", bass: "B", congas: "B", stabs: "B", ride: true, tune: "A", octave: 0.6 },
      { riff: "AB", bass: "B", congas: "B", stabs: "B", ride: true, tune: "A", octave: 0.6, answer: true },
    ] },
    { name: "Second Wind", start: 96, type: "main", prog: "second", run: true, halves: [
      { riff: "B", bass: "A", congas: "A", stabs: "A", tune: "B", octave: 0.3 },
      { riff: "AB", bass: "B", congas: "B", stabs: "B", ride: true, tune: "A", octave: 0.5, answer: true },
    ] },
    { name: "Final", start: 112, type: "main", prog: "main", halves: [
      { riff: "AB", bass: "B", congas: "B", stabs: "B", ride: true, tune: "A", octave: 0.7, answer: true },
      { riff: "AB", bass: "B", congas: "B", stabs: "B", ride: true, tune: "A", octave: 0.7, double: true },
    ] },
    { name: "Outro", start: 128, type: "outro", prog: "outro" },
  ],
};

// Levels in dB, one line: the first place to look when balancing.
const VOLUME = { kick: -7, hat: -31, openHat: -28, claps: -10, shaker: -22, congas: -4, toms: -6, ride: -18, crash: -22, bass: -5, sub: -12, piano: 0, lead: 3.5, stabs: -14, runs: -12, pad: -11, answer: -10, whoosh: -11 };

// ── Harmony ──────────────────────────────────────────────────
// bass:  the root and the fifth the bass line plays (MIDI numbers, E1 = 28)
// lh:    the pianist's left hand: one low note (the bass has the rest)
// rh:    the right hand's chord
// sus:   the neighbour chord the answering riff leans on (it falls back to rh)
// str:   the notes the strings stab     pad: the strings' held chord
// roll:  the wide, slow chord of the breakdown
// F♭maj7 is written as E major (E, G♯, B, D♯), which is the same keys.
const CHORDS = {
  Ab: { bass: [32, 39], lh: "Ab2", rh: ["Eb4", "Ab4", "C5"], sus: ["F4", "Ab4", "Db5"], str: ["C5", "Eb5", "Ab5"], pad: ["Ab3", "Eb4", "C5"] },
  AbC: { bass: [36, 39], lh: "C3", rh: ["Eb4", "Ab4", "C5"], sus: ["F4", "Ab4", "Db5"], str: ["Eb5", "Ab5", "C6"], pad: ["C4", "Eb4", "Ab4"], roll: ["C3", "Ab3", "Eb4", "Ab4", "C5", "Eb5"] },
  Fm7: { bass: [29, 36], lh: "F2", rh: ["Eb4", "Ab4", "C5"], sus: ["F4", "Bb4", "Db5"], str: ["C5", "Eb5", "Ab5"], pad: ["F3", "Eb4", "Ab4"] },
  Dbmaj7: { bass: [37, 32], lh: "Db3", rh: ["F4", "Ab4", "C5"], sus: ["Gb4", "Bb4", "Db5"], str: ["C5", "F5", "Ab5"], pad: ["Db4", "F4", "C5"] },
  Eb: { bass: [39, 34], lh: "Eb2", rh: ["G4", "Bb4", "Eb5"], sus: ["Ab4", "C5", "Eb5"], str: ["Bb4", "Eb5", "G5"], pad: ["Eb4", "G4", "Bb4"] },
  EbG: { bass: [31, 34], lh: "G2", rh: ["G4", "Bb4", "Eb5"], sus: ["Ab4", "C5", "Eb5"], str: ["Bb4", "Eb5", "G5"], pad: ["G3", "Eb4", "Bb4"], roll: ["G2", "Eb3", "Bb3", "Eb4", "G4", "Bb4"] },
  Bbm7: { bass: [34, 29], lh: "Bb2", rh: ["F4", "Ab4", "Db5"], sus: ["G4", "Bb4", "Eb5"], str: ["Db5", "F5", "Ab5"], pad: ["Bb3", "F4", "Db5"] },
  Fb: { bass: [28, 35], lh: "E2", rh: ["D#4", "G#4", "B4"], sus: ["E4", "G#4", "C#5"], str: ["B4", "D#5", "G#5"], pad: ["E4", "G#4", "D#5"], roll: ["E2", "B2", "G#3", "D#4", "G#4", "B4"] },
  Gb: { bass: [30, 37], lh: "Gb2", rh: ["F4", "Bb4", "Db5"], sus: ["Gb4", "B4", "Eb5"], str: ["Db5", "F5", "Bb5"], pad: ["Gb3", "Db4", "Bb4"], roll: ["Gb2", "Db3", "Bb3", "Db4", "Ab4", "Bb4"] },
  // The breakdown's chords
  Fm9: { bass: [29, 36], roll: ["F2", "C3", "Ab3", "Eb4", "G4", "C5"] },
  Dbmaj9: { bass: [37, 32], roll: ["Db3", "Ab3", "C4", "F4", "Ab4", "Eb5"] },
  Bbm9: { bass: [34, 29], roll: ["Bb2", "F3", "Db4", "Ab4", "C5", "F5"] },
  Eb11: { bass: [39, 34], roll: ["Eb2", "Bb2", "Db4", "F4", "Ab4", "Db5"] },
  // The build: chords climbing over an E♭ in the bass
  DbEb: { bass: [39, 34], lh: "Eb2", rh: ["F4", "Ab4", "Db5"], str: ["Ab4", "Db5", "F5"], pad: ["Eb4", "Ab4", "Db5"] },
  AbEb: { bass: [39, 34], lh: "Eb2", rh: ["Ab4", "C5", "Eb5"], str: ["C5", "Eb5", "Ab5"], pad: ["Eb4", "Ab4", "C5"] },
  DbEb2: { bass: [39, 34], lh: "Eb2", rh: ["Ab4", "Db5", "F5"], str: ["Db5", "F5", "Ab5"], pad: ["F4", "Ab4", "Db5"] },
  Eb7: { bass: [39, 34], lh: "Eb2", rh: ["Bb4", "Db5", "G5"], str: ["Db5", "G5", "Bb5"], pad: ["G4", "Bb4", "Db5"] },
};
const C = CHORDS;
// One chord per bar; each section names the list it uses (`prog`).
const PROGRESSIONS = {
  main: [C.Ab, C.Fm7, C.Dbmaj7, C.Eb, C.AbC, C.Fm7, C.Dbmaj7, C.Eb, C.Ab, C.Fm7, C.Dbmaj7, C.Eb, C.AbC, C.Fm7, C.Fb, C.Gb],
  second: [C.Fm7, C.Dbmaj7, C.Ab, C.EbG, C.Fm7, C.Dbmaj7, C.Bbm7, C.Eb, C.Ab, C.Fm7, C.Dbmaj7, C.Eb, C.AbC, C.Fm7, C.Fb, C.Gb],
  breakdown: [C.Fm9, C.Fm9, C.Dbmaj9, C.Dbmaj9, C.AbC, C.AbC, C.EbG, C.EbG, C.Bbm9, C.Bbm9, C.Eb11, C.Eb11, C.Fb, C.Fb, C.Gb, C.Gb],
  build: [C.DbEb, C.DbEb, C.AbEb, C.AbEb, C.DbEb2, C.DbEb2, C.Eb7, C.Eb7],
  outro: [C.Ab, C.Fm7, C.Dbmaj7, C.Eb, C.AbC, C.Fm7, C.Dbmaj7, C.Eb, C.Ab, C.Fm7, C.Dbmaj7, C.Eb, C.Dbmaj7, C.Eb, C.Ab, C.Ab],
};
function chordAt(bar) {
  const section = sectionAt(info, Math.min(bar, info.length - 1));
  const list = PROGRESSIONS[section.prog];
  return list[section.bar % list.length];
}
const isTurn = (chord) => chord === C.Fb || chord === C.Gb; // the borrowed bars

// ── The piano riff ───────────────────────────────────────────
// Two bars, one character per 16th. X = the chord with both hands,
// x = right hand only, s = the neighbour chord (right hand), N = the NEXT
// bar's chord with both hands, a 16th-and-a-bit early: the push that makes
// it house piano. "-" holds, "." is silence.
const RIFF = {
  // The riff: a 3+3+4 push, then the next chord early
  A: "X..x ..x. ..x. x.N- -..x ..x. X..x ..N-",
  // The answer: the same push, leaning on neighbour chords that fall back
  B: "X..s x..x ..s. x.N- -..x ..s. X..x .sN-",
  // The build: straight 8ths
  pulse: "X.x. x.x. X.x. x.x. X.x. x.x. X.x. x.x.",
  // The outro: just the bones
  out: "X... ..x. ..x. ..N- -... ..x. X... ..N-",
};
const RIFF_VELOCITY = { X: 0.92, x: 0.72, s: 0.62, N: 0.98 };

// ── The tune (the pianist's right hand, in the peaks) ────────
// One line per bar, one note per 16th ("-" holds, "." is silence).
// The first four bars call, the next four answer and climb to C6.
const TUNE_A = [
  "Eb5 - - C5 - - Eb5 - F5 - - Eb5 - - C5 -",
  "Ab5 - - - - - - - F5 - - - . . Eb5 F5",
  "Ab5 - - F5 - - Ab5 - Bb5 - - Ab5 - - F5 -",
  "G5 - - - - - - - Eb5 - - - - - . .",
  "Eb5 - - C5 - - Eb5 - F5 - - Eb5 - - Ab5 -",
  "C6 - - - - - Bb5 - Ab5 - - - . . F5 Ab5",
  "Bb5 - - Ab5 - - F5 - Ab5 - - - Eb5 - - -",
  "G5 - - - - - Bb5 - Ab5 - G5 - Eb5 - - -",
];
// Over the borrowed bars (F♭maj7, then G♭) the tune bends with the chords
// and climbs to D♭6, ready to land on the next A♭.
const TUNE_TURN = [
  "Ab5 - - - - - Eb5 - B4 - - - Eb5 - Ab5 -",
  "Bb5 - - - - - Db6 - - - - - Bb5 - Db6 -",
];
// Second Wind's tune: flowing 8ths from F minor, reaching F6
const TUNE_B = [
  "F5 - Ab5 - C6 - Bb5 - Ab5 - - - G5 - Ab5 -",
  "F5 - - - - - - - . . Db5 - F5 - Ab5 -",
  "C6 - Bb5 - Ab5 - Eb5 - - - - - F5 - Ab5 -",
  "Bb5 - - - - - - - G5 - - - - - . .",
  "F5 - Ab5 - C6 - Bb5 - Ab5 - - - C6 - Db6 -",
  "Eb6 - - - - - Db6 - C6 - - - Ab5 - - -",
  "Bb5 - Db6 - F6 - Eb6 - Db6 - - - Bb5 - - -",
  "C6 - - - Bb5 - - - G5 - - - Bb5 - Eb6 -",
];

// ── The strings' answering line ──────────────────────────────
// Long notes that move when the tune holds still (played in octaves).
const ANSWER = [
  "C5 - - - - - - - - - - - Eb5 - - -",
  "F5 - - - - - - - - - - - Eb5 - - -",
  "Db5 - - - - - - - - - - - F5 - - -",
  "G5 - - - - - - - Bb5 - - - - - - -",
  "Ab5 - - - - - - - - - - - G5 - - -",
  "F5 - - - - - - - - - - - Ab5 - - -",
  "Ab5 - - - - - - - F5 - - - - - - -",
  "G5 - - - - - - - - - - - Bb5 - - -",
];
const ANSWER_TURN = [
  "Ab5 - - - - - - - B5 - - - - - - -",
  "Bb5 - - - - - - - Db6 - - - - - - -",
];

// String stabs, two bars: x = the chord, short; n = the next bar's chord
// (with the piano's push).
const STABS = {
  A: ".... .... .... .... .... .... ..x. x.n.",
  B: "..x. .... .... x... ..x. .... x..x ..n.",
};
// The rising runs, one note per 16th: into a section from the G♭ bar, and
// up the last bar of the build (which stops a beat early).
const RUN = {
  Gb: ["Bb3", "C4", "Db4", "Eb4", "F4", "Gb4", "Ab4", "Bb4", "C5", "Db5", "Eb5", "F5", "Gb5", "Ab5", "Bb5", "C6"],
  Eb: ["Eb4", "F4", "G4", "Ab4", "Bb4", "C5", "Db5", "Eb5", "F5", "G5", "Ab5", "Bb5"],
};

// ── Bass ─────────────────────────────────────────────────────
// One character per 16th: 1 = the chord's root, 5 = its fifth, 8 = the root
// an octave up, a = a step below the NEXT chord's root (the walk between
// chords). Two-bar patterns.
const BASS = {
  A: ["1..1 ..1. .81. ..5.", "1..1 ..8. .1.5 ..a."],
  B: ["1.81 ..1. .81. 5.8.", "1.81 ..8. 51.5 .8a."],
  offbeat: ["..1. ..1. ..1. ..1."],
  eighths: ["1.1. 1.1. 1.1. 1.1."],
};
const AB_MAJOR = [8, 10, 0, 1, 3, 5, 7]; // the scale's pitch classes
// The walk-up note: the scale note just under the next root
const approach = (root) => (AB_MAJOR.includes((root - 2) % 12) ? root - 2 : root - 1);
// The sub copies the bass in one fixed octave (E1 to E♭2): always deep, never too deep
const subMidi = (midi) => 28 + ((((midi - 28) % 12) + 12) % 12);

// ── Drums ────────────────────────────────────────────────────
const SHAKER = [0.45, 0.2, 0.85, 0.3]; // how hard each 16th of a beat is
// Congas, two bars: h = open high drum, l = low drum, s = slap, m = muted touch
const CONGAS = {
  A: [".m.s ..h. .m.s .hl.", ".m.s ..h. lm.s .h.l"],
  B: [".msm ..hh .m.s .hl.", "lm.s .mh. lm.s hhll"],
};
const CONGA_SOUND = { h: ["conga", 0.8], l: ["congaLow", 0.9], s: ["congaHigh", 0.85], m: ["conga", 0.4] };

// ── Automation ───────────────────────────────────────────────
// [bar, value] points; the conductor reads these on every 16th note.
// Repeating a bar makes an instant jump.

// Drum lowpass: the intro opens up, the last bars close down
const BEAT_CUTOFF = automation([[0, 1500], [4, 5000], [7, 18000], [138, 18000], [142, 2500]], { exponential: true });

// The riff's lowpass: next door in the intro, wide open by Keys, softer in the
// breakdown, sweeping open through the build and closing as the song leaves
const PIANO_CUTOFF = automation(
  [
    [0, 480], [5, 900], [8, 2600], [10, 7000], [56, 7000], [56, 3600], [70, 4200],
    [72, 1800], [79.5, 7000], [128, 7000], [136, 4200], [142, 1600], [142, 5000],
  ],
  { exponential: true },
);
// The riff piano's level: alone in the breakdown, it comes forward
const PIANO_LEVEL = automation([[56, 1], [56, 1.6], [71.5, 1.6], [72, 1]]);
// How much of the riff piano goes to the reverb: a hall in the breakdown and at the end
const PIANO_REVERB = automation([[0, 0.3], [8, 0.1], [55, 0.1], [56, 0.45], [72, 0.4], [79, 0.14], [80, 0.1], [136, 0.1], [142, 0.4]]);

// The strings' held chords (they only play while this is above zero): under the
// tune in the peaks, swelling through the second half of the breakdown
const PAD_LEVEL = automation([
  [40, 0], [40, 0.5], [55, 0.5], [56, 0], [63, 0], [70, 1.5], [72, 1.1], [79.5, 1.6], [80, 0.6],
  [96, 0.8], [112, 0.9], [128, 0.5], [136, 0.25], [141.9, 0.25], [142, 1],
]);

// Thins the whole mix out at the top of the build, so the return hits harder
const MIX_HIGHPASS = automation([[77, 20], [79.75, 240], [80, 20]], { exponential: true });

// A gentle fade under the last chord
const FADE_OUT = automation([[142.5, 1], [144, 0.3]], { exponential: true });

// ── Little helpers ───────────────────────────────────────────
const pick = (patterns, bar) => patterns[bar % patterns.length];
const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);
const shift = (note, semitones) => Tone.Frequency(note).transpose(semitones).toNote();

// A small deterministic "random" number from 0 to 1 for (bar, step, salt), so
// the same bar always plays the same way.
function hash(bar, step, salt = 0) {
  let h = Math.imul(bar + 1, 73856093) ^ Math.imul(step + 1, 19349663) ^ Math.imul(salt + 1, 83492791);
  h = Math.imul(h ^ (h >>> 15), 2246822519);
  h = Math.imul(h ^ (h >>> 13), 3266489917);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
// A player's feel: up to `ms` milliseconds behind the beat, by a different
// amount for every (bar, step). Only the recorded players get it.
const late = (ms, bar, step, salt) => (ms / 1000) * hash(bar, step, salt);

// The recordings the song plays; the player loads them before it starts.
export const load = () => Promise.all(["piano", "strings", "strings-spiccato", "drums", "hand-percussion"].map(loadSamples));

export function createSong() {
  const { add, dispose } = collector();

  // ── Mixing ──────────────────────────────────────────────────
  //   drums, percussion ─→ drumFilter ───────┐
  //   bass, sub ─→ bassBus (ducks hard) ─────┤
  //   pianos, strings ─→ musicBus ───────────┼→ out ─→ mixHighpass ─→ ceiling ─→ speakers
  //   whoosh, reverb, echo ──────────────────┘
  // Both buses duck on every kick: the bass so the kick punches through,
  // the pianos and strings for the pump (the riff's pushes land between kicks).
  //
  // The ceiling: a soft clipper for the instants when a piano chord, the tune
  // and a bass note all crest together. Up to -6 dBFS it leaves the sound
  // exactly as it is; above that it rounds the tops of the waves off, so
  // nothing passes -2.5 dBFS. It works on ±2 (halved going in, doubled coming
  // out) so even an overload is rounded off rather than flattened. The mix
  // goes in half a decibel hot (0.53, not 0.5): the song's overall level.
  const KNEE = 0.5; // -6 dBFS
  const CEILING = 0.75; // -2.5 dBFS
  const soften = (x) => {
    const over = Math.abs(x) - KNEE;
    if (over <= 0) return x;
    return Math.sign(x) * (KNEE + (CEILING - KNEE) * Math.tanh(over / (CEILING - KNEE)));
  };
  const ceiling = add(new Tone.WaveShaper((x) => soften(2 * x) / 2, 4096));
  ceiling.oversample = "4x";
  ceiling.chain(add(new Tone.Gain(2)), Tone.getDestination());
  const mixHighpass = add(new Tone.Filter({ type: "highpass", frequency: 20, rolloff: -12 }));
  mixHighpass.chain(add(new Tone.Gain(0.53)), ceiling);
  const out = add(new Tone.Gain(1).connect(mixHighpass));

  // One shared reverb and one shared ping-pong echo, fed by send gains.
  const reverbIn = add(new Tone.Filter(200, "highpass"));
  const reverb = add(new Tone.Reverb({ decay: 2.8, preDelay: 0.02, wet: 1 }));
  reverbIn.chain(reverb, add(new Tone.Filter({ type: "lowpass", frequency: 6000, rolloff: -12 })), out);
  const verbSend = (amount) => add(new Tone.Gain(amount).connect(reverbIn));

  const delayIn = add(new Tone.Filter(300, "highpass"));
  const delay = add(new Tone.PingPongDelay({ delayTime: "8n.", feedback: 0.3, wet: 1 }));
  delayIn.chain(delay, add(new Tone.Filter({ type: "lowpass", frequency: 3600, rolloff: -12 })), out);
  const delaySend = (amount) => add(new Tone.Gain(amount).connect(delayIn));

  const drumFilter = add(new Tone.Filter({ type: "lowpass", frequency: 18000, rolloff: -24 }).connect(out));
  const bassBus = add(new Tone.Gain(1).connect(out));
  const musicBus = add(new Tone.Gain(1).connect(out));

  // Smooth sidechain: dips just before the kick and eases back.
  function duck(gain, time, depth, recover) {
    gain.cancelAndHoldAtTime(Math.max(0, time - 0.01));
    gain.linearRampToValueAtTime(depth, time);
    gain.linearRampToValueAtTime(depth, time + 0.04);
    gain.linearRampToValueAtTime(1, time + recover);
  }

  // ── Drums ───────────────────────────────────────────────────
  // Kick: a sine that drops fast in pitch, tuned to A♭
  const kickSynth = add(
    new Tone.MembraneSynth({
      pitchDecay: 0.04,
      octaves: 5.5,
      envelope: { attack: 0.001, decay: 0.3, sustain: 0, release: 0.06 },
      volume: VOLUME.kick,
    }).connect(drumFilter),
  );
  function kick(time, velocity = 1) {
    kickSynth.triggerAttackRelease("Ab1", 0.25, time, velocity);
    duck(bassBus.gain, time, 0.35, 0.15);
    duck(musicBus.gain, time, 0.62, 0.24);
  }

  // Hats: a tick on the 16ths either side of an open hat on every off-beat
  const hatTone = add(new Tone.Filter({ type: "lowpass", frequency: 9500, rolloff: -12 }));
  hatTone.chain(add(new Tone.Panner(0.16)), drumFilter);
  const closedHat = add(
    new Tone.NoiseSynth({
      noise: { type: "white" },
      envelope: { attack: 0.001, decay: 0.035, sustain: 0, release: 0.02 },
      volume: VOLUME.hat,
    }),
  );
  closedHat.chain(add(new Tone.Filter(7500, "highpass")), hatTone);
  const openHat = add(
    new Tone.NoiseSynth({
      noise: { type: "white" },
      envelope: { attack: 0.002, decay: 0.13, sustain: 0, release: 0.03 },
      volume: VOLUME.openHat,
    }),
  );
  openHat.chain(add(new Tone.Filter(7000, "highpass")), hatTone);

  // Hand claps (a group of people) on 2 and 4, with single claps for rolls
  const claps = add(kit("hand-percussion", { volume: VOLUME.claps }));
  const clapTone = add(new Tone.Filter({ type: "lowpass", frequency: 8000, rolloff: -12 }).connect(drumFilter));
  claps.connect(clapTone);
  clapTone.connect(verbSend(0.16));

  // Shaker: on every 16th (the swing shuffles them), a touch to the left
  const shaker = add(kit("hand-percussion", { volume: VOLUME.shaker }));
  shaker.chain(
    add(new Tone.Filter(500, "highpass")),
    add(new Tone.Filter({ type: "lowpass", frequency: 9000, rolloff: -12 })),
    add(new Tone.Panner(-0.22)),
    drumFilter,
  );

  // Congas, left of centre; toms, ride and crash from the drum kit
  const congas = add(kit("hand-percussion", { volume: VOLUME.congas }));
  const congaPan = add(new Tone.Panner(-0.14).connect(drumFilter));
  congas.connect(congaPan);
  congaPan.connect(verbSend(0.1));
  const toms = add(kit("drums", { volume: VOLUME.toms }));
  toms.chain(add(new Tone.Panner(0.1)), drumFilter);
  const cymbalTone = add(new Tone.Filter({ type: "lowpass", frequency: 8500, rolloff: -12 }).connect(drumFilter));
  cymbalTone.connect(verbSend(0.2));
  const ride = add(kit("drums", { volume: VOLUME.ride }));
  ride.chain(add(new Tone.Panner(0.24)), cymbalTone);
  const crashes = add(kit("drums", { volume: VOLUME.crash }).connect(cymbalTone));
  const crash = (time, velocity = 1) => crashes.play("crash", time, velocity);

  function congaHit(time, bar, step, name) {
    const c = noteAt(pick(CONGAS[name], bar), step);
    if (!c) return;
    const [drum, velocity] = CONGA_SOUND[c.symbol];
    congas.play(drum, time + late(6, bar, step, 8), velocity * (0.85 + 0.15 * hash(bar, step, 9)));
  }

  // The standard kit; options switch parts on and off.
  function beat(time, bar, step, { kicks = true, hats = true, shake = 1, clap = true, conga = null, rides = false, level = 1 } = {}) {
    if (kicks && step % 4 === 0) kick(time, level);
    if (hats) {
      if (step % 4 === 2) openHat.triggerAttack(time, level * (0.8 + 0.2 * hash(bar, step, 1)));
      else if (step % 4) closedHat.triggerAttack(time, level * (step % 4 === 3 ? 0.75 : 0.5));
    }
    if (shake > 0) {
      shaker.play("shaker", time + late(5, bar, step, 2), shake * SHAKER[step % 4] * (0.85 + 0.3 * hash(bar, step, 3)));
    }
    if (clap && step % 8 === 4) claps.play("claps", time + late(3, bar, step, 4), 0.85 + 0.15 * hash(bar, step, 5));
    if (conga) congaHit(time, bar, step, conga);
    if (rides && step % 2 === 0) {
      ride.play("ride", time + late(4, bar, step, 6), (step % 4 ? 0.36 : 0.52) * (0.9 + 0.2 * hash(bar, step, 7)));
    }
  }

  // ── Bass: an FM "donk" for the bounce, over a sine sub ──────
  const bassMid = add(
    new Tone.FMSynth({
      harmonicity: 1,
      modulationIndex: 6,
      oscillator: { type: "sine" },
      modulation: { type: "sine" },
      envelope: { attack: 0.003, decay: 0.22, sustain: 0.55, release: 0.07 },
      modulationEnvelope: { attack: 0.002, decay: 0.11, sustain: 0.12, release: 0.07 },
      volume: VOLUME.bass,
    }),
  );
  bassMid.chain(
    add(new Tone.Filter({ type: "lowpass", frequency: 1100, rolloff: -12 })),
    add(new Tone.Filter(60, "highpass")), // the sub takes care of the very bottom
    bassBus,
  );
  const bassSub = add(
    new Tone.Synth({
      oscillator: { type: "sine" },
      envelope: { attack: 0.006, decay: 0.1, sustain: 0.9, release: 0.07 },
      volume: VOLUME.sub,
    }).connect(bassBus),
  );

  function bassNote(midi, time, length, velocity = 1) {
    const duration = Math.max(0.12, steps(length) * 0.95);
    bassMid.triggerAttackRelease(hz(midi + 12), duration, time, velocity);
    bassSub.triggerAttackRelease(hz(subMidi(midi)), duration, time, velocity);
  }
  function bassline(time, bar, step, name, velocity = 1) {
    const b = noteAt(pick(BASS[name], bar), step);
    if (!b) return;
    const [root, fifth] = chordAt(bar).bass;
    const midi = { 1: root, 5: fifth, 8: root + 12, a: approach(chordAt(bar + 1).bass[0]) }[b.symbol];
    bassNote(midi, time, b.length, velocity * (0.88 + 0.12 * hash(bar, step, 12)));
  }
  // A long, plain sub note (the breakdown and the last chord)
  function subNote(chord, time, length, velocity = 0.6) {
    bassSub.triggerAttackRelease(hz(subMidi(chord.bass[0])), length, time, velocity);
  }

  // ── The piano ───────────────────────────────────────────────
  // Two pianos from the same recordings: the riff (through the filter the
  // intro and breakdown close) and the tune, which stays bright and has an echo.
  const pianoFilter = add(new Tone.Filter({ type: "lowpass", frequency: 7000, rolloff: -12, Q: 0.5 }));
  const pianoGain = add(new Tone.Gain(1)); // level follows PIANO_LEVEL
  const piano = add(sampler("piano", { release: 0.45, volume: VOLUME.piano }));
  piano.chain(pianoFilter, add(new Tone.Filter(110, "highpass")), pianoGain, add(new Tone.Panner(-0.1)), musicBus);
  const pianoVerb = verbSend(0.1);
  pianoFilter.connect(pianoVerb);

  const lead = add(sampler("piano", { release: 0.5, volume: VOLUME.lead }));
  const leadTone = add(new Tone.Filter({ type: "lowpass", frequency: 8000, rolloff: -12 }));
  lead.chain(leadTone, add(new Tone.Panner(0.1)), musicBus);
  leadTone.connect(verbSend(0.2));
  leadTone.connect(delaySend(0.12));

  // A chord as a hand plays it: a touch late, the notes a few milliseconds
  // apart from the bottom up, and no two hits quite as hard.
  function pianoChord(notes, time, length, velocity, bar, step, roll = 0.008) {
    const start = time + late(8, bar, step, 20);
    notes.forEach((note, i) => {
      piano.triggerAttackRelease(note, length, start + i * roll, velocity * (0.9 + 0.2 * hash(bar, step, 21 + i)));
    });
  }

  function riff(time, bar, step, name, level = 1) {
    const r = noteAt(RIFF[name], (bar % 2) * 16 + step);
    if (!r) return;
    const chord = r.symbol === "N" ? chordAt(bar + 1) : chordAt(bar);
    if (!chord.rh) return; // the breakdown's chords have no riff: hold the last one
    const right = r.symbol === "s" ? chord.sus ?? chord.rh : chord.rh;
    const notes = r.symbol === "X" || r.symbol === "N" ? [chord.lh, ...right] : right;
    const velocity = level * RIFF_VELOCITY[r.symbol] * (0.9 + 0.1 * hash(bar, step, 22));
    pianoChord(notes, time, steps(r.length) + 0.14, velocity, bar, step);
  }

  // ── Strings ─────────────────────────────────────────────────
  const stringTone = add(new Tone.Filter({ type: "lowpass", frequency: 6000, rolloff: -12 }));
  stringTone.chain(add(new Tone.Panner(0.14)), musicBus);
  stringTone.connect(verbSend(0.3));
  const stabs = add(sampler("strings-spiccato", { volume: VOLUME.stabs }).connect(stringTone));
  const runs = add(sampler("strings", { attack: 0.02, release: 0.22, volume: VOLUME.runs }).connect(stringTone));
  const padGain = add(new Tone.Gain(0).connect(stringTone)); // level follows PAD_LEVEL
  const pad = add(sampler("strings", { attack: 0.6, release: 1.4, volume: VOLUME.pad }).connect(padGain));
  const answer = add(sampler("strings", { attack: 0.1, release: 0.6, volume: VOLUME.answer }).connect(stringTone));

  function stabChord(chord, time, bar, step, level = 1) {
    if (!chord.str) return;
    stabs.triggerAttackRelease(chord.str, steps(1.2), time + late(6, bar, step, 30), level * (0.75 + 0.2 * hash(bar, step, 31)));
  }
  function stab(time, bar, step, name, level = 1) {
    const s = noteAt(STABS[name], (bar % 2) * 16 + step);
    if (s) stabChord(s.symbol === "n" ? chordAt(bar + 1) : chordAt(bar), time, bar, step, level);
  }
  // One note of a run, with the octave below for body; it grows as it climbs
  function run(time, bar, step, scale, level = 1) {
    const note = RUN[scale][step];
    if (!note) return;
    const velocity = level * (0.4 + (0.6 * step) / 15);
    runs.triggerAttackRelease([shift(note, -12), note], steps(1.5), time + late(4, bar, step, 32), velocity);
  }
  // A held chord, while the pad lane is up
  function padChord(time, bar, chord, length) {
    if (PAD_LEVEL(bar) > 0.01 || PAD_LEVEL(bar + length / 16 - 0.1) > 0.01) {
      pad.triggerAttackRelease(chord.pad ?? chord.roll.slice(2, 5), steps(length), time + late(8, bar, 0, 33), 0.7);
    }
  }
  function answerLine(time, bar, step, sb, chord) {
    const line = isTurn(chord) ? ANSWER_TURN[chord === C.Fb ? 0 : 1] : ANSWER[sb % 8];
    const n = lineAt(line, step);
    if (!n) return;
    answer.triggerAttackRelease([shift(n.note, -12), n.note], steps(n.length) + 0.1, time + late(10, bar, step, 34), 0.72);
  }

  // The tune: which of its bars goes with this bar of the section
  const tuneBar = (which, sb, chord) =>
    which === "B" ? TUNE_B[sb % 8] : isTurn(chord) ? TUNE_TURN[chord === C.Fb ? 0 : 1] : TUNE_A[sb % 8];
  // octave: how loud the octave above is (0 = none); double: the strings join in
  function tune(time, bar, step, which, sb, chord, { octave = 0, double = false, level = 1 } = {}) {
    const n = lineAt(tuneBar(which, sb, chord), step);
    if (!n) return;
    const at = time + late(12, bar, step, 40);
    const length = steps(n.length) + 0.06;
    const velocity = level * (0.82 + 0.18 * hash(bar, step, 41));
    lead.triggerAttackRelease(n.note, length, at, velocity);
    if (octave) lead.triggerAttackRelease(shift(n.note, 12), length, at + 0.005, velocity * octave);
    if (double) answer.triggerAttackRelease(n.note, length + 0.12, at, 0.8);
  }

  // ── Transition effects ──────────────────────────────────────
  // Whoosh: noise through a bandpass, always running; its gain decides how
  // much you hear. It swells into new sections and is the build's riser.
  const whooshFilter = add(new Tone.Filter({ type: "bandpass", frequency: 400, Q: 1.2 }));
  const whooshGain = add(new Tone.Gain(0).connect(out));
  whooshGain.connect(verbSend(0.4));
  const whoosh = add(new Tone.Noise({ type: "white", volume: VOLUME.whoosh }));
  whoosh.chain(whooshFilter, add(new Tone.Filter({ type: "lowpass", frequency: 4500, rolloff: -24 })), whooshGain);
  whoosh.start();

  function swell(time, length, top = 0.5) {
    const g = whooshGain.gain;
    g.cancelAndHoldAtTime(time);
    g.linearRampToValueAtTime(0.02, time + 0.02);
    g.linearRampToValueAtTime(top, time + length - 0.03);
    g.linearRampToValueAtTime(0, time + length + 0.06);
    const f = whooshFilter.frequency;
    f.cancelAndHoldAtTime(time);
    f.exponentialRampToValueAtTime(400, time + 0.02);
    f.exponentialRampToValueAtTime(3500, time + length);
  }

  // ── Sections ────────────────────────────────────────────────
  // Each gets { time, bar, step, section, progress }: section.bar counts
  // from the start of the section, progress goes 0 → 1 across it.
  const isLastBar = (section) => section.bar === section.bars - 1;

  // Last bar of a section: a swell rises into the next one and the toms roll down.
  function fill(time, bar, step) {
    if (step === 0) swell(time, steps(16));
    if (step >= 12) toms.play(step < 14 ? "tom" : "tomLow", time + late(5, bar, step, 10), 0.45 + (step - 12) * 0.1);
  }

  function intro({ time, bar, step, section }) {
    const sb = section.bar;
    // Kick and hats from the start (muffled, see BEAT_CUTOFF); the shaker
    // creeps in, and the riff plays next door (see PIANO_CUTOFF).
    beat(time, bar, step, { clap: false, shake: sb < 2 ? 0 : Math.min(1, 0.3 + sb * 0.1) });
    riff(time, bar, step, "A", 0.6 + sb * 0.04);
    if (isLastBar(section)) {
      if (step === 0) swell(time, steps(16));
      if (step === 12 || step === 14 || step === 15) claps.play("clap", time, 0.5 + (step - 12) * 0.15); // a flam
    }
  }

  // Keys, Lift, Hands Up, Peak, Second Wind and Final (see `halves` in info.sections)
  function main({ time, bar, step, section }) {
    const sb = section.bar;
    const part = section.halves[sb < 8 ? 0 : 1];
    const chord = chordAt(bar);
    const last = isLastBar(section);
    const intoBreakdown = last && info.sections[section.index + 1]?.type === "breakdown";
    const cut = intoBreakdown && step >= 8; // the beat stops halfway through the last bar

    if (step === 0 && sb === 0) crash(time, 0.8);
    beat(time, bar, step, {
      kicks: !cut,
      hats: !cut,
      clap: !cut,
      shake: cut ? 0.5 : 1,
      conga: cut ? null : part.congas,
      rides: part.ride && !cut,
    });
    if (intoBreakdown) {
      if (step === 0) swell(time, steps(16), 0.6);
    } else if (last) {
      fill(time, bar, step);
      if (section.run) run(time, bar, step, "Gb");
    }

    if (!cut) bassline(time, bar, step, part.bass);
    const name = part.riff === "AB" ? (Math.floor(sb / 4) % 2 ? "B" : "A") : part.riff;
    riff(time, bar, step, name, part.tune ? 0.86 : 1);
    if (part.stabs) stab(time, bar, step, part.stabs);
    if (step === 0) padChord(time, bar, chord, 17);
    if (part.tune) tune(time, bar, step, part.tune, sb, chord, part);
    if (part.answer) answerLine(time, bar, step, sb, chord);
  }

  function breakdown({ time, bar, step, section }) {
    const sb = section.bar;
    const chord = chordAt(bar);
    const grow = sb < 8 ? 0 : (sb - 8) / 8; // 0 → 1 across the second half
    // A wide chord every two bars, rolled slowly from the bottom, like a pianist
    // alone in the room. In the bar between, the top of the chord answers.
    if (step === 0 && sb % 2 === 0) {
      if (sb === 0) crash(time, 0.5);
      pianoChord(chord.roll, time + 0.02, steps(30), 0.5 + grow * 0.2, bar, step, 0.045);
      padChord(time, bar, chord, 33);
      if (sb >= 8) subNote(chord, time, steps(30), 0.4 + grow * 0.3);
    }
    if (sb % 2 === 1 && (step === 0 || step === 6 || step === 12)) {
      const note = chord.roll[3 + step / 6];
      piano.triggerAttackRelease(note, steps(8), time + late(20, bar, step, 50), 0.34 + grow * 0.16);
    }
    // The tune at half speed and an octave down, played freely (each note up to
    // a 40th of a second late): two bars of the breakdown for each of its bars.
    const position = (sb % 2) * 16 + step;
    if (position % 2 === 0) {
      const i = Math.floor(sb / 2);
      const n = lineAt(i < 6 ? TUNE_A[i] : TUNE_TURN[i - 6], position / 2);
      if (n) {
        lead.triggerAttackRelease(shift(n.note, -12), steps(n.length * 2) + 0.1, time + late(25, bar, step, 51), 0.85 + grow * 0.15);
      }
    }
    // The shaker returns for the last four bars, ahead of the build.
    if (sb >= 12) {
      shaker.play("shaker", time + late(5, bar, step, 2), (0.4 + (sb - 12) * 0.12) * SHAKER[step % 4]);
    }
    if (isLastBar(section) && step === 0) swell(time, steps(16), 0.35);
  }

  function build({ time, bar, step, section, progress }) {
    const sb = section.bar;
    const last = isLastBar(section);

    // The breath before the return: the last beat is silent.
    if (last && step >= 12) {
      if (step === 12) whooshGain.gain.rampTo(0, 0.05, time);
      return;
    }

    // Noise riser: louder and brighter all the way up, climbing hardest at the top.
    whooshGain.gain.rampTo(0.04 + 0.62 * progress ** 1.6, steps(1), time);
    whooshFilter.frequency.rampTo(350 * 2 ** (progress * 3.3), steps(1), time);

    // Kick and bass for six bars (off-beats, then 8ths), then out for the last two.
    if (sb < 6) {
      beat(time, bar, step, { clap: false, shake: 0.6 + progress * 0.4, level: 0.75 + progress * 0.25 });
      bassline(time, bar, step, sb < 4 ? "offbeat" : "eighths", 0.7 + progress * 0.3);
    } else {
      shaker.play("shaker", time + late(5, bar, step, 2), SHAKER[step % 4]);
    }

    // A roll of single claps that doubles in speed every two bars.
    const every = [8, 8, 4, 4, 2, 2, 1, 1][sb];
    if ((step - (every === 8 ? 4 : 0)) % every === 0) {
      claps.play("clap", time + late(3, bar, step, 4), 0.3 + progress * 0.4);
    }
    // With the kick gone, the floor tom rolls and climbs (8ths, then 16ths).
    if (sb >= 6 && (sb === 7 || step % 2 === 0)) {
      const k = (sb - 6) * 16 + step;
      toms.play("tomLow", time + late(4, bar, step, 10), 0.3 + (0.35 * k) / 28, { rate: 1 + k / 56 });
    }

    // The piano hammers 8ths as its filter opens (PIANO_CUTOFF) and its chords
    // climb; the strings hold them underneath, and run up the last bar.
    riff(time, bar, step, "pulse", 0.5 + progress * 0.5);
    if (step === 0) padChord(time, bar, chordAt(bar), 17);
    if (sb >= 4 && step % 4 === 2) stabChord(chordAt(bar), time, bar, step, 0.5 + progress * 0.5);
    if (last) run(time, bar, step, "Eb");
  }

  function outro({ time, bar, step, section }) {
    const sb = section.bar;
    if (sb === 0 && step === 0) crash(time, 0.7);

    if (sb < 14) {
      // Strip it back: congas and bass go after 8 bars, the shaker after 12,
      // leaving the kick, hats and claps under a riff that closes like a door.
      beat(time, bar, step, { conga: sb < 8 ? "A" : null, shake: sb < 12 ? 1 : 0, clap: !(sb === 13 && step >= 12) });
      if (sb < 8) bassline(time, bar, step, "A");
      riff(time, bar, step, "out", sb < 8 ? 0.9 : 0.9 - (sb - 8) * 0.06);
      // The tune's first bar, every four bars, softer each time
      if (sb % 4 === 0 && sb < 12) tune(time, bar, step, "A", 0, C.Ab, { level: 0.75 - sb * 0.03 });
      if (sb === 13) fill(time, bar, step);
    } else if (sb === 14 && step === 0) {
      // The last hit: one more kick, a crash, and A♭ with its ninth ringing out.
      kick(time);
      crash(time, 0.7);
      pianoChord(["Ab2", "Eb3", "Ab3", "C4", "Eb4", "Bb4", "C5", "Ab5"], time, steps(30), 0.8, bar, step, 0.018);
      pad.triggerAttackRelease(["Ab3", "Eb4", "C5", "Ab5"], steps(26), time, 0.7);
      subNote(C.Ab, time, steps(22), 0.8);
    }
  }

  const PLAY = { intro, main, breakdown, build, outro };

  // ── The conductor: runs on every 16th note ──────────────────
  // Each automation lane and the parameter it drives.
  const LANES = [
    [BEAT_CUTOFF, drumFilter.frequency],
    [PIANO_CUTOFF, pianoFilter.frequency],
    [PIANO_LEVEL, pianoGain.gain],
    [PIANO_REVERB, pianoVerb.gain],
    [PAD_LEVEL, padGain.gain],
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
