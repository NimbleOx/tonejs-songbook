// ─────────────────────────────────────────────────────────────
//  Gravity Well: half-time festival bass music in G minor.
//
//  About five minutes: a dreamy intro, three build-ups, three drops
//  (each followed by a "switch up" with a different groove), a melodic
//  breakdown, a glitchy bridge and an outro that sinks underwater.
//
//  Everything is driven by one function that runs on every 16th note
//  (the conductor, at the bottom), so you can jump anywhere and it
//  plays right. Smooth changes, like filters opening across a build,
//  are drawn as automation lanes (see AUTOMATION below).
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
  title: "Gravity Well",
  description:
    "Half-time bass music in G minor: deep sub, wobbles, growls, a soaring lead and three drops.",
  style: "Half-time bass music", // a short label for the song list
  bpm: 140,
  tags: ["dark", "epic", "bass-heavy", "half-time", "opus-5-5-extra"],
  length: 176, // bars, about five minutes
  sections: [
    { name: "Intro", start: 0, type: "intro" },
    { name: "Build", start: 16, type: "build" },
    { name: "Drop", start: 24, type: "drop", grooves: ["A", "A"] },
    { name: "Switch Up", start: 40, type: "drop", grooves: ["B", "B"] },
    { name: "Breakdown", start: 56, type: "breakdown" },
    { name: "Build", start: 72, type: "build" },
    { name: "Drop 2", start: 80, type: "drop", grooves: ["C", "C"] },
    { name: "Switch Up 2", start: 96, type: "drop", grooves: ["D", "D"] },
    { name: "Bridge", start: 112, type: "bridge" },
    { name: "Final Build", start: 128, type: "build", big: true },
    { name: "Final Drop", start: 136, type: "drop", grooves: ["A", "C", "D"], lead: true },
    { name: "Outro", start: 160, type: "outro" },
  ],
};

// ── Harmony: Gm → Eb → Bb → F, two bars each ─────────────────
const CHORDS = [
  { pad: ["G3", "Bb3", "D4", "A4"], arp: ["G4", "Bb4", "D5", "A5"], root: "G1" },
  { pad: ["Eb3", "G3", "Bb3", "D4"], arp: ["Eb4", "G4", "Bb4", "D5"], root: "Eb1" },
  { pad: ["F3", "Bb3", "D4", "F4"], arp: ["F4", "Bb4", "D5", "F5"], root: "Bb1" },
  { pad: ["F3", "A3", "C4", "G4"], arp: ["F4", "A4", "C5", "G5"], root: "F1" },
];
const chordAt = (bar) => CHORDS[Math.floor(bar / 2) % CHORDS.length];

// Which chord note the arpeggio plays on each 16th (null = rest)
const ARP = [0, 2, 1, 3, null, 2, 3, 1, 0, null, 2, null, 3, 2, 1, null];

// The lead melody, one line per bar over the 8-bar chord cycle.
// One note per 16th: "-" holds, "." is silence.
const MELODY = [
  "D5  -  -  Bb4 -  -  D5  -  G5  -  -  -  F5  -  D5  -",
  "Bb4 -  -  -   -  -  -   -  .   .  A4 -  Bb4 -  C5  -",
  "D5  -  -  Bb4 -  -  G4  -  Eb5 -  -  -  D5  -  C5  -",
  "Bb4 -  -  -   -  -  -   -  .   .  .  .  G4  -  Bb4 -",
  "F5  -  -  D5  -  -  Bb4 -  F5  -  -  -  G5  -  F5  -",
  "D5  -  -  -   -  -  -   -  .   .  C5 -  D5  -  F5  -",
  "A5  -  -  G5  -  -  F5  -  C5  -  -  -  D5  -  A4  -",
  "C5  -  -  -   -  -  .   .  A4  -  -  -  C5  -  -   -",
];

