// ─────────────────────────────────────────────────────────────
//  Halogen Summer: melodic breaks in C♯ minor and E major, 132 bpm.
//
//  The walk home after a long night, as the streetlights go off one
//  by one and the sky turns. A broken beat, a rolling sub, and two
//  plucked arps that only make the hook between them. About 4:44
//  (bar numbers count from 0, like info.sections and the automation
//  lanes; the player shows +1):
//
//    0   Intro        a harp figure over the pad; hats, then the kick, muffled
//    16  Break In     the full breakbeat and the bass; the first arp opens up
//    32  Hook         both arps interlock, the harp doubles them
//    48  Lift         new chords; the vibraphone hints at a theme
//    64  Breakdown    no kick: the vibraphone plays the theme over strings and harp
//    80  Build        snare roll, riser, the arps sweep open
//    88  Drop         everything back, the hook at full brightness
//    104 Second Wind  the Lift's chords, and the theme's answer over the beat
//    120 Sunrise      E major: the theme lifted, a glockenspiel above it, strings
//    144 Outro        the beat thins out; one last phrase, and E major rings
//
//  Harmony, two bars a chord:
//    main      C♯m9 → Amaj9 → Eadd9 → Badd9
//    lift      Amaj9 → Badd9 → C♯m9 → G♯m7
//    bridge    F♯m9 → Amaj9 → Badd9 (four bars), the second half of the breakdown
//    sunrise   Eadd9 → Badd9 → C♯m9 → Amaj9: the main chords starting from the
//              major one, which is all it takes for the sun to come up
//  The arps only use E, F♯, G♯, B and C♯, which sit over every chord
//  (over G♯m7 the E becomes D♯), so the same hook changes colour as
//  the harmony moves underneath.
//
//  The harp, vibraphone, glockenspiel and strings are recordings, and
//  so are the kit's ghost notes, hats, ride, toms, crashes and a snare
//  layered under the drum machine's (see src/lib/samples.js). They play
//  with a feel: a few milliseconds behind the beat, by a different
//  amount each note. The kick, the snare's crack, the bass, the arps
//  and the pad are synthesizers and stay on the grid.
//
//  One conductor function runs on every 16th note (at the bottom) and
//  works everything out from the bar and step, so you can jump to any
//  section and it plays right. Slow changes (filters opening, the
//  strings swelling) are automation lanes.
// ─────────────────────────────────────────────────────────────
import * as Tone from "tone";
import { automation, collector, everyStep, hit, lineAt, noteAt, sectionAt, steps } from "../lib/music.js";
import { kit, loadSamples, sampler } from "../lib/samples.js";

// prog:  which chords each 8 bars of the section plays (see PROGRESSIONS)
// parts: what plays in each 8 bars of a "main" section:
//   kick   which kick pattern (see KICK)       bass   which bass pattern (see BASS), bassLevel: how hard
//   arps   "A" (the first arp alone) or "both"  harp   "double" (follows the first arp) or "run"
//   theme  which vibraphone line (see THEMES); glock doubles it an octave up
//   open / ride  open hats, ride cymbal         strings / line  the string section, its high line
export const info = {
  title: "Halogen Summer",
  description:
    "Melodic breaks in C♯ minor: two interlocking pluck arps, a rolling sub and a vibraphone theme over a broken beat, lifting to E major like a sunrise.",
  style: "Melodic breaks", // a short label for the song list
  bpm: 132,
  tags: ["dreamy", "uplifting", "bass-heavy", "dance", "fable-5-2-extra"],
  swing: 0.08,
  length: 156, // bars: 156 × 240 / 132 ≈ 4:44
  sections: [
    { name: "Intro", start: 0, type: "intro", prog: ["main", "main"] },
    { name: "Break In", start: 16, type: "main", prog: ["main", "main"], parts: [
      { kick: "main", arps: "A" },
      { kick: "main", arps: "A", harp: "run", open: true },
    ] },
    { name: "Hook", start: 32, type: "main", prog: ["main", "main"], parts: [
      { kick: "main", arps: "both", harp: "double", open: true },
      { kick: "main", arps: "both", harp: "double", open: true, ride: true },
    ] },
    { name: "Lift", start: 48, type: "main", prog: ["lift", "lift"], parts: [
      { kick: "busy", arps: "both", harp: "run", open: true, ride: true, theme: "hint" },
      { kick: "busy", arps: "both", harp: "double", open: true, ride: true, theme: "hint" },
    ] },
    { name: "Breakdown", start: 64, type: "breakdown", prog: ["main", "bridge"] },
    { name: "Build", start: 80, type: "build", prog: ["build"] },
    { name: "Drop", start: 88, type: "main", big: true, prog: ["main", "main"], parts: [
      { kick: "main", arps: "both", harp: "double", open: true, ride: true },
      { kick: "busy", arps: "both", harp: "double", open: true, ride: true },
    ] },
    // breath: the kick and bass drop out for the last half bar
    { name: "Second Wind", start: 104, type: "main", breath: true, prog: ["lift", "lift"], parts: [
      { kick: "busy", arps: "A", harp: "run", open: true, ride: true, theme: "answer" },
      { kick: "busy", arps: "both", harp: "run", open: true, ride: true, theme: "answer" },
    ] },
    { name: "Sunrise", start: 120, type: "main", big: true, prog: ["sunrise", "sunrise", "sunriseEnd"], parts: [
      { kick: "busy", bass: "high", bassLevel: 0.9, arps: "both", harp: "double", open: true, ride: true, theme: "sunrise", strings: true },
      { kick: "busy", bass: "high", bassLevel: 0.9, arps: "both", harp: "double", open: true, ride: true, theme: "sunrise", glock: true, strings: true, line: true },
      { kick: "busy", bass: "high", bassLevel: 0.9, arps: "both", harp: "double", open: true, ride: true, theme: "sunriseEnd", glock: true, strings: true, line: true },
    ] },
    { name: "Outro", start: 144, type: "outro", prog: ["sunrise", "end"] },
  ],
};

