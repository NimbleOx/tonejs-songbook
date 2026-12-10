// ─────────────────────────────────────────────────────────────
//  Neon Causeway: synthwave / outrun in D minor, 104 bpm.
//
//  A night drive along a coastal causeway, neon on the water.
//  About four and a half minutes of octave-pulse bass, a drum
//  machine with a big gated snare, chorused polysynth pads,
//  sparkling arpeggios and a singing lead that glides between notes.
//
//  Form (bar numbers count from 0):
//     0  Intro         pads fade in, a chime teases the hook, then
//                      kick and bass rise up from underwater
//     8  Verse         moody: rock beat, dark close pads, the lead low
//    24  Pre-chorus    the bass climbs G-A-Bb-C, snare roll, riser,
//                      then one beat of silence...
//    32  Chorus        ...and the lift: brighter, wider, four on the
//                      floor, pumping pads, the hook up high
//    48  Verse 2       arp and chimes from the start; borrows the
//                      pre-chorus climb for its last four bars
//    64  Chorus 2      adds a chime counter-melody
//    80  Bridge        half time and dreamy, slow gliding lead, then
//                      Bb-C-D (major) climbs out of the key
//    96  Final Chorus  a whole step up (E minor), chimes double the hook
//   112  Outro         the beat sinks, the lead says goodbye, filters close
//
//  Like Gravity Well, one conductor function (at the bottom) runs on
//  every 16th note and works out what plays from (bar, step, section),
//  so playback can start at any section. Slow changes (filters opening,
//  stereo width, reverb) are automation lanes; see AUTOMATION.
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
  title: "Neon Causeway",
  description:
    "Synthwave in D minor: octave-pulse bass, gated snares, chorused pads and a singing lead on a night drive.",
  style: "Synthwave", // a short label for the song list
  bpm: 104,
  tags: ["night", "uplifting", "retro", "opus-5-5-extra"],
  length: 120, // bars, about 4:37
  sections: [
    { name: "Intro", start: 0, type: "intro" },
    { name: "Verse", start: 8, type: "verse" },
    { name: "Pre-chorus", start: 24, type: "pre" },
    { name: "Chorus", start: 32, type: "chorus" },
    { name: "Verse 2", start: 48, type: "verse", second: true },
    { name: "Chorus 2", start: 64, type: "chorus", counter: true },
    { name: "Bridge", start: 80, type: "bridge" },
    // key: semitones to transpose everything by (the key change)
    { name: "Final Chorus", start: 96, type: "chorus", counter: true, final: true, key: 2 },
    { name: "Outro", start: 112, type: "outro", key: 2 },
  ],
};

// ── Harmony ──────────────────────────────────────────────────
// pad: the four notes the pads hold (the arpeggio plays them an octave
// up). bass: the root, which the bass pulses in octaves.
const CHORDS = {
  // Verse, intro and outro: close, dark ninth chords
  Dm9: { pad: ["F3", "A3", "C4", "E4"], bass: "D2" },
  Bbmaj9: { pad: ["F3", "A3", "C4", "D4"], bass: "Bb1" },
  Gm9: { pad: ["F3", "A3", "Bb3", "D4"], bass: "G1" },
  A7sus: { pad: ["E3", "G3", "A3", "D4"], bass: "A1" },
  A7: { pad: ["E3", "G3", "A3", "C#4"], bass: "A1" },
  // Pre-chorus: the bass climbs a step every bar
  Gm7: { pad: ["G3", "Bb3", "D4", "F4"], bass: "G1" },
  Am7: { pad: ["G3", "A3", "C4", "E4"], bass: "A1" },
  Bbmaj7: { pad: ["A3", "Bb3", "D4", "F4"], bass: "Bb1" },
  Cadd9: { pad: ["G3", "C4", "D4", "E4"], bass: "C2" },
  // Chorus: higher, more open voicings centred on F major, so it lifts
  Bb: { pad: ["D4", "F4", "Bb4", "C5"], bass: "Bb1" },
  F: { pad: ["C4", "F4", "A4", "C5"], bass: "F1" },
  C: { pad: ["C4", "E4", "G4", "D5"], bass: "C2" },
  Dm: { pad: ["D4", "F4", "A4", "C5"], bass: "D2" },
  Gm: { pad: ["D4", "F4", "G4", "Bb4"], bass: "G1" },
  A: { pad: ["C#4", "E4", "A4", "E5"], bass: "A1" },
  // Bridge: dreamy ninths, then Bb, C and D major climb into the new key
  BbM9: { pad: ["D4", "F4", "A4", "C5"], bass: "Bb1" },
  Am9: { pad: ["C4", "E4", "G4", "B4"], bass: "A1" },
  Gm9up: { pad: ["Bb3", "D4", "F4", "A4"], bass: "G1" },
  FM9: { pad: ["A3", "C4", "E4", "G4"], bass: "F1" },
  Dsus4: { pad: ["D4", "G4", "A4", "D5"], bass: "D2" },
  D: { pad: ["D4", "F#4", "A4", "D5"], bass: "D2" },
};

// One chord name per bar of each section.
const VERSE_CHORDS = ["Dm9", "Dm9", "Bbmaj9", "Bbmaj9", "Gm9", "Gm9", "A7sus", "A7"];
const PRE_CHORDS = ["Gm7", "Am7", "Bbmaj7", "Cadd9"];
const PROGRESSIONS = {
  intro: VERSE_CHORDS,
  verse: [...VERSE_CHORDS, ...VERSE_CHORDS],
  verse2: [...VERSE_CHORDS, ...VERSE_CHORDS.slice(0, 4), ...PRE_CHORDS],
  pre: [...PRE_CHORDS, ...PRE_CHORDS],
  chorus: ["Bb", "F", "C", "Dm", "Bb", "F", "Gm", "C", "Bb", "F", "C", "Dm", "Bb", "F", "Gm", "A"],
  bridge: [
    "BbM9", "BbM9", "Am9", "Am9", "Gm9up", "Gm9up", "FM9", "FM9",
    "BbM9", "BbM9", "Am9", "Am9", "Bb", "C", "Dsus4", "D",
  ],
  outro: ["Dm9", "Dm9", "Bbmaj9", "Bbmaj9", "Gm9", "Gm9", "Dm9", "Dm9"],
};

