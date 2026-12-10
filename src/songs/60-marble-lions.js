// ─────────────────────────────────────────────────────────────
//  Marble Lions: brass trap in C minor, 142 bpm in half-time.
//
//  Two stone lions at the top of a long flight of steps, and a
//  procession coming up between them. A brass section plays a fanfare
//  over enormous sliding 808s; in the verses a lone flute walks the
//  same steps at night. Just over four minutes (bar numbers count from
//  0, like info.sections and the automation lanes; the player shows +1):
//
//    0   Intro       a gong, low strings and timpani; the flute tries the tune
//    8   Verse       half-time beat, sparse 808, the flute's hook; a harp joins
//    24  Build       brass chords swell, a military snare roll, rising trumpets
//    32  Drop        the fanfare: trumpets, horns and trombones over the 808
//    48  Verse 2     the flute ornaments its hook over harp, then strings
//    64  Breakdown   no drums: strings and harp, the flute sings a slow sequence
//    80  Build 2     the roll and the swell again
//    88  Drop 2      the fanfare with a busier 808 and horns answering in the gaps
//    104 March       snare drum, bass drum and low brass alone: the fanfare, dark
//    112 Final Drop  the fanfare in thirds, horn answers, strings on top
//    128 Outro       the flute over the thinning beat, then a last brass cadence
//
//  Harmony: Cm → A♭ → Fm → G, two bars each. G is major (the B natural
//  of the harmonic minor pulls back to C). The second half of each drop
//  swaps Fm for D♭, the Neapolitan chord, a half step above home, before
//  a G7 with its flat ninth on top. The breakdown climbs instead:
//  A♭ → B♭ → Cm → E♭, then A♭ → B♭ → D♭ → G7. The last cadence is
//  D♭ → G7 → Cm.
//
//  One rhythm runs through everything: 3 + 3 + 2 (16ths 0, 3 and 6 of a
//  bar, then a long note on beat three). The brass stabs play it, the
//  harp plays it twice a bar, and the build's trumpets climb on it.
//
//  Recordings (see src/lib/samples.js): trumpets, horns, trombones,
//  flute, harp, strings, timpani, and the orchestra's bass drum, gong,
//  cymbals and snare drum. They play with a player's feel: a few
//  milliseconds late, by a different amount on every note. The kick,
//  clap, hats and 808 are machines, and stay exactly on the grid.
//
//  One conductor function runs on every 16th note (at the bottom) and
//  works everything out from the bar and step, so a jump to any section
//  plays right.
// ─────────────────────────────────────────────────────────────
import * as Tone from "tone";
import { automation, collector, everyStep, hit, lineAt, sectionAt, steps } from "../lib/music.js";
import { kit, loadSamples, sampler } from "../lib/samples.js";

export const info = {
  title: "Marble Lions",
  description:
    "Brass trap in C minor, half-time at 142 bpm: a recorded brass fanfare over sliding 808s, with a lone flute in the verses.",
  style: "Brass trap", // a short label for the song list
  bpm: 142,
  tags: ["dark", "cinematic", "bass-heavy", "half-time", "fable-5-2-extra"],
  length: 144, // bars: 144 × 240 / 142 ≈ 4:03
  sections: [
    { name: "Intro", start: 0, type: "intro" },
    { name: "Verse", start: 8, type: "verse" },
    { name: "Build", start: 24, type: "build" },
    // form: 1 = the fanfare as written, 2 = busier 808 and horn answers,
    // 3 = all of that with the trumpets in thirds and strings on top
    { name: "Drop", start: 32, type: "drop", form: 1 },
    { name: "Verse 2", start: 48, type: "verse", second: true },
    { name: "Breakdown", start: 64, type: "breakdown" },
    { name: "Build 2", start: 80, type: "build" },
    { name: "Drop 2", start: 88, type: "drop", form: 2 },
    { name: "March", start: 104, type: "march" },
    { name: "Final Drop", start: 112, type: "drop", form: 3 },
    { name: "Outro", start: 128, type: "outro" },
  ],
};

// Levels in dB, one per instrument: the first place to look when balancing.
const VOLUME = { kick: -5, clap: -9, snare: -14, hats: -28, sub: -3, trumpet: -2.5, horn: 0.5, trombones: -4, flute: 2, harp: -5, strings: -11.5, timpani: -7, bassDrum: -5, gong: -9, cymbals: -20, roll: -11, riser: -27 };

// ── Harmony ──────────────────────────────────────────────────
// sub:   the 808's root
// low:   the trombones' chord (root, fifth, third)
// horn:  the note the horns hold in the builds and the breakdown
// pad:   the strings' chord
// harp:  six notes going up, for the harp's figures
// timp:  the timpani's note (its drums reach from F2 to G3)
const CHORDS = {
  Cm: { sub: "C2", low: ["C3", "G3", "Eb4"], horn: "Eb4", pad: ["C3", "G3", "Eb4", "G4", "C5"], harp: ["C3", "G3", "C4", "Eb4", "G4", "C5"], timp: "C3" },
  Ab: { sub: "Ab1", low: ["Ab2", "Eb3", "C4"], horn: "Eb4", pad: ["Ab2", "Eb3", "C4", "Eb4", "Ab4"], harp: ["Ab2", "Eb3", "Ab3", "C4", "Eb4", "Ab4"], timp: "Ab2" },
  Fm: { sub: "F1", low: ["F2", "C3", "Ab3"], horn: "C4", pad: ["F2", "C3", "Ab3", "C4", "F4"], harp: ["F2", "C3", "F3", "Ab3", "C4", "F4"], timp: "F2" },
  G: { sub: "G1", low: ["G2", "D3", "B3"], horn: "D4", pad: ["G2", "D3", "B3", "D4", "G4"], harp: ["G2", "D3", "G3", "B3", "D4", "G4"], timp: "G2" },
  G7: { sub: "G1", low: ["G2", "D3", "B3"], horn: "F4", pad: ["G2", "D3", "B3", "F4", "G4"], harp: ["G2", "D3", "G3", "B3", "F4", "G4"], timp: "G2" },
  Db: { sub: "Db2", low: ["Db3", "Ab3", "F4"], horn: "F4", pad: ["Db3", "Ab3", "F4", "Ab4", "Db5"], harp: ["Db3", "Ab3", "Db4", "F4", "Ab4", "Db5"], timp: "Db3" },
  Bb: { sub: "Bb1", low: ["Bb2", "F3", "D4"], horn: "F4", pad: ["Bb2", "F3", "D4", "F4", "Bb4"], harp: ["Bb2", "F3", "Bb3", "D4", "F4", "Bb4"], timp: "Bb2" },
  Eb: { sub: "Eb2", low: ["Eb3", "Bb3", "Eb4"], horn: "G4", pad: ["Eb3", "Bb3", "G4", "Bb4", "Eb5"], harp: ["Eb3", "Bb3", "Eb4", "G4", "Bb4", "Eb5"], timp: "Eb3" },
};

