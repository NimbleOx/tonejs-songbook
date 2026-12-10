// ─────────────────────────────────────────────────────────────
//  Obsidian Tide: melodic techno in F♯ minor, 124 bpm.
//
//  A black beach at night: a rolling bass pulls like an undertow, an
//  arp glitters a little more with every section, and a slow, wide
//  theme (the tide) comes in on a piano, fills the breakdown and rides
//  the last drop. Just over five minutes (bar numbers count from 0,
//  like info.sections and the automation lanes; the player shows +1):
//
//    0   Intro        kick, a bowed bass drone, percussion creeping in
//    16  Undertow     the rolling bass and clap; a dark three-note arp;
//                     the piano hints at the theme once
//    32  Current      full groove; the arp gains a note; the piano plays
//                     every other pair of bars of the theme
//    48  Breakdown    no drums: the piano states the theme over strings,
//                     then the lead sings all of it, low and then high,
//                     and the last bar turns to C♯ major
//    72  Build        eight bars on C♯: kick, timpani and clap rolls, riser
//    80  High Tide    the drop: the theme on the lead over everything; the
//                     piano calls and the lead answers at the end
//    104 Ebb          a bridge on new chords: the piano answers with its
//                     own tune over a sparse bass, then a short build
//    120 Spring Tide  the biggest: the theme with a glassy octave above,
//                     a string counter-line under it, then a climbing coda
//    144 Outro        the theme's last note rings; strips back to the
//                     kick and the drone; one last chord
//
//  Harmony. The main sixteen bars: F♯m F♯m D D | A A E C♯m | F♯m F♯m
//  D D | Bm Bm C♯m E. The breakdown hears the same tune over brighter
//  chords (Dmaj7 Bm7 A E C♯m, later Dmaj7 Bm D C♯m and a C♯ major that
//  wants to go home). Ebb is Bm D A C♯m, then Bm D E C♯. The coda
//  climbs D E Bm C♯ and resolves on the outro's first beat.
//
//  Recordings (src/lib/samples.js): the piano, the string section
//  (slow swells and the counter-line), a bowed contrabass for the
//  drone, timpani, an orchestral bass drum and gong for the impacts,
//  and the ride and crash cymbals. The kick, clap, hats, percussion,
//  bass, arp, pad and lead are machines, as in the style.
//
//  One conductor function runs on every 16th note (at the bottom) and
//  works everything out from the bar and step, so you can jump to any
//  section and it plays right. Slow changes (the bass and arp filters
//  opening, levels, risers) are automation lanes.
// ─────────────────────────────────────────────────────────────
import * as Tone from "tone";
import { automation, collector, everyStep, hit, lineAt, noteAt, sectionAt, steps } from "../lib/music.js";
import { kit, loadSamples, sampler } from "../lib/samples.js";

export const info = {
  title: "Obsidian Tide",
  description:
    "Melodic techno in F♯ minor: a rolling bass, an arp that keeps opening, and a slow wide theme that arrives on piano and strings and rides the last drop.",
  style: "Melodic techno", // a short label for the song list
  bpm: 124,
  tags: ["dark", "epic", "dance", "hypnotic", "fable-5-2-extra"],
  length: 160, // bars: 160 × 240 / 124 ≈ 5:10
  sections: [
    { name: "Intro", start: 0, type: "intro" },
    // stage: how far the arp has opened (how many notes of its figure it plays)
    { name: "Undertow", start: 16, type: "groove", stage: 1 },
    { name: "Current", start: 32, type: "groove", stage: 2 },
    { name: "Breakdown", start: 48, type: "breakdown" },
    { name: "Build", start: 72, type: "build" },
    { name: "High Tide", start: 80, type: "drop" },
    { name: "Ebb", start: 104, type: "ebb" },
    { name: "Spring Tide", start: 120, type: "final" },
    { name: "Outro", start: 144, type: "outro" },
  ],
};

// Levels in dB, all on one line: the first place to look when balancing.
const VOLUME = { kick: -5.5, clap: -15, hat: -25.5, shut: -31, ride: -17, crash: -17, perc: -17, sub: -14.5, bass: -23, arp: -11, pad: -19, lead: -13.5, glass: -22, riser: -22, piano: -2, strings: -13, line: -10, drone: -6, timpani: -9, boom: -6, gong: -12 };

// ── Harmony ──────────────────────────────────────────────────
// degree:  the root's step in the F♯ minor scale (F♯ = 0, G♯ = 1, A = 2 ...)
// low:     the root as the piano's left hand plays it, in octaves
// timp:    the root where the timpani can reach it
// pad:     a close voicing for the synth pad
// strings: a wide voicing for the string section
// arp:     the arp's figure, in playing order. Early sections play only its
//          first three notes; each stage adds more (see ARP_NOTES).
const CHORDS = {
  "F#m": { degree: 0, low: ["F#1", "F#2"], timp: "F#2", pad: ["F#3", "A3", "C#4", "E4"], strings: ["F#2", "C#3", "A3", "C#4", "F#4"], arp: ["F#3", "C#4", "F#4", "A4", "C#5", "A4", "E5", "C#5"] },
  D: { degree: 5, low: ["D2", "D3"], timp: "D3", pad: ["F#3", "A3", "D4"], strings: ["D2", "A2", "F#3", "A3", "D4"], arp: ["F#3", "A3", "D4", "F#4", "A4", "F#4", "D5", "A4"] },
  Dmaj7: { degree: 5, low: ["D2", "D3"], timp: "D3", pad: ["F#3", "A3", "C#4"], strings: ["D2", "A2", "F#3", "C#4", "F#4"], arp: ["F#3", "A3", "D4", "F#4", "A4", "F#4", "C#5", "A4"] },
  A: { degree: 2, low: ["A1", "A2"], timp: "A2", pad: ["E3", "A3", "C#4"], strings: ["A2", "E3", "C#4", "E4", "A4"], arp: ["E3", "A3", "C#4", "E4", "A4", "E4", "C#5", "A4"] },
  E: { degree: 6, low: ["E1", "E2"], timp: "E3", pad: ["E3", "G#3", "B3"], strings: ["E2", "B2", "G#3", "B3", "E4"], arp: ["E3", "B3", "E4", "G#4", "B4", "G#4", "E5", "B4"] },
  "C#m": { degree: 4, low: ["C#2", "C#3"], timp: "C#3", pad: ["E3", "G#3", "C#4"], strings: ["C#2", "G#2", "E3", "G#3", "C#4"], arp: ["E3", "G#3", "C#4", "E4", "G#4", "E4", "C#5", "G#4"] },
  Bm: { degree: 3, low: ["B1", "B2"], timp: "B2", pad: ["F#3", "B3", "D4"], strings: ["B2", "F#3", "D4", "F#4", "B4"], arp: ["F#3", "B3", "D4", "F#4", "B4", "F#4", "D5", "B4"] },
  Bm7: { degree: 3, low: ["B1", "B2"], timp: "B2", pad: ["F#3", "A3", "B3", "D4"], strings: ["B2", "F#3", "A3", "D4", "F#4"], arp: ["F#3", "B3", "D4", "F#4", "B4", "F#4", "D5", "B4"] },
  // C♯ major, the dominant (its third is E♯, written F): the breakdown's last bar, the builds and the coda
  "C#": { degree: 4, major: true, low: ["C#2", "C#3"], timp: "C#3", pad: ["F3", "G#3", "C#4"], strings: ["C#2", "G#2", "F3", "G#3", "C#4"], arp: ["F3", "G#3", "C#4", "F4", "G#4", "F4", "C#5", "G#4"] },
  "C#7": { degree: 4, major: true, low: ["C#2", "C#3"], timp: "C#3", pad: ["F3", "G#3", "B3", "C#4"], strings: ["C#2", "G#2", "F3", "G#3", "C#4"], arp: ["F3", "G#3", "C#4", "F4", "G#4", "F4", "B4", "G#4"] },
};

