// ─────────────────────────────────────────────────────────────
//  Plaza Medianoche: Latin tech house in B minor, 126 bpm.
//
//  Midnight in a hot square: a club kick and a rolling bass under a
//  nylon-string guitar, two trumpets, a piano montuno and a table
//  full of hand percussion. About four and a half minutes (bar
//  numbers count from 0, like info.sections; the player shows +1):
//
//    0   Intro      kick, shaker, then clave and congas; the guitar tries the hook
//    16  Groove     the tumbao bass arrives with the clap; the guitar calls
//    32  Hook       the guitar's eight-bar hook, then the trumpets answer it
//    48  Plaza      the harmony lifts to D major: a higher hook, a trumpet fanfare
//    64  Breakdown  no drums: fingerpicked guitar and a muted trumpet
//    80  Build      clap and timbale rolls, the guitar strums F♯ against G
//    88  Montuno    the drop: the piano montuno joins the hook
//    104 Fiesta     guitar, montuno and the fanfare in two trumpets, all at once
//    120 Last Call  the hook once more, on its own over the groove
//    128 Outro      strips back to the kick; a last B minor chord and a sigh
//
//  Harmony: the Andalusian cadence, Bm → A → G → F♯, a bar each. The
//  F♯ is major, so the melodies take its A♯ (and sometimes a G on
//  top of it, the flamenco colour). Plaza and Fiesta lift to
//  D → A → Em → F♯. The breakdown slows to two bars a chord
//  (Em → Bm → G → F♯) and its second time swaps the G for C major,
//  a half step above the key, before the F♯.
//
//  The bass is a tumbao squeezed between the kicks: root, fifth, and
//  the next chord's root a half beat early, so the harmony always
//  arrives before the bar does.
//
//  Recordings (see src/lib/samples.js): the nylon guitar, both
//  trumpets (open and harmon-muted), the piano, congas, claves,
//  shaker, woodblock, the ride bell, the crash, and the timbales
//  (the drum kit's toms and rim, tuned up). The kick, clap, open
//  hat, bass and sub are machines, as in the style. The players sit
//  a few milliseconds behind the beat by a different amount each
//  note (late() below); the machines stay on the grid.
//
//  One conductor function runs on every 16th note (at the bottom) and
//  works everything out from the bar and step, so you can jump to any
//  section and it plays right.
// ─────────────────────────────────────────────────────────────
import * as Tone from "tone";
import { automation, collector, everyStep, hit, lineAt, noteAt, sectionAt, steps } from "../lib/music.js";
import { kit, loadSamples, sampler } from "../lib/samples.js";

// The main sections share one function; `halves` says what plays in each
// 8-bar half: the bass pattern (see BASS), which hook the guitar plays (see
// HOOKS), the trumpets' part (see horns() in createSong), the congas'
// pattern, and whether the woodblock, the bell and the montuno play.
export const info = {
  title: "Plaza Medianoche",
  description:
    "Latin tech house in B minor: a nylon-guitar hook, trumpet answers and a piano montuno over a rolling tumbao bass.",
  style: "Latin tech house", // a short label for the song list
  bpm: 126,
  tags: ["playful", "global", "dance", "groovy", "fable-5-2-extra"],
  length: 144, // bars: 144 × 240 / 126 ≈ 4:34
  sections: [
    { name: "Intro", start: 0, type: "intro" },
    { name: "Groove", start: 16, type: "groove" },
    { name: "Hook", start: 32, type: "main", prog: "main", halves: [
      { bass: "A", hook: "A", congas: "A", block: true },
      { bass: "A", hook: "A", congas: "B", block: true, horns: "stabs" },
    ] },
    { name: "Plaza", start: 48, type: "main", prog: "lift", halves: [
      { bass: "B", hook: "C", congas: "B", block: true },
      { bass: "B", hook: "C", congas: "B", block: true, horns: "fanfare" },
    ] },
    { name: "Breakdown", start: 64, type: "breakdown" },
    { name: "Build", start: 80, type: "build" },
    { name: "Montuno", start: 88, type: "main", prog: "main", halves: [
      { bass: "B", hook: "A", congas: "B", bell: true, montuno: true },
      { bass: "B", hook: "A", congas: "B", bell: true, montuno: true, horns: "stabs" },
    ] },
    { name: "Fiesta", start: 104, type: "main", prog: "lift", halves: [
      { bass: "C", hook: "C", congas: "B", block: true, bell: true, montuno: true, horns: "fanfare" },
      { bass: "C", hook: "C", congas: "B", block: true, bell: true, montuno: true, horns: "harmony" },
    ] },
    { name: "Last Call", start: 120, type: "lastcall" },
    { name: "Outro", start: 128, type: "outro" },
  ],
};

// ── Harmony ──────────────────────────────────────────────────
// root:  the bass note, as a MIDI number (E2 = 40 up to D3 = 50)
// oct:   the note the montuno plays in octaves; inner: the two notes between
// arp:   the breakdown's fingerpicked shape, lowest string first
// strum: the build's strummed shape
const CHORDS = {
  Bm: { root: 47, oct: "F#", inner: ["B4", "D5"], arp: ["B2", "F#3", "B3", "D4", "F#4"] },
  A: { root: 45, oct: "E", inner: ["A4", "C#5"] },
  G: { root: 43, oct: "D", inner: ["G4", "B4"], arp: ["G2", "D3", "G3", "B3", "D4"], strum: ["G3", "D4", "G4", "B4"] },
  "F#": { root: 42, oct: "C#", inner: ["F#4", "A#4"], arp: ["F#2", "C#3", "A#3", "C#4", "E4"], strum: ["F#3", "C#4", "F#4", "A#4"] },
  D: { root: 50, oct: "F#", inner: ["A4", "D5"] },
  Em: { root: 40, oct: "G", inner: ["B4", "E5"], arp: ["E2", "B2", "G3", "B3", "E4"] },
  C: { root: 48, oct: "G", inner: ["C5", "E5"], arp: ["C3", "G3", "C4", "E4", "G4"] },
};
const PROGRESSIONS = {
  main: ["Bm", "A", "G", "F#"], // a bar each
  lift: ["D", "A", "Em", "F#"],
  breakdown: ["Em", "Em", "Bm", "Bm", "G", "G", "F#", "F#", "Em", "Em", "Bm", "Bm", "C", "C", "F#", "F#"],
  build: ["Em", "Em", "G", "G", "F#", "G", "F#", "F#"],
};
// The chord of any bar of the song (the bass and the montuno look a bar ahead)
function chordAt(bar) {
  const s = sectionAt(info, Math.min(bar, info.length - 1));
  if (s.type === "breakdown" || s.type === "build") return CHORDS[PROGRESSIONS[s.type][s.bar]];
  if (s.type === "outro" && s.bar >= 14) return CHORDS.Bm; // the last chord
  return CHORDS[PROGRESSIONS[s.prog ?? "main"][s.bar % 4]];
}

