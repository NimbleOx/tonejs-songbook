// ─────────────────────────────────────────────────────────────
//  Blue Ledger: small-combo swing jazz in B flat major, 140 bpm.
//
//  A smoky basement club after hours. By day he keeps the books; by
//  night the old accountant plays a muted horn with a piano trio.
//  Five 32-bar AABA choruses, in the classic jazz order:
//
//     0  Head        the tune. The first A is "in two" (bass on beats 1
//                    and 3, no snare); then the band starts walking, the
//                    bridge opens up, and the piano answers the horn
//    32  Horn Solo   the horn improvises. The piano "strolls" (lays out)
//                    for 8 bars, then comps; everything builds to the end
//    64  Piano Solo  horn out, drums soften. The piano's right hand solos,
//                    in octaves on the bridge; in the last A the horn
//                    plays soft background long tones
//    96  Fours       horn and drums trade 4-bar solos (the band drops out
//                    while the drums play)
//   128  Head Out    the tune again, walking from the first bar, the piano
//                    doubling the melody an octave up on the bridge
//   156  Tag         a chromatic tag (Dm7 Db7 Cm7 B7) into a last chord
//                    on bar 159 that rings out over two more bars
//
//  Swing: the player's swing setting only swings 16th notes, and jazz
//  swings 8ths, so info.swing is 0 and every off-beat 8th is placed by
//  hand two thirds of the way through the beat (AND below). Everything
//  is scheduled per beat: on the beat at `time`, the "and" at
//  `time + steps(AND)`.
//
//  The solos are generated, not written: a small bebop line generator
//  (phrase / soloLine) walks chord tones and bebop scales, with
//  enclosures, arpeggios, triplet turns and rests between phrases. It
//  uses a seeded hash instead of Math.random, and every line is worked
//  out before playback starts, so each chorus plays the same way every
//  time and you can jump to any bar.
// ─────────────────────────────────────────────────────────────
import * as Tone from "tone";
import { automation, collector, everyStep, sectionAt, steps } from "../lib/music.js";

export const info = {
  title: "Blue Ledger",
  description:
    "Small-combo swing in B flat major: a muted horn, walking bass, rootless piano and a ride cymbal, five AABA choruses.",
  style: "Small-combo jazz", // a short label for the song list
  bpm: 140,
  swing: 0, // swung 8ths are placed by hand (see AND)
  length: 162, // 5 choruses of 32 bars + 2 bars for the last chord to ring: 162 × 240 / 140 = 4:38
  tags: ["night", "acoustic", "jazzy", "groovy", "opus-5-5-extra"],
  sections: [
    { name: "Head", start: 0, type: "head" },
    { name: "Horn Solo", start: 32, type: "hornSolo" },
    { name: "Piano Solo", start: 64, type: "pianoSolo" },
    { name: "Fours", start: 96, type: "fours" },
    { name: "Head Out", start: 128, type: "head", out: true },
    { name: "Tag", start: 156, type: "tag" },
  ],
};

// ── Swing ────────────────────────────────────────────────────
const AND = 8 / 3; // the swung "and" of a beat, in 16ths after the beat
const TRIP = 4 / 3; // the middle note of a triplet
// Lines are written in 8th-note "slots", 8 per bar. This gives a slot's
// position in 16ths from the start of the song: even slots on the beat,
// odd slots swung late.
const slotPos = (slot) => Math.floor(slot / 2) * 4 + (slot % 2 ? AND : 0);

// ── Harmony ──────────────────────────────────────────────────
// One chord per bar, two (two beats each) or four (one per beat).
// A: I, a ii–V up to IV, IV, the minor iv (a "backdoor" ii–V), then
// iii–VI and ii–V home, and a turnaround. The second A ends on a ii–V
// into the bridge, which modulates up a major third to D, then to G flat,
// and comes home round the cycle of fourths (E, A, D, G, C, F).
const A_CHANGES = ["Bbmaj7", "Fm7 Bb7", "Ebmaj7", "Ebm7 Ab7", "Dm7 G7alt", "Cm7 F7", "Bb6", "Cm7 F7"];
const A2_TURN = "F#m7 B7alt"; // last bar of the second A, pointing at the bridge
const BRIDGE_CHANGES = ["Em7 A7", "Dmaj7", "Abm7 Db7", "Gbmaj7", "Em7b5 A7alt", "Dm7 G7alt", "Cm7", "F7"];
const TAG_CHANGES = ["Dm7 G7alt", "Cm7 F7", "Dm7 Db7 Cm7 B7", "Bb69"]; // bars 156-159

// Chord qualities, as semitones above the root:
//   tones     chord tones: what the bass and the solos aim for
//   good      notes that sound right on a beat (chord tones + safe tensions)
//   bebop     the scale the solo lines run along (with a passing tone, so
//             running down it from a chord tone puts chord tones on beats)
//   voicings  two rootless piano voicings (3-5-7-9 and 7-9-3-5 shapes)
const QUALITIES = {
  maj7: { tones: [0, 4, 7, 11], good: [0, 2, 4, 7, 9, 11], bebop: [0, 2, 4, 5, 7, 8, 9, 11], voicings: [[4, 7, 11, 14], [11, 14, 16, 19]] },
  6: { tones: [0, 4, 7, 9], good: [0, 2, 4, 7, 9], bebop: [0, 2, 4, 5, 7, 8, 9, 11], voicings: [[4, 7, 9, 14], [9, 14, 16, 19]] },
  m7: { tones: [0, 3, 7, 10], good: [0, 2, 3, 5, 7, 10], bebop: [0, 2, 3, 4, 5, 7, 9, 10], voicings: [[3, 7, 10, 14], [10, 14, 15, 19]] },
  7: { tones: [0, 4, 7, 10], good: [0, 2, 4, 7, 9, 10], bebop: [0, 2, 4, 5, 7, 9, 10, 11], voicings: [[4, 9, 10, 14], [10, 14, 16, 21]] },
  "7alt": { tones: [0, 4, 8, 10], good: [0, 1, 4, 8, 10], bebop: [0, 1, 3, 4, 6, 8, 10, 11], voicings: [[4, 8, 10, 13], [10, 13, 16, 20]] },
  m7b5: { tones: [0, 3, 6, 10], good: [0, 2, 3, 6, 10], bebop: [0, 2, 3, 5, 6, 8, 10, 11], voicings: [[3, 6, 10, 14], [10, 14, 15, 18]] },
};
QUALITIES["69"] = QUALITIES["6"];