// ── Harmony ──────────────────────────────────────────────────
// degree:  the root's step in the E major scale (E = 0, F♯ = 1, G♯ = 2 ...)
// pad:     the chord as the synth pad plays it (no low roots: those are the bass's)
// strings: the string section's voicing; line: its high note in the Sunrise
// harp:    six notes, low to high, for the harp's broken-chord figure
// run:     where the harp's upward runs start (an index into RUN)
// swap:    this chord has no E in it: the arps and runs play D♯ instead
const CHORDS = {
  "C#m9": { degree: 5, pad: ["C#3", "G#3", "B3", "D#4", "E4"], strings: ["C#3", "G#3", "E4", "B4"], line: "E5", harp: ["C#3", "G#3", "D#4", "E4", "G#4", "B4"], run: 0 },
  Amaj9: { degree: 3, pad: ["E3", "A3", "B3", "C#4", "G#4"], strings: ["A2", "E3", "C#4", "G#4"], line: "C#5", harp: ["A2", "E3", "B3", "C#4", "E4", "G#4"], run: 0 },
  Eadd9: { degree: 0, pad: ["E3", "B3", "F#4", "G#4"], strings: ["E2", "B3", "E4", "G#4"], line: "G#5", harp: ["E3", "B3", "E4", "F#4", "G#4", "B4"], run: 2 },
  Badd9: { degree: 4, pad: ["B2", "F#3", "C#4", "D#4"], strings: ["B2", "F#3", "D#4", "F#4"], line: "F#5", harp: ["B2", "F#3", "B3", "C#4", "D#4", "F#4"], run: 1 },
  "G#m7": { degree: 2, pad: ["D#3", "F#3", "G#3", "B3"], strings: ["G#2", "D#3", "B3", "F#4"], line: "D#5", harp: ["G#2", "D#3", "F#3", "B3", "D#4", "F#4"], run: 1, swap: true },
  "F#m9": { degree: 1, pad: ["C#3", "F#3", "A3", "E4", "G#4"], strings: ["F#2", "C#3", "A3", "E4"], line: "C#5", harp: ["F#2", "C#3", "A3", "C#4", "E4", "G#4"], run: 0 },
};
// One chord name per bar, eight bars each
const PROGRESSIONS = {
  main: ["C#m9", "C#m9", "Amaj9", "Amaj9", "Eadd9", "Eadd9", "Badd9", "Badd9"],
  lift: ["Amaj9", "Amaj9", "Badd9", "Badd9", "C#m9", "C#m9", "G#m7", "G#m7"],
  bridge: ["F#m9", "F#m9", "Amaj9", "Amaj9", "Badd9", "Badd9", "Badd9", "Badd9"],
  build: ["Amaj9", "Amaj9", "Badd9", "Badd9", "C#m9", "C#m9", "Badd9", "Badd9"],
  sunrise: ["Eadd9", "Eadd9", "Badd9", "Badd9", "C#m9", "C#m9", "Amaj9", "Amaj9"],
  // the last time round, A climbs to B and the outro lands on E
  sunriseEnd: ["Eadd9", "Eadd9", "Badd9", "Badd9", "C#m9", "C#m9", "Amaj9", "Badd9"],
  end: ["Eadd9", "Eadd9", "Eadd9", "Eadd9", "Eadd9", "Eadd9", "Eadd9", "Eadd9"],
};
const chordName = (section, sb) =>
  PROGRESSIONS[section.prog[Math.min(section.prog.length - 1, Math.floor(sb / 8))]][sb % 8];
const chordAt = (section) => CHORDS[chordName(section, section.bar)];
// How many bars this chord has sounded already, and how many it lasts from here
function chordSpan(section) {
  const sb = section.bar;
  const name = chordName(section, sb);
  let since = 0;
  while (sb - since > 0 && chordName(section, sb - since - 1) === name) since++;
  let left = 1;
  while (sb + left < section.bars && chordName(section, sb + left) === name) left++;
  return { since, left };
}

// The E major scale, in semitones above E. The bass line is written in scale
// steps above the chord root, so one pattern fits every chord and stays in key.
const SCALE = [0, 2, 4, 5, 7, 9, 11];
const E1 = 28; // MIDI note number
const degreeToMidi = (d) => E1 + 12 * Math.floor(d / 7) + SCALE[((d % 7) + 7) % 7];
// The chord root in the bass register (F♯1 to E2)
const rootDegree = (chord) => (degreeToMidi(chord.degree) >= 30 ? chord.degree : chord.degree + 7);

// ── Bass ─────────────────────────────────────────────────────
// One character per 16th: digits are scale steps above the root
// (1 = root, 3 = third, 5 = fifth, 8 = octave), b = one step below
// the root, "-" holds, "." is silence. Two bars: the first bar of
// each chord, then the second. The notes sit on and around the kicks.
const BASS_STEPS = { 1: 0, 3: 2, 5: 4, 8: 7, b: -1 };
const BASS = {
  // Root, root again with the late kick, up to the fifth, a flick of the octave;
  // the second bar walks down (fifth, third, the step below) into the next chord
  roll: ["1--. ...1 -.5- ..8.", "1--1 -... ..5- 3-b."],
  // The Sunrise: the same, with an octave jump in the second bar and a rise at the end
  high: ["1--. ...1 -.5- ..8.", "1--1 -..8 ..5- 3-5."],
  // The build: plain 8ths on the root
  pulse: ["1.1. 1.1. 1.1. 1.1."],
};
const bassMidi = (chord, symbol) => degreeToMidi(rootDegree(chord) + BASS_STEPS[symbol]);
// The sub copies the bass in one fixed octave (F♯1 to F2): always deep, never too deep
const subMidi = (midi) => 30 + ((((midi - 30) % 12) + 12) % 12);

// ── Drums ────────────────────────────────────────────────────
// A broken beat: the kick never plays four to the floor (except in the build).
// x = hit, o = soft hit. Two bars each.
const KICK = {
  main: ["x... ...x ..x. ....", "x..x .... ..x. ..x."],
  busy: ["x... ...x ..x. ...x", "x..x .... .xx. ..x."],
  four: ["x... x... x... x..."],
};
const SNARE = ".... x... .... x..."; // on 2 and 4
const GHOST = [".... ..o. .o.. ...o", ".... .o.. .o.. .o.o"]; // recorded ghost notes shuffling round it
const HATS = ["x.x. x.xo x.x. x.xo", "x.x. xox. x.x. x.xo"]; // 8ths, with the odd 16th
const OPEN = [".... .... .... ..x.", ".... ..x. .... ..x."]; // open hats, in place of the closed one
const RIDE = "x.x. x.x. x.x. x.x.";
// The fill in a section's last bar: g = ghost note, t = rack tom, l = floor tom
const FILL = ".... .... g.gg .ttl";

