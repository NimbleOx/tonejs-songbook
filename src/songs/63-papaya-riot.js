// ─────────────────────────────────────────────────────────────
//  Papaya Riot: moombahton in B♭ minor, 104 bpm.
//
//  A street party that got out of hand: a dem-bow beat (kick on
//  every beat, the snare pushing on the "3+3+2"), a sub bass that
//  dives and slides, and a tune on a marimba that a brass section
//  keeps shouting back at. Just over four minutes (bar numbers
//  count from 0, like info.sections and the automation lanes; the
//  player shows +1):
//
//    0   Intro      the beat behind a wall, hand percussion joining; the marimba teases the hook
//    8   Hook       the whole tune on the marimba over the dem-bow; the brass tags its phrases
//    24  Build      snare roll, riser, the marimba climbing, a one-beat gap with a marimba pickup
//    28  Drop       the growl bass arrives; marimba and brass trade two bars each
//    44  Breakdown  marimba and handclaps alone in D♭ major, then a flute sings over them
//    60  Build 2    the kick comes back muffled, brass on the tresillo, toms, a rising siren
//    68  Drop 2     a whining synth lead takes the tune; the marimba plays a montuno under it
//    84  Riot       everyone: marimba and lead in unison, brass fanfares, the flute on top
//    100 Outro      back to the marimba and the beat, a last cadence and a button
//
//  Harmony: B♭m → G♭ → D♭ → A♭, then B♭m → G♭ → E♭m → F (the major
//  V, borrowed for the turnaround), a bar each. The breakdown moves
//  to the relative major: D♭ → A♭ → B♭m → G♭ and on round to a held F.
//  The tune only uses the notes the two keys share, so the same
//  hook turns sunny when the chords do.
//
//  The marimba, trumpets, trombones, flute, vibraphone, handclaps,
//  congas, shaker, claves, woodblock, rim, toms and crash are
//  recordings (see src/lib/samples.js) and play with a player's feel,
//  a few milliseconds behind the beat. The kick, snare, hat, sub,
//  growl bass and the whining lead are machines, on the grid.
//
//  One conductor function runs on every 16th note (at the bottom)
//  and works everything out from the bar and step, so you can jump
//  to any section and it plays right.
// ─────────────────────────────────────────────────────────────
import * as Tone from "tone";
import { automation, collector, everyStep, hit, lineAt, noteAt, sectionAt, steps } from "../lib/music.js";
import { kit, loadSamples, sampler } from "../lib/samples.js";

// The three drops share one function; each says who plays what:
//   marimba  "hook" (the tune), "trade" (two bars of tune, two of comping) or "counter" (the montuno)
//   brass    "trade" (fanfares in the marimba's gaps), "stabs" (off-beat skanks) or "riot" (both)
//   lead     how loud the whining lead plays the tune (0 = not at all)
//   bass     which bass line each 8-bar half plays (see BASS)
export const info = {
  title: "Papaya Riot",
  description:
    "Moombahton in B♭ minor: a dem-bow beat, a diving sub with a growl on top, and a marimba hook that trades shouts with a brass section.",
  style: "Moombahton", // a short label for the song list
  bpm: 104,
  tags: ["playful", "bass-heavy", "global", "dance", "fable-5-2-extra"],
  length: 108, // bars: 108 × 240 / 104 ≈ 4:09
  sections: [
    { name: "Intro", start: 0, type: "intro" },
    { name: "Hook", start: 8, type: "hook" },
    { name: "Build", start: 24, type: "build" },
    { name: "Drop", start: 28, type: "drop", marimba: "trade", brass: "trade", lead: 0, bass: ["A", "A"] },
    { name: "Breakdown", start: 44, type: "breakdown" },
    { name: "Build 2", start: 60, type: "build" },
    { name: "Drop 2", start: 68, type: "drop", marimba: "counter", brass: "stabs", lead: 1, bass: ["A", "B"] },
    { name: "Riot", start: 84, type: "drop", marimba: "hook", brass: "riot", lead: 0.72, flute: true, bass: ["B", "B"] },
    { name: "Outro", start: 100, type: "outro" },
  ],
};

// Levels in dB, one per instrument: the first place to look when balancing.
// (One line: the measuring harness solos parts by rewriting it.)
const VOLUME = { kick: -7.5, snare: -12, body: -17, rim: -15, hat: -29, claps: -15, shaker: -22, congas: -8, claves: -14, wood: -13, toms: -7, crash: -14, sub: -11.5, growl: -21.5, marimba: -3, trumpets: -8.5, trombones: -9.5, vibes: -10, flute: -5.5, lead: -12, riser: -26 };

// ── Harmony ──────────────────────────────────────────────────
// degree: the root's step in the B♭ minor scale (B♭ = 0, C = 1, D♭ = 2 ...)
// tones:  the chord's notes as pitch classes (C = 0), root first
// major:  F is the major V, so over it the scale's A♭ becomes A
const CHORDS = {
  Bbm: { name: "Bbm", degree: 0, tones: [10, 1, 5] },
  Gb: { name: "Gb", degree: 5, tones: [6, 10, 1] },
  Db: { name: "Db", degree: 2, tones: [1, 5, 8] },
  Ab: { name: "Ab", degree: 6, tones: [8, 0, 3] },
  Ebm: { name: "Ebm", degree: 3, tones: [3, 6, 10] },
  F: { name: "F", degree: 4, tones: [5, 9, 0], major: true },
};
const named = (names) => names.split(" ").map((name) => CHORDS[name]);
const PROGRESSION = {
  main: named("Bbm Gb Db Ab Bbm Gb Ebm F"),
  breakdown: named("Db Ab Bbm Gb Db Ab Gb Ab Gb Ab Bbm Db Gb Ab F F"),
  build: named("Gb Ab F F"),
  build2: named("Bbm Bbm Gb Gb Ebm Ebm F F"),
  outro: named("Bbm Gb Db Ab Bbm F Bbm Bbm"),
};
function chordAt(section) {
  const sb = section.bar;
  if (section.type === "breakdown") return PROGRESSION.breakdown[sb];
  if (section.type === "build") return (section.bars === 4 ? PROGRESSION.build : PROGRESSION.build2)[sb];
  if (section.type === "outro") return PROGRESSION.outro[sb];
  return PROGRESSION.main[sb % 8];
}

// B♭ natural minor, in semitones above B♭. The bass is written in scale steps
// above the chord root, so one pattern fits every chord and stays in key.
const SCALE = [0, 2, 3, 5, 7, 8, 10];
const BB1 = 34; // MIDI note number
function degreeToMidi(degree, chord) {
  const i = ((degree % 7) + 7) % 7;
  return BB1 + 12 * Math.floor(degree / 7) + (chord.major && i === 6 ? 11 : SCALE[i]);
}