// One chord name per bar. A section plays the list named after its type
// (the others play `main`), going round again if it is longer.
const PROGRESSION = {
  main: "F#m F#m D D A A E C#m F#m F#m D D Bm Bm C#m E".split(" "),
  breakdown: "Dmaj7 Dmaj7 Bm7 Bm7 A A E C#m Dmaj7 Dmaj7 Bm7 Bm7 A A E C#m Dmaj7 Dmaj7 Bm Bm D D C#m C#".split(" "),
  build: "C#7 C#7 C#7 C#7 C#7 C#7 C#7 C#7".split(" "),
  ebb: "Bm Bm D D A A C#m C#m Bm Bm D D E E C# C#".split(" "),
  final: "F#m F#m D D A A E C#m F#m F#m D D Bm Bm C#m E D D E E Bm Bm C# C#".split(" "),
};
// The chord at this bar of a section: is it new here, and how many bars does it last?
function harmonyAt(section) {
  const names = PROGRESSION[section.type] ?? PROGRESSION.main;
  const i = section.bar % names.length;
  const first = section.bar === 0 || names[i] !== names[(i + names.length - 1) % names.length];
  let bars = 1;
  while (i + bars < names.length && names[i + bars] === names[i] && section.bar + bars < section.bars) bars++;
  return { chord: CHORDS[names[i]], first, bars };
}

// F♯ natural minor, in semitones above F♯. The bass line is written in scale
// steps above the chord root, so one pattern fits every chord and stays in key.
const SCALE = [0, 2, 3, 5, 7, 8, 10];
const F_SHARP_1 = 30; // MIDI note number
const degreeToMidi = (d) => F_SHARP_1 + 12 * Math.floor(d / 7) + SCALE[((d % 7) + 7) % 7];

// ── Bass ─────────────────────────────────────────────────────
// One character per 16th: digits are scale steps above the root
// (1 = root, 3 = third, 5 = fifth, 7 = seventh, 8 = octave),
// b = one step below the root, "." is silence. The notes fall between
// the kicks, which is what makes the line roll.
// Two-bar patterns: even bars play the first, odd bars the second.
const BASS_STEPS = { 1: 0, 3: 2, 5: 4, 7: 6, 8: 7, b: -1 };
const BASS = {
  // Undertow and the outro: pairs between the kicks, a fifth and a seventh to turn round
  A: ["..11 .11. ..11 .15.", "..11 .11. ..18 .75."],
  // The drops: a fuller roll, octave jumps and a walk down into the next chord
  B: [".111 .11. .118 .15.", ".111 .18. .171 .53b"],
  // Ebb: off-beats with room in them
  C: ["..1. ..1. ..18 ..5.", "..1. ..1. .5.7 .8.b"],
  // The build: plain off-beat pulses
  pulse: ["..1. ..1. ..1. ..1."],
};
function bassMidi(chord, symbol) {
  if (symbol === "3" && chord.major) return degreeToMidi(chord.degree) + 4; // a major third on C♯
  return degreeToMidi(chord.degree + BASS_STEPS[symbol]);
}
// The sub copies the bass in one fixed octave (E1 to D♯2): always deep, never too deep
const subMidi = (midi) => 28 + ((((midi - 28) % 12) + 12) % 12);

// ── The arp ──────────────────────────────────────────────────
// How many notes of a chord's figure each stage plays, and its rhythm
// (x = a note). Stage 1 leaves gaps (3 + 3 + 2); from stage 3 it is all 16ths.
const ARP_NOTES = { 1: 3, 2: 4, 3: 6, 4: 8 };
const ARP_RHYTHM = {
  1: "x..x ..x. x..x ..x.",
  2: "x.xx x.xx x.xx x.xx",
  3: "xxxx xxxx xxxx xxxx",
  4: "xxxx xxxx xxxx xxxx",
};
const ARP_ACCENT = "x..x ..x. x..x ..x."; // these 16ths are louder

// ── Drums ────────────────────────────────────────────────────
// Kick on every beat, clap on 2 and 4, an open hat on every off-beat.
// Closed hats fill the other 16ths: how hard each 16th of a beat is.
const SHUT = [0.5, 0.35, 0.9, 0.45];
// The rolling percussion: three tuned blips (l = F♯, m = A, h = C♯)
const PERC = {
  A: ["..h. .l.. h..l ..h.", "..h. .l.h ..l. h.l."],
  B: ["..h. .l.h h..l .mh.", "l.h. .l.h m.l. h.lh"],
};
const PERC_NOTE = { l: "F#3", m: "A3", h: "C#4" };

// ── The theme ────────────────────────────────────────────────
// Sixteen bars over the main chords, one token per 16th ("-" holds, "."
// is silence). Three waves, each reaching a little higher (F♯, F♯, A),
// then the answer climbs to B and comes down.
const THEME = `
  C#5 -   -   -   -   -   E5  -   F#5 -   -   -   -   -   -   -
  -   -   -   -   E5  -   -   -   C#5 -   -   -   -   -   B4  -
  A4  -   -   -   -   -   D5  -   F#5 -   -   -   -   -   -   -
  -   -   -   -   E5  -   -   -   D5  -   -   -   -   -   .   .
  E5  -   -   -   -   -   A5  -   -   -   -   -   -   -   -   -
  -   -   -   -   G#5 -   -   -   E5  -   -   -   -   -   .   .
  G#5 -   -   -   -   -   -   -   E5  -   -   -   -   -   .   .
  E5  -   -   -   C#5 -   -   -   -   -   -   -   .   .   .   .
  C#5 -   -   -   -   -   E5  -   F#5 -   -   -   -   -   -   -
  -   -   -   -   A5  -   -   -   G#5 -   -   -   F#5 -   -   -
  -   -   -   -   -   -   E5  -   D5  -   -   -   -   -   -   -
  -   -   -   -   E5  -   -   -   F#5 -   -   -   -   -   A5  -
  B5  -   -   -   -   -   -   -   A5  -   -   -   F#5 -   -   -
  -   -   -   -   D5  -   -   -   B4  -   -   -   -   -   .   .
  C#5 -   -   -   -   -   E5  -   G#5 -   -   -   -   -   -   -
  -   -   -   -   -   -   -   -   E5  -   -   -   -   -   .   .`;