// ── The hook: two arps that interlock ────────────────────────
// Two bars each, one note per 16th ("." is silence). The first arp plays
// every third 16th, a rolling three-against-four; the second is higher and
// only plays where the first one doesn't. Neither is the tune alone.
const ARP_A = {
  hook: "G#4 . . B4 . . C#5 . . E5 . . C#5 . . B4 | . . G#4 . . B4 . . C#5 . . F#5 . . E5 .",
  // the answer climbs instead of falling back
  answer: "G#4 . . B4 . . C#5 . . E5 . . F#5 . . E5 | . . C#5 . . B4 . . C#5 . . E5 . . G#5 .",
};
const ARP_B = {
  hook: ". . . . G#5 . . . . . B5 . . . G#5 . | . . . . C#6 . . . . . B5 . G#5 . . .",
  answer: ". . . . B5 . . . . . C#6 . . . B5 . | . . . . E6 . . . . . C#6 . B5 . . .",
};

// The harp's upward runs climb this scale (the arps' five notes) for eight 16ths
const RUN = ["E4", "F#4", "G#4", "B4", "C#5", "E5", "F#5", "G#5", "B5", "C#6"];
// The harp's figure: which of a chord's six notes each 8th plays, over two bars
const HARP_FIGURE = [0, 2, 3, 4, 5, 4, 3, 2, 0, 2, 3, 4, 5, 4, 3, 1];

// ── The theme (vibraphone) ───────────────────────────────────
// Eight bars each, one note per 16th ("-" holds, "." is silence). Every
// phrase has the same lilt: long, short, long, short, then a long landing.
const THEMES = {
  // The breakdown, over C♯m9 → Amaj9 → Eadd9 → Badd9
  main: `
    G#4 - - - - - B4 - C#5 - - - - - E5 -
    D#5 - - - - - - - C#5 - - - B4 - - -
    C#5 - - - - - E5 - G#5 - - - - - F#5 -
    E5 - - - - - - - - - - - . . . .
    G#5 - - - - - F#5 - E5 - - - - - B4 -
    C#5 - - - - - - - B4 - - - G#4 - - -
    F#4 - - - - - G#4 - B4 - - - - - D#5 -
    C#5 - - - - - - - B4 - - - - - - -`,
  // The second half of the breakdown, over F♯m9 → Amaj9 → Badd9: it climbs and waits
  bridge: `
    A4 - - - - - C#5 - E5 - - - - - G#5 -
    F#5 - - - - - - - E5 - - - C#5 - - -
    E5 - - - - - C#5 - E5 - - - - - A5 -
    G#5 - - - - - - - F#5 - - - E5 - - -
    F#5 - - - - - - - - - - - D#5 - F#5 -
    B5 - - - - - - - - - - - - - - -
    . . . . . . . . . . . . . . . .
    . . . . . . . . . . . . . . . .`,
  // The answer, over Amaj9 → Badd9 → C♯m9 → G♯m7 (Lift and Second Wind)
  answer: `
    E5 - - - - - C#5 - E5 - - - - - F#5 -
    G#5 - - - - - - - F#5 - - - E5 - - -
    F#5 - - - - - D#5 - F#5 - - - - - G#5 -
    B5 - - - - - - - - - - - A5 - G#5 -
    G#5 - - - - - E5 - C#5 - - - - - E5 -
    D#5 - - - - - - - C#5 - - - B4 - - -
    B4 - - - - - D#5 - F#5 - - - - - C#5 -
    D#5 - - - - - - - - - - - . . . .`,
  // The Sunrise, over Eadd9 → Badd9 → C♯m9 → Amaj9: the same lilt, in the major
  sunrise: `
    B4 - - - - - E5 - G#5 - - - - - B5 -
    A5 - - - - - - - G#5 - - - F#5 - - -
    D#5 - - - - - F#5 - B5 - - - - - G#5 -
    F#5 - - - - - - - - - - - . . . .
    E5 - - - - - G#5 - C#6 - - - - - B5 -
    G#5 - - - - - - - E5 - - - D#5 - - -
    C#5 - - - - - E5 - A5 - - - - - G#5 -
    F#5 - - - - - - - E5 - - - - - - -`,
  // ...and its last time round, ending on the way up to E
  sunriseEnd: `
    B4 - - - - - E5 - G#5 - - - - - B5 -
    A5 - - - - - - - G#5 - - - F#5 - - -
    D#5 - - - - - F#5 - B5 - - - - - G#5 -
    F#5 - - - - - - - - - - - . . . .
    E5 - - - - - G#5 - C#6 - - - - - B5 -
    G#5 - - - - - - - E5 - - - D#5 - - -
    C#5 - - - - - E5 - A5 - - - - - G#5 -
    F#5 - - - - - - - D#5 - - - F#5 - - -`,
};

// ── Automation ───────────────────────────────────────────────
// [bar, value] points; the conductor reads these on every 16th note.
// Repeating a bar makes an instant jump.

// Drum lowpass: the intro opens up from a muffled thump, and the outro sinks again
const DRUM_CUTOFF = automation(
  [[0, 1500], [8, 3000], [14, 9000], [16, 18000], [146, 18000], [152, 2500]],
  { exponential: true },
);

// The arps' filter: opens through the Break In, closes for the breakdown,
// sweeps up through the build and is at its brightest in the Sunrise
const ARP_CUTOFF = automation(
  [
    [16, 450], [30, 2200], [32, 2800], [48, 3400], [63, 3400], [64, 900], [80, 700],
    [87.75, 5000], [88, 3600], [104, 3800], [120, 4400], [144, 3200], [152, 700],
  ],
  { exponential: true },
);