// ── Melodies ─────────────────────────────────────────────────
// One line per bar, one token per 16th: "-" holds, "." is silence.
// A "~" in front of a note makes the lead glide (portamento) into it.
const REST = ". . . . . . . . . . . . . . . .";

// Verse: low and conversational, repeated notes like a voice
const VERSE_MELODY = [
  ". . A4 - A4 - G4 - A4 - . . C5 - A4 -",
  "G4 - - - F4 - - - - - - - . . . .",
  ". . A4 - A4 - G4 - A4 - . . D5 - C5 -",
  "A4 - - - F4 - - - - - - - . . . .",
  ". . Bb4 - Bb4 - A4 - Bb4 - . . D5 - C5 -",
  "Bb4 - - - A4 - - - G4 - - - . . . .",
  "E4 - - - - - - - . . G4 - A4 - D5 -",
  "~C#5 - - - - - - - - - - - . . . .",
  // second half reaches a little higher each time
  ". . A4 - A4 - G4 - A4 - . . E5 - D5 -",
  "C5 - - - A4 - - - - - - - . . . .",
  ". . A4 - A4 - G4 - A4 - . . F5 - D5 -",
  "C5 - - - D5 - - - - - - - . . . .",
  ". . Bb4 - Bb4 - A4 - Bb4 - . . D5 - F5 -",
  "D5 - - - C5 - - - Bb4 - - - . . A4 -",
  "D5 - - - - - ~E5 - - - D5 - A4 - - -",
  "~C#5 - - - - - - - - - - - . . . .",
];

// Pre-chorus: long notes climbing a step a bar, then faster arpeggios
const PRE_MELODY = [
  "D5 - - - - - - - - - . . Bb4 - C5 -",
  "~E5 - - - - - - - - - . . C5 - D5 -",
  "~F5 - - - - - - - - - . . D5 - E5 -",
  "~G5 - - - - - - - E5 - - - D5 - C5 -",
  "D5 - - - Bb4 - D5 - G5 - - - F5 - D5 -",
  "E5 - - - C5 - E5 - A5 - - - G5 - E5 -",
  "F5 - - - D5 - F5 - Bb5 - - - A5 - F5 -",
  "~G5 - - - - - - - - - - - . . . .", // held into the silent beat
];

// The hook. Bars 1-2 and 3-4 are the same shape a step apart
// (F D C D, then G E D E), which is what makes it stick.
const HOOK = [
  "F5 - - - - - D5 - - - C5 - D5 - - -",
  "~C5 - - - - - - - . . A4 - C5 - ~F5 -",
  "~G5 - - - - - E5 - - - D5 - E5 - - -",
  "D5 - - - - - - - - - . . A4 - C5 -",
  "F5 - - - - - D5 - - - C5 - D5 - - -",
  "~C5 - - - - - . . F5 - G5 - ~A5 - - -",
  "~Bb5 - - - - - A5 - - - G5 - F5 - - -",
  "~G5 - - - - - - - E5 - - - C5 - - -",
];
const CHORUS_MELODY = [
  ...HOOK,
  ...HOOK.slice(0, 7),
  "E5 - - - - - D5 - ~C#5 - - - - - . .", // over A: leans back toward D minor
];

// Bridge: silent for four bars, then slow and gliding, then the climb
const BRIDGE_MELODY = [
  REST, REST, REST, REST,
  "D5 - - - - - - - - - - - ~A5 - - -",
  "~G5 - - - - - - - ~F5 - - - - - - -",
  "E5 - - - - - - - - - - - ~C5 - - -",
  "~A4 - - - - - - - - - - - . . . .",
  "D5 - - - - - - - ~F5 - - - - - - -",
  "~A5 - - - - - - - - - - - . . . .",
  "G5 - - - - - - - ~E5 - - - - - - -",
  "~B4 - - - - - - - ~C5 - - - - - . .",
  "D5 - - - - - F5 - - - - - Bb5 - - -",
  "C5 - - - - - E5 - - - - - G5 - - -",
  "~A5 - - - - - - - - - - - G5 - - -",
  "~F#5 - - - - - - - - - - - . . . .", // leading note into the new key
];

// Outro: the hook once more, softly, then one long last note
const OUTRO_MELODY = [
  "F5 - - - - - D5 - - - C5 - D5 - - -",
  "~A4 - - - - - - - - - - - . . . .",
  "F5 - - - - - D5 - - - C5 - D5 - - -",
  "~C5 - - - - - - - - - - - . . . .",
  REST,
  ". . . . . . . . . . . . A4 - C5 -",
  "D5 - - - - - - - - - - - - - - -",
  "- - - - - - - - . . . . . . . .",
];

// Chimes (an FM bell). These answer the lead in its gaps.
const COUNTER = [
  REST,
  ". . A5 - C6 - F6 - . . . . . . . .",
  REST,
  ". . . . F5 - A5 - D6 - . . . . . .",
  REST,
  ". . C6 - A5 - F5 - . . . . . . . .",
  REST,
  ". . . . E6 - D6 - C6 - - - G5 - - -",
];
const CHORUS_COUNTER = [
  ...COUNTER,
  ...COUNTER.slice(0, 7),
  ". . . . E6 - - - C#6 - - - A5 - - -",
];
const VERSE_CHIMES = [
  REST, ". . . . . . . . . . . . A5 - E6 -",
  REST, ". . . . . . . . . . . . F5 - C6 -",
  REST, ". . . . . . . . . . . . D6 - A5 -",
  REST, ". . . . . . . . . . . . C#6 - E6 -",
];
// The first cell of the hook, heard early in the intro
const INTRO_CHIMES = [REST, REST, HOOK[0], "C5 - - - - - - - . . . . . . . ."];
// The hook again, slowed down like a music box, at the start of the bridge
const BRIDGE_CHIMES = [
  "F5 - - - - - - - - - - - D5 - - -",
  "C5 - - - - - - - D5 - - - - - - -",
  "E5 - - - - - - - - - - - C5 - - -",
  "B4 - - - - - - - . . . . . . . .",
];
const OUTRO_CHIMES = [
  REST, REST, REST, REST,
  "D6 - - - - - - - A5 - - - - - - -",
  "F5 - - - - - - - . . . . . . . .",
  REST, REST,
];