// ── Bass ─────────────────────────────────────────────────────
// One character per 16th: digits are scale steps above the root (1 = root,
// 3 = third, 5 = fifth, 7 = seventh, 8 = octave), b = one step below the root,
// R = the root, diving into it from an octave above,
// E = the octave, falling back down to the root as it rings,
// "-" holds and "." is silence. The lines sit on the tresillo (3+3+2), locked
// to the dem-bow, and the second half of each bar is where they sing.
const BASS_STEPS = { 1: 0, R: 0, 3: 2, 5: 4, 7: 6, 8: 7, E: 7, b: -1 };
const BASS = {
  // The Hook's line: lighter, leaving room for the tune (two bars, alternating)
  hook: ["1--. ..1- 1-.. ..5-", "1--. ..1- 1-.5 -.8."],
  // The drops, a bar per chord of the 8-bar progression
  A: [
    "R-.1 -.1- 1-.1 -.5-",
    "1-.1 -.1- 8-.7 -.5-",
    "1-.1 -.1- 1-.1 -.3-",
    "1-.1 -.1- 5-.3 -.b-",
    "R-.1 -.1- 1-.1 -.5-",
    "1-.1 -.1- 8-.7 -.5-",
    "1-.1 -.1- 3-.5 -.8-",
    "1-.1 -.1- 1.1. E---",
  ],
  // Busier, for Drop 2's second half and the Riot: more octaves and walks
  B: [
    "R-.1 -.1- 1-.8 -.5-",
    "1-.1 -.5- 8-.7 -.5-",
    "1-.1 -.1- 3-.5 -.8-",
    "1-.1 -.1- 5-.3 -.b-",
    "R-.1 -.1- 1-.8 -.5-",
    "1-.1 -.5- 8-.7 -.5-",
    "1-.3 -.5- 8-.5 -.3-",
    "1-.1 -.1- 1.11 E---",
  ],
  pulse: "1.1. 1.1. 1.1. 1.1.", // Build 2: plain 8ths
};

// ── Drums and percussion ─────────────────────────────────────
const KICK = "x... x... x... x...";
const SNARE = "...o ..x. ...o ..x."; // the dem-bow: a push before beat two, a crack after it
const HATS = "..x. ..x. ..x. ..x.";
const CLAPS = ".... ..x. .... ..x."; // handclaps double the snare's cracks
const CLAVES = "x..x ..x. ..x. x..."; // son clave, 3-2
const SHAKER = [0.5, 0.25, 0.85, 0.3]; // how hard each 16th of a beat is
// Congas: h = high (a slap), m = middle, l = low (open tone)
const CONGAS = {
  A: ["..h. ..ll ..h. .m.l", "..h. ..ll .hh. .m.l"],
  B: ["..h. .mll ..h. lm.l", "..h. ..ll .hh. mlml"],
};
// Woodblock: a = as recorded, b = a fourth up
const WOOD = ["..a. .... ..a. .b..", ".... ..a. .b.. ..ab"];
// Tom fills (the second half of a bar, or a whole one): h and t = rack tom, high and as recorded;
// l and L = floor tom, as recorded and low
const FILLS = {
  A: ".... .... h.ht .tll",
  B: ".... .... hht. ttlL",
  roll: "h.h. t.t. hhtt llLL",
};
const TOMS = { h: ["tom", 1.2], t: ["tom", 1], l: ["tomLow", 1], L: ["tomLow", 0.85] };

// ── The hook (marimba) ───────────────────────────────────────
// Eight bars, one note per 16th ("-" holds, "." is silence): a call over
// B♭m G♭ D♭ A♭, then an answer over B♭m G♭ E♭m F that climbs and comes down
// the F7 arpeggio. Its accents fall on the tresillo, like the bass.
const HOOK = `
  F5  .   .   F5  .   .   Eb5 .   Db5 .   Bb4 Db5 .   .   Eb5 .
  Db5 -   -   Bb4 .   .   Db5 .   Eb5 .   .   Db5 .   .   Bb4 .
  F5  .   .   F5  .   .   Ab5 .   F5  .   Eb5 F5  .   .   Ab5 .
  Bb5 -   -   Ab5 .   .   F5  .   Eb5 -   -   -   .   .   C5  Eb5
  F5  .   .   F5  .   .   Eb5 .   Db5 .   Bb4 Db5 .   .   Eb5 .
  Db5 -   -   Bb4 .   .   Db5 .   Gb5 .   .   F5  .   .   Db5 .
  Eb5 .   .   Gb5 .   .   Bb5 .   Ab5 .   Gb5 Eb5 .   .   Gb5 .
  F5  .   F5  A5  .   .   C6  .   A5  .   F5  .   Eb5 .   C5  .`;

// The montuno the marimba plays under the lead and the brass: chord notes on
// the tresillo. r = root, t = third, f = fifth, o = the root an octave up.
const MONTUNO = ["r..f ..o. t..f ..o.", "r..f ..o. f.t. o.f."];

// The breakdown's tune: the same shapes, turned to D♭ major (8 bars)
const BREAK_TUNE = `
  F5  .   .   Ab5 .   .   F5  .   Eb5 .   Db5 .   .   .   Ab4 .
  C5  .   .   Eb5 .   .   C5  .   Ab4 .   .   .   .   .   Eb5 .
  Db5 .   .   F5  .   .   Db5 .   Bb4 .   Db5 .   .   .   F5  .
  Gb5 .   .   F5  .   .   Db5 .   Bb4 .   .   .   .   .   .   .
  F5  .   .   Ab5 .   .   F5  .   Eb5 .   Db5 .   .   .   Ab4 .
  C5  .   .   Eb5 .   .   Ab5 .   Eb5 .   .   .   C5  .   Eb5 .
  Db5 .   .   Gb5 .   .   Bb5 .   Ab5 .   Gb5 .   .   .   Db5 .
  Eb5 .   .   Ab5 .   .   C6  .   Bb5 .   Ab5 .   Eb5 .   .   .`;

// What the marimba plays in the builds: two notes of each chord, low and high
const BUILD_FIGURE = "a..a ..b. a..a ..b.";
const BUILD_NOTES = { Bbm: ["F5", "Bb5"], Gb: ["Db5", "Gb5"], Ab: ["Eb5", "Ab5"], Ebm: ["Gb5", "Bb5"], F: ["A5", "C6"] };
const PICKUP = { 13: "Bb4", 14: "Db5", 15: "Eb5" }; // alone in the gap before the first drop

