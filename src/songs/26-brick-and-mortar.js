// ─────────────────────────────────────────────────────────────
//  Brick & Mortar: a boom-bap hip-hop instrumental in D minor,
//  90 bpm, swung 16ths.
//
//  A 1990s-style beat for an MC who never showed up: city blocks and
//  a crate of dusty jazz records. The heart of it is "the record":
//  four bars of jazzy minor piano and strings (Dm9, Bbmaj9, Gm9,
//  Em7b5 → A7b9) that only plays straight through in the intro and
//  outro. Everywhere else it's chopped like on an MPC: eight pads each
//  start the record at a different point (see PADS), and every section
//  hits the pads in its own order (see SEQUENCES). A pad hit cuts off
//  whatever was playing, so the chops stutter and re-order the chords.
//  The drums, bass and horns are played "live" on top and follow
//  whatever chord the chops land on.
//
//  Form (bars):
//     0  Intro     the record through a muffled lowpass and vinyl crackle,
//                  no drums; the bass creeps in, a scratch drops the beat
//     8  Verse 1   drums and upright bass; chops 1-5-1-7, then a new beat
//                  and a stuttering Em–A turnaround at bar 16
//    24  Hook      filtered horn stabs over Bb–Gm–Dm–A; the piano lick
//                  steps aside for them
//    32  Verse 2   the chops re-ordered in half bars, new beats, vocal chops
//    48  Hook 2    the horns again, then the record spins back...
//    56  Bridge    ...into bass (walking) and drums alone; the strings
//                  come back at bar 60
//    64  Hook 3    the last hook, fuller horn voicings
//    72  Outro     the record filters down to nothing, the drums fade,
//                  the crackle keeps spinning
//
//  Like Gravity Well, one conductor function runs on every 16th note
//  (at the bottom) and works everything out from (bar, step, section),
//  so you can jump to any section and it plays right.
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
  title: "Brick & Mortar",
  description:
    "Boom-bap hip-hop in D minor, swung: a dusty chopped jazz piano-and-strings loop, fat drums, upright bass, horn stabs and scratches.",
  style: "Boom-bap", // a short label for the song list
  bpm: 90,
  swing: 0.25,
  tags: ["chill", "jazzy", "lo-fi", "groovy", "opus-5-5-extra"],
  length: 80, // bars: 80 × 240 / 90 ≈ 3:33
  // seqs / beats / bass / fills: one per 8-bar block of the section
  // scratch: section bar → scratch phrase (see SCRATCH)
  sections: [
    { name: "Intro", start: 0, type: "intro", scratch: { 7: "intro" } },
    {
      name: "Verse 1", start: 8, type: "verse",
      seqs: ["v1a", "v1b"], beats: ["nod", "skip"], bass: ["verseA", "verseB"], fills: ["roll", "drop"],
      scratch: { 15: "chirps" },
    },
    { name: "Hook", start: 24, type: "hook", beat: "hook", fill: "kicks", last: "turn" },
    {
      name: "Verse 2", start: 32, type: "verse", crash: true,
      seqs: ["v2a", "v2b"], beats: ["knock", "lazy"], bass: ["verse2", "verse2b"], fills: ["open", "drop"],
      scratch: { 7: "baby", 9: "chop", 11: "chop", 13: "chop", 15: "tear" },
    },
    { name: "Hook 2", start: 48, type: "hook", beat: "hook2", fill: "drop", last: "stop", scratch: { 7: "rewind" } },
    { name: "Bridge", start: 56, type: "bridge", scratch: { 3: "chirps", 7: "tear" } },
    { name: "Hook 3", start: 64, type: "hook", beat: "hook3", fill: "roll", last: "ring", voices: 4 },
    { name: "Outro", start: 72, type: "outro", scratch: { 3: "final" } },
  ],
};