// Each section's lines joined into one long line, so a note can be held
// across a bar line. Index them with sectionBar * 16 + step.
const LINES = {
  verse: VERSE_MELODY.join(" "),
  verse2: [...VERSE_MELODY.slice(0, 12), ...PRE_MELODY.slice(4)].join(" "),
  pre: PRE_MELODY.join(" "),
  chorus: CHORUS_MELODY.join(" "),
  bridge: BRIDGE_MELODY.join(" "),
  outro: OUTRO_MELODY.join(" "),
  counter: CHORUS_COUNTER.join(" "),
  verseChimes: VERSE_CHIMES.join(" "),
  introChimes: INTRO_CHIMES.join(" "),
  bridgeChimes: BRIDGE_CHIMES.join(" "),
  outroChimes: OUTRO_CHIMES.join(" "),
};

// Arpeggio: which pad note plays on each 16th (0-3, and 4 = the lowest
// note two octaves up for a sparkle on top).
const ARP = [0, 1, 2, 3, 4, 2, 3, 1, 0, 1, 2, 3, 4, 3, 2, 1];

// ── Bass ─────────────────────────────────────────────────────
// L = root, H = root an octave up, "-" holds, "." is silence.
// Patterns alternate bar by bar.
const BASS = {
  verse: ["L-H-L-H-L-H-L-H-", "L-H-L-H-L-H-LHL-"],
  pre: ["L-L-L-L-L-L-L-L-", "L-L-L-L-L-L-H-H-"],
  chorus: ["L-H-L-H-L-H-L-H-", "L-H-L-H-L-HLL-H-"],
};
// The four bars of a build: straight 8ths, octaves, then 16ths that
// stop dead on the last beat.
const BUILD_BASS = ["L-L-L-L-L-L-L-L-", "L-L-L-L-L-L-H-H-", "L-H-L-H-L-H-L-H-", "LLLLLLLLHHHH...."];

// ── Drums ────────────────────────────────────────────────────
// x = hit, o = soft hit. hatLevel scales the hats, gate is how long
// the snare's reverb stays open (seconds) before it's cut.
const BEATS = {
  // Intro: kick and hats only, muffled at first (see DRUM_CUTOFF)
  intro: { kick: ["x... .... x... ...."], snare: "................", hat: "o.x. o.x. o.x. o.x." },
  // Verse: a rock beat, kick on 1 and 3, gated snare on 2 and 4
  verse: {
    kick: ["x... .... x.x. ....", "x... ...x x.x. ...."],
    snare: ".... x... .... x...",
    hat: "o.x. o.x. o.x. o.x.",
  },
  // Second half of verse 1, and verse 2: 16th hats and ghost notes
  verseBusy: {
    kick: ["x... .... x.x. ....", "x... ...x x.x. ...."],
    snare: ".... x... .... x...",
    hat: "ooxo ooxo ooxo ooxo",
    ghosts: true,
  },
  pre: { kick: ["x... x... x... x..."], snare: ".... x... .... x...", hat: "ooxo ooxo ooxo ooxo" },
  // Chorus: four on the floor, 16th hats and open hats on the offbeats
  chorus: {
    kick: ["x... x... x... x...", "x... x... x... x.x."],
    snare: ".... x... .... x...",
    hat: "xo.o xo.o xo.o xo.o",
    open: "..x. ..x. ..x. ..x.",
    gate: 0.24,
  },
  // Bridge: half time, the snare only on beat 3, with a longer gate
  half: {
    kick: ["x... .... .... ..x.", "x... .... .... ...."],
    snare: ".... .... x... ....",
    hat: "o.x. o.x. o.x. o.x.",
    hatLevel: 0.6,
    gate: 0.4,
  },
};

// Fills replace the beat from step `from` to the end of the bar.
// s = snare, o = soft snare, 1/2/3 = high/mid/low tom.
const FILLS = {
  pickup: { from: 14, hits: ".... .... .... ..oo" },
  toms: { from: 12, hits: ".... .... .... 1123" },
  big: { from: 8, hits: ".... .... s.s1 1233" },
};
const TOMS = { 1: "A2", 2: "F2", 3: "D2" };

// Builds (the last four bars before a chorus): the snare doubles its
// speed every bar, toms tumble down, then one beat of silence.
// One kick pattern per bar; the last one repeats.
const BUILDS = {
  normal: {
    kick: ["x... x... x... x..."],
    snare: [".... x... .... x.x.", "x.x. x.x. x.x. x.x.", "x.x. x.x. xxxx xxxx", "xxxx xxxx 1123 ...."],
  },
  // Out of the half-time bridge: the beat comes back up to full time first
  bridge: {
    kick: ["x... .... x... ....", "x... x... x... x..."],
    snare: [".... .... x... ..x.", ".... x... .... x...", "x.x. x.x. x.x. x.x.", "xxxx xxxx 1123 ...."],
  },
};

// ── Automation ───────────────────────────────────────────────
// [bar, value] points (absolute bars); the conductor reads these on
// every 16th. Repeating a bar makes an instant jump.

// Pad brightness: dark verses, bright choruses, darkest at the very end
const PAD_CUTOFF = automation(
  [
    [0, 450], [7.75, 1500], [8, 1100], [23.75, 1300],
    [24, 1300], [31.75, 3200], [32, 4200], [47.75, 4200],
    [48, 1200], [60, 1500], [63.75, 3200], [64, 4600], [79.75, 4600],
    [80, 1500], [88, 2500], [92, 2500], [95.75, 3800], [96, 5200], [111.75, 5200],
    [112, 3200], [120, 320],
  ],
  { exponential: true },
);

// Bass brightness: rises from underwater in the intro, opens for choruses
const BASS_CUTOFF = automation(
  [
    [0, 260], [4, 260], [7.75, 1100], [24, 1100], [31.75, 2600], [32, 3200], [47.75, 3200],
    [48, 1200], [60, 1200], [63.75, 2600], [64, 3400], [79.75, 3400],
    [80, 450], [92, 450], [95.75, 2600], [96, 3800], [111.75, 3800],
    [112, 2200], [116, 260], [120, 200],
  ],
  { exponential: true },
);

// Drums: muffled as they enter in the intro, and again as the outro
// sinks (opening up for the last big hit at bar 116)
const DRUM_CUTOFF = automation(
  [
    [0, 1000], [4, 1000], [7.75, 16000], [112, 16000],
    [115, 3000], [115.875, 3000], [115.9375, 12000], [120, 12000],
  ],
  { exponential: true },
);