// ── Drop grooves ─────────────────────────────────────────────
// Bass grid, one character per 16th note (spaces are just for reading):
//   h q e t s  start a note that wobbles every half / quarter / eighth /
//              eighth-triplet / sixteenth note
//   o          start a note with the filter held open (no wobble)
//   CAPITALS   the same, an octave higher
//   -          keep holding the note          .  silence
//
// Growl grid (a second, talking bass that answers the wobbles):
//   g  growl     G  growl an octave up     x  glitch stutter
//
// roots: the bass note for each bar of a 4-bar phrase.
// open: how bright the wobble gets (filter cutoff in Hz).
const GROOVES = {
  // The main drop: wobbles with growl answers
  A: {
    roots: ["G1", "G1", "Eb1", "F1"],
    open: 2600,
    bass: [
      "e--- ---. t--- -...",
      "q--- ---- s--- e---",
      "e--- --.. t--- --..",
      "s--- t--- E--- ....",
      "e--- ---. t--- -...",
      "q--- ---- S--- e---",
      "e--- --.. q--- ----",
      "s-s- t--- .... ....",
    ],
    growl: [
      ".... .... .... ....",
      ".... .... .... ....",
      ".... ..g. .... ..g-",
      ".... .... .... g-G-",
      ".... .... .... ....",
      ".... .... .... ....",
      ".... ..g. .... ....",
      ".... .... xxxx xxxx",
    ],
    kick: ["x... .... ..x. ....", "x... ..x. .... ...."],
    snare: [".... .... x... ....", ".... .... x... ..o."],
    hats: ["x.x. x.x. x.x. x.x.", "x.x. x.xx x.x. xxxx"],
  },

  // Switch up: the growl leads, the wobble answers, the roots walk down
  B: {
    roots: ["G1", "F1", "Eb1", "D1"],
    open: 2400,
    bass: [
      "t--- --.. .... ....",
      "o-.. o-.. t--- ----",
      "t--- --.. .... ....",
      "O-.. o-.. s--- ----",
      "t--- --.. .... ....",
      "o-.. o-.. t--- ----",
      "h--- ---- ---- ----",
      "s--- s--- .... ....",
    ],
    growl: [
      ".... .... g--. G-..",
      ".... .... .... ....",
      ".... .... G--. g-g.",
      ".... .... .... ....",
      ".... .... g--. G-..",
      ".... .... .... ....",
      ".... .... .... ....",
      ".... .... xxxx xxxx",
    ],
    kick: ["x... .... .... ....", "x... ..x. ..x. ...."],
    snare: [".... .... x... ....", ".... .... x... .o.o"],
    hats: ["x.xx x.x. x.xx x.x.", "x.xx x.x. x.xx xxxx"],
  },

  // Drop 2: like A but busier and brighter
  C: {
    roots: ["G1", "G1", "Eb1", "F1"],
    open: 3400,
    bass: [
      "s--- ---. T--- -...",
      "e--- s--- t--- s---",
      "S--- --.. t--- E-..",
      "s--- t--- o--- ....",
      "t--- ---. S--- e...",
      "q--- s--- T--- e---",
      "e--. s--. t--. Q---",
      "S-s- T-t- .... ....",
    ],
    growl: [
      ".... .... .... ..g.",
      ".... .... .... ....",
      ".... ..G. .... ..g-",
      ".... .... .... gGgG",
      ".... .... .... ..G.",
      ".... .... .... ....",
      ".... .... .... ....",
      ".... .... xxxx xxxx",
    ],
    kick: ["x... ..x. ..x. ....", "x... .... ..x. .x.."],
    snare: [".... .... x... ....", ".... .... x... o.o."],
    hats: ["xoxo xoxo xoxo xoxo", "xoxo xoxx xoxo xxxx"],
  },

  // Switch up 2: the fastest, most relentless groove
  D: {
    roots: ["G1", "G1", "Bb1", "F1"],
    open: 3400,
    bass: [
      "s--- s--- t--- t---",
      "S--- ..s- t--- E---",
      "s--- s--- t--- t---",
      "S-S- s-s- o--- ....",
      "s--- s--- t--- t---",
      "S--- ..s- t--- E---",
      "t-t- t-t- s--- s---",
      "S-S- S-S- s-s- s-s-",
    ],
    growl: [
      ".... .... .... ....",
      ".... .... .... ..G-",
      ".... .... .... ....",
      ".... .... .... gGgG",
      ".... .... .... ....",
      ".... .... .... ..G-",
      ".... .... .... ....",
      ".... .... .... ....",
    ],
    kick: ["x... ..x. ..x. ....", "x..x ..x. ..x. .x.."],
    snare: [".... .... x... ....", ".... .... x... x.xx"],
    hats: ["xoxo xoxo xoxo xoxo", "xoxx xoxo xoxx xxxx"],
  },
};

const WOBBLE_RATES = { h: "2n", q: "4n", e: "8n", t: "8t", s: "16n" };

// Rhythm that chops the pad in the bridge (x = open, o = half, . = shut)
const PAD_GATE = "x.xx .x.x x.xx .xo.";