// ── The flute ────────────────────────────────────────────────
// The breakdown's second half: a slow counter-melody over G♭ A♭ B♭m D♭,
// G♭ A♭ F F, ending on a climb up the F7 arpeggio into the build (8 bars)
const FLUTE_BREAK = `
  Bb5 -   -   -   -   -   Ab5 -   Gb5 -   -   -   .   .   Db5 Gb5
  Ab5 -   -   -   -   -   -   -   .   .   Eb5 -   Ab5 -   C6  -
  Db6 -   -   -   -   -   C6  -   Bb5 -   -   -   .   .   F5  Bb5
  Ab5 -   -   -   -   -   -   -   F5  -   -   -   .   .   .   .
  Bb5 -   -   -   -   -   Ab5 -   Gb5 -   -   -   .   .   Bb5 Db6
  Eb6 -   -   -   -   -   Db6 -   C6  -   -   -   Ab5 -   C6  -
  C6  -   -   -   -   -   -   -   A5  -   -   -   -   -   .   .
  F5  -   A5  -   C6  -   Eb6 -   F6  -   -   -   -   -   -   -`;
// The Riot: a descant in long notes above everything (8 bars)
const FLUTE_RIOT = `
  F6  -   -   -   -   -   -   -   Eb6 -   -   -   Db6 -   -   -
  Bb5 -   -   -   -   -   -   -   .   .   .   .   Bb5 -   Db6 -
  F6  -   -   -   -   -   -   -   Ab6 -   -   -   F6  -   -   -
  Eb6 -   -   -   -   -   -   -   -   -   -   -   .   .   .   .
  F6  -   -   -   -   -   -   -   Eb6 -   -   -   Db6 -   -   -
  Gb6 -   -   -   -   -   -   -   F6  -   -   -   Db6 -   -   -
  Eb6 -   -   -   -   -   Gb6 -   -   -   -   -   Eb6 -   -   -
  F6  -   -   -   -   -   -   -   A5  -   C6  -   F6  -   -   -`;

// ── The lead ─────────────────────────────────────────────────
// The hook again, but sung: every note held into the next, so the synth
// slides between them (8 bars).
const LEAD = `
  F5  -   -   F5  -   -   Eb5 -   Db5 -   Bb4 Db5 -   -   Eb5 -
  Db5 -   -   Bb4 -   -   Db5 -   Eb5 -   -   Db5 -   -   Bb4 -
  F5  -   -   F5  -   -   Ab5 -   F5  -   Eb5 F5  -   -   Ab5 -
  Bb5 -   -   Ab5 -   -   F5  -   Eb5 -   -   -   -   -   .   .
  F5  -   -   F5  -   -   Eb5 -   Db5 -   Bb4 Db5 -   -   Eb5 -
  Db5 -   -   Bb4 -   -   Db5 -   Gb5 -   -   F5  -   -   Db5 -
  Eb5 -   -   Gb5 -   -   Bb5 -   Ab5 -   Gb5 Eb5 -   -   Gb5 -
  F5  -   -   A5  -   -   C6  -   -   -   -   -   -   -   .   .`;
// Bends on the two long notes that end each half (by position in the line):
// the first falls away, the last is pushed up a tone.
const LEAD_BENDS = { [3 * 16 + 8]: "fall", [7 * 16 + 6]: "rise" };

// ── Brass ────────────────────────────────────────────────────
// Stabs: x = short, "-" holds it. Each is the chord, voiced down from its top
// note (trumpets on the top two notes, trombones under them). Keyed by the bar
// of the 8-bar progression.
const BRASS = {
  // The Hook: two quick tags where the marimba leaves a hole
  tags: { 3: ".... .... ..x. x-..", 7: ".... .... ..x. x-.." },
  // Drop 2: off-beat skanks every other bar, answering the lead
  stabs: { 1: "..x. ..x. ..x. ..x.", 3: "..x. ..x. ..x. x.x-", 5: "..x. ..x. ..x. ..x.", 7: "..x. ..x. ..x. x.x-" },
  // The Riot: the tresillo with the bass, and tags in between
  riot: { 0: "x..x ..x. .... ....", 1: ".... .... ..x. ..x-", 2: "x..x ..x. .... ....", 4: "x..x ..x. .... ....", 5: ".... .... ..x. ..x-" },
};
// Fanfares: the top line, one note per 16th; the section harmonises it
const FANFARE = {
  Db: "Db5 .   .   Db5 .   .   F5  -   -   -   .   .   Db5 .   F5  .",
  Ab: "Eb5 -   -   C5  .   .   Eb5 .   Ab5 -   -   -   -   -   .   .",
  Ebm: "Gb5 .   .   Gb5 .   .   Bb5 -   -   -   .   .   Gb5 .   Eb5 .",
  F: "F5  -   .   A5  -   .   C6  -   -   -   -   -   -   -   .   .",
};
const FANFARES = {
  trade: { 2: FANFARE.Db, 3: FANFARE.Ab, 6: FANFARE.Ebm, 7: FANFARE.F },
  riot: { 3: FANFARE.Ab, 6: FANFARE.Ebm, 7: FANFARE.F },
};
// The builds: the tresillo, the top note climbing bar by bar
const BUILD_BRASS = "x..x ..x. x..x ..x.";
const BUILD_TOPS = { 4: { 2: "A4", 3: "C5" }, 8: { 4: "Eb5", 5: "Gb5", 6: "A5", 7: "C6" } };

// ── Automation ───────────────────────────────────────────────
// [bar, value] points; the conductor reads these on every 16th note.
// Repeating a bar makes an instant jump.

// Drum lowpass: the intro is heard through a wall that opens, Build 2 brings
// the kick back muffled, and the outro sinks a little
const DRUM_CUTOFF = automation(
  [
    [0, 500], [4, 1400], [7.5, 9000], [8, 18000],
    [59.9, 18000], [60, 700], [65, 5000], [67.5, 18000],
    [104, 18000], [106, 4000],
  ],
  { exponential: true },
);
// The marimba's lowpass and level: the hook starts dull and far away
const MARIMBA_CUTOFF = automation([[0, 800], [4, 1700], [8, 7500], [104, 7500], [106, 2400]], { exponential: true });
// ...and plays out when it has the breakdown to itself
const MARIMBA_LEVEL = automation([[0, 0.6], [4, 0.8], [8, 1], [43.9, 1], [44, 1.5], [59.9, 1.5], [60, 1]]);
// Thins the whole mix out at the top of each build, so the drop hits harder
const MIX_HIGHPASS = automation([[26, 20], [27.7, 260], [28, 20], [64, 20], [67.7, 320], [68, 20]], { exponential: true });

// ── Little helpers ───────────────────────────────────────────
const pick = (patterns, bar) => patterns[bar % patterns.length];
const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);
const midiOf = (note) => Tone.Frequency(note).toMidi();
// The lowest note of a pitch class at or above a MIDI note
const above = (midi, pitchClass) => midi + ((((pitchClass - midi) % 12) + 12) % 12);
// The next note of the chord under a MIDI note
function toneBelow(midi, chord) {
  for (let m = midi - 1; m > 0; m--) if (chord.tones.includes(m % 12)) return m;
  return midi;
}