// ── Bass ─────────────────────────────────────────────────────
// One character per 16th, never on a kick: r = root, f = fifth, o = the root
// an octave up, n = the NEXT bar's root (the tumbao's early arrival),
// l = a half step below it, "-" holds, "." is silence.
const BASS = {
  A: "..r. ..f- ..r. ..n-", // the tumbao, plain
  B: "..rr ..f- .or. .ln-", // rolling, with an octave pop and a lead-in
  C: "..rr .of- .or. .ln-", // the busiest, for the Fiesta
  pulse: "..r. ..r. ..r. ..r.", // the build
};
function bassMidi(symbol, chord, next) {
  if (symbol === "f") return chord.root <= 45 ? chord.root + 7 : chord.root - 5;
  return { r: chord.root, o: chord.root + 12, n: next.root, l: next.root - 1 }[symbol];
}
// The sub copies the bass in one fixed octave (E1 to D♯2)
const subMidi = (midi) => 28 + ((((midi - 28) % 12) + 12) % 12);

// ── Drums and percussion ─────────────────────────────────────
const KICK = "x... x... x... x...";
const HATS = "..x. ..x. ..x. ..x."; // open hat on every off-beat
const CLAP = ".... x... .... x...";
const SHAKER = [0.5, 0.25, 0.9, 0.3]; // how hard each 16th of a beat is
const CLAVE = "x..x ..x. ..x. x..."; // 3-2 son clave
const CASCARA = "x.xx .x.x x.x. xx.x"; // the woodblock: the timbales' shell pattern
const BELL = "x... x.x. x... x.x."; // the bell, on the beat with a skip
// Congas: h = a soft touch, S = slap, o = open tone, l = the low drum
const CONGAS = {
  A: ["h.Sh h.oo h.Sh h.oo"],
  B: ["h.Sh h.oo h.Sh h.oo", "h.Sh h.oo hhSh .lol"],
};
// Timbale fills for the second half of a section's last bar:
// h = high drum, l = low drum, r = a click on the shell
const FILLS = {
  a: ".... .... h.hh .l.l",
  b: ".... .... hh.l .hll",
  roll: ".... .... ..rr rrrr", // the abanico: a roll that lands on the next downbeat
};

// ── The guitar's hook ────────────────────────────────────────
// One token per 16th ("-" holds, "." is silence, + joins two strings played
// together). Four bars, a chord each; the rhythm of the first three bars is
// the clave's. Each hook is a statement and an answer.
const HOOKS = {
  // Over Bm → A → G → F♯: an arpeggio that steps down, then a run over the F♯
  A: [
    `B4  .  .  D5  .  .  F#5 -  .  .  E5  .  D5  .  B4  .
     A4  .  .  C#5 .  .  E5  -  .  .  D5  .  C#5 .  A4  .
     G4  .  .  B4  .  .  D5  -  .  .  E5  .  D5  .  B4  .
     C#5 -  .  A#4 .  .  F#4 .  G4  A#4 C#5 .  E5  D5  C#5 A#4`,
    // the answer climbs to A, and stops on F♯ to leave the trumpets room
    `B4  .  .  D5  .  .  F#5 -  .  .  G5  .  F#5 .  A5  .
     A5  -  .  E5  .  .  C#5 -  .  .  E5  .  C#5 .  A4  .
     B4  .  .  D5  .  .  G5  -  .  .  F#5 .  E5  .  D5  .
     C#5 .  A#4 .  C#5 .  E5  .  F#5 -  -  .  .  .  .  .`,
  ],
  // Over D → A → Em → F♯: the same shape a third higher, with two-string stabs
  C: [
    `F#5+A5 .  .  D5  .  .  F#5 -  .  .  A5  .  F#5 .  D5  .
     E5+A5  .  .  C#5 .  .  E5  -  .  .  A5  .  E5  .  C#5 .
     E5+G5  .  .  B4  .  .  E5  -  .  .  G5  .  F#5 .  E5  .
     F#5    -  .  E5  .  .  C#5 .  A#4 C#5 E5 .  G5  F#5 E5  C#5`,
    `F#5+A5 .  .  D5  .  .  F#5 -  .  .  A5  .  F#5 .  A5  .
     A5     -  .  E5  .  .  C#5 -  .  .  E5  .  A4  .  C#5 .
     B4     .  .  E5  .  .  G5  -  .  .  F#5 .  E5  .  D5  .
     C#5    .  A#4 .  F#4 .  A#4 .  C#5 -  -  .  .  .  .  .`,
  ],
};
// The build: the hook's first bar over Em and G (then the guitar strums)
const BUILD_RIFF = `
  B4  .  .  E5  .  .  G5  -  .  .  F#5 .  E5  .  B4  .
  B4  .  .  E5  .  .  G5  -  .  .  A5  .  G5  .  E5  .
  B4  .  .  D5  .  .  G5  -  .  .  F#5 .  E5  .  D5  .
  B4  .  .  D5  .  .  G5  -  .  .  A5  .  G5  .  D5  .`;
// The breakdown's fingerpicking: which string of the chord's `arp` shape plays
// on each 8th note, over two bars
const ARPEGGIO = [0, 1, 2, 3, 4, 3, 2, 3, 0, 2, 3, 4, 3, 2, 1, 2];

