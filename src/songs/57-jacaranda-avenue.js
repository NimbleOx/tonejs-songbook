// ─────────────────────────────────────────────────────────────
//  Jacaranda Avenue: amapiano in G minor, 113 bpm.
//
//  A warm evening walk under purple trees. The groove builds one
//  player at a time, and the bass is the lead voice: a log drum, a
//  pitched, woody thump that slides between its notes and plays riffs
//  of its own. Just under five minutes (bar numbers count from 0,
//  like info.sections and the automation lanes; the player shows +1):
//
//    0   Dusk         shaker, pad and lazy piano ninths; a woodblock joins
//    8   Sidewalk     the soft kick and rim arrive, then congas and claves
//    24  Petals       the flute plays the theme; the vibraphone answers it
//    40  Log Drum     the drop: the log drum's first riff, and room around it
//    56  Avenue       the flute theme returns over the log drum
//    72  Shade        breakdown: piano and flute alone, in brighter chords
//    88  Second Riff  a busier log drum riff, a piano riff; the vibes take the theme
//    104 Full Bloom   both riffs, vibraphone theme, the flute decorating above
//    120 Night Walk   winding down to a last G minor ninth
//
//  Harmony, two bars a chord: Gm9 → E♭maj9 → Cm9 → D7♯9. Every other
//  phrase lifts through F13 to B♭maj9 before the D7 turns it home.
//  The breakdown moves to the relative major: B♭maj9 → F6/9 → Gm11 →
//  E♭maj9 → F9sus, then B♭maj9 → F/A → Cm9 → D9sus → D7♯9.
//
//  Recordings (see src/lib/samples.js): the piano, the flute, the
//  vibraphone, and all the percussion but the kick (shaker, congas,
//  woodblock, claves, hand clap, the kit's rim click and crash). They
//  are played with a feel: a few milliseconds late, never twice the
//  same. The log drum, the kick and the pad are synthesizers.
//
//  One conductor function runs on every 16th note (at the bottom) and
//  works everything out from the bar and step, so you can jump to any
//  section and it plays right.
// ─────────────────────────────────────────────────────────────
import * as Tone from "tone";
import { automation, collector, everyStep, hit, lineAt, noteAt, sectionAt, steps } from "../lib/music.js";
import { kit, loadSamples, sampler } from "../lib/samples.js";

// The main sections share one function; `halves` says what plays in each
// 8-bar phrase: the chords (PROG), the log drum riff (LOG), the percussion
// (PERC_SETS), what the piano does, and which line the flute and the
// vibraphone play (LINES). `drop` sections are led into by a breath and a
// log drum pickup; `crash` is how hard the cymbal marks the start.
export const info = {
  title: "Jacaranda Avenue",
  description:
    "Amapiano in G minor: a sliding log-drum bass that carries its own tune, lazy piano ninths, a flute theme and vibraphone answers over shakers and hand percussion.",
  style: "Amapiano", // a short label for the song list
  bpm: 113,
  tags: ["night", "bass-heavy", "global", "groovy", "fable-5-2-extra"],
  swing: 0.1,
  length: 136, // bars: 136 × 240 / 113 ≈ 4:49
  sections: [
    { name: "Dusk", start: 0, type: "intro" },
    { name: "Sidewalk", start: 8, type: "main", halves: [
      { prog: "A", perc: "light", piano: "chords" },
      { prog: "A", perc: "street", piano: "chords", vibes: "ansA", sub: true },
    ] },
    { name: "Petals", start: 24, type: "main", halves: [
      { prog: "A", perc: "street", piano: "chords", flute: "themeA", vibes: "ansA", sub: true },
      { prog: "B", perc: "street", piano: "chords", flute: "themeB", vibes: "ansB", sub: true },
    ] },
    { name: "Log Drum", start: 40, type: "main", drop: true, crash: 0.8, halves: [
      { prog: "A", log: "A", perc: "drop", piano: "chords", vibes: "ansA" },
      { prog: "B", log: "A", perc: "drop", piano: "chords", vibes: "ansB" },
    ] },
    { name: "Avenue", start: 56, type: "main", crash: 0.5, halves: [
      { prog: "A", log: "A", perc: "full", piano: "chords", flute: "themeA", vibes: "ansA" },
      { prog: "B", log: "A", perc: "full", piano: "chords", flute: "themeB", vibes: "ansB" },
    ] },
    { name: "Shade", start: 72, type: "breakdown" },
    { name: "Second Riff", start: 88, type: "main", drop: true, crash: 0.8, halves: [
      { prog: "A", log: "B", perc: "drop", piano: "riff", vibes: "ansA" },
      { prog: "B", log: "B", perc: "full", piano: "riff", vibes: "themeB" },
    ] },
    { name: "Full Bloom", start: 104, type: "main", crash: 0.7, halves: [
      { prog: "A", log: "AB", perc: "full", piano: "both", vibes: "themeA", flute: "decorA" },
      { prog: "B", log: "AB", perc: "full", piano: "both", vibes: "themeB", flute: "decorB" },
    ] },
    { name: "Night Walk", start: 120, type: "outro" },
  ],
};

// Levels in dB, one per instrument: the first place to look when balancing.
// (The measuring harness solos and mutes parts by rewriting this line.)
const VOLUME = { kick: -11, log: -8, knock: -3, sub: -10, shaker: -9, rim: -9, congas: -5, wood: -11, claves: -13, clap: -16, crash: -22, piano: -2, flute: -2, vibes: -2, pad: -22, whoosh: -26 };