// The breakdown's last bar instead of the theme's: the G♯ falls to E♯
// (written F) over C♯ major, which pulls hard towards F♯ minor.
const TURN = "-   -   -   -   -   -   -   -   F5  -   -   -   -   -   -   -";

// The coda (the last eight bars of Spring Tide): two climbs and a fall,
// ending on the E♯ and G♯ of C♯ major. The outro's first note resolves it.
const CODA = `
  F#5 -   -   -   -   -   -   -   -   -   -   -   A5  -   -   -
  -   -   -   -   -   -   -   -   G#5 -   -   -   F#5 -   -   -
  G#5 -   -   -   -   -   -   -   -   -   -   -   B5  -   -   -
  -   -   -   -   -   -   -   -   A5  -   -   -   G#5 -   -   -
  F#5 -   -   -   -   -   -   -   -   -   -   -   D5  -   -   -
  B4  -   -   -   D5  -   -   -   F#5 -   -   -   -   -   -   -
  F5  -   -   -   -   -   -   -   -   -   -   -   G#5 -   -   -
  -   -   -   -   -   -   -   -   -   -   -   -   .   .   .   .`;

// The strings' counter-line under the theme in Spring Tide: long notes
// that mostly move against it. The section plays it in octaves.
const COUNTER = `
  F#4 -   -   -   -   -   -   -   -   -   -   -   -   -   -   -
  A4  -   -   -   -   -   -   -   G#4 -   -   -   -   -   -   -
  F#4 -   -   -   -   -   -   -   -   -   -   -   -   -   -   -
  A4  -   -   -   -   -   -   -   B4  -   -   -   -   -   -   -
  C#5 -   -   -   -   -   -   -   -   -   -   -   -   -   -   -
  B4  -   -   -   -   -   -   -   C#5 -   -   -   -   -   -   -
  B4  -   -   -   -   -   -   -   -   -   -   -   -   -   -   -
  G#4 -   -   -   -   -   -   -   E4  -   -   -   -   -   -   -
  F#4 -   -   -   -   -   -   -   -   -   -   -   -   -   -   -
  A4  -   -   -   -   -   -   -   C#5 -   -   -   -   -   -   -
  A4  -   -   -   -   -   -   -   -   -   -   -   -   -   -   -
  B4  -   -   -   -   -   -   -   A4  -   -   -   -   -   -   -
  D5  -   -   -   -   -   -   -   -   -   -   -   -   -   -   -
  C#5 -   -   -   -   -   -   -   F#4 -   -   -   -   -   -   -
  G#4 -   -   -   -   -   -   -   -   -   -   -   -   -   -   -
  B4  -   -   -   -   -   -   -   -   -   -   -   -   -   .   .`;

// The piano's own tune in Ebb: a falling figure, then a run back up,
// over Bm D A C♯m and then Bm D E C♯ (the last bar is left to the build).
const BRIDGE = `
  F#5 -   -   D5  -   -   B4  -   -   -   -   -   -   -   .   .
  .   .   .   .   .   .   B4  -   D5  -   -   -   E5  -   F#5 -
  A5  -   -   F#5 -   -   D5  -   -   -   -   -   -   -   .   .
  .   .   .   .   .   .   D5  -   F#5 -   -   -   E5  -   D5  -
  C#5 -   -   E5  -   -   A5  -   -   -   -   -   -   -   .   .
  .   .   .   .   .   .   G#5 -   A5  -   -   -   E5  -   C#5 -
  E5  -   -   C#5 -   -   G#4 -   -   -   -   -   -   -   .   .
  .   .   .   .   .   .   G#4 -   C#5 -   -   -   E5  -   .   .
  F#5 -   -   D5  -   -   B4  -   -   -   -   -   -   -   .   .
  .   .   .   .   .   .   B4  -   D5  -   -   -   F#5 -   B5  -
  A5  -   -   F#5 -   -   D5  -   -   -   -   -   -   -   .   .
  .   .   .   .   .   .   F#5 -   A5  -   -   -   B5  -   A5  -
  G#5 -   -   E5  -   -   B4  -   -   -   -   -   -   -   .   .
  .   .   .   .   .   .   B4  -   E5  -   -   -   G#5 -   B5  -
  G#5 -   -   F5  -   -   C#5 -   -   -   -   -   -   -   .   .
  .   .   .   .   .   .   .   .   .   .   .   .   .   .   .   .`;

// ── Automation ───────────────────────────────────────────────
// [bar, value] points; the conductor reads these on every 16th note.
// Repeating a bar makes a jump (smoothed over one 16th).

// Drum lowpass: the intro opens up from a muffled thump, the last bars sink again
const BEAT_CUTOFF = automation([[0, 700], [8, 2200], [14, 9000], [16, 18000], [154, 18000], [159, 1200]], { exponential: true });

// The bass's filter: dark at first, opening through every build
const BASS_OPEN = automation(
  [
    [16, 320], [32, 600], [46, 1000], [48, 500], [72, 350], [79.75, 2000], [80, 1300],
    [104, 1700], [104, 600], [116, 800], [119.75, 2200], [120, 1700], [144, 2000],
    [144, 1200], [160, 300],
  ],
  { exponential: true },
);

// The arp's filter and level: a little brighter in every section
const ARP_CUTOFF = automation(
  [
    [16, 450], [32, 800], [46, 1500], [48, 600], [64, 500], [72, 800], [79.75, 3000],
    [80, 2000], [104, 2900], [104, 900], [116, 1300], [119.75, 3200], [120, 3000],
    [144, 3900], [152, 1500], [160, 400],
  ],
  { exponential: true },
);
const ARP_LEVEL = automation([
  [16, 0.6], [32, 0.85], [48, 1], [48, 0.35], [64, 0.35], [72, 0.6], [80, 1],
  [104, 1], [104, 0.7], [120, 1], [144, 1], [152, 0.6], [158, 0],
]);

// The pad: its level (it only plays while this is above zero) and its filter
const PAD_LEVEL = automation([
  [32, 0], [32, 0.7], [48, 0.7], [48, 1.2], [72, 1.4], [80, 1], [104, 1], [104, 0.6],
  [120, 1.1], [144, 1.1], [152, 0],
]);
const PAD_CUTOFF = automation(
  [
    [32, 600], [48, 900], [64, 1100], [72, 900], [79.75, 2200], [80, 1300], [104, 1500],
    [104, 800], [120, 1700], [144, 1900], [152, 600],
  ],
  { exponential: true },
);