// ── Automation ───────────────────────────────────────────────
// [bar, value] points; the conductor reads these on every 16th note.
// Repeating a bar makes an instant jump.

// Pad brightness: opens through each build, dark again after each drop
const PAD_CUTOFF = automation(
  [
    [0, 350], [16, 1600], [24, 7000],
    [55, 900], [64, 2400], [72, 2400], [80, 7000],
    [111, 700], [120, 1800], [128, 1800], [136, 7000],
    [160, 2600], [176, 500],
  ],
  { exponential: true },
);

// Drums and bass: muffled ("underwater") in the quiet parts, rising back
// to full brightness by each drop, and sinking again in the outro
const BEAT_CUTOFF = automation(
  [
    [0, 2500], [16, 8000], [24, 18000],
    [56, 18000], [56, 600], [64, 600], [72, 5000], [80, 18000],
    [112, 18000], [112, 500], [116, 500], [128, 5000], [136, 18000],
    [160, 18000], [168, 350],
  ],
  { exponential: true },
);

// Thins the whole mix out during builds, so the drop hits harder
const MIX_HIGHPASS = automation(
  [
    [16, 20], [23.75, 280], [24, 20],
    [72, 20], [79.75, 280], [80, 20],
    [128, 20], [135.75, 320], [136, 20],
  ],
  { exponential: true },
);

const ARP_LEVEL = automation([
  [8, 0], [12, 0.6], [16, 0.7], [20, 0.5], [22, 0],
  [56, 0], [56, 0.8], [72, 0.8], [74, 0],
  [120, 0], [124, 0.6], [128, 0.6], [131, 0],
  [136, 0], [136, 0.3], [160, 0.3], [161, 0.8], [174, 0],
]);

const FADE_OUT = automation([[168, 1], [176, 0.02]], { exponential: true });

const transpose = (note, semitones) => Tone.Frequency(note).transpose(semitones).toFrequency();
const pick = (patterns, bar) => patterns[bar % patterns.length];