// ── Harmony ──────────────────────────────────────────────────
// keys:   the chord as the piano's right hand plays it, rootless and close
// low:    the root the left hand adds where there is no log drum
// degree: the root's step in the G minor scale (G = 0, A = 1, B♭ = 2 ...)
const CHORDS = {
  Gm9: { degree: 0, keys: ["Bb3", "D4", "F4", "A4"], low: "G2" },
  Ebmaj9: { degree: 5, keys: ["Bb3", "D4", "F4", "G4"], low: "Eb2" },
  Cm9: { degree: 3, keys: ["Bb3", "D4", "Eb4", "G4"], low: "C3" },
  D7s9: { degree: 4, keys: ["F#3", "C4", "F4", "Bb4"], low: "D2" }, // D7♯9 with a ♭13 on top, falling to the A of Gm9
  F13: { degree: 6, keys: ["A3", "D4", "Eb4", "G4"], low: "F2" },
  Bbmaj9: { degree: 2, keys: ["A3", "C4", "D4", "F4"], low: "Bb2" },
  // The breakdown's brighter chords
  F69: { degree: 6, keys: ["A3", "C4", "D4", "G4"], low: "F2" },
  Gm11: { degree: 0, keys: ["Bb3", "C4", "D4", "F4"], low: "G2" },
  F9sus: { degree: 6, keys: ["Bb3", "C4", "Eb4", "G4"], low: "F2" },
  FoverA: { degree: 1, keys: ["A3", "C4", "F4", "G4"], low: "A2" },
  D9sus: { degree: 4, keys: ["A3", "C4", "E4", "G4"], low: "D2" },
};
// One chord per bar. A is the home progression; B lifts through F13 to B♭maj9.
const PROG = {
  A: ["Gm9", "Gm9", "Ebmaj9", "Ebmaj9", "Cm9", "Cm9", "D7s9", "D7s9"],
  B: ["Gm9", "Gm9", "Ebmaj9", "Ebmaj9", "Cm9", "F13", "Bbmaj9", "D7s9"],
  END: ["Gm9", "Gm9", "Ebmaj9", "Ebmaj9", "Cm9", "D7s9", "Gm9", "Gm9"],
  BREAK: [
    "Bbmaj9", "Bbmaj9", "F69", "F69", "Gm11", "Gm11", "Ebmaj9", "F9sus",
    "Bbmaj9", "Bbmaj9", "FoverA", "FoverA", "Cm9", "Cm9", "D9sus", "D7s9",
  ],
};
// The chord of any bar of the song
function chordAtBar(bar) {
  const section = sectionAt(info, Math.max(0, Math.min(info.length - 1, bar)));
  const sb = section.bar;
  let name;
  if (section.type === "breakdown") name = PROG.BREAK[sb];
  else if (section.type === "outro") name = sb < 8 ? PROG.A[sb] : PROG.END[sb - 8];
  else if (section.type === "intro") name = PROG.A[sb % 8];
  else name = PROG[section.halves[sb < 8 ? 0 : 1].prog][sb % 8];
  return CHORDS[name];
}

// G natural minor, in semitones above G. The log drum is written in scale
// steps above the chord root, so one riff fits every chord and stays in key.
const SCALE = [0, 2, 3, 5, 7, 8, 10];
const G2 = 43; // MIDI: the log drum's roots run from G2 up to F3, its sub an octave below
const degreeToMidi = (d) => G2 + 12 * Math.floor(d / 7) + SCALE[((d % 7) + 7) % 7];

// ── The log drum ─────────────────────────────────────────────
// One character per 16th. Digits are scale steps above the chord root
// (1 = root, 3 = third, 5 = fifth, 7 = seventh, 8 = octave), b = one step
// below the root, "-" holds, "." is silence. Three notes slide:
//   u  scoops up into the root from a step below
//   o  starts on the octave and slides down to the fifth
//   r  a root that falls away as it dies
// Riffs are two bars long: the first bar, then the second.
const LOG_STEPS = { 1: 0, 3: 2, 5: 4, 7: 6, 8: 7, b: -1, u: 0, o: 7, r: 0 };
const LOG = {
  // The first riff: heavy and spare, a long root, an octave knock, a scoop
  A: ["1--. ..1. .8.5 -.b.", "u--- ..1. 3.1. ...."],
  // The second: busier, chattering between the root and the octave
  B: ["1.1. .8.1 ..5. 7.8.", "o--. 1..3 .5.1 -.b."],
};
// The last bar of a phrase: a tumble down the chord, or a stutter
const LOG_FILLS = ["1--. ..1. 8.87 5.31", "u--- ..8. 7.5. 3311"];
const LOG_PICKUP = ".... .... 1.1. 3578"; // climbs into a drop (second half of the bar)
const LOG_FALL = ".... .... r--- --.."; // one long falling note into the breakdown

// ── Piano ────────────────────────────────────────────────────
// Two-bar chord rhythms: x = chord, o = softer chord, "-" holds.
// A chord struck on the last two 16ths of a bar is the next bar's, early.
const PIANO = {
  lazy: "x-----.o ----..x- --.o---- ..x---..", // the main comping: pushes and long holds
  sparse: "x-----.. ........ ..o---.. ........", // under the piano riff
  long: "x------- -------- ......o- --------", // intro and ending: let them ring
};
// The piano riff (second half of the song): G minor pentatonic, so it sits
// on every chord. Two bars, one note per 16th; the last of four phrases answers.
const RIFF = `
  D5 - . F5 - . D5 - C5 - . Bb4 - . . .
  . . G4 - Bb4 - C5 - D5 - . . Bb4 - G4 -`;
const RIFF_ANSWER = `
  D5 - . F5 - . G5 - F5 - . D5 - . . .
  . . C5 - D5 - F5 - G5 - . . F5 - D5 -`;

// ── The theme (flute first, later the vibraphone) ────────────
// Eight bars, one per line, over progression A. Bars 1 and 3 share a shape
// (a long note, two quick ones, a reach upward); the E natural in bar 2 is
// the Dorian colour; bar 7 leans on the D7's major third, then its ♯9.
const THEME_A = `
  D5 - - - - - Bb4 - C5 - D5 - - - F5 -
  - - E5 - D5 - - - - - . . . . . .
  G5 - - - - - F5 - D5 - F5 - - - G5 -
  - - F5 - D5 - - - Bb4 - - - . . . .
  Eb5 - - - . . D5 - Eb5 - G5 - - - Bb5 -
  - - - - G5 - - - F5 - Eb5 - D5 - - -
  F#5 - - - - - A5 - - - F5 - - - D5 -
  - - C5 - Bb4 - A4 - - - - - - - . .`;
