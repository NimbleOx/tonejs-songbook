// ─────────────────────────────────────────────────────────────
//  Dust Devil: a cinematic western instrumental in E minor, 84 bpm.
//
//  High noon on a sun-bleached street. A lonely whistle and a twangy,
//  low-tuned guitar drift over the wind; riders come closer at a
//  gallop; everything freezes into a standoff (a held choir, a ticking
//  clock, a heartbeat); the draw bursts into a trumpet solo with full
//  choir; and the riders gallop off into the distance.
//
//  The main theme (THEME) is handed from voice to voice: the whistle
//  sings it first, the guitar takes it over the gallop, the trumpet
//  plays it at the climax, and the whistle says goodbye with it.
//
//  Form (74 bars at 84 bpm, about 3:31):
//    Heat       0  wind, the whistled theme over lone guitar twangs;
//                  then the guitar's own low melody (bar 8) over a faint
//                  choir hum, with a few whistled answers; a timpani
//                  roll and a gust lead on
//    Approach  16  the horses arrive from far away (a trot, then a
//                  gallop at bar 20), with the guitar riff, strumming
//                  and brushes; the guitar plays the theme over a soft
//                  "ooh" choir (bar 24); everything stops dead at the end
//    Standoff  32  a held choir, a pedal note, a ticking clock and a
//                  heartbeat (bar 36); the whistle remembers the theme;
//                  the tension winds up (bar 40) to a held breath
//    Draw      44  timpani, anvil and choir stabs: the trumpet plays the
//                  theme over the full gallop, then climbs into a heroic
//                  new tune (bar 52)
//    Ride Away 60  the last chord rings out, the gallop slowly fades
//                  into the distance, and the whistle plays the theme
//                  one last time over the guitar's twangs
//
//  Like Gravity Well, one conductor function runs on every 16th note
//  (at the bottom) and works everything out from (bar, step, section),
//  so playback can start at any section. Slow changes (how near the
//  horses are, the wind, the choir's vowel) are automation lanes.
// ─────────────────────────────────────────────────────────────
import * as Tone from "tone";
import { automation, collector, everyStep, hit, lineAt, noteAt, sectionAt, steps } from "../lib/music.js";

export const info = {
  title: "Dust Devil",
  description:
    "Cinematic western in E minor: a whistled theme, twangy baritone guitar, a gallop, a standoff and a trumpet-and-choir showdown.",
  style: "Western score", // a short label for the song list
  bpm: 84,
  swing: 0.12, // just enough to make the gallop lope
  tags: ["epic", "acoustic", "cinematic", "opus-5-5-extra"],
  length: 74, // bars: 74 × 240 / 84 ≈ 3:31
  // chords: one per bar ("Am|B" = Am for two beats, then B)
  // choir: the choir pad follows the chords; full: the big five-voice choir
  // stop: 16ths into the section where everything cuts out
  sections: [
    {
      name: "Heat", start: 0, type: "heat", choir: true,
      chords: ["Em", "Em", "C", "B", "Em", "D", "Am|B", "Em", "Em", "Em", "Am", "B", "C", "Em", "B", "B"],
    },
    {
      name: "Approach", start: 16, type: "approach", choir: true, stop: 15 * 16 + 8,
      chords: ["Em", "Em", "C", "D", "Em", "Em", "C", "B", "Em", "Em", "C", "B", "Em", "D", "Am|B", "Em"],
    },
    {
      name: "Standoff", start: 32, type: "standoff", choir: true, stop: 11 * 16 + 12,
      chords: ["Em9", "Em9", "Em9", "Em9", "F/E", "F/E", "F/E", "F/E", "B7", "B7", "B7", "B7"],
    },
    {
      name: "Draw", start: 44, type: "draw", choir: true, full: true,
      chords: ["Em", "Em", "C", "B", "Em", "D", "Am|B", "Em", "C", "D", "G", "Em", "C", "D", "B", "B"],
    },
    {
      name: "Ride Away", start: 60, type: "ride", choir: true,
      chords: ["Em", "Em", "C", "D", "Em", "Em", "C", "B", "Em", "D", "Am|B", "Em", "Em", "Em"],
    },
  ],
};

// ── Harmony ──────────────────────────────────────────────────
//   root:    the bass note (the bass and the guitar riff are built on it)
//   choir:   the choir pad voicing (low and warm)
//   full:    the five-voice choir for the climax and the stabs
//   strum:   the acoustic strum, on the top strings
//   seventh: which 7th the guitar riff uses, so it stays in E minor
const CHORDS = {
  Em: {
    root: "E", minor: true, seventh: 10,
    choir: ["E3", "G3", "B3", "E4"], full: ["E3", "B3", "E4", "G4", "B4"], strum: ["G3", "B3", "E4", "G4"],
  },
  C: {
    root: "C", seventh: 11,
    choir: ["E3", "G3", "C4", "E4"], full: ["C3", "G3", "C4", "E4", "G4"], strum: ["G3", "C4", "E4", "G4"],
  },
  D: {
    root: "D", seventh: 10,
    choir: ["D3", "F#3", "A3", "D4"], full: ["D3", "A3", "D4", "F#4", "A4"], strum: ["A3", "D4", "F#4", "A4"],
  },
  G: {
    root: "G", seventh: 11,
    choir: ["D3", "G3", "B3", "D4"], full: ["D3", "G3", "B3", "D4", "G4"], strum: ["G3", "B3", "D4", "G4"],
  },
  // B major (with an A in the strum, B7): the pull back home to E minor
  B: {
    root: "B", seventh: 10,
    choir: ["D#3", "F#3", "B3", "D#4"], full: ["B2", "F#3", "B3", "D#4", "F#4"], strum: ["A3", "B3", "D#4", "F#4"],
  },
  Am: {
    root: "A", minor: true, seventh: 10,
    choir: ["E3", "A3", "C4", "E4"], full: ["E3", "A3", "C4", "E4", "A4"], strum: ["A3", "C4", "E4", "A4"],
  },
  // The standoff: E minor with a rubbing F#–G on top, then F major over
  // an E pedal (the menacing half step), then B7 winding up to the draw
  Em9: { root: "E", choir: ["E3", "B3", "F#4", "G4"] },
  "F/E": { root: "E", choir: ["E3", "A3", "C4", "F4"] },
  B7: { root: "B", choir: ["D#3", "A3", "B3", "F#4"] },
};