// A small deterministic "random" number from 0 to 1 for (bar, step, salt), so
// the same bar always plays the same way. Used for the players' feel.
function hash(bar, step, salt = 0) {
  let h = Math.imul(bar + 1, 73856093) ^ Math.imul(step + 1, 19349663) ^ Math.imul(salt + 1, 83492791);
  h = Math.imul(h ^ (h >>> 15), 2246822519);
  h = Math.imul(h ^ (h >>> 13), 3266489917);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
// How late a player is, in seconds: up to `ms`, different on every note
const late = (ms, bar, step, salt) => (ms / 1000) * hash(bar, step, salt);

// A melody line as held notes: each knows whether it follows straight on from
// the one before (tied) and whether a rest comes after it (last).
function legato(line) {
  const total = line.trim().split(/[\s|]+/).length;
  const notes = [];
  let previous = null; // the note before, and where it ends
  for (let i = 0; i < total; i++) {
    const n = lineAt(line, i);
    if (!n) continue;
    // a repeated note is struck again rather than slid into
    notes[i] = { ...n, tied: previous?.end === i && previous.note !== n.note };
    previous = { note: n.note, end: i + n.length };
  }
  notes.forEach((n, i) => (n.last = !notes[i + n.length]));
  return notes;
}
const LEAD_NOTES = legato(LEAD);

// The recordings the song plays; the player loads them before it starts.
export const load = () =>
  Promise.all(["marimba", "trumpet", "trombone", "flute", "vibraphone", "drums", "hand-percussion"].map(loadSamples));

export function createSong() {
  const { add, dispose } = collector();

  // ── Mixing ──────────────────────────────────────────────────
  //   drums, percussion ─→ drumFilter ──────────────┐
  //   sub, growl ─→ bassBus (ducks hard) ───────────┤
  //   marimba, brass, vibes, crash ─→ musicBus ─────┼→ out ─→ mixHighpass ─→ speakers
  //   flute, lead, riser ───────────────────────────┘
  // Both buses duck on every kick: the bass so the kick punches through,
  // the music a little, for the pump.
  const mixHighpass = add(new Tone.Filter({ type: "highpass", frequency: 20, rolloff: -12 }).toDestination());
  const out = add(new Tone.Gain(0.96).connect(mixHighpass)); // the song's overall trim

  // One shared reverb and one shared ping-pong echo, fed by send gains.
  const reverbIn = add(new Tone.Filter(220, "highpass"));
  const reverb = add(new Tone.Reverb({ decay: 2.2, preDelay: 0.02, wet: 1 }));
  reverbIn.chain(reverb, out);
  const verbSend = (amount) => add(new Tone.Gain(amount).connect(reverbIn));

  const delayIn = add(new Tone.Filter(300, "highpass"));
  const delay = add(new Tone.PingPongDelay({ delayTime: "8n.", feedback: 0.3, wet: 1 }));
  const delayTone = add(new Tone.Filter({ type: "lowpass", frequency: 3500, rolloff: -12 }));
  delayIn.chain(delay, delayTone, out);
  const delaySend = (amount) => add(new Tone.Gain(amount).connect(delayIn));

  const drumFilter = add(new Tone.Filter({ type: "lowpass", frequency: 18000, rolloff: -24, Q: 0.5 }).connect(out));
  const bassBus = add(new Tone.Gain(1).connect(out));
  const musicBus = add(new Tone.Gain(1).connect(out));

  // Smooth sidechain: dips just before the kick and eases back.
  function duck(gain, time, depth, recover) {
    gain.cancelAndHoldAtTime(Math.max(0, time - 0.01));
    gain.linearRampToValueAtTime(depth, time);
    gain.linearRampToValueAtTime(depth, time + 0.04);
    gain.linearRampToValueAtTime(1, time + recover);
  }

  // ── Drum machine ────────────────────────────────────────────
  // Kick: a sine that drops fast in pitch, tuned to B flat
  const kickSynth = add(
    new Tone.MembraneSynth({
      pitchDecay: 0.04,
      octaves: 6,
      envelope: { attack: 0.001, decay: 0.42, sustain: 0, release: 0.06 },
      volume: VOLUME.kick,
    }).connect(drumFilter),
  );
  function kick(time, velocity = 1) {
    kickSynth.triggerAttackRelease("Bb1", 0.34, time, velocity);
    duck(bassBus.gain, time, 0.3, 0.19);
    duck(musicBus.gain, time, 0.55, 0.25);
  }

  // Snare: a tight crack of noise over a short tuned thump, with the
  // recorded kit's rim click on top for the wood
  const snareTone = add(new Tone.Filter({ type: "bandpass", frequency: 1900, Q: 0.7 }));
  snareTone.chain(add(new Tone.Filter({ type: "lowpass", frequency: 6500, rolloff: -12 })), drumFilter);
  snareTone.connect(verbSend(0.12));
  const snareNoise = add(
    new Tone.NoiseSynth({
      noise: { type: "white" },
      envelope: { attack: 0.001, decay: 0.15, sustain: 0, release: 0.03 },
      volume: VOLUME.snare,
    }).connect(snareTone),
  );
  const snareBody = add(
    new Tone.MembraneSynth({
      pitchDecay: 0.02,
      octaves: 2.5,
      envelope: { attack: 0.001, decay: 0.1, sustain: 0, release: 0.03 },
      volume: VOLUME.body,
    }).connect(drumFilter),
  );
  const rims = add(kit("drums", { volume: VOLUME.rim }).connect(drumFilter));
  function snare(time, velocity = 1) {
    // The bass and the band hit the same pushes as the snare, so they give way a little
    duck(bassBus.gain, time, 0.7, 0.07);
    duck(musicBus.gain, time, 0.8, 0.09);
    snareNoise.triggerAttack(time, velocity);
    snareBody.triggerAttackRelease("G3", 0.08, time, velocity);
    rims.play("rim", time, velocity * 0.7);
  }

  // Hat: a short tick of noise on the off-beats, kept quiet
  const hatSynth = add(
    new Tone.NoiseSynth({
      noise: { type: "white" },
      envelope: { attack: 0.002, decay: 0.05, sustain: 0, release: 0.02 },
      volume: VOLUME.hat,
    }),
  );
  hatSynth.chain(add(new Tone.Filter(7000, "highpass")), add(new Tone.Filter(10000, "lowpass")), add(new Tone.Panner(0.2)), drumFilter);
  const hat = (time, velocity = 1) => hatSynth.triggerAttack(time, velocity);

  // ── Recorded percussion (played by hand, so a little late) ──
  const percPan = (pan) => add(new Tone.Panner(pan).connect(drumFilter));
  const clapHands = add(kit("hand-percussion", { volume: VOLUME.claps }));
  clapHands.connect(drumFilter);
  clapHands.connect(verbSend(0.2));
  const clap = (time, velocity = 1, hands = "claps") => clapHands.play(hands, time, velocity);

  const shaker = add(kit("hand-percussion", { volume: VOLUME.shaker }));
  shaker.chain(add(new Tone.Filter({ type: "lowpass", frequency: 9000, rolloff: -12 })), percPan(-0.25));
  const congas = add(kit("hand-percussion", { volume: VOLUME.congas }).connect(percPan(0.18)));
  const claves = add(kit("hand-percussion", { volume: VOLUME.claves }).connect(percPan(-0.3)));
  const wood = add(kit("hand-percussion", { volume: VOLUME.wood }).connect(percPan(0.35)));
  const CONGA_HITS = { h: ["congaHigh", 0.75], m: ["conga", 0.7], l: ["congaLow", 0.85] };

  const toms = add(kit("drums", { volume: VOLUME.toms }));
  toms.connect(percPan(-0.1));
  toms.connect(verbSend(0.15));
  // A tom fill: `from` to 1 is how the hits grow across the bar
  function fill(time, bar, step, name, from = 0.55) {
    const f = noteAt(FILLS[name], step);
    if (!f) return;
    const [drum, rate] = TOMS[f.symbol];
    toms.play(drum, time + late(4, bar, step, 9), from + ((1 - from) * step) / 15, { rate });
  }

  const crashes = add(kit("drums", { volume: VOLUME.crash }));
  crashes.chain(add(new Tone.Filter(350, "highpass")), add(new Tone.Filter(8500, "lowpass")), musicBus);
  crashes.connect(verbSend(0.3));
  const crash = (time, velocity = 0.8) => crashes.play("crash", time, velocity);

  // The beat; options switch parts on and off (a number is a level).
  function beat(time, bar, step, { kicks = 1, snares = 1, hats = 1, claps = 0, shake = 1, clave = 1, conga = "A", block = true } = {}) {
    if (kicks && hit(KICK, step)) kick(time, kicks);
    const s = hit(SNARE, step);
    if (snares && s) snare(time, snares * (s === 1 ? 1 : 0.7));
    if (hats && hit(HATS, step)) hat(time, hats * (0.75 + 0.25 * hash(bar, step, 1)));
    if (claps && hit(CLAPS, step)) clap(time + late(5, bar, step, 20), claps * (0.85 + 0.15 * hash(bar, step, 21)));
    if (shake) shaker.play("shaker", time + late(5, bar, step, 22), shake * SHAKER[step % 4] * (0.85 + 0.3 * hash(bar, step, 2)));
    if (clave && hit(CLAVES, step)) claves.play("claves", time + late(4, bar, step, 23), clave * (0.75 + 0.2 * hash(bar, step, 24)));
    const c = conga && noteAt(pick(CONGAS[conga], bar), step);
    if (c) {
      const [drum, level] = CONGA_HITS[c.symbol];
      congas.play(drum, time + late(6, bar, step, 25), level * (0.85 + 0.15 * hash(bar, step, 6)));
    }
    const w = block && noteAt(pick(WOOD, bar), step);
    if (w) wood.play("woodblock", time + late(5, bar, step, 26), 0.6 + 0.25 * hash(bar, step, 7), { rate: w.symbol === "b" ? 4 / 3 : 1 });
  }

  // ── Bass: a sine sub that dives and falls, and a growl on top ──
  const sub = add(
    new Tone.Synth({
      oscillator: { type: "custom", partials: [1, 0.3, 0.1] }, // a little body above the sine
      envelope: { attack: 0.005, decay: 0.4, sustain: 0.8, release: 0.05 },
      volume: VOLUME.sub,
    }),
  );
  sub.chain(add(new Tone.Filter({ type: "lowpass", frequency: 400, rolloff: -12 })), bassBus);

  // The growl: a saw through a filter that barks on each note and a moving
  // peak that makes it say "yow", pushed into some drive (which also evens
  // out its loudest moments), then lowpassed
  const growlVowel = add(new Tone.Filter({ type: "peaking", frequency: 700, Q: 3, gain: 4 }));
  const growlLevel = add(new Tone.Gain(1));
  const growl = add(
    new Tone.MonoSynth({
      oscillator: { type: "sawtooth" },
      filter: { type: "lowpass", Q: 1, rolloff: -24 },
      envelope: { attack: 0.006, decay: 0.3, sustain: 0.7, release: 0.06 },
      filterEnvelope: { attack: 0.02, decay: 0.22, sustain: 0.3, release: 0.1, baseFrequency: 170, octaves: 2.8, exponent: 2 },
      volume: VOLUME.growl,
    }),
  );
  growl.chain(
    growlVowel,
    add(new Tone.Gain(4)),
    add(new Tone.Distortion({ distortion: 0.3, oversample: "4x" })),
    add(new Tone.Gain(0.5)),
    add(new Tone.Filter({ type: "lowpass", frequency: 2100, rolloff: -24 })),
    add(new Tone.Filter({ type: "highpass", frequency: 85, Q: 0.6 })), // the sub takes care of the very bottom
    growlLevel,
    bassBus,
  );

  // One voice of the bass. slide: "dive" starts an octave up and lands in a
  // blink; "fall" drops an octave as the note rings.
  function slideNote(synth, midi, time, duration, velocity, slide) {
    const f = hz(midi);
    synth.triggerAttackRelease(slide === "dive" ? f * 2 : f, duration, time, velocity);
    if (slide === "dive") synth.frequency.exponentialRampToValueAtTime(f, time + 0.09);
    if (slide === "fall") {
      synth.frequency.setValueAtTime(f, time + duration * 0.3);
      synth.frequency.exponentialRampToValueAtTime(f / 2, time + duration);
    }
  }
  const fold = (midi) => 29 + ((((midi - 29) % 12) + 12) % 12); // into the sub's octave, F1 to E2
  function bassline(time, bar, step, pattern, chord, growlAmount = 1, level = 1) {
    const n = noteAt(pattern, step);
    if (!n) return;
    const root = degreeToMidi(chord.degree, chord);
    const note = degreeToMidi(chord.degree + BASS_STEPS[n.symbol], chord);
    const low = fold(root);
    const duration = Math.max(0.08, steps(n.length) - 0.03);
    const velocity = level * (0.9 + 0.1 * hash(bar, step, 4));
    const slide = { R: "dive", E: "fall" }[n.symbol];
    // The sub stays in one octave (always deep, never too deep); only the
    // falling octave leaves it. The growl plays the line as written, above.
    slideNote(sub, n.symbol === "E" ? low + 12 : fold(note), time, duration, velocity, slide);
    if (growlAmount > 0) {
      slideNote(growl, low + 12 + (note - root), time, duration, velocity * growlAmount, slide);
      const f = growlVowel.frequency;
      f.cancelAndHoldAtTime(time);
      f.exponentialRampToValueAtTime(1500, time + 0.035);
      f.exponentialRampToValueAtTime(520, time + Math.min(0.3, duration));
    }
  }
  // A long, plain sub note on the chord root
  function subNote(chord, time, length, velocity = 0.6) {
    sub.triggerAttackRelease(hz(fold(degreeToMidi(chord.degree, chord))), length, time, velocity);
  }

  // ── Marimba: the hook, the montuno and a left hand ──────────
  const marimbaTone = add(new Tone.Filter({ type: "lowpass", frequency: 7500, rolloff: -12 }));
  const marimbaLevel = add(new Tone.Gain(1));
  const marimba = add(sampler("marimba", { release: 0.3, volume: VOLUME.marimba }));
  marimba.chain(marimbaTone, marimbaLevel, add(new Tone.Panner(-0.12)), musicBus);
  marimbaLevel.connect(verbSend(0.16));
  marimbaLevel.connect(delaySend(0.1));

  // One stroke; the tresillo's strokes land a little harder
  function mallet(note, time, bar, step, level = 1, ring = 0.5) {
    const accent = [0, 3, 6, 8, 11, 14].includes(step) ? 1 : 0.86;
    marimba.triggerAttackRelease(note, ring, time + late(8, bar, step, 11), Math.min(1, level * accent * (0.8 + 0.2 * hash(bar, step, 12))));
  }
  // A line (the hook or the breakdown's tune) at `index` 16ths in; the
  // strokes on beats one and three get the octave below as well, for body.
  function tune(time, bar, step, line, index, level = 0.9) {
    const n = lineAt(line, index);
    if (!n) return;
    mallet(n.note, time, bar, step, level, steps(n.length) + 0.3);
    if (step % 8 === 0) mallet(hz(midiOf(n.note) - 12), time, bar, step, level * 0.38);
  }
  // The montuno, from the chord's notes around middle C
  function montuno(time, bar, step, chord, level = 0.7) {
    const m = noteAt(pick(MONTUNO, bar), step);
    if (!m) return;
    const root = above(53, chord.tones[0]);
    const midi = { r: root, t: above(root, chord.tones[1]), f: above(root, chord.tones[2]), o: root + 12 }[m.symbol];
    mallet(hz(midi), time, bar, step, level);
  }
  // The left hand: root and fifth on the beats, low on the instrument
  function leftHand(time, bar, step, chord, level = 0.6) {
    if (step % 4) return;
    const root = above(41, chord.tones[0]);
    mallet(hz(step % 8 === 0 ? root : root + 7), time, bar, step, level, 0.8);
  }

  // ── Brass: recorded trumpets over recorded trombones ────────
  const brassTone = add(new Tone.Filter({ type: "lowpass", frequency: 4200, rolloff: -12 }));
  const trumpets = add(sampler("trumpet", { release: 0.12, volume: VOLUME.trumpets }).connect(brassTone));
  const trombones = add(sampler("trombone", { release: 0.12, volume: VOLUME.trombones }).connect(brassTone));
  brassTone.chain(add(new Tone.Filter(150, "highpass")), add(new Tone.Panner(0.15)), musicBus);
  brassTone.connect(verbSend(0.22));

  // The whole section on one chord, voiced down from its top note: trumpets
  // take the top two notes, trombones the next one down and the root.
  function brassHit(time, bar, step, chord, top, length, velocity = 0.85) {
    const second = toneBelow(top, chord);
    let third = toneBelow(second, chord);
    while (third > 64) third -= 12; // inside the trombone's range
    const root = above(41, chord.tones[0]);
    const at = time + late(7, bar, step, 51);
    const v = Math.min(1, velocity * (0.92 + 0.08 * hash(bar, step, 52)));
    trumpets.triggerAttackRelease([hz(top), hz(second)], length, at, v);
    trombones.triggerAttackRelease([hz(third), hz(root)], length, at + 0.004, v);
  }
  const stabTop = (chord) => toneBelow(78, chord); // the chord's highest note up to F5
  function brassStabs(time, bar, step, pattern, chord, velocity = 0.85) {
    const s = pattern && noteAt(pattern, step);
    if (s) brassHit(time, bar, step, chord, stabTop(chord), Math.max(0.17, steps(s.length) * 0.8), velocity);
  }
  function fanfare(time, bar, step, line, chord, velocity = 0.78) {
    const n = line && lineAt(line, step);
    if (n) brassHit(time, bar, step, chord, midiOf(n.note), steps(n.length) * 0.85, velocity);
  }
  // What the brass plays in bar `b` of the 8-bar progression, by mode
  function brassPart(time, bar, step, mode, b, chord) {
    if (mode === "tags") brassStabs(time, bar, step, BRASS.tags[b], chord, 0.85);
    if (mode === "trade") fanfare(time, bar, step, FANFARES.trade[b], chord);
    if (mode === "stabs") brassStabs(time, bar, step, BRASS.stabs[b], chord, 0.9);
    if (mode === "riot") {
      brassStabs(time, bar, step, BRASS.riot[b], chord, 0.95);
      fanfare(time, bar, step, FANFARES.riot[b], chord, 0.75);
    }
  }

  // ── Vibraphone and flute (the breakdown, and the flute again in the Riot) ──
  const vibes = add(sampler("vibraphone", { release: 1.2, volume: VOLUME.vibes }));
  vibes.chain(add(new Tone.Panner(0.25)), musicBus);
  vibes.connect(verbSend(0.4));
  // A chord rolled upwards from around F3
  function vibesChord(time, bar, chord, velocity = 0.55) {
    let note = above(53, chord.tones[0]);
    [0, 1, 2, 0].forEach((tone, i) => {
      if (i) note = above(note + 1, chord.tones[tone]);
      vibes.triggerAttackRelease(hz(note), steps(14), time + i * 0.028 + late(6, bar, i, 61), velocity * (0.9 + 0.1 * hash(bar, i, 62)));
    });
  }

  const fluteTone = add(new Tone.Filter({ type: "lowpass", frequency: 6500, rolloff: -12 }));
  const flute = add(sampler("flute", { attack: 0.03, release: 0.2, volume: VOLUME.flute }).connect(fluteTone));
  fluteTone.chain(add(new Tone.Panner(-0.2)), out);
  fluteTone.connect(verbSend(0.35));
  fluteTone.connect(delaySend(0.12));
  function fluteLine(time, bar, step, line, index, level = 0.8) {
    const n = lineAt(line, index);
    if (n) flute.triggerAttackRelease(n.note, steps(n.length) * 0.95, time + late(14, bar, step, 71), level * (0.85 + 0.15 * hash(bar, step, 72)));
  }

  // ── The lead: a whining saw that slides from note to note ───
  const leadTone = add(new Tone.Filter({ type: "lowpass", frequency: 2600, rolloff: -24, Q: 0.9 }).connect(out));
  leadTone.connect(verbSend(0.22));
  leadTone.connect(delaySend(0.16));
  const lead = add(
    new Tone.Synth({
      oscillator: { type: "fatsawtooth", count: 3, spread: 20 },
      envelope: { attack: 0.02, decay: 0.2, sustain: 0.8, release: 0.12 },
      portamento: 0.07,
      volume: VOLUME.lead,
    }).connect(leadTone),
  );
  add(new Tone.LFO({ frequency: 5.6, min: -9, max: 9 }).start()).connect(lead.detune);

  // A phrase starts by scooping up into its first note; the notes after it
  // slide (portamento); a marked note bends as it ends.
  function leadLine(time, index, level = 1) {
    const n = LEAD_NOTES[index];
    if (!n) return;
    const f = Tone.Frequency(n.note).toFrequency();
    const length = steps(n.length);
    if (n.tied) {
      lead.setNote(f, time);
    } else {
      lead.triggerAttack(f, time, level);
      lead.frequency.setValueAtTime(f * 2 ** (-2 / 12), time);
      lead.frequency.exponentialRampToValueAtTime(f, time + 0.09);
    }
    const bend = LEAD_BENDS[index];
    if (bend) {
      lead.frequency.setValueAtTime(f, time + length * 0.5);
      lead.frequency.exponentialRampToValueAtTime(bend === "fall" ? f / 2 : f * 2 ** (2 / 12), time + length * 0.97);
    }
    if (n.last) lead.triggerRelease(time + length - 0.03);
  }
  // The siren at the top of Build 2: one note, sliding up an octave
  function siren(time, length) {
    lead.triggerAttack(hz(70), time, 0.6);
    lead.frequency.setValueAtTime(hz(70), time);
    lead.frequency.exponentialRampToValueAtTime(hz(82), time + length);
    lead.triggerRelease(time + length);
  }

  // ── Riser: filtered noise, for the builds and the swells into sections ──
  // It runs all the time; riseGain decides how much you hear.
  const riseFilter = add(new Tone.Filter({ type: "bandpass", frequency: 350, Q: 1.2 }));
  const riseGain = add(new Tone.Gain(0).connect(out));
  riseGain.connect(verbSend(0.4));
  const riseNoise = add(new Tone.Noise({ type: "white", volume: VOLUME.riser }));
  riseNoise.chain(riseFilter, riseGain);
  riseNoise.start();
  function swell(time, length, peak = 0.5) {
    const g = riseGain.gain;
    g.cancelScheduledValues(time);
    g.setValueAtTime(0, time);
    g.linearRampToValueAtTime(peak, time + length);
    g.linearRampToValueAtTime(0, time + length + 0.06);
    const f = riseFilter.frequency;
    f.cancelScheduledValues(time);
    f.setValueAtTime(350, time);
    f.exponentialRampToValueAtTime(3200, time + length);
  }

  // ── Sections ────────────────────────────────────────────────
  // Each gets { time, bar, step, section, progress }: section.bar counts
  // from the start of the section, progress goes 0 → 1 across it.
  const isLastBar = (section) => section.bar === section.bars - 1;

  function intro({ time, bar, step, section }) {
    const sb = section.bar;
    const chord = chordAt(section);
    const last = isLastBar(section);
    // The kick and shaker from the start (behind the wall, see DRUM_CUTOFF);
    // claves at bar 2, congas and the dem-bow snare at bar 4, woodblock at bar 6.
    beat(time, bar, step, {
      snares: sb >= 4 && !(last && step >= 8) ? 0.75 : 0,
      hats: 0,
      shake: 0.5 + sb / 16,
      clave: sb >= 2 ? 0.9 : 0,
      conga: sb >= 4 ? "A" : null,
      block: sb >= 6,
    });
    // The hook from far away: its first two bars, a gap, then the whole answer
    if (sb < 2 || sb >= 4) tune(time, bar, step, HOOK, sb * 16 + step);
    if (sb >= 4 && step === 0) subNote(chord, time, steps(14), 0.55);
    if (last) {
      if (step === 0) swell(time, steps(16));
      fill(time, bar, step, "A");
    }
  }

  function hook({ time, bar, step, section }) {
    const sb = section.bar;
    const b = sb % 8;
    const chord = chordAt(section);
    const last = isLastBar(section);
    const fillIn = last && step >= 8; // the toms get the end of the last bar
    if (sb === 0 && step === 0) crash(time, 0.6);
    // Claps and the woodblock join for the second time round
    beat(time, bar, step, { snares: fillIn ? 0 : 1, claps: sb >= 8 && !fillIn ? 0.8 : 0, conga: sb >= 8 ? "B" : "A", block: sb >= 8 });
    bassline(time, bar, step, pick(BASS.hook, sb), chord, 0.5, 1.1);
    tune(time, bar, step, HOOK, b * 16 + step, 1);
    if (sb >= 8) brassPart(time, bar, step, "tags", b, chord);
    if (sb === 7) fill(time, bar, step, "A", 0.45);
    if (last) {
      if (step === 0) swell(time, steps(16));
      fill(time, bar, step, "B");
    }
  }

  // Build (4 bars) and Build 2 (8 bars)
  function build({ time, bar, step, section, progress }) {
    const sb = section.bar;
    const long = section.bars === 8;
    const chord = chordAt(section);
    const last = isLastBar(section);

    // The one-beat gap before the drop: everything stops but a pickup on
    // the marimba (Build) or the siren (Build 2).
    if (last && step >= 12) {
      if (step === 12) riseGain.gain.rampTo(0, 0.05, time);
      if (!long && PICKUP[step]) mallet(PICKUP[step], time, bar, step, 0.8 + (step - 13) * 0.08);
      return;
    }

    // Noise riser: louder and brighter all the way up
    riseGain.gain.rampTo(0.9 * progress ** 1.6, steps(1), time);
    riseFilter.frequency.rampTo(320 * 2 ** (progress * 3.3), steps(1), time);

    // Snare roll: on the beat, then 8ths, then 16ths
    const every = (long ? [4, 4, 4, 4, 2, 2, 1, 1] : [4, 2, 1, 1])[sb];
    if (step % every === 0) snare(time, Math.min(1, 0.35 + progress * 0.65));

    // The kick: carries on for half of the short build; in the long one it
    // comes back muffled (DRUM_CUTOFF) with a pulsing sub, then both drop out.
    // It comes after the snare, so its deeper duck wins.
    const drive = long ? sb < 6 : sb < 2;
    if (drive && hit(KICK, step)) kick(time, 0.8 + progress * 0.2);
    if (drive && long) bassline(time, bar, step, BASS.pulse, chord, 0, 0.55 + progress * 0.3);
    if (drive && !long) bassline(time, bar, step, pick(BASS.hook, sb), chord, 0.45);
    shaker.play("shaker", time + late(5, bar, step, 22), SHAKER[step % 4] * (0.6 + progress * 0.4));
    if (hit(CLAVES, step)) claves.play("claves", time + late(4, bar, step, 23), 0.8);

    // Toms: a fill halfway up the long build, and a roll under the last bar
    if (long && sb === 3) fill(time, bar, step, "B");
    if (last) fill(time, bar, step, "roll", 0.5);

    // The marimba climbs through each chord, then rolls on the top note
    const [low, high] = BUILD_NOTES[chord.name];
    const figure = noteAt(BUILD_FIGURE, step);
    if (last) mallet(high, time, bar, step, 0.55 + step * 0.04, 0.3);
    else if (figure) mallet(figure.symbol === "a" ? low : high, time, bar, step, 0.7 + progress * 0.3);

    // Brass on the tresillo for the second half, the top note climbing
    const top = BUILD_TOPS[section.bars][sb];
    if (top) brassStabs2(time, bar, step, chord, midiOf(top), 0.6 + progress * 0.4);

    // The siren wails up through the last bar and on through the gap
    if (long && last && step === 0) siren(time, steps(15.5));
  }
  function brassStabs2(time, bar, step, chord, top, velocity) {
    const s = noteAt(BUILD_BRASS, step);
    if (s) brassHit(time, bar, step, chord, top, steps(1.6), velocity);
  }

  // Drop, Drop 2 and Riot (see the options in info.sections)
  function drop({ time, bar, step, section }) {
    const sb = section.bar;
    const b = sb % 8;
    const half = sb < 8 ? 0 : 1;
    const chord = chordAt(section);
    const last = isLastBar(section);
    const intoBreakdown = last && info.sections[section.index + 1]?.type === "breakdown";
    const cut = last && step >= 8; // the beat makes room for the fill

    if (step === 0 && sb === 0) crash(time, 0.75);
    if (step === 0 && sb === 8) crash(time, 0.55);
    beat(time, bar, step, {
      kicks: intoBreakdown && step >= 8 ? 0 : 1,
      snares: cut ? 0 : 1,
      claps: cut ? 0 : 1,
      conga: half ? "B" : "A",
    });
    if (sb === 7) fill(time, bar, step, "A", 0.45);
    if (last) {
      if (step === 0) swell(time, steps(16));
      fill(time, bar, step, intoBreakdown ? "B" : "roll", 0.5);
    }

    // Under the lead the bass gives a little ground
    if (!(intoBreakdown && step >= 8)) bassline(time, bar, step, BASS[section.bass[half]][b], chord, 1, section.lead ? 0.93 : 1.04);

    // Marimba: the tune, the montuno, or two bars of each
    const trading = section.marimba === "trade" && [2, 3, 6].includes(b);
    if (section.marimba === "counter" || trading) montuno(time, bar, step, chord, trading ? 0.6 : 0.75);
    else tune(time, bar, step, HOOK, b * 16 + step);

    brassPart(time, bar, step, section.brass, b, chord);
    if (section.lead) leadLine(time, b * 16 + step, section.lead);
    if (section.flute) fluteLine(time, bar, step, FLUTE_RIOT, b * 16 + step, 0.6);
  }

  function breakdown({ time, bar, step, section }) {
    const sb = section.bar;
    const chord = chordAt(section);
    const second = sb >= 8;
    if (sb === 0 && step === 0) crash(time, 0.4);

    // Handclaps on the dem-bow: one pair of hands on the pushes, everyone on the cracks
    const c = hit(SNARE, step);
    if (c) clap(time + late(6, bar, step, 20), (c === 1 ? 0.85 : 0.6) * (0.85 + 0.15 * hash(bar, step, 21)), c === 1 ? "claps" : "clap");

    // Marimba alone: its left hand keeps the beat while the right plays the
    // tune in D flat. When the flute comes in, the right hand moves to the montuno.
    leftHand(time, bar, step, chord);
    if (second) montuno(time, bar, step, chord, 0.55);
    else tune(time, bar, step, BREAK_TUNE, sb * 16 + step);

    // The shaker creeps back at bar 4; from bar 8 the flute sings over
    // vibraphone chords, claves and a soft sub.
    if (sb >= 4) shaker.play("shaker", time + late(5, bar, step, 22), SHAKER[step % 4] * Math.min(0.8, 0.35 + (sb - 4) * 0.06));
    if (second) {
      fluteLine(time, bar, step, FLUTE_BREAK, (sb - 8) * 16 + step, 1);
      if (step === 0) {
        vibesChord(time, bar, chord);
        subNote(chord, time, steps(13), 0.5);
      }
      if (hit(CLAVES, step)) claves.play("claves", time + late(4, bar, step, 23), 0.7);
    }
    if (sb === 7) fill(time, bar, step, "A", 0.4);
  }

  function outro({ time, bar, step, section }) {
    const sb = section.bar;
    const chord = chordAt(section);
    if (sb === 0 && step === 0) crash(time, 0.6);

    if (sb < 6) {
      // Back to the tune and the beat; after four bars the snare and congas
      // go, and the last two bars are the cadence: B♭m, then F.
      beat(time, bar, step, { snares: sb < 4 ? 1 : 0, hats: sb < 4 ? 1 : 0, conga: sb < 4 ? "A" : null, block: sb < 2, shake: 1 - sb * 0.1 });
      if (sb < 4) bassline(time, bar, step, pick(BASS.hook, sb), chord, 0.4);
      else if (step === 0) subNote(chord, time, steps(14), 0.7);
      tune(time, bar, step, HOOK, (sb === 5 ? 7 : sb) * 16 + step);
      if (sb === 5) {
        if (step === 0) swell(time, steps(16), 0.4);
        fill(time, bar, step, "B");
      }
    } else if (sb === 6) {
      // The last hit: everyone lands on B flat minor, and the marimba walks down it
      if (step === 0) {
        kick(time);
        crash(time, 0.8);
        brassHit(time, bar, step, chord, 77, steps(10), 0.95);
        vibesChord(time, bar, chord, 0.7);
        slideNote(sub, 46, time, steps(14), 0.9, "fall");
      }
      const down = { 0: "Bb5", 8: "F5", 10: "Db5", 12: "Bb4" }[step];
      if (down) mallet(down, time, bar, step, 0.9, 1);
    } else if (step === 0) {
      // ...and the button
      mallet("Bb3", time, bar, step, 0.8, 1.5);
      mallet("Bb2", time, bar, 1, 0.7, 1.5);
      clap(time + late(5, bar, step, 20), 0.6, "clap");
    }
  }

  const PLAY = { intro, hook, build, drop, breakdown, outro };

  // ── The conductor: runs on every 16th note ──────────────────
  // Each automation lane and the parameter it drives.
  const LANES = [
    [DRUM_CUTOFF, drumFilter.frequency],
    [MARIMBA_CUTOFF, marimbaTone.frequency],
    [MARIMBA_LEVEL, marimbaLevel.gain],
    [MIX_HIGHPASS, mixHighpass.frequency],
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
