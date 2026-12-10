// ─────────────────────────────────────────────────────────────
//  Lighthouse Keeper: instrumental post-rock in D major, with
//  B minor sections, at 96 bpm. Six minutes.
//
//  One person keeps a light burning through a long storm. The song is
//  one slow crescendo: every section adds a layer, from a single
//  delay-soaked guitar figure up to crashing drums and two tremolo-
//  picked guitars. Then it all falls away and the guitar figure is
//  left alone at dawn. The arpeggio (the lamp) never goes out.
//
//    bar   0  Lamp           the clean guitar arpeggio, alone
//    bar  16  Watch          bass guitar and glockenspiel (the THEME) join;
//                            brushes from bar 24, a cross-stick from bar 32
//    bar  40  Swell          B minor: strings and toms come in, the glockenspiel
//                            previews the STORM_THEME, a tremolo guitar swells up
//    bar  64  Storm          full drums with a ride bell; the tremolo lead plays
//                            the STORM_THEME low, then high, then holds one note
//                            like a beam over rolling toms, then a build
//    bar  96  Breaking Wave  D major again: the THEME on two tremolo guitars with
//                            crashes, at its biggest (octaves, then in harmony)
//    bar 128  Dawn           one last hit, the collapse, the arpeggio alone,
//                            and a final chord
//
//  Two melodies tell the story: THEME (the light, D major), first on the
//  glockenspiel and finally on the guitars, and STORM_THEME (B minor).
//  Loudness climbs section by section, from about -22 dB RMS to about -14
//  at the climax. Levels and brightness are automation lanes (see
//  AUTOMATION), read by the conductor at the bottom on every 16th note,
//  so the song plays right from the first bar of any section.
// ─────────────────────────────────────────────────────────────
import * as Tone from "tone";
import { automation, collector, everyStep, hit, lineAt, noteAt, sectionAt, steps } from "../lib/music.js";

export const info = {
  title: "Lighthouse Keeper",
  description:
    "Instrumental post-rock in D major and B minor: a lone delay-soaked guitar grows through a storm into a tremolo-picked climax.",
  style: "Post-rock", // a short label for the song list
  bpm: 96,
  tags: ["melancholy", "epic", "cinematic", "opus-5-5-extra"],
  length: 144, // bars: exactly six minutes
  // prog: the chord progression. arp: which arpeggio version each 8-bar
  // phrase uses; bass: which bass pattern (the last entry repeats).
  sections: [
    { name: "Lamp", start: 0, type: "lamp", prog: "major", arp: ["plain", "ornate"] },
    { name: "Watch", start: 16, type: "watch", prog: "major", arp: ["plain", "ornate", "plain"], bass: ["long", "long", "walk"] },
    { name: "Swell", start: 40, type: "swell", prog: "minor", arp: ["plain"], bass: ["walk", "eighths", "eighths"] },
    { name: "Storm", start: 64, type: "storm", prog: "minor", arp: ["plain"], bass: ["drive"] },
    { name: "Breaking Wave", start: 96, type: "wave", prog: "major", arp: ["ornate"], bass: ["wave"] },
    { name: "Dawn", start: 128, type: "dawn", prog: "dawn", arp: ["plain"] },
  ],
};

// ── Harmony ──────────────────────────────────────────────────
// Each chord: the bass guitar's root and fifth, and the string voicing
// (voiced so each note moves as little as possible to the next chord).
const CHORDS = {
  D: { root: "D2", fifth: "A2", strings: ["A3", "D4", "F#4", "A4"] },
  "A/C#": { root: "C#2", fifth: "E2", strings: ["A3", "C#4", "E4", "A4"] },
  Bm7: { root: "B1", fifth: "F#2", strings: ["A3", "B3", "D4", "F#4"] },
  Gmaj7: { root: "G1", fifth: "D2", strings: ["G3", "B3", "D4", "F#4"] },
  Bm: { root: "B1", fifth: "F#2", strings: ["B3", "D4", "F#4", "B4"] },
  G: { root: "G1", fifth: "D2", strings: ["B3", "D4", "G4", "B4"] },
  Em7: { root: "E2", fifth: "B2", strings: ["B3", "D4", "E4", "G4"] },
  "F#sus4": { root: "F#2", fifth: "C#3", strings: ["B3", "C#4", "F#4", "B4"] },
  "F#": { root: "F#2", fifth: "C#3", strings: ["A#3", "C#4", "F#4", "A#4"] },
};

// One chord per bar. Major is the light; minor is the storm.
const PROGRESSIONS = {
  major: ["D", "D", "A/C#", "A/C#", "Bm7", "Bm7", "Gmaj7", "Gmaj7"],
  minor: ["Bm", "Bm", "G", "G", "Em7", "Em7", "F#sus4", "F#"],
  // Dawn: once round, then home (D, G, D), and the last chord held for four bars
  dawn: ["D", "D", "A/C#", "A/C#", "Bm7", "Bm7", "Gmaj7", "Gmaj7", "D", "D", "Gmaj7", "Gmaj7", "D", "D", "D", "D"],
};