// Two bars a chord.
const PROGRESSIONS = {
  main: ["Cm", "Ab", "Fm", "G"],
  turn: ["Cm", "Ab", "Db", "G7"], // the second half of a drop
  intro: ["Cm", "Cm", "Ab", "G"],
  build: ["Ab", "Bb", "G", "G7"],
  breakdown: ["Ab", "Bb", "Cm", "Eb", "Ab", "Bb", "Db", "G7"],
  ending: ["Db", "G7", "Cm", "Cm"],
};
function chordNameAt(section) {
  const sb = section.bar;
  const i = Math.floor(sb / 2);
  if (section.type === "intro") return PROGRESSIONS.intro[i % 4];
  if (section.type === "build") return PROGRESSIONS.build[i % 4];
  if (section.type === "breakdown") return PROGRESSIONS.breakdown[i % 8];
  if (section.type === "drop") return (sb >= 8 ? PROGRESSIONS.turn : PROGRESSIONS.main)[i % 4];
  if (section.type === "outro" && sb >= 8) return PROGRESSIONS.ending[(i - 4) % 4];
  return PROGRESSIONS.main[i % 4]; // verses, the march, the start of the outro
}

// ── The fanfare ──────────────────────────────────────────────
// Two bars for each chord, one note per 16th ("-" holds, "." is silence).
// Three stabs in 3 + 3 + 2, a long note that swells, and an answer.
// The trumpets play it as written, the horns an octave below, and the
// trombones play the chord in the same rhythm.
const HOOK = {
  Cm: "C5 . . C5 . . C5 . Eb5 - - - D5 - C5 - | G4 - - - - - - - - - . . G4 . Bb4 .",
  Ab: "C5 . . C5 . . C5 . Eb5 - - - F5 - Eb5 - | C5 - - - - - - - - - . . C5 . D5 .",
  Fm: "F5 . . F5 . . F5 . Ab5 - - - G5 - F5 - | Eb5 - - - D5 - - - C5 - - - Ab4 - - -",
  G: "G4 . . B4 . . D5 . G5 - - - - - - - | F5 - Eb5 - D5 - B4 - G4 - - - . . . .",
  // The turn: up through D flat, then the flat ninth (A flat) leaning on G
  Db: "F5 . . F5 . . F5 . Ab5 - - - F5 - Db5 - | Ab4 - - - Db5 - - - F5 - - - Ab5 - - -",
  G7: "G5 . . G5 . . G5 . Ab5 - - - G5 - F5 - | D5 - - - B4 - - - G4 - - - - - - -",
};
// A second trumpet part above it, for the final drop (mostly a third higher)
const HOOK_HIGH = {
  Cm: "Eb5 . . Eb5 . . Eb5 . G5 - - - F5 - Eb5 - | C5 - - - - - - - - - . . Bb4 . D5 .",
  Ab: "Eb5 . . Eb5 . . Eb5 . Ab5 - - - Ab5 - G5 - | Eb5 - - - - - - - - - . . Eb5 . F5 .",
  Fm: "Ab5 . . Ab5 . . Ab5 . C6 - - - Bb5 - Ab5 - | G5 - - - F5 - - - Eb5 - - - C5 - - -",
  G: "B4 . . D5 . . G5 . B5 - - - - - - - | Ab5 - G5 - F5 - D5 - B4 - - - . . . .",
  Db: "Ab5 . . Ab5 . . Ab5 . C6 - - - Ab5 - F5 - | Db5 - - - F5 - - - Ab5 - - - C6 - - -",
  G7: "B5 . . B5 . . B5 . C6 - - - B5 - Ab5 - | F5 - - - D5 - - - B4 - - - - - - -",
};
// The horns' answer, in the bar where the fanfare holds its long note
// (drop 2 and the final drop). It moves against the tune: up when the
// trumpets fall, down when they climb.
const COUNTER = {
  Cm: ". . . . . . . . . . . . . . . . | . . . . C4 - Eb4 - G4 - C5 - - - . .",
  Ab: ". . . . . . . . . . . . . . . . | . . . . Ab3 - C4 - Eb4 - Ab4 - - - . .",
  Fm: ". . . . . . . . . . . . . . . . | F3 - - - Ab3 - - - C4 - - - F4 - - -",
  G: ". . . . . . . . . . . . . . . . | G3 - B3 - D4 - F4 - G4 - - - . . . .",
  Db: ". . . . . . . . . . . . . . . . | Ab4 - - - F4 - - - Db4 - - - Ab3 - - -",
  G7: ". . . . . . . . . . . . . . . . | G3 - - - B3 - - - D4 - - - G4 - - -",
};

// ── The flute ────────────────────────────────────────────────
// The verse hook: eight bars over one turn of the chords. Each phrase
// leans down from a long note, then a short answer climbs back. The last
// phrase outlines G7 with its flat ninth: B, D, F, A flat.
const VERSE_FLUTE = `
  G5  -   -   -   -   -   Eb5 -   D5  -   Eb5 -   C5  -   -   -
  .   .   .   .   G4  -   C5  -   Eb5 -   D5  -   -   -   .   .
  C5  -   -   -   -   -   Eb5 -   D5  -   C5  -   Ab4 -   -   -
  .   .   .   .   Ab4 -   C5  -   Eb5 -   F5  -   -   -   .   .
  Ab5 -   -   -   -   -   G5  -   F5  -   Eb5 -   C5  -   -   -
  .   .   .   .   F5  -   Eb5 -   D5  -   C5  -   -   -   .   .
  B4  -   -   -   -   -   D5  -   F5  -   Ab5 -   G5  -   -   -
  .   .   .   .   F5  -   Eb5 -   D5  -   -   -   B4  -   -   -`;
// Verse 2: the same hook with turns in it, reaching an octave higher
const VERSE_FLUTE_2 = `
  G5  -   -   -   -   -   Eb5 -   D5  Eb5 D5  -   C5  -   -   -
  .   .   .   .   G4  -   C5  -   Eb5 -   G5  -   -   -   Eb5 -
  C6  -   -   -   -   -   Ab5 -   G5  -   Ab5 -   Eb5 -   -   -
  .   .   .   .   Ab4 -   C5  -   Eb5 -   F5  -   -   -   G5  -
  Ab5 -   -   -   -   -   G5  -   F5  G5  F5  -   Eb5 -   C5  -
  .   .   .   .   F5  -   Eb5 -   D5  -   C5  -   -   -   .   .
  B4  -   -   -   D5  -   F5  -   Ab5 -   -   -   G5  -   -   -
  .   .   .   .   F5  -   Eb5 -   D5  -   B4  -   G4  -   -   -`;
// The intro: the hook's first two phrases, with room around them, then
// G7 climbing note by note into the verse
const INTRO_FLUTE = `
  .   .   .   .   .   .   .   .   .   .   .   .   .   .   .   .
  .   .   .   .   .   .   .   .   .   .   .   .   .   .   .   .
  G5  -   -   -   -   -   Eb5 -   D5  -   Eb5 -   C5  -   -   -
  .   .   .   .   .   .   .   .   .   .   .   .   .   .   .   .
  C5  -   -   -   -   -   Eb5 -   D5  -   C5  -   Ab4 -   -   -
  .   .   .   .   .   .   .   .   .   .   .   .   .   .   .   .
  G4  -   -   -   B4  -   -   -   D5  -   -   -   F5  -   -   -
  Ab5 -   -   -   -   -   -   -   G5  -   -   -   -   -   .   .`;