// The pad's filter and level
const PAD_CUTOFF = automation(
  [
    [0, 700], [16, 1000], [32, 1500], [48, 1900], [64, 1200], [80, 1100],
    [87.75, 2600], [88, 1900], [120, 2500], [144, 1700], [156, 600],
  ],
  { exponential: true },
);
const PAD_LEVEL = automation([
  [0, 1.5], [14, 1.5], [16, 0.9], [64, 0.9], [80, 1], [88, 0.9], [120, 1], [144, 0.9], [148, 1.2], [156, 0.9],
]);

// The string section (it only plays while this is above zero): swells through
// the breakdown and the build, and comes back for the Sunrise
const STRINGS_LEVEL = automation([
  [64, 0], [66, 0.45], [72, 0.8], [80, 0.9], [87.5, 1.2], [88, 0],
  [120, 0], [120, 0.7], [136, 0.85], [144, 0.5], [148, 0.9], [152, 1], [156, 0.7],
]);

// Thins the whole mix out at the top of the build, so the drop hits harder
const MIX_HIGHPASS = automation([[85, 20], [87.75, 320], [88, 20]], { exponential: true });

// A gentle fade under the last chord
const FADE_OUT = automation([[153, 0.94], [156, 0.33]], { exponential: true }); // the level before the fade is the song's overall trim

// ── Little helpers ───────────────────────────────────────────
const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);
const up = (note, semitones) => Tone.Frequency(note).transpose(semitones).toNote();
// Over a chord with no E in it, the arps' E becomes D♯
const fit = (note, chord) => (chord.swap ? note.replace(/^E(\d)$/, "D#$1") : note);