// ── The trumpets ─────────────────────────────────────────────
// Stabs (eight bars, over the main chords): short answers in the hook's gaps,
// and a rising F♯ arpeggio where the guitar stops
const STABS = `
  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .
  .  .  .  .  .  .  .  .  C#5+E5 .  .  C#5+E5 .  .  .  .
  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .
  A#4+C#5 .  .  .  .  .  .  .  .  .  .  .  C#5+E5 .  A#4+C#5 .
  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .
  .  .  .  .  .  .  .  .  C#5+E5 .  .  C#5+E5 .  .  E5+A5 .
  .  .  .  .  .  .  .  .  B4+D5 .  .  B4+D5 .  .  .  .
  .  .  .  .  .  .  .  .  .  .  A#4 C#5 E5 -  F#5 -`;
// The fanfare (eight bars, over the lifted chords): a tune of long notes that
// climbs to A♯ and lands on B
const FANFARE = `
  .   .  .  .  F#5 -  -  -  A5  -  -  -  -  -  F#5 -
  E5  -  -  -  -   -  -  -  .   .  C#5 - E5 -  A5  -
  G5  -  -  -  -   -  F#5 - E5  -  -  -  -  -  .   .
  E5  -  F#5 - -   -  A#5 - -   -  -  -  -  -  .   .
  B5  -  -  -  A5  -  -  -  F#5 -  -  -  -  -  A5  -
  A5  -  -  -  -   -  E5  - .   .  C#5 - E5 -  A5  -
  B5  -  -  -  -   -  A5  - G5  -  -  -  E5 -  -   -
  F#5 -  -  -  -   -  -  -  -   -  -  -  .  .  .   .`;
// The second trumpet's line under it, the last time round
const FANFARE_LOW = `
  .   .  .  .  D5  -  -  -  F#5 -  -  -  -  -  D5  -
  C#5 -  -  -  -   -  -  -  .   .  A4 -  C#5 - E5  -
  E5  -  -  -  -   -  D5  - B4  -  -  -  -  -  .   .
  C#5 -  C#5 - -   -  E5  - -   -  -  -  -  -  .   .
  F#5 -  -  -  F#5 -  -  -  D5  -  -  -  -  -  F#5 -
  E5  -  -  -  -   -  C#5 - .   .  A4 -  C#5 - E5  -
  G5  -  -  -  -   -  E5  - E5  -  -  -  B4 -  -   -
  A#4+C#5 - - - -  -  -  -  -   -  -  -  .  .  .   .`;
// The build's last two bars: stabs climbing the F♯ chord
const BUILD_HORNS = `
  F#4+A#4 .  .  .  F#4+A#4 .  .  .  A#4+C#5 .  .  .  A#4+C#5 .  .  .
  C#5+E5  .  .  .  C#5+E5  .  .  .  E5+F#5  -  -  -  .  .  .  .`;

// ── The muted trumpet (breakdown) ────────────────────────────
// Sixteen bars of long notes. It sighs from G down to F♯ over the B minor,
// and the second time it reaches up to A before the C major chord.
const MUTED = `
  .   .  .  .  .   .  .  .  .   .  .  .  .   .  .  .
  .   .  .  .  .   .  .  .  .   .  B4 -  E5  -  F#5 -
  G5  -  -  -  F#5 -  -  -  -   -  -  -  D5  -  B4  -
  D5  -  -  -  -   -  -  -  -   -  .  .  B4  -  D5  -
  E5  -  -  -  D5  -  -  -  -   -  -  -  B4  -  G4  -
  B4  -  -  -  -   -  -  -  -   -  .  .  B4  -  D5  -
  C#5 -  -  -  -   -  A#4 - -   -  -  -  C#5 -  E5  -
  E5  -  -  -  -   -  D5  - C#5 -  -  -  -   -  .   .
  .   .  .  .  .   .  .  .  .   .  B4 -  E5  -  G5  -
  A5  -  -  -  G5  -  -  -  -   -  -  -  E5  -  G5  -
  F#5 -  -  -  -   -  -  -  -   -  -  -  D5  -  F#5 -
  A5  -  -  -  -   -  F#5 - -   -  -  -  D5  -  -   -
  E5  -  -  -  -   -  -  -  -   -  G5 -  -   -  E5  -
  G5  -  -  -  -   -  E5  - C5  -  -  -  -   -  .   .
  C#5 -  -  -  -   -  E5  - -   -  -  -  G5  -  -   -
  F#5 -  -  -  -   -  -  -  -   -  -  -  -   -  .   .`;
// The very end: the sigh once more, coming to rest on B
const SIGH = `
  G5  -  -  -  F#5 -  -  -  -   -  -  -  D5  -  -   -
  B4  -  -  -  -   -  -  -  -   -  -  -  .   .  .   .`;

// ── The piano montuno ────────────────────────────────────────
// O = the chord's `oct` note in octaves, i = its two inner notes,
// N = the next bar's octaves, a 16th early
const MONTUNO = "O.iO .i.O .i.O .i.N";

// ── Automation ───────────────────────────────────────────────
// [bar, value] points; the conductor reads these on every 16th note.
// Repeating a bar makes an instant jump.

// Drum lowpass: the intro opens up from a muffled thump, the breakdown's
// percussion is across the square, and the last bars sink.
const BEAT_CUTOFF = automation(
  [[0, 800], [8, 2400], [14, 9000], [16, 18000], [64, 18000], [64, 4500], [78, 7000], [80, 18000], [138, 18000], [143, 1200]],
  { exponential: true },
);
// The bass's filter: opens as the groove settles, sweeps up through the build
const BASS_CUTOFF = automation(
  [[16, 420], [28, 900], [32, 1500], [48, 1900], [80, 1900], [80, 500], [87.75, 2400], [88, 2000], [104, 2600], [120, 1700], [128, 1500], [140, 400]],
  { exponential: true },
);
// The guitar: up in the breakdown, where it carries the harmony alone
const GUITAR_LEVEL = automation([[64, 1], [64, 1.25], [80, 1.25], [80, 1]]);
// How much of the guitar goes to the echo: more when it has room
const GUITAR_ECHO = automation([[0, 0.3], [16, 0.3], [16, 0.12], [64, 0.12], [64, 0.28], [80, 0.28], [80, 0.1], [120, 0.1], [120, 0.26], [144, 0.4]]);
// Thins the whole mix out at the top of the build, so the drop hits harder
const MIX_HIGHPASS = automation([[86, 20], [87.75, 300], [88, 20]], { exponential: true });
// A gentle fade under the last chord
const FADE_OUT = automation([[143, 1], [144, 0.55]], { exponential: true });