// The breakdown: the fanfare's shape (up a third, up a step, back down),
// slowed to half notes and carried up through the climbing chords
const BREAK_FLUTE = `
  C5  -   -   -   -   -   -   -   Eb5 -   -   -   -   -   -   -
  F5  -   -   -   Eb5 -   -   -   C5  -   -   -   -   -   .   .
  D5  -   -   -   -   -   -   -   F5  -   -   -   -   -   -   -
  G5  -   -   -   F5  -   -   -   D5  -   -   -   -   -   .   .
  Eb5 -   -   -   -   -   -   -   G5  -   -   -   -   -   -   -
  C6  -   -   -   -   -   -   -   Bb5 -   -   -   G5  -   -   -
  Bb5 -   -   -   -   -   -   -   G5  -   -   -   Eb5 -   -   -
  F5  -   -   -   -   -   G5  -   -   -   -   -   .   .   .   .
  Ab5 -   -   -   -   -   -   -   G5  -   -   -   Eb5 -   -   -
  C5  -   -   -   -   -   Eb5 -   -   -   -   -   -   -   .   .
  Bb5 -   -   -   -   -   -   -   Ab5 -   -   -   F5  -   -   -
  D5  -   -   -   -   -   F5  -   -   -   -   -   -   -   .   .
  Db6 -   -   -   -   -   -   -   C6  -   -   -   Ab5 -   -   -
  F5  -   -   -   -   -   Ab5 -   -   -   -   -   Db5 -   -   -
  D5  -   -   -   -   -   -   -   B4  -   -   -   D5  -   -   -
  G5  -   -   -   -   -   -   -   -   -   -   -   .   .   .   .`;
// The last cadence: over D flat and G7 the flute comes down to rest on C
const OUTRO_FLUTE = `
  Ab5 -   -   -   -   -   -   -   F5  -   -   -   -   -   -   -
  Db5 -   -   -   -   -   -   -   -   -   -   -   .   .   .   .
  D5  -   -   -   -   -   -   -   F5  -   -   -   -   -   -   -
  Ab5 -   -   -   -   -   -   -   G5  -   -   -   -   -   -   -
  Eb5 -   -   -   -   -   -   -   D5  -   -   -   -   -   -   -
  C5  -   -   -   -   -   -   -   -   -   -   -   -   -   -   -
  -   -   -   -   -   -   -   -   .   .   .   .   .   .   .   .
  .   .   .   .   .   .   .   .   .   .   .   .   .   .   .   .`;

// ── The 808 ──────────────────────────────────────────────────
// Two bars for each chord, one note per 16th: "-" holds, "." is silence,
// and ">" slides the sounding note to a new pitch without striking it again.
// Each line ends with a slide that answers the brass: up when the fanfare
// has just stabbed, down or back home under its long note.
const SUB = {
  verse: {
    Cm: ["C2 - - - - - - - - - - - . . . .", "C2 - - - - - . . . . G1 - - - >C2 -"],
    Ab: ["Ab1 - - - - - - - - - - - . . . .", "Ab1 - - - - - . . . . Eb2 - - - >Ab1 -"],
    Fm: ["F1 - - - - - - - - - - - . . . .", "F1 - - - - - . . . . Ab1 - - - >F1 -"],
    G: ["G1 - - - - - - - - - - - . . . .", "G1 - - - - - . . . . D2 - >B1 - >G1 -"],
  },
  drop: {
    Cm: ["C2 - - - - - - . . . C2 - - - >Eb2 -", "C2 - - - - - - - . . G1 - >Bb1 - >C2 -"],
    Ab: ["Ab1 - - - - - - . . . Ab1 - - - >C2 -", "Ab1 - - - - - - - . . Eb2 - >C2 - >Ab1 -"],
    Fm: ["F1 - - - - - - . . . F1 - - - >Ab1 -", "F1 - - - - - - - . . C2 - >Ab1 - >F1 -"],
    G: ["G1 - - - - - - . . . G1 - - - >B1 -", "G1 - - - - - - - . . D2 - >B1 - >G1 -"],
    Db: ["Db2 - - - - - - . . . Db2 - - - >F2 -", "Db2 - - - - - - - . . Ab1 - >Db2 - >Ab1 -"],
    G7: ["G1 - - - - - - . . . G1 - - - >B1 -", "G1 - - - - - - - >D2 - - - G1 - . ."],
  },
  // Drops 2 and 3: an extra note before the clap
  busy: {
    Cm: ["C2 - - - - - . C2 - . C2 - - - >Eb2 -", "C2 - - - - - - - . . G1 - >Bb1 - >C2 -"],
    Ab: ["Ab1 - - - - - . Ab1 - . Ab1 - - - >C2 -", "Ab1 - - - - - - - . . Eb2 - >C2 - >Ab1 -"],
    Fm: ["F1 - - - - - . F1 - . F1 - - - >Ab1 -", "F1 - - - - - - - . . C2 - >Ab1 - >F1 -"],
    G: ["G1 - - - - - . G1 - . G1 - - - >B1 -", "G1 - - - - - - - . . D2 - >B1 - >G1 -"],
    Db: ["Db2 - - - - - . Db2 - . Db2 - - - >F2 -", "Db2 - - - - - - - . . Ab1 - >Db2 - >Ab1 -"],
    G7: ["G1 - - - - - . G1 - . G1 - - - >B1 -", "G1 - - - - - - - >D2 - - - G1 - . ."],
  },
};

// ── Drums ────────────────────────────────────────────────────
// Half-time: the clap is on beat three of every bar (16th number 8).
const KICK = {
  verse: ["x... .... .... ....", "x... .... ..x. ...."],
  drop: {
    1: ["x... .... ..x. ....", "x... .... ..x. ....", "x... .... ..x. ....", "x... .... ..x. ..x."],
    2: ["x... ...x ..x. ....", "x... .... ..x. ....", "x... ...x ..x. ....", "x... .... ..x. ..x."],
    3: ["x... ...x ..x. ....", "x... .... ..x. ..x.", "x... ...x ..x. ....", "x... ..x. ..x. ..x."],
  },
};
// Hats: x = hit, o = soft, r = two quick hits, t = three hits across two
// 16ths (a triplet), T = three inside one 16th, O = open hat
const HATS = {
  verse: ["x.x. x.x. x.x. x.x.", "x.x. x.x. x.x. x.rr", "x.x. x.x. x.x. x.x.", "x.x. x.t. x.x. T.x."],
  drop: ["x.x. x.x. x.xx x.x.", "x.x. xrx. x.x. t.x.", "x.x. x.x. x.xx x.O.", "x.x. x.t. x.x. rrrr"],
};
// The march: a snare drum cadence, accented on the beats
const MARCH = "x.xx x.xx x.xx xxxx";

// ── Automation ───────────────────────────────────────────────
// [bar, value] points; the conductor reads these on every 16th note.
// Repeating a bar makes an instant jump.

// The 808's lowpass: round in the verses, opened up in the drops so its
// overtones carry on small speakers
const SUB_CUTOFF = automation(
  [
    [0, 320], [8, 420], [32, 420], [32, 700], [48, 700], [48, 420], [64, 300], [80, 380],
    [88, 380], [88, 760], [104, 760], [104, 380], [112, 380], [112, 820], [128, 820],
    [128, 420], [144, 280],
  ],
  { exponential: true },
);