// ── Notes as numbers (plain math, so it's fine up here) ──────
const LETTERS = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const midi = (note) => {
  const [, letter, accidental, octave] = note.match(/^([A-G])(#|b)?(-?\d)$/);
  return 12 * (Number(octave) + 1) + LETTERS[letter] + (accidental === "#" ? 1 : accidental === "b" ? -1 : 0);
};
const hz = (m) => 440 * 2 ** ((m - 69) / 12);

// ── The record: four bars of a (made-up) soul-jazz LP ────────
// piano: rootless voicings, strings: a wider pad, bass: where the
// bass line's root sits. intervals: the bass line's "3", "5" and "7".
const CHORDS = {
  Dm9: { piano: ["F3", "A3", "C4", "E4"], strings: ["A3", "D4", "F4", "C5"], bass: "D2", third: 3, fifth: 7, seventh: 10 },
  Bbmaj9: { piano: ["F3", "A3", "C4", "D4"], strings: ["Bb3", "D4", "F4", "A4"], bass: "Bb1", third: 4, fifth: 7, seventh: 11 },
  Gm9: { piano: ["F3", "A3", "Bb3", "D4"], strings: ["G3", "Bb3", "D4", "A4"], bass: "G1", third: 3, fifth: 7, seventh: 10 },
  Em7b5: { piano: ["G3", "Bb3", "D4", "E4"], strings: ["G3", "Bb3", "D4", "E4"], bass: "E2", third: 3, fifth: 6, seventh: 10 },
  A7b9: { piano: ["G3", "Bb3", "C#4", "E4"], strings: ["G3", "C#4", "E4", "Bb4"], bass: "A1", third: 4, fifth: 7, seventh: 10 },
};
for (const chord of Object.values(CHORDS)) {
  chord.pianoHz = chord.piano.map((n) => hz(midi(n)));
  chord.stringsHz = chord.strings.map((n) => hz(midi(n)));
  chord.root = midi(chord.bass);
  // Every pitch class in the chord, for voicing the horns
  chord.tones = new Set([...chord.piano, chord.bass].map((n) => midi(n) % 12));
}

// Where each chord starts in the record (in 16ths, 64 in all)
const RECORD = [
  [0, "Dm9"],
  [16, "Bbmaj9"],
  [32, "Gm9"],
  [48, "Em7b5"],
  [56, "A7b9"],
];

// The piano's left hand, one grid per record bar: x = chord, o = a softer re-hit
const COMP = [
  "x-----o--. ......",
  "x-----o--. ......",
  "x-----o--. ......",
  "x-----.. x-----..",
];

// The piano's right hand: the little lick that answers each chord. This
// is the song's main motif (the same rhythm three times, then a turnaround).
const LICK = [
  ".  .  .  .  .  .  .  .   .   A4  C5  -  E5  -  D5 -",
  ".  .  .  .  .  .  .  .   .   A4  C5  -  F5  -  D5 -",
  ".  .  .  .  .  .  .  .   .   Bb4 D5  -  F5  -  E5 -",
  ".  .  .  .  D5 -  Bb4 -  .   .   C#5 E5 Bb4 -  A4 -",
];

// ── The MPC: pads and the order each section hits them ──────
// Each pad starts the record at a point (in 16ths): pads 1, 3, 5, 7
// are the starts of the four bars, 2, 4, 6, 8 their second halves.
const PADS = { 1: 0, 2: 8, 3: 16, 4: 24, 5: 32, 6: 40, 7: 48, 8: 56 };

// One string per bar, one character per 16th: a digit hits that pad
// (cutting off the last chop), anything else lets the chop keep
// playing. Every bar starts with a pad; a lone digit plays a whole bar.
const SEQUENCES = {
  record: ["1", "3", "5", "7"], // the record as it was pressed
  v1a: ["1", "5", "1.......1.......", "7"], // Dm, Gm, Dm twice (no lick), the turnaround
  v1b: ["1", "5", "3", "7...8...7...8..."], // Dm, Gm, Bb, then Em–A chopped into quarters
  hook: ["3", "5", "1", "7"], // Bb, Gm, Dm, Em–A: the horns' changes
  hookEnd: ["3", "5", "1", "7.......8.8.8888"], // ...with a stutter roll at the end
  v2a: ["5.......1.......", "5.......2.......", "3.......6.......", "7.......8...8.8."],
  v2b: ["5...5...1.......", "5.......2.......", "3.......3...6...", "1.......8.8.8888"],
  bridge: ["5", "5", "3", "7"], // Gm, Gm, Bb, Em–A (strings only)
  outro: ["1", "3", "5", "7", "1", "3", "5", "1"], // the record once more, ending on Dm
};
const SEQ_BARS = Object.fromEntries(
  Object.entries(SEQUENCES).map(([name, bars]) => [name, bars.map((b) => b.replace(/[\s|]/g, "").padEnd(16, "."))]),
);

// ── Upright bass ─────────────────────────────────────────────
// One token per 16th: R root, O octave up, 3 5 7 chord tones above the
// root, g a muted ghost note, or a note name; "-" holds, "." rests.
// The chord comes from whatever the chops are playing at that moment.
const BASS = {
  intro: ["R - - - - - - - - - - - - - - -"],
  verseA: [
    "R - - - - - . . . . R - - . . .",
    "R - - - - - . g . . R - . . O -",
  ],
  verseB: [
    "R - - - - . . R . . R - 5 - . .",
    "R - - - - - . g . . 5 - . . 3 -",
  ],
  hook: [
    "R - - . . . R - . . R - - - O -",
    "R - - . . . R - R - 5 - - - 7 -",
  ],
  verse2: [
    "R - - - - - - - . g R - . . . .",
    "R - - - - - . . R - . . 5 - 3 -",
  ],
  verse2b: [
    "R - - . R - - - . . R - - - - -",
    "R - - - - - . g R - . . O - 5 -",
  ],
  // The bridge: a walking line under Gm9, Gm9, Bbmaj9, Em7b5 → A7b9
  walk: [
    "G1  - - - Bb1 - - - D2 - - g F2  - E2 -",
    "G2  - - - F2  - - - D2 - - - Bb1 - A1 -",
    "Bb1 - - - D2  - - - F2 - - g A2  - F2 -",
    "E2  - - - Bb1 - - - A1 - - - C#2 - A1 -",
  ],
};

// ── Horn hook ────────────────────────────────────────────────
// The top note of each stab; the notes under it are picked from the
// chord (see voicing()). Same rhythm in bars 1–3: "BAAH .. ba .. ba BAH".
const HOOK = [
  "D5  - - . . . F5 - .   . E5 . D5  - .  .", // over Bbmaj9
  "Bb4 - - . . . D5 - .   . C5 . Bb4 - A4 -", // over Gm9
  "F5  - - . . . E5 - .   . D5 . C5  - .  .", // over Dm9
  "Bb4 - - . . . .  . C#5 - - . E5  - -  .", // over Em7b5 → A7b9
];
// How each hook's last bar ends
const HOOK_LAST = {
  turn: "Bb4 - - . . . . . C#5 - . E5 - . A5 -", // climbs back into the verse
  stop: "Bb4 - - . . . . . .   . . .  . . .  .", // one stab, then the record spins back
  ring: "Bb4 - - . . . . . A4  - - -  - - -  -", // a long last stab into the outro
};

// ── Drums (2-bar patterns; x = hit, o = ghost / soft) ────────
// A different beat for every 8 bars. The transport's swing pushes
// every second 16th late, which is what makes the hats nod.
const BEATS = {
  // Verse 1: the plain head-nod
  nod: {
    kick: ["x... .... ..x. ....", "x... ...x ..x. ...."],
    snare: [".... x... .... x...", ".... x... .... x..."],
    hat: ["x.x. x.x. x.x. x.x.", "x.x. x.x. x.x. x.xo"],
  },
  // Verse 1, second half (and the bridge): skippier kicks, ghost snares
  skip: {
    kick: ["x... ...x .x.. ....", "x.x. .... ..x. ..x."],
    snare: [".... x..o .... x...", "..o. x... .o.. x..o"],
    hat: ["x.xo x.x. x.xo x.x.", "x.xo x.x. x.xo x.xx"],
  },
  // The hooks: kicks on the horn stabs, an open hat on the "and" of 4
  hook: {
    kick: ["x... ..x. ..x. ....", "x..x ..x. ..x. ...."],
    snare: [".... x... .... x...", ".... x... .... x..o"],
    hat: ["x.x. x.x. x.x. x.x.", "x.x. x.x. x.x. x.x."],
    open: [".... .... .... ..x.", ".... .... .... ...."],
  },
  hook2: {
    kick: ["x... ..x. ..x. ...x", "x..x ..x. ..x. .x.."],
    snare: [".... x..o .... x...", ".o.. x... .... x.o."],
    hat: ["x.xo x.x. x.xo x.x.", "x.xo x.x. x.xo x.x."],
    open: [".... .... .... ..x.", ".... .... .... ..x."],
  },
  hook3: {
    kick: ["x... ..x. ..x. ...x", "x..x ..x. ..x. .x.."],
    snare: [".... x..o .o.. x...", ".... x..o .... x.oo"],
    hat: ["x.xo x.xo x.xo x.xo", "x.xo x.xo x.xo x.x."],
    open: [".... .... .... ..x.", ".... .... ..x. ...."],
  },
  // Verse 2: a double kick and sparse, swung hats
  knock: {
    kick: ["x.x. .... ..x. ...x", "x... ..x. x... ...."],
    snare: [".... x... .... x...", ".... x... .o.. x..."],
    hat: ["x... x.xo x... x.xo", "x... x.xo x... x.xx"],
  },
  lazy: {
    kick: ["x... .... .x.. ..x.", "x..x .... ..x. ...."],
    snare: [".... x... .... x...", ".... x... .... x.o."],
    hat: ["x.xx x.x. x.xx x.x.", "x.xx x.x. x.xx x.x."],
    open: [".... .... .... ....", ".... .... ..x. ...."],
  },
  // The bridge's first half: rimshots instead of the snare
  rim: {
    kick: ["x... .... ..x. ....", "x... ...x .... ..x."],
    snare: [".... x... .... x...", ".... x... .... x..."],
    hat: ["x.o. x.o. x.o. x.o.", "x.o. x.o. x.o. x.oo"],
  },
};

// Fills replace the beat from step `from` in the last bar of a block.
//   ramp: the snare roll gets louder    hats: false mutes the hats
//   cutBass: the bass stops too (a hole for the scratch to fill)
const FILLS = {
  roll: { from: 12, kick: "............x...", snare: "............xxxx", ramp: true },
  drop: { from: 12, kick: "................", snare: "................", hats: false, cutBass: true },
  kicks: { from: 8, kick: "........x..x.x..", snare: "..........x...xo" },
  open: { from: 12, kick: "...............x", snare: "............x...", open: "..............x." },
};

// ── Scratches ────────────────────────────────────────────────
// A "vocal" (a saw through vowel filters) and some noise, both swept
// in pitch the way a record speeds up and slows down under a DJ's hand.
//   f forward push   b pull back   w both in one 16th   c chirp (cut short)
//   F a long push    R a rewind (spun back, slowing down)    - holds
const SCRATCH = {
  intro: "........F-b.fbfb",
  baby: "............fbfb",
  chirps: "............c.cc",
  tear: "........F-.bF-wc",
  rewind: "........R-------",
  chop: "..............c.",
  final: "........F-b.F---",
};
// Each stroke is a speed curve: [fraction of the stroke, playback speed]
const STROKES = {
  f: [[0, 0.55], [0.55, 1.7], [1, 1.2]],
  b: [[0, 1.5], [0.5, 1.0], [1, 0.35]],
  w: [[0, 0.6], [0.4, 1.8], [0.6, 1.6], [1, 0.4]],
  c: [[0, 0.8], [0.5, 1.9], [1, 1.3]],
  F: [[0, 0.4], [0.2, 1.15], [1, 0.95]],
  R: [[0, 0.9], [0.12, 2.6], [1, 0.22]],
};
// How much of each stroke the crossfader lets through
const GATE = { f: 0.9, b: 0.9, w: 0.95, c: 0.45, F: 0.92, R: 0.98 };
const VOICE_HZ = 180; // the "vocal" at normal speed
const VOWEL = [750, 1200]; // its formants at normal speed ("ah")

// ── Automation ───────────────────────────────────────────────
// [bar, value] points; the conductor reads these on every 16th.
// Repeating a bar makes an instant jump.

// The record's lowpass: muffled in the intro, opening into the verse,
// brighter in the hooks, dark when the strings return in the bridge,
// and closing to nothing in the outro
const LOOP_CUTOFF = automation(
  [
    [0, 520], [5, 800], [7, 1300], [7.75, 2600], [8, 3400],
    [24, 3400], [24, 4300], [32, 4300], [32, 3400],
    [48, 3400], [48, 4300], [56, 4300], [56, 650], [60, 650], [63.75, 2800], [64, 4300],
    [72, 4300], [79, 260],
  ],
  { exponential: true },
);

// The record's level: well up in the intro (to make up for the filter),
// easing back as the bass comes in at bar 4; the same in verses and hooks
// (the hooks are louder because the horns join)
const LOOP_LEVEL = automation([
  [0, 2.3], [4, 2.3], [5, 1.6], [7, 1.4], [8, 0.95],
  [56, 0.95], [56, 1.25], [64, 1.25], [64, 0.95],
  [72, 0.95], [72, 1], [79, 1.4],
]);

// The drums sink away in the outro
const DRUM_CUTOFF = automation([[72, 16000], [75.9, 1100]], { exponential: true });

// Vinyl crackle: loudest when the music is quiet; it outlasts the music
const CRACKLE = automation([
  [0, 1], [7, 1], [8, 0.55],
  [56, 0.55], [56, 0.85], [64, 0.85], [64, 0.5],
  [72, 0.5], [77, 1.1], [79, 1.1], [80, 0],
]);

const FADE_OUT = automation([[77.5, 1], [80, 0.03]], { exponential: true });

// What the record plays in each kind of section
const FULL = { piano: true, strings: true, lick: true };
const COMP_ONLY = { piano: true, strings: true, lick: false }; // the lick steps aside for the horns
const STRINGS_ONLY = { piano: false, strings: true, lick: false };

const LAID_BACK = 0.01; // the snare sits this many seconds behind the beat

// ── Small helpers (plain data, no Tone nodes) ────────────────

// Deterministic "randomness": the same (a, b, c) always gives the same 0–1 number.
function hash(a, b = 0, c = 0) {
  let h = Math.imul(a ^ 0x5bd1e995, 0x9e3779b1) ^ Math.imul(b + 0x27d4eb2d, 0x85ebca6b) ^ Math.imul(c + 0x165667b1, 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}

const seqBar = (name, b) => SEQ_BARS[name][b % SEQ_BARS[name].length];

// Which chop is playing on this step of a sequence bar: where the record
// is (pos, 0–63), whether a pad was hit right now, and how many 16ths
// until the next pad cuts it off.
function chopAt(pads, step) {
  let j = step;
  while (j > 0 && !(pads[j] in PADS)) j--;
  if (!(pads[j] in PADS)) return null;
  let k = step + 1;
  while (k < 16 && !(pads[k] in PADS)) k++;
  return { pos: (PADS[pads[j]] + step - j) % 64, hit: j === step, cut: k - step };
}

// The record's chord at a position: { name, start, end }
function segmentAt(pos) {
  const i = RECORD.findLastIndex(([start]) => start <= pos);
  return { name: RECORD[i][1], start: RECORD[i][0], end: RECORD[i + 1]?.[0] ?? 64 };
}

const chordOf = (pads, step) => {
  const chop = chopAt(pads, step);
  return chop ? segmentAt(chop.pos).name : null;
};

// 16ths until the chord under the chops changes (or the bar ends)
function untilChange(pads, step) {
  const chord = chordOf(pads, step);
  let k = step + 1;
  while (k < 16 && chordOf(pads, k) === chord) k++;
  return k - step;
}

// A bass token as a MIDI note, against the chord playing right now
function bassNote(token, chord) {
  if (/^[A-G]/.test(token)) return midi(token);
  const c = CHORDS[chord];
  const above = { R: 0, g: 0, O: 12, 3: c.third, 5: c.fifth, 7: c.seventh }[token];
  return c.root + above;
}

// Horn-section voicing: the top note, then chord tones below it, each at
// least a minor third under the last, so the stabs stay clear.
function voicing(top, chord, count) {
  const notes = [midi(top)];
  for (let m = notes[0] - 3; notes.length < count && m > notes[0] - 20; m--) {
    if (CHORDS[chord].tones.has(m % 12) && notes.at(-1) - m >= 3) notes.push(m);
  }
  return notes.map(hz);
}

export function createSong() {
  const { add, dispose } = collector();

  // ── Mixing ──────────────────────────────────────────────────
  //   kick, snare ─→ crunch ─┐
  //   hats ──────────────────┴→ drumBus ─→ drumFilter ──────────┐
  //   bass ─→ bassBus (ducks under the kick) ─→ warmth ──────────┤
  //   piano, strings ─→ loopLevel ─┐                             ├→ musicOut ─┐
  //   horns ───────────────────────┴→ the dust chain ────────────┤            ├→ speakers
  //   scratches, room reverb, echo ──────────────────────────────┘            │
  //   vinyl crackle ─→ crackleGain ────────────────────────────────────────────┘
  // "The dust chain" is what makes the record sound sampled: a slow
  // pitch wobble, gentle saturation, a lowpass and a highpass (the
  // producer filtered the lows out so the bass has room).
  const master = add(new Tone.Gain(1).toDestination());
  const musicOut = add(new Tone.Gain(1).connect(master));

  const room = add(new Tone.Reverb({ decay: 1.4, preDelay: 0.01, wet: 1 }));
  room.chain(add(new Tone.Filter({ type: "lowpass", frequency: 5000, rolloff: -12 })), add(new Tone.Filter(220, "highpass")), musicOut);
  const toRoom = (amount) => add(new Tone.Gain(amount).connect(room));
  const echo = add(new Tone.FeedbackDelay({ delayTime: "8n", feedback: 0.3, wet: 1 }));
  echo.chain(add(new Tone.Filter({ type: "lowpass", frequency: 2800, rolloff: -12 })), add(new Tone.Filter(300, "highpass")), musicOut);
  const toEcho = (amount) => add(new Tone.Gain(amount).connect(echo));

  // Smooth sidechain: a gain dips just before the hit and eases back.
  function duck(gain, time, depth, recover) {
    gain.cancelAndHoldAtTime(Math.max(0, time - 0.01));
    gain.linearRampToValueAtTime(depth, time);
    gain.linearRampToValueAtTime(depth, time + 0.02);
    gain.linearRampToValueAtTime(1, time + recover);
  }

  // ── Drums ───────────────────────────────────────────────────
  const drumFilter = add(new Tone.Filter({ type: "lowpass", frequency: 16000, rolloff: -24 }).connect(musicOut));
  const drumBus = add(new Tone.Gain(1).connect(drumFilter));
  // Kick and snare get some parallel saturation (wet 0.35) for a fat,
  // slightly crunchy "sampled off vinyl" sound.
  const crunch = add(new Tone.Distortion({ distortion: 0.22, oversample: "4x", wet: 0.35 }));
  crunch.chain(add(new Tone.Filter({ type: "lowpass", frequency: 6000, rolloff: -12 })), drumBus);

  // Kick: a sine that drops fast in pitch; the crunch gives it a knock
  const kickSynth = add(
    new Tone.MembraneSynth({
      pitchDecay: 0.05,
      octaves: 5,
      envelope: { attack: 0.001, decay: 0.42, sustain: 0, release: 0.06 },
      volume: -7,
    }).connect(crunch),
  );

  // Snare: a noise crack plus a pitched body, with a little room on it
  const snareNoise = add(
    new Tone.NoiseSynth({
      noise: { type: "white" },
      envelope: { attack: 0.001, decay: 0.19, sustain: 0, release: 0.03 },
      volume: -11,
    }),
  );
  const snareTone = add(new Tone.Filter({ type: "lowpass", frequency: 5000, rolloff: -24 }));
  snareNoise.chain(add(new Tone.Filter(250, "highpass")), snareTone, crunch);
  snareTone.connect(toRoom(0.35));
  const snareBody = add(
    new Tone.MembraneSynth({
      pitchDecay: 0.018,
      octaves: 2.2,
      envelope: { attack: 0.001, decay: 0.13, sustain: 0, release: 0.04 },
      volume: -13,
    }).connect(crunch),
  );

  // Hats: noise through a band around 7–10 kHz, kept quiet and a bit dull
  const hatSynth = add(
    new Tone.NoiseSynth({
      noise: { type: "white" },
      envelope: { attack: 0.001, decay: 0.035, sustain: 0, release: 0.02 },
      volume: -28,
    }),
  );
  hatSynth.chain(add(new Tone.Filter(7000, "highpass")), add(new Tone.Filter(10500, "lowpass")), drumBus);
  // The open hat doubles as a soft crash (a longer decay) at section starts
  const openSynth = add(
    new Tone.NoiseSynth({
      noise: { type: "white" },
      envelope: { attack: 0.002, decay: 0.22, sustain: 0, release: 0.05 },
      volume: -31,
    }),
  );
  openSynth.chain(add(new Tone.Filter(6000, "highpass")), add(new Tone.Filter(9500, "lowpass")), drumBus);
  openSynth.connect(toRoom(0.2));

  // ── Bass: an upright-ish pluck (a saw through a lowpass that snaps
  //    open and closes) over a sine sub, felt more than heard ─────
  const bassBus = add(new Tone.Gain(1));
  const bassWarmth = add(new Tone.Distortion({ distortion: 0.1, oversample: "4x", wet: 0.25 }));
  bassBus.chain(
    bassWarmth,
    add(new Tone.Filter({ type: "lowpass", frequency: 2400, rolloff: -12 })),
    add(new Tone.Filter(28, "highpass")),
    musicOut,
  );
  const bassTone = add(new Tone.Filter({ type: "lowpass", frequency: 400, rolloff: -24, Q: 0.8 }));
  const bassBody = add(
    new Tone.Synth({
      oscillator: { type: "sawtooth" },
      envelope: { attack: 0.004, decay: 0.35, sustain: 0.45, release: 0.08 },
      volume: -17,
    }),
  );
  bassBody.chain(bassTone, bassBus);
  const bassSub = add(
    new Tone.Synth({
      oscillator: { type: "sine" },
      envelope: { attack: 0.006, decay: 0.4, sustain: 0.75, release: 0.1 },
      volume: -12,
    }).connect(bassBus),
  );

  // ── The record: piano and strings into the dust chain ───────
  const loopDuck = add(new Tone.Gain(1).connect(musicOut)); // a little pump on every kick
  const dustFilter = add(new Tone.Filter({ type: "lowpass", frequency: 520, rolloff: -24, Q: 1.1 }));
  const dustHighpass = add(new Tone.Filter(140, "highpass"));
  const dustIn = add(new Tone.Gain(1));
  dustIn.chain(
    add(new Tone.Vibrato({ frequency: 0.5, depth: 0.35 })), // record wow: a slow ±5 cent wobble
    add(new Tone.Distortion({ distortion: 0.12, oversample: "4x", wet: 0.4 })),
    dustFilter,
    dustHighpass,
    loopDuck,
  );
  dustHighpass.connect(toRoom(0.12));
  const loopLevel = add(new Tone.Gain(1).connect(dustIn));

  // Piano: FM with a bright hammer that mellows as the note rings
  const piano = add(
    new Tone.PolySynth({
      voice: Tone.FMSynth,
      maxPolyphony: 28, // chord stutters retrigger 4-note chords every 16th
      options: {
        harmonicity: 1,
        modulationIndex: 2.5,
        oscillator: { type: "sine" },
        modulation: { type: "sine" },
        envelope: { attack: 0.004, decay: 1.6, sustain: 0.08, release: 0.4 },
        modulationEnvelope: { attack: 0.004, decay: 0.5, sustain: 0.25, release: 0.4 },
      },
      volume: -16,
    }),
  );
  piano.connect(loopLevel);

  // Strings: a soft saw ensemble
  const strings = add(
    new Tone.PolySynth({
      voice: Tone.Synth,
      maxPolyphony: 24,
      options: {
        oscillator: { type: "fatsawtooth", count: 3, spread: 22 },
        envelope: { attack: 0.14, decay: 0.3, sustain: 0.85, release: 0.3 },
      },
      volume: -27,
    }),
  );
  strings.chain(add(new Tone.Filter({ type: "lowpass", frequency: 2400, rolloff: -12 })), loopLevel);

  // A chop that starts in the middle of a held chord starts at full
  // level (it's a slice of a recording); where the record's own chord
  // begins, the strings swell in.
  let stringAttack = 0.14; // only a cache, so set() runs when the value changes
  function strum(notes, time, length, attack) {
    if (attack !== stringAttack) {
      strings.set({ envelope: { attack } });
      stringAttack = attack;
    }
    strings.triggerAttackRelease(notes, length, time, 0.65);
  }

  // Plays the record wherever the chops have put the needle.
  function playLoop(time, pads, step, parts, bar) {
    const chop = chopAt(pads, step);
    if (!chop) return;
    const { pos, hit: padHit, cut } = chop;
    const segment = segmentAt(pos);
    const chord = CHORDS[segment.name];
    const recordBar = Math.floor(pos / 16);
    const at = pos % 16;
    const human = 0.9 + 0.1 * hash(bar, step, 11);
    if (parts.strings && (padHit || pos === segment.start)) {
      const length = Math.min(segment.end - pos, cut);
      const swell = pos === segment.start && length >= 4; // short stutter chops start hard
      strum(chord.stringsHz, time, steps(length), swell ? 0.14 : 0.012);
    }
    if (parts.piano) {
      const c = noteAt(COMP[recordBar], at);
      if (c) piano.triggerAttackRelease(chord.pianoHz, steps(Math.min(c.length, cut)) * 0.95, time, (c.symbol === "o" ? 0.4 : 0.72) * human);
    }
    if (parts.lick) {
      const n = lineAt(LICK[recordBar], at);
      if (n) piano.triggerAttackRelease(hz(midi(n.note)), steps(Math.min(n.length, cut)) * 0.9, time, 0.62 * human);
    }
  }

  // ── Horns: a brass section (saw ensemble) through a lowpass that
  //    blips open on every stab, into the dust chain like a sample ──
  const brassFilter = add(new Tone.Filter({ type: "lowpass", frequency: 900, rolloff: -24, Q: 1.4 }));
  const brass = add(
    new Tone.PolySynth({
      voice: Tone.Synth,
      maxPolyphony: 16,
      options: {
        oscillator: { type: "fatsawtooth", count: 3, spread: 18 },
        envelope: { attack: 0.015, decay: 0.18, sustain: 0.6, release: 0.14 },
      },
      volume: -19.5,
    }),
  );
  brass.chain(brassFilter, add(new Tone.Filter(180, "highpass")), dustIn);
  brassFilter.connect(toRoom(0.2));
  brassFilter.connect(toEcho(0.08));

  function horns(time, line, step, pads, count, bar) {
    const n = lineAt(line, step);
    if (!n) return;
    const notes = voicing(n.note, chordOf(pads, step), count);
    const length = steps(n.length) * (n.length >= 3 ? 0.85 : 0.6);
    const f = brassFilter.frequency;
    f.cancelAndHoldAtTime(time);
    f.exponentialRampToValueAtTime(2900, time + 0.015);
    f.exponentialRampToValueAtTime(1300, time + Math.min(0.25, length));
    brass.triggerAttackRelease(notes, length, time, 0.8 * (0.92 + 0.08 * hash(bar, step, 12)));
  }

  // ── Scratch: a "vocal" through two vowel filters, plus noise for
  //    the needle's friction. Each stroke bends the pitch, the vowels
  //    and the noise together, like a record changing speed. ──────
  const scratchBus = add(new Tone.Gain(1));
  scratchBus.chain(
    add(new Tone.Filter({ type: "lowpass", frequency: 4500, rolloff: -12 })),
    add(new Tone.Filter(160, "highpass")), // slow strokes dip low: keep them off the kick and bass
    musicOut,
  );
  scratchBus.connect(toRoom(0.12));
  scratchBus.connect(toEcho(0.22));
  const scratchVoice = add(
    new Tone.Synth({
      oscillator: { type: "sawtooth" },
      envelope: { attack: 0.004, decay: 0.05, sustain: 0.9, release: 0.025 },
      volume: -9,
    }),
  );
  const formant1 = add(new Tone.Filter({ type: "bandpass", frequency: VOWEL[0], Q: 3.5 }));
  const formant2 = add(new Tone.Filter({ type: "bandpass", frequency: VOWEL[1], Q: 5 }));
  scratchVoice.fan(formant1, formant2);
  formant1.connect(add(new Tone.Gain(1.5).connect(scratchBus)));
  formant2.connect(add(new Tone.Gain(1.2).connect(scratchBus)));

  const scratchBand = add(new Tone.Filter({ type: "bandpass", frequency: 1700, Q: 1.2 }));
  const scratchGate = add(new Tone.Gain(0).connect(scratchBus));
  const scratchNoise = add(new Tone.Noise({ type: "white", volume: -9 }));
  scratchNoise.chain(scratchBand, scratchGate);
  scratchNoise.start(); // runs all song long; scratchGate opens it per stroke

  function stroke(time, kind, length) {
    const path = STROKES[kind];
    const open = length * GATE[kind];
    const at = (fraction) => time + Math.max(0.004, fraction * open);
    scratchVoice.frequency.cancelScheduledValues(time);
    scratchVoice.triggerAttackRelease(VOICE_HZ * path[0][1], open, time, 0.9);
    for (const [fraction, speed] of path.slice(1)) {
      scratchVoice.frequency.exponentialRampToValueAtTime(VOICE_HZ * speed, at(fraction));
    }
    for (const [filter, base] of [[formant1, VOWEL[0]], [formant2, VOWEL[1]], [scratchBand, 1700]]) {
      const f = filter.frequency;
      f.cancelAndHoldAtTime(time);
      f.exponentialRampToValueAtTime(base * path[0][1], time + 0.003);
      for (const [fraction, speed] of path.slice(1)) f.exponentialRampToValueAtTime(base * speed, at(fraction));
    }
    const g = scratchGate.gain;
    g.cancelAndHoldAtTime(time);
    g.linearRampToValueAtTime(0.45, time + 0.005);
    g.linearRampToValueAtTime(0.3, time + open * 0.7);
    g.linearRampToValueAtTime(0, time + open);
  }

  // ── Vinyl crackle: quiet filtered noise (hiss) plus tiny pops ──
  const crackleGain = add(new Tone.Gain(1).connect(master));
  const hiss = add(new Tone.Noise({ type: "pink", volume: -32 }));
  hiss.chain(add(new Tone.Filter(1200, "highpass")), add(new Tone.Filter({ type: "lowpass", frequency: 5500, rolloff: -12 })), crackleGain);
  hiss.start(); // started once; CRACKLE shapes its level
  const pop = add(
    new Tone.NoiseSynth({
      noise: { type: "white" },
      envelope: { attack: 0.001, decay: 0.005, sustain: 0, release: 0.02 },
      volume: -21,
    }),
  );
  pop.chain(add(new Tone.Filter({ type: "bandpass", frequency: 2500, Q: 0.7 })), add(new Tone.Filter(6000, "lowpass")), crackleGain);

  // Up to two pops per 16th, placed by the hash, off the grid
  function crackle(time, bar, step, density) {
    if (density < 0.02) return;
    for (let i = 0; i < 2; i++) {
      if (hash(bar, step, 20 + i) > 0.42 * density) continue;
      const at = time + steps(i * 0.45 + 0.35 * hash(bar, step, 30 + i));
      const big = hash(bar, step, 40 + i) < 0.05;
      pop.triggerAttackRelease(0.01, at, big ? 0.9 : 0.12 + 0.35 * hash(bar, step, 50 + i));
    }
  }

  // ── Playing the drums ───────────────────────────────────────
  const kick = (time, velocity) => {
    kickSynth.triggerAttackRelease("A1", "8n", time, velocity);
    duck(bassBus.gain, time, 0.35, 0.2);
    duck(loopDuck.gain, time, 0.82, 0.25);
  };
  function snare(time, velocity) {
    const t = time + LAID_BACK;
    snareNoise.envelope.decay = 0.19;
    snareNoise.triggerAttackRelease(0.19, t, velocity);
    snareBody.octaves = 2.2;
    snareBody.envelope.decay = 0.13;
    snareBody.triggerAttackRelease("F3", 0.1, t, velocity);
  }
  function ghost(time, velocity) {
    snareNoise.envelope.decay = 0.06;
    snareNoise.triggerAttackRelease(0.06, time + LAID_BACK, velocity);
  }
  // Rimshot: a short high "tock" and a click of noise
  function rimshot(time, velocity) {
    const t = time + LAID_BACK;
    snareBody.octaves = 1.2;
    snareBody.envelope.decay = 0.05;
    snareBody.triggerAttackRelease("D4", 0.05, t, velocity * 0.8);
    snareNoise.envelope.decay = 0.025;
    snareNoise.triggerAttackRelease(0.03, t, velocity * 0.4);
  }
  const hat = (time, velocity) => hatSynth.triggerAttackRelease(0.03, time, velocity);
  function openHat(time, velocity) {
    openSynth.envelope.decay = 0.22;
    openSynth.triggerAttackRelease(0.2, time, velocity);
  }
  function crash(time, velocity = 0.55) {
    openSynth.envelope.decay = 1.3;
    openSynth.triggerAttackRelease(1, time, velocity);
  }

  // b: the bar within the section (picks bar 1 or 2 of each pattern)
  function drums(time, bar, step, beat, b, { fill = null, rim = false } = {}) {
    const i = b % 2;
    let k = hit(beat.kick[i], step);
    let s = hit(beat.snare[i], step);
    let h = hit(beat.hat[i], step);
    let o = beat.open ? hit(beat.open[i], step) : 0;
    const filling = fill && step >= fill.from;
    if (filling) {
      k = hit(fill.kick, step);
      s = hit(fill.snare, step);
      if (s && fill.ramp) s = 0.45 + 0.18 * (step - fill.from);
      o = fill.open ? hit(fill.open, step) : 0;
      if (fill.hats === false) h = 0;
    }
    if (k) kick(time, k * (0.92 + 0.08 * hash(bar, step, 1)));
    if (s && rim && !filling) rimshot(time, s); // fills always use the real snare
    else if (s >= 0.45) snare(time, Math.min(1, s) * (0.9 + 0.1 * hash(bar, step, 2)));
    else if (s) ghost(time, 0.18 + 0.1 * hash(bar, step, 3));
    if (o) openHat(time, 0.6);
    else if (h) hat(time, h * (0.7 + 0.3 * hash(bar, step, 4)));
  }

  // ── Playing the bass ────────────────────────────────────────
  function pluck(note, ghostNote, time, length, velocity) {
    const f = bassTone.frequency;
    f.cancelAndHoldAtTime(time);
    f.exponentialRampToValueAtTime(ghostNote ? 500 : 1500, time + 0.006);
    f.exponentialRampToValueAtTime(ghostNote ? 200 : 380, time + (ghostNote ? 0.05 : 0.22));
    const duration = ghostNote ? 0.06 : steps(length) * 0.92;
    bassBody.triggerAttackRelease(hz(note), duration, time, velocity * (ghostNote ? 0.5 : 0.9));
    if (!ghostNote) bassSub.triggerAttackRelease(hz(note), duration, time, velocity);
  }

  // The bass follows the chops: chord tones are worked out from whatever
  // chord is under the needle, and a note held across a chord change is
  // plucked again on the new root.
  function bassLine(time, pads, lines, b, step, velocity = 1, fill = null) {
    const line = lines[b % lines.length];
    const stop = fill?.cutBass ? fill.from : 16;
    const chord = chordOf(pads, step);
    if (step >= stop || !chord) return;
    const space = Math.min(untilChange(pads, step), stop - step);
    const n = lineAt(line, step);
    if (n) {
      pluck(bassNote(n.note, chord), n.note === "g", time, Math.min(n.length, space), velocity);
      return;
    }
    if (step === 0 || chordOf(pads, step - 1) === chord) return;
    for (let j = step - 1; j >= 0; j--) {
      const held = lineAt(line, j);
      if (!held) continue;
      if (held.note !== "g" && j + held.length > step) {
        pluck(CHORDS[chord].root, false, time, Math.min(j + held.length - step, space), velocity * 0.85);
      }
      return;
    }
  }

  // ── Sections ────────────────────────────────────────────────
  // Each gets { time, bar, step, section }: section.bar counts from
  // the start of the section.
  function intro({ time, bar, step, section }) {
    const b = section.bar;
    const pads = seqBar("record", b);
    playLoop(time, pads, step, FULL, bar);
    if (b >= 4) bassLine(time, pads, BASS.intro, b, step, 0.45);
  }

  function verse({ time, bar, step, section }) {
    const b = section.bar;
    const block = Math.floor(b / 8);
    const pads = seqBar(section.seqs[block], b);
    const fill = b % 8 === 7 ? FILLS[section.fills[block]] : null;
    if (section.crash && b === 0 && step === 0) crash(time);
    playLoop(time, pads, step, FULL, bar);
    drums(time, bar, step, BEATS[section.beats[block]], b, { fill });
    bassLine(time, pads, BASS[section.bass[block]], b, step, 0.9, fill); // the hooks play it at 1
  }

  function hook({ time, bar, step, section }) {
    const b = section.bar;
    const last = b === section.bars - 1;
    const pads = seqBar(last ? "hookEnd" : "hook", b);
    const fill = last ? FILLS[section.fill] : null;
    if (b === 0 && step === 0) crash(time);
    playLoop(time, pads, step, COMP_ONLY, bar);
    drums(time, bar, step, BEATS[section.beat], b, { fill });
    bassLine(time, pads, BASS.hook, b, step, 1, fill);
    horns(time, last ? HOOK_LAST[section.last] : HOOK[b % 4], step, pads, section.voices ?? 3, bar);
  }

  // Bass and drums alone (rimshots), then the strings come back
  function bridge({ time, bar, step, section }) {
    const b = section.bar;
    const pads = seqBar("bridge", b);
    const withStrings = b >= 4;
    const fill = b === 3 ? FILLS.kicks : b === 7 ? FILLS.drop : null;
    if (b === 4 && step === 0) crash(time, 0.4);
    if (withStrings) playLoop(time, pads, step, STRINGS_ONLY, bar);
    drums(time, bar, step, withStrings ? BEATS.skip : BEATS.rim, b, { fill, rim: !withStrings });
    bassLine(time, pads, BASS.walk, b, step, 1, fill);
  }

  // The record plays on as its filter closes; the beat fades and stops
  // after four bars, the bass holds two long notes, the crackle stays.
  function outro({ time, bar, step, section }) {
    const b = section.bar;
    const pads = seqBar("outro", b);
    playLoop(time, pads, step, FULL, bar);
    if (b < 4) {
      const fill = b === 3 ? FILLS.drop : null;
      drums(time, bar, step, BEATS.nod, b, { fill });
      bassLine(time, pads, BASS.verseA, b, step, 0.9, fill);
    } else if (b < 6) {
      bassLine(time, pads, BASS.intro, b, step, 0.5);
    }
  }

  const PLAY = { intro, verse, hook, bridge, outro };

  // ── The conductor: runs on every 16th note ──────────────────
  function conduct(time, bar, step) {
    if (bar >= info.length) return;
    const section = sectionAt(info, bar);
    const position = bar + step / 16;

    // Follow the automation lanes.
    const glide = steps(1);
    dustFilter.frequency.rampTo(LOOP_CUTOFF(position), glide, time);
    loopLevel.gain.rampTo(LOOP_LEVEL(position), glide, time);
    drumFilter.frequency.rampTo(DRUM_CUTOFF(position), glide, time);
    musicOut.gain.rampTo(FADE_OUT(position), glide, time);
    const density = CRACKLE(position);
    crackleGain.gain.rampTo(density, glide, time);
    crackle(time, bar, step, density);

    // Scratches mark the way into the next part.
    const phrase = section.scratch?.[section.bar];
    const s = phrase && noteAt(SCRATCH[phrase], step);
    if (s) stroke(time, s.symbol, steps(s.length));

    PLAY[section.type]({ time, bar, step, section });
  }

  add(everyStep(({ time, bar, step }) => conduct(time, bar, step)));

  return dispose;
}