// The chord name on this 16th of the section
function chordNameAt(section, step) {
  const [first, second = first] = section.chords[section.bar].split("|");
  return step < 8 ? first : second;
}

// If a new chord starts on this 16th, how many 16ths it lasts (else 0).
// Repeated chords count as one, so the choir holds them.
function chordStart(section, step) {
  if (step % 8) return 0;
  const halves = section.chords.flatMap((entry) => {
    const [first, second = first] = entry.split("|");
    return [first, second];
  });
  const i = section.bar * 2 + step / 8;
  if (i > 0 && halves[i] === halves[i - 1]) return 0;
  let end = i;
  while (end < halves.length && halves[end] === halves[i]) end++;
  return (end - i) * 8;
}

// ── Melodies ─────────────────────────────────────────────────
// One token per 16th: a note starts, "-" holds it, "." is silence.
// "^" before a note bends (guitar) or scoops (whistle, trumpet) up into it;
// "~" after a note adds a slow, deep whammy-bar wobble (guitar).
const bars = (...lines) => lines.join(" | ");

// The main theme, over Em Em C B | Em D Am-B Em. A lonely leap up a fifth,
// a fall back down, a sighing minor sixth (E up to C), and a second half
// that climbs higher before coming home.
const THEME = bars(
  "E4  - - - ^B4 - - - - - - - - - A4 B4",
  "D5  - - - -   - B4 - G4 - - - - - - -",
  "E4  - - - ^C5 - - - - - - - B4 - A4 -",
  "B4  - - - -   - - - - - - - .  . . .",
  "E4  - - - ^B4 - - - - - - - - - D5 E5",
  "^F#5 - - - -  - E5 - D5 - - - - - - -",
  "E5  - - - C5  - - - B4 - - - A4 - - -",
  "G4  - - - F#4 - - - E4 - - - - - - -",
);

// The climax: the trumpet's heroic new tune, over C D G Em | C D B B.
// It climbs to a high B and leans on D# (the leading note) to land on E.
const HERO = bars(
  "G4  - - - C5  - - - E5  - - - - - D5 E5",
  "^F#5 - - - -  - - - A5  - - - F#5 - D5 -",
  "G5  - - - -   - - - D5  - - - B4 - D5 -",
  "E5  - - - -   - - - -   - - - .  . D5 -",
  "E5  - - - G5  - - - -   - - - F#5 - E5 -",
  "F#5 - - - A5  - - - -   - - - G5 - F#5 -",
  "^B5 - - - -   - - - -   - - - A5 - - -",
  "A5  - - - F#5 - - - D#5 - - - B4 - D#5 -",
);

// Lone guitar twangs under the whistled theme (Heat, and again in Ride Away)
const GUITAR_TWANGS = bars(
  "E2~ - - - - - - - - - - - - - - -",
  "-   - - - - - - - . . . . G2 - A2 -",
  "C3  - - - - - - - - - - - - - - -",
  "B2  - - - . . ^D3 - B2 - A2 - F#2 - - -",
  "E2~ - - - - - - - - - - - - - - -",
  "D3  - - - - - - - A2 - - - . . . .",
  "A2  - - - - - - - B2 - - - - - - -",
  "E2  - - - - - - - . . ^B2 - A2 - G2 -",
);

// The guitar's own melody, low and deep (Heat bars 8–15):
// Em Em Am B | C Em B B, sliding down to D# so it lands on the gallop's E
const GUITAR_MELODY = bars(
  "E2   - - - - - G2  - A2 - - - ^B2 - - -",
  "-    - - - - - -   - D3 - B2 - A2 - G2 -",
  "A2   - - - - - -   - E3 - - - D3 - C3 -",
  "^B2  - - - - - -   - -  - - - .  . F#2 -",
  "G2   - - - - - E2  - C3 - - - B2 - - -",
  "E2   - - - - - -   - .  . . . B2 - D3 -",
  "^F#3 - - - - - D#3 - B2 - - - -  - - -",
  "A2   - - - - - -   - F#2 - - - D#2 - - -",
);

// A few whistled answers while the guitar sings (Heat bars 8–15)
const WHISTLE_ANSWERS = bars(
  ". . . . .    . . . .  . . . .  . .  .",
  ". . . . .    . . . .  . . . .  . .  .",
  ". . . . .    . . . .  . . . .  . .  .",
  ". . . . ^F#5 - - - B5 - - - -  - -  -",
  ". . . . .    . . . .  . . . .  . .  .",
  ". . . . .    . . . E6 - - - D6 - B5 -",
  "- - - - -    - - - .  . . . .  . .  .",
  ". . . . .    . . . .  . . . .  . .  .",
);

// The standoff: the whistle remembers the theme's first leap, slowly...
const STANDOFF_WHISTLE = bars(
  ".  . . . . . . . .   . . . . . .  .",
  "E5 - - - - - - - ^B5 - - - - - -  -",
  "-  - - - - - - - A5  - B5 - D6 - - -",
  "-  - - - - - - - -   - - - . . .  .",
  ".  . . . . . . . .   . . . . . .  .",
  "E5 - - - - - - - ^C6 - - - - - -  -",
  "-  - - - - - - - B5  - - - A5 - - -",
  "-  - - - - - - - .   . . . . . .  .",
);

// ...while the guitar growls single low notes (a tremolo takes over at bar 42)
const STANDOFF_GUITAR = bars(
  "E2~ - - - - - - - - - - - - - - -",
  "-   - - - - - - - . . . . . . . .",
  ".   . . . . . . . . . . . . . . .",
  ".   . . . . . . . . . . . ^B1 - - -",
  "F2~ - - - - - - - - - - - - - - -",
  "-   - - - - - - - . . . . . . . .",
  ".   . . . . . . . . . . . . . . .",
  ".   . . . . . . . E2 - - - F2 - - -",
  "B1~ - - - - - - - - - - - - - - -",
  "-   - - - - - - - . . . . . . . .",
);