// The brass lowpass: distant in the intro, brighter with each drop
const BRASS_CUTOFF = automation(
  [
    [0, 1500], [24, 1700], [32, 2200], [32, 2700], [48, 2700], [48, 1700], [80, 1900],
    [88, 2400], [88, 3000], [104, 3000], [104, 1900], [110, 2400], [112, 2600], [112, 3500],
    [128, 3500], [136, 2400], [144, 1700],
  ],
  { exponential: true },
);

// How much of the flute goes to the echo: most where it has the room to itself
const FLUTE_ECHO = automation([
  [0, 0.3], [8, 0.3], [8, 0.16], [64, 0.16], [64, 0.34], [80, 0.34], [80, 0.2], [128, 0.2], [136, 0.4],
]);

// Thins the whole mix at the top of each build, so the drop lands harder
const MIX_HIGHPASS = automation(
  [
    [30, 20], [31.75, 240], [32, 20], [86, 20], [87.75, 280], [88, 20],
    [110, 20], [111.75, 280], [112, 20],
  ],
  { exponential: true },
);

// The whole mix's level (a little under full, for headroom), and a fade
// under the last chord
const FADE_OUT = automation([[141, 0.88], [144, 0.3]], { exponential: true });

// ── Little helpers ───────────────────────────────────────────
const pick = (patterns, bar) => patterns[bar % patterns.length];
const shift = (note, semitones) => Tone.Frequency(note).transpose(semitones).toNote();
const cleaned = new Map();
const grid = (pattern) => {
  if (!cleaned.has(pattern)) cleaned.set(pattern, pattern.replace(/[\s|]/g, ""));
  return cleaned.get(pattern);
};