// The lead's filter: it starts soft in the breakdown and opens as the theme climbs
const LEAD_CUTOFF = automation(
  [[56, 1100], [64, 1800], [72, 3200], [80, 3000], [104, 3600], [120, 3600], [144, 4200], [148, 1500]],
  { exponential: true },
);

// The strings swell through the breakdown and again through Spring Tide
const STRING_LEVEL = automation([[48, 0.7], [64, 1.1], [71.5, 1.35], [73, 0.6], [120, 1], [136, 1.15], [160, 1]]);

// The bowed drone (it only plays while this is above zero): the intro and the outro
const DRONE_LEVEL = automation([[0, 0.9], [14, 1], [18, 0.5], [24, 0], [144, 0], [148, 0.6], [152, 1], [160, 1]]);

// The riser: noise through a bandpass that climbs. Short swells into new
// sections, long ones through the two builds. It stops a beat before each drop.
const RISER_LEVEL = automation([
  [15, 0], [15.95, 0.3], [16, 0], [31, 0], [31.95, 0.3], [32, 0], [46, 0], [47.95, 0.45],
  [48, 0], [70, 0], [72, 0.2], [79.7, 1], [79.75, 0], [116, 0], [119.7, 1], [119.75, 0],
  [142, 0], [143.95, 0.4], [144, 0],
]);
const RISER_TONE = automation(
  [
    [15, 400], [16, 2500], [16, 400], [31, 400], [32, 2500], [32, 400], [46, 400],
    [48, 3000], [48, 300], [70, 300], [79.75, 3500], [80, 300], [116, 300], [119.75, 3500],
    [120, 400], [142, 400], [144, 3000],
  ],
  { exponential: true },
);

// Thins the whole mix out at the top of each build, so the drop hits harder
const MIX_HIGHPASS = automation(
  [[78, 20], [79.7, 320], [80, 20], [118, 20], [119.7, 320], [120, 20]],
  { exponential: true },
);

// A gentle fade under the last chord
const FADE_OUT = automation([[158.5, 0.96], [160, 0.29]], { exponential: true }); // the level before the fade is the song's overall trim

// ── Little helpers ───────────────────────────────────────────
const pick = (patterns, bar) => patterns[bar % patterns.length];
const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);
const shift = (note, semitones) => Tone.Frequency(note).transpose(semitones).toFrequency();