// The guitar riff over the gallop, in semitones above the chord's root
// ("s" = the chord's 7th). Two bars, one shape for minor chords and one
// for major chords (no 3rds in the first bar, so it fits both).
const RIFFS = {
  minor: ["0 - . 0 3 - 0 - 5 - ^7 - - - 10 -", "12 - - - 10 - 7 - ^5 - 3 - 0 - - -"],
  major: ["0 - . 0 7 - 0 - 12 - - - s - 7 -", "12 - - - s - 7 - ^4 - 2 - 0 - - -"],
};

// ── Rhythm grids (one character per 16th) ───────────────────
// Clip-clops: l / m / h = low, middle and high woodblock; t / k = clock tick and tock
const CLOPS = {
  trot: "l.h. l.h. l.h. l.h.",
  gallop: "l.mh l.mh l.mh l.mh", // ta-ka-DUM, ta-ka-DUM
  clock: "t... k... t... k...",
  clock8: "t.k. t.k. t.k. t.k.",
};
const CLOP_NOTES = { l: "B4", m: "D5", h: "F#5", t: "A5", k: "E5" };

// Bass: r = root, f = fifth, o = octave, "-" holds
const BASS = {
  trot: "r-.. f-.. r-.. f-..",
  gallop: "r-.r f-.f r-.r f-.o",
  pedal: "r--- ---- ---- ----",
  pulse: "r-.. r-.. r-.. r-..",
  pulse8: "r.r. r.r. r.r. r.r.",
};
const INTERVALS = { r: 0, f: 7, o: 12 };

// Acoustic strums: D = accented down, d = down, u = up
const STRUMS = {
  half: "D... d.u. D... d.u.",
  full: "D.du D.du D.du D.du",
};

// Brushed snare: x = accent, o = ghost
const SNARES = {
  light: "..o. x... ..o. x...",
  shuffle: "o.oo x.oo o.oo x.oo",
};
const LOW_DRUM = "x... .... x... ....";

// Choir stabs in the Draw, one line per bar (x = full, o = softer)
const STABS = [
  "x... .... .... ....", ".... .... .... ....", "x... .... .... ....", ".... .... .... ..o.",
  "x... .... .... ....", ".... .... .... ....", "x... .... x... ....", ".... .... .... ....",
  "x... ...o ..x. ....", "x... ...o ..x. ....", "x... ...o ..x. ....", "x... .... .... ..o.",
  "x... ...o ..x. ....", "x... ...o ..x. ....", "x... x... x... x...", "x... x... x.x. x.x.",
];

// ── Automation ───────────────────────────────────────────────
// [bar, value] points; the conductor reads these on every 16th note.
// Repeating a bar makes an instant jump.

// How near the horses are (0 = far away, 1 = right here). The whole band
// is darker, quieter and wetter when far: it rides in through the
// Approach and rides off through Ride Away.
const NEAR = automation([
  [0, 0.2], [16, 0.25], [20, 0.5], [24, 0.85], [26, 1],
  [60, 1], [63, 0.9], [68, 0.4], [72, 0.08], [74, 0],
]);

// The wind: always there, and gusting up into each new section
const AIR = automation([
  [0, 0.6], [14.5, 0.62], [15.75, 1], [16.25, 0.35], [20, 0.25], [28, 0.18],
  [30.5, 0.2], [31.75, 1], [32.5, 0.6], [40, 0.5], [42.5, 0.6], [43.75, 1.1], [44.25, 0.2],
  [58, 0.15], [60, 0.2], [64, 0.45], [74, 0.5],
]);
const AIR_FREQ = automation(
  [
    [0, 550], [14.5, 700], [15.75, 2000], [16.5, 650], [30.5, 650], [31.75, 2400], [32.5, 800],
    [42.5, 900], [43.75, 2800], [44.5, 700], [60, 700], [74, 450],
  ],
  { exponential: true },
);

// The choir pad's level. A faint hum under the guitar's melody in Heat,
// then the real entry at bar 24. It dips to nothing at each stop.
const CHOIR = automation([
  [0, 0], [7.5, 0], [9, 0.3], [15.5, 0.3], [16, 0],
  [24, 0], [24, 0.4], [30, 0.55], [31.5, 0.55], [31.56, 0],
  [32, 0], [32, 0.5], [36, 0.6], [40, 0.7], [43.75, 1], [43.8, 0],
  [44, 0], [44, 1], [60, 1], [62, 0.7], [66, 0.5], [74, 0.4],
]);

// The choir's vowel: 0 = "ooh", 1 = "aah"
const VOWEL = automation([[0, 0], [32, 0], [40, 0.2], [43.5, 1], [60, 1], [64, 0.25], [74, 0]]);

// The guitar's level: turned up when it sings alone (Heat bars 8–15) and
// as the riff arrives at the start of the Approach
const GUITAR_LEVEL = automation([
  [0, 1], [7.75, 1], [8, 1.7], [15.9, 1.7], [16, 1.35], [20, 1.15], [24, 1],
]);

// 0.89 = -1 dB of headroom: the Draw peaked near -1 dBFS
const MASTER = automation([[0, 0.89], [72, 0.89], [74, 0.045]]);