// ── The arpeggio: the clean guitar motif ─────────────────────
// One line per bar of each chord (one note name per 16th, "-" lets it ring).
// Straight 8ths, so the dotted-8th echo falls in between and fills the gaps.
// Listen to the top notes: each chord ends with the same falling "F#-E" sigh.
const ARP = {
  plain: {
    D: ["D3 - A4 - E5 - F#4 - A4 - F#5 - E5 - A4 -", "D3 - A4 - E5 - F#4 - A4 - A5 - F#5 - E5 -"],
    "A/C#": ["C#3 - A4 - E5 - E4 - A4 - F#5 - E5 - C#5 -", "C#3 - A4 - E5 - E4 - A4 - A5 - E5 - C#5 -"],
    Bm7: ["B2 - F#4 - D5 - D4 - A4 - F#5 - E5 - D5 -", "B2 - F#4 - D5 - D4 - A4 - B5 - A5 - F#5 -"],
    Gmaj7: ["G2 - D4 - B4 - F#4 - A4 - F#5 - E5 - D5 -", "G2 - D4 - B4 - F#4 - A4 - E5 - D5 - A4 -"],
    Bm: ["B2 - F#4 - D5 - B3 - F#4 - E5 - D5 - F#4 -", "B2 - F#4 - D5 - B3 - F#4 - F#5 - E5 - D5 -"],
    G: ["G2 - D4 - B4 - G3 - D4 - E5 - D5 - B4 -", "G2 - D4 - B4 - G3 - D4 - F#5 - E5 - D5 -"],
    Em7: ["E3 - B3 - G4 - D4 - G4 - D5 - B4 - G4 -", "E3 - B3 - G4 - D4 - G4 - E5 - D5 - B4 -"],
    "F#sus4": ["F#3 - C#4 - B4 - F#4 - B4 - E5 - C#5 - B4 -"],
    "F#": ["F#3 - C#4 - A#4 - F#4 - A#4 - E5 - C#5 - A#4 -"],
  },
  // The same figure with hammer-on turns at the top (major chords only;
  // anything missing here falls back to the plain version)
  ornate: {
    D: ["D3 - A4 - E5 - F#4 - A4 - F#5 E5 F#5 - A4 -", "D3 - A4 - E5 - F#4 - A4 - A5 - F#5 E5 D5 -"],
    "A/C#": ["C#3 - A4 - E5 - E4 - A4 - F#5 E5 F#5 - C#5 -", "C#3 - A4 - E5 - E4 - A4 - A5 - E5 C#5 B4 -"],
    Bm7: ["B2 - F#4 - D5 - D4 - A4 - F#5 E5 F#5 - D5 -", "B2 - F#4 - D5 - D4 - A4 - B5 - A5 F#5 E5 -"],
    Gmaj7: ["G2 - D4 - B4 - F#4 - A4 - F#5 E5 F#5 - D5 -", "G2 - D4 - B4 - F#4 - A4 - E5 - D5 C#5 A4 -"],
  },
};

// The final chord, strummed slowly from the low string up
const FINAL_STRUM = ["D3", "A3", "D4", "F#4", "A4", "E5"];

// ── Melodies ─────────────────────────────────────────────────
// THEME: the light. Three falling steps and a leap up, sequenced down the
// progression like a beam sweeping across the water. Over the major chords.
const THEME = [
  "F#5 - - - - - E5 - D5 - - - A5 - - -", //  D
  "F#5 - - - - - - - E5 - - - D5 - - -",
  "E5 - - - - - D5 - C#5 - - - A5 - - -", //  A/C#
  "E5 - - - - - - - - - - - . . . .",
  "D5 - - - - - C#5 - B4 - - - F#5 - - -", // Bm7
  "A5 - - - - - - - F#5 - - - E5 - - -",
  "D5 - - - - - E5 - F#5 - - - B5 - - -", //  Gmaj7
  "A5 - - - - - - - - - - - . . . .", //      left hanging...
];
// ...or, the second time round, coming home to D
const THEME_HOME = ["D5 - - - - - E5 - F#5 - - - E5 - - -", "D5 - - - - - - - - - - - . . . ."];

// STORM_THEME: the same rhythm, but each phrase starts higher (the sea rising).
// Over the minor chords.
const STORM_THEME = [
  "F#5 - - - - - E5 - D5 - - - B4 - - -", //  Bm
  "D5 - - - - - - - C#5 - - - B4 - - -",
  "G5 - - - - - F#5 - E5 - - - B4 - - -", //  G
  "D5 - - - - - - - E5 - - - F#5 - - -",
  "B5 - - - - - A5 - G5 - - - E5 - - -", //   Em7
  "G5 - - - - - - - F#5 - - - E5 - - -",
  "F#5 - - - - - G5 - A5 - - - B5 - - -", //  F#sus4
  "A#5 - - - - - - - - - - - . . . .", //     F#
];

// The beam: one high note held through the storm while the chords change under it
const STORM_BEAM = [
  "B5 - - - - - - - - - - - - - - -",
  "B5 - - - - - - - A5 - - - F#5 - - -",
  "B5 - - - - - - - - - - - - - - -",
  "B5 - - - - - - - A5 - - - G5 - - -",
  "B5 - - - - - - - - - - - - - - -",
  "B5 - - - - - - - D6 - - - C#6 - - -",
  "B5 - - - - - - - - - - - - - - -",
  "A#5 - - - - - - - - - - - - - - -",
];

// The tremolo guitar's first entrance: long notes climbing out of the swell
const SWELL_LINE = [
  "B4 - - - - - - - - - - - - - - -",
  "B4 - - - - - - - - - - - - - - -",
  "D5 - - - - - - - - - - - - - - -",
  "D5 - - - - - - - - - - - - - - -",
  "E5 - - - - - - - - - - - - - - -",
  "E5 - - - - - - - - - - - - - - -",
  "F#5 - - - - - - - - - - - - - - -",
  "F#5 - - - - - - - E5 - - - C#5 - - -",
];

// ── Bass guitar patterns ─────────────────────────────────────
// Two bars each (one per bar of a chord). r = root, o = root an octave up,
// f = the chord's fifth, n = the next chord's root (an approach note),
// "-" holds, "." is silence.
const BASS = {
  long: ["r--- ---- ---- ----", "r--- ---- ---- ----"],
  walk: ["r--- ---- ---- ----", "r--- ---- f--- n---"],
  eighths: ["r.r. r.r. r.r. r.r.", "r.r. r.r. r.r. f.n."],
  drive: ["r-r- r-r- r-r- r-r-", "r-r- r-r- o-r- f-n-"],
  wave: ["r-r- r-o- r-r- r-o-", "r-r- r-o- r-o- f-n-"],
};