// A small deterministic "random" number from 0 to 1 for (bar, step, salt), so
// the same bar always plays the same way.
function hash(bar, step, salt = 0) {
  let h = Math.imul(bar + 1, 73856093) ^ Math.imul(step + 1, 19349663) ^ Math.imul(salt + 1, 83492791);
  h = Math.imul(h ^ (h >>> 15), 2246822519);
  h = Math.imul(h ^ (h >>> 13), 3266489917);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
// A player's feel: up to `ms` milliseconds behind the beat, by an amount
// that differs from note to note but is the same on every playback.
const late = (ms, bar, step, salt) => (ms / 1000) * hash(bar, step, salt);

// Reads the 808 lines: the note that starts on this 16th of a two-bar line,
// as { note, length, slides: [{ at, note }] } (lengths and `at` in 16ths).
const subLines = new Map();
function subAt(bars, index) {
  if (!subLines.has(bars)) {
    const events = [];
    let last = null;
    bars
      .join(" ")
      .trim()
      .split(/\s+/)
      .forEach((token, i) => {
        if (token === "-") {
          if (last) last.length++;
        } else if (token === ".") {
          last = null;
        } else if (token[0] === ">") {
          if (last) {
            last.slides.push({ at: i - last.start, note: token.slice(1) });
            last.length++;
          }
        } else {
          events[i] = last = { note: token, start: i, length: 1, slides: [] };
        }
      });
    subLines.set(bars, events);
  }
  return subLines.get(bars)[index];
}

// The recordings the song plays; the player loads them before it starts.
export const load = () =>
  Promise.all(
    ["trumpet", "horn", "trombone", "flute", "harp", "strings", "timpani", "orchestral-percussion"].map(loadSamples),
  );

export function createSong() {
  const { add, dispose } = collector();

  // ── Mixing ──────────────────────────────────────────────────
  //   kick, clap, hats, orchestral drums ─→ drumBus ──┐
  //   808 ─→ subDuck (ducks hard under the kick) ─────┤
  //   brass, strings, harp ─→ musicDuck (less) ───────┼→ out ─→ mixHighpass ─→ speakers
  //   flute, gong, cymbals, riser, reverb, echo ──────┘
  const mixHighpass = add(new Tone.Filter({ type: "highpass", frequency: 20, rolloff: -12 }).toDestination());
  const out = add(new Tone.Gain(1).connect(mixHighpass));

  // One hall and one echo, fed by send gains.
  const reverbIn = add(new Tone.Filter(200, "highpass"));
  const reverb = add(new Tone.Reverb({ decay: 3.6, preDelay: 0.03, wet: 1 }));
  reverbIn.chain(reverb, add(new Tone.Filter({ type: "lowpass", frequency: 6000, rolloff: -12 })), out);
  const verbSend = (amount) => add(new Tone.Gain(amount).connect(reverbIn));

  const echoIn = add(new Tone.Filter(300, "highpass"));
  const echo = add(new Tone.FeedbackDelay({ delayTime: "8n.", feedback: 0.32, wet: 1 }));
  const echoTone = add(new Tone.Filter({ type: "lowpass", frequency: 3200, rolloff: -12 }));
  echoIn.chain(echo, echoTone, out);
  echoTone.connect(verbSend(0.25));
  const echoSend = (amount) => add(new Tone.Gain(amount).connect(echoIn));

  const drumBus = add(new Tone.Gain(1).connect(out));
  const subDuck = add(new Tone.Gain(1).connect(out));
  const musicDuck = add(new Tone.Gain(1).connect(out));

  // Sidechain: dips just before the kick and eases back.
  function duck(gain, time, depth, recover) {
    gain.cancelAndHoldAtTime(Math.max(0, time - 0.01));
    gain.linearRampToValueAtTime(depth, time);
    gain.linearRampToValueAtTime(depth, time + 0.035);
    gain.linearRampToValueAtTime(1, time + recover);
  }

  // ── Drum machine ────────────────────────────────────────────
  // Kick: short and hard, tuned to C. The 808 supplies the long low note.
  const kickSynth = add(
    new Tone.MembraneSynth({
      pitchDecay: 0.04,
      octaves: 5.5,
      envelope: { attack: 0.001, decay: 0.3, sustain: 0, release: 0.05 },
      volume: VOLUME.kick,
    }).connect(drumBus),
  );
  function kick(time, velocity = 1) {
    kickSynth.triggerAttackRelease("C2", 0.24, time, velocity);
    duck(subDuck.gain, time, 0.3, 0.15);
    duck(musicDuck.gain, time, 0.55, 0.22);
  }

  // Clap and snare together, on beat three: three bursts of noise with a
  // tail, a band of snare noise and a short tuned thump, into the hall.
  const backbeatOut = add(new Tone.Filter({ type: "lowpass", frequency: 5200, rolloff: -24 }).connect(drumBus));
  backbeatOut.connect(verbSend(0.3));
  const clapTone = add(new Tone.Filter({ type: "bandpass", frequency: 1250, Q: 0.8 }).connect(backbeatOut));
  const clapBurst = add(
    new Tone.NoiseSynth({
      noise: { type: "white" },
      envelope: { attack: 0.001, decay: 0.012, sustain: 0, release: 0.02 },
      volume: VOLUME.clap - 2,
    }).connect(clapTone),
  );
  const clapTail = add(
    new Tone.NoiseSynth({
      noise: { type: "pink" },
      envelope: { attack: 0.002, decay: 0.2, sustain: 0, release: 0.04 },
      volume: VOLUME.clap,
    }).connect(clapTone),
  );
  const snareNoise = add(
    new Tone.NoiseSynth({
      noise: { type: "white" },
      envelope: { attack: 0.001, decay: 0.17, sustain: 0, release: 0.03 },
      volume: VOLUME.snare,
    }),
  );
  snareNoise.chain(add(new Tone.Filter(350, "highpass")), backbeatOut);
  const snareBody = add(
    new Tone.MembraneSynth({
      pitchDecay: 0.015,
      octaves: 2,
      envelope: { attack: 0.001, decay: 0.13, sustain: 0, release: 0.03 },
      volume: VOLUME.snare + 3,
    }).connect(drumBus),
  );
  function backbeat(time, velocity = 1, withSnare = true) {
    for (let i = 0; i < 3; i++) clapBurst.triggerAttack(time + i * 0.011, velocity * (0.6 + i * 0.15));
    clapTail.triggerAttack(time + 0.022, velocity);
    if (withSnare) {
      snareNoise.triggerAttack(time, velocity);
      snareBody.triggerAttackRelease("G3", 0.1, time, velocity);
    }
  }

  // Hats: short noise, kept soft and with the sizzle taken off. An open hat
  // is the same sound left to ring.
  const hatTone = add(new Tone.Filter({ type: "lowpass", frequency: 9500, rolloff: -12 }));
  hatTone.chain(add(new Tone.Panner(0.15)), drumBus);
  const hatFilter = add(new Tone.Filter(7000, "highpass").connect(hatTone));
  const hatSynth = add(
    new Tone.NoiseSynth({
      noise: { type: "white" },
      envelope: { attack: 0.001, decay: 0.03, sustain: 0, release: 0.02 },
      volume: VOLUME.hats,
    }).connect(hatFilter),
  );
  const openHatSynth = add(
    new Tone.NoiseSynth({
      noise: { type: "white" },
      envelope: { attack: 0.002, decay: 0.2, sustain: 0, release: 0.04 },
      volume: VOLUME.hats - 2,
    }).connect(hatFilter),
  );
  const hat = (time, velocity) => hatSynth.triggerAttack(time, velocity);
  // One 16th of a hat grid (see HATS). Rolls rise through their hits.
  function hats(time, bar, step, pattern, level = 1) {
    const symbol = grid(pattern)[step];
    const velocity = level * (step % 4 === 0 ? 1 : 0.78) * (0.8 + 0.2 * hash(bar, step, 1));
    if (symbol === "x") hat(time, velocity);
    else if (symbol === "o") hat(time, velocity * 0.5);
    else if (symbol === "O") openHatSynth.triggerAttack(time, velocity);
    else if (symbol === "r") for (let i = 0; i < 2; i++) hat(time + i * steps(0.5), velocity * (0.6 + 0.3 * i));
    else if (symbol === "t") for (let i = 0; i < 3; i++) hat(time + i * steps(2 / 3), velocity * (0.55 + 0.2 * i));
    else if (symbol === "T") for (let i = 0; i < 3; i++) hat(time + i * steps(1 / 3), velocity * (0.5 + 0.2 * i));
  }

  // ── The 808: a sine with a little drive, so it's heard on small speakers ──
  // Each new note starts a few semitones sharp and drops at once (the knock
  // of an 808). A slide moves the pitch of the note that's already sounding.
  const subFilter = add(new Tone.Filter({ type: "lowpass", frequency: 420, rolloff: -24, Q: 0.5 }));
  // The drive evens out whatever goes into it, so the 808's level is set after it.
  const sub = add(
    new Tone.Synth({
      oscillator: { type: "sine" },
      envelope: { attack: 0.005, decay: 0.9, sustain: 0.75, release: 0.14 },
      volume: -9, // how hard it hits the drive
    }),
  );
  const subLevel = add(new Tone.Volume({ volume: VOLUME.sub }));
  sub.chain(add(new Tone.Distortion({ distortion: 0.14, oversample: "4x" })), subFilter, subLevel, subDuck);
  function bass808(event, time, velocity = 1) {
    const knock = sub.detune;
    knock.cancelScheduledValues(time);
    knock.setValueAtTime(600, time);
    knock.setTargetAtTime(0, time, 0.016);
    sub.triggerAttackRelease(event.note, Math.max(0.08, steps(event.length) - 0.03), time, velocity);
    for (const slide of event.slides) {
      sub.frequency.exponentialRampTo(Tone.Frequency(slide.note).toFrequency(), 0.085, time + steps(slide.at));
    }
  }
  const longSub = (note, time, length, velocity) => bass808({ note, length, slides: [] }, time, velocity);

  // ── Brass (recordings) ──────────────────────────────────────
  // Trumpets a little right, horns left, trombones in the middle. They share
  // a lowpass (BRASS_CUTOFF) and a gain that makes the long notes swell.
  const brassTone = add(new Tone.Filter({ type: "lowpass", frequency: 2200, rolloff: -12 }));
  const brassSwell = add(new Tone.Gain(1).connect(musicDuck));
  brassTone.connect(brassSwell);
  brassSwell.connect(verbSend(0.3));
  const trumpets = add(sampler("trumpet", { attack: 0.005, release: 0.16, volume: VOLUME.trumpet }));
  const horns = add(sampler("horn", { attack: 0.02, release: 0.3, volume: VOLUME.horn }));
  const trombones = add(sampler("trombone", { attack: 0.02, release: 0.3, volume: VOLUME.trombones }));
  trumpets.chain(add(new Tone.Panner(0.28)), brassTone);
  horns.chain(add(new Tone.Panner(-0.3)), brassTone);
  trombones.chain(add(new Tone.Panner(0.05)), brassTone);

  // A long note starts held back and grows, the way a section leans into it.
  function swellBrass(time, length, from = 0.6) {
    const g = brassSwell.gain;
    g.cancelAndHoldAtTime(time);
    g.linearRampToValueAtTime(from, time + 0.02);
    g.linearRampToValueAtTime(1, time + length * 0.85);
  }

  // The fanfare for one 16th: trumpets on the tune, horns an octave under,
  // trombones on the chord. Options add the second trumpet part and the
  // horns' answer, or move the whole thing down (the march).
  function fanfare(time, bar, step, section, name, { level = 1, thirds = false, counter = false, trumpet = true, drop = 0 } = {}) {
    const index = (section.bar % 2) * 16 + step;
    const chord = CHORDS[name];
    const n = lineAt(HOOK[name], index);
    if (n) {
      const length = n.length === 1 ? steps(1.15) : steps(n.length) * 0.92;
      const velocity = level * (n.length >= 4 ? 0.86 : 0.95) * (0.92 + 0.08 * hash(bar, step, 21));
      if (trumpet) trumpets.triggerAttackRelease(n.note, length, time + late(6, bar, step, 22), velocity);
      horns.triggerAttackRelease(shift(n.note, -12), length, time + late(9, bar, step, 23), velocity);
      if (drop) trombones.triggerAttackRelease(shift(n.note, drop), length, time + late(8, bar, step, 24), velocity);
      else trombones.triggerAttackRelease(chord.low, length, time + late(8, bar, step, 24), velocity * 0.95);
      if (n.length >= 8) swellBrass(time, steps(n.length));
    }
    if (thirds) {
      const high = lineAt(HOOK_HIGH[name], index);
      if (high) {
        const length = high.length === 1 ? steps(1.15) : steps(high.length) * 0.92;
        trumpets.triggerAttackRelease(high.note, length, time + late(7, bar, step, 25), level * 0.7);
      }
    }
    if (counter) {
      const answer = lineAt(COUNTER[name], index);
      if (answer) horns.triggerAttackRelease(answer.note, steps(answer.length) * 0.95, time + late(10, bar, step, 26), level * 0.8);
    }
  }

  // ── Flute (a recording), with the echo behind it ────────────
  const fluteOut = add(new Tone.Filter({ type: "lowpass", frequency: 5200, rolloff: -12 }).connect(out));
  fluteOut.connect(verbSend(0.32));
  const fluteEcho = echoSend(0.16);
  fluteOut.connect(fluteEcho);
  const flute = add(sampler("flute", { attack: 0.025, release: 0.22, volume: VOLUME.flute }));
  flute.chain(add(new Tone.Filter(220, "highpass")), add(new Tone.Panner(-0.08)), fluteOut);
  function fluteLine(time, line, index, bar, level = 1) {
    const n = lineAt(line, index);
    if (!n) return;
    const velocity = level * (0.8 + 0.2 * hash(bar, index, 32));
    flute.triggerAttackRelease(n.note, Math.max(0.09, steps(n.length) - 0.03), time + late(14, bar, index, 31), velocity);
  }

  // ── Harp (a recording) ──────────────────────────────────────
  const harpOut = add(new Tone.Filter({ type: "lowpass", frequency: 4500, rolloff: -12 }));
  harpOut.chain(add(new Tone.Panner(-0.22)), musicDuck);
  harpOut.connect(verbSend(0.3));
  harpOut.connect(echoSend(0.1));
  const harp = add(sampler("harp", { volume: VOLUME.harp }).connect(harpOut));
  const pluck = (note, time, bar, step, velocity) =>
    harp.triggerAttackRelease(note, steps(8), time + late(8, bar, step, 41), velocity * (0.8 + 0.2 * hash(bar, step, 42)));
  // The verse figure: the fanfare's 3 + 3 + 2 twice a bar, up the chord in
  // its first bar and back down in its second
  const HARP_STEPS = [0, 3, 6, 8, 11, 14];
  function harpFigure(time, bar, step, sb, chord, level) {
    const i = HARP_STEPS.indexOf(step);
    if (i >= 0) pluck(chord.harp[sb % 2 ? 5 - i : i], time, bar, step, level * (i % 3 === 0 ? 0.75 : 0.6));
  }
  // The breakdown: rolling 8ths
  const HARP_ROLL = [[0, 1, 2, 3, 4, 5, 4, 3], [2, 3, 4, 5, 4, 3, 2, 1]];
  function harpRoll(time, bar, step, sb, chord, level) {
    if (step % 2 === 0) pluck(chord.harp[HARP_ROLL[sb % 2][step / 2]], time, bar, step, level * (step % 8 === 0 ? 0.7 : 0.55));
  }

  // ── Strings (a recorded section) ────────────────────────────
  const stringsOut = add(new Tone.Filter({ type: "lowpass", frequency: 4200, rolloff: -12 }).connect(musicDuck));
  stringsOut.connect(verbSend(0.4));
  const strings = add(sampler("strings", { attack: 0.45, release: 1.4, volume: VOLUME.strings }).connect(stringsOut));
  const pad = (time, notes, length, velocity) => strings.triggerAttackRelease(notes, length, time, velocity);

  // ── Orchestral percussion (recordings) ──────────────────────
  const timpaniOut = add(new Tone.Filter({ type: "lowpass", frequency: 3000, rolloff: -12 }).connect(drumBus));
  timpaniOut.connect(verbSend(0.25));
  const timpani = add(sampler("timpani", { volume: VOLUME.timpani }).connect(timpaniOut));
  const timp = (note, time, bar, step, velocity) =>
    timpani.triggerAttackRelease(note, steps(12), time + late(4, bar, step, 51), velocity);

  const bassDrum = add(kit("orchestral-percussion", { volume: VOLUME.bassDrum }));
  bassDrum.chain(add(new Tone.Filter({ type: "lowpass", frequency: 2200, rolloff: -12 })), drumBus);
  const boom = (time, velocity) => bassDrum.play("bassDrum", time + 0.003, velocity);

  const gongKit = add(kit("orchestral-percussion", { volume: VOLUME.gong }));
  const gongOut = add(new Tone.Filter({ type: "lowpass", frequency: 4500, rolloff: -12 }).connect(out));
  gongKit.chain(add(new Tone.Filter(50, "highpass")), gongOut);
  gongOut.connect(verbSend(0.4));
  const gong = (time, velocity) => gongKit.play("gong", time, velocity);

  const cymbals = add(kit("orchestral-percussion", { volume: VOLUME.cymbals }));
  const cymbalsOut = add(new Tone.Filter({ type: "lowpass", frequency: 6000, rolloff: -24, Q: 0 }).connect(out));
  cymbals.chain(add(new Tone.Filter(300, "highpass")), cymbalsOut);
  cymbalsOut.connect(verbSend(0.4));
  const crash = (time, velocity) => cymbals.play("cymbals", time, velocity);

  // The snare drum, for rolls and the march
  const rollKit = add(kit("orchestral-percussion", { volume: VOLUME.roll }));
  const rollOut = add(new Tone.Filter({ type: "lowpass", frequency: 5500, rolloff: -12 }).connect(drumBus));
  rollKit.chain(add(new Tone.Filter(150, "highpass")), rollOut);
  rollOut.connect(verbSend(0.22));
  const roll = (time, bar, step, velocity) => rollKit.play("snare", time + late(5, bar, step, 61), velocity);
  // A roll that speeds up: `every` 16ths between strokes (0.5 = two a 16th)
  function rollAt(time, bar, step, every, velocity) {
    if (every >= 1) {
      if (step % every === 0) roll(time, bar, step, velocity * (step % 4 === 0 ? 1 : 0.8));
    } else {
      roll(time, bar, step, velocity);
      roll(time + steps(0.5), bar, step + 16, velocity * 0.85);
    }
  }

  // ── Riser: noise through a rising bandpass ──────────────────
  // It runs all the time, silently; its gain decides when you hear it.
  const riserFilter = add(new Tone.Filter({ type: "bandpass", frequency: 350, Q: 1.2 }));
  const riserGain = add(new Tone.Gain(0).connect(out));
  riserGain.connect(verbSend(0.4));
  const riserNoise = add(new Tone.Noise({ type: "white", volume: VOLUME.riser }));
  riserNoise.chain(riserFilter, add(new Tone.Filter({ type: "lowpass", frequency: 4500, rolloff: -12 })), riserGain);
  riserNoise.start();
  // A one-off swell into a new section
  function swell(time, length, top = 1) {
    const g = riserGain.gain;
    g.cancelAndHoldAtTime(time);
    g.linearRampToValueAtTime(0.02, time + 0.02);
    g.linearRampToValueAtTime(top, time + length);
    g.linearRampToValueAtTime(0, time + length + 0.1);
    const f = riserFilter.frequency;
    f.cancelAndHoldAtTime(time);
    f.exponentialRampToValueAtTime(350, time + 0.02);
    f.exponentialRampToValueAtTime(3000, time + length);
  }
  // The long riser of a build: louder and higher with `progress` (0 → 1)
  function rise(time, progress) {
    riserGain.gain.rampTo(0.04 + 0.96 * progress ** 1.6, steps(1), time);
    riserFilter.frequency.rampTo(300 * 2 ** (progress * 3.4), steps(1), time);
  }
  const riserOff = (time) => riserGain.gain.rampTo(0, 0.06, time);

  // ── Sections ────────────────────────────────────────────────
  // Each gets { time, bar, step, section, progress }: section.bar counts
  // from the start of the section, progress goes 0 → 1 across it.
  const isLastBar = (section) => section.bar === section.bars - 1;
  const RISING = ["G4", "B4", "D5", "F5"]; // the trumpets climb G7 at the top of a build

  function intro({ time, bar, step, section }) {
    const sb = section.bar;
    const chord = CHORDS[chordNameAt(section)];
    if (sb === 0 && step === 0) {
      gong(time, 0.8);
      boom(time, 0.9);
    }
    // Low strings and a timpani stroke on each chord, with two soft strokes leading in
    if (step === 0 && sb % 2 === 0) {
      pad(time, [shift(chord.pad[0], -12), ...chord.pad.slice(0, 3)], steps(34), 0.62);
      timp(chord.timp, time, bar, step, sb === 0 ? 0.8 : 0.55);
    }
    if (sb % 2 === 1 && sb < 6 && (step === 12 || step === 14)) timp("G2", time, bar, step, 0.32 + (step - 12) * 0.06);
    fluteLine(time, INTRO_FLUTE, sb * 16 + step, bar, 0.9);
    // The last two bars: the low brass swells on G, the timpani rolls
    if (sb === 6 && step === 0) {
      trombones.triggerAttackRelease(chord.low, steps(30), time + late(8, bar, step, 24), 0.7);
      horns.triggerAttackRelease(chord.horn, steps(30), time + late(9, bar, step, 23), 0.7);
      swellBrass(time, steps(32), 0.22);
    }
    if (sb === 7) {
      if (step === 0) swell(time, steps(16), 0.8);
      timp("G2", time, bar, step, 0.22 + 0.5 * (step / 15));
    }
  }

  // Verse and Verse 2 (second: the ornamented hook, harp from the start,
  // a snare under the clap and strings in the second half)
  function verse({ time, bar, step, section }) {
    const sb = section.bar;
    const second = Boolean(section.second);
    const name = chordNameAt(section);
    const chord = CHORDS[name];
    const last = isLastBar(section);

    if (step === 0 && sb % 8 === 0) {
      crash(time, sb === 0 ? 0.55 : 0.35);
      if (sb > 0) boom(time, 0.6);
    }
    if (hit(pick(KICK.verse, sb), step)) kick(time, 0.95);
    if (step === 8) backbeat(time, 0.8, second);
    if (!(last && step >= 8)) hats(time, bar, step, pick(HATS.verse, sb), second ? 0.9 : 0.75);

    const event = subAt(SUB.verse[name], (sb % 2) * 16 + step);
    if (event) bass808(event, time, 0.72);

    fluteLine(time, second ? VERSE_FLUTE_2 : VERSE_FLUTE, (sb % 8) * 16 + step, bar);
    if (second || sb >= 8) harpFigure(time, bar, step, sb, chord, second ? 1 : 0.9);
    if (second && sb >= 8 && step === 0 && sb % 2 === 0) pad(time, chord.pad, steps(33), 0.5);

    // Into the build: a swell, and the timpani getting louder
    if (last) {
      if (step === 0) swell(time, steps(16), 0.7);
      if (step >= 8 && step % 2 === 0) timp("G2", time, bar, step, 0.4 + (step - 8) * 0.07);
    }
  }

  function build({ time, bar, step, section, progress }) {
    const sb = section.bar;
    const chord = CHORDS[chordNameAt(section)];

    // The breath before the drop: the last beat is silent.
    if (isLastBar(section) && step >= 12) {
      if (step === 12) riserOff(time);
      return;
    }
    rise(time, progress);

    // Low brass chords that swell, two bars each, louder every time
    if (step === 0 && sb % 2 === 0) {
      const length = steps(sb === 6 ? 27 : 31);
      trombones.triggerAttackRelease(chord.low, length, time + late(8, bar, step, 24), 0.8);
      horns.triggerAttackRelease(chord.horn, length, time + late(9, bar, step, 23), 0.75);
      swellBrass(time, length, 0.3 + sb * 0.04);
    }
    // Second half: the trumpets climb G7 on the 3 + 3 + 2
    if (sb >= 4) {
      const note = RISING[sb - 4];
      if (step === 0 || step === 3 || step === 6) {
        trumpets.triggerAttackRelease(note, steps(1.15), time + late(6, bar, step, 22), 0.9);
      } else if (step === 8) {
        trumpets.triggerAttackRelease(note, steps(sb === 7 ? 3.5 : 6), time + late(6, bar, step, 22), 0.85);
      }
    }

    // The beat holds for four bars, then the kick and 808 leave
    if (sb < 4) {
      if (step === 0) kick(time, 0.95);
      if (step === 0 && sb % 2 === 0) longSub(chord.sub, time, 28, 0.75);
      if (step === 8) backbeat(time, 0.8);
      hats(time, bar, step, pick(HATS.verse, sb), 0.8);
    } else {
      // Claps close in: quarters, then 8ths
      const every = sb < 6 ? 4 : 2;
      if (step % every === 0) backbeat(time, 0.45 + 0.5 * progress, false);
      hat(time, 0.25 + 0.5 * progress);
    }
    // The snare drum roll doubles its speed every two bars, and the timpani follows
    rollAt(time, bar, step, [4, 4, 2, 2, 1, 1, 0.5, 0.5][sb], 0.25 + 0.7 * progress);
    const strokes = sb < 4 ? 8 : sb < 6 ? 4 : 2;
    if (step % strokes === 0) timp(chord.timp, time, bar, step, 0.4 + 0.5 * progress);
  }

  // Drop, Drop 2 and Final Drop (see `form` in info.sections)
  function drop({ time, bar, step, section }) {
    const sb = section.bar;
    const form = section.form;
    const name = chordNameAt(section);
    const chord = CHORDS[name];
    const last = isLastBar(section);
    const fill = last && step >= 12;

    // Arrivals: cymbals, the bass drum and (at the top) the gong
    if (step === 0 && sb % 8 === 0) {
      crash(time, sb === 0 ? 0.9 : 0.6);
      boom(time, sb === 0 ? 1 : 0.8);
      if (sb === 0) gong(time, form === 3 ? 0.8 : 0.55);
    }
    if (step === 0 && sb % 2 === 0) timp(chord.timp, time, bar, step, form === 3 ? 0.78 : 0.7);
    // Two timpani strokes lead into the second half
    if (sb === 7 && (step === 12 || step === 14)) timp("G2", time, bar, step, 0.55 + (step - 12) * 0.1);

    if (!fill && hit(pick(KICK.drop[form], sb), step)) kick(time);
    if (step === 8) backbeat(time, 1);
    hats(time, bar, step, pick(HATS.drop, sb), 1);

    const event = subAt((form === 1 ? SUB.drop : SUB.busy)[name], (sb % 2) * 16 + step);
    if (event) bass808(event, time);

    fanfare(time, bar, step, section, name, { level: form === 3 ? 0.92 : 1, thirds: form === 3, counter: form >= 2 });
    // The final drop: strings hold the chord with its top note doubled above
    if (form === 3 && step === 0 && sb % 2 === 0) pad(time, [...chord.pad, shift(chord.pad[4], 12)], steps(33), 0.62);

    // The last bar: a swell, then the claps and timpani tumble into what's next
    if (last) {
      if (step === 0) swell(time, steps(16), 0.7);
      if (step >= 12) {
        backbeat(time, 0.55 + (step - 12) * 0.12, false);
        timp(step < 14 ? "G2" : "C3", time, bar, step, 0.6 + (step - 12) * 0.08);
      }
    }
  }

  function breakdown({ time, bar, step, section }) {
    const sb = section.bar;
    const chord = CHORDS[chordNameAt(section)];
    const second = sb >= 8;
    if (sb === 0 && step === 0) gong(time, 0.4);
    // Strings hold each chord; in the second half the 808, the timpani and
    // a soft horn come in underneath.
    if (step === 0 && sb % 2 === 0) {
      pad(time, chord.pad, steps(33), second ? 0.68 : 0.6);
      if (second) {
        longSub(chord.sub, time, 30, 0.36);
        timp(chord.timp, time, bar, step, 0.4);
        horns.triggerAttackRelease(chord.horn, steps(30), time + late(9, bar, step, 23), 0.45);
      }
    }
    harpRoll(time, bar, step, sb, chord, second ? 1 : 0.85);
    fluteLine(time, BREAK_FLUTE, sb * 16 + step, bar, 0.85);
    if (isLastBar(section) && step === 0) swell(time, steps(16), 0.8);
  }

  // The march: no kick, no hats, no trumpets. A snare drum cadence, the bass
  // drum on one and three, and the fanfare down in the trombones and horns.
  function march({ time, bar, step, section, progress }) {
    const sb = section.bar;
    const name = chordNameAt(section);
    const chord = CHORDS[name];

    if (isLastBar(section) && step >= 12) {
      if (step === 12) riserOff(time);
      return;
    }
    if (sb === 0 && step === 0) crash(time, 0.5);
    if (step === 0 || step === 8) boom(time, step === 0 ? 0.85 : 0.6);
    if (step === 0 && sb % 2 === 0) {
      timp(chord.timp, time, bar, step, 0.75);
      longSub(chord.sub, time, 30, 0.6);
    }
    if (sb % 2 === 1 && sb < 7 && (step === 12 || step === 14)) timp("G2", time, bar, step, 0.5 + (step - 12) * 0.08);

    // The cadence grows; the last two bars are a roll, with the riser under it
    if (sb < 6) {
      if (hit(MARCH, step)) roll(time, bar, step, (step % 4 === 0 ? 1 : 0.55) * (0.45 + 0.5 * progress));
    } else {
      rollAt(time, bar, step, 0.5, 0.45 + 0.5 * progress);
      rise(time, (sb - 6 + step / 16) / 2);
    }

    // The trumpets come back for the last two bars, at pitch
    fanfare(time, bar, step, section, name, { level: 0.9, trumpet: sb >= 6, drop: -24 });
  }

  function outro({ time, bar, step, section }) {
    const sb = section.bar;
    const name = chordNameAt(section);
    const chord = CHORDS[name];
    if (sb === 0 && step === 0) {
      crash(time, 0.7);
      gong(time, 0.5);
    }

    if (sb < 8) {
      // The verse once more, thinning: the hats fade, the clap softens
      if (hit(pick(KICK.verse, sb), step)) kick(time, 0.9);
      if (step === 8) backbeat(time, sb < 4 ? 0.75 : 0.55, false);
      if (sb < 6) hats(time, bar, step, pick(HATS.verse, sb), 0.75 - sb * 0.09);
      const event = subAt(SUB.verse[name], (sb % 2) * 16 + step);
      if (event) bass808(event, time, 0.8);
      fluteLine(time, VERSE_FLUTE, sb * 16 + step, bar, 0.95);
      harpFigure(time, bar, step, sb, chord, 0.95);
      if (step === 0 && sb % 2 === 0) pad(time, chord.pad, steps(33), 0.55);
      if (sb === 7 && step === 0) swell(time, steps(16), 0.6);
    } else if (sb < 12) {
      // The last cadence, D flat then G7: the fanfare with no beat under it
      fanfare(time, bar, step, section, name, { level: 0.86 });
      if (step === 0 && sb % 2 === 0) {
        timp(chord.timp, time, bar, step, 0.75);
        boom(time, 0.6);
        pad(time, chord.pad, steps(33), 0.6);
        longSub(chord.sub, time, 30, 0.5);
      }
      fluteLine(time, OUTRO_FLUTE, (sb - 8) * 16 + step, bar, 0.9);
    } else {
      // Home: one C from everybody, left to ring. The strings bow it again
      // as the brass runs out of breath, and a timpani roll dies away.
      if (sb === 12 && step === 0) {
        trumpets.triggerAttackRelease(["C5", "G4"], steps(36), time + late(6, bar, step, 22), 0.75);
        horns.triggerAttackRelease(["C4", "G3"], steps(38), time + late(9, bar, step, 23), 0.75);
        trombones.triggerAttackRelease(["C3", "G3", "C2"], steps(40), time + late(8, bar, step, 24), 0.72);
        // So many players on one chord: the section comes in under full and fades
        brassSwell.gain.cancelAndHoldAtTime(time);
        brassSwell.gain.linearRampToValueAtTime(0.72, time + 0.02);
        brassSwell.gain.linearRampToValueAtTime(0.4, time + steps(36));
        gong(time, 0.75);
        boom(time, 0.7);
        crash(time, 0.6);
        longSub("C2", time, 54, 0.5);
      }
      if (step === 0 && sb % 2 === 0) pad(time, CHORDS.Cm.pad, steps(sb === 12 ? 34 : 30), sb === 12 ? 0.55 : 0.48);
      const k = (sb - 12) * 16 + step;
      if (k < 56) timp("C3", time, bar, step, k === 0 ? 0.62 : 0.45 * (1 - k / 58) + 0.05);
      fluteLine(time, OUTRO_FLUTE, (sb - 8) * 16 + step, bar, 0.72);
    }
  }

  const PLAY = { intro, verse, build, drop, breakdown, march, outro };

  // ── The conductor: runs on every 16th note ──────────────────
  // Each automation lane and the parameter it drives.
  const LANES = [
    [SUB_CUTOFF, subFilter.frequency],
    [BRASS_CUTOFF, brassTone.frequency],
    [FLUTE_ECHO, fluteEcho.gain],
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