// A small deterministic "random" number from 0 to 1 for (bar, step, salt), so
// the same bar always plays the same way.
function hash(bar, step, salt = 0) {
  let h = Math.imul(bar + 1, 73856093) ^ Math.imul(step + 1, 19349663) ^ Math.imul(salt + 1, 83492791);
  h = Math.imul(h ^ (h >>> 15), 2246822519);
  h = Math.imul(h ^ (h >>> 13), 3266489917);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
// The players' feel: the recorded instruments land up to `ms` milliseconds
// behind the beat, by a different amount each note. The machines don't.
const late = (ms, bar, step, salt) => (ms / 1000) * hash(bar, step, salt);

// The recordings the song plays; the player loads them before it starts.
export const load = () =>
  Promise.all(["piano", "strings", "contrabass", "timpani", "orchestral-percussion", "drums"].map(loadSamples));

export function createSong() {
  const { add, dispose } = collector();

  // ── Mixing ──────────────────────────────────────────────────
  //   kick, clap, hats, cymbals, percussion ─→ drumFilter ───────┐
  //   bass + sub ─→ bassBus (ducks hard under the kick) ─────────┤
  //   arp, pad, lead, strings ─→ musicBus (ducks too: the pump) ─┼→ out ─→ mixHighpass ─→ speakers
  //   piano, drone, timpani, bass drum, gong, riser ─────────────┘
  const mixHighpass = add(new Tone.Filter({ type: "highpass", frequency: 20, rolloff: -12 }).toDestination());
  const out = add(new Tone.Gain(1).connect(mixHighpass));

  // One shared reverb (a big dark hall) and one shared ping-pong echo, fed by send gains.
  const reverbIn = add(new Tone.Filter(200, "highpass"));
  const reverb = add(new Tone.Reverb({ decay: 5.5, preDelay: 0.03, wet: 1 }));
  const reverbTone = add(new Tone.Filter({ type: "lowpass", frequency: 5000, rolloff: -12 }));
  reverbIn.chain(reverb, reverbTone, out);
  const verbSend = (amount) => add(new Tone.Gain(amount).connect(reverbIn));

  const delayIn = add(new Tone.Filter(300, "highpass"));
  const delay = add(new Tone.PingPongDelay({ delayTime: "8n.", feedback: 0.42, wet: 1 }));
  const delayTone = add(new Tone.Filter({ type: "lowpass", frequency: 3200, rolloff: -12 }));
  delayIn.chain(delay, delayTone, out);
  delayTone.connect(verbSend(0.2));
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

  // ── Drums (a drum machine) ──────────────────────────────────
  // Kick: a sine that drops fast in pitch, tuned to F♯, long enough to feel in the chest
  const kickSynth = add(
    new Tone.MembraneSynth({
      pitchDecay: 0.05,
      octaves: 5.5,
      envelope: { attack: 0.001, decay: 0.38, sustain: 0, release: 0.08 },
      volume: VOLUME.kick,
    }).connect(drumFilter),
  );
  function kick(time, velocity = 1) {
    kickSynth.triggerAttackRelease("F#1", 0.3, time, velocity);
    duck(bassBus.gain, time, 0.25, 0.17);
    duck(musicBus.gain, time, 0.5, 0.3);
  }

  // Clap: three quick bursts of noise and a softer tail, through a bandpass
  const clapTone = add(new Tone.Filter({ type: "bandpass", frequency: 1250, Q: 0.9 }));
  clapTone.connect(drumFilter);
  clapTone.connect(verbSend(0.3));
  const clapBurst = add(
    new Tone.NoiseSynth({
      noise: { type: "white" },
      envelope: { attack: 0.001, decay: 0.012, sustain: 0, release: 0.02 },
      volume: VOLUME.clap,
    }).connect(clapTone),
  );
  const clapTail = add(
    new Tone.NoiseSynth({
      noise: { type: "pink" },
      envelope: { attack: 0.002, decay: 0.19, sustain: 0, release: 0.03 },
      volume: VOLUME.clap + 2,
    }).connect(clapTone),
  );
  function clap(time, velocity = 1) {
    for (let i = 0; i < 3; i++) clapBurst.triggerAttack(time + i * 0.011, velocity * (0.6 + i * 0.15));
    clapTail.triggerAttack(time + 0.022, velocity);
  }

  // Open hat on the off-beats (a touch right), closed hats between (a touch left)
  const openSynth = add(
    new Tone.NoiseSynth({
      noise: { type: "white" },
      envelope: { attack: 0.002, decay: 0.14, sustain: 0, release: 0.03 },
      volume: VOLUME.hat,
    }),
  );
  openSynth.chain(add(new Tone.Filter(7500, "highpass")), add(new Tone.Filter(11000, "lowpass")), add(new Tone.Panner(0.18)), drumFilter);
  const openHat = (time, velocity = 1) => openSynth.triggerAttack(time, velocity);
  const shutSynth = add(
    new Tone.NoiseSynth({
      noise: { type: "white" },
      envelope: { attack: 0.001, decay: 0.035, sustain: 0, release: 0.01 },
      volume: VOLUME.shut,
    }),
  );
  shutSynth.chain(add(new Tone.Filter(8500, "highpass")), add(new Tone.Filter(11000, "lowpass")), add(new Tone.Panner(-0.2)), drumFilter);
  const shutHat = (time, velocity = 1) => shutSynth.triggerAttack(time, velocity);

  // Ride and crash: recorded cymbals (a drum machine's are samples too)
  const cymbals = add(kit("drums", { levels: { ride: VOLUME.ride, crash: VOLUME.crash } }));
  const cymbalTone = add(new Tone.Filter({ type: "lowpass", frequency: 8500, rolloff: -12 }));
  cymbals.chain(add(new Tone.Filter(500, "highpass")), cymbalTone, add(new Tone.Panner(0.22)), drumFilter);
  cymbalTone.connect(verbSend(0.25));
  const crash = (time, velocity = 1) => cymbals.play("crash", time, velocity);

  // The rolling percussion: a short tuned blip, like a small tom, with a little echo
  const percSynth = add(
    new Tone.MembraneSynth({
      pitchDecay: 0.012,
      octaves: 1.5,
      envelope: { attack: 0.001, decay: 0.14, sustain: 0, release: 0.05 },
      volume: VOLUME.perc,
    }),
  );
  const percTone = add(new Tone.Filter({ type: "lowpass", frequency: 2600, rolloff: -12 }));
  percSynth.chain(percTone, add(new Tone.Panner(-0.25)), drumFilter);
  percTone.connect(delaySend(0.14));
  function percussion(time, bar, step, name) {
    const p = noteAt(pick(PERC[name], bar), step);
    if (p) percSynth.triggerAttackRelease(PERC_NOTE[p.symbol], 0.1, time, 0.7 + 0.3 * hash(bar, step, 6));
  }

  // The standard kit; options switch parts on and off.
  function beat(time, bar, step, { kick: kicks = true, clap: claps = true, open = true, shut = 1, ride = 0, perc = null } = {}) {
    if (kicks && step % 4 === 0) kick(time);
    if (claps && (step === 4 || step === 12)) clap(time);
    const offBeat = step % 4 === 2;
    if (open && offBeat) openHat(time, 0.75 + 0.25 * hash(bar, step, 1));
    else if (shut > 0) shutHat(time, shut * SHUT[step % 4] * (0.85 + 0.3 * hash(bar, step, 2)));
    if (ride > 0 && step % 2 === 0) cymbals.play("ride", time, ride * (offBeat ? 0.75 : 0.45) * (0.9 + 0.2 * hash(bar, step, 3)));
    if (perc) percussion(time, bar, step, perc);
  }

  // ── Bass: a gritty saw for the growl, plus a sine sub ───────
  // The saw's own filter plucks each note; bassTone (see BASS_OPEN) opens
  // and closes the whole line across the song.
  const bassTone = add(new Tone.Filter({ type: "lowpass", frequency: 320, rolloff: -24, Q: 0.8 }));
  const bassMid = add(
    new Tone.MonoSynth({
      oscillator: { type: "sawtooth" },
      filter: { type: "lowpass", Q: 1, rolloff: -12 },
      envelope: { attack: 0.004, decay: 0.18, sustain: 0.5, release: 0.05 },
      filterEnvelope: {
        attack: 0.003, decay: 0.12, sustain: 0.25, release: 0.06,
        baseFrequency: 180, octaves: 3.2, exponent: 2,
      },
      volume: VOLUME.bass,
    }),
  );
  bassMid.chain(
    add(new Tone.Distortion({ distortion: 0.22, oversample: "4x" })),
    bassTone,
    add(new Tone.Filter({ type: "lowpass", frequency: 2600, rolloff: -12 })),
    add(new Tone.Filter(60, "highpass")), // the sub takes care of the very bottom
    bassBus,
  );
  const bassSub = add(
    new Tone.Synth({
      oscillator: { type: "sine" },
      envelope: { attack: 0.005, decay: 0.1, sustain: 0.9, release: 0.06 },
      volume: VOLUME.sub,
    }).connect(bassBus),
  );
  function bassNote(midi, time, length, velocity = 1) {
    const duration = Math.max(0.05, steps(length) * 0.82);
    bassMid.triggerAttackRelease(hz(midi), duration, time, velocity);
    bassSub.triggerAttackRelease(hz(subMidi(midi)), duration, time, velocity);
  }
  function bassline(time, bar, step, name, chord, velocity = 1) {
    const b = noteAt(pick(BASS[name], bar), step);
    if (b) bassNote(bassMidi(chord, b.symbol), time, b.length, velocity * (0.85 + 0.15 * hash(bar, step, 4)));
  }
  // A long, plain sub note on the chord root (the breakdown)
  function subNote(chord, time, bars, velocity) {
    bassSub.triggerAttackRelease(hz(subMidi(bassMidi(chord, "1"))), steps(bars * 16) - 0.08, time, velocity);
  }

  // ── The arp: a saw pluck through a filter that opens with the song ──
  const arpTone = add(new Tone.Filter({ type: "lowpass", frequency: 450, rolloff: -24, Q: 0.9 }));
  const arpOut = add(new Tone.Gain(0).connect(musicBus)); // level follows ARP_LEVEL
  arpOut.connect(delaySend(0.3));
  arpOut.connect(verbSend(0.18));
  const arpSynth = add(
    new Tone.Synth({
      oscillator: { type: "sawtooth" },
      envelope: { attack: 0.004, decay: 0.22, sustain: 0.12, release: 0.08 },
      volume: VOLUME.arp,
    }),
  );
  arpSynth.chain(arpTone, add(new Tone.Panner(0.15)), arpOut);
  // Which note of the figure a 16th plays: the notes so far in this pair of bars
  function arp(time, bar, step, chord, stage, level = 1) {
    const rhythm = ARP_RHYTHM[stage];
    const position = (bar % 2) * 16 + step;
    if (!hit(rhythm, position)) return;
    let played = 0;
    for (let i = 0; i < position; i++) if (hit(rhythm, i)) played++;
    const note = chord.arp[played % ARP_NOTES[stage]];
    const velocity = level * (hit(ARP_ACCENT, step) ? 0.9 : 0.5) * (0.9 + 0.1 * hash(bar, step, 7));
    arpSynth.triggerAttackRelease(note, steps(1) * 0.8, time, velocity);
  }

  // ── Pad: three detuned saws per note behind a low filter ────
  const padTone = add(new Tone.Filter({ type: "lowpass", frequency: 600, rolloff: -24, Q: 0.5 }));
  const padOut = add(new Tone.Gain(0).connect(musicBus)); // level follows PAD_LEVEL
  padOut.connect(verbSend(0.4));
  const pad = add(
    new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: "fatsawtooth", count: 3, spread: 22 },
      envelope: { attack: 0.7, decay: 0.8, sustain: 0.8, release: 1.4 },
      volume: VOLUME.pad,
    }),
  );
  pad.maxPolyphony = 12;
  pad.chain(padTone, add(new Tone.Filter(120, "highpass")), padOut);
  // A chord for as long as the harmony stays, while the pad lane is up
  function padChord(time, bar, chord, bars) {
    if (PAD_LEVEL(bar) > 0.01 || PAD_LEVEL(bar + bars - 0.1) > 0.01) {
      pad.triggerAttackRelease(chord.pad, steps(bars * 16 - 3), time, 0.6);
    }
  }

  // ── The lead: detuned saws that glide and sing, and a glassy octave ──
  const leadTone = add(new Tone.Filter({ type: "lowpass", frequency: 1100, rolloff: -24, Q: 0.7 }));
  const leadOut = add(new Tone.Gain(1).connect(musicBus));
  leadOut.connect(verbSend(0.4));
  leadOut.connect(delaySend(0.28));
  const lead = add(
    new Tone.Synth({
      oscillator: { type: "fatsawtooth", count: 3, spread: 24 },
      envelope: { attack: 0.05, decay: 0.5, sustain: 0.8, release: 0.6 },
      portamento: 0.06,
      volume: VOLUME.lead,
    }),
  );
  lead.chain(leadTone, leadOut);
  add(new Tone.LFO({ frequency: 4.6, min: -9, max: 9 }).start()).connect(lead.detune);
  // The octave above (Spring Tide): a soft triangle, more glow than edge
  const glass = add(
    new Tone.Synth({
      oscillator: { type: "triangle" },
      envelope: { attack: 0.08, decay: 0.6, sustain: 0.7, release: 0.8 },
      portamento: 0.06,
      volume: VOLUME.glass,
    }),
  );
  glass.chain(add(new Tone.Filter({ type: "lowpass", frequency: 4500, rolloff: -12 })), leadOut);

  function leadNote(note, length, time, { transpose = 0, velocity = 0.85, octave = 0 } = {}) {
    const frequency = shift(note, transpose);
    const duration = steps(length) - 0.02;
    lead.triggerAttackRelease(frequency, duration, time, velocity);
    if (octave > 0) glass.triggerAttackRelease(frequency * 2, duration, time, octave);
  }
  // The theme from bar `themeBar` of its sixteen (turn: the breakdown's last bar)
  function leadTheme(time, themeBar, step, options = {}) {
    const n = options.turn ? lineAt(TURN, step) : lineAt(THEME, themeBar * 16 + step);
    if (n) leadNote(n.note, n.length, time, options);
  }

  // ── Piano (recorded) ────────────────────────────────────────
  const pianoTone = add(new Tone.Filter({ type: "lowpass", frequency: 6500, rolloff: -12 }).connect(out));
  pianoTone.connect(verbSend(0.32));
  pianoTone.connect(delaySend(0.26));
  const piano = add(sampler("piano", { release: 0.9, volume: VOLUME.piano }).connect(pianoTone));
  // The left hand: the chord root in octaves
  function pianoLow(time, bar, chord, velocity) {
    piano.triggerAttackRelease(chord.low, steps(14), time + late(6, bar, 0, 20), velocity * (0.9 + 0.1 * hash(bar, 0, 21)));
  }
  function pianoLine(line, index, time, bar, step, velocity, transpose = 0) {
    const n = lineAt(line, index);
    if (!n) return;
    piano.triggerAttackRelease(
      shift(n.note, transpose), steps(n.length), time + late(11, bar, step, 22), velocity * (0.85 + 0.15 * hash(bar, step, 23)),
    );
  }
  // The theme on the piano. As a hint it plays two bars and leaves out the
  // pickup at their end, which would lead into bars it doesn't play.
  function pianoTheme(time, bar, themeBar, step, velocity, { transpose = 0, hint = false } = {}) {
    if (hint && step >= 14) return;
    pianoLine(THEME, themeBar * 16 + step, time, bar, step, velocity, transpose);
  }

  // ── Strings (recorded): slow swells and the counter-line ────
  const stringTone = add(new Tone.Filter({ type: "lowpass", frequency: 5200, rolloff: -12 }));
  const stringOut = add(new Tone.Gain(1).connect(musicBus)); // level follows STRING_LEVEL
  stringTone.connect(stringOut);
  stringOut.connect(verbSend(0.45));
  const swellStrings = add(sampler("strings", { attack: 1.3, release: 2.6, volume: VOLUME.strings }).connect(stringTone));
  const lineStrings = add(sampler("strings", { attack: 0.16, release: 1, volume: VOLUME.line }).connect(stringTone));
  function stringSwell(time, bar, chord, bars, velocity) {
    swellStrings.triggerAttackRelease(chord.strings, steps(bars * 16) + 0.4, time + late(9, bar, 0, 30), velocity);
  }
  function counterLine(time, bar, themeBar, step) {
    const n = lineAt(COUNTER, themeBar * 16 + step);
    if (!n) return;
    lineStrings.triggerAttackRelease(
      [shift(n.note, -12), shift(n.note, 0)], steps(n.length) + 0.15, time + late(10, bar, step, 31), 0.62 + 0.1 * hash(bar, step, 32),
    );
  }

  // ── The drone: a bowed contrabass on F♯ and C♯ (recorded) ───
  const droneOut = add(new Tone.Gain(0).connect(out)); // level follows DRONE_LEVEL
  droneOut.connect(verbSend(0.3));
  const drone = add(sampler("contrabass", { attack: 0.9, release: 2.4, volume: VOLUME.drone }));
  drone.chain(add(new Tone.Filter({ type: "lowpass", frequency: 1600, rolloff: -12 })), droneOut);
  // A new bow every two bars, overlapping the last, while the drone lane is up
  function droneBow(time, bar, step) {
    if (step !== 0 || bar % 2 !== 0) return;
    if (DRONE_LEVEL(bar) > 0.01 || DRONE_LEVEL(bar + 1.9) > 0.01) {
      drone.triggerAttackRelease(["F#1", "C#2"], steps(36), time, 0.7 + 0.1 * hash(bar, 0, 40));
    }
  }

  // ── Timpani, orchestral bass drum and gong (recorded) ───────
  const hall = add(new Tone.Gain(1).connect(out));
  hall.connect(verbSend(0.35));
  const timpani = add(sampler("timpani", { volume: VOLUME.timpani }).connect(hall));
  const orchestra = add(kit("orchestral-percussion", { levels: { bassDrum: VOLUME.boom, gong: VOLUME.gong } }).connect(hall));
  const timpaniHit = (note, time, bar, step, velocity) =>
    timpani.triggerAttackRelease(note, 2, time + late(7, bar, step, 50), velocity * (0.9 + 0.1 * hash(bar, step, 51)));
  // The hit on the first beat of a drop
  function impact(time, bar, level = 1) {
    orchestra.play("bassDrum", time, 0.9 * level);
    orchestra.play("gong", time, 0.7 * level);
    timpaniHit("F#2", time, bar, 0, 0.9 * level);
    crash(time, 0.8 * level);
  }

  // ── The riser: noise through a climbing bandpass ────────────
  // It runs all the time; RISER_LEVEL decides how much you hear.
  const riserTone = add(new Tone.Filter({ type: "bandpass", frequency: 400, Q: 1.4 }));
  const riserOut = add(new Tone.Gain(0).connect(out));
  riserOut.connect(verbSend(0.4));
  const riser = add(new Tone.Noise({ type: "white", volume: VOLUME.riser }));
  riser.chain(riserTone, riserOut);
  riser.start();

  // ── Sections ────────────────────────────────────────────────
  // Each gets { time, bar, step, section, progress }: section.bar counts
  // from the start of the section, progress goes 0 → 1 across it.
  const isLastBar = (section) => section.bar === section.bars - 1;
  const nextType = (section) => info.sections[section.index + 1]?.type;

  // Last bar of a section: the clap flams on beat four (the riser lane swells underneath).
  function fill(time, step) {
    if (step === 12 || step === 14 || step === 15) clap(time, 0.6 + (step - 12) * 0.13);
  }

  function intro({ time, bar, step, section }) {
    const sb = section.bar;
    // Kick from the start (muffled, see BEAT_CUTOFF) over the drone; the
    // percussion creeps in at bar 4, closed hats at 8, open hats at 12.
    beat(time, bar, step, {
      clap: false,
      open: sb >= 12,
      shut: sb < 8 ? 0 : Math.min(1, 0.4 + (sb - 8) / 8),
      perc: sb >= 4 ? "A" : null,
    });
    droneBow(time, bar, step);
    // The piano, far off: a low octave, then the theme's first note on its own
    if (sb === 8 && step === 0) pianoLow(time, bar, CHORDS["F#m"], 0.55);
    if (sb === 12 && step === 8) pianoLine("C#5 - - - - - - -", 0, time, bar, step, 0.55);
    if (isLastBar(section) && (step === 12 || step === 14 || step === 15)) clap(time, 0.35 + (step - 12) * 0.12);
  }

  // Undertow (stage 1) and Current (stage 2)
  function groove({ time, bar, step, section }) {
    const sb = section.bar;
    const { stage } = section;
    const { chord, first, bars } = harmonyAt(section);
    const last = isLastBar(section);
    const intoBreakdown = last && nextType(section) === "breakdown";
    const cut = intoBreakdown && step >= 8; // the beat stops half a bar before the breakdown

    if (sb === 0 && step === 0) crash(time, stage > 1 ? 0.7 : 0.5);
    beat(time, bar, step, {
      kick: !cut,
      clap: !cut && !(last && step >= 12),
      open: stage > 1 || sb >= 8,
      perc: cut ? null : stage > 1 ? "B" : "A",
    });
    if (last && !intoBreakdown) fill(time, step);
    droneBow(time, bar, step);

    if (!cut) bassline(time, bar, step, stage > 1 ? "B" : "A", chord);
    arp(time, bar, step, chord, stage);
    if (step === 0 && first) {
      padChord(time, bar, chord, bars);
      if (stage > 1 || sb % 8 === 0) pianoLow(time, bar, chord, 0.5);
    }
    // The piano hints at the theme: two bars of it once in Undertow,
    // every other pair of bars in Current.
    if (stage === 1 ? sb === 8 || sb === 9 : sb % 4 < 2) pianoTheme(time, bar, sb % 16, step, 0.66, { hint: true });
  }

  function breakdown({ time, bar, step, section }) {
    const sb = section.bar;
    const { chord, first, bars } = harmonyAt(section);
    if (sb === 0 && step === 0) {
      crash(time, 0.45);
      orchestra.play("gong", time, 0.55);
    }
    // Under everything: strings swelling on each chord, the pad, a soft sub
    // and the piano's left hand, all growing as the section goes.
    if (step === 0 && first) {
      stringSwell(time, bar, chord, bars, 0.5 + 0.3 * Math.min(1, sb / 16));
      padChord(time, bar, chord, bars);
      subNote(chord, time, bars, sb < 8 ? 0.2 : sb < 16 ? 0.28 : 0.36);
      pianoLow(time, bar, chord, sb < 8 ? 0.55 : 0.45);
    }
    // The theme: its first phrase on the piano, an octave down; then all of it
    // on the lead, the first phrase low and the answer up where it belongs.
    if (sb < 8) pianoTheme(time, bar, sb, step, 0.78, { transpose: -12 });
    else leadTheme(time, sb - 8, step, { transpose: sb < 16 ? -12 : 0, turn: sb === 23 });
    if (step === 0 && (sb === 8 || sb === 16)) timpaniHit(chord.timp, time, bar, step, sb === 8 ? 0.5 : 0.7);
    // The pulse comes back under the answer: the arp, very dark, and closed hats
    if (sb >= 16) {
      arp(time, bar, step, chord, sb < 20 ? 1 : 2);
      shutHat(time, SHUT[step % 4] * (0.3 + 0.05 * (sb - 16)));
    }
    // A timpani roll into the build: 8ths, then 16ths
    if (sb >= 22 && (sb === 23 || step % 2 === 0)) {
      const k = ((sb - 22) * 16 + step) / 32;
      timpaniHit("C#3", time, bar, step, 0.25 + 0.5 * k);
    }
  }

  function build({ time, bar, step, section, progress }) {
    const sb = section.bar;
    const { chord, first, bars } = harmonyAt(section);
    // The breath before the drop: the last beat is left to the echoes.
    if (isLastBar(section) && step >= 12) return;

    if (step === 0 && first) padChord(time, bar, chord, bars);
    // Kick and bass pulse for six bars, then out for the last two.
    if (sb < 6) {
      if (step % 4 === 0) kick(time, 0.75 + 0.25 * progress);
      bassline(time, bar, step, "pulse", chord, 0.7 + 0.3 * progress);
    }
    shutHat(time, SHUT[step % 4] * (0.5 + 0.5 * progress));
    // Clap roll that doubles in speed every two bars.
    const every = [8, 8, 4, 4, 2, 2, 1, 1][sb];
    if ((step - (every === 8 ? 4 : 0)) % every === 0) clap(time, Math.min(1, 0.35 + progress * 0.65));
    // Timpani on C♯ from the third bar: beats, then 8ths, then 16ths, louder all the way
    const spacing = sb < 4 ? 4 : sb < 6 ? 2 : 1;
    if (sb >= 2 && step % spacing === 0) timpaniHit("C#3", time, bar, step, 0.3 + 0.6 * progress);
    // The arp climbs C♯7 as its filter sweeps open (see ARP_CUTOFF)
    arp(time, bar, step, chord, 3, 0.6 + 0.4 * progress);
  }

  // High Tide
  function drop({ time, bar, step, section }) {
    const sb = section.bar;
    const { chord, first, bars } = harmonyAt(section);
    const last = isLastBar(section);
    if (step === 0 && sb === 0) impact(time, bar);
    if (step === 0 && (sb === 8 || sb === 16)) crash(time, 0.6);

    // The ride joins after eight bars
    beat(time, bar, step, { clap: !(last && step >= 12), ride: sb >= 8 ? 1 : 0, perc: "B" });
    if (last) fill(time, step);
    bassline(time, bar, step, "B", chord);
    arp(time, bar, step, chord, 3);
    if (step === 0 && first) {
      padChord(time, bar, chord, bars);
      if (sb % 4 === 0) pianoLow(time, bar, chord, 0.5);
    }
    // The theme on the lead; then the piano calls with its first four bars
    // and the lead answers with the next four.
    if (sb < 16 || sb >= 20) leadTheme(time, sb % 16, step);
    else pianoTheme(time, bar, sb - 16, step, 0.85);
  }

  // Ebb: the bridge, and a four-bar build at its end
  function ebb({ time, bar, step, section }) {
    const sb = section.bar;
    const { chord, first, bars } = harmonyAt(section);
    const rise = sb >= 12;
    const progress = rise ? ((sb - 12) * 16 + step) / 64 : 0;
    if (isLastBar(section) && step >= 12) return; // the breath before Spring Tide

    if (sb === 0 && step === 0) crash(time, 0.5);
    beat(time, bar, step, { kick: sb < 15, clap: !rise, open: sb >= 8 && !rise, perc: sb >= 8 && !rise ? "A" : null });
    if (rise) {
      // Claps on 2 and 4, then 8ths, then 16ths
      const every = [4, 4, 2, 1][sb - 12];
      if (step % every === 0 && (every < 4 || step % 8 === 4)) clap(time, 0.45 + 0.55 * progress);
      const spacing = sb < 14 ? 0 : sb === 14 ? 2 : 1;
      if (spacing && step % spacing === 0) timpaniHit("C#3", time, bar, step, 0.3 + 0.6 * progress);
    }
    if (sb < 15) bassline(time, bar, step, "C", chord);
    arp(time, bar, step, chord, 2);
    if (step === 0 && first) {
      padChord(time, bar, chord, bars);
      pianoLow(time, bar, chord, 0.58);
    }
    pianoLine(BRIDGE, sb * 16 + step, time, bar, step, 0.8);
  }

  // Spring Tide: the theme with everything, then the coda
  function final({ time, bar, step, section }) {
    const sb = section.bar;
    const { chord, first, bars } = harmonyAt(section);
    const last = isLastBar(section);
    const coda = sb >= 16;
    if (step === 0 && sb === 0) impact(time, bar);
    if (step === 0 && (sb === 8 || sb === 16)) crash(time, 0.65);
    // The coda's chords each land with the timpani, the first with the bass drum too
    if (coda && step === 0 && first) {
      timpaniHit(chord.timp, time, bar, step, 0.75);
      if (sb === 16) orchestra.play("bassDrum", time, 0.8);
    }

    beat(time, bar, step, { clap: !(last && step >= 12), ride: 1, perc: "B" });
    if (last) fill(time, step);
    bassline(time, bar, step, "B", chord);
    arp(time, bar, step, chord, 4);
    if (step === 0 && first) {
      padChord(time, bar, chord, bars);
      stringSwell(time, bar, chord, bars, coda ? 0.62 : 0.42);
      if (sb % 4 === 0) pianoLow(time, bar, chord, 0.52);
    }
    if (coda) {
      const n = lineAt(CODA, (sb - 16) * 16 + step);
      if (n) leadNote(n.note, n.length, time, { octave: 0.75 });
    } else {
      leadTheme(time, sb, step, { octave: 0.7 });
      counterLine(time, bar, sb, step);
    }
  }

  function outro({ time, bar, step, section }) {
    const sb = section.bar;
    const { chord, first, bars } = harmonyAt(section);
    if (sb === 0 && step === 0) {
      crash(time, 0.6);
      leadNote("F#5", 30, time, { octave: 0.6 }); // the coda resolves: the theme's last note, ringing
    }
    droneBow(time, bar, step);

    if (sb < 14) {
      // Strip it back: bass, arp and clap go after 8 bars, open hats and
      // percussion after 12, leaving the kick over the drone.
      beat(time, bar, step, { clap: sb < 8, open: sb < 12, perc: sb < 12 ? "A" : null });
      if (sb < 8) {
        bassline(time, bar, step, "A", chord);
        arp(time, bar, step, chord, 2);
        if (step === 0 && first) padChord(time, bar, chord, bars);
      }
      // The head of the theme twice more on the piano, the second time only its first bar
      if (sb === 8 || sb === 9) pianoTheme(time, bar, sb - 8, step, 0.62, { hint: true });
      if (sb === 12) pianoTheme(time, bar, 0, step, 0.5, { hint: true });
    } else if (sb === 14 && step === 0) {
      // The last hit: a kick, the bass drum and gong, and F♯ minor ringing out.
      kick(time);
      orchestra.play("bassDrum", time, 0.8);
      orchestra.play("gong", time, 0.7);
      pianoLow(time, bar, CHORDS["F#m"], 0.85);
      piano.triggerAttackRelease(["C#4", "F#4", "A4"], steps(28), time + late(10, bar, step, 24), 0.6);
      stringSwell(time, bar, CHORDS["F#m"], 2, 0.6);
    }
  }

  const PLAY = { intro, groove, breakdown, build, drop, ebb, final, outro };

  // ── The conductor: runs on every 16th note ──────────────────
  // Each automation lane and the parameter it drives.
  const LANES = [
    [BEAT_CUTOFF, drumFilter.frequency],
    [BASS_OPEN, bassTone.frequency],
    [ARP_CUTOFF, arpTone.frequency],
    [ARP_LEVEL, arpOut.gain],
    [PAD_LEVEL, padOut.gain],
    [PAD_CUTOFF, padTone.frequency],
    [LEAD_CUTOFF, leadTone.frequency],
    [STRING_LEVEL, stringOut.gain],
    [DRONE_LEVEL, droneOut.gain],
    [RISER_LEVEL, riserOut.gain],
    [RISER_TONE, riserTone.frequency],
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