// ── Drums ────────────────────────────────────────────────────
// Kit grooves: x = hit, o = soft hit. kick has two bars that alternate.
// ride is the washy ride cymbal, bell is the ride's bell.
const GROOVES = {
  half: {
    kick: ["x... .... ..x. ....", "x... .... ..x. ..x."],
    snare: ".... .... x... ....",
    ride: "x.o. x.o. x.o. x.o.",
    bell: "x... x... x... x...",
  },
  full: {
    kick: ["x... ..x. x... ....", "x... ..x. x.x. ...."],
    snare: ".... x... .... x...",
    ride: "x.o. x.o. x.o. x.o.",
    bell: "x... x... x... x...",
  },
  // The beam phrase: floor toms rolling like thunder, snare only on beat 4
  thunder: {
    kick: ["x... ..x. x... ..x.", "x..x ..x. x... ..x."],
    snare: ".... .... .... x...",
    toms: "F.f. R.f. F.f. R.ff",
  },
  wave: {
    kick: ["x... ..x. x.x. ....", "x..x ..x. x... ..x."],
    snare: ".... x... .... x..o",
    ride: "x.o. x.o. x.o. x.o.",
    bell: "x.o. x.o. x.o. x.o.",
  },
};

// Toms: F/f floor tom, R/r rack tom, H/h high tom (capitals are harder hits)
const TOMS = {
  heartbeat: "F... .... F.f. ....",
  rolling: "F.r. f.r. F.r. f.rr",
  surge: "F.rr F.rr F.rr FrFr",
  climb: "FrFr FrFr FRFR HRHR",
  fill: ".... .... HHRR FfFF",
  big: "HhHh RrRr FfFf FFFF",
};

// Brushes: S = a slow swish, t = a light tap
const BRUSH = "t.t. S.t. t.t. S.tt";
// Cross-stick (rimshot) patterns
const RIM = { watch: ".... .... .... x...", swell: ".... .... x... ..o." };

// ── Automation ───────────────────────────────────────────────
// [bar, value] points; the conductor reads these on every 16th note.
// This is where the long crescendo lives.

// The arpeggio is the whole song in Lamp (growing a little), then steps back as layers arrive
const ARP_LEVEL = automation([[0, 0.9], [16, 1], [40, 0.95], [48, 0.82], [64, 0.62], [96, 0.55], [128, 0.55], [130, 0.95]]);
const ARP_CUTOFF = automation(
  [[0, 1700], [16, 2100], [40, 2400], [64, 3000], [96, 3800], [128, 3800], [134, 2400], [144, 1500]],
  { exponential: true },
);
// Echo feedback: drenched when the guitar is alone, tighter when it's busy
const ECHO = automation([[0, 0.4], [8, 0.48], [16, 0.45], [40, 0.42], [64, 0.35], [96, 0.3], [128, 0.3], [132, 0.5], [144, 0.55]]);
// Strings fade in through the Swell, open up, and fall away at Dawn
const STRINGS_LEVEL = automation([[40, 0], [44, 0.6], [56, 0.75], [64, 0.85], [96, 1], [128, 1], [133, 0], [139, 0], [140, 0.6]]);
const STRINGS_CUTOFF = automation(
  [[40, 600], [56, 1200], [64, 1900], [96, 2800], [128, 2800], [133, 1000], [144, 900]],
  { exponential: true },
);
const BASS_LEVEL = automation([[16, 0.7], [32, 0.8], [40, 0.8], [64, 0.85], [96, 1], [130, 1], [140, 0.6]]);
const LEAD_LEVEL = automation([[56, 0.55], [64, 0.8], [72, 0.9], [96, 0.95], [128, 0.95], [130, 0.4]]);
const LEAD_CUTOFF = automation(
  // About 3 kHz at most: the drive makes harmonics far above this, and the
  // steep lowpass after it keeps them out. Darker still in bars 112-120,
  // where the melody is an octave up and bright enough.
  [[56, 1500], [64, 2200], [72, 2700], [96, 3000], [111.9, 3000], [112, 2700],
   [119.9, 2700], [120, 3000], [128, 3000], [130, 1500]],
  { exponential: true },
);
const DRUM_LEVEL = automation([[0, 0.9], [64, 0.85], [96, 1]]);
// The final fade, while the last chord rings
// 0.84 = -1.5 dB of headroom: the Storm and the Breaking Wave peaked near -1 dBFS
const MASTER = automation([[0, 0.84], [141, 0.84], [144, 0.034]], { exponential: true });

// ── Small helpers (plain functions, no audio) ────────────────