const PITCH = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const ACCIDENTAL = { "#": 1, b: -1, "": 0 };
const chordCache = new Map();
function parseChord(symbol) {
  if (!chordCache.has(symbol)) {
    const [, letter, accidental, quality] = /^([A-G])([#b]?)(.*)$/.exec(symbol);
    const root = (PITCH[letter] + ACCIDENTAL[accidental] + 12) % 12;
    chordCache.set(symbol, { symbol, root, ...QUALITIES[quality] });
  }
  return chordCache.get(symbol);
}
const midiOf = (name) => {
  const [, letter, accidental, octave] = /^([A-G])([#b]?)(-?\d)$/.exec(name);
  return PITCH[letter] + ACCIDENTAL[accidental] + 12 * (Number(octave) + 1);
};
const mtof = (midi) => 440 * 2 ** ((midi - 69) / 12);

// Where a bar sits in the 32-bar AABA form
function formAt(bar) {
  const c = bar % 32;
  const chorus = Math.floor(bar / 32);
  return {
    chorus,
    c, // bar within the chorus
    part: ["A1", "A2", "B", "A3"][Math.floor(c / 8)],
    p: c % 8, // bar within the 8-bar part
    drumBreak: chorus === 3 && Math.floor(c / 4) % 2 === 1, // the drums' turn in the fours
  };
}

function chartBar(bar) {
  if (bar >= 156) return TAG_CHANGES[Math.min(bar, 159) - 156];
  const { part, p } = formAt(bar);
  if (part === "B") return BRIDGE_CHANGES[p];
  if (part === "A2" && p === 7) return A2_TURN;
  return A_CHANGES[p];
}
function chordAt(bar, beat) {
  const symbols = chartBar(bar).split(" ");
  return parseChord(symbols[Math.floor((beat * symbols.length) / 4)]);
}
const chordAtSlot = (slot) => chordAt(Math.floor(slot / 8), Math.floor((slot % 8) / 2));

// ── The head (the composed melody) ───────────────────────────
// One bar per line, one token per swung 8th: a note, "-" to hold, "." rest.
// The motif: a rest, a three-note climb, and a fall back down ("tick,
// tick, tally"), stated on I, sequenced onto the ii–V, then again on the
// iii–VI and ii–V.
const HEAD_A = [
  ".   F4  Bb4 D5  -   C5  A4  -",
  ".   Ab4 C5  Eb5 -   D5  Ab4 -",
  "G4  -   -   .   Bb4 D5  F5  -",
  "Gb5 -   Eb5 Db5 C5  -   Bb4 Gb4",
  ".   A4  D5  F5  -   Eb5 B4  -",
  ".   G4  C5  Eb5 -   D5  A4  -",
  ".   D5  -   Bb4 -   -   -   -",
  "-   -   .   .   .   .   .   .",
];
const HEAD_A2_TURN = ".   A4  C#5 E5  -   D#5 F#5 -"; // the motif again, turned up into the bridge
const HEAD_BRIDGE = [
  "G5  -   -   F#5 E5  -   C#5 -",
  "D5  -   -   -   .   A4  B4  C#5",
  "Eb5 -   -   Gb5 F5  -   B4  -",
  "Bb4 -   -   -   .   Db5 Eb5 F5",
  "G5  -   E5  -   C#5 -   Bb4 -",
  "A4  -   -   C5  B4  D5  F5  Ab5",
  "G5  -   -   -   Eb5 -   C5  -",
  "D5  -   C5  -   A4  -   .   .",
];
// The tag replaces the last four bars of the head out: the motif twice,
// then the 3rds of the chromatic chords sliding down to the last note.
const HEAD_TAG = [
  ".   A4  D5  F5  -   Eb5 B4  -",
  ".   G4  C5  Eb5 -   D5  A4  -",
  "F5  -   F5  -   Eb5 -   Eb5 -",
  "D5  -   -   -   -   -   -   -",
];

// ── Drum solos (the fours) ───────────────────────────────────
// One-beat drum cells: [offset in 16ths, drum, velocity, tom (0 high - 2 low)]
const DRUM_CELLS = {
  rest: [],
  ghost: [[TRIP, "snare", 0.3], [AND, "snare", 0.5]],
  q: [[0, "snare", 0.8]],
  qK: [[0, "kick", 0.8]],
  tripS: [[0, "snare", 0.7], [TRIP, "snare", 0.35], [AND, "snare", 0.55]],
  tripST: [[0, "snare", 0.7], [TRIP, "tom", 0.5, 0], [AND, "tom", 0.55, 1]],
  tripT: [[0, "tom", 0.7, 0], [TRIP, "tom", 0.6, 1], [AND, "tom", 0.65, 2]],
  kS: [[0, "kick", 0.75], [AND, "snare", 0.6]],
  sK: [[0, "snare", 0.75], [AND, "kick", 0.6]],
  bomb: [[0, "kick", 1], [0, "crash", 0.9], [AND, "snare", 0.5]],
  flam: [[0, "snare", 0.35], [0.18, "snare", 0.85]],
  sixteen: [[0, "snare", 0.6], [1, "snare", 0.35], [2, "snare", 0.45], [3, "snare", 0.6]],
  rideA: [[0, "ride", 0.9], [AND, "ride", 0.5], [AND, "kick", 0.5]],
  tomRoll: [[0, "tom", 0.6, 2], [1, "tom", 0.5, 2], [2, "tom", 0.6, 1], [3, "tom", 0.7, 0]],
};
// Each 4-bar drum solo is a call (always opening on a kick and crash), an
// answer, a development and a launch back into the horn. The hash picks
// one option per bar.
const SOLO_BARS = [
  [["bomb", "tripS", "kS", "tripT"], ["bomb", "tripT", "tripS", "sK"], ["bomb", "sixteen", "tripST", "tripT"], ["bomb", "tripST", "kS", "tripT"]],
  [["tripT", "tripT", "q", "ghost"], ["kS", "sK", "tripST", "ghost"], ["tripST", "tripT", "qK", "ghost"], ["ghost", "tripS", "tripT", "q"]],
  [["flam", "tripS", "flam", "tripT"], ["sixteen", "tripS", "sixteen", "tripT"], ["tripS", "tripT", "tripS", "tripT"], ["rideA", "tripS", "rideA", "tripST"]],
  [["tripS", "tripST", "tripT", "tomRoll"], ["q", "q", "tripS", "tripT"], ["kS", "sK", "tripST", "sixteen"], ["sixteen", "sixteen", "tripT", "tripST"]],
];

// ── Piano comping rhythms ────────────────────────────────────
// [slot, length in slots] per bar. A hit on slot 7 is a "push": it plays
// the next bar's chord early, and the next bar then skips its downbeat.
const COMPS = [
  [[0, 1], [3, 2]], // 0 the Charleston: 1, and-of-2
  [[3, 2], [7, 2]], // 1 and-of-2, push
  [[1, 1], [4, 3]], // 2 and-of-1, 3
  [[0, 4]], // 3 a half note
  [[5, 1], [7, 2]], // 4 and-of-3, push
  [[2, 1], [5, 2]], // 5 2, and-of-3
  [[3, 1], [6, 2]], // 6 and-of-2, 4
  [[0, 1], [3, 1], [5, 1]], // 7 busy
  [[3, 3]], // 8 one long chord on the and-of-2
  [], // 9 lay out
];
const BUSY = [0, 1, 2, 4, 5, 7];
const SPARSE = [3, 8, 9, 6];

// ── Automation ───────────────────────────────────────────────
// [bar, value] points; repeating a bar makes an instant jump.

// Ride cymbal level: light in the first A, full in the horn solo,
// softer for the piano, strongest in the fours
const RIDE = automation([[0, 0.72], [8, 0.85], [32, 0.9], [63, 1], [64, 0.75], [88, 0.92], [96, 1], [128, 0.9], [156, 1]]);
// How often the snare "comps" (chatters under the soloist)
const SNARE_COMP = automation([
  [0, 0], [8, 0], [8, 0.15], [16, 0.3], [31, 0.4], [32, 0.3], [63, 0.85],
  [64, 0.12], [88, 0.4], [95, 0.6], [96, 0.7], [127, 0.8], [128, 0.35], [156, 0.5],
]);
// Chance per beat of a kick "bomb"
const BOMBS = automation([[0, 0], [16, 0.02], [32, 0.04], [63, 0.12], [64, 0.01], [88, 0.06], [96, 0.1], [128, 0.05], [160, 0.06]]);
// How busy the piano comps (0 = lays out). It strolls for the first 8
// bars of the horn solo, and only taps shells under its own solo.
const PIANO_COMP = automation([
  [0, 0.3], [8, 0.3], [8, 0.55], [16, 0.7], [32, 0.7], [32, 0], [40, 0], [40, 0.4], [63, 0.7],
  [64, 0.35], [96, 0.6], [128, 0.55], [160, 0.7],
]);
// How hot the soloists play: longer phrases, shorter rests, higher notes
const HORN_HEAT = automation([[32, 0.3], [40, 0.45], [48, 0.65], [56, 0.85], [64, 1]]);
const PIANO_HEAT = automation([[64, 0.3], [72, 0.5], [80, 0.65], [88, 0.85], [96, 1]]);
// Brightness of the drums and the piano (lowpass cutoffs, in Hz)
const DRUM_TONE = automation(
  [[0, 5200], [8, 6800], [32, 7500], [63, 8500], [64, 6000], [88, 7500], [96, 8500], [128, 7500], [160, 7500]],
  { exponential: true },
);
const PIANO_TONE = automation([[0, 3000], [32, 3200], [64, 4500], [96, 3400], [160, 3400]], { exponential: true });
const LIFT = 5; // drum-solo lift (gain, about +14 dB)
// Lifts the kit while the drums solo in the fours (the band is out, so the
// drums have to fill the room on their own). The cymbals get half of it in dB.
const SOLO_LIFT = automation(
  [96, 104, 112, 120].flatMap((b) => [[b + 4, 1], [b + 4, LIFT], [b + 7.94, LIFT], [b + 8, 1]]),
  { exponential: true },
);
// A short fade at the very end, after the last chord has rung
const FADE = automation([[161, 1], [162, 0.03]], { exponential: true });
// Overall level of each chorus, in dB: the horn solo and the fours push a
// little, and the band lays back for the piano solo. Each change eases in
// over the last bar of the chorus before.
const LEVEL = automation([
  [0, 2.7], [31, 2.7],
  [32, 3.6], [63, 3.6],
  [64, 2.5], [95, 2.5],
  [96, 4], [127, 4],
  [128, 3.2], [160, 3.2],
]);
// The whole band goes through a gentle glue compressor and then a peak
// limiter (see the mixing notes in createSong).
const GLUE = { threshold: -12, ratio: 3, attack: 0.003, release: 0.12 };
const LIMIT = { threshold: -5.5, ratio: 20, attack: 0.001, release: 0.2 };
// Web Audio compressors add "makeup" gain, (1 / the curve's gain at 0 dBFS)
// ^ 0.6. With a hard knee that is exactly this many dB.
const makeupDb = ({ threshold, ratio }) => -0.6 * threshold * (1 - 1 / ratio);

// Instrument levels in dB: the first place to look when balancing.
const MIX = {
  bass: -10, piano: -11, horn: -10, breath: -27,
  ride: -27, wash: -36, hat: -31, snare: -19, snareBody: -23, kick: -11, tom: -12, crash: -31,
};
// The snare and toms are set up for the drum solos; with the band they play softer
const BAND_SNARE = 0.42;
const BAND_TOM = 0.55;

// Deterministic "random" number in [0, 1) for (a, b, c):
// the same bar always plays the same way.
function hash(a, b = 0, c = 0) {
  let h = Math.imul(a + 0x9e37, 0x85ebca6b) ^ Math.imul(b + 0x79b9, 0xc2b2ae35) ^ Math.imul(c + 0x7f4a, 0x27d4eb2f);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}

// ── Note helpers ─────────────────────────────────────────────
const interval = (midi, chord) => (((midi - chord.root) % 12) + 12) % 12;
const inSet = (midi, chord, set) => chord[set].includes(interval(midi, chord));

// The note closest to midi whose interval is in the set (dir picks a side on ties)
function nearest(midi, chord, set = "tones", dir = 0) {
  for (let k = 0; k < 12; k++) {
    for (const m of dir < 0 ? [midi - k, midi + k] : [midi + k, midi - k]) if (inSet(m, chord, set)) return m;
  }
  return midi;
}
// One step up or down the chord's bebop scale
function scaleStep(midi, dir, chord) {
  for (let k = 1; k < 4; k++) if (inSet(midi + dir * k, chord, "bebop")) return midi + dir * k;
  return midi + dir;
}
// The next note beyond midi (never midi itself) in direction dir whose interval is in the set
function beyond(midi, dir, chord, set = "tones") {
  for (let k = 1; k <= 12; k++) if (inSet(midi + dir * k, chord, set)) return midi + dir * k;
  return midi + dir * 12;
}
const toneAbove = (midi, chord) => beyond(midi, 1, chord);

// Rootless piano voicing: of the two shapes, the one whose lowest note
// sits closest to `center`. Going round ii–V–I this alternates the
// shapes by itself, so the voices move by small steps.
function voicing(chord, center = 56, shapes = chord.voicings) {
  let best = null;
  for (const shape of shapes) {
    const base = chord.root + shape[0];
    const low = base + 12 * Math.round((center - base) / 12);
    if (!best || Math.abs(low - center) < Math.abs(best[0] - center)) best = shape.map((iv) => low - shape[0] + iv);
  }
  return best;
}
// Left-hand "shell" under the piano solo: just the 3rd and the 7th
const shell = (chord) => voicing(chord, 52, [[chord.tones[1], chord.tones[3]], [chord.tones[3], chord.tones[1] + 12]]);

// ── The walking bass ─────────────────────────────────────────
// Roots sit between G1 and F#2. A chord's first beat plays its root, its
// last beat leads into the next root (a half step away, a scale step, or
// its fifth), and the beats between head towards it through chord tones.
const placeRoot = (pc) => 31 + ((pc - 31 + 120) % 12);

function walkNote(bar, beat) {
  const here = chordAt(bar, beat);
  const root = placeRoot(here.root);
  if (beat === 0 || chordAt(bar, beat - 1) !== here) return root;
  const next = beat === 3 ? chordAt(bar + 1, 0) : chordAt(bar, beat + 1);
  const target = placeRoot(next.root);
  if (beat === 3 || next !== here) {
    const prev = walkNote(bar, beat - 1);
    const r = hash(bar, beat, 31);
    const fifth = target - 5 >= 28 ? target - 5 : target + 7;
    const step = prev > target ? target + 2 : target - 2;
    const half = prev > target ? target + 1 : target - 1;
    const choices = r < 0.18 ? [fifth, half] : r < 0.32 ? [step, half] : [half, target - (prev > target ? 1 : -1)];
    return choices.find((m) => m !== prev) ?? half;
  }
  // Middle of a whole-bar chord (beats 1 and 2): head for the next bar's root
  const goal = placeRoot(chordAt(bar + 1, 0).root);
  const third = root + here.tones[1];
  const fifth = root + here.tones[2];
  const below = [root - 12 + here.tones[3], root - 12 + here.tones[2]]; // 7th and 5th below
  const r = hash(bar, 0, 32);
  let line;
  if (goal > root + 2) line = r < 0.55 ? [third, fifth] : [root + 2, third]; // climb to it
  else if (goal < root - 2) line = r < 0.6 ? below : [third, root + 2]; // drop down to it
  else line = r < 0.5 ? [root + 2, third] : below; // circle round it
  return line[beat - 1];
}

// ── The line generator (horn and piano solos, piano fills) ───
// Writes one phrase from slot s0 up to (not including) slot s1 into
// `out`, starting near `start`, and returns the last note. Mostly
// running 8ths along the bebop scale, with gestures mixed in:
// triplet turns, enclosures (above, below, then the target on a beat),
// arpeggios up the chord, held notes for air, and (piano only)
// double-time flurries. Phrases end on a chord tone: a quarter note
// on a beat, or a short accented "bop" on an off-beat.
function phrase(out, s0, s1, start, { rnd, e, low, high, legato, doubleTime = false }) {
  const len8 = (slot, n = 1) => slotPos(slot + n) - slotPos(slot);
  const velAt = (slot) => Math.min(1, (0.6 + 0.22 * e + (slot % 2 ? 0.08 : 0)) * (rnd() < 0.12 ? 0.62 : 1));
  const play = (slot, offset, midi, len, vel, flags = {}) => out.push({ pos: slotPos(slot) + offset, midi, len, vel, ...flags });

  let s = s0;
  let p = nearest(start, chordAtSlot(s0));
  let dir = p > (low + high) / 2 ? -1 : 1;
  let run = 0;
  play(s, 0, p, len8(s) * legato, Math.min(1, velAt(s) + 0.06), { start: true, scoop: rnd() < 0.35 });
  s++;

  while (s < s1) {
    const chord = chordAtSlot(s);
    const onBeat = s % 2 === 0;
    const left = s1 - s;
    if (p >= high - 1) dir = -1;
    else if (p <= low + 1) dir = 1;

    if (left === 1) {
      p = beyond(p, dir, chord);
      if (onBeat) play(s, 0, p, len8(s, 2) * 0.9, 0.85, { end: true, fall: rnd() < 0.3 });
      else play(s, 0, p, len8(s) * 0.55, 0.95, { end: true });
      break;
    }
    const r = rnd();
    if (onBeat && left >= 3 && r < 0.06 + 0.1 * e) {
      // Triplet turn: the note above, back, and a half step below
      const up = scaleStep(p, 1, chord);
      play(s, 0, up, TRIP * 0.9, velAt(s));
      play(s, TRIP, p, TRIP * 0.9, velAt(s) * 0.85);
      play(s, AND, p - 1, TRIP * 0.9, velAt(s + 1));
      p -= 1;
      dir = -1;
      s += 2;
    } else if (doubleTime && onBeat && left >= 3 && r < 0.3 && rnd() < 0.3 * e) {
      // Double time: four straight 16ths running down
      for (let i = 0; i < 4; i++) {
        p = scaleStep(p, -1, chord);
        play(s, i, p, 0.9, velAt(s) * 0.9);
      }
      dir = 1;
      s += 2;
    } else if (onBeat && left >= 4 && r > 0.84) {
      // Enclosure: above the target, a half step below it, then the target on the next beat
      const target = nearest(p + 2 * dir, chordAtSlot(s + 2), "tones", dir);
      play(s, 0, scaleStep(target, 1, chord), len8(s) * legato, velAt(s));
      play(s + 1, 0, target - 1, len8(s + 1) * legato, velAt(s + 1));
      play(s + 2, 0, target, len8(s + 2) * legato, velAt(s + 2));
      p = target;
      s += 3;
    } else if (r > 0.72 && r <= 0.84 && left >= 4) {
      // A held note (a quarter, or a syncopated dotted quarter off the beat)
      const n = onBeat ? 2 : 3;
      p = beyond(p, dir, chord, "good");
      play(s, 0, p, len8(s, n) * 0.92, Math.min(1, velAt(s) + 0.05));
      s += n;
    } else if (onBeat && r > 0.62 && r <= 0.72 && left >= 5 && p < high - 9) {
      // Arpeggio up the chord, then turn round and come down the scale
      let m = nearest(p - 2, chord, "tones", -1);
      for (let i = 0; i < 4; i++) {
        play(s + i, 0, m, len8(s + i) * legato, velAt(s + i));
        p = m;
        m = toneAbove(m, chordAtSlot(s + i + 1));
      }
      dir = -1;
      s += 4;
    } else {
      // A step along the bebop scale; on a beat, settle on a note that fits
      p = scaleStep(p, dir, chord);
      if (onBeat && !inSet(p, chord, "good")) p = beyond(p, dir, chord, "good");
      play(s, 0, p, len8(s) * legato, velAt(s));
      run++;
      if (run > 3 && rnd() < 0.3) {
        dir = -dir;
        run = 0;
      }
      s++;
    }
  }
  return p;
}

// A whole solo: phrases with rests between them. Heat (0-1, from an
// automation lane) makes phrases longer, rests shorter, and the line
// sit higher.
function soloLine(fromBar, toBar, seed, { low, high, heat, legato, doubleTime, longest = 14, tail = 1 }) {
  const out = [];
  let n = 0;
  const rnd = () => hash(seed, n++, 977);
  const end = toBar * 8;
  let slot = fromBar * 8 + (rnd() < 0.5 ? 1 : 2); // come in on the and-of-1 or on beat 2
  let pitch = low + 7;
  while (slot < end - tail - 2) {
    const e = heat(slot / 8);
    const stop = Math.min(slot + Math.round(4 + rnd() * 6 + e * longest), end - tail);
    if (stop - slot < 2) break;
    const center = low + (high - low) * (0.3 + 0.45 * e);
    pitch = phrase(out, slot, stop, Math.round((pitch + center) / 2), { rnd, e, low, high, legato, doubleTime });
    slot = stop + Math.round(2 + (1 - e) * 5 + rnd() * 4);
  }
  return out;
}

// The composed head, as notes. fromBar is where the chorus starts.
function headLine(fromBar, { tag = false } = {}) {
  const tokens = [];
  for (let c = 0; c < 32; c++) {
    const { part, p } = formAt(c);
    let line = part === "B" ? HEAD_BRIDGE[p] : part === "A2" && p === 7 ? HEAD_A2_TURN : HEAD_A[p];
    if (tag && c >= 28) line = HEAD_TAG[c - 28];
    tokens.push(...line.trim().split(/\s+/));
  }
  const notes = [];
  tokens.forEach((token, i) => {
    if (token === "-" || token === ".") return;
    let j = i + 1;
    while (tokens[j] === "-") j++;
    let k = j;
    while (tokens[k] === ".") k++;
    const slot = fromBar * 8 + i;
    const len = slotPos(slot + j - i) - slotPos(slot);
    const midi = midiOf(token);
    const start = i === 0 || tokens[i - 1] === ".";
    const final = tag && j >= tokens.length; // the last note of the song rings on
    notes.push({
      pos: slotPos(slot),
      midi,
      len: final ? 30 : len * (len > 3 ? 0.95 : 0.84), // the last note holds about 3 s
      vel: Math.min(1, 0.7 + (i % 2 ? 0.08 : 0) + (len >= 6 ? 0.06 : 0) + (midi >= 77 ? 0.06 : 0)),
      start,
      scoop: start && hash(fromBar + i, 5, 3) < 0.45,
      fall: !final && k - j >= 3 && len >= 6 && hash(fromBar + i, 6, 3) < 0.5,
      final,
    });
  });
  return notes;
}

// Horn backgrounds under the piano solo: long, soft guide tones (3rds and
// 7ths), each one the closest to the last, so the line barely moves.
function backgrounds(fromBar, toBar) {
  const notes = [];
  let prev = 65;
  for (let bar = fromBar; bar < toBar; bar++) {
    const symbols = chartBar(bar).split(" ");
    const beats = 4 / symbols.length;
    symbols.forEach((symbol, k) => {
      const chord = parseChord(symbol);
      let best = null;
      for (const iv of [chord.tones[1], chord.tones[3]]) {
        for (let m = 60; m <= 72; m++) {
          if (interval(m, chord) === iv && (best === null || Math.abs(m - prev) < Math.abs(best - prev))) best = m;
        }
      }
      prev = best;
      notes.push({ pos: bar * 16 + k * beats * 4, midi: best, len: beats * 4 - 0.6, vel: 0.42, start: true });
    });
  }
  return notes;
}

// A short piano answer in a gap of the melody (from the and-of-2 to the and-of-4)
function lick(bar) {
  const out = [];
  let n = 0;
  const rnd = () => hash(bar, n++, 91);
  phrase(out, bar * 8 + 3, bar * 8 + 8, 72, { rnd, e: 0.6, low: 62, high: 82, legato: 0.75 });
  return out.map((note) => ({ ...note, vel: note.vel * 0.72 }));
}

// Group notes by the beat they start in, for the conductor.
function byBeat(notes) {
  const map = new Map();
  for (const note of notes) {
    const beat = Math.floor(note.pos / 4 + 1e-6);
    if (!map.has(beat)) map.set(beat, []);
    map.get(beat).push(note);
  }
  for (const list of map.values()) list.sort((a, b) => a.pos - b.pos);
  return map;
}

// Every horn and piano line in the song, worked out up front.
function buildLines() {
  const headOut = headLine(128, { tag: true });
  const horn = [
    ...headLine(0),
    ...soloLine(32, 64, 11, { low: 63, high: 84, heat: HORN_HEAT, legato: 0.92, tail: 2 }),
    ...backgrounds(88, 96),
    ...headOut,
  ];
  // The fours: four 4-bar horn phrases, hotter each time
  for (const start of [96, 104, 112, 120]) {
    const heat = () => 0.75 + (start - 96) / 160;
    horn.push(...soloLine(start, start + 4, 40 + start, { low: 63, high: 84, heat, legato: 0.92, tail: 2 }));
  }

  const piano = [];
  const solo = soloLine(64, 96, 23, { low: 60, high: 86, heat: PIANO_HEAT, legato: 0.8, doubleTime: true, longest: 18 });
  for (const note of solo) {
    piano.push({ ...note, vel: note.vel * 0.8 });
    // On the bridge the right hand plays in octaves
    if (note.pos >= 80 * 16 && note.pos < 88 * 16) piano.push({ ...note, midi: note.midi - 12, vel: note.vel * 0.55 });
  }
  for (const bar of [7, 31, 135]) piano.push(...lick(bar));
  // Head out: the piano doubles the bridge melody an octave up
  for (const note of headOut) {
    if (note.pos >= 144 * 16 && note.pos < 152 * 16) piano.push({ ...note, midi: note.midi + 12, vel: 0.26 });
  }
  return { horn: byBeat(horn), piano: byBeat(piano) };
}

// The piano's comping rhythm for a bar (before pushes are taken into account)
function compPattern(bar) {
  const density = PIANO_COMP(bar);
  if (density <= 0.01 || bar >= 158 || formAt(bar).drumBreak) return [];
  const pool = hash(bar, 0, 41) < density ? BUSY : SPARSE;
  return COMPS[pool[Math.floor(hash(bar, 1, 42) * pool.length)]];
}
// Does this bar end with a push into the next one?
const pushes = (bar) =>
  compPattern(bar).some(([slot]) => slot === 7) && PIANO_COMP(bar + 1) > 0.01 && !formAt(bar + 1).drumBreak && bar + 1 < 158;
// The hits actually played in a bar
const compHits = (bar) => compPattern(bar).filter(([slot]) => !(slot === 0 && bar > 0 && pushes(bar - 1)));

export function createSong() {
  const { add, dispose } = collector();
  const lines = buildLines();

  // ── Mixing ──────────────────────────────────────────────────
  //   drums ─→ drumBus ─→ drumLift ─→ drumTone ─┐
  //   bass ─→ bassDuck ─→ bassTone ─────────────┤
  //   piano ─→ pianoTone ───────────────────────┼→ out ─→ glue ─→ level ─→ limiter ─→ trim ─→ speakers
  //   horn + breath ─→ hornOut ─────────────────┘
  // One small room reverb, fed by sends: the basement club. The glue
  // compressor rounds off the moments where bass, horn and piano land
  // together. The level gain follows LEVEL and the FADE, and takes off the
  // glue's makeup gain; the limiter then holds the peaks near -5 dBFS,
  // and the trim takes off its makeup. So the compressors only shape the
  // peaks; LEVEL alone sets how loud each chorus is.
  const trim = add(new Tone.Gain(10 ** (-makeupDb(LIMIT) / 20)).toDestination());
  const limiter = add(new Tone.Compressor({ ...LIMIT, knee: 0 }).connect(trim));
  const levelAt = (position) => 10 ** ((LEVEL(position) - makeupDb(GLUE)) / 20) * FADE(position);
  const level = add(new Tone.Gain(levelAt(0)).connect(limiter));
  const glue = add(new Tone.Compressor({ ...GLUE, knee: 0 }).connect(level));
  const out = add(new Tone.Gain(1).connect(glue));
  const room = add(new Tone.Reverb({ decay: 1.9, preDelay: 0.018, wet: 1 }).connect(out));
  const send = (amount) => add(new Tone.Gain(amount).connect(room));

  const drumTone = add(new Tone.Filter({ type: "lowpass", frequency: 7000, rolloff: -12 }));
  const drumBus = add(new Tone.Gain(1));
  const drumLift = add(new Tone.Gain(1)); // follows SOLO_LIFT
  drumBus.chain(drumLift, drumTone, add(new Tone.Panner(0.12)), out);
  drumTone.connect(send(0.14));
  // The cymbals take only half the lift (in dB), so a drum solo is all
  // skins and the top end stays smooth.
  const cymbals = add(new Tone.Gain(1).connect(drumBus));

  // ── Drums ───────────────────────────────────────────────────
  // Ride: a dark, dry metallic FM "ping" (the modulator at an inharmonic
  // 2.41× the carrier) over a short burst of band-passed noise for the wash
  const ridePan = add(new Tone.Panner(0.22).connect(cymbals));
  const ridePing = add(
    new Tone.FMSynth({
      harmonicity: 2.41,
      modulationIndex: 5,
      oscillator: { type: "sine" },
      modulation: { type: "sine" },
      envelope: { attack: 0.001, decay: 1.4, sustain: 0, release: 0.4 },
      modulationEnvelope: { attack: 0.001, decay: 0.3, sustain: 0.35, release: 0.4 },
      volume: MIX.ride,
    }),
  );
  ridePing.chain(add(new Tone.Filter(1400, "highpass")), ridePan);
  const rideWash = add(
    new Tone.NoiseSynth({
      noise: { type: "white" },
      envelope: { attack: 0.001, decay: 0.32, sustain: 0, release: 0.1 },
      volume: MIX.wash,
    }),
  );
  rideWash.chain(add(new Tone.Filter({ type: "bandpass", frequency: 5200, Q: 0.8 })), ridePan);

  // Hi-hat played with the foot on 2 and 4: a short "chick"
  const hat = add(
    new Tone.NoiseSynth({
      noise: { type: "white" },
      envelope: { attack: 0.001, decay: 0.04, sustain: 0, release: 0.02 },
      volume: MIX.hat,
    }),
  );
  hat.chain(add(new Tone.Filter(5000, "highpass")), cymbals);

  // A soft snare: pink noise for the wires, a little drum body under it
  const snareNoise = add(
    new Tone.NoiseSynth({
      noise: { type: "pink" },
      envelope: { attack: 0.002, decay: 0.5, sustain: 0, release: 0.08 },
      volume: MIX.snare,
    }),
  );
  snareNoise.chain(add(new Tone.Filter({ type: "bandpass", frequency: 2400, Q: 0.7 })), drumBus);
  const snareBody = add(
    new Tone.MembraneSynth({
      pitchDecay: 0.015,
      octaves: 1.5,
      envelope: { attack: 0.001, decay: 0.3, sustain: 0, release: 0.06 },
      volume: MIX.snareBody,
    }).connect(drumBus),
  );

  // Kick: feathered very softly on every beat, and the odd loud "bomb"
  const kick = add(
    new Tone.MembraneSynth({
      pitchDecay: 0.03,
      octaves: 3,
      envelope: { attack: 0.002, decay: 0.38, sustain: 0, release: 0.1 },
      volume: MIX.kick,
    }).connect(drumBus),
  );
  const tom = add(
    new Tone.MembraneSynth({
      pitchDecay: 0.05,
      octaves: 1.6,
      envelope: { attack: 0.002, decay: 0.8, sustain: 0, release: 0.15 },
      volume: MIX.tom,
    }).connect(drumBus),
  );
  const TOMS = ["C3", "G2", "D2"]; // high, middle and floor tom
  const crash = add(
    new Tone.NoiseSynth({
      noise: { type: "white" },
      envelope: { attack: 0.002, decay: 0.4, sustain: 0.22, release: 1.2 },
      volume: MIX.crash,
    }),
  );
  crash.chain(add(new Tone.Filter(2600, "highpass")), cymbals);

  // ── Upright bass: a saw through a lowpass that snaps open on the
  //    pluck and closes to a round, woody tone ───────────────────
  const bassDuck = add(new Tone.Gain(1));
  const bassTone = add(new Tone.Filter({ type: "lowpass", frequency: 1800, rolloff: -12 }));
  const bass = add(
    new Tone.MonoSynth({
      oscillator: { type: "sawtooth" },
      envelope: { attack: 0.01, decay: 0.3, sustain: 0.62, release: 0.07 },
      filter: { type: "lowpass", rolloff: -24, Q: 0.8 },
      filterEnvelope: { attack: 0.006, decay: 0.16, sustain: 0.25, release: 0.1, baseFrequency: 110, octaves: 2.3, exponent: 2 },
      volume: MIX.bass,
    }),
  );
  bass.chain(bassDuck, bassTone, out);
  bassTone.connect(send(0.04));

  // The bass dips a little under each kick bomb so the two don't pile up.
  function duck(time, depth) {
    const g = bassDuck.gain;
    g.cancelAndHoldAtTime(Math.max(0, time - 0.01));
    g.linearRampToValueAtTime(depth, time);
    g.linearRampToValueAtTime(1, time + 0.2);
  }

  // ── Piano: 1:1 FM, bright on the hammer and mellowing as the
  //    modulation dies away ─────────────────────────────────────
  const pianoTone = add(new Tone.Filter({ type: "lowpass", frequency: 3000, rolloff: -12 }));
  const pianoPan = add(new Tone.Panner(-0.25));
  const piano = add(
    new Tone.PolySynth(Tone.FMSynth, {
      harmonicity: 1,
      modulationIndex: 2.4,
      oscillator: { type: "sine" },
      modulation: { type: "triangle" },
      envelope: { attack: 0.003, decay: 1.6, sustain: 0.12, release: 0.5 },
      modulationEnvelope: { attack: 0.003, decay: 0.35, sustain: 0.18, release: 0.4 },
      volume: MIX.piano,
    }),
  );
  // Chords, a solo line in octaves and releasing notes can overlap a lot;
  // unused voices cost nothing.
  piano.maxPolyphony = 40;
  piano.chain(pianoTone, pianoPan, out);
  pianoPan.connect(send(0.22));

  // ── Muted horn: a saw whose filter blooms open on each note, a
  //    nasal peak around 1.5 kHz like a harmon mute, no low end, a
  //    puff of breath noise on the attack, and vibrato on long notes ──
  const hornOut = add(new Tone.Gain(1));
  const vibrato = add(new Tone.Vibrato({ frequency: 5.3, depth: 0 }));
  const horn = add(
    new Tone.MonoSynth({
      oscillator: { type: "sawtooth" },
      envelope: { attack: 0.03, decay: 0.25, sustain: 0.75, release: 0.09 },
      filter: { type: "lowpass", rolloff: -24, Q: 1.5 },
      filterEnvelope: { attack: 0.05, decay: 0.3, sustain: 0.55, release: 0.12, baseFrequency: 420, octaves: 2.6, exponent: 2 },
      portamento: 0.015,
      volume: MIX.horn,
    }),
  );
  horn.chain(
    add(new Tone.Filter({ type: "highpass", frequency: 380, rolloff: -12 })),
    add(new Tone.Filter({ type: "peaking", frequency: 1500, Q: 1.6, gain: 7 })),
    add(new Tone.Filter({ type: "lowpass", frequency: 4200, rolloff: -12 })),
    vibrato,
    hornOut,
  );
  const breath = add(
    new Tone.NoiseSynth({
      noise: { type: "pink" },
      envelope: { attack: 0.006, decay: 0.09, sustain: 0.08, release: 0.06 },
      volume: MIX.breath,
    }),
  );
  breath.chain(add(new Tone.Filter({ type: "bandpass", frequency: 1900, Q: 0.9 })), hornOut);
  hornOut.chain(add(new Tone.Panner(0.08)), out);
  hornOut.connect(send(0.3));

  function hornNote(time, note) {
    const dur = steps(note.len);
    const detune = horn.detune;
    // A new phrase starts in tune, or with a little scoop up into the note
    // (the detune moves only while the horn is silent, before the attack).
    if (note.start) {
      detune.cancelAndHoldAtTime(Math.max(0, time - 0.02));
      detune.linearRampToValueAtTime(note.scoop ? -90 : 0, Math.max(0, time - 0.002));
      if (note.scoop) detune.linearRampToValueAtTime(0, time + 0.09);
    }
    horn.triggerAttackRelease(mtof(note.midi), dur, time, Math.min(0.85, note.vel)); // capped: the loudest notes stack on downbeats
    breath.triggerAttackRelease(Math.min(dur, 1.2), time, (note.start ? 0.8 : 0.28) * note.vel);
    // Vibrato: none on short notes, fading in on long ones
    const depth = vibrato.depth;
    depth.cancelAndHoldAtTime(time);
    depth.linearRampToValueAtTime(0, time + 0.03);
    if (dur > 0.38) {
      depth.linearRampToValueAtTime(0, time + 0.22);
      depth.linearRampToValueAtTime(note.final ? 0.2 : 0.14, time + Math.min(dur, 0.8));
    }
    // A "fall": the end of the note slides down as it dies away
    if (note.fall && dur > 0.3) {
      detune.cancelAndHoldAtTime(time + dur * 0.6);
      detune.linearRampToValueAtTime(-450, time + dur + 0.1);
    }
  }

  // ── Drums, one beat at a time ──────────────────────────────
  // Hits are { off (16ths after the beat), kind, vel, tom }. Each drum
  // plays at most once per moment (the loudest wins), in time order.
  function playDrums(time, hits, solo = false) {
    hits.sort((a, b) => a.off - b.off || b.vel - a.vel);
    const last = {};
    for (const { off, kind, vel, tom: which } of hits) {
      if (last[kind] !== undefined && off - last[kind] < 0.05) continue;
      last[kind] = off;
      const t = time + steps(off);
      const scale = { snare: solo ? 1 : BAND_SNARE, tom: solo ? 1 : BAND_TOM, kick: solo ? 0.75 : 1 }[kind] ?? 1;
      const v = Math.min(1, vel * scale);
      if (kind === "ride") {
        ridePing.triggerAttackRelease("C5", 0.6, t, v);
        rideWash.triggerAttackRelease(0.25, t, v * 0.8);
      } else if (kind === "hat") hat.triggerAttackRelease(0.04, t, v);
      else if (kind === "snare") {
        snareNoise.triggerAttackRelease(0.3, t, v);
        snareBody.triggerAttackRelease("D3", 0.2, t, v * 0.7);
      } else if (kind === "kick") {
        kick.triggerAttackRelease("A1", 0.2, t, v);
        if (v > 0.4) duck(t, 1 - v * 0.45);
      } else if (kind === "tom") tom.triggerAttackRelease(TOMS[which ?? 0], 0.5, t, v);
      else if (kind === "crash") crash.triggerAttackRelease(0.9, t, v);
    }
  }

  function drumsBeat(time, bar, beat, form) {
    const hits = [];
    const hit = (off, kind, vel, which) => hits.push({ off, kind, vel, tom: which });
    const h = (salt) => hash(bar, beat, salt);
    const pos = bar + beat / 4;

    // The last chord: crash and kick, then a soft roll on the ride
    if (bar === 159) {
      if (beat === 0) {
        hit(0, "crash", 0.8);
        hit(0, "kick", 0.75);
        hit(0, "ride", 0.6);
      } else {
        for (let i = 0; i < 4; i++) hit(i, "ride", 0.32 - beat * 0.06 + 0.04 * h(i));
      }
      return playDrums(time, hits);
    }

    // The drums' turn in the fours: a little solo built from cells, over
    // a soft ride and the hi-hat on 2 and 4 to keep the time. The whole
    // kit is lifted in these bars (SOLO_LIFT).
    if (form.drumBreak) {
      const turn = Math.floor(form.c / 8); // 0-3: each solo hits a bit harder
      const options = SOLO_BARS[bar % 4];
      const cells = options[Math.floor(hash(bar, turn, 61) * options.length)];
      for (const [off, kind, vel, which] of DRUM_CELLS[cells[beat]]) hit(off, kind, vel * (0.9 + 0.05 * turn), which);
      hit(0, "ride", 0.62 + 0.06 * h(1));
      if (beat % 2) {
        hit(AND, "ride", 0.4);
        hit(0, "hat", 0.6);
      }
      return playDrums(time, hits, true);
    }

    // The time: the ride's "ding, ding-a ding, ding-a", the hi-hat on 2
    // and 4, and the kick feathered on every beat (felt more than heard)
    const ride = RIDE(pos) * (0.9 + 0.1 * h(1));
    hit(0, "ride", (beat % 2 ? 0.78 : 0.64) * ride);
    if (beat % 2 && h(2) > 0.06) hit(AND, "ride", 0.48 * ride);
    else if (!(beat % 2) && h(3) < 0.05) hit(AND, "ride", 0.4 * ride);
    if (beat % 2) hit(0, "hat", 0.65);
    hit(0, "kick", 0.13 + 0.03 * h(4));

    // Crashes at the top of each chorus, the bridges, and the horn's
    // entries in the fours
    if (beat === 0 && form.p === 0 && bar < 156) {
      if (form.c === 0) hit(0, "crash", bar === 0 ? 0.4 : 0.75);
      else if (form.c === 16 || form.chorus === 3) hit(0, "crash", 0.5);
      if (bar > 0) hit(0, "kick", 0.6);
    }

    // Band hits on the chromatic chords of the tag
    if (bar === 158) {
      hit(0, "snare", 0.5);
      hit(0, "kick", 0.55);
      return playDrums(time, hits);
    }

    // Fills at the end of each 8-bar part. The last one in a chorus is
    // bigger and lands on a crash at the top of the next.
    const lastOfChorus = form.c === 31;
    const filling = form.p === 7 && (lastOfChorus ? beat >= 2 : beat === 3);
    if (filling) {
      const soft = bar === 7 ? 0.6 : 1;
      if (lastOfChorus && beat === 2) for (const [off, kind, vel] of DRUM_CELLS.tripS) hit(off, kind, vel * 0.7);
      else if (lastOfChorus) {
        hit(0, "snare", 0.6);
        hit(TRIP, "tom", 0.5, 0);
        hit(AND, "tom", 0.6, 1);
        hit(AND, "kick", 0.7);
      } else {
        hit(0, "snare", 0.32 * soft);
        hit(TRIP, "snare", 0.24 * soft);
        hit(AND, "snare", 0.5 * soft);
        if (h(8) < 0.5 && bar !== 7) hit(AND, "kick", 0.55);
      }
      return playDrums(time, hits);
    }

    // Snare comping: quiet chatter on the triplet partials, answering the soloist
    const chatter = SNARE_COMP(pos);
    if (h(5) < chatter * 0.4) hit(AND, "snare", 0.2 + 0.25 * h(6));
    if (h(7) < chatter * 0.18) hit(TRIP, "snare", 0.16 + 0.14 * h(9));
    if (h(10) < chatter * 0.08) hit(0, "snare", 0.3);
    // Kick bombs
    if (h(11) < BOMBS(pos)) hit(h(12) < 0.6 ? AND : 0, "kick", 0.55 + 0.3 * h(13));
    playDrums(time, hits);
  }

  // ── Bass, one beat at a time ───────────────────────────────
  const bassNote = (time, midi, dur, vel) => bass.triggerAttackRelease(mtof(midi), dur, time, vel);

  function bassBeat(time, bar, beat, form, section) {
    if (form.drumBreak) return;
    if (bar === 159) {
      if (beat === 0) bassNote(time, 34, 3, 0.95); // a low B flat to end on
      return;
    }
    const vel = 0.78 + 0.12 * hash(bar, beat, 21) + (beat === 0 ? 0.06 : 0);
    // The first A of the song is "in two": roots and fifths on 1 and 3,
    // with a ghosted pickup now and then
    if (section.type === "head" && !section.out && form.part === "A1") {
      const here = chordAt(bar, beat - (beat % 2));
      const root = placeRoot(here.root);
      if (beat % 2 === 0) {
        const changed = beat === 2 && here !== chordAt(bar, 0);
        const fifth = root + 7 > 45 ? root - 5 : root + 7;
        bassNote(time, beat === 0 || changed ? root : fifth, steps(7.2), vel);
      } else if (hash(bar, beat, 22) < 0.35) {
        const next = placeRoot(chordAt(bar + (beat === 3 ? 1 : 0), (beat + 1) % 4).root);
        bassNote(time + steps(AND), beat === 3 ? next - 1 : root, steps(1.1), 0.35);
      }
      return;
    }
    // Walking: a quarter note on every beat. Sometimes the last beat of a
    // bar gets a ghosted triplet "skip" (the same note again, softly).
    const note = walkNote(bar, beat);
    const skip = beat === 3 && hash(bar, beat, 23) < 0.08 + 0.15 * SNARE_COMP(bar);
    bassNote(time, note, steps(skip ? 2.3 : 3.7), vel);
    if (skip) bassNote(time + steps(AND), note, steps(1.1), 0.36);
  }

  // ── Piano, one beat at a time ──────────────────────────────
  // A chord is rolled very slightly from the bottom up (6 ms a note), like
  // real fingers; it also stops the voices from peaking all at once.
  const pianoChord = (notes, dur, time, vel) =>
    notes.forEach((m, i) => piano.triggerAttackRelease(mtof(m), dur, time + i * 0.006, vel * (i === notes.length - 1 ? 1 : 0.85)));
  function pianoBeat(time, bar, beat, form, section) {
    if (form.drumBreak) return;
    const b = bar * 4 + beat;
    // Lines: the solo, the fills, the melody doubling
    for (const note of lines.piano.get(b) ?? []) {
      piano.triggerAttackRelease(mtof(note.midi), steps(note.len), time + steps(note.pos - b * 4), Math.min(1, note.vel));
    }
    // The tag: a chord on every beat, then the last chord, rolled
    if (bar === 158) {
      pianoChord(voicing(chordAt(bar, beat)), steps(2.4), time, 0.55);
      return;
    }
    if (bar === 159) {
      if (beat === 0) [46, 53, 60, 62, 67, 72].forEach((m, i) => piano.triggerAttackRelease(mtof(m), 3.2, time + i * 0.035, 0.5));
      return;
    }
    // Comping: rootless voicings (just shells under its own solo)
    const soloing = section.type === "pianoSolo";
    for (const [slot, length] of compHits(bar)) {
      if (Math.floor(slot / 2) !== beat) continue;
      const push = slot === 7 && pushes(bar);
      const chord = push ? chordAt(bar + 1, 0) : chordAt(bar, beat);
      let n = length;
      if (!push) while (n > 1 && chordAtSlot(bar * 8 + slot + n - 1) !== chord) n--; // stop at a chord change
      const dur = steps(slotPos(slot + n) - slotPos(slot)) * (n === 1 ? 0.55 : 0.85);
      const vel = (soloing ? 0.3 : 0.46) + 0.1 * hash(bar, slot, 44) + (push ? 0.06 : 0);
      const notes = soloing ? shell(chord) : voicing(chord);
      pianoChord(notes, dur, time + (slot % 2 ? steps(AND) : 0), vel);
    }
  }

  // ── Horn, one beat at a time ───────────────────────────────
  function hornBeat(time, bar, beat) {
    const b = bar * 4 + beat;
    let last = -1;
    for (const note of lines.horn.get(b) ?? []) {
      if (note.pos <= last + 1e-6) continue; // never two notes at once on a mono synth
      last = note.pos;
      hornNote(time + steps(note.pos - b * 4), note);
    }
  }

  // ── The conductor: runs on every 16th note ──────────────────
  add(
    everyStep(({ time, bar, step }) => {
      if (bar >= info.length) return;
      const section = sectionAt(info, bar);
      const position = bar + step / 16;

      // Follow the automation lanes.
      const glide = steps(1);
      drumTone.frequency.rampTo(DRUM_TONE(position), glide, time);
      pianoTone.frequency.rampTo(PIANO_TONE(position), glide, time);
      level.gain.rampTo(levelAt(position), glide, time);
      // The drum lift looks one 16th ahead, so it is fully up by the
      // first hit of a drum solo and back down by the band's return.
      const lift = SOLO_LIFT(position + 1 / 16);
      drumLift.gain.rampTo(lift, glide, time);
      cymbals.gain.rampTo(1 / Math.sqrt(lift), glide, time);

      // After the last chord (bar 159) nothing new starts: it just rings.
      // Everything else happens once a beat (swung 8ths are offsets from it).
      if (bar > 159 || step % 4 !== 0) return;
      const beat = step / 4;
      const form = formAt(bar);
      drumsBeat(time, bar, beat, form);
      bassBeat(time, bar, beat, form, section);
      pianoBeat(time, bar, beat, form, section);
      hornBeat(time, bar, beat);
    }),
  );

  return dispose;
}