// ── Little helpers ───────────────────────────────────────────
const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);

// A small deterministic "random" number from 0 to 1 for (bar, step, salt), so
// the same bar always plays the same way.
function hash(bar, step, salt = 0) {
  let h = Math.imul(bar + 1, 73856093) ^ Math.imul(step + 1, 19349663) ^ Math.imul(salt + 1, 83492791);
  h = Math.imul(h ^ (h >>> 15), 2246822519);
  h = Math.imul(h ^ (h >>> 13), 3266489917);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
// A player's timing: up to `ms` behind the beat, by a different amount each note
const late = (ms, bar, step, salt) => (ms / 1000) * hash(bar, step, salt);

// The recordings the song plays; the player loads them before it starts.
export const load = () =>
  Promise.all(["guitar-nylon", "trumpet", "trumpet-harmon", "piano", "drums", "hand-percussion"].map(loadSamples));

// Every instrument's level in dB: the first place to look when balancing.
// MIX_TRIM then sets the whole mix (it leaves the peaks about 2.5 dB of headroom).
const MIX_TRIM = 0.95;
const VOLUME = { kick: -6.5, clap: -12, hat: -26, shaker: -23, congas: -8, clave: -18, block: -15, bell: -13, timbales: -8, crash: -22, sub: -10.5, bass: -15, guitar: -4.5, trumpets: -5, harmon: -2, piano: -2.5, riser: -24 };

export function createSong() {
  const { add, dispose } = collector();

  // ── Mixing ──────────────────────────────────────────────────
  //   kick, clap, hat ───────────→ drumFilter ──┐
  //   hand percussion ─→ percBus ─→ drumFilter ──┤
  //   bass, sub ─→ bassBus (ducks hard) ─────────┼→ out ─→ mixHighpass ─→ speakers
  //   guitar, trumpets, piano ─→ musicBus ───────┤
  //   reverb, echo, crash, riser ────────────────┘
  // The bass, the music and (a little) the percussion duck on every kick.
  const mixHighpass = add(new Tone.Filter({ type: "highpass", frequency: 20, rolloff: -12 }));
  mixHighpass.chain(add(new Tone.Gain(MIX_TRIM)), Tone.getDestination());
  const out = add(new Tone.Gain(1).connect(mixHighpass));

  // One shared reverb (the square's walls) and one shared ping-pong echo.
  const reverbIn = add(new Tone.Filter(220, "highpass"));
  const reverb = add(new Tone.Reverb({ decay: 2.6, preDelay: 0.02, wet: 1 }));
  reverbIn.chain(reverb, out);
  const verbSend = (amount) => add(new Tone.Gain(amount).connect(reverbIn));

  const delayIn = add(new Tone.Filter(300, "highpass"));
  const delay = add(new Tone.PingPongDelay({ delayTime: "8n.", feedback: 0.32, wet: 1 }));
  const delayTone = add(new Tone.Filter({ type: "lowpass", frequency: 3600, rolloff: -12 }));
  delayIn.chain(delay, delayTone, out);
  delayTone.connect(verbSend(0.2));
  const delaySend = (amount) => add(new Tone.Gain(amount).connect(delayIn));

  const drumFilter = add(new Tone.Filter({ type: "lowpass", frequency: 18000, rolloff: -24 }).connect(out));
  const percBus = add(new Tone.Gain(1).connect(drumFilter));
  percBus.connect(verbSend(0.1));
  const bassBus = add(new Tone.Gain(1).connect(out));
  const musicBus = add(new Tone.Gain(1).connect(out));

  // Smooth sidechain: dips just before the kick and eases back.
  function duck(gain, time, depth, recover) {
    gain.cancelAndHoldAtTime(Math.max(0, time - 0.01));
    gain.linearRampToValueAtTime(depth, time);
    gain.linearRampToValueAtTime(depth, time + 0.04);
    gain.linearRampToValueAtTime(1, time + recover);
  }

  // ── The drum machine ────────────────────────────────────────
  // Kick: a sine that drops fast in pitch, tuned to B
  const kickSynth = add(
    new Tone.MembraneSynth({
      pitchDecay: 0.04,
      octaves: 5,
      envelope: { attack: 0.001, decay: 0.34, sustain: 0, release: 0.06 },
      volume: VOLUME.kick,
    }).connect(drumFilter),
  );
  function kick(time, velocity = 1) {
    kickSynth.triggerAttackRelease("B1", 0.24, time, velocity);
    duck(bassBus.gain, time, 0.35, 0.14);
    duck(musicBus.gain, time, 0.65, 0.2);
    duck(percBus.gain, time, 0.72, 0.08);
  }

  // Open hat: filtered noise, short, a touch to the right
  const hatSynth = add(
    new Tone.NoiseSynth({
      noise: { type: "white" },
      envelope: { attack: 0.002, decay: 0.12, sustain: 0, release: 0.03 },
      volume: VOLUME.hat,
    }),
  );
  hatSynth.chain(add(new Tone.Filter(7500, "highpass")), add(new Tone.Filter(11000, "lowpass")), add(new Tone.Panner(0.18)), drumFilter);
  const hat = (time, velocity = 1) => hatSynth.triggerAttack(time, velocity);

  // Clap: three quick bursts of noise and a softer tail, through a bandpass
  const clapTone = add(new Tone.Filter({ type: "bandpass", frequency: 1400, Q: 0.9 }));
  clapTone.connect(drumFilter);
  clapTone.connect(verbSend(0.2));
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
      envelope: { attack: 0.002, decay: 0.15, sustain: 0, release: 0.03 },
      volume: VOLUME.clap + 2,
    }).connect(clapTone),
  );
  function clap(time, velocity = 1) {
    for (let i = 0; i < 3; i++) clapBurst.triggerAttack(time + i * 0.011, velocity * (0.6 + i * 0.15));
    clapTail.triggerAttack(time + 0.022, velocity);
  }

  function beat(time, bar, step, { kick: kicks = 1, clap: claps = true, hats = true } = {}) {
    if (kicks && hit(KICK, step)) kick(time, kicks);
    if (hats && hit(HATS, step)) hat(time, 0.75 + 0.25 * hash(bar, step, 1));
    if (claps && hit(CLAP, step)) clap(time);
  }

  // ── Hand percussion (recordings, each in its own place) ─────
  const place = (pan, low = 150) => {
    const filter = add(new Tone.Filter(low, "highpass"));
    filter.chain(add(new Tone.Filter({ type: "lowpass", frequency: 9000, rolloff: -12 })), add(new Tone.Panner(pan)), percBus);
    return filter;
  };
  const shaker = add(kit("hand-percussion", { volume: VOLUME.shaker }).connect(place(-0.15, 500)));
  const claves = add(kit("hand-percussion", { volume: VOLUME.clave }).connect(place(0.35, 400)));
  const block = add(kit("hand-percussion", { volume: VOLUME.block }).connect(place(0.22, 300)));
  const congas = add(kit("hand-percussion", { volume: VOLUME.congas }).connect(place(-0.3, 110)));
  const bell = add(kit("drums", { volume: VOLUME.bell }).connect(place(0.1, 600)));
  const timbales = add(kit("drums", { volume: VOLUME.timbales }));
  const timbaleTone = place(0.3, 160);
  timbales.connect(timbaleTone);
  timbaleTone.connect(verbSend(0.18));

  const CONGA_SOUND = {
    h: { hit: "conga", velocity: 0.2 },
    S: { hit: "congaHigh", velocity: 0.7 },
    o: { hit: "conga", velocity: 0.75 },
    l: { hit: "congaLow", velocity: 0.85 },
  };
  // Timbales: the kit's toms tuned up a sixth or so, and the rim as the shell
  // (drum, tuning, and how hard it is hit: the rim cuts through on its own)
  const TIMBALE_SOUND = { h: ["tom", 1.7, 1], l: ["tomLow", 1.6, 1], r: ["rim", 1.2, 0.45] };
  function timbale(symbol, time, velocity, tune = 1) {
    const [drum, rate, touch] = TIMBALE_SOUND[symbol];
    timbales.play(drum, time, velocity * touch, { rate: rate * tune });
  }
  function fill(time, bar, step, name, level = 1) {
    const f = noteAt(FILLS[name], step);
    if (f) timbale(f.symbol, time + late(5, bar, step, 41), level * (0.55 + 0.03 * step) * (0.9 + 0.1 * hash(bar, step, 42)));
  }

  // Each part's number is how hard it plays (0 = out)
  function percussion(time, bar, step, { shake = 1, clave = 1, conga = null, wood = 0, ride = 0, level = 1 } = {}) {
    if (shake > 0) {
      shaker.play("shaker", time + late(6, bar, step, 31), level * shake * SHAKER[step % 4] * (0.85 + 0.3 * hash(bar, step, 2)));
    }
    if (clave > 0 && hit(CLAVE, step)) {
      claves.play("claves", time + late(4, bar, step, 32), level * clave * (0.7 + 0.12 * hash(bar, step, 3)));
    }
    if (wood > 0 && hit(CASCARA, step)) {
      const accent = hit(CLAVE, step) ? 0.8 : 0.5;
      block.play("woodblock", time + late(4, bar, step, 33), level * wood * accent * (0.9 + 0.2 * hash(bar, step, 4)));
    }
    if (ride > 0 && hit(BELL, step)) {
      bell.play("bell", time + late(4, bar, step, 34), level * ride * (step % 8 === 0 ? 0.8 : 0.55) * (0.9 + 0.2 * hash(bar, step, 5)));
    }
    if (conga) {
      const patterns = CONGAS[conga];
      const c = noteAt(patterns[bar % patterns.length], step);
      if (c) {
        const sound = CONGA_SOUND[c.symbol];
        congas.play(sound.hit, time + late(5, bar, step, 35), level * sound.velocity * (0.85 + 0.15 * hash(bar, step, 6)));
      }
    }
  }

  // ── Bass: a plucky filtered saw for the low mids, plus a sine sub ──
  const bassTone = add(new Tone.Filter({ type: "lowpass", frequency: 1500, rolloff: -12 }));
  const bassMid = add(
    new Tone.MonoSynth({
      oscillator: { type: "sawtooth" },
      filter: { type: "lowpass", Q: 0.5, rolloff: -24 },
      envelope: { attack: 0.008, decay: 0.2, sustain: 0.6, release: 0.05 },
      filterEnvelope: { attack: 0.006, decay: 0.14, sustain: 0.25, release: 0.08, baseFrequency: 170, octaves: 2.2, exponent: 2 },
      volume: VOLUME.bass,
    }),
  );
  bassMid.chain(bassTone, add(new Tone.Filter(110, "highpass")), bassBus); // the sub takes the bottom
  const bassSub = add(
    new Tone.Synth({
      oscillator: { type: "sine" },
      envelope: { attack: 0.012, decay: 0.1, sustain: 0.9, release: 0.06 },
      volume: VOLUME.sub,
    }).connect(bassBus),
  );
  function bassline(time, bar, step, name, chord, next, level = 1) {
    const b = noteAt(BASS[name], step);
    if (!b) return;
    const midi = bassMidi(b.symbol, chord, next);
    const duration = Math.max(0.06, steps(b.length) - 0.02);
    const velocity = level * (b.symbol === "o" ? 0.75 : 0.95) * (0.9 + 0.1 * hash(bar, step, 7));
    bassMid.triggerAttackRelease(hz(midi), duration, time, velocity);
    // Before a gap the sub rings on a little, under the kick (which ducks it)
    const ring = noteAt(BASS[name], step + b.length) ? 0 : steps(0.6);
    bassSub.triggerAttackRelease(hz(subMidi(midi)), duration + ring, time, velocity);
  }
  // A long, plain sub note (breakdown and ending)
  const subNote = (chord, time, length, velocity) => bassSub.triggerAttackRelease(hz(subMidi(chord.root)), length, time, velocity);

  // ── The guitar: a recorded nylon-string, a little to the left ──
  const guitarOut = add(new Tone.Gain(1).connect(musicBus)); // level follows GUITAR_LEVEL
  guitarOut.connect(verbSend(0.2));
  const guitarEcho = delaySend(0.12);
  guitarOut.connect(guitarEcho);
  const guitar = add(sampler("guitar-nylon", { release: 0.25, volume: VOLUME.guitar }));
  guitar.chain(
    add(new Tone.Filter({ type: "lowpass", frequency: 5000, rolloff: -12 })),
    add(new Tone.Filter(100, "highpass")),
    add(new Tone.Panner(-0.2)),
    guitarOut,
  );
  // One 16th of a line: picked notes ring a little past their length, and the
  // notes on the clave's strokes are dug in
  function pick(time, bar, step, n, level) {
    const accent = step === 0 || step === 3 || step === 6 ? 0.8 : 0.7;
    const velocity = level * accent * (0.9 + 0.14 * hash(bar, step, 8));
    const t = time + late(9, bar, step, 36);
    n.note.split("+").forEach((note, i) => guitar.triggerAttackRelease(note, steps(n.length + 1.2), t + i * 0.012, velocity));
  }
  // The hook: `phrase` picks the statement (0) or the answer (1); left out, they alternate
  function hook(time, bar, sb, step, name, level = 1, phrase = Math.floor(sb / 4) % 2) {
    const n = lineAt(HOOKS[name][phrase], (sb % 4) * 16 + step);
    if (n) pick(time, bar, step, n, level);
  }
  // A strummed chord: down from the low string, or up from the high one
  function strum(time, bar, step, notes, velocity, down = true) {
    const order = down ? notes : [...notes].reverse();
    const t = time + late(7, bar, step, 37);
    order.forEach((note, i) => guitar.triggerAttackRelease(note, steps(1.6), t + i * 0.008, velocity * (0.9 + 0.1 * (i / 3))));
  }
  // The breakdown's fingerpicking, an 8th note at a time; the thumb's note rings longest
  function arpeggio(time, bar, sb, step, chord) {
    if (step % 2) return;
    const string = ARPEGGIO[((sb % 2) * 16 + step) / 2];
    const velocity = (string === 0 ? 0.74 : string === 4 ? 0.68 : 0.56) * (0.9 + 0.16 * hash(bar, step, 9));
    guitar.triggerAttackRelease(chord.arp[string], steps(string === 0 ? 14 : 7), time + late(10, bar, step, 38), velocity);
  }

  // ── The trumpets: open, to the right; and one with a harmon mute ──
  const trumpets = add(sampler("trumpet", { attack: 0.005, release: 0.12, volume: VOLUME.trumpets }));
  const trumpetTone = add(new Tone.Filter({ type: "lowpass", frequency: 5200, rolloff: -12 }));
  trumpets.chain(trumpetTone, add(new Tone.Filter(220, "highpass")), add(new Tone.Panner(0.22)), musicBus);
  trumpetTone.connect(verbSend(0.28));
  trumpetTone.connect(delaySend(0.08));
  // form: "stabs", "fanfare", or "harmony" (the fanfare with the second trumpet's line under it)
  function horns(time, bar, sb, step, form, level = 1) {
    const index = (sb % 8) * 16 + step;
    const t = time + late(12, bar, step, 39);
    const play = (line, velocity) => {
      const n = lineAt(line, index);
      if (!n) return;
      const length = form === "stabs" ? Math.max(0.11, steps(n.length) * 0.8) : steps(n.length) - 0.03;
      trumpets.triggerAttackRelease(n.note.split("+"), length, t, level * velocity * (0.92 + 0.08 * hash(bar, step, 10)));
    };
    if (form === "stabs") return play(STABS, 1);
    play(FANFARE, 0.8);
    if (form === "harmony") play(FANFARE_LOW, 0.66);
  }

  const muted = add(sampler("trumpet-harmon", { attack: 0.01, release: 0.2, volume: VOLUME.harmon }));
  const mutedTone = add(new Tone.Filter({ type: "lowpass", frequency: 5000, rolloff: -12 }));
  muted.chain(mutedTone, add(new Tone.Panner(0.12)), musicBus);
  mutedTone.connect(verbSend(0.45));
  mutedTone.connect(delaySend(0.22));
  function mutedLine(time, bar, step, line, index, level = 0.8) {
    const n = lineAt(line, index);
    if (n) muted.triggerAttackRelease(n.note, steps(n.length) - 0.03, time + late(14, bar, step, 40), level * (0.9 + 0.1 * hash(bar, step, 11)));
  }

  // ── The piano montuno: both hands in octaves, a little to the right ──
  const piano = add(sampler("piano", { release: 0.3, volume: VOLUME.piano }));
  const pianoTone = add(new Tone.Filter({ type: "lowpass", frequency: 6000, rolloff: -12 }));
  piano.chain(pianoTone, add(new Tone.Filter(180, "highpass")), add(new Tone.Panner(0.3)), musicBus);
  pianoTone.connect(verbSend(0.14));
  function montuno(time, bar, step, chord, next, level = 1) {
    const m = noteAt(MONTUNO, step);
    if (!m) return;
    const c = m.symbol === "N" ? next : chord;
    const notes = m.symbol === "i" ? c.inner : [`${c.oct}4`, `${c.oct}5`];
    const velocity = level * (m.symbol === "i" ? 0.5 : 0.68) * (0.9 + 0.2 * hash(bar, step, 12));
    piano.triggerAttackRelease(notes, steps(1.7), time + late(8, bar, step, 43), velocity);
  }

  // ── Transition effects ──────────────────────────────────────
  // Riser: noise through a bandpass that never opens past 3.5 kHz. Swells
  // into new sections, and is the long rise in the build.
  const riserFilter = add(new Tone.Filter({ type: "bandpass", frequency: 400, Q: 1.4 }));
  const riserGain = add(new Tone.Gain(0).connect(out));
  riserGain.connect(verbSend(0.4));
  const riser = add(
    new Tone.NoiseSynth({
      noise: { type: "white" },
      envelope: { attack: 0.3, decay: 0.01, sustain: 1, release: 0.06 },
      volume: VOLUME.riser,
    }),
  );
  riser.chain(riserFilter, riserGain);
  function swell(time, length, top = 0.5) {
    const g = riserGain.gain;
    g.cancelAndHoldAtTime(time);
    g.linearRampToValueAtTime(0.04, time + 0.01);
    g.linearRampToValueAtTime(top, time + length);
    const f = riserFilter.frequency;
    f.cancelAndHoldAtTime(time);
    f.exponentialRampToValueAtTime(450, time + 0.01);
    f.exponentialRampToValueAtTime(3400, time + length);
    riser.triggerAttackRelease(length, time);
  }

  // Crash: the kit's cymbal, kept soft and dark
  const crashes = add(kit("drums", { volume: VOLUME.crash }));
  const crashTone = add(new Tone.Filter({ type: "lowpass", frequency: 8000, rolloff: -12 }));
  crashes.chain(add(new Tone.Filter(400, "highpass")), crashTone, out);
  crashTone.connect(verbSend(0.35));
  const crash = (time, velocity = 1) => crashes.play("crash", time, velocity);

  // ── Sections ────────────────────────────────────────────────
  // Each gets { time, bar, step, section, progress, chord, next }: section.bar
  // counts from the start of the section, progress goes 0 → 1 across it,
  // chord is this bar's and next is the following bar's.
  const isLastBar = (section) => section.bar === section.bars - 1;
  let riserOn = false; // the build's riser is sounding (reset whenever the song is rebuilt)

  // Last bar of a section: a swell rises into the next one, over a timbale fill.
  function turnaround(time, bar, step, name) {
    if (step === 0) swell(time, steps(15));
    fill(time, bar, step, name);
  }

  function intro({ time, bar, step, section }) {
    const sb = section.bar;
    // Kick and shaker from the start (muffled, see BEAT_CUTOFF); the clave
    // joins at bar 4, congas and hats at bar 8.
    beat(time, bar, step, { clap: false, hats: sb >= 8 });
    percussion(time, bar, step, { shake: Math.min(1, 0.5 + sb / 16), clave: sb >= 4 ? 1 : 0, conga: sb >= 8 ? "A" : null });
    // The guitar tries the hook out in the last four bars, from across the square
    if (sb >= 12) hook(time, bar, sb, step, "A", 0.45 + (sb - 12) * 0.07, 0);
    if (isLastBar(section)) turnaround(time, bar, step, "roll");
  }

  function groove({ time, bar, step, section, chord, next }) {
    const sb = section.bar;
    const last = isLastBar(section);
    if (sb === 0 && step === 0) {
      crash(time, 0.6);
      timbale("h", time, 0.7);
    }
    beat(time, bar, step, { clap: !(last && step >= 12) });
    percussion(time, bar, step, { conga: "A", wood: sb >= 8 ? 1 : 0 });
    bassline(time, bar, step, "A", chord, next);
    // The guitar calls (the hook's first and third bars) and waits for an answer
    if (sb >= 8 && sb % 2 === 0) hook(time, bar, sb, step, "A", 0.72, 0);
    if (last) turnaround(time, bar, step, "a");
  }

  // Hook, Plaza, Montuno and Fiesta (see `halves` in info.sections)
  function main({ time, bar, step, section, chord, next }) {
    const sb = section.bar;
    const part = section.halves[sb < 8 ? 0 : 1];
    const last = isLastBar(section);
    const intoBreakdown = last && info.sections[section.index + 1].type === "breakdown";
    const cut = intoBreakdown && step >= 8; // the beat stops halfway through the last bar

    if (step === 0 && (sb === 0 || sb === 8)) {
      crash(time, sb === 0 ? 0.75 : 0.45);
      if (sb === 0) timbale("h", time, 0.8);
    }
    beat(time, bar, step, { kick: cut ? 0 : 1, clap: !cut && !(last && step >= 12), hats: !cut });
    percussion(time, bar, step, { conga: part.congas, wood: part.block ? 1 : 0, ride: part.bell ? 1 : 0 });
    if (last) turnaround(time, bar, step, section.index % 2 ? "b" : "a");
    else if (sb === 7) fill(time, bar, step, "a", 0.7); // a smaller fill halfway

    if (!cut) bassline(time, bar, step, part.bass, chord, next);
    // the guitar steps back a little for the piano, and again for the fanfare
    hook(time, bar, sb, step, part.hook, part.montuno ? (part.horns === "stabs" || !part.horns ? 0.92 : 0.85) : 1);
    if (part.montuno) montuno(time, bar, step, chord, next);
    if (part.horns) horns(time, bar, sb, step, part.horns);
  }

  function breakdown({ time, bar, step, section, chord }) {
    const sb = section.bar;
    if (sb === 0 && step === 0) crash(time, 0.5);
    // A long sub note under each chord, the fingerpicked guitar (up in level,
    // see GUITAR_LEVEL) and the muted trumpet's tune.
    if (step === 0 && sb % 2 === 0) subNote(chord, time, steps(30), sb < 8 ? 0.3 : 0.4);
    arpeggio(time, bar, sb, step, chord);
    mutedLine(time, bar, step, MUTED, sb * 16 + step);
    // The first time round they are alone. Then the percussion drifts back
    // from across the square: shaker and clave, and congas for the last four bars.
    if (sb >= 8) percussion(time, bar, step, { shake: 0.8, clave: 0.8, conga: sb >= 12 ? "A" : null, level: 0.7 });
    if (isLastBar(section)) turnaround(time, bar, step, "roll");
  }

  function build({ time, bar, step, section, progress, chord, next }) {
    const sb = section.bar;

    // The breath before the drop: the last beat is silent.
    if (isLastBar(section) && step >= 12) {
      if (step === 12) {
        riser.triggerRelease(time);
        riserOn = false;
      }
      return;
    }

    // Noise riser: louder and brighter all the way up, climbing hardest at the top.
    if (!riserOn) {
      riser.triggerAttack(time);
      riserOn = true;
    }
    riserGain.gain.rampTo(0.04 + 0.96 * progress ** 1.6, steps(1), time);
    riserFilter.frequency.rampTo(320 * 2 ** (progress * 3.4), steps(1), time);

    // Kick and bass pulse for six bars, then out for the last two.
    if (sb === 0 && step === 0) timbale("h", time, 0.7);
    if (sb < 6) {
      beat(time, bar, step, { kick: 0.75 + progress * 0.25, clap: false });
      bassline(time, bar, step, "pulse", chord, next, 0.7 + progress * 0.3);
    }
    percussion(time, bar, step, { shake: 0.6 + progress * 0.4, conga: "B" });

    // Clap roll that doubles in speed every two bars.
    const every = [8, 8, 4, 4, 2, 2, 1, 1][sb];
    if ((step - (every === 8 ? 4 : 0)) % every === 0) clap(time, Math.min(1, 0.35 + progress * 0.65));

    // With the kick gone, a timbale roll climbs (8ths, then 16ths).
    if (sb >= 6 && (sb === 7 || step % 2 === 0)) {
      const k = (sb - 6) * 16 + step;
      timbale(k % 4 < 2 ? "l" : "h", time + late(4, bar, step, 44), 0.4 + (0.5 * k) / 28, 1 + k / 90);
    }

    // The guitar: the hook's first bar over Em and G, then the flamenco
    // rock between F♯ and G, strummed in 8ths and then 16ths.
    if (sb < 4) {
      const n = lineAt(BUILD_RIFF, sb * 16 + step);
      if (n) pick(time, bar, step, n, 0.7 + progress * 0.3);
    } else if (sb >= 6 || step % 2 === 0) {
      const accent = step % 4 === 0 ? 1 : step % 2 === 0 ? 0.8 : 0.6;
      strum(time, bar, step, chord.strum, (0.4 + progress * 0.45) * accent, step % 2 === 0);
    }
    // The piano warms up its montuno over the F♯, and the trumpets climb the chord.
    if (sb >= 4) montuno(time, bar, step, chord, next, 0.45 + (progress - 0.5) * 1.1);
    if (sb >= 6) {
      const n = lineAt(BUILD_HORNS, (sb - 6) * 16 + step);
      if (n) trumpets.triggerAttackRelease(n.note.split("+"), Math.max(0.12, steps(n.length) * 0.8), time + late(10, bar, step, 45), 0.6 + progress * 0.3);
    }
  }

  function lastcall({ time, bar, step, section, chord, next }) {
    const sb = section.bar;
    const last = isLastBar(section);
    // The Fiesta's fanfare lands here, on a B minor stab.
    if (sb === 0 && step === 0) {
      crash(time, 0.7);
      timbale("h", time, 0.8);
      trumpets.triggerAttackRelease(["B4", "D5", "F#5"], steps(3), time + late(10, bar, step, 46), 0.85);
    }
    beat(time, bar, step, { clap: !(last && step >= 12) });
    percussion(time, bar, step, { conga: "A", wood: 1 });
    bassline(time, bar, step, "A", chord, next);
    hook(time, bar, sb, step, "A", 0.95);
    if (last) turnaround(time, bar, step, "b");
  }

  function outro({ time, bar, step, section, chord, next }) {
    const sb = section.bar;
    if (sb === 0 && step === 0) crash(time, 0.55);

    if (sb < 14) {
      // Strip it back: the guitar's call for 8 bars, then the clap and congas
      // go, then the bass and hats, leaving kick, shaker and clave.
      beat(time, bar, step, { clap: sb < 8, hats: sb < 12 });
      percussion(time, bar, step, { shake: sb < 12 ? 1 : 0.7, conga: sb < 8 ? "A" : null });
      if (sb < 12) bassline(time, bar, step, "A", chord, next, sb < 8 ? 1 : 0.85);
      if (sb < 8 && sb % 4 === 0) hook(time, bar, sb, step, "A", 0.75 - sb * 0.03, 0);
    } else if (sb === 14 && step === 0) {
      // The last hit: one more kick, a crash, and B minor rolled across the strings.
      kick(time);
      crash(time, 0.6);
      ["B2", "F#3", "B3", "D4", "F#4", "B4"].forEach((note, i) => guitar.triggerAttackRelease(note, steps(28), time + i * 0.028, 0.72));
      piano.triggerAttackRelease(["B2", "B3"], steps(26), time + 0.01, 0.5);
      subNote(CHORDS.Bm, time, steps(24), 0.8);
    }
    // ...and the muted trumpet sighs once more.
    if (sb >= 14) mutedLine(time, bar, step, SIGH, (sb - 14) * 16 + step, 0.75);
  }

  const PLAY = { intro, groove, main, breakdown, build, lastcall, outro };

  // ── The conductor: runs on every 16th note ──────────────────
  // Each automation lane and the parameter it drives.
  const LANES = [
    [BEAT_CUTOFF, drumFilter.frequency],
    [BASS_CUTOFF, bassTone.frequency],
    [GUITAR_LEVEL, guitarOut.gain],
    [GUITAR_ECHO, guitarEcho.gain],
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

      PLAY[section.type]({ time, bar, step, section, progress, chord: chordAt(bar), next: chordAt(bar + 1) });
    }),
  );

  return dispose;
}