// A deterministic "random" number in [0, 1) for humanizing
function hash(a, b, salt = 0) {
  let h = Math.imul(a + 1, 374761393) ^ Math.imul(b + 1, 668265263) ^ Math.imul(salt + 1, 1103515245);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

const pickCycle = (list, cycle) => list[Math.min(cycle, list.length - 1)];

// The chord playing in any bar of the song
function chordAt(bar) {
  const section = sectionAt(info, bar);
  const prog = PROGRESSIONS[section.prog];
  return prog[section.bar % prog.length];
}

// Does a new chord start on this bar, and how many bars does it last?
function chordStarts(bar) {
  return sectionAt(info, bar).bar === 0 || chordAt(bar - 1) !== chordAt(bar);
}
function chordBars(bar) {
  const section = sectionAt(info, bar);
  const end = section.start + section.bars;
  let n = 1;
  while (bar + n < end && chordAt(bar + n) === chordAt(bar)) n++;
  return n;
}

// The THEME's bar i, coming home at the end if asked
const themeBar = (i, home) => (home && i >= 6 ? THEME_HOME[i - 6] : THEME[i]);

// Which note of a melody line is sounding on this step (it may have started earlier)
function heldAt(line, step) {
  for (let s = step; s >= 0; s--) {
    const n = lineAt(line, s);
    if (n) return s + n.length > step ? { ...n, start: s } : undefined;
  }
  return undefined;
}

// One character of a grid like "F.r. f.r. ..."
const grids = new Map();
function charAt(pattern, step) {
  if (!grids.has(pattern)) grids.set(pattern, pattern.replace(/\s/g, ""));
  const p = grids.get(pattern);
  return p[step % p.length];
}

// Note name → frequency, optionally transposed (remembered, as it's asked often)
const frequencies = new Map();
function freq(note, semitones = 0) {
  const key = `${note}|${semitones}`;
  if (!frequencies.has(key)) frequencies.set(key, Tone.Frequency(note).transpose(semitones).toFrequency());
  return frequencies.get(key);
}

// A third below in D major (for the twin-guitar harmony): 3 or 4 semitones down,
// whichever stays in the key
const D_MAJOR = new Set([1, 2, 4, 6, 7, 9, 11]); // C# D E F# G A B
function thirdBelow(note) {
  const key = `third|${note}`;
  if (!frequencies.has(key)) {
    const midi = Tone.Frequency(note).toMidi();
    const below = D_MAJOR.has((midi - 3) % 12) ? midi - 3 : midi - 4;
    frequencies.set(key, Tone.Frequency(below, "midi").toFrequency());
  }
  return frequencies.get(key);
}

export function createSong() {
  const { add, dispose } = collector();

  // Mono synths throw if started twice at the same moment. Every trigger of
  // a mono synth asks ok() first, so overlapping parts can never collide.
  const lastStart = new Map();
  function ok(synth, time) {
    if (time <= (lastStart.get(synth) ?? -1)) return false;
    lastStart.set(synth, time);
    return true;
  }

  // ── Mixing ──────────────────────────────────────────────────
  //   arp ─→ chorus ─→ arpTone ─→ arpBus ─┐   (+ echo and reverb sends)
  //   glockenspiel ─────────────→ glockBus ┤
  //   strings ─→ stringTone ────→ stringBus┤
  //   leads ─→ drive ─→ leadTone ─→ leadBus┤
  //   bass ─→ bassBus (ducks) ─→ bassLevel ┤
  //   drums ────────────────────→ drumBus ─┼→ out ─→ speakers
  //   echo and reverb returns ─────────────┘
  const out = add(new Tone.Gain(MASTER(0)).toDestination());

  // One shared reverb and one shared echo, fed by send gains
  const reverb = add(new Tone.Reverb({ decay: 5.5, preDelay: 0.04, wet: 1 }));
  reverb.chain(add(new Tone.Filter({ type: "lowpass", frequency: 5000, rolloff: -12 })), add(new Tone.Gain(0.8)), out);
  const toReverb = (amount) => add(new Tone.Gain(amount).connect(reverb));

  // Dotted-8th ping-pong echo, the classic post-rock guitar delay. Its
  // repeats get darker (lowpass) and never muddy (highpass).
  const echo = add(new Tone.PingPongDelay({ delayTime: "8n.", feedback: 0.42, wet: 1 }));
  const echoReturn = add(new Tone.Gain(0.65).connect(out));
  echo.chain(
    add(new Tone.Filter({ type: "lowpass", frequency: 3000, rolloff: -12 })),
    add(new Tone.Filter(200, "highpass")),
    echoReturn,
  );
  echoReturn.connect(toReverb(0.25));
  const toEcho = (amount) => add(new Tone.Gain(amount).connect(echo));

  // ── Clean guitar: plucked saws with a quick decay, chorused ─
  // Each voice is a MonoSynth whose filter snaps open and shut on every
  // note, which is what makes a saw sound plucked. (A Tone envelope's decay
  // is how long it takes to fall most of the way: decay 2 is about -26 dB
  // after 0.6 seconds.)
  const arpBus = add(new Tone.Gain(1).connect(out));
  arpBus.connect(toEcho(0.55));
  arpBus.connect(toReverb(0.3));
  const arpTone = add(new Tone.Filter({ type: "lowpass", frequency: 1700, rolloff: -12 }));
  const chorus = add(new Tone.Chorus({ frequency: 0.7, delayTime: 3.5, depth: 0.3, wet: 0.35 }).start());
  const arp = add(
    new Tone.PolySynth(Tone.MonoSynth, {
      oscillator: { type: "sawtooth" },
      filter: { type: "lowpass", rolloff: -24, Q: 1.2 },
      filterEnvelope: { attack: 0.003, decay: 0.35, sustain: 0.25, release: 0.5, baseFrequency: 350, octaves: 3.2 },
      envelope: { attack: 0.003, decay: 2, sustain: 0, release: 0.9 },
      volume: -10,
    }),
  );
  arp.maxPolyphony = 16;
  arp.chain(chorus, arpTone, add(new Tone.Filter(90, "highpass")), arpBus);

  function arpeggio(time, bar, step, section, cycle) {
    const name = chordAt(bar);
    const lines = ARP[pickCycle(section.arp, cycle)][name] ?? ARP.plain[name];
    const n = lineAt(lines[section.bar % lines.length], step);
    if (!n) return;
    // Like a picking hand: the bass string firm, the inner strings lighter
    const accent = step === 0 ? 0.9 : step >= 10 ? 0.78 : 0.62;
    arp.triggerAttackRelease(n.note, steps(n.length), time, accent * (0.88 + 0.12 * hash(bar, step, 1)));
  }

  // ── Glockenspiel: FM with an inharmonic ratio, so it "tinks"
  //    and then rings almost pure ─────────────────────────────
  const glockBus = add(new Tone.Gain(1).connect(out));
  glockBus.connect(toEcho(0.3));
  glockBus.connect(toReverb(0.45));
  const glock = add(
    new Tone.PolySynth(Tone.FMSynth, {
      harmonicity: 3.5,
      modulationIndex: 4,
      oscillator: { type: "sine" },
      modulation: { type: "sine" },
      envelope: { attack: 0.003, decay: 4, sustain: 0, release: 1.2 },
      modulationEnvelope: { attack: 0.002, decay: 0.18, sustain: 0.04, release: 0.5 },
      volume: -14,
    }),
  );
  glock.maxPolyphony = 12;
  glock.chain(add(new Tone.Filter({ type: "lowpass", frequency: 4500, rolloff: -24 })), add(new Tone.Panner(0.3)), glockBus);

  // sparse: only the notes on beats 1 and 3 (the melody's outline)
  function glockNote(line, time, bar, step, level, { shift = 0, sparse = false } = {}) {
    const n = lineAt(line, step);
    if (!n || (sparse && step % 8)) return;
    // A glockenspiel bar rings however long the note is written
    glock.triggerAttackRelease(freq(n.note, shift), steps(8), time, level * (0.85 + 0.15 * hash(bar, step, 3)));
  }

  // ── Strings: a warm pad of detuned saws behind a slow lowpass ─
  const stringBus = add(new Tone.Gain(0).connect(out));
  stringBus.connect(toReverb(0.45));
  const stringTone = add(new Tone.Filter({ type: "lowpass", frequency: 600, rolloff: -24 }));
  const strings = add(
    new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: "fatsawtooth", count: 3, spread: 24 },
      envelope: { attack: 0.6, decay: 0.8, sustain: 0.8, release: 3 },
      volume: -19,
    }),
  );
  strings.maxPolyphony = 16; // a chord releasing + a one-bar chord + the next (up to 13)
  strings.chain(stringTone, stringBus);

  // Plays the chord when it changes and holds it for as long as it lasts,
  // plus a moment, so it lets go only once the next chord has swelled in.
  // low adds the root an octave above the bass, like cellos.
  function stringChord(time, bar, velocity, low = false) {
    if (!chordStarts(bar)) return;
    const chord = CHORDS[chordAt(bar)];
    const notes = low ? [freq(chord.root, 12), ...chord.strings] : chord.strings;
    strings.triggerAttackRelease(notes, steps(16 * chordBars(bar)) + 0.3, time, velocity);
  }

  // ── Bass guitar: a rounded saw through a lowpass ────────────
  // bassBus dips on every kick (sidechain) so the two don't pile up.
  const bassLevel = add(new Tone.Gain(0.55).connect(out));
  const bassBus = add(new Tone.Gain(1).connect(bassLevel));
  const bass = add(
    new Tone.MonoSynth({
      oscillator: { type: "sawtooth" },
      filter: { type: "lowpass", rolloff: -24, Q: 1 },
      filterEnvelope: { attack: 0.005, decay: 0.3, sustain: 0.35, release: 0.2, baseFrequency: 160, octaves: 2.3 },
      envelope: { attack: 0.006, decay: 0.25, sustain: 0.8, release: 0.12 },
      volume: -12,
    }),
  );
  bass.chain(add(new Tone.Filter({ type: "lowpass", frequency: 1100, rolloff: -12 })), bassBus);

  function duck(time, depth) {
    const g = bassBus.gain;
    g.cancelAndHoldAtTime(Math.max(0, time - 0.01));
    g.linearRampToValueAtTime(depth, time);
    g.linearRampToValueAtTime(1, time + 0.22);
  }

  function bassNote(note, time, length, velocity) {
    if (ok(bass, time)) bass.triggerAttackRelease(note, length, time, velocity);
  }

  function bassLine(time, bar, step, section, cycle, velocity) {
    const pattern = BASS[pickCycle(section.bass, cycle)][section.bar % 2];
    const b = noteAt(pattern, step);
    if (!b) return;
    const chord = CHORDS[chordAt(bar)];
    const note = { r: chord.root, o: freq(chord.root, 12), f: chord.fifth, n: CHORDS[chordAt(bar + 1)].root }[b.symbol];
    bassNote(note, time, steps(b.length) * 0.92, velocity * (0.92 + 0.08 * hash(bar, step, 2)));
  }

  // ── Tremolo guitars: overdriven saws picked as fast as they go ─
  // Each melody note is re-picked every 32nd (or 16th): the envelope
  // restarts on every pick, which is the tremolo. Drive is oversampled
  // and the lowpass after it takes off the fizz.
  const leadBus = add(new Tone.Gain(0).connect(out));
  leadBus.connect(toEcho(0.15));
  leadBus.connect(toReverb(0.35));
  const leadTone = add(new Tone.Filter({ type: "lowpass", frequency: 1500, rolloff: -48 }));
  leadTone.chain(add(new Tone.Filter(140, "highpass")), leadBus);

  function tremoloGuitar(pan, volume) {
    const synth = add(
      new Tone.Synth({
        oscillator: { type: "fatsawtooth", count: 3, spread: 16 },
        envelope: { attack: 0.004, decay: 0.07, sustain: 0.6, release: 0.03 },
        volume,
      }),
    );
    synth.chain(add(new Tone.Distortion({ distortion: 0.3, oversample: "4x" })), add(new Tone.Panner(pan)), leadTone);
    return synth;
  }
  const leadA = tremoloGuitar(0.18, -16); // the melody
  const leadB = tremoloGuitar(-0.22, -19); // its double (octave or harmony), other side

  // rate: picks per 16th note (2 = 32nds, 1 = 16ths, 0.5 = 8ths)
  function tremolo(synth, note, time, bar, step, rate, level, salt) {
    if (rate < 1 && step % Math.round(1 / rate)) return;
    const picks = Math.max(1, rate);
    const gap = steps(1 / rate);
    for (let i = 0; i < picks; i++) {
      const t = time + i * gap;
      const stroke = (step * picks + i) % 2 === 0 ? 1 : 0.8; // down-strokes a little harder
      const v = level * stroke * (0.9 + 0.1 * hash(bar, step * 2 + i, salt));
      if (ok(synth, t)) synth.triggerAttackRelease(note, gap * 0.75, t, v);
    }
  }

  // shift: transpose in semitones; harmony: play a third below instead
  function leadLine(synth, line, time, bar, step, { shift = 0, rate = 2, level = 1, harmony = false, salt = 0 } = {}) {
    const n = heldAt(line, step);
    if (!n) return;
    const note = harmony ? thirdBelow(n.note) : freq(n.note, shift);
    const dig = n.start === step ? 1.1 : 1; // the first pick of a new note digs in
    tremolo(synth, note, time, bar, step, rate, Math.min(1, level * dig), salt);
  }

  // ── Drums ───────────────────────────────────────────────────
  const drumBus = add(new Tone.Gain(0.9).connect(out));

  const kickSynth = add(
    new Tone.MembraneSynth({
      pitchDecay: 0.045,
      octaves: 5,
      envelope: { attack: 0.001, decay: 0.55, sustain: 0, release: 0.1 },
      volume: -12,
    }).connect(drumBus),
  );

  // Snare: noise through a steep 5 kHz lowpass plus a pitched body.
  // The same noise does the brushes (a slower envelope), and the same
  // body does the cross-stick (a higher pitch).
  const snareNoise = add(
    new Tone.NoiseSynth({
      noise: { type: "white" },
      envelope: { attack: 0.001, decay: 0.35, sustain: 0, release: 0.03 },
      volume: -17,
    }),
  );
  const snareTone = add(new Tone.Filter({ type: "lowpass", frequency: 5000, rolloff: -24 }));
  snareNoise.chain(add(new Tone.Filter(250, "highpass")), snareTone, drumBus);
  snareTone.connect(toReverb(0.2));
  const snareBody = add(
    new Tone.MembraneSynth({
      pitchDecay: 0.015,
      octaves: 2,
      envelope: { attack: 0.001, decay: 0.2, sustain: 0, release: 0.03 },
      volume: -16,
    }).connect(drumBus),
  );

  // Toms: one drum tuned to three pitches
  const tom = add(
    new Tone.MembraneSynth({
      pitchDecay: 0.06,
      octaves: 2.2,
      envelope: { attack: 0.002, decay: 1.2, sustain: 0, release: 0.1 },
      volume: -13,
    }).connect(drumBus),
  );
  tom.connect(toReverb(0.18));
  const TOM_HITS = { F: ["E2", 1], f: ["E2", 0.55], R: ["A2", 0.9], r: ["A2", 0.5], H: ["D3", 0.85], h: ["D3", 0.5] };

  // Ride: noise through a band and a lowpass (not too bright), and its
  // bell: a small inharmonic FM ping
  const rideSynth = add(
    new Tone.NoiseSynth({
      noise: { type: "white" },
      envelope: { attack: 0.001, decay: 1.2, sustain: 0, release: 0.05 },
      volume: -28,
    }),
  );
  rideSynth.chain(
    add(new Tone.Filter({ type: "bandpass", frequency: 4200, Q: 1.2 })),
    add(new Tone.Filter({ type: "lowpass", frequency: 5500, rolloff: -24 })),
    drumBus,
  );
  const bellSynth = add(
    new Tone.FMSynth({
      harmonicity: 1.47,
      modulationIndex: 5,
      oscillator: { type: "sine" },
      modulation: { type: "sine" },
      envelope: { attack: 0.001, decay: 1, sustain: 0, release: 0.2 },
      modulationEnvelope: { attack: 0.001, decay: 0.25, sustain: 0.1, release: 0.2 },
      volume: -28,
    }),
  );
  bellSynth.chain(add(new Tone.Filter({ type: "lowpass", frequency: 4500, rolloff: -24 })), drumBus);

  // Crash: a quiet one, noise through a wide band and a lowpass
  const crashSynth = add(
    new Tone.NoiseSynth({
      noise: { type: "white" },
      envelope: { attack: 0.002, decay: 6, sustain: 0, release: 0.3 },
      volume: -25,
    }),
  );
  const crashTone = add(new Tone.Filter({ type: "lowpass", frequency: 6000, rolloff: -24 }));
  crashSynth.chain(add(new Tone.Filter({ type: "bandpass", frequency: 3500, Q: 0.6 })), crashTone, drumBus);
  crashTone.connect(toReverb(0.3));

  // Swell: a reversed-cymbal whoosh that rises into the next section
  const swellBand = add(new Tone.Filter({ type: "bandpass", frequency: 600, Q: 1 }));
  const swellSynth = add(
    new Tone.NoiseSynth({
      noise: { type: "pink" },
      envelope: { attack: 2, attackCurve: "exponential", decay: 0.05, sustain: 1, release: 0.05 },
      volume: -27,
    }),
  );
  swellSynth.chain(swellBand, add(new Tone.Filter({ type: "lowpass", frequency: 6500, rolloff: -24 })), out);
  swellBand.connect(toReverb(0.4));

  const kick = (time, velocity = 1) => {
    if (!ok(kickSynth, time)) return;
    kickSynth.triggerAttackRelease("D1", 0.35, time, velocity);
    duck(time, 1 - 0.55 * velocity);
  };
  const snare = (time, velocity = 1) => {
    if (ok(snareNoise, time)) {
      snareNoise.envelope.attack = 0.001;
      snareNoise.envelope.decay = 0.35;
      snareNoise.triggerAttackRelease(0.2, time, velocity);
    }
    if (ok(snareBody, time)) snareBody.triggerAttackRelease("G3", 0.12, time, velocity);
  };
  const brush = (time, swish, velocity) => {
    if (!ok(snareNoise, time)) return;
    snareNoise.envelope.attack = swish ? 0.06 : 0.003;
    snareNoise.envelope.decay = swish ? 0.4 : 0.06;
    snareNoise.triggerAttackRelease(swish ? 0.25 : 0.05, time, velocity);
  };
  const rim = (time, velocity) => {
    if (ok(snareBody, time)) snareBody.triggerAttackRelease("E5", 0.05, time, velocity);
  };
  const tomHit = (symbol, time, level = 1) => {
    const t = TOM_HITS[symbol];
    if (t && ok(tom, time)) tom.triggerAttackRelease(t[0], 0.6, time, Math.min(1, t[1] * level));
  };
  const ride = (time, velocity) => {
    if (ok(rideSynth, time)) rideSynth.triggerAttackRelease(0.6, time, velocity);
  };
  const rideBell = (time, velocity) => {
    if (ok(bellSynth, time)) bellSynth.triggerAttackRelease("A5", 0.3, time, velocity);
  };
  const crash = (time, velocity = 1) => {
    if (ok(crashSynth, time)) crashSynth.triggerAttackRelease(3, time, velocity);
  };
  // The filter only ever ramps, never jumps, so there are no clicks
  function swell(time, length, velocity) {
    if (!ok(swellSynth, time)) return;
    swellSynth.envelope.attack = length;
    swellBand.frequency.cancelAndHoldAtTime(time);
    swellBand.frequency.exponentialRampToValueAtTime(600, time + 0.02);
    swellBand.frequency.exponentialRampToValueAtTime(5000, time + length);
    swellSynth.triggerAttackRelease(length, time, velocity);
  }
  // The first beat of a big section: kick, crash and floor tom together
  // (the tom softer, so the three don't stack into a peak)
  function impact(time, level = 1) {
    kick(time, level);
    crash(time, level);
    tomHit("F", time, 0.6 * level);
  }

  function brushes(time, bar, step, level) {
    const c = charAt(BRUSH, step);
    if (c === "S") brush(time, true, 0.5 * level);
    else if (c === "t") brush(time, false, 0.2 * level * (0.75 + 0.25 * hash(bar, step, 4)));
  }

  function kit(time, bar, step, groove, level = 1) {
    const k = hit(groove.kick[bar % 2], step);
    if (k) kick(time, k * level);
    const s = hit(groove.snare, step);
    if (s) snare(time, s * level);
    if (groove.ride) {
      const r = hit(groove.ride, step);
      if (r) ride(time, r * level);
      const b = hit(groove.bell, step);
      if (b) rideBell(time, b * level);
    }
    if (groove.toms) tomHit(charAt(groove.toms, step), time, level);
  }

  // Half a bar of toms (with kicks) to round off a phrase
  function fill(time, step, level) {
    tomHit(charAt(TOMS.fill, step), time, level * (0.7 + 0.3 * (step - 8) / 8));
    if (step === 8 || step === 12) kick(time, 0.8 * level);
  }

  // ── Sections ────────────────────────────────────────────────
  // Each gets { time, bar, step, section, cycle, progress }: section.bar
  // counts from the start of the section, cycle is its 8-bar phrase
  // (0, 1, 2...), progress goes 0 → 1 across the section.
  const isLastBar = (section) => section.bar === section.bars - 1;

  function lamp({ time, bar, step, section, cycle }) {
    arpeggio(time, bar, step, section, cycle);
    if (isLastBar(section) && step === 0) swell(time, steps(16), 0.35);
  }

  function watch({ time, bar, step, section, cycle }) {
    const i = section.bar % 8;
    arpeggio(time, bar, step, section, cycle);
    bassLine(time, bar, step, section, cycle, 0.75);
    // Glockenspiel: the THEME left hanging, the THEME coming home, then
    // just its outline an octave up, while the drums arrive.
    if (cycle === 0) glockNote(THEME[i], time, bar, step, 0.8);
    else if (cycle === 1) glockNote(themeBar(i, true), time, bar, step, 0.8);
    else glockNote(THEME[i], time, bar, step, 0.5, { shift: 12, sparse: true });
    // Brushes from the second phrase, a cross-stick in the third
    if (cycle >= 1) brushes(time, bar, step, cycle === 1 ? 0.75 : 1);
    if (cycle === 2 && hit(RIM.watch, step)) rim(time, 0.4);
    if (isLastBar(section) && step === 0) swell(time, steps(16), 0.45);
  }

  function swellSection({ time, bar, step, section, cycle, progress }) {
    const i = section.bar % 8;
    arpeggio(time, bar, step, section, cycle);
    bassLine(time, bar, step, section, cycle, 0.6 + 0.3 * progress);
    if (step === 0) stringChord(time, bar, 0.55 + 0.3 * progress);
    const r = hit(RIM.swell, step);
    if (cycle === 0) {
      // The glockenspiel plays the STORM_THEME first, quietly, over a heartbeat
      glockNote(STORM_THEME[i], time, bar, step, 0.8);
      tomHit(charAt(TOMS.heartbeat, step), time, 0.6);
      if (r) rim(time, 0.35 * r);
    } else if (cycle === 1) {
      tomHit(charAt(TOMS.rolling, step), time, 0.55 + 0.15 * (i / 8));
      if (r) rim(time, 0.35 * r);
    } else {
      // A tremolo guitar swells up out of nothing; the toms gather;
      // the kick comes in on every beat for the last four bars.
      const p = (i + step / 16) / 8;
      leadLine(leadA, SWELL_LINE[i], time, bar, step, { rate: i < 4 ? 1 : 2, level: 0.25 + 0.6 * p, salt: 1 });
      tomHit(charAt(i < 4 ? TOMS.surge : TOMS.climb, step), time, 0.6 + 0.4 * p);
      if (i >= 4 && step % 4 === 0) kick(time, 0.4 + 0.5 * p);
      if (i === 7 && step === 0) swell(time, steps(16), 0.8);
    }
  }

  function storm({ time, bar, step, section, cycle }) {
    const i = section.bar % 8;
    const building = section.bar >= section.bars - 2; // the last two bars build into the wave
    arpeggio(time, bar, step, section, cycle);
    bassLine(time, bar, step, section, cycle, 0.85);
    if (step === 0) stringChord(time, bar, 0.72);

    // A crash at the top of each phrase (and halfway through the thunder)
    if (step === 0 && section.bar === 0) impact(time);
    else if (step === 0 && (i === 0 || (cycle === 2 && i === 4))) crash(time, 0.8);

    // Drums: half-time, full, thunder, full; fills at the ends of phrases
    if (building) {
      // Kick on every beat; the snare rolls in 8ths, then 16ths, then 32nds
      const k = section.bar - (section.bars - 2);
      const v = 0.3 + 0.55 * ((k * 16 + step) / 32);
      if (step % 4 === 0) kick(time, 0.7 + 0.15 * k);
      if (k === 1 || step % 2 === 0) snare(time, v);
      if (k === 1 && step >= 12) snare(time + steps(0.5), v);
      if (k === 0 && step === 0) swell(time, steps(32), 1);
    } else if (i === 7 && step >= 8) {
      fill(time, step, 0.9);
    } else {
      kit(time, bar, step, GROOVES[["half", "full", "thunder", "full"][cycle]]);
    }

    // The tremolo lead: the STORM_THEME an octave down in 16ths, then up in
    // 32nds, then the beam, then the theme once more into the build
    const lines = [STORM_THEME, STORM_THEME, STORM_BEAM, STORM_THEME][cycle];
    leadLine(leadA, lines[i], time, bar, step, {
      shift: cycle === 0 ? -12 : 0,
      rate: cycle === 0 ? 1 : 2,
      level: 0.85,
      salt: 2,
    });
  }

  function wave({ time, bar, step, section, cycle }) {
    const i = section.bar % 8;
    arpeggio(time, bar, step, section, cycle);
    bassLine(time, bar, step, section, cycle, 0.95);
    if (step === 0) stringChord(time, bar, 0.8, true);

    // Crashes every two bars, every bar at the peak (third phrase)
    if (step === 0 && section.bar === 0) impact(time);
    else if (step === 0 && (cycle === 2 || i % 2 === 0)) crash(time, i === 0 ? 1 : 0.75);

    if (isLastBar(section)) {
      // The big fill: toms all the way down, snare on the last beat, into Dawn
      tomHit(charAt(TOMS.big, step), time, 0.7 + 0.3 * (step / 16));
      if (step % 4 === 0) kick(time, 0.9);
      if (step >= 12) snare(time, 0.6 + 0.1 * (step - 12));
      if (step === 0) swell(time, steps(16), 0.55);
    } else if (i === 7 && step >= 8) {
      fill(time, step, 1);
    } else {
      kit(time, bar, step, GROOVES.wave);
    }

    // The THEME at its biggest. Phrase by phrase:
    //   0  melody, doubled an octave below     1  the same, coming home
    //   2  melody an octave up (the peak)      3  twin guitars in thirds, home
    const line = themeBar(i, cycle % 2 === 1);
    const [shiftA, shiftB, harmony] = [[0, -12, false], [0, -12, false], [12, 0, false], [0, 0, true]][cycle];
    leadLine(leadA, line, time, bar, step, { shift: shiftA, level: 0.9, salt: 3 });
    leadLine(leadB, line, time, bar, step, { shift: shiftB, harmony, level: 0.85, salt: 4 });
  }

  function dawn({ time, bar, step, section }) {
    const sb = section.bar;
    if (sb === 0 && step === 0) {
      // The last wave breaks: everything hits once and is left to ring
      impact(time, 0.8);
      bassNote(CHORDS.D.root, time, steps(32), 0.75);
    }
    if (step === 0 && sb < 6) stringChord(time, bar, 0.8, sb === 0); // fading out (STRINGS_LEVEL)

    // The tremolo guitars slow down and fade: 32nds, 16ths, 8ths, gone
    if (sb < 2) {
      const p = (sb * 16 + step) / 32;
      const rate = sb === 0 ? 2 : step < 8 ? 1 : 0.5;
      tremolo(leadA, freq("D5"), time, bar, step, rate, 0.75 * (1 - 0.8 * p), 5);
      tremolo(leadB, freq("A4"), time, bar, step, rate, 0.65 * (1 - 0.8 * p), 6);
    }

    // The lamp is still lit: the arpeggio, alone again
    if (sb < 12) arpeggio(time, bar, step, section, 0);

    // The final chord, strummed and left to ring under the fade
    if (sb === 12 && step === 0) {
      arp.set({ envelope: { decay: 12, release: 3 } });
      FINAL_STRUM.forEach((note, k) => arp.triggerAttackRelease(note, steps(48), time + k * 0.045, 0.75 - k * 0.04));
      stringChord(time, bar, 0.5);
      bassNote(CHORDS.D.root, time, steps(48), 0.5);
      glock.triggerAttackRelease("A5", steps(8), time + steps(4), 0.4);
    }
  }

  const PLAY = { lamp, watch, swell: swellSection, storm, wave, dawn };

  // ── The conductor: runs on every 16th note ──────────────────
  add(
    everyStep(({ time, bar, step }) => {
      if (bar >= info.length) return;
      const section = sectionAt(info, bar);
      const position = bar + step / 16;
      const cycle = Math.floor(section.bar / 8);
      const progress = (section.bar * 16 + step) / (section.bars * 16);

      // Follow the automation lanes
      const glide = steps(1);
      arpBus.gain.rampTo(ARP_LEVEL(position), glide, time);
      arpTone.frequency.rampTo(ARP_CUTOFF(position), glide, time);
      echo.feedback.rampTo(ECHO(position), glide, time);
      stringBus.gain.rampTo(STRINGS_LEVEL(position), glide, time);
      stringTone.frequency.rampTo(STRINGS_CUTOFF(position), glide, time);
      bassLevel.gain.rampTo(BASS_LEVEL(position), glide, time);
      leadBus.gain.rampTo(LEAD_LEVEL(position), glide, time);
      leadTone.frequency.rampTo(LEAD_CUTOFF(position), glide, time);
      drumBus.gain.rampTo(DRUM_LEVEL(position), glide, time);
      out.gain.rampTo(MASTER(position), glide, time);

      PLAY[section.type]({ time, bar, step, section, cycle, progress });
    }),
  );

  return dispose;
}