export function createSong() {
  const { add, dispose } = collector();

  // ── Mixing ──────────────────────────────────────────────────
  //   drums ─→ drumFilter ─┐
  //   bass ─→ bassBus ─→ bassFilter ─┤
  //   pad, arp, lead, effects ───────┴→ out ─→ mixHighpass ─→ speakers
  // bassBus ducks on every kick and snare so they punch through.
  const mixHighpass = add(new Tone.Filter(20, "highpass").toDestination());
  const out = add(new Tone.Gain(1).connect(mixHighpass));
  const reverb = add(new Tone.Reverb({ decay: 6, preDelay: 0.03 }).connect(out));
  const send = (amount) => add(new Tone.Gain(amount).connect(reverb));

  const drumFilter = add(new Tone.Filter({ type: "lowpass", frequency: 18000, rolloff: -24 }).connect(out));
  const bassFilter = add(new Tone.Filter({ type: "lowpass", frequency: 18000, rolloff: -24 }).connect(out));
  const bassBus = add(new Tone.Gain(1).connect(bassFilter));

  // Smooth sidechain: dips just before the hit and eases back.
  function duck(time, depth = 0.45, recover = 0.22) {
    const g = bassBus.gain;
    g.cancelAndHoldAtTime(Math.max(0, time - 0.012));
    g.linearRampToValueAtTime(depth, time);
    g.linearRampToValueAtTime(depth, time + 0.03);
    g.linearRampToValueAtTime(1, time + recover);
  }

  // ── Drums ───────────────────────────────────────────────────
  const kickSynth = add(
    new Tone.MembraneSynth({
      pitchDecay: 0.06,
      octaves: 6,
      envelope: { attack: 0.001, decay: 0.45, sustain: 0, release: 0.1 },
      volume: -6,
    }).connect(drumFilter),
  );

  const snareTone = add(new Tone.Filter(9000, "lowpass"));
  const snareNoise = add(
    new Tone.NoiseSynth({
      noise: { type: "white" },
      envelope: { attack: 0.001, decay: 0.2, sustain: 0 },
      volume: -14,
    }),
  );
  snareNoise.chain(add(new Tone.Filter(350, "highpass")), snareTone, drumFilter);
  snareTone.connect(send(0.3));
  const snareBody = add(
    new Tone.MembraneSynth({
      pitchDecay: 0.02,
      octaves: 2,
      envelope: { attack: 0.001, decay: 0.14, sustain: 0 },
      volume: -15,
    }).connect(drumFilter),
  );

  const hatSynth = add(
    new Tone.NoiseSynth({
      noise: { type: "white" },
      envelope: { attack: 0.001, decay: 0.035, sustain: 0 },
      volume: -25,
    }),
  );
  hatSynth.chain(add(new Tone.Filter(7500, "highpass")), drumFilter);

  const kick = (time, velocity = 1) => {
    kickSynth.triggerAttackRelease("G1", "8n", time, velocity);
    duck(time);
  };
  const snare = (time, velocity = 1, pitch = "D3") => {
    snareNoise.triggerAttackRelease("16n", time, velocity);
    snareBody.triggerAttackRelease(pitch, "16n", time, velocity);
    duck(time, 0.65, 0.15);
  };
  const hat = (time, velocity = 1) => hatSynth.triggerAttackRelease("32n", time, velocity);

  function drums(time, step, groove, bar) {
    const k = hit(pick(groove.kick, bar), step);
    const s = hit(pick(groove.snare, bar), step);
    const h = hit(pick(groove.hats, bar), step);
    if (k) kick(time, k);
    if (s) snare(time, s);
    if (h) hat(time, h * 0.8);
  }

  // ── Sub bass: a pure sine you feel more than hear ───────────
  const sub = add(
    new Tone.Synth({
      oscillator: { type: "sine" },
      envelope: { attack: 0.02, decay: 0.1, sustain: 1, release: 0.15 },
      volume: -13,
    }).connect(bassBus),
  );

  // ── Wobble bass: detuned saws through a filter that opens and
  //    closes in time with the beat, then gentle drive ──────────
  const wobbleFilter = add(new Tone.Filter({ type: "lowpass", frequency: 150, rolloff: -24, Q: 2.5 }));
  const wobbleDrive = add(new Tone.Distortion({ distortion: 0.3, oversample: "4x" }));
  const wobbleTone = add(new Tone.Filter({ type: "lowpass", frequency: 5000, rolloff: -12 })); // no fizz
  const wobble = add(
    new Tone.Synth({
      oscillator: { type: "fatsawtooth", count: 3, spread: 25 },
      envelope: { attack: 0.01, decay: 0.01, sustain: 1, release: 0.08 },
      volume: -17,
    }),
  );
  wobble.chain(wobbleFilter, wobbleDrive, wobbleTone, add(new Tone.Filter(90, "highpass")), bassBus);

  function resetPitch(time) {
    for (const synth of [wobble, sub]) {
      synth.detune.cancelAndHoldAtTime(time);
      synth.detune.setValueAtTime(0, time);
    }
  }

  // Each wobble: the filter glides open, then slowly closes again.
  // Every move is a ramp, never a jump, so there are no clicks.
  function wobbleShape(time, length, rate, open, closed = 140) {
    const f = wobbleFilter.frequency;
    const period = Tone.Time(rate).toSeconds();
    const end = time + length;
    f.cancelAndHoldAtTime(time);
    f.exponentialRampToValueAtTime(closed, time + 0.008);
    for (let t = time; t < end - 0.02; t += period) {
      f.exponentialRampToValueAtTime(open, Math.min(t + period * 0.35, end));
      f.exponentialRampToValueAtTime(closed, Math.min(t + period, end));
    }
  }

  function bassNote(symbol, root, time, length, open = 2600) {
    const high = symbol !== symbol.toLowerCase();
    const rate = WOBBLE_RATES[symbol.toLowerCase()];
    resetPitch(time);
    if (rate) {
      wobbleShape(time, length, rate, open);
    } else {
      wobbleFilter.frequency.cancelAndHoldAtTime(time);
      wobbleFilter.frequency.exponentialRampToValueAtTime(open * 0.8, time + 0.01);
    }
    wobble.triggerAttackRelease(transpose(root, high ? 24 : 12), length, time);
    sub.triggerAttackRelease(root, length, time);
  }

  function subNote(note, time, length, velocity = 1) {
    resetPitch(time);
    sub.triggerAttackRelease(note, length, time, velocity);
  }

  // The classic "tape stop": everything slows down and sinks two octaves.
  function tapeStop(root, time) {
    const length = steps(12);
    resetPitch(time);
    const f = wobbleFilter.frequency;
    f.cancelAndHoldAtTime(time);
    f.exponentialRampToValueAtTime(2400, time + 0.01);
    f.exponentialRampToValueAtTime(200, time + length);
    for (const synth of [wobble, sub]) synth.detune.linearRampToValueAtTime(-2400, time + length);
    wobble.triggerAttackRelease(transpose(root, 12), length, time);
    sub.triggerAttackRelease(root, length, time);
  }

  // ── Growl: FM bass through a resonant filter that sweeps up and
  //    down, so it sounds like it's saying "yoi" ─────────────────
  const growlDrive = add(new Tone.Distortion({ distortion: 0.35, oversample: "4x" }));
  const growlFilter = add(new Tone.Filter({ type: "lowpass", frequency: 400, rolloff: -12, Q: 6 }));
  const growl = add(
    new Tone.FMSynth({
      harmonicity: 1,
      modulationIndex: 3,
      oscillator: { type: "triangle" },
      modulation: { type: "sine" },
      envelope: { attack: 0.006, decay: 0.1, sustain: 0.9, release: 0.04 },
      modulationEnvelope: { attack: 0.01, decay: 0.2, sustain: 1, release: 0.04 },
      volume: -10,
    }),
  );
  growl.chain(
    growlDrive,
    growlFilter,
    add(new Tone.Filter({ type: "lowpass", frequency: 4000, rolloff: -12 })),
    add(new Tone.Filter(120, "highpass")),
    bassBus,
  );

  function growlNote(note, time, length) {
    const m = growl.modulationIndex;
    m.cancelAndHoldAtTime(time);
    m.linearRampToValueAtTime(2, time + 0.005);
    m.linearRampToValueAtTime(10, time + length * 0.5);
    m.linearRampToValueAtTime(3, time + length);
    const f = growlFilter.frequency;
    f.cancelAndHoldAtTime(time);
    f.exponentialRampToValueAtTime(350, time + 0.005);
    f.exponentialRampToValueAtTime(2200, time + length * 0.5);
    f.exponentialRampToValueAtTime(500, time + length);
    growl.triggerAttackRelease(note, length, time);
  }

  // Two quick hits per 16th, each a little lower: a glitchy "drrrrt".
  function stutter(root, time, step) {
    const half = steps(0.5);
    growl.modulationIndex.cancelAndHoldAtTime(time);
    growl.modulationIndex.linearRampToValueAtTime(6, time + 0.004);
    for (let i = 0; i < 2; i++) {
      const n = (step % 8) * 2 + i;
      const t = time + i * half;
      growlFilter.frequency.cancelAndHoldAtTime(t);
      growlFilter.frequency.exponentialRampToValueAtTime(2400 - n * 100, t + 0.004);
      growl.triggerAttackRelease(transpose(root, 24 - n), half * 0.7, t);
    }
  }

  // ── Pad, arpeggio and lead ──────────────────────────────────
  const padGate = add(new Tone.Gain(1));
  const padFilter = add(new Tone.Filter({ type: "lowpass", frequency: 350, rolloff: -24 }));
  const pad = add(
    new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: "fatsawtooth", count: 3, spread: 40 },
      envelope: { attack: 1.2, decay: 0.5, sustain: 0.7, release: 2.5 },
      volume: -24,
    }),
  );
  pad.chain(padGate, padFilter, out);
  padFilter.connect(send(0.6));

  function padChord(time, bar, chord = chordAt(bar)) {
    if (bar % 2 === 0) pad.triggerAttackRelease(chord.pad, steps(30), time, 0.7);
  }

  const arpGain = add(new Tone.Gain(0));
  const arpDelay = add(new Tone.FeedbackDelay({ delayTime: "8n.", feedback: 0.4, wet: 0.35 }));
  const arpSynth = add(
    new Tone.Synth({
      oscillator: { type: "fmsine", harmonicity: 3, modulationIndex: 2 },
      envelope: { attack: 0.002, decay: 0.18, sustain: 0, release: 0.2 },
      volume: -16,
    }),
  );
  arpSynth.chain(arpGain, arpDelay, out);
  arpDelay.connect(send(0.4));

  function arp(time, bar, step) {
    const i = ARP[step];
    if (i === null || ARP_LEVEL(bar + step / 16) < 0.01) return;
    arpSynth.triggerAttackRelease(chordAt(bar).arp[i], "16n", time, 0.6 + Math.random() * 0.4);
  }

  const leadFilter = add(new Tone.Filter({ type: "lowpass", frequency: 2000, rolloff: -12 }));
  const leadDelay = add(new Tone.FeedbackDelay({ delayTime: "8n.", feedback: 0.3, wet: 0.25 }));
  const lead = add(
    new Tone.Synth({
      oscillator: { type: "fatsawtooth", count: 3, spread: 15 },
      envelope: { attack: 0.03, decay: 0.3, sustain: 0.6, release: 0.35 },
      portamento: 0.03,
      volume: -22,
    }),
  );
  lead.chain(leadFilter, add(new Tone.Vibrato({ frequency: 5, depth: 0.06 })), leadDelay, out);
  leadDelay.connect(send(0.45));

  function melody(time, bar, step, level = 1, octave = 0) {
    const n = lineAt(MELODY[bar % MELODY.length], step);
    if (n) lead.triggerAttackRelease(transpose(n.note, octave), steps(n.length) * 0.95, time, level);
  }

  // ── Transition effects ──────────────────────────────────────
  // Riser: noise that sweeps up through a build
  const riserFilter = add(new Tone.Filter({ type: "bandpass", frequency: 300, Q: 2 }));
  const riser = add(
    new Tone.NoiseSynth({
      noise: { type: "white" },
      envelope: { attack: 0.5, decay: 0.1, sustain: 1, release: 0.05 },
      volume: -40,
    }),
  );
  riser.chain(riserFilter, out);
  riserFilter.connect(send(0.5));

  // Siren: a saw that slides up two octaves at the end of a build
  const sirenFilter = add(new Tone.Filter(2500, "lowpass"));
  const siren = add(
    new Tone.Synth({
      oscillator: { type: "sawtooth" },
      envelope: { attack: 0.8, decay: 0, sustain: 1, release: 0.05 },
      volume: -30,
    }),
  );
  siren.chain(sirenFilter, out);
  sirenFilter.connect(send(0.5));

  // Swell: a reversed-cymbal whoosh that leads into the next section
  const swellFilter = add(new Tone.Filter(400, "highpass"));
  const swellNoise = add(
    new Tone.NoiseSynth({
      noise: { type: "white" },
      envelope: { attack: 1, attackCurve: "exponential", decay: 0.01, sustain: 1, release: 0.03 },
      volume: -26,
    }),
  );
  swellNoise.chain(swellFilter, out);
  swellFilter.connect(send(0.4));

  function swell(time, length) {
    swellNoise.envelope.attack = length;
    swellFilter.frequency.cancelAndHoldAtTime(time);
    swellFilter.frequency.setValueAtTime(400, time);
    swellFilter.frequency.exponentialRampToValueAtTime(6000, time + length);
    swellNoise.triggerAttackRelease(length, time);
  }

  // Impact: the boom and crash on the first beat of a drop
  const boom = add(
    new Tone.MembraneSynth({
      pitchDecay: 0.5,
      octaves: 5,
      envelope: { attack: 0.001, decay: 2.5, sustain: 0, release: 0.5 },
      volume: -9,
    }).connect(out),
  );
  const crashTone = add(new Tone.Filter(10000, "lowpass"));
  const crash = add(
    new Tone.NoiseSynth({
      noise: { type: "white" },
      envelope: { attack: 0.001, decay: 2.2, sustain: 0 },
      volume: -25,
    }),
  );
  crash.chain(add(new Tone.Filter(2500, "highpass")), crashTone, out);
  crashTone.connect(send(0.7));

  // Downlifter: noise sweeping down over two bars after a drop ends
  const downFilter = add(new Tone.Filter({ type: "bandpass", frequency: 6000, Q: 1.5 }));
  const downlifter = add(
    new Tone.NoiseSynth({
      noise: { type: "pink" },
      envelope: { attack: 0.01, decay: 3.4, sustain: 0 },
      volume: -24,
    }),
  );
  downlifter.chain(downFilter, out);
  downFilter.connect(send(0.6));

  const impact = (time) => {
    boom.triggerAttackRelease("G0", "2n", time);
    crash.triggerAttackRelease("1m", time);
  };

  // After a drop: a soft crash and a long downward sweep to fill the space.
  function wash(time) {
    crash.triggerAttackRelease("1m", time, 0.6);
    downFilter.frequency.cancelAndHoldAtTime(time);
    downFilter.frequency.setValueAtTime(6000, time);
    downFilter.frequency.exponentialRampToValueAtTime(200, time + steps(32));
    downlifter.triggerAttackRelease(steps(32), time);
  }

  // ── Sections ────────────────────────────────────────────────
  // Each gets { time, bar, step, section, progress }: section.bar counts
  // from the start of the section, progress goes 0 → 1 across it.
  let riserOn = false;
  let prerolled = false; // the pad was started early by the drop before

  const isLastBar = (section) => section.bar === section.bars - 1;

  // The first chord of a quiet section, unless the drop before already started it.
  function openingChord(time, bar, section) {
    if (section.bar === 0) {
      wash(time);
      if (!prerolled) padChord(time, bar);
      prerolled = false;
    } else {
      padChord(time, bar);
    }
  }

  function intro({ time, bar, step, section }) {
    if (step === 0) padChord(time, bar);
    if (section.bar >= 4 && step === 0 && bar % 4 === 0) subNote(chordAt(bar).root, time, steps(60), 0.6);
    arp(time, bar, step);
    if (section.bar >= 12 && step % 4 === 2) hat(time, 0.45);
    // A soft, muffled heartbeat that hints at the build coming
    if (section.bar >= 12 && (step === 0 || step === 10)) kick(time, step === 0 ? 0.55 : 0.35);
    if (isLastBar(section) && step === 0) swell(time, steps(16));
  }

  function build({ time, bar, step, section, progress }) {
    // Silence on the last beat: the breath before the drop.
    if (isLastBar(section) && step >= 12) {
      if (step === 12) {
        riser.triggerRelease(time);
        siren.triggerRelease(time);
        pad.releaseAll(time);
        riserOn = false;
      }
      return;
    }

    if (step === 0) padChord(time, bar);
    arp(time, bar, step);

    // Noise riser sweeps up and gets louder.
    if (!riserOn) {
      riser.triggerAttack(time);
      riserOn = true;
    }
    riserFilter.frequency.rampTo(300 * 2 ** (progress * 5), steps(1), time);
    riser.volume.rampTo(-40 + progress * 26, steps(1), time);

    // A siren slides up over the last bars (twice as long in the big build).
    const sirenBars = section.big ? 4 : 2;
    if (section.bar === section.bars - sirenBars && step === 0) {
      siren.triggerAttack("G3", time);
      siren.frequency.exponentialRampToValueAtTime(transpose("G3", 24), time + steps(sirenBars * 16 - 4));
    }

    // Snare roll that speeds up every two bars.
    const roll = section.big ? [4, 2, 2, 1] : [8, 4, 2, 1]; // a hit every n 16ths
    const every = roll[Math.floor(section.bar / 2)];
    const offset = every === 8 ? 4 : 0;
    if ((step - offset) % every === 0) {
      const pitch = transpose("D3", Math.round(progress * 12));
      const velocity = 0.3 + progress * 0.6;
      snare(time, velocity, pitch);
      const doubled = section.bar >= section.bars - (section.big ? 2 : 1);
      if (doubled) snare(time + steps(0.5), velocity, pitch);
    }

    // Kick on every beat, getting stronger, then out for the last two bars.
    // It comes after the snare, so its deeper duck wins.
    if (section.bar < section.bars - 2 && step % 4 === 0) kick(time, 0.6 + progress * 0.4);
    if (section.bar < 4 && step % 2 === 0) hat(time, 0.5);
  }

  function drop({ time, bar, step, section }) {
    const name = section.grooves[Math.floor(section.bar / 8) % section.grooves.length];
    const groove = GROOVES[name];
    const phraseBar = section.bar % 8;
    // With the lead on top, the bass follows the chords the arp and melody play
    const root = section.lead ? chordAt(bar).root : groove.roots[section.bar % 4];

    // How this drop ends: a fill into another drop or the outro,
    // or a tape stop into a quiet section.
    const next = info.sections[section.index + 1];
    const ending = isLastBar(section) ? (next.type === "drop" || next.type === "outro" ? "fill" : "tapestop") : null;
    const filling = ending === "fill" && step >= 8;

    if (section.bar === 0 && step === 0) {
      const previous = info.sections[section.index - 1];
      if (previous.type === "build") impact(time);
      else crash.triggerAttackRelease("1m", time);
    }

    // Drums
    if (filling) {
      if (step % 2 === 0 || step >= 12) snare(time, 0.4 + (step - 8) * 0.07);
      if (step === 8) kick(time); // after the snare, so its deeper duck wins
    } else if (!(ending === "tapestop" && step >= 12)) {
      drums(time, step, groove, section.bar);
    }

    if (ending === "tapestop") {
      if (step === 0) tapeStop(root, time);
      // Start the next section's pad now, so it swells in under the tape stop,
      // and whoosh up into the next section so there's no dead air.
      if (step === 4) {
        pad.triggerAttackRelease(chordAt(next.start).pad, steps(12 + 30), time, 0.7);
        prerolled = true;
      }
      if (step === 8) swell(time, steps(8));
      return;
    }

    // Bass
    const b = noteAt(groove.bass[phraseBar], step);
    if (b && !filling) {
      // Into a fill, the bass lets go just before the fill's kick, so the two don't pile up
      const length = ending === "fill" ? Math.min(b.length, 7.5 - step) : b.length;
      bassNote(b.symbol, root, time, steps(length), groove.open);
    }
    const g = filling ? { symbol: "x" } : noteAt(groove.growl[phraseBar], step);
    if (g?.symbol === "x") stutter(root, time, step);
    else if (g) growlNote(transpose(root, g.symbol === "G" ? 24 : 12), time, steps(g.length));

    // Melody and shimmer on top (final drop)
    if (section.lead) melody(time, bar, step);
    arp(time, bar, step);
  }

  function breakdown({ time, bar, step, section }) {
    if (step === 0) {
      openingChord(time, bar, section);
      if (bar % 2 === 0) subNote(chordAt(bar).root, time, steps(30), 0.6);
    }
    arp(time, bar, step);
    if (section.bar >= 8) {
      // Second half: the melody, and half-time drums coming up from underwater
      melody(time, bar, step, 0.8);
      if (hit("x... .... .... ..x.", step)) kick(time, 0.7);
      if (step === 8) snare(time, 0.5);
      if (step % 2 === 0) hat(time, step % 4 === 0 ? 0.5 : 0.3);
    }
    if (isLastBar(section) && step === 0) swell(time, steps(16));
  }

  function bridge({ time, bar, step, section }) {
    if (step === 0) {
      openingChord(time, bar, section);
      if (bar % 2 === 0) subNote(chordAt(bar).root, time, steps(30), 0.5);
    }
    if (section.bar < 8) melody(time, bar, step, 0.6, -12); // the melody, an octave down
    arp(time, bar, step);
    if (section.bar >= 4) {
      if (hit("x... ..x. .... ....", step)) kick(time, 0.6);
      if (step === 8) snare(time, 0.45);
      if (section.bar >= 8 && step % 2 === 0) hat(time, 0.35);
    }
    if (isLastBar(section) && step === 0) swell(time, steps(16));
  }

  function outro({ time, bar, step, section }) {
    // Settle on G minor for the last two bars.
    const chord = section.bar >= section.bars - 2 ? CHORDS[0] : chordAt(bar);
    if (step === 0) {
      if (section.bar === 0) crash.triggerAttackRelease("1m", time, 0.7);
      padChord(time, bar, chord);
    }
    if (section.bar < 8) {
      // The beat keeps going as it sinks underwater (see BEAT_CUTOFF)
      drums(time, step, GROOVES.A, section.bar);
      if (step === 0 && bar % 2 === 0) bassNote("h", chord.root, time, steps(30));
      melody(time, bar, step, 0.7);
    } else if (step === 0 && bar % 2 === 0) {
      subNote(chord.root, time, steps(30), 0.5);
    }
    arp(time, bar, step);
  }

  const PLAY = { intro, build, drop, breakdown, bridge, outro };

  // ── The conductor: runs on every 16th note ──────────────────
  add(
    everyStep(({ time, bar, step }) => {
      if (bar >= info.length) return;
      const section = sectionAt(info, bar);
      const position = bar + step / 16;
      const progress = (section.bar * 16 + step) / (section.bars * 16);

      // Follow the automation lanes.
      const glide = steps(1);
      const beatCutoff = BEAT_CUTOFF(position);
      padFilter.frequency.rampTo(PAD_CUTOFF(position), glide, time);
      drumFilter.frequency.rampTo(beatCutoff, glide, time);
      bassFilter.frequency.rampTo(beatCutoff, glide, time);
      snareTone.frequency.rampTo(Math.min(9000, beatCutoff), glide, time);
      mixHighpass.frequency.rampTo(MIX_HIGHPASS(position), glide, time);
      arpGain.gain.rampTo(ARP_LEVEL(position), glide, time);
      out.gain.rampTo(FADE_OUT(position), glide, time);

      // Chop the pad in the middle of the bridge.
      const gated = section.type === "bridge" && section.bar >= 4 && section.bar < 14;
      padGate.gain.rampTo(gated ? hit(PAD_GATE, step) || 0.12 : 1, 0.008, time);

      // The lead is brighter in the drops.
      if (step === 0) leadFilter.frequency.rampTo(section.type === "drop" ? 4200 : 2000, 0.3, time);

      PLAY[section.type]({ time, bar, step, section, progress });
    }),
  );

  return dispose;
}