// ── Helpers ──────────────────────────────────────────────────
const NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const midiOf = (note) => {
  const [, name, octave] = note.match(/^([A-G]#?)(-?\d)$/);
  return NAMES.indexOf(name) + (Number(octave) + 1) * 12;
};
const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);

// The bass sits between E1 and D#2; the guitar riff an octave up, but
// never above A2, so it stays low and deep.
const bassRoot = (chord) => 28 + ((NAMES.indexOf(chord.root) - 4 + 12) % 12);
const guitarRoot = (chord) => (bassRoot(chord) + 12 > 45 ? bassRoot(chord) : bassRoot(chord) + 12);

// A melody token as { midi, bend, wobble }, shifted by some semitones
const parse = (token, shift = 0) => ({
  midi: midiOf(token.replace(/[\^~]/g, "")) + shift,
  bend: token.startsWith("^"),
  wobble: token.endsWith("~"),
});

// A deterministic stand-in for Math.random(): the same (bar, step, salt)
// always gives the same number between 0 and 1.
function hash(bar, step, salt = 0) {
  let h = Math.imul(bar + 1, 0x9e3779b1) ^ Math.imul(step + 17, 0x85ebca77) ^ Math.imul(salt + 101, 0xc2b2ae3d);
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d);
  h = Math.imul(h ^ (h >>> 15), 0x846ca68b);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

export function createSong() {
  const { add, dispose } = collector();

  // ── Mixing ──────────────────────────────────────────────────
  //   whistle, guitar, trumpet, choir, timpani, anvil, wind ──→ out
  //   bass, strums, clip-clops, brushes, low drum ─→ band ─→ out
  //   out ─→ highpass (removes rumble) ─→ speakers
  // Shared effects: a big hall (the open desert), a dark quarter-note
  // canyon echo, and a short spring reverb just for the guitar.
  const highpass = add(new Tone.Filter(28, "highpass").toDestination());
  const out = add(new Tone.Gain(MASTER(0)).connect(highpass));

  const hall = add(new Tone.Reverb({ decay: 4.5, preDelay: 0.04 }));
  hall.chain(
    add(new Tone.Filter(160, "highpass")),
    add(new Tone.Filter({ type: "lowpass", frequency: 5000, rolloff: -12 })),
    add(new Tone.Gain(0.9)),
    out,
  );
  const send = (amount) => add(new Tone.Gain(amount).connect(hall));

  const echo = add(new Tone.FeedbackDelay({ delayTime: 60 / info.bpm, feedback: 0.3, wet: 1 }));
  const echoTone = add(new Tone.Filter({ type: "lowpass", frequency: 2800, rolloff: -12 }));
  echo.chain(add(new Tone.Filter(350, "highpass")), echoTone, add(new Tone.Gain(0.55)), out);
  echoTone.connect(send(0.35));
  const echoSend = (amount) => add(new Tone.Gain(amount).connect(echo));

  // The spring: short, narrow and boingy (a resonant bump around 1.6 kHz)
  const spring = add(new Tone.Reverb({ decay: 1.3, preDelay: 0.012 }));
  spring.chain(
    add(new Tone.Filter(450, "highpass")),
    add(new Tone.Filter({ type: "peaking", frequency: 1600, Q: 1.4, gain: 5 })),
    add(new Tone.Filter({ type: "lowpass", frequency: 3800, rolloff: -24 })),
    add(new Tone.Gain(0.8)),
    out,
  );

  // The band bus: NEAR (above) closes its lowpass and turns it down when
  // the horses are far away, and sends more of it to the hall.
  const bandIn = add(new Tone.Gain(1));
  const bandFilter = add(new Tone.Filter({ type: "lowpass", frequency: 8000, rolloff: -12 }));
  const bandGain = add(new Tone.Gain(1));
  bandIn.chain(bandFilter, bandGain, out);
  const bandVerb = send(0.15);
  bandGain.connect(bandVerb);

  // ── Wind: pink noise through a swirling bandpass, panning around
  //    like a dust devil. Started once; AIR sets how loud. ────────
  const windFilter = add(new Tone.Filter({ type: "bandpass", frequency: 550, Q: 1.1 }));
  const windGain = add(new Tone.Gain(0));
  const windPan = add(new Tone.Panner(0));
  const wind = add(new Tone.Noise({ type: "pink", volume: -12 }));
  wind.chain(windFilter, add(new Tone.Filter({ type: "lowpass", frequency: 3500, rolloff: -12 })), windGain, windPan, out);
  windPan.connect(send(0.3));
  wind.start("+0");

  // ── Guitar: a plucked saw whose filter snaps shut (the twang), a
  //    presence bump, vibrato, then spring reverb, slapback and echo ─
  const guitarVibrato = add(new Tone.Vibrato({ frequency: 5.5, depth: 0 }));
  const guitarGain = add(new Tone.Gain(1)); // follows GUITAR_LEVEL
  const guitarPan = add(new Tone.Panner(-0.2));
  const guitar = add(
    new Tone.MonoSynth({
      oscillator: { type: "sawtooth" },
      filter: { type: "lowpass", Q: 1.2, rolloff: -24 }, // -24 stacks two filters: a higher Q spikes every pluck
      envelope: { attack: 0.003, decay: 3, sustain: 0.06, release: 0.35 },
      filterEnvelope: { attack: 0.002, decay: 0.3, sustain: 0.22, release: 0.4, baseFrequency: 260, octaves: 3.5 },
      volume: -13,
    }),
  );
  guitar.chain(
    guitarVibrato,
    add(new Tone.Filter({ type: "peaking", frequency: 1900, Q: 1.2, gain: 4 })),
    add(new Tone.Filter({ type: "lowpass", frequency: 3600, rolloff: -24 })),
    guitarGain,
    guitarPan,
    out,
  );
  guitarPan.connect(add(new Tone.Gain(0.5).connect(spring)));
  guitarPan.connect(echoSend(0.16));
  guitarPan.connect(send(0.12));
  const slapback = add(new Tone.FeedbackDelay({ delayTime: 0.11, feedback: 0.15, wet: 1 }));
  guitarPan.connect(slapback);
  slapback.chain(add(new Tone.Filter({ type: "lowpass", frequency: 2600, rolloff: -12 })), add(new Tone.Gain(0.22)), out);

  // ── Whistle: a pure sine with a little scoop into each note, vibrato
  //    that blooms on long notes, and a breath of noise on the attack ──
  const whistleBus = add(new Tone.Gain(1).connect(out));
  whistleBus.connect(send(0.3));
  whistleBus.connect(echoSend(0.22));
  const whistleVibrato = add(new Tone.Vibrato({ frequency: 5.8, depth: 0 }));
  const whistle = add(
    new Tone.Synth({
      oscillator: { type: "sine" },
      envelope: { attack: 0.045, decay: 0.15, sustain: 0.85, release: 0.2 },
      portamento: 0.025,
      volume: -15,
    }),
  );
  whistle.chain(whistleVibrato, whistleBus);
  const breathFilter = add(new Tone.Filter({ type: "bandpass", frequency: 1200, Q: 2.5 }));
  const breath = add(
    new Tone.NoiseSynth({
      noise: { type: "white" },
      envelope: { attack: 0.006, decay: 0.09, sustain: 0.15, release: 0.12 },
      volume: -24,
    }),
  );
  breath.chain(breathFilter, add(new Tone.Filter({ type: "lowpass", frequency: 5000, rolloff: -24 })), whistleBus);

  // ── Trumpet: a saw through a lowpass that opens on each attack
  //    ("bwah"), a brassy bump at 1.3 kHz and a slow vibrato ─────────
  const trumpetVibrato = add(new Tone.Vibrato({ frequency: 4.4, depth: 0 }));
  const trumpetPan = add(new Tone.Panner(0.08));
  const trumpet = add(
    new Tone.MonoSynth({
      oscillator: { type: "sawtooth" },
      filter: { type: "lowpass", Q: 1.2, rolloff: -24 },
      envelope: { attack: 0.035, decay: 0.25, sustain: 0.85, release: 0.22 },
      filterEnvelope: { attack: 0.05, decay: 0.4, sustain: 0.6, release: 0.3, baseFrequency: 800, octaves: 2.5 },
      portamento: 0.02,
      volume: -12,
    }),
  );
  trumpet.chain(
    trumpetVibrato,
    add(new Tone.Filter({ type: "peaking", frequency: 1300, Q: 1, gain: 4 })),
    add(new Tone.Filter({ type: "lowpass", frequency: 4500, rolloff: -24 })),
    trumpetPan,
    out,
  );
  trumpetPan.connect(send(0.3));
  trumpetPan.connect(echoSend(0.1));

  // ── Choir: saws shaped into vowels by three formant bandpasses (plus a
  //    little low body), then a wide chorus. VOWEL slides the formants
  //    between "ooh" and "aah". The pad and the stabs share them. ─────
  const FORMANTS = [
    // [ooh Hz, aah Hz, Q, level]
    [330, 730, 4, 1],
    [780, 1100, 5, 0.7],
    [2400, 2550, 7, 0.3],
  ];
  const choirIn = add(new Tone.Gain(1));
  const choirSum = add(new Tone.Gain(1));
  const formants = FORMANTS.map(([ooh, , Q, level]) => {
    const filter = add(new Tone.Filter({ type: "bandpass", frequency: ooh, Q }));
    choirIn.chain(filter, add(new Tone.Gain(level)), choirSum);
    return filter;
  });
  choirIn.chain(add(new Tone.Filter({ type: "lowpass", frequency: 400, rolloff: -12 })), add(new Tone.Gain(0.3)), choirSum);
  const choirChorus = add(new Tone.Chorus({ frequency: 0.7, delayTime: 3.5, depth: 0.5, spread: 160, wet: 0.5 }).start());
  choirSum.chain(add(new Tone.Filter({ type: "lowpass", frequency: 3800, rolloff: -24 })), choirChorus, out);
  choirChorus.connect(send(0.5));

  // (PolySynths are built as { voice, maxPolyphony, options } here: a
  // maxPolyphony inside the voice options would go to the voices and the
  // cap would silently stay at Tone's default of 32.)
  const choirPadGain = add(new Tone.Gain(0));
  const choirPad = add(
    new Tone.PolySynth({
      voice: Tone.Synth,
      maxPolyphony: 20, // up to 5 notes held + 5 releasing + 5 arriving at a half-bar change
      options: {
        oscillator: { type: "fatsawtooth", count: 3, spread: 24 },
        envelope: { attack: 1.1, decay: 0.6, sustain: 0.85, release: 1.6 },
        volume: -18,
      },
    }),
  );
  choirPad.chain(choirPadGain, choirIn);

  const choirStab = add(
    new Tone.PolySynth({
      voice: Tone.Synth,
      maxPolyphony: 20, // 5-note stabs, up to three overlapping in the busiest bar
      options: {
        oscillator: { type: "sawtooth" },
        envelope: { attack: 0.015, decay: 0.3, sustain: 0.3, release: 0.45 },
        volume: -14,
      },
    }),
  );
  choirStab.connect(choirIn);

  // ── Strummed acoustic: a bright, quickly fading tone per string,
  //    each string a few milliseconds after the last ──────────────
  const strumPan = add(new Tone.Panner(0.3));
  const strummer = add(
    new Tone.PolySynth({
      voice: Tone.Synth,
      maxPolyphony: 24, // a strum every 16th or two, each string ringing about 0.4 s
      options: {
        oscillator: { type: "custom", partials: [1, 0.55, 0.4, 0.28, 0.2, 0.14, 0.1, 0.07, 0.05, 0.035] },
        envelope: { attack: 0.003, decay: 0.45, sustain: 0, release: 0.12 },
        volume: -25,
      },
    }),
  );
  strummer.chain(
    add(new Tone.Filter({ type: "peaking", frequency: 220, Q: 0.9, gain: 3 })),
    add(new Tone.Filter(140, "highpass")),
    add(new Tone.Filter({ type: "lowpass", frequency: 3200, rolloff: -12 })),
    strumPan,
    bandIn,
  );

  // ── Deep bass: a plucked, round saw, like a big upright ─────────
  const bass = add(
    new Tone.MonoSynth({
      oscillator: { type: "sawtooth" },
      filter: { type: "lowpass", Q: 1, rolloff: -24 },
      envelope: { attack: 0.005, decay: 0.6, sustain: 0.45, release: 0.12 },
      filterEnvelope: { attack: 0.003, decay: 0.2, sustain: 0.25, release: 0.15, baseFrequency: 85, octaves: 2.8 },
      volume: -12,
    }),
  );
  bass.chain(add(new Tone.Filter({ type: "lowpass", frequency: 800, rolloff: -24 })), bandIn);

  // ── Percussion ──────────────────────────────────────────────
  // Clip-clops (and the standoff's clock): short hollow woodblock knocks
  const clopPan = add(new Tone.Panner(-0.15));
  const clopper = add(
    new Tone.MembraneSynth({
      pitchDecay: 0.008,
      octaves: 1.5,
      oscillator: { type: "triangle" },
      envelope: { attack: 0.001, decay: 0.08, sustain: 0, release: 0.03 },
      volume: -15,
    }),
  );
  clopper.chain(add(new Tone.Filter(300, "highpass")), add(new Tone.Filter({ type: "lowpass", frequency: 4000 })), clopPan, bandIn);

  // Brushed snare: soft noise, kept well below 5 kHz
  const brush = add(
    new Tone.NoiseSynth({
      noise: { type: "white" },
      envelope: { attack: 0.003, decay: 0.11, sustain: 0 },
      volume: -27,
    }),
  );
  brush.chain(add(new Tone.Filter(800, "highpass")), add(new Tone.Filter({ type: "lowpass", frequency: 5000, rolloff: -24 })), bandIn);

  // A low drum under the climax gallop
  const drum = add(
    new Tone.MembraneSynth({
      pitchDecay: 0.05,
      octaves: 2.5,
      envelope: { attack: 0.002, decay: 0.4, sustain: 0, release: 0.1 },
      volume: -13,
    }),
  );
  drum.chain(add(new Tone.Filter({ type: "lowpass", frequency: 1500 })), bandIn);

  // Timpani: a pitched boom that sweeps slightly down onto its note
  const timpaniTone = add(new Tone.Filter({ type: "lowpass", frequency: 900, rolloff: -12 }).connect(out));
  timpaniTone.connect(send(0.35));
  const timpani = add(
    new Tone.MembraneSynth({
      pitchDecay: 0.09,
      octaves: 1.1,
      oscillator: { type: "triangle" },
      envelope: { attack: 0.004, decay: 1.8, sustain: 0, release: 0.8 },
      volume: -12, // the loudest single thing in the song: it sets the peaks
    }).connect(timpaniTone),
  );

  // Anvil: FM with an inharmonic ratio for the clank, settling into a
  // ring; lowpassed so it never gets harsh
  const anvilPan = add(new Tone.Panner(-0.35));
  const anvil = add(
    new Tone.FMSynth({
      harmonicity: 2.76,
      modulationIndex: 9,
      oscillator: { type: "sine" },
      modulation: { type: "sine" },
      envelope: { attack: 0.002, decay: 1.6, sustain: 0, release: 0.8 },
      modulationEnvelope: { attack: 0.002, decay: 0.15, sustain: 0.12, release: 0.5 },
      volume: -21,
    }),
  );
  anvil.chain(
    add(new Tone.Filter(300, "highpass")),
    add(new Tone.Filter({ type: "lowpass", frequency: 4200, rolloff: -24 })),
    anvilPan,
    out,
  );
  anvilPan.connect(send(0.5));

  // ── Playing notes ───────────────────────────────────────────
  // Guitar: an optional bend up a whole tone, an optional whammy wobble,
  // and vibrato that blooms on long notes.
  function guitarNote(time, { midi, bend, wobble }, length, velocity) {
    const d = guitar.detune;
    d.cancelAndHoldAtTime(time);
    if (bend) {
      d.linearRampToValueAtTime(-200, time + 0.005);
      d.linearRampToValueAtTime(-200, time + 0.04);
      d.linearRampToValueAtTime(0, time + 0.17);
    } else {
      d.linearRampToValueAtTime(0, time + 0.005);
    }
    if (wobble) {
      for (let t = time + 0.45; t + 0.45 < time + length; t += 0.45) {
        d.linearRampToValueAtTime(0, t);
        d.linearRampToValueAtTime(-90, t + 0.22);
        d.linearRampToValueAtTime(0, t + 0.45);
      }
    }
    const v = guitarVibrato.depth;
    v.cancelAndHoldAtTime(time);
    v.linearRampToValueAtTime(0, time + 0.03);
    if (length > 0.7) {
      v.linearRampToValueAtTime(0, time + 0.3);
      v.linearRampToValueAtTime(wobble ? 0.12 : 0.3, time + Math.min(length, 1.3));
    }
    guitar.triggerAttackRelease(hz(midi), length, time, velocity);
  }

  // Whistle: a small scoop on every note (a bigger one for "^"), the
  // breath tuned to the note, and vibrato on held notes.
  function whistleNote(time, { midi, bend }, length, velocity) {
    const d = whistle.detune;
    d.cancelAndHoldAtTime(time);
    d.linearRampToValueAtTime(bend ? -120 : -30, time + 0.005);
    d.linearRampToValueAtTime(0, time + (bend ? 0.12 : 0.06));
    // (vibrato eases off over 60 ms: stopping it faster makes a little chirp)
    const v = whistleVibrato.depth;
    v.cancelAndHoldAtTime(time);
    v.linearRampToValueAtTime(0, time + 0.06);
    if (length > 0.5) {
      v.linearRampToValueAtTime(0, time + 0.25);
      v.linearRampToValueAtTime(0.18, time + Math.min(length, 0.9));
    }
    breathFilter.frequency.cancelAndHoldAtTime(time);
    breathFilter.frequency.exponentialRampToValueAtTime(hz(midi), time + 0.006);
    breath.triggerAttackRelease(Math.min(length, 0.25), time, velocity);
    whistle.triggerAttackRelease(hz(midi), length * 0.95, time, velocity);
  }

  // Trumpet: a lip scoop into each note and a slow vibrato on long ones
  function trumpetNote(time, { midi, bend }, length, velocity) {
    const d = trumpet.detune;
    d.cancelAndHoldAtTime(time);
    d.linearRampToValueAtTime(bend ? -100 : -20, time + 0.005);
    d.linearRampToValueAtTime(0, time + (bend ? 0.1 : 0.04));
    const v = trumpetVibrato.depth;
    v.cancelAndHoldAtTime(time);
    v.linearRampToValueAtTime(0, time + 0.06);
    if (length > 0.5) {
      v.linearRampToValueAtTime(0, time + 0.3);
      v.linearRampToValueAtTime(0.22, time + Math.min(length, 1));
    }
    trumpet.triggerAttackRelease(hz(midi), length * 0.94, time, velocity);
  }

  // The note of a melody line that starts on this 16th, if any
  function sing(time, line, index, player, velocity, shift = 0) {
    const n = index >= 0 && lineAt(line, index);
    if (n) player(time, parse(n.note, shift), steps(n.length), velocity);
  }

  // The guitar riff, built on the chord's root
  function riff(time, step, sectionBar, chord, velocity) {
    const shape = (chord.minor ? RIFFS.minor : RIFFS.major)[sectionBar % 2];
    const n = lineAt(shape, step);
    if (!n) return;
    const core = n.note.replace("^", "");
    const offset = core === "s" ? chord.seventh : Number(core);
    const note = { midi: guitarRoot(chord) + offset, bend: n.note.startsWith("^"), wobble: false };
    guitarNote(time, note, steps(n.length) * 0.9, velocity * (step % 4 === 0 ? 1 : 0.8));
  }

  function strum(time, chord, symbol, velocity = 1) {
    const up = symbol === "u";
    const notes = up ? chord.strum.slice(1).reverse() : chord.strum;
    const accent = symbol === "D" ? 1 : up ? 0.55 : 0.75;
    notes.forEach((note, i) => {
      strummer.triggerAttackRelease(note, steps(1.5), time + i * 0.013, velocity * accent * (1 - i * 0.06));
    });
  }

  const bassNote = (time, chord, symbol, length, velocity = 0.9) =>
    bass.triggerAttackRelease(hz(bassRoot(chord) + INTERVALS[symbol]), length * 0.9, time, velocity);
  const clop = (time, symbol, velocity) => clopper.triggerAttackRelease(CLOP_NOTES[symbol], 0.05, time, velocity);
  const stab = (time, chord, velocity = 1) => choirStab.triggerAttackRelease(chord.full, steps(1.6), time, velocity);
  const boom = (time, note, velocity) => timpani.triggerAttackRelease(note, 1.5, time, velocity);
  const clank = (time, velocity) => anvil.triggerAttackRelease("A5", 0.4, time, velocity);
  const brushHit = (time, velocity) => brush.triggerAttackRelease(0.08, time, velocity);

  // Rolls: two strokes per 16th, getting louder from `from` to `to` as
  // progress goes from 0 to 1.
  function timpaniRoll(time, note, progress, from, to) {
    const velocity = from + (to - from) * progress;
    timpani.triggerAttackRelease(note, 0.6, time, velocity);
    timpani.triggerAttackRelease(note, 0.6, time + steps(0.5), velocity * 0.92);
  }
  function brushRoll(time, progress, from, to) {
    const velocity = from + (to - from) * progress;
    brush.triggerAttackRelease(0.06, time, velocity);
    brush.triggerAttackRelease(0.06, time + steps(0.5), velocity * 0.85);
  }

  // The big hit at the start of the Draw, its second half and Ride Away
  function impact(time) {
    boom(time, "E2", 0.65); // it lands on the full band: louder clips
    clank(time, 0.8);
  }

  // The rhythm section for one 16th. parts names a grid for each player
  // (or leaves it out). A little hash-based humanizing on the clip-clops.
  function band(time, bar, step, chord, parts) {
    if (parts.clops) {
      const c = noteAt(CLOPS[parts.clops], step);
      if (c) {
        const velocity = (c.symbol === "l" ? 0.9 : 0.6) * (0.85 + 0.15 * hash(bar, step, 1));
        clop(time + 0.004 * hash(bar, step, 2), c.symbol, velocity);
      }
    }
    if (parts.bass) {
      const b = noteAt(BASS[parts.bass], step);
      if (b) bassNote(time, chord, b.symbol, steps(b.length), b.symbol === "r" ? 0.9 : 0.75);
    }
    if (parts.strum) {
      const s = noteAt(STRUMS[parts.strum], step);
      if (s) strum(time, chord, s.symbol, 0.85 + 0.15 * hash(bar, step, 3));
    }
    if (parts.snare) {
      const v = hit(SNARES[parts.snare], step);
      if (v) brushHit(time, v * (0.85 + 0.15 * hash(bar, step, 4)));
    }
    if (parts.drum && hit(LOW_DRUM, step)) drum.triggerAttackRelease("B1", 0.3, time, step === 0 ? 0.9 : 0.7);
  }

  // A snare-and-timpani fill over the last beat of a bar
  function fill(time, step) {
    brushHit(time, 0.5 + (step - 12) * 0.15);
    if (step === 12 || step === 14) boom(time, "B1", step === 12 ? 0.55 : 0.7);
  }

  // ── Sections ────────────────────────────────────────────────
  // Each gets { time, bar, step, section, offset, chord }, where offset
  // counts 16ths from the start of the section.

  function heat({ time, step, section, offset }) {
    if (section.bar < 8) {
      // The whistle sings the theme an octave up, over lone twangs
      if (offset === 0) clank(time, 0.3); // a far-off bell in an empty town
      sing(time, THEME, offset, whistleNote, 0.8, 12);
      sing(time, GUITAR_TWANGS, offset, guitarNote, 0.75);
    } else {
      // The guitar's own melody, with a few whistled answers
      sing(time, GUITAR_MELODY, offset - 128, guitarNote, 0.95);
      sing(time, WHISTLE_ANSWERS, offset - 128, whistleNote, 0.6);
    }
    // A timpani roll swells up into the Approach
    if (section.bar === 15 && step >= 8) timpaniRoll(time, "E2", (step - 8) / 8, 0.15, 0.6);
  }

  function approach({ time, bar, step, section, offset, chord }) {
    const b = section.bar;
    if (step === 0 && b === 0) {
      boom(time, "E2", 0.85);
      clank(time, 0.45);
    }
    if (step === 0 && b === 8) boom(time, "E2", 0.7);

    // Guitar: the riff, then the theme two octaves below the whistle
    if (b < 8) riff(time, step, b, chord, 0.85);
    else sing(time, THEME, offset - 128, guitarNote, 0.85, -12);

    // The dead stop: one last hit together, then only the wind
    if (offset === section.stop) {
      boom(time, "E2", 0.7); // everything lands at once here, so the boom stays modest
      bassNote(time, chord, "r", steps(6), 0.8);
      strum(time, chord, "D");
      clop(time, "l", 0.9);
      brushHit(time, 1);
      return;
    }
    if (offset > section.stop) return;

    // The horses: a trot from far away, then a gallop as they come close
    const filling = b === 7 && step >= 12;
    band(time, bar, step, chord, {
      clops: b < 4 ? "trot" : "gallop",
      bass: b < 4 ? "trot" : "gallop",
      strum: b < 4 ? null : b < 8 ? "half" : "full",
      snare: b < 4 || filling ? null : b < 8 ? "light" : "shuffle",
    });
    if (filling) fill(time, step);
  }

  function standoff({ time, step, section, offset, chord }) {
    const b = section.bar;
    if (offset >= section.stop) return; // the held breath before the draw
    if (step === 0 && (b === 0 || b === 8)) clank(time, b === 0 ? 0.55 : 0.35);

    sing(time, STANDOFF_WHISTLE, offset, whistleNote, 0.7);

    // Guitar: low growls, then a tremolo that winds up over the last two bars
    if (b < 10) {
      sing(time, STANDOFF_GUITAR, offset, guitarNote, 0.8);
    } else {
      const velocity = 0.25 + (0.65 * (offset - 160)) / 28;
      const note = { midi: midiOf("B2"), bend: false, wobble: false };
      guitarNote(time, note, steps(0.45), velocity);
      guitarNote(time + steps(0.5), note, steps(0.45), velocity * 0.9);
    }

    // The clock ticks, twice as fast for the last two bars
    const c = noteAt(b < 10 ? CLOPS.clock : CLOPS.clock8, step);
    if (c) clop(time, c.symbol, 0.3 + 0.025 * b);

    // Bass: a held pedal, then a pulse on B
    const n = noteAt(BASS[b < 8 ? "pedal" : b < 10 ? "pulse" : "pulse8"], step);
    if (n) bassNote(time, chord, n.symbol, steps(n.length), b < 8 ? 0.6 : 0.55 + 0.05 * (b - 8));

    // Timpani: a slow heartbeat (lub-dub), then quarters, eighths and a roll
    if (b >= 4 && b < 8 && step % 8 === 0) {
      boom(time, "E2", 0.45);
      boom(time + steps(1.25), "E2", 0.28);
    }
    if (b >= 8 && b < 10 && step % 4 === 0) boom(time, "B1", 0.45 + 0.03 * ((b - 8) * 4 + step / 4));
    if (b === 10 && step % 2 === 0) boom(time, "B1", 0.6 + step * 0.01);
    if (b === 11) timpaniRoll(time, "B1", step / 12, 0.55, 1);
    if (b === 11 && step >= 4) brushRoll(time, (step - 4) / 8, 0.2, 0.8);
  }

  function draw({ time, bar, step, section, offset, chord }) {
    const b = section.bar;
    if (step === 0 && (b === 0 || b === 8)) impact(time);

    // The trumpet solo: the theme, then the heroic new tune
    if (b < 8) sing(time, THEME, offset, trumpetNote, 0.85);
    else sing(time, HERO, offset - 128, trumpetNote, 0.9);

    const s = hit(STABS[b], step);
    if (s) stab(time, chord, s);
    riff(time, step, b, chord, 0.55);

    // The full gallop, with a fill into the second half and a roll into Ride Away
    const filling = (b === 7 && step >= 12) || (b === 15 && step >= 8);
    band(time, bar, step, chord, {
      clops: "gallop",
      bass: "gallop",
      strum: "full",
      snare: filling ? null : "shuffle",
      drum: true,
    });
    if (b === 7 && step >= 12) fill(time, step);
    if (b === 15) {
      timpaniRoll(time, "B1", step / 15, 0.35, 0.95);
      if (step >= 8) brushRoll(time, (step - 8) / 7, 0.3, 0.9);
    }
  }

  function ride({ time, bar, step, section, offset, chord }) {
    const b = section.bar;
    if (offset === 0) {
      // The last chord of the showdown rings out
      impact(time);
      stab(time, chord, 1);
      trumpetNote(time, parse("E5"), steps(28), 0.85);
    }

    // The gallop carries on as the riders disappear (NEAR fades it out)
    if (b < 12) {
      band(time, bar, step, chord, { clops: "gallop", bass: "gallop", strum: "half", snare: "light" });
    }

    // The guitar riffs, then twangs under the whistle's farewell, as at the start
    if (b < 4) riff(time, step, b, chord, 0.65);
    else if (b < 12) sing(time, GUITAR_TWANGS, offset - 64, guitarNote, 0.7);
    if (b >= 4 && b < 12) sing(time, THEME, offset - 64, whistleNote, 0.72, 12);

    // The very end: one low twang, a soft boom and a far-off bell
    if (offset === 12 * 16) {
      guitarNote(time, parse("E2~"), steps(30), 0.8);
      boom(time, "E2", 0.45);
      clank(time, 0.3);
    }
  }

  const PLAY = { heat, approach, standoff, draw, ride };

  // The choir pad holds each chord until the next one (or the section's stop)
  function choirChord(time, section, chord, offset, length) {
    const end = section.stop !== undefined && offset < section.stop ? Math.min(offset + length, section.stop) : offset + length;
    const voicing = section.full ? chord.full : chord.choir;
    choirPad.triggerAttackRelease(voicing, steps(end - offset) - 0.05, time, 0.8);
  }

  // ── The conductor: runs on every 16th note ──────────────────
  add(
    everyStep(({ time, bar, step }) => {
      if (bar >= info.length) return;
      const section = sectionAt(info, bar);
      const position = bar + step / 16;
      const offset = section.bar * 16 + step;
      const chord = CHORDS[chordNameAt(section, step)];

      // Follow the automation lanes
      const glide = steps(1);
      const near = NEAR(position);
      bandFilter.frequency.rampTo(350 * 2 ** (4.5 * near), glide, time);
      bandGain.gain.rampTo(0.15 + 0.85 * near, glide, time);
      bandVerb.gain.rampTo(0.1 + 0.35 * (1 - near), glide, time);
      windGain.gain.rampTo(AIR(position), glide, time);
      windFilter.frequency.rampTo(AIR_FREQ(position) * (1 + 0.25 * Math.sin(position * 2.1)), glide, time);
      windPan.pan.rampTo(0.6 * Math.sin(position * 1.3), glide, time);
      choirPadGain.gain.rampTo(CHOIR(position), glide, time);
      guitarGain.gain.rampTo(GUITAR_LEVEL(position), glide, time);
      const vowel = VOWEL(position);
      FORMANTS.forEach(([ooh, aah], i) => formants[i].frequency.rampTo(ooh * (aah / ooh) ** vowel, glide, time));
      out.gain.rampTo(MASTER(position), glide, time);

      // The choir pad follows the chords (only when it will be heard)
      if (section.choir) {
        const length = chordStart(section, step);
        if (length && (CHOIR(position) > 0.01 || CHOIR(position + length / 16 - 0.01) > 0.01)) {
          choirChord(time, section, chord, offset, length);
        }
      }

      PLAY[section.type]({ time, bar, step, section, offset, chord });
    }),
  );

  return dispose;
}