// The answering phrase, over progression B: it starts the same, then climbs
// through the F13 to a high D on the B♭maj9, the top of the song.
const THEME_B = `
  D5 - - - - - Bb4 - C5 - D5 - - - G5 -
  - - F5 - E5 - D5 - - - - - . . . .
  G5 - - - - - Bb5 - A5 - G5 - - - F5 -
  - - D5 - F5 - - - - - . . . . D5 Eb5
  G5 - - - - - Eb5 - F5 - G5 - - - - -
  A5 - - - - - G5 - A5 - C6 - - - - -
  D6 - - - - - - - C6 - A5 - F5 - - -
  F#5 - - - - - Eb5 - D5 - - - - - . .`;

// The vibraphone's answers: short figures in the theme's breaths
const ANS_A = `
  . . . . . . . . . . . . . . . .
  . . . . . . . . . . A4 Bb4 D5 - G5 -
  . . . . . . . . . . . . . . . .
  . . . . . . . . . . . . G5 F5 D5 Bb4
  . . . . . . . . . . . . . . . .
  . . . . . . . . . . . . . . . .
  . . . . . . . . . . . . . . . .
  . . . . . . . . F#4 - A4 - C5 - Eb5 -`;
const ANS_B = `
  . . . . . . . . . . . . . . . .
  . . . . . . . . . . . . Bb4 D5 F5 A5
  . . . . . . . . . . . . . . . .
  . . . . . . . . . . Bb5 - G5 - . .
  . . . . . . . . . . . . . . . .
  . . . . . . . . . . . . . . . .
  . . . . . . . . . . . . . . . .
  . . . . . . . . . . . . . . . .`;

// The flute's decorations (Full Bloom), around the vibraphone's theme: runs
// in its breaths, a high held note, and thirds under the high D.
const DECOR_A = `
  . . . . . . . . . . . . . . . .
  . . . . . . . . . . G5 A5 Bb5 - A5 -
  . . . . . . . . . . . . . . . .
  . . . . . . . . . . . . D5 F5 G5 Bb5
  C6 - - - - - - - . . . . . . . .
  . . . . . . . . . . . . . . . .
  . . . . . . . . . . . . . . . .
  . . . . . . . . D5 - F#5 - A5 - C6 -`;
const DECOR_B = `
  Bb5 - - - - - - - . . . . . . . .
  . . . . . . . . . . . . G5 A5 Bb5 D6
  D6 - - - - - . . . . . . . . . .
  . . . . . . . . . . G5 - F5 - . .
  . . . . . . . . . . . . . . . .
  . . . . . . . . . . . . . . . .
  Bb5 - - - - - - - A5 - F5 - D5 - - -
  A5 - - - - - C6 - A5 - - - - - . .`;
const LINES = { themeA: THEME_A, themeB: THEME_B, ansA: ANS_A, ansB: ANS_B, decorA: DECOR_A, decorB: DECOR_B };

// The breakdown's flute melody: sixteen bars, the theme's shapes turned
// toward B♭ major, reaching the same high D the second time round.
const BREAK = `
  F5 - - - - - - - D5 - F5 - A5 - - -
  - - - - G5 - F5 - - - - - . . . .
  A5 - - - - - - - G5 - A5 - C6 - - -
  - - - - A5 - G5 - - - - - . . . .
  Bb5 - - - - - A5 - G5 - - - F5 - D5 -
  F5 - - - - - - - . . . . D5 - F5 -
  G5 - - - - - - - F5 - - - D5 - - -
  C5 - - - - - - - - - - - . . . .
  F5 - - - - - - - D5 - F5 - Bb5 - - -
  - - - - A5 - F5 - - - - - . . . .
  C6 - - - - - - - A5 - C6 - D6 - - -
  - - - - C6 - A5 - - - - - . . . .
  Bb5 - - - - - G5 - Eb5 - - - D5 - Eb5 -
  G5 - - - - - - - . . . . . . . .
  A5 - - - - - - - G5 - - - E5 - - -
  F#5 - - - - - - - - - - - . . . .`;

// ── Drums and percussion ─────────────────────────────────────
// Two-bar grids: x = hit, o = soft hit.
const KICK = "x... x... x... x...";
const CLAP = ".... x... .... x...";
const SHAKER = [0.55, 0.25, 0.9, 0.35]; // how hard each 16th of a beat is
const RIM = "..x. ..o. .x.. o.x. ..x. ..o. .x.x ..o.";
const WOOD = "..x. .... .... .o.. ..x. .... .x.. ....";
const CLAVES = "x..x ..x. ..x. x..."; // the son clave, once a bar
// Congas: h = high, c = middle, l = low drum
const CONGAS = ["h..c ..l. .h.. l.c.", "h..c ..l. .hh. l.ll"];
const CONGA_FILL = ".... .... .... hhcl"; // tumbling into the next phrase
const PERC_SETS = {
  light: { rim: true },
  street: { rim: true, congas: true, claves: true },
  drop: { rim: true, congas: true, wood: true, clap: true },
  full: { rim: true, congas: true, wood: true, claves: true, clap: true },
};

// ── Automation ───────────────────────────────────────────────
// [bar, value] points; the conductor reads these on every 16th note.
// Repeating a bar makes an instant jump.

// Percussion lowpass: the intro opens up, the shaker comes back muffled in
// the breakdown, and the last bars sink again.
const DRUM_CUTOFF = automation(
  [
    [0, 1800], [6, 6000], [8, 14000],
    [72, 14000], [72, 2200], [84, 4000], [87.5, 12000], [88, 14000],
    [128, 14000], [135, 2500],
  ],
  { exponential: true },
);