const ARP_LEVEL = automation([
  [0, 0.15], [6, 0.6], [7.75, 0.6], [8, 0], [16, 0], [16, 0.35], [23.75, 0.45],
  [24, 0.5], [31.75, 0.85], [32, 0.8], [47.75, 0.8], [48, 0.45], [63.75, 0.8],
  [64, 0.8], [79.75, 0.8], [80, 0.65], [95.75, 0.9], [96, 0.85], [112, 0.8], [119.5, 0.05],
]);

// Stereo width of pads, arp and chimes (0.5 = as is, higher = wider)
const WIDTH = automation([
  [0, 0.5], [24, 0.5], [31.75, 0.6], [32, 0.68], [47.75, 0.68], [48, 0.52], [63.75, 0.6],
  [64, 0.7], [79.75, 0.7], [80, 0.75], [95.75, 0.7], [96, 0.74], [111.75, 0.74],
  [112, 0.65], [120, 0.55],
]);

// How much of the pad goes through the chorus effect
const CHORUS_WET = automation([
  [0, 0.45], [24, 0.4], [31.75, 0.5], [32, 0.65], [47.75, 0.65], [48, 0.4], [63.75, 0.5],
  [64, 0.7], [79.75, 0.7], [80, 0.8], [95.75, 0.75], [96, 0.7], [120, 0.6],
]);

// Reverb send level: drier verses, a big wash in the bridge and outro
const HALL = automation([
  [0, 1.2], [7.75, 1], [8, 0.8], [31.75, 0.9], [32, 1], [47.75, 1], [48, 0.8], [63.75, 0.9],
  [64, 1], [79.75, 1], [80, 1.5], [91.75, 1.5], [95.75, 1.1], [96, 1], [111.75, 1],
  [112, 1.2], [120, 1.6],
]);

// Thins the mix out at the end of each build, back to full on the downbeat
const MIX_HIGHPASS = automation(
  [
    [0, 20], [30, 20], [31.75, 300], [32, 20],
    [62, 20], [63.75, 300], [64, 20],
    [94, 20], [95.75, 350], [96, 20],
  ],
  { exponential: true },
);

// Overall level per section (on the master gain), so the song breathes:
// verses sit lower, choruses lift, the bridge drops back, the final
// chorus is the loudest.
const LEVEL = automation([
  [0, 0.84], [7.75, 0.84], [8, 0.87], [24, 0.87], [31.75, 1], [47.75, 1],
  [48, 0.87], [60, 0.87], [63.75, 1], [79.75, 1],
  [80, 0.85], [92, 0.85], [95.75, 1], [96, 1.08], [111.75, 1.08], [112, 0.92],
]);

const FADE_OUT = automation([[0, 1], [117, 1], [120, 0.03]], { exponential: true });

// Per section: lead brightness, and how hard the pads pump under the kick
const LEAD_TONE = { intro: 2400, verse: 2500, pre: 3000, chorus: 3800, bridge: 2300, outro: 2500 };
const PUMP = { intro: 0.85, verse: 0.8, pre: 0.72, chorus: 0.55, bridge: 0.85, outro: 0.8 };

// ── Small helpers (plain functions, no audio) ────────────────
const pick = (list, i) => list[i % list.length];