// A small deterministic "random" number from 0 to 1 for (bar, step, salt), so
// the same bar always plays the same way.
function hash(bar, step, salt = 0) {
  let h = Math.imul(bar + 1, 73856093) ^ Math.imul(step + 1, 19349663) ^ Math.imul(salt + 1, 83492791);
  h = Math.imul(h ^ (h >>> 15), 2246822519);
  h = Math.imul(h ^ (h >>> 13), 3266489917);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
// A player's feel, for the recordings: up to `ms` behind the beat, by a
// different amount each note, and no two notes quite as loud
const late = (ms, bar, step, salt) => (ms / 1000) * hash(bar, step, salt);
const human = (bar, step, salt, spread = 0.15) => 1 - spread * hash(bar, step, salt);

// The recordings the song plays; the player loads them before it starts.
export const load = () => Promise.all(["drums", "harp", "vibraphone", "glockenspiel", "strings"].map(loadSamples));

// Every instrument's level in dB: the first place to look when balancing.
const VOLUME = { kick: -5, snare: -13, snareBody: -14, kitSnare: -11, ghost: -9, hats: -21, ride: -23, crash: -20, toms: -15, sub: -11, bass: -11, pad: -19, arpA: -11.5, arpB: -3, harp: -4, vibes: -2, glock: -15, strings: -10, stringLine: -13, whoosh: -24, riser: -22 };

export function createSong() {
  const { add, dispose } = collector();

  // ── Mixing ──────────────────────────────────────────────────
  //   drums ─→ drumFilter ──────────────────────┐
  //   sub, bass ─→ bassBus (ducks hard) ────────┤
  //   pad, arps, strings, harp ─→ musicBus ─────┼→ out ─→ mixHighpass ─→ speakers
  //   vibraphone, glockenspiel ─→ leadBus ──────┤
  //   crashes, effects ─────────────────────────┘
  // The buses duck on every kick: the bass hard, so the kick punches through;
  // the music enough that the pad and the arps breathe with the beat; the
  // theme only a touch.
  const mixHighpass = add(new Tone.Filter({ type: "highpass", frequency: 20, rolloff: -12 }).toDestination());
  const out = add(new Tone.Gain(1).connect(mixHighpass));

  // One shared reverb and one shared ping-pong echo, fed by send gains.
  const reverbIn = add(new Tone.Filter(200, "highpass"));
  const reverb = add(new Tone.Reverb({ decay: 4.2, preDelay: 0.02, wet: 1 }));
  reverbIn.chain(reverb, out);
  const verbSend = (amount) => add(new Tone.Gain(amount).connect(reverbIn));

  const delayIn = add(new Tone.Filter(300, "highpass"));
  const delay = add(new Tone.PingPongDelay({ delayTime: "8n", feedback: 0.32, wet: 1 }));
  const delayTone = add(new Tone.Filter({ type: "lowpass", frequency: 3600, rolloff: -12 }));
  delayIn.chain(delay, delayTone, out);
  delayTone.connect(verbSend(0.2));
  const delaySend = (amount) => add(new Tone.Gain(amount).connect(delayIn));

  const drumFilter = add(new Tone.Filter({ type: "lowpass", frequency: 18000, rolloff: -24 }).connect(out));
  const bassBus = add(new Tone.Gain(1).connect(out));
  const musicBus = add(new Tone.Gain(1).connect(out));
  const leadBus = add(new Tone.Gain(1).connect(out));

  // Smooth sidechain: dips just before the kick and eases back.
  function duck(gain, time, depth, recover) {
    gain.cancelAndHoldAtTime(Math.max(0, time - 0.01));
    gain.linearRampToValueAtTime(depth, time);
    gain.linearRampToValueAtTime(depth, time + 0.04);
    gain.linearRampToValueAtTime(1, time + recover);
  }

  // ── Drums ───────────────────────────────────────────────────
  // Kick: a drum machine's. A sine that drops fast in pitch, tuned to G♯.
  const kickSynth = add(
    new Tone.MembraneSynth({
      pitchDecay: 0.04,
      octaves: 5,
      envelope: { attack: 0.001, decay: 0.36, sustain: 0, release: 0.06 },
      volume: VOLUME.kick,
    }).connect(drumFilter),
  );
  function kick(time, velocity = 1) {
    kickSynth.triggerAttackRelease("G#1", 0.3, time, velocity);
    duck(bassBus.gain, time, 0.25, 0.15);
    duck(musicBus.gain, time, 0.5, 0.24);
    duck(leadBus.gain, time, 0.7, 0.2);
  }

  // Snare: the machine's crack (noise) and thump (a short tuned drum), with a
  // recorded snare underneath, a hair late, so it sounds hit rather than fired
  const snareTone = add(new Tone.Filter({ type: "bandpass", frequency: 2100, Q: 0.7 }));
  snareTone.chain(add(new Tone.Filter({ type: "lowpass", frequency: 6500, rolloff: -12 })), drumFilter);
  const snareVerb = verbSend(0.16);
  snareTone.connect(snareVerb);
  const snareNoise = add(
    new Tone.NoiseSynth({
      noise: { type: "white" },
      envelope: { attack: 0.001, decay: 0.15, sustain: 0, release: 0.04 },
      volume: VOLUME.snare,
    }).connect(snareTone),
  );
  const snareBody = add(
    new Tone.MembraneSynth({
      pitchDecay: 0.02,
      octaves: 2,
      envelope: { attack: 0.001, decay: 0.11, sustain: 0, release: 0.04 },
      volume: VOLUME.snareBody,
    }).connect(drumFilter),
  );
  const kitTone = add(new Tone.Filter({ type: "lowpass", frequency: 8500, rolloff: -12 }).connect(drumFilter));
  kitTone.connect(snareVerb);
  const kitSnare = add(kit("drums", { volume: VOLUME.kitSnare }).connect(kitTone));
  const ghosts = add(kit("drums", { volume: VOLUME.ghost }).connect(kitTone));
  const toms = add(kit("drums", { volume: VOLUME.toms }).connect(kitTone));
  // The bass and the music step back a little under each snare too (not in a roll)
  function snare(time, bar, step, velocity = 1, roll = false) {
    if (!roll) {
      duck(bassBus.gain, time, 0.45, 0.12);
      duck(musicBus.gain, time, 0.7, 0.14);
      duck(leadBus.gain, time, 0.85, 0.12);
    }
    snareNoise.triggerAttackRelease(0.14, time, velocity);
    snareBody.triggerAttackRelease("F#3", 0.1, time, velocity);
    kitSnare.play("snare", time + late(4, bar, step, 1), 0.8 * velocity * human(bar, step, 2, 0.12));
  }
  const ghost = (time, bar, step, velocity) =>
    ghosts.play("ghost", time + late(8, bar, step, 3), velocity * human(bar, step, 4, 0.3));

  // Hats and ride: recorded, a touch to either side
  const hatKit = add(kit("drums", { volume: VOLUME.hats }));
  hatKit.chain(
    add(new Tone.Filter(600, "highpass")),
    add(new Tone.Filter({ type: "lowpass", frequency: 8000, rolloff: -12 })),
    add(new Tone.Panner(0.2)),
    drumFilter,
  );
  const rideKit = add(kit("drums", { volume: VOLUME.ride }));
  rideKit.chain(add(new Tone.Filter({ type: "lowpass", frequency: 7500, rolloff: -12 })), add(new Tone.Panner(-0.25)), drumFilter);

  // Crash: recorded, at the start of sections
  const crashKit = add(kit("drums", { volume: VOLUME.crash }));
  const crashTone = add(new Tone.Filter({ type: "lowpass", frequency: 7000, rolloff: -12 }).connect(out));
  crashKit.connect(crashTone);
  crashTone.connect(verbSend(0.4));
  const crash = (time, velocity = 0.7) => crashKit.play("crash", time, velocity);

  // The kit; options switch parts on and off.
  function beat(time, bar, step, { kick: kicks = "main", snare: snares = true, ghost: ghosted = true, hats = 1, open = false, ride = false, level = 1 } = {}) {
    const two = bar % 2;
    if (kicks && hit(KICK[kicks][two % KICK[kicks].length], step)) kick(time, level);
    if (snares && hit(SNARE, step)) snare(time, bar, step, level);
    if (ghosted) {
      const g = hit(GHOST[two], step);
      if (g) ghost(time, bar, step, g * level);
    }
    if (hats > 0) {
      const at = time + late(5, bar, step, 5);
      const h = hit(HATS[two], step);
      if (open && hit(OPEN[two], step)) hatKit.play("hatOpen", at, 0.55 * hats);
      else if (h) hatKit.play("hat", at, hats * (h < 1 ? 0.3 : step % 4 === 0 ? 0.78 : 0.52) * human(bar, step, 6, 0.2));
    }
    if (ride && hit(RIDE, step)) {
      rideKit.play("ride", time + late(5, bar, step, 7), (step % 4 === 0 ? 0.62 : 0.4) * human(bar, step, 8, 0.2));
    }
  }

  // ── Bass: a sine sub, and a reedy layer of odd harmonics above it so the line
  // reads on small speakers (their signs alternate, which keeps its peaks low) ──
  const subSynth = add(
    new Tone.Synth({
      oscillator: { type: "sine" },
      envelope: { attack: 0.008, decay: 0.1, sustain: 0.9, release: 0.08 },
      volume: VOLUME.sub,
    }).connect(bassBus),
  );
  const bassSynth = add(
    new Tone.MonoSynth({
      oscillator: { type: "custom", partials: [1, 0, -0.33, 0, 0.2, 0, -0.14] },
      filter: { type: "lowpass", Q: 0.6, rolloff: -24 },
      envelope: { attack: 0.012, decay: 0.25, sustain: 0.7, release: 0.07 },
      filterEnvelope: {
        attack: 0.012, decay: 0.25, sustain: 0.5, release: 0.08,
        baseFrequency: 170, octaves: 2.1, exponent: 2,
      },
      volume: VOLUME.bass,
    }),
  );
  bassSynth.chain(
    add(new Tone.Filter({ type: "lowpass", frequency: 900, rolloff: -12 })),
    add(new Tone.Filter(140, "highpass")), // the sub takes care of the bottom
    bassBus,
  );
  function bassNote(midi, time, length, velocity = 1) {
    const duration = Math.max(0.06, steps(length) - 0.02);
    bassSynth.triggerAttackRelease(hz(midi), duration, time, velocity);
    subSynth.triggerAttackRelease(hz(subMidi(midi)), duration, time, velocity);
  }
  function bassline(time, step, section, name, velocity = 1) {
    const b = noteAt(BASS[name][chordSpan(section).since % BASS[name].length], step);
    // the octave is a flick, not a landing: it plays much lighter
    if (b) bassNote(bassMidi(chordAt(section), b.symbol), time, b.length, velocity * (b.symbol === "8" ? 0.55 : 1));
  }
  // A long, plain sub note on the chord root, each time the chord changes
  function subNote(time, section, velocity = 0.6) {
    const { since, left } = chordSpan(section);
    if (since === 0) subSynth.triggerAttackRelease(hz(subMidi(bassMidi(chordAt(section), "1"))), steps(16 * left - 2), time, velocity);
  }

  // ── Pad: slightly detuned saws, kept dark, widened by a chorus ──
  const padFilter = add(new Tone.Filter({ type: "lowpass", frequency: 700, rolloff: -24, Q: 0.5 }));
  const padGain = add(new Tone.Gain(1).connect(musicBus));
  padGain.connect(verbSend(0.35));
  const pad = add(
    new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: "fatsawtooth", count: 3, spread: 22 },
      envelope: { attack: 0.8, decay: 1, sustain: 0.8, release: 1.2 },
      volume: VOLUME.pad,
    }),
  );
  pad.maxPolyphony = 12;
  pad.chain(
    padFilter,
    add(new Tone.Filter(110, "highpass")),
    add(new Tone.Chorus({ frequency: 0.4, delayTime: 4, depth: 0.5, wet: 0.45 }).start()),
    padGain,
  );
  // A new chord each time the harmony changes
  function padChord(time, section, velocity = 0.6) {
    const { since, left } = chordSpan(section);
    if (since === 0) pad.triggerAttackRelease(chordAt(section).pad, steps(16 * left - 3), time, velocity);
  }

  // ── Strings: the section, slow to speak, and a high line for the Sunrise ──
  const stringsGain = add(new Tone.Gain(0).connect(musicBus));
  stringsGain.connect(verbSend(0.4));
  const stringTone = add(new Tone.Filter({ type: "lowpass", frequency: 5000, rolloff: -12 }).connect(stringsGain));
  const strings = add(sampler("strings", { attack: 1.1, release: 1.8, volume: VOLUME.strings }).connect(stringTone));
  const stringLine = add(sampler("strings", { attack: 0.5, release: 1.4, volume: VOLUME.stringLine }).connect(stringTone));
  function stringChord(time, bar, section, line = false) {
    const { since, left } = chordSpan(section);
    if (since > 0 || (STRINGS_LEVEL(bar) < 0.01 && STRINGS_LEVEL(bar + left) < 0.01)) return;
    const chord = chordAt(section);
    strings.triggerAttackRelease(chord.strings, steps(16 * left - 1), time, 0.7);
    if (line) stringLine.triggerAttackRelease(chord.line, steps(16 * left - 1), time, 0.65);
  }

  // ── The arps: an analog-style pluck to the left, a glassy one to the right ──
  // Both go through one filter that opens over the builds (see ARP_CUTOFF).
  const arpFilter = add(new Tone.Filter({ type: "lowpass", frequency: 450, rolloff: -12, Q: 0.7 }));
  arpFilter.connect(musicBus);
  arpFilter.connect(delaySend(0.3));
  arpFilter.connect(verbSend(0.2));
  const arpA = add(
    new Tone.MonoSynth({
      oscillator: { type: "sawtooth" },
      filter: { type: "lowpass", Q: 0.8, rolloff: -12 },
      envelope: { attack: 0.004, decay: 0.3, sustain: 0.3, release: 0.18 },
      filterEnvelope: {
        attack: 0.004, decay: 0.18, sustain: 0.2, release: 0.15,
        baseFrequency: 320, octaves: 3.1, exponent: 2,
      },
      volume: VOLUME.arpA,
    }),
  );
  arpA.chain(add(new Tone.Panner(-0.3)), arpFilter);
  const arpB = add(
    new Tone.FMSynth({
      harmonicity: 2,
      modulationIndex: 5,
      oscillator: { type: "sine" },
      modulation: { type: "sine" },
      envelope: { attack: 0.003, decay: 0.32, sustain: 0.05, release: 0.25 },
      modulationEnvelope: { attack: 0.002, decay: 0.12, sustain: 0, release: 0.1 },
      volume: VOLUME.arpB,
    }),
  );
  arpB.chain(add(new Tone.Filter({ type: "lowpass", frequency: 5200, rolloff: -12 })), add(new Tone.Panner(0.3)), arpFilter);

  // ── Harp: doubles and answers the arps, and plays a figure when they rest ──
  const harpTone = add(new Tone.Filter({ type: "lowpass", frequency: 6500, rolloff: -12 }));
  const harp = add(sampler("harp", { release: 1.2, volume: VOLUME.harp }));
  harp.chain(add(new Tone.Filter(120, "highpass")), harpTone, add(new Tone.Panner(-0.12)), musicBus);
  harpTone.connect(verbSend(0.3));
  const pluckHarp = (note, time, bar, step, length, velocity) =>
    harp.triggerAttackRelease(note, steps(length), time + late(9, bar, step, 9), velocity * human(bar, step, 10, 0.2));
  // A broken chord in 8ths, two bars long
  function harpFigure(time, bar, step, section, level = 0.6) {
    if (step % 2) return;
    const i = HARP_FIGURE[(chordSpan(section).since % 2) * 8 + step / 2];
    pluckHarp(chordAt(section).harp[i], time, bar, step, 6, level * (step % 8 === 0 ? 1 : 0.8));
  }
  // An upward run through the second half of every fourth bar
  function harpRun(time, bar, step, section, level = 1) {
    if (section.bar % 4 !== 3 || step < 8) return;
    const chord = chordAt(section);
    pluckHarp(fit(RUN[chord.run + step - 8], chord), time, bar, step, 4, level * (0.36 + (step - 8) * 0.05));
  }

  // The hook. Forms:
  //   "A"         the first arp alone
  //   "both"      the two interlocking
  //   "fragment"  each arp's first bar, over and over (builds)
  // Every other chord gets the answer. `double`: the harp plays every other
  // note of the first arp with it.
  function arps(time, bar, step, section, form, { double = false, level = 1 } = {}) {
    const chord = chordAt(section);
    const index = form === "fragment" ? step : (chordSpan(section).since % 2) * 16 + step;
    const phrase = form !== "fragment" && Math.floor(section.bar / 2) % 2 === 1 ? "answer" : "hook";
    const a = lineAt(ARP_A[phrase], index);
    if (a) {
      const accent = index % 6 === 0; // every other note leans in
      arpA.triggerAttackRelease(fit(a.note, chord), steps(1.6), time, level * (accent ? 0.9 : 0.68));
      if (double && accent) pluckHarp(fit(a.note, chord), time, bar, step, 4, 0.45 * level);
    }
    if (form === "A") return;
    const b = lineAt(ARP_B[phrase], index);
    if (b) arpB.triggerAttackRelease(fit(b.note, chord), steps(2), time, level * 0.85);
  }

  // ── The theme: a vibraphone, and a glockenspiel an octave above it ──
  const vibesTone = add(new Tone.Filter({ type: "lowpass", frequency: 6000, rolloff: -12 }).connect(leadBus));
  vibesTone.connect(verbSend(0.35));
  vibesTone.connect(delaySend(0.16));
  const vibes = add(sampler("vibraphone", { release: 1.2, volume: VOLUME.vibes }));
  vibes.chain(add(new Tone.Panner(0.1)), vibesTone);
  const glockTone = add(new Tone.Filter({ type: "lowpass", frequency: 6000, rolloff: -12 }).connect(leadBus));
  glockTone.connect(verbSend(0.4));
  const glock = add(sampler("glockenspiel", { release: 1.5, volume: VOLUME.glock }));
  glock.chain(add(new Tone.Panner(-0.1)), glockTone);

  // "hint" plays only the first two bars of each four of the answer
  function theme(time, bar, step, section, name, { doubled = false, level = 1, from = 0 } = {}) {
    const sb = section.bar - from;
    if (name === "hint" && sb % 4 >= 2) return;
    const n = lineAt(THEMES[name === "hint" ? "answer" : name], (sb % 8) * 16 + step);
    if (!n) return;
    const at = time + late(12, bar, step, 11);
    const velocity = level * 0.85 * human(bar, step, 12, 0.14);
    vibes.triggerAttackRelease(n.note, steps(n.length) + 0.25, at, velocity);
    if (doubled) glock.triggerAttackRelease(up(n.note, 12), steps(n.length) + 0.3, at + 0.005, velocity * 0.7);
  }

  // ── Transition effects ──────────────────────────────────────
  // Whoosh: noise through a bandpass, swelling into new sections
  const whooshFilter = add(new Tone.Filter({ type: "bandpass", frequency: 400, Q: 1.2 }));
  const whooshGain = add(new Tone.Gain(0).connect(out));
  whooshGain.connect(verbSend(0.4));
  const whoosh = add(new Tone.Noise({ type: "white", volume: VOLUME.whoosh }));
  whoosh.chain(whooshFilter, whooshGain);
  whoosh.start();
  function swell(time, length, level = 1) {
    const g = whooshGain.gain;
    g.cancelAndHoldAtTime(time);
    g.linearRampToValueAtTime(0.03, time + 0.01);
    g.linearRampToValueAtTime(level, time + length);
    g.linearRampToValueAtTime(0, time + length + 0.08);
    const f = whooshFilter.frequency;
    f.cancelAndHoldAtTime(time);
    f.exponentialRampToValueAtTime(400, time + 0.01);
    f.exponentialRampToValueAtTime(3500, time + length);
  }
  // Riser: the build's long noise sweep, on its own source so the two never collide
  const riserFilter = add(new Tone.Filter({ type: "bandpass", frequency: 300, Q: 1.5 }));
  const riserGain = add(new Tone.Gain(0).connect(out));
  riserGain.connect(verbSend(0.4));
  const riser = add(new Tone.Noise({ type: "white", volume: VOLUME.riser }));
  riser.chain(riserFilter, riserGain);
  riser.start();

  // ── Sections ────────────────────────────────────────────────
  // Each gets { time, bar, step, section, progress }: section.bar counts
  // from the start of the section, progress goes 0 → 1 across it.
  const isLastBar = (section) => section.bar === section.bars - 1;

  // Last bar of a section: a swell rises into the next one, ghost notes roll
  // and the toms come down.
  function fill(time, bar, step, { drums = true } = {}) {
    if (step === 0) swell(time, steps(16));
    const f = drums && noteAt(FILL, step);
    if (!f) return;
    const velocity = (0.45 + (step - 8) * 0.06) * human(bar, step, 13, 0.1);
    const at = time + late(6, bar, step, 14);
    if (f.symbol === "g") ghosts.play("ghost", at, velocity * 0.9);
    else toms.play(f.symbol === "t" ? "tom" : "tomLow", at, velocity, { rate: step === 13 ? 1.12 : 1 });
  }

  function intro({ time, bar, step, section }) {
    const sb = section.bar;
    const last = isLastBar(section);
    // The harp's figure and the pad from the first note. Hats creep in at bar 4;
    // the kick, the ghost notes and a held sub from bar 8, all muffled (DRUM_CUTOFF).
    harpFigure(time, bar, step, section, 0.62);
    if (step === 0) padChord(time, section, 0.65);
    if (sb >= 4) {
      beat(time, bar, step, {
        kick: sb >= 8 && !(last && step >= 13) ? "main" : null, // the fill's toms get the last beat to themselves
        snare: false,
        ghost: sb >= 8 && !(last && step >= 8),
        hats: Math.min(1, 0.5 + (sb - 4) / 12),
        level: 0.85,
      });
    }
    if (sb >= 8 && step === 0) subNote(time, section, 0.55);
    if (last) fill(time, bar, step);
  }

  // Break In, Hook, Lift, Drop, Second Wind and Sunrise (see `parts` in info.sections)
  function main({ time, bar, step, section }) {
    const sb = section.bar;
    const part = section.parts[Math.min(section.parts.length - 1, Math.floor(sb / 8))];
    const last = isLastBar(section);
    const intoBreakdown = last && info.sections[section.index + 1]?.type === "breakdown";
    // The beat and bass stop halfway through the last bar before the breakdown,
    // and before the Sunrise (a breath)
    const cut = last && step >= 8 && (intoBreakdown || section.breath);

    if (sb === 0 && step === 0) crash(time, section.big ? 0.9 : 0.65);
    beat(time, bar, step, {
      kick: cut || (last && step >= 13) ? null : part.kick, // the fill's toms get the last beat to themselves
      snare: !cut,
      ghost: !(last && step >= 8),
      hats: intoBreakdown && step >= 8 ? 0 : 1,
      open: part.open,
      ride: part.ride && !cut,
    });
    if (last) fill(time, bar, step, { drums: !intoBreakdown });
    if (!cut) bassline(time, step, section, part.bass ?? "roll", part.bassLevel ?? 1);

    if (step === 0) {
      padChord(time, section);
      if (part.strings) stringChord(time, bar, section, part.line);
    }
    arps(time, bar, step, section, part.arps, { double: part.harp === "double" });
    if (part.harp === "run") harpRun(time, bar, step, section);
    if (part.theme) theme(time, bar, step, section, part.theme, { doubled: part.glock });
  }

  function breakdown({ time, bar, step, section }) {
    const sb = section.bar;
    // The theme on the vibraphone, over the harp's figure, the pad and a held
    // sub; the strings swell in underneath (STRINGS_LEVEL).
    if (step === 0) {
      if (sb === 0) crash(time, 0.45);
      padChord(time, section, 0.65);
      stringChord(time, bar, section);
      subNote(time, section, sb < 8 ? 0.3 : 0.36);
    }
    theme(time, bar, step, section, sb < 8 ? "main" : "bridge", { level: 1.1 });
    harpFigure(time, bar, step, section, 0.5 + sb * 0.012);
    // Second half: the hats and ghost notes come back, and the first arp
    // starts circling, still dark (ARP_CUTOFF).
    if (sb >= 8) beat(time, bar, step, { kick: null, snare: false, hats: 0.7, level: 0.8 });
    if (sb >= 12) arps(time, bar, step, section, "fragment", { level: 0.45 + (sb - 12) * 0.1 });
    if (isLastBar(section) && step === 0) swell(time, steps(16), 0.7);
  }

  function build({ time, bar, step, section, progress }) {
    const sb = section.bar;
    const g = riserGain.gain;

    // The breath before the drop: the last beat is silent.
    if (isLastBar(section) && step >= 12) {
      if (step === 12) g.rampTo(0, 0.05, time);
      return;
    }

    // Noise riser: louder and brighter all the way up, climbing hardest at the top.
    g.rampTo(0.04 + 0.96 * progress ** 1.6, steps(1), time);
    riserFilter.frequency.rampTo(300 * 2 ** (progress * 3.5), steps(1), time);

    // Kick and bass pulse for six bars, then out for the last two.
    if (sb < 6) {
      if (hit(KICK.four[0], step)) kick(time, 0.75 + progress * 0.25);
      bassline(time, step, section, "pulse", 0.7 + progress * 0.3);
    }
    beat(time, bar, step, { kick: null, snare: false, ghost: false, hats: 0.7 + progress * 0.3 });

    // Snare roll that doubles in speed every two bars.
    const every = [8, 8, 4, 4, 2, 2, 1, 1][sb];
    if ((step - (every === 8 ? 4 : 0)) % every === 0) snare(time, bar, step, Math.min(1, 0.3 + progress * 0.7), true);

    // With the kick gone, a tom roll climbs under the snare to keep the tension up.
    if (sb >= 6 && (sb === 7 || step % 2 === 0)) {
      const k = (sb - 6) * 16 + step;
      toms.play("tomLow", time + late(4, bar, step, 15), 0.4 + (0.5 * k) / 28, { rate: 2 ** (k / 28) });
    }

    // The arps circle on their first bar as the filter sweeps open (ARP_CUTOFF);
    // the pad and the strings hold the chords and swell.
    if (step === 0) {
      padChord(time, section, 0.65);
      stringChord(time, bar, section);
    }
    arps(time, bar, step, section, sb < 4 ? "A" : "fragment", { level: 0.55 + progress * 0.45 });
  }

  function outro({ time, bar, step, section }) {
    const sb = section.bar;
    const chord = chordAt(section);
    if (step === 0) {
      if (sb === 0) crash(time, 0.6);
      padChord(time, section, 0.65);
      stringChord(time, bar, section);
    }

    if (sb < 8) {
      // Four more bars of the beat, with the first arp sinking back into its
      // filter; then only hats, ghost notes and a held sub under the harp, while
      // the vibraphone plays the theme's last phrase.
      if (!(sb === 3 && step >= 8)) harpFigure(time, bar, step, section, sb < 4 ? 0.5 : 0.62); // room for the fill
      if (sb < 4) {
        beat(time, bar, step, { kick: sb === 3 && step >= 13 ? null : "main", ghost: !(sb === 3 && step >= 8), open: true });
        bassline(time, step, section, "roll");
        arps(time, bar, step, section, "A", { level: 0.75 - sb * 0.1 });
        if (sb === 3) fill(time, bar, step);
      } else {
        beat(time, bar, step, { kick: null, snare: false, hats: 0.8 - (sb - 4) * 0.12, level: 0.8 });
        if (step === 0) subNote(time, section, 0.6);
        theme(time, bar, step, section, "sunrise");
        if (sb === 7 && step === 0) swell(time, steps(16), 0.5);
      }
    } else if (sb === 8 && step === 0) {
      // The last chord: E major, rolled on the harp and the vibraphone, over one
      // soft kick, a floor tom and the sub. The pad and the strings hold it.
      kick(time, 0.8);
      crash(time, 0.5);
      toms.play("tomLow", time, 0.6);
      subSynth.triggerAttackRelease(hz(subMidi(bassMidi(chord, "1"))), steps(40), time, 0.75);
      ["E3", "B3", "E4", "G#4", "B4", "E5"].forEach((note, i) => harp.triggerAttackRelease(note, steps(40), time + i * 0.045, 0.75));
      ["B4", "E5", "G#5"].forEach((note, i) => vibes.triggerAttackRelease(note, steps(40), time + 0.1 + i * 0.07, 0.7));
    }
  }

  const PLAY = { intro, main, breakdown, build, outro };

  // ── The conductor: runs on every 16th note ──────────────────
  // Each automation lane and the parameter it drives.
  const LANES = [
    [DRUM_CUTOFF, drumFilter.frequency],
    [ARP_CUTOFF, arpFilter.frequency],
    [PAD_CUTOFF, padFilter.frequency],
    [PAD_LEVEL, padGain.gain],
    [STRINGS_LEVEL, stringsGain.gain],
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