// Pad level: a bed for the intro, lower once the log drum needs the room,
// gone for the first half of the breakdown
const PAD_LEVEL = automation([
  [0, 1.7], [8, 0.8], [40, 0.8], [40, 0.5], [71, 0.5], [72, 0], [80, 0], [84, 0.5],
  [88, 0.5], [104, 0.6], [120, 0.8], [134, 1],
]);

// Piano level: up front when it has the room to itself
const PIANO_LEVEL = automation([
  [0, 1.8], [8, 1], [71.5, 1], [72, 1.7], [87, 1.7], [88, 1], [120, 1], [128, 1.3],
]);

// Thins the mix in the bar before each drop, so the log drum lands harder
const MIX_HIGHPASS = automation(
  [[39, 10], [39.95, 260], [40, 10], [87, 10], [87.95, 300], [88, 10]],
  { exponential: true },
);

// A gentle fade under the last chord
const FADE_OUT = automation([[134, 0.97], [136, 0.44]], { exponential: true }); // the level before the fade is the song's overall trim

// ── Little helpers ───────────────────────────────────────────
const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);
const up = (note, semitones) => Tone.Frequency(note).transpose(semitones).toNote();

// A small deterministic "random" number from 0 to 1 for (a, b, salt), so the
// same bar always plays the same way. Used for the players' feel.
function hash(a, b, salt = 0) {
  let h = Math.imul(a + 1, 73856093) ^ Math.imul(b + 1, 19349663) ^ Math.imul(salt + 1, 83492791);
  h = Math.imul(h ^ (h >>> 15), 2246822519);
  h = Math.imul(h ^ (h >>> 13), 3266489917);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
// How far behind the beat a recorded player lands this time: up to `ms`
const late = (ms, a, b, salt) => (ms / 1000) * hash(a, b, salt);

// The recordings the song plays; the player loads them before it starts.
export const load = () =>
  Promise.all(["piano", "flute", "vibraphone", "hand-percussion", "drums"].map(loadSamples));

export function createSong() {
  const { add, dispose } = collector();

  // ── Mixing ──────────────────────────────────────────────────
  //   kick, percussion ─→ drumFilter ───┐
  //   log drum (three layers) ─→ bassBus ┤
  //   piano, flute, vibes, pad ──────────┼→ out ─→ mixHighpass ─→ speakers
  //   reverb, echo ──────────────────────┘
  const mixHighpass = add(new Tone.Filter({ type: "highpass", frequency: 10, rolloff: -12, Q: 0.7 }).toDestination());
  const out = add(new Tone.Gain(1).connect(mixHighpass));

  // One shared reverb and one shared echo, fed by send gains.
  const reverbIn = add(new Tone.Filter(200, "highpass"));
  const reverb = add(new Tone.Reverb({ decay: 3.4, preDelay: 0.02, wet: 1 }));
  reverbIn.chain(reverb, out);
  const verbSend = (amount) => add(new Tone.Gain(amount).connect(reverbIn));

  const delayIn = add(new Tone.Filter(300, "highpass"));
  const delay = add(new Tone.PingPongDelay({ delayTime: "8n.", feedback: 0.3, wet: 1 }));
  const delayTone = add(new Tone.Filter({ type: "lowpass", frequency: 3600, rolloff: -12 }));
  delayIn.chain(delay, delayTone, out);
  delayTone.connect(verbSend(0.2));
  const delaySend = (amount) => add(new Tone.Gain(amount).connect(delayIn));

  const drumFilter = add(new Tone.Filter({ type: "lowpass", frequency: 14000, rolloff: -12 }).connect(out));
  const bassBus = add(new Tone.Gain(1).connect(out));

  // ── The log drum: three layers that move as one ─────────────
  // body:  a sine that drops into its note, like a struck log
  // knock: a short FM "bonk" on top, the wood of it
  // sub:   a plain sine an octave below, for the weight
  // All three meet in a soft saturator: it rounds the stacked attacks off
  // (the output can never pass LOG_CEILING), thickens the tail with warm
  // harmonics so the notes read on small speakers, and a lowpass smooths it.
  const LOG_CEILING = 0.4;
  const logDrive = add(new Tone.WaveShaper((x) => Math.tanh(2.8 * x) * LOG_CEILING, 2048));
  logDrive.oversample = "4x";
  logDrive.chain(add(new Tone.Filter({ type: "lowpass", frequency: 1600, rolloff: -12, Q: 0.5 })), bassBus); // a low Q: no overshoot above the ceiling
  const logBody = add(
    new Tone.MembraneSynth({
      pitchDecay: 0.035,
      octaves: 2.2,
      oscillator: { type: "sine" },
      envelope: { attack: 0.002, decay: 0.7, sustain: 0.45, release: 0.12 },
      volume: VOLUME.log,
    }),
  );
  logBody.chain(add(new Tone.Filter({ type: "lowpass", frequency: 900, rolloff: -12 })), logDrive);
  const logKnock = add(
    new Tone.FMSynth({
      harmonicity: 2,
      modulationIndex: 5,
      oscillator: { type: "sine" },
      modulation: { type: "sine" },
      envelope: { attack: 0.001, decay: 0.22, sustain: 0, release: 0.05 },
      modulationEnvelope: { attack: 0.001, decay: 0.07, sustain: 0, release: 0.05 },
      volume: VOLUME.knock,
    }),
  );
  const knockTone = add(new Tone.Filter({ type: "lowpass", frequency: 2200, rolloff: -12 }));
  logKnock.chain(knockTone, logDrive);
  knockTone.connect(verbSend(0.06));
  const logSub = add(
    new Tone.Synth({
      oscillator: { type: "sine" },
      envelope: { attack: 0.03, decay: 0.4, sustain: 0.75, release: 0.12 }, // swells in just behind the body's attack
      volume: VOLUME.sub,
    }).connect(logDrive),
  );

  // One log drum note. Slides move the body and the sub together, after the
  // body has dropped into its pitch.
  function logNote(symbol, chord, time, length, velocity = 1) {
    const degree = chord.degree + LOG_STEPS[symbol];
    const midi = degreeToMidi(degree);
    const duration = Math.max(0.07, steps(length) * 0.92);
    let from = midi;
    let slide = null;
    if (symbol === "u") {
      from = degreeToMidi(degree - 1);
      slide = { to: midi, after: 0.04, over: 0.09 };
    } else if (symbol === "o") {
      slide = { to: degreeToMidi(chord.degree + 4), after: 0.07, over: Math.min(0.2, duration * 0.5) };
    } else if (symbol === "r") {
      slide = { to: midi - 5, after: duration * 0.5, over: duration * 0.5 };
    }
    logBody.triggerAttackRelease(hz(from), duration, time, velocity);
    logKnock.triggerAttackRelease(hz(from), 0.12, time, velocity);
    logSub.triggerAttackRelease(hz(from - 12), duration, time, velocity);
    if (slide) {
      const start = time + slide.after;
      for (const [synth, shift] of [[logBody, 0], [logSub, -12]]) {
        synth.frequency.setValueAtTime(hz(from + shift), start);
        synth.frequency.exponentialRampToValueAtTime(hz(slide.to + shift), start + slide.over);
      }
    }
  }
  // Plays one bar's grid; returns true if a note starts on this step.
  function logPattern(time, bar, step, pattern, chord, level = 1) {
    const n = noteAt(pattern, step);
    if (!n) return false;
    const accent = n.length > 1 || step % 4 === 0 ? 1 : 0.82;
    logNote(n.symbol, chord, time, n.length, level * accent * (0.9 + 0.1 * hash(bar, step, 4)));
    return true;
  }
  // A long, soft sub note on the chord root, before the log drum arrives
  function subNote(chord, time, length, velocity = 0.45) {
    logSub.triggerAttackRelease(hz(degreeToMidi(chord.degree) - 12), length, time, velocity);
  }

  // ── Kick: soft and short, and softer still under a log drum note ──
  const kickSynth = add(
    new Tone.MembraneSynth({
      pitchDecay: 0.03,
      octaves: 4,
      envelope: { attack: 0.001, decay: 0.22, sustain: 0, release: 0.05 },
      volume: VOLUME.kick,
    }),
  );
  kickSynth.chain(add(new Tone.Filter({ type: "lowpass", frequency: 2400, rolloff: -12 })), drumFilter);
  // Where the log drum is only ringing on, it dips for a moment to let the
  // kick through; where it starts a note, the kick plays softly instead.
  function kick(time, velocity = 1, yielding = false) {
    kickSynth.triggerAttackRelease("C2", 0.16, time, yielding ? velocity * 0.3 : velocity);
    if (yielding) return;
    const gain = bassBus.gain;
    gain.cancelAndHoldAtTime(Math.max(0, time - 0.01));
    gain.linearRampToValueAtTime(0.55, time);
    gain.linearRampToValueAtTime(0.55, time + 0.04);
    gain.linearRampToValueAtTime(1, time + 0.13);
  }

  // ── Percussion, all recorded ────────────────────────────────
  // Shaker: every 16th, a touch to the left. Most of a shaker is fizz above
  // 6 kHz; a steep lowpass keeps the grain of it and leaves the fizz out.
  const shaker = add(kit("hand-percussion", { volume: VOLUME.shaker }));
  shaker.chain(
    add(new Tone.Filter(500, "highpass")),
    add(new Tone.Filter({ type: "lowpass", frequency: 5600, rolloff: -24, Q: 0.7 })),
    add(new Tone.Panner(-0.25)),
    drumFilter,
  );
  const shake = (time, bar, step, level = 1) =>
    shaker.play("shaker", time + late(5, bar, step, 41), level * SHAKER[step % 4] * (0.85 + 0.3 * hash(bar, step, 2)), { rate: 0.82 }); // tuned down: a bigger, darker shaker

  const percBus = add(new Tone.Gain(1).connect(drumFilter));
  percBus.connect(verbSend(0.12));
  const rimKit = add(kit("drums", { volume: VOLUME.rim }));
  rimKit.chain(add(new Tone.Panner(0.15)), percBus);
  const congaKit = add(kit("hand-percussion", { volume: VOLUME.congas }));
  congaKit.chain(add(new Tone.Filter(110, "highpass")), add(new Tone.Panner(-0.15)), percBus);
  const woodKit = add(kit("hand-percussion", { volume: VOLUME.wood }));
  woodKit.chain(add(new Tone.Panner(0.3)), percBus);
  const claveKit = add(kit("hand-percussion", { volume: VOLUME.claves }));
  claveKit.chain(add(new Tone.Panner(-0.32)), percBus);
  const clapKit = add(kit("hand-percussion", { volume: VOLUME.clap }));
  const clapTone = add(new Tone.Filter({ type: "lowpass", frequency: 6500, rolloff: -12 }).connect(drumFilter));
  clapKit.connect(clapTone);
  clapTone.connect(verbSend(0.2));

  const CONGA = {
    h: { hit: "congaHigh", velocity: 0.7 },
    c: { hit: "conga", velocity: 0.75 },
    l: { hit: "congaLow", velocity: 0.85 },
  };
  function conga(symbol, time, bar, step, level = 1) {
    const c = CONGA[symbol];
    congaKit.play(c.hit, time + late(8, bar, step, 42), c.velocity * level * (0.82 + 0.18 * hash(bar, step, 5)));
  }

  // The percussion of one step: `set` says who plays (see PERC_SETS)
  function percussion(time, bar, step, set, level = 1) {
    const i = (bar % 2) * 16 + step;
    if (set.rim) {
      const v = hit(RIM, i);
      if (v) rimKit.play("rim", time + late(7, bar, step, 43), level * (v === 1 ? 0.7 : 0.4) * (0.85 + 0.15 * hash(bar, step, 6)));
    }
    if (set.congas) {
      const n = noteAt(CONGAS[bar % 2], step);
      if (n) conga(n.symbol, time, bar, step, level);
    }
    if (set.wood) {
      const v = hit(WOOD, i);
      if (v) woodKit.play("woodblock", time + late(6, bar, step, 44), level * (v === 1 ? 0.7 : 0.45), { rate: v === 1 ? 1 : 1.19 });
    }
    if (set.claves && hit(CLAVES, step)) {
      claveKit.play("claves", time + late(6, bar, step, 45), level * (0.55 + 0.15 * hash(bar, step, 7)));
    }
    if (set.clap && hit(CLAP, step)) {
      clapKit.play("clap", time + late(4, bar, step, 46), level * (0.62 + 0.1 * hash(bar, step, 8)));
    }
  }

  // Crash: the kit's cymbal, darkened, at the start of the big sections
  const crashKit = add(kit("drums", { volume: VOLUME.crash }));
  const crashTone = add(new Tone.Filter({ type: "lowpass", frequency: 7000, rolloff: -12 }).connect(out));
  crashKit.connect(crashTone);
  crashTone.connect(verbSend(0.4));
  const crash = (time, velocity = 1) => crashKit.play("crash", time, velocity);

  // Swell: filtered noise that rises into a new section
  const swellGain = add(new Tone.Gain(0).connect(out));
  swellGain.connect(verbSend(0.4));
  const swellFilter = add(new Tone.Filter({ type: "bandpass", frequency: 400, Q: 1.2 }).connect(swellGain));
  const whoosh = add(
    new Tone.NoiseSynth({
      noise: { type: "pink" },
      envelope: { attack: 0.3, decay: 0.01, sustain: 1, release: 0.08 },
      volume: VOLUME.whoosh,
    }).connect(swellFilter),
  );
  function swell(time, length, level = 1) {
    swellGain.gain.cancelScheduledValues(time);
    swellGain.gain.setValueAtTime(0.03, time);
    swellGain.gain.linearRampToValueAtTime(level, time + length);
    swellGain.gain.linearRampToValueAtTime(0, time + length + 0.08);
    swellFilter.frequency.cancelScheduledValues(time);
    swellFilter.frequency.setValueAtTime(350, time);
    swellFilter.frequency.exponentialRampToValueAtTime(3200, time + length);
    whoosh.triggerAttackRelease(length, time);
  }

  // ── Piano: a recorded grand, a little left, lazy by nature ──
  const pianoGain = add(new Tone.Gain(1).connect(out)); // level follows PIANO_LEVEL
  pianoGain.connect(verbSend(0.22));
  const piano = add(sampler("piano", { release: 0.5, volume: VOLUME.piano }));
  piano.chain(
    add(new Tone.Filter({ type: "lowpass", frequency: 5500, rolloff: -12 })),
    add(new Tone.Panner(-0.18)),
    pianoGain,
  );
  // A chord, rolled from the bottom like a hand, always a touch behind
  function pianoChord(notes, time, length, velocity, bar, step, spread = 0.014) {
    const behind = 0.006 + late(12, bar, step, 21);
    notes.forEach((note, i) => {
      const v = velocity * (0.9 + 0.2 * hash(bar, step, 30 + i));
      piano.triggerAttackRelease(note, Math.max(0.1, length - i * spread), time + behind + i * spread, Math.min(1, v));
    });
  }
  // The comping patterns (see PIANO)
  function pianoComp(time, bar, step, name, level = 1, withRoot = false) {
    const i = (bar % 2) * 16 + step;
    const n = noteAt(PIANO[name], i);
    if (!n) return;
    const chord = chordAtBar(step >= 14 ? bar + 1 : bar);
    const velocity = level * (n.symbol === "o" ? 0.42 : 0.62);
    pianoChord(chord.keys, time, steps(n.length) * 0.95, velocity, bar, step);
    if (withRoot && n.symbol === "x") {
      piano.triggerAttackRelease(chord.low, steps(n.length), time + late(10, bar, step, 22), velocity * 0.9);
    }
  }
  // The riff, doubled an octave below
  function pianoRiff(time, bar, step, level = 1) {
    const phrase = Math.floor((bar % 8) / 2);
    const n = lineAt(phrase === 3 ? RIFF_ANSWER : RIFF, (bar % 2) * 16 + step);
    if (!n) return;
    const at = time + 0.004 + late(9, bar, step, 23);
    const length = Math.max(0.1, steps(n.length) * 0.9);
    const velocity = level * (0.66 + 0.12 * hash(bar, step, 9));
    piano.triggerAttackRelease(n.note, length, at, velocity);
    piano.triggerAttackRelease(up(n.note, -12), length, at + 0.006, velocity * 0.6);
  }

  // ── Flute: recorded, breathy, the last to land on the beat ──
  const fluteOut = add(new Tone.Gain(1).connect(out));
  fluteOut.connect(verbSend(0.3));
  fluteOut.connect(delaySend(0.12));
  const flute = add(sampler("flute", { release: 0.18, volume: VOLUME.flute }));
  flute.chain(
    add(new Tone.Filter({ type: "lowpass", frequency: 5200, rolloff: -12 })),
    add(new Tone.Filter(220, "highpass")),
    add(new Tone.Panner(0.12)),
    fluteOut,
  );
  function fluteLine(time, line, index, level = 1) {
    const n = lineAt(line, index);
    if (!n) return;
    const duration = Math.max(0.09, steps(n.length) - 0.03);
    const velocity = level * (0.78 + 0.16 * hash(index, n.length, 10));
    // Long notes are scooped into, as a player leans on them
    const bend = n.length >= 6 ? { bend: [[0, -38], [0.09, 0]] } : {};
    flute.triggerAttackRelease(n.note, duration, time + late(14, index, n.length, 24), Math.min(1, velocity), bend);
  }

  // ── Vibraphone: recorded, to the right, ringing into the echo ──
  const vibesOut = add(new Tone.Gain(1).connect(out));
  vibesOut.connect(verbSend(0.34));
  vibesOut.connect(delaySend(0.18));
  const vibes = add(sampler("vibraphone", { release: 1.2, volume: VOLUME.vibes }));
  vibes.chain(
    add(new Tone.Filter({ type: "lowpass", frequency: 6000, rolloff: -12 })),
    add(new Tone.Panner(0.28)),
    vibesOut,
  );
  function vibesLine(time, line, index, level = 1) {
    const n = lineAt(line, index);
    if (!n) return;
    const velocity = level * (0.74 + 0.14 * hash(index, n.length, 11));
    vibes.triggerAttackRelease(n.note, steps(n.length) + 0.25, time + late(10, index, n.length, 25), Math.min(1, velocity));
  }

  // ── Pad: soft triangles under everything, a synth and meant to be ──
  const padGain = add(new Tone.Gain(0).connect(out)); // level follows PAD_LEVEL
  padGain.connect(verbSend(0.4));
  const pad = add(
    new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: "triangle" },
      envelope: { attack: 1.1, decay: 1, sustain: 0.8, release: 1.6 },
      volume: VOLUME.pad,
    }),
  );
  pad.maxPolyphony = 12;
  pad.chain(
    add(new Tone.Filter({ type: "lowpass", frequency: 1500, rolloff: -12 })),
    add(new Tone.Filter(120, "highpass")),
    add(new Tone.Chorus({ frequency: 0.4, delayTime: 3.5, depth: 0.5, wet: 0.35 }).start()),
    padGain,
  );
  // A new pad chord (and, if asked, a soft sub root) whenever the chord changes
  function bed(time, bar, sb, { sub = 0 } = {}) {
    const chord = chordAtBar(bar);
    if (sb > 0 && chordAtBar(bar - 1) === chord) return;
    const bars = bar + 1 < info.length && chordAtBar(bar + 1) === chord ? 2 : 1;
    if (PAD_LEVEL(bar) > 0.01 || PAD_LEVEL(bar + bars - 0.1) > 0.01) {
      pad.triggerAttackRelease([up(chord.low, 12), ...chord.keys.slice(1)], steps(bars * 16 - 3), time, 0.6);
    }
    if (sub) subNote(chord, time, steps(bars * 16 - 2), sub);
  }

  // ── Sections ────────────────────────────────────────────────
  // Each gets { time, bar, step, section }: section.bar counts from the
  // start of the section.

  function intro({ time, bar, step, section }) {
    const sb = section.bar;
    // Shaker from the first 16th (muffled, see DRUM_CUTOFF), growing bolder
    shake(time, bar, step, 0.55 + sb * 0.06);
    if (step === 0) bed(time, bar, sb);
    pianoComp(time, bar, step, "long", 1, true);
    // A woodblock from bar 4, rim ghosts in the last two bars
    if (sb >= 4) percussion(time, bar, step, { wood: true, rim: sb >= 6 }, 0.8);
    // The vibraphone looks in at the end, over the D7
    if (sb === 7) vibesLine(time, ANS_A, 7 * 16 + step, 0.65);
    if (sb === 7) {
      if (step === 0) swell(time, steps(16), 0.6);
      if (step === 12 || step === 14) kick(time, 0.5 + (step - 12) * 0.1); // the kick clears its throat
    }
  }

  function main({ time, bar, step, section }) {
    const sb = section.bar;
    const hb = sb % 8; // the bar within the 8-bar phrase
    const half = section.halves[sb < 8 ? 0 : 1];
    const chord = chordAtBar(bar);
    const last = sb === section.bars - 1;
    const next = info.sections[section.index + 1];
    const intoDrop = last && next?.drop; // a breath, then the log drum lands
    const intoBreak = last && next?.type === "breakdown";
    const cut = (intoDrop || intoBreak) && step >= 8;
    const index = hb * 16 + step;

    if (sb === 0 && step === 0 && section.crash) crash(time, section.crash);
    if (last && step === 0 && !intoBreak) swell(time, steps(16), intoDrop ? 1 : 0.55);

    // The log drum: its riff, a fill in the last bar of each phrase
    let logHit = false;
    if (intoDrop) {
      if (step >= 8) logHit = logPattern(time, bar, step, LOG_PICKUP, chord, 0.6 + (step - 8) * 0.05);
    } else if (half.log) {
      let pattern;
      if (intoBreak) pattern = LOG_FALL;
      else if (hb === 7) pattern = LOG_FILLS[sb < 8 ? 0 : 1];
      else {
        const riff = half.log === "AB" ? (Math.floor(hb / 2) % 2 ? "B" : "A") : half.log;
        pattern = LOG[riff][hb % 2];
      }
      // Into the breakdown the first half of the bar still plays the riff
      if (intoBreak && step < 8) pattern = LOG[half.log === "AB" ? "A" : half.log][1];
      logHit = logPattern(time, bar, step, pattern, chord);
    }

    // Drums: the kick steps back wherever the log drum speaks
    if (!cut && hit(KICK, step)) kick(time, 1, logHit);
    shake(time, bar, step, cut ? 0.6 : 1);
    // The last beat of a phrase belongs to the conga fill: the clap, claves
    // and the congas' own pattern make way for it
    const set = PERC_SETS[half.perc];
    const congaFill = hb === 7 && set.congas && !cut && step >= 12;
    if (congaFill) {
      percussion(time, bar, step, { rim: set.rim, wood: set.wood });
      const n = noteAt(CONGA_FILL, step);
      if (n) conga(n.symbol, time, bar, step + 16, 0.55 + (step - 12) * 0.08);
    } else if (!(cut && step >= 12)) {
      percussion(time, bar, step, set);
    }
    if (intoDrop && step >= 12) rimKit.play("rim", time + late(5, bar, step, 47), 0.35 + (step - 12) * 0.12);

    // The bed: pad, and a soft sub where the log drum hasn't arrived
    if (step === 0) bed(time, bar, sb, { sub: half.sub ? 0.45 : 0 });

    // Piano
    if (half.piano === "chords") pianoComp(time, bar, step, "lazy", half.flute ? 1 : 1.15);
    else {
      pianoComp(time, bar, step, half.piano === "both" ? "lazy" : "sparse", half.piano === "both" ? 0.8 : 0.9);
      pianoRiff(time, bar, step, half.piano === "both" ? 1 : 1.15);
    }

    // Flute and vibraphone: whichever lines this phrase gives them
    if (half.flute) fluteLine(time, LINES[half.flute], index, half.flute.startsWith("decor") ? 0.72 : 1);
    // (the vibraphone's answers speak up where there is no flute to answer)
    if (half.vibes) vibesLine(time, LINES[half.vibes], index, half.vibes.startsWith("theme") ? 1 : half.flute ? 0.5 : 0.8);
  }

  function breakdown({ time, bar, step, section }) {
    const sb = section.bar;
    const chord = chordAtBar(bar);
    const fresh = sb === 0 || chordAtBar(bar - 1) !== chord; // a new chord this bar
    const last = sb === section.bars - 1;

    // Piano: each new chord rolled slowly with its root, then stirred again
    if (fresh && step === 0) {
      pianoChord([chord.low, ...chord.keys], time, steps(15), 0.66, bar, step, 0.028);
    } else if ((fresh && step === 10) || (!fresh && step === 6)) {
      pianoChord(chord.keys.slice(1), time, steps(8), 0.4, bar, step, 0.02);
    }
    // The flute's sixteen bars
    fluteLine(time, BREAK, sb * 16 + step, 1.05);

    // Second half: the pad and a soft sub come up underneath, the shaker
    // returns muffled, then the woodblock
    if (step === 0) bed(time, bar, sb, { sub: sb >= 8 ? 0.38 : 0 });
    if (sb >= 8) shake(time, bar, step, 0.45 + (sb - 8) * 0.06);
    if (sb >= 12 && !(last && step >= 12)) percussion(time, bar, step, { wood: true, rim: sb >= 14 }, 0.75);

    // The last bar climbs back: a swell, the log drum's pickup, a rim roll
    if (last) {
      if (step === 0) swell(time, steps(16), 1);
      if (step >= 8) logPattern(time, bar, step, LOG_PICKUP, chord, 0.6 + (step - 8) * 0.05);
      if (step >= 12) rimKit.play("rim", time + late(5, bar, step, 47), 0.35 + (step - 12) * 0.12);
    }
  }

  function outro({ time, bar, step, section }) {
    const sb = section.bar;
    const chord = chordAtBar(bar);
    if (step === 0) bed(time, bar, sb);

    if (sb < 8) {
      // One more turn of the chords: the log drum plays only the first bar
      // of its riff, the flute says goodbye with the theme's opening
      const logHit = sb % 2 === 0 && logPattern(time, bar, step, LOG.A[0], chord, 0.9);
      if (hit(KICK, step)) kick(time, 0.9, logHit);
      shake(time, bar, step, 1);
      percussion(time, bar, step, sb < 4 ? PERC_SETS.street : PERC_SETS.light);
      pianoComp(time, bar, step, "lazy", 0.9);
      if (sb < 2) fluteLine(time, THEME_A, sb * 16 + step, 0.9);
      vibesLine(time, ANS_A, sb * 16 + step, 0.6);
      return;
    }

    if (sb < 14) {
      // The street empties: no kick, the shaker fading, long piano chords,
      // one falling log drum note for each new chord
      shake(time, bar, step, Math.max(0, 0.8 - (sb - 8) * 0.13));
      if (sb < 11) percussion(time, bar, step, PERC_SETS.light, 0.7 - (sb - 8) * 0.15);
      pianoComp(time, bar, step, "long", 1, true);
      if (step === 0 && chordAtBar(bar - 1) !== chord) logNote("r", chord, time, 10, 0.7);
      return;
    }

    // The last two bars: G minor ninth, rolled and left to ring, one last
    // log drum note, and the theme's first shape on the vibraphone, slowly
    if (sb === 14 && step === 0) {
      pianoChord([chord.low, ...chord.keys], time, steps(30), 0.6, bar, step, 0.035);
      logNote("r", chord, time, 14, 0.75);
    }
    const n = lineAt("D5 - - - - - Bb4 - C5 - D5 - - - - - A5 - - - - - - - . . . . . . . .", (sb - 14) * 16 + step);
    if (n) vibes.triggerAttackRelease(n.note, steps(n.length) + 0.6, time + late(10, bar, step, 25), 0.7);
  }

  const PLAY = { intro, main, breakdown, outro };

  // ── The conductor: runs on every 16th note ──────────────────
  // Each automation lane and the parameter it drives.
  const LANES = [
    [DRUM_CUTOFF, drumFilter.frequency],
    [PAD_LEVEL, padGain.gain],
    [PIANO_LEVEL, pianoGain.gain],
    [MIX_HIGHPASS, mixHighpass.frequency],
    [FADE_OUT, out.gain],
  ];
  let first = true; // the first step after (re)building: set the lanes, don't glide
  add(
    everyStep(({ time, bar, step }) => {
      if (bar >= info.length) return;
      const section = sectionAt(info, bar);
      const position = bar + step / 16;

      // Follow the automation lanes. A lane is only sent when it moves, which
      // keeps the number of scheduled automation events (and the CPU) down.
      for (const [lane, param] of LANES) {
        const value = lane(position);
        if (first) param.setValueAtTime(value, time);
        else if (value !== lane(position - 1 / 16)) param.rampTo(value, steps(1), time);
      }
      first = false;

      PLAY[section.type]({ time, bar, step, section });
    }),
  );

  return dispose;
}