// Transpose a note name by semitones, returning a note name.
const LETTERS = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const transposed = new Map();
function tr(note, semitones = 0) {
  if (!semitones) return note;
  const id = `${note}|${semitones}`;
  if (!transposed.has(id)) {
    const [, letter, accidental, octave] = /^([A-G])(#|b)?(-?\d+)$/.exec(note);
    const midi = 12 * (Number(octave) + 1) + LETTERS[letter] + (accidental === "#" ? 1 : accidental === "b" ? -1 : 0);
    const m = midi + semitones;
    transposed.set(id, NAMES[m % 12] + (Math.floor(m / 12) - 1));
  }
  return transposed.get(id);
}

// A pattern character at a step (spaces ignored), for fills and builds.
const compact = new Map();
function charAt(pattern, step) {
  if (!compact.has(pattern)) compact.set(pattern, pattern.replace(/[\s|]/g, ""));
  return compact.get(pattern)[step];
}

// Deterministic "random" number in [0, 1) for (bar, step, salt), so the
// same bar always plays the same way, whichever bar playback starts from.
function hash(bar, step, salt = 0) {
  let h = Math.imul(bar + 1, 0x9e3779b1) ^ Math.imul(step + 1, 0x85ebca6b) ^ Math.imul(salt + 1, 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d);
  h = Math.imul(h ^ (h >>> 15), 0x846ca68b);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// The chord at a section's bar, whether it starts there, and how many
// bars it lasts.
function harmonyAt(section) {
  const name = section.type === "verse" && section.second ? "verse2" : section.type;
  const chords = PROGRESSIONS[name];
  const i = section.bar;
  let bars = 1;
  while (i + bars < chords.length && chords[i + bars] === chords[i]) bars++;
  return { chord: CHORDS[chords[i]], isNew: i === 0 || chords[i - 1] !== chords[i], bars };
}

export function createSong() {
  const { add, dispose } = collector();

  // ── Mixing ──────────────────────────────────────────────────
  //   drums ─→ drumBus ─→ drumFilter ──────────────┐
  //   bass, sub ─→ bassBus (ducks) ─→ bassFilter ──┤
  //   pad ─→ filter ─→ chorus ─→ padDuck ─┐        │
  //   arp ─→ ping-pong delay ─────────────┼→ wide ─┤
  //   chimes ─────────────────────────────┘        │
  //   lead ─→ filters ─→ vibrato ─→ delay ─────────┤
  //   hall reverb (sends), gated reverb (snare) ───┴→ out ─→ mixHighpass ─→ speakers
  const mixHighpass = add(new Tone.Filter(20, "highpass").toDestination());
  const out = add(new Tone.Gain(1).connect(mixHighpass));

  // One shared hall reverb, fed by send gains.
  const hallSend = add(new Tone.Gain(1));
  const hall = add(new Tone.Reverb({ decay: 4.5, preDelay: 0.03 }));
  hallSend.chain(add(new Tone.Filter(220, "highpass")), hall, out);
  const send = (amount) => add(new Tone.Gain(amount).connect(hallSend));

  const drumBus = add(new Tone.Gain(1));
  const drumFilter = add(new Tone.Filter({ type: "lowpass", frequency: 16000, rolloff: -12 }));
  drumBus.chain(drumFilter, out);

  const bassBus = add(new Tone.Gain(1));
  const bassFilter = add(new Tone.Filter({ type: "lowpass", frequency: 3000, rolloff: -24 }));
  bassBus.chain(bassFilter, out);

  // Everything that should spread out in the chorus goes through here.
  const wide = add(new Tone.StereoWidener(0.5).connect(out));

  // Smooth sidechain: dips just before the hit and eases back.
  function duck(param, time, depth, recover) {
    param.cancelAndHoldAtTime(Math.max(0, time - 0.01));
    param.linearRampToValueAtTime(depth, time);
    param.linearRampToValueAtTime(depth, time + 0.025);
    param.linearRampToValueAtTime(1, time + recover);
  }

  // ── Gated reverb: the big 80s snare ─────────────────────────
  // The snare (and toms) feed a dense reverb. Its output goes through a
  // gain that opens on each hit, holds, then shuts quickly: a huge burst
  // of room that stops dead instead of fading. All ramps, so no clicks.
  const gateGain = add(new Tone.Gain(0).connect(drumBus));
  const gatedVerb = add(new Tone.Reverb({ decay: 1.6, preDelay: 0.002 }));
  const gateSend = add(new Tone.Gain(0.8));
  gateSend.chain(
    add(new Tone.Filter(250, "highpass")),
    gatedVerb,
    add(new Tone.Filter({ type: "lowpass", frequency: 7000, rolloff: -12 })),
    gateGain,
  );

  function gate(time, hold) {
    const g = gateGain.gain;
    g.cancelAndHoldAtTime(Math.max(0, time - 0.005));
    g.linearRampToValueAtTime(1, time + 0.004);
    g.linearRampToValueAtTime(0.8, time + hold);
    g.linearRampToValueAtTime(0, time + hold + 0.035);
  }

  // ── Drums ───────────────────────────────────────────────────
  const kickSynth = add(
    new Tone.MembraneSynth({
      pitchDecay: 0.045,
      octaves: 4.5,
      envelope: { attack: 0.001, decay: 0.42, sustain: 0, release: 0.05 },
      volume: -10,
    }).connect(drumBus),
  );

  // Snare: a noise burst plus a short pitched body, both into the gate
  const snareTone = add(new Tone.Filter({ type: "lowpass", frequency: 8000, rolloff: -12 }));
  const snareNoise = add(
    new Tone.NoiseSynth({
      noise: { type: "white" },
      envelope: { attack: 0.001, decay: 0.15, sustain: 0, release: 0.03 },
      volume: -18.5,
    }),
  );
  snareNoise.chain(add(new Tone.Filter(380, "highpass")), snareTone, drumBus);
  snareTone.connect(gateSend);
  const snareBody = add(
    new Tone.MembraneSynth({
      pitchDecay: 0.015,
      octaves: 1.2,
      envelope: { attack: 0.001, decay: 0.12, sustain: 0, release: 0.03 },
      volume: -17.5,
    }),
  );
  snareBody.connect(drumBus);
  snareBody.connect(gateSend);

  // Toms for fills, also gated (very 80s)
  const tomSynth = add(
    new Tone.MembraneSynth({
      pitchDecay: 0.06,
      octaves: 1.8,
      envelope: { attack: 0.001, decay: 0.35, sustain: 0, release: 0.1 },
      volume: -15,
    }),
  );
  tomSynth.connect(drumBus);
  tomSynth.connect(gateSend);

  // Hats: filtered noise. Closed ones are short, open ones ring a little.
  const hatSynth = add(
    new Tone.NoiseSynth({
      noise: { type: "white" },
      envelope: { attack: 0.001, decay: 0.04, sustain: 0, release: 0.02 },
      volume: -28,
    }),
  );
  hatSynth.chain(add(new Tone.Filter(8000, "highpass")), drumBus);
  const openSynth = add(
    new Tone.NoiseSynth({
      noise: { type: "white" },
      envelope: { attack: 0.002, decay: 0.2, sustain: 0, release: 0.05 },
      volume: -32,
    }),
  );
  openSynth.chain(add(new Tone.Filter(7500, "highpass")), drumBus);

  // Crash cymbal
  const crashTone = add(new Tone.Filter({ type: "lowpass", frequency: 10000, rolloff: -12 }));
  const crashSynth = add(
    new Tone.NoiseSynth({
      noise: { type: "white" },
      envelope: { attack: 0.002, decay: 1.8, sustain: 0, release: 0.3 },
      volume: -25,
    }),
  );
  crashSynth.chain(add(new Tone.Filter(4000, "highpass")), crashTone, drumBus);
  crashTone.connect(send(0.3));

  let pump = 1; // how deep the pads duck on each kick; set per section by the conductor

  const kick = (time, velocity = 1) => {
    kickSynth.triggerAttackRelease("F1", "8n", time, velocity);
    duck(bassBus.gain, time, 0.22, 0.2);
    if (pump < 1) duck(padDuck.gain, time, pump, 0.32);
  };
  const snare = (time, velocity = 1, hold = 0.22) => {
    snareNoise.triggerAttackRelease("16n", time, velocity);
    snareBody.triggerAttackRelease("E3", "16n", time, velocity);
    gate(time, hold);
  };
  const tom = (time, which, velocity = 0.85) => {
    tomSynth.triggerAttackRelease(TOMS[which], "8n", time, velocity);
    gate(time, 0.18);
  };
  const hat = (time, velocity) => hatSynth.triggerAttackRelease("32n", time, velocity);
  const openHat = (time, velocity) => openSynth.triggerAttackRelease("8n", time, velocity);
  const crash = (time, velocity = 1) => crashSynth.triggerAttackRelease("1m", time, velocity);

  function fillHit(time, c) {
    if (c === "s") snare(time, 0.85, 0.2);
    else if (c === "o") snare(time, 0.4, 0.12);
    else if (c in TOMS) tom(time, c);
  }

  // One step of a beat. s is the bar within the section (picks the kick
  // variation), bar is the absolute bar (for the humanizing hash).
  function groove(time, bar, s, step, beat, fillName) {
    const fill = fillName ? FILLS[fillName] : null;
    if (fill && step >= fill.from) {
      fillHit(time, charAt(fill.hits, step));
      return;
    }
    const k = hit(pick(beat.kick, s), step);
    if (k) kick(time, k);
    const sn = hit(beat.snare, step);
    if (sn) snare(time, sn, beat.gate ?? 0.22);
    else if (beat.ghosts && (step === 7 || step === 15) && hash(bar, step, 3) > 0.6) snare(time, 0.2, 0.1);
    const h = hit(beat.hat, step);
    if (h) hat(time, h * (beat.hatLevel ?? 1) * (0.8 + 0.2 * hash(bar, step, 1)));
    const o = beat.open ? hit(beat.open, step) : 0;
    if (o) openHat(time, o * (0.85 + 0.15 * hash(bar, step, 2)));
  }

  // ── Bass: a sawtooth pulsing in octaves, plus a sine sub ────
  // The saw's own filter plucks each note; bassFilter (an automation
  // lane) sets how bright the whole bass is.
  const bassSynth = add(
    new Tone.MonoSynth({
      oscillator: { type: "sawtooth" },
      filter: { type: "lowpass", rolloff: -24, Q: 2 },
      envelope: { attack: 0.004, decay: 0.18, sustain: 0.6, release: 0.07 },
      filterEnvelope: {
        attack: 0.004,
        decay: 0.16,
        sustain: 0.25,
        release: 0.12,
        baseFrequency: 140,
        octaves: 3.8,
        exponent: 2,
      },
      volume: -14,
    }),
  );
  bassSynth.chain(add(new Tone.Filter(38, "highpass")), bassBus);

  const subSynth = add(
    new Tone.Synth({
      oscillator: { type: "sine" },
      envelope: { attack: 0.012, decay: 0.1, sustain: 1, release: 0.12 },
      volume: -13,
    }).connect(bassBus),
  );

  function bass(time, pattern, step, chord, key, velocity = 1) {
    const b = noteAt(pattern, step);
    if (!b) return;
    const high = b.symbol === "H";
    const note = tr(chord.bass, key + (high ? 12 : 0));
    bassSynth.triggerAttackRelease(note, steps(b.length) * 0.75, time, high ? velocity * 0.8 : velocity);
  }

  // The sub holds the root under the pulse (retriggered each bar).
  function sub(time, chord, key, lengthInSteps, velocity = 0.8) {
    subSynth.triggerAttackRelease(tr(chord.bass, key), steps(lengthInSteps) * 0.99, time, velocity);
  }

  // ── Pads: detuned saws, chorus, and a gentle pump ───────────
  const pad = add(
    new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: "fatsawtooth", count: 3, spread: 32 },
      envelope: { attack: 0.35, decay: 0.6, sustain: 0.8, release: 0.9 },
      volume: -25,
    }),
  );
  pad.maxPolyphony = 12; // two chords overlap at each change, plus headroom
  const padFilter = add(new Tone.Filter({ type: "lowpass", frequency: 1000, rolloff: -24, Q: 0.8 }));
  const padChorus = add(
    new Tone.Chorus({ frequency: 0.6, delayTime: 3.5, depth: 0.65, spread: 180, wet: 0.45 }).start(),
  );
  const padDuck = add(new Tone.Gain(1));
  pad.chain(padFilter, padChorus, padDuck, wide);
  padFilter.connect(send(0.4));

  // Plays the chord if one starts on this bar, held until the next one.
  function pads(time, harmony, key, velocity, holdSteps) {
    if (!harmony.isNew) return;
    const notes = harmony.chord.pad.map((n) => tr(n, key));
    pad.triggerAttackRelease(notes, steps(holdSteps ?? harmony.bars * 16 - 0.5), time, velocity);
  }

  // ── Arpeggio: a plucky square through a ping-pong delay ─────
  const arpSynth = add(
    new Tone.Synth({
      oscillator: { type: "square" },
      envelope: { attack: 0.003, decay: 0.13, sustain: 0, release: 0.08 },
      volume: -22,
    }),
  );
  const arpGain = add(new Tone.Gain(0));
  const arpDelay = add(new Tone.PingPongDelay({ delayTime: "8n.", feedback: 0.3, wet: 0.28 }));
  arpSynth.chain(add(new Tone.Filter({ type: "lowpass", frequency: 3400, rolloff: -12, Q: 1 })), arpGain, arpDelay, wide);
  arpGain.connect(send(0.3));

  let arpLevel = 0; // read from ARP_LEVEL by the conductor; skip notes when silent

  function arp(time, bar, step, chord, key, eighths = false) {
    if (arpLevel < 0.01 || (eighths && step % 2)) return;
    const i = ARP[step];
    const note = tr(chord.pad[i % 4], key + (i < 4 ? 12 : 24));
    const velocity = 0.45 + (step % 4 === 0 ? 0.25 : 0) + 0.25 * hash(bar, step, 7);
    arpSynth.triggerAttackRelease(note, steps(eighths ? 1.5 : 0.8), time, velocity);
  }

  // ── Lead: the singer ────────────────────────────────────────
  // Two detuned saws, a little presence boost, vibrato that fades in on
  // long notes, and glides on the notes marked "~".
  const lead = add(
    new Tone.Synth({
      oscillator: { type: "fatsawtooth", count: 2, spread: 14 },
      envelope: { attack: 0.025, decay: 0.3, sustain: 0.75, release: 0.3 },
      portamento: 0.015,
      volume: -17,
    }),
  );
  const leadFilter = add(new Tone.Filter({ type: "lowpass", frequency: 2500, rolloff: -24, Q: 1.2 }));
  const vibrato = add(new Tone.Vibrato({ frequency: 5.3, depth: 0.015 }));
  const leadDelay = add(new Tone.FeedbackDelay({ delayTime: "8n.", feedback: 0.3, wet: 0.2 }));
  lead.chain(
    add(new Tone.Filter(160, "highpass")),
    leadFilter,
    add(new Tone.Filter({ type: "peaking", frequency: 1500, Q: 1, gain: 3 })),
    vibrato,
    leadDelay,
    out,
  );
  leadDelay.connect(send(0.3));

  function melody(time, line, index, key, level) {
    const n = lineAt(line, index);
    if (!n) return;
    const glide = n.note.startsWith("~");
    const length = steps(n.length);
    lead.portamento = glide ? 0.08 : 0.015;
    const velocity = level * (0.92 + 0.08 * hash(index, n.length, 11));
    lead.triggerAttackRelease(tr(glide ? n.note.slice(1) : n.note, key), length * 0.94, time, velocity);
    // Vibrato: none at the start of a note, then it blooms on long ones.
    const depth = vibrato.depth;
    depth.cancelAndHoldAtTime(time);
    depth.linearRampToValueAtTime(0.015, time + 0.06);
    if (length > 0.45) {
      depth.linearRampToValueAtTime(0.015, time + 0.25);
      depth.linearRampToValueAtTime(0.12, time + Math.min(length, 0.9));
    }
  }

  // ── Chimes: a soft FM bell for counter-melodies ─────────────
  const bell = add(
    new Tone.FMSynth({
      harmonicity: 3,
      modulationIndex: 3.5,
      oscillator: { type: "sine" },
      modulation: { type: "sine" },
      envelope: { attack: 0.003, decay: 1.4, sustain: 0, release: 0.8 },
      modulationEnvelope: { attack: 0.003, decay: 0.35, sustain: 0.15, release: 0.6 },
      volume: -21,
    }),
  );
  const bellTone = add(new Tone.Filter({ type: "lowpass", frequency: 5000, rolloff: -12 }));
  bell.chain(bellTone, wide);
  bellTone.connect(send(0.45));

  function chime(time, line, index, key, level) {
    const n = lineAt(line, index);
    if (n) bell.triggerAttackRelease(tr(n.note.replace("~", ""), key), steps(n.length), time, level);
  }

  // ── Transition effects ──────────────────────────────────────
  // One noise voice does risers (sweeping up into a chorus) and
  // downlifters (sweeping down after one). They never overlap.
  const sweepFilter = add(new Tone.Filter({ type: "bandpass", frequency: 400, Q: 1.2 }));
  const sweep = add(
    new Tone.NoiseSynth({
      noise: { type: "white" },
      envelope: { attack: 1, decay: 0.01, sustain: 1, release: 0.04 },
      volume: -30,
    }),
  );
  sweep.chain(sweepFilter, out);
  sweepFilter.connect(send(0.35));

  function sweepUp(time, length, level = 1) {
    Object.assign(sweep.envelope, { attack: length, attackCurve: "exponential", decay: 0.01, sustain: 1, release: 0.04 });
    const f = sweepFilter.frequency;
    f.cancelAndHoldAtTime(time);
    f.exponentialRampToValueAtTime(350, time + 0.02);
    f.exponentialRampToValueAtTime(7000, time + length);
    sweep.triggerAttackRelease(length, time, level);
  }

  function sweepDown(time, length, level = 0.8) {
    Object.assign(sweep.envelope, { attack: 0.02, attackCurve: "linear", decay: length, sustain: 0, release: 0.1 });
    const f = sweepFilter.frequency;
    f.cancelAndHoldAtTime(time);
    f.exponentialRampToValueAtTime(6000, time + 0.02);
    f.exponentialRampToValueAtTime(250, time + length);
    sweep.triggerAttackRelease(length, time, level);
  }

  // The downbeat of a chorus: crash, a big gated snare and a low tom boom.
  // (The chorus beat plays the kick on this step.)
  function impact(time) {
    crash(time, 0.85);
    snare(time, 0.8, 0.32);
    tomSynth.triggerAttackRelease("D2", "4n", time, 0.45);
  }

  // After a chorus: a softer crash and a long sweep down into the calm.
  function wash(time) {
    crash(time, 0.75);
    sweepDown(time, steps(32));
  }

  // What happens on the first beat of each section.
  function entrance(time, section) {
    const previous = info.sections[section.index - 1];
    if (!previous) return;
    if (section.type === "chorus") impact(time);
    else if (previous.type === "chorus") wash(time);
    else crash(time, 0.5);
  }

  // ── Sections ────────────────────────────────────────────────
  // Each gets { time, bar, step, section, s (bar within the section),
  // key (semitones up), harmony (the chord at this bar) }.

  function intro({ time, bar, step, s, key, harmony }) {
    const { chord } = harmony;
    if (step === 0) {
      pads(time, harmony, key, 0.6);
      // A soft drone first; once the beat starts, the sub pulses with it.
      if (s < 4 && harmony.isNew) sub(time, chord, key, harmony.bars * 16, 0.5);
      if (s >= 4) sub(time, chord, key, 16, 0.75);
      if (s === 6) sweepUp(time, steps(32), 0.6);
    }
    if (s < 4) chime(time, LINES.introChimes, s * 16 + step, key, 0.5);
    arp(time, bar, step, chord, key);
    if (s >= 4) {
      groove(time, bar, s, step, s < 6 ? BEATS.intro : BEATS.verse, s === 7 ? "toms" : null);
      bass(time, BASS.verse[0], step, chord, key, 0.85);
    }
  }

  // The four bars before a chorus (pre-chorus bars 4-7, the end of
  // verse 2, the end of the bridge): riser, snare roll, then silence.
  function buildBar({ time, bar, step, key, harmony }, k, plan) {
    const { chord } = harmony;
    if (step === 0) {
      pads(time, harmony, key, 0.64 + 0.03 * k);
      sub(time, chord, key, k === 3 ? 12 : 16, 0.8);
      if (k === 0) sweepUp(time, steps(60), 0.9);
    }
    if (k === 3 && step >= 12) return; // the breath before the chorus
    if (hit(plan.kick[Math.min(k, plan.kick.length - 1)], step)) kick(time, 0.88 + 0.04 * k);
    const c = charAt(plan.snare[k], step);
    if (c === "x") snare(time, Math.min(1, 0.42 + 0.12 * k + 0.012 * step), 0.18);
    else if (c in TOMS) tom(time, c, 0.9);
    if (k < 2) hat(time, step % 4 === 2 ? 0.85 : 0.35);
    bass(time, BUILD_BASS[k], step, chord, key, 0.95);
    arp(time, bar, step, chord, key);
  }

  function verse(ctx) {
    const { time, bar, step, s, key, harmony, section } = ctx;
    const second = Boolean(section.second);
    melody(time, second ? LINES.verse2 : LINES.verse, s * 16 + step, key, 0.74);
    if (second && s >= 12) {
      buildBar(ctx, s - 12, BUILDS.normal);
      return;
    }
    const { chord } = harmony;
    if (step === 0) {
      pads(time, harmony, key, 0.55);
      sub(time, chord, key, 16, 0.8);
      if (!second && s === 15) sweepUp(time, steps(16), 0.45);
    }
    // Verse 1 starts sparse; 16th hats from bar 8 (and all of verse 2)
    const busy = second || s >= 8;
    const fill = s === 15 ? "toms" : s % 8 === 7 ? "pickup" : null;
    groove(time, bar, s, step, busy ? BEATS.verseBusy : BEATS.verse, fill);
    bass(time, pick(BASS.verse, s), step, chord, key, 0.9);
    arp(time, bar, step, chord, key);
    if (second) chime(time, LINES.verseChimes, (s % 8) * 16 + step, key, 0.45);
  }

  function pre(ctx) {
    const { time, bar, step, s, key, harmony } = ctx;
    melody(time, LINES.pre, s * 16 + step, key, 0.82);
    if (s >= 4) {
      buildBar(ctx, s - 4, BUILDS.normal);
      return;
    }
    if (step === 0) {
      pads(time, harmony, key, 0.62);
      sub(time, harmony.chord, key, 16, 0.8);
    }
    groove(time, bar, s, step, BEATS.pre, s === 3 ? "pickup" : null);
    bass(time, pick(BASS.pre, s), step, harmony.chord, key, 0.95);
    arp(time, bar, step, harmony.chord, key);
  }

  function chorus({ time, bar, step, s, key, harmony, section }) {
    const { chord } = harmony;
    if (step === 0) {
      pads(time, harmony, key, section.final ? 0.94 : 0.88);
      sub(time, chord, key, 16, 1);
      if (s === 8) crash(time, 0.6);
    }
    groove(time, bar, s, step, BEATS.chorus, s === 15 ? "big" : s === 7 ? "toms" : null);
    bass(time, pick(BASS.chorus, s), step, chord, key);
    arp(time, bar, step, chord, key);
    melody(time, LINES.chorus, s * 16 + step, key, 1);
    // Chimes: a counter-melody that joins halfway through chorus 1 and
    // plays all through chorus 2; in the final chorus they switch to
    // doubling the hook an octave up for the second half.
    if (section.final && s >= 8) chime(time, LINES.chorus, s * 16 + step, key + 12, 0.35);
    else if (section.counter || s >= 8) chime(time, LINES.counter, s * 16 + step, key, 0.55);
  }

  function bridge(ctx) {
    const { time, bar, step, s, key, harmony } = ctx;
    melody(time, LINES.bridge, s * 16 + step, key, 0.7);
    if (s >= 12) {
      buildBar(ctx, s - 12, BUILDS.bridge);
      return;
    }
    const { chord } = harmony;
    if (step === 0 && harmony.isNew) {
      // Long held bass notes instead of the pulse
      pads(time, harmony, key, 0.7);
      sub(time, chord, key, harmony.bars * 16, 0.6);
      bassSynth.triggerAttackRelease(tr(chord.bass, key), steps(harmony.bars * 16) * 0.9, time, 0.35);
    }
    if (s < 4) chime(time, LINES.bridgeChimes, s * 16 + step, key, 0.5);
    arp(time, bar, step, chord, key, true); // 8ths: slower, dreamier
    if (s >= 4) groove(time, bar, s, step, BEATS.half, s === 11 ? "toms" : null);
  }

  function outro({ time, bar, step, s, key, harmony }) {
    const { chord } = harmony;
    melody(time, LINES.outro, s * 16 + step, key, 0.6);
    chime(time, LINES.outroChimes, s * 16 + step, key, 0.4);
    // The last chord is let go half a bar before the end
    if (step === 0) pads(time, harmony, key, 0.62, s >= 6 ? 24 : undefined);
    arp(time, bar, step, chord, key, s >= 4);
    if (s < 4) {
      // The beat carries on as it sinks (see DRUM_CUTOFF and BASS_CUTOFF)
      if (step === 0) sub(time, chord, key, 16, 0.8);
      groove(time, bar, s, step, BEATS.verse, null);
      bass(time, BASS.verse[0], step, chord, key, 0.85);
    } else if (step === 0) {
      // One last big hit that rings out, then pads, arp and sub fade away
      if (s === 4) {
        kick(time, 0.9);
        snare(time, 0.8, 0.5);
        crash(time, 0.7);
      }
      if (harmony.isNew) sub(time, chord, key, s >= 6 ? 24 : harmony.bars * 16, 0.6);
    }
  }

  const PLAY = { intro, verse, pre, chorus, bridge, outro };

  // ── The conductor: runs on every 16th note ──────────────────
  add(
    everyStep(({ time, bar, step }) => {
      if (bar >= info.length) return;
      const section = sectionAt(info, bar);
      const position = bar + step / 16;
      const key = section.key ?? 0;

      // Follow the automation lanes.
      const glide = steps(1);
      padFilter.frequency.rampTo(PAD_CUTOFF(position), glide, time);
      bassFilter.frequency.rampTo(BASS_CUTOFF(position), glide, time);
      drumFilter.frequency.rampTo(DRUM_CUTOFF(position), glide, time);
      arpLevel = ARP_LEVEL(position);
      arpGain.gain.rampTo(arpLevel, glide, time);
      wide.width.rampTo(WIDTH(position), glide, time);
      padChorus.wet.rampTo(CHORUS_WET(position), glide, time);
      hallSend.gain.rampTo(HALL(position), glide, time);
      mixHighpass.frequency.rampTo(MIX_HIGHPASS(position), glide, time);
      out.gain.rampTo(LEVEL(position) * FADE_OUT(position), glide, time);
      pump = PUMP[section.type];

      if (step === 0) {
        // Brighter lead in the choruses, more echo in the bridge
        leadFilter.frequency.rampTo(section.final ? 4200 : LEAD_TONE[section.type], 0.25, time);
        leadDelay.wet.rampTo(section.type === "bridge" ? 0.34 : 0.2, 0.25, time);
        if (section.bar === 0) entrance(time, section);
      }

      PLAY[section.type]({ time, bar, step, section, s: section.bar, key, harmony: harmonyAt(section) });
    }),
  );

  return dispose;
}
