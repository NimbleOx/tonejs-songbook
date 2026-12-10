// ─────────────────────────────────────────────────────────────
//  Acid Cathedral: acid techno in A minor, with Phrygian B flats.
//
//  A warehouse rave in a vast stone hall. A pounding kick with a
//  rumbling, lowpassed reverb tail; a squelching 303-style acid line
//  whose filter creeps open over minutes; and, when the beat drops
//  out, a choir of detuned saws singing through vowel filters.
//
//  Form (bars):
//     0  Intro      kick (muffled, opening up) and hats; the rumble joins
//    16  Acid       the acid line enters with its filter almost shut
//    32  Groove     rim and claps get busier, the riff starts to move
//    48  Rise       snare roll, riser, the mix thins, the acid climbs
//    56  Peak 1     everything; the ride joins at bar 64
//    80  Breakdown  no drums: the choir and the acid alone in the hall
//   104  Build      the kick comes back from underwater under the choir
//   112  Peak 2     acid wide open, ride, shaker, congas, a 4-bar pocket
//   144  Break 2    a shorter breakdown that builds straight back up
//   156  Final      everything, with the choir singing on top
//   180  Outro      strips back to kick and hats, then one last hit
//
//  Like Gravity Well, one conductor function runs on every 16th note
//  (at the bottom) and works everything out from the bar and step, so
//  you can jump anywhere. The slow changes (the acid opening up over
//  minutes) are automation lanes: see AUTOMATION below.
// ─────────────────────────────────────────────────────────────
import * as Tone from "tone";
import { automation, collector, everyStep, hit, noteAt, sectionAt, steps } from "../lib/music.js";

export const info = {
  title: "Acid Cathedral",
  description:
    "Acid techno in A minor with Phrygian touches: a rumbling kick, a squelching 303 line and a choir in a stone hall.",
  style: "Acid techno", // a short label for the song list
  bpm: 132,
  tags: ["dark", "dance", "hypnotic", "opus-5-5-extra"],
  length: 192, // bars, about 5:50
  // riff: which acid riff plays in each bar (see RIFFS), one character per bar, looping
  // key:  which note the riff is moved to in each bar (see KEYS)
  // chords: the choir's chords, two bars each
  sections: [
    { name: "Intro", start: 0, type: "intro" },
    { name: "Acid", start: 16, type: "groove", clapFrom: 8, rimFrom: 12, busyFrom: 16,
      riff: "1111 1112 1111 1112", key: "AAAA AAAA AAAA AABB" },
    { name: "Groove", start: 32, type: "groove", clapFrom: 0, rimFrom: 0, busyFrom: 8,
      riff: "1112 1112 2212 1222", key: "AAAA AADD AAAA CCBB" },
    { name: "Rise", start: 48, type: "build", riff: "1111 1111", key: "AAAA AAAA" },
    { name: "Peak 1", start: 56, type: "peak",
      riff: "1212 1212 2222 2223 1212 1213", key: "AAAA AADD AAAA AAGG AAAA BBAA" },
    { name: "Breakdown", start: 80, type: "breakdown",
      chords: "Am F Dm Bb Am F Dm Bb Am F Dm Bb",
      riff: "2222 2222 2222 2222 3333 3333", key: "AAAA AAAA AAFF DDBB AAFF DDBB" },
    { name: "Build", start: 104, type: "build", chords: "Am F Dm Bb",
      riff: "3333 3333", key: "AAFF DDBB" },
    { name: "Peak 2", start: 112, type: "peak", big: true, pocket: [16, 20],
      riff: "3333 3332 3131 3131 1111 3333 3232 3333",
      key: "AAAA AAGG AAAA CCDD AAAA AABB AAAA DDBB" },
    { name: "Break 2", start: 144, type: "breakdown", rise: 4, chords: "Am F Dm Bb Dm Bb",
      riff: "2222 3333 3333", key: "AAFF DDBB DDBB" },
    { name: "Final", start: 156, type: "peak", big: true, choir: true,
      chords: "Am F Dm Bb Am F Dm Bb Am F Bb Am",
      riff: "1111 1111 3333 3333 1213 1212", key: "AAAA AAAA AAFF DDBB AAFF BBAA" },
    { name: "Outro", start: 180, type: "outro", chords: "Am", riff: "1", key: "A" },
  ],
};

// ── The acid riffs ───────────────────────────────────────────
// One token per 16th note, 16 per bar:
//   A2     a note            A2!   an accent (louder, brighter, snappier)
//   A2~    slide: glide into this note from the one before, without
//          retriggering (the 303 "slide")
//   -      hold the note     .     rest
// All three share the pulsing A2, the octave jump and the Bb→A sigh.
const RIFFS = {
  // The main motif: an accent every three 16ths, rolling against the beat
  1: "A2! A2  A3  A2! | .   A2  C3! A2  | A2  A3!~ A2 .   | E3! A2  Bb2 A2~",
  // The answer: more space and long tied notes (good for breakdowns)
  2: "A2! -   A2  C3~ | -   .   A2  A3! | .   A2  E3~ D3  | C3! .   A2  G2~",
  // The frenzy: wide slides and accents everywhere, for the peaks
  3: "A2! A3~ A2  E3! | A2  A2  C4!~ A3 | A2! .   E3  A3!~ | A2  Bb2! A2~ A3",
};

// Transpositions, in semitones: the letter is the note the riff is played on.
// B is B flat, the dark Phrygian half step above A.
const KEYS = { A: 0, B: 1, C: 3, D: 5, F: -4, G: -2 };

// The last bar before a drop repeats the riff's first beat, climbing A, C, D,
// then breathes for a beat.
const ROLL_CLIMB = [0, 3, 5];

// How long a slide takes (seconds)
const SLIDE = 0.065;

// ── The choir ────────────────────────────────────────────────
// Am → F → Dm → Bb: the Bb (bII) falls back to Am by half steps in every
// voice, the Phrygian cadence. low: the choir's bass voice.
const CHORDS = {
  Am: { voices: ["A3", "E4", "A4", "C5"], low: "A1" },
  F: { voices: ["A3", "F4", "A4", "C5"], low: "F1" },
  Dm: { voices: ["A3", "F4", "A4", "D5"], low: "D2" },
  Bb: { voices: ["Bb3", "F4", "Bb4", "D5"], low: "Bb1" },
};

// Formant filters: three bandpasses at the resonances of a voice.
// The choir glides between "oo" and "ah" (see the VOWEL lane).
const VOWELS = { oo: [330, 820, 2400], ah: [760, 1180, 2650] };
const FORMANT_Q = [3, 4, 5];
const FORMANT_GAIN = [1, 0.7, 0.35];

// ── Drums ────────────────────────────────────────────────────
// x = hit, o = soft hit, . = rest; one character per 16th note.
const KICK = "x... x... x... x...";
const KICK_SKIP = "x... x... x... x.x."; // a little skip at the end of a phrase
const CLOSED = {
  off: "..x. ..x. ..x. ..x.", // offbeats only
  run: "xo.o xo.o xo.o xo.o", // 16ths around the open hat
  full: "xoxo xoxo xoxo xoxx", // every 16th (when there's no open hat)
};
const OPEN = "..x. ..x. ..x. ..x.";
const CLAP = ".... x... .... x...";
const CLAP_GHOST = ".... x... .... x..o";
const CLAP_FILL = ".... x... .... x.xx";
const RIDE = "x.o. x.o. x.o. x.o.";
const SHAKER = "ooxo ooxo ooxo ooxo";
const RIM = ["...x .... ..x. .x..", "...x ..x. ...x .x.x"];
// Congas: l / m / h = low, mid, high drum
const CONGA = [".... ...l ..h. ...m", "..m. ...l ..h. .m.l"];
const CONGA_FILL = ".... .... h.hm m.l.";
const CONGA_NOTES = { l: "E3", m: "A3", h: "C4" };

// ── Automation ───────────────────────────────────────────────
// [bar, value] points, read by the conductor on every 16th note.
// Repeating a bar makes an instant jump.

// The acid's resting cutoff (Hz): almost shut when it enters, creeping
// open over minutes, shut again in each breakdown, widest in the peaks.
const ACID_CUTOFF = automation(
  [
    [16, 150], [32, 220], [48, 320], [55.75, 900], [56, 450], [72, 700], [80, 800],
    [80, 260], [88, 300], [104, 650], [111.75, 1400], [112, 700], [128, 1000], [144, 1300],
    [144, 300], [152, 450], [155.75, 1200], [156, 800], [172, 1200], [180, 1400], [187, 140],
  ],
  { exponential: true },
);

// How far each note's filter envelope opens above that, in octaves
// (accents add another 0.8)
const ACID_ENV = automation([
  [16, 1.2], [32, 1.8], [48, 2.2], [55.75, 3.2], [56, 2.6], [80, 3.2],
  [80, 2.4], [104, 3.2], [111.75, 3.8], [112, 3.2], [144, 3.8],
  [144, 2.8], [156, 3.4], [180, 3.8], [187, 1.2],
]);

// How long the envelope takes to fall back (seconds): longer = more "squelch"
const ACID_DECAY = automation([
  [16, 0.1], [48, 0.16], [56, 0.18], [80, 0.22], [80, 0.3], [104, 0.35],
  [112, 0.24], [144, 0.34], [144, 0.4], [156, 0.3], [180, 0.35], [187, 0.12],
]);

// Resonance: the "scream". Kept at 10 or under, with a lowpass after it.
const ACID_Q = automation([
  [16, 4], [48, 6], [56, 7], [80, 8], [80, 8.5], [104, 9.5], [112, 9],
  [144, 9.5], [156, 9.5], [180, 9], [188, 5],
]);

// How hard the acid is pushed into its distortion
const ACID_DRIVE = automation([
  [16, 0.05], [48, 0.1], [56, 0.14], [80, 0.2], [80, 0.08], [104, 0.14],
  [112, 0.25], [144, 0.3], [144, 0.1], [156, 0.28], [180, 0.3], [188, 0.06],
]);

// A little quieter in the breakdowns, where it's alone with the choir
const ACID_LEVEL = automation([
  [16, 0.4], [18, 1], [80, 1], [80, 0.7], [104, 0.7], [106, 1],
  [144, 1], [144, 0.7], [152, 0.7], [154, 1], [184, 1], [188, 0],
]);

// Echo and hall sends: the acid gets lost in the cathedral in the breakdowns
const ACID_ECHO = automation([
  [16, 0.04], [48, 0.12], [56, 0.1], [80, 0.1], [80, 0.35], [104, 0.3], [112, 0.12],
  [144, 0.12], [144, 0.4], [156, 0.15], [180, 0.2], [188, 0.45],
]);
const ACID_HALL = automation([
  [16, 0.04], [56, 0.06], [80, 0.06], [80, 0.3], [104, 0.25], [112, 0.07],
  [144, 0.07], [144, 0.3], [156, 0.12], [180, 0.12], [188, 0.3],
]);

// The kick's rumble: joins in the intro, gone in the breakdowns and builds,
// back for the very last hit
const RUMBLE = automation([
  [0, 0], [8, 0], [12, 1], [48, 1], [52, 0.3], [56, 0.3], [56, 1], [80, 1],
  [80, 0], [112, 0], [112, 1], [144, 1], [144, 0], [156, 0], [156, 1],
  [184, 1], [188, 0.4], [191, 0.4], [191, 1],
]);

const CHOIR_LEVEL = automation([
  [80, 0.6], [84, 1], [110, 1], [112, 0], [144, 0.6], [146, 1], [156, 1],
  [156, 0.6], [180, 0.6], [182, 0.4],
]);

// 0 = "oo", 1 = "ah": the choir opens its mouth as the music lifts
const VOWEL = automation([
  [80, 0], [96, 0.5], [104, 0.7], [112, 1], [144, 0], [152, 0.6], [156, 0.8], [172, 1], [180, 0.6],
]);

// Drums muffled ("underwater") at the start, in the builds after a
// breakdown, and at the very end
const DRUM_CUTOFF = automation(
  [
    [0, 1000], [8, 18000], [104, 18000], [104, 600], [111.75, 14000], [112, 18000],
    [152, 18000], [152, 600], [155.75, 14000], [156, 18000], [188, 18000], [192, 3000],
  ],
  { exponential: true },
);

// Thins the whole mix out before each drop, so the drop hits harder
const MIX_HIGHPASS = automation(
  [
    [48, 20], [55.75, 260], [56, 20], [104, 20], [111.75, 260], [112, 20],
    [152, 20], [155.75, 240], [156, 20],
  ],
  { exponential: true },
);

const FADE_OUT = automation([[186, 1], [191, 0.55]], { exponential: true });

// Overall levels of the three big parts (the lanes above go 0 to 1)
const ACID_TRIM = 0.58;
const RUMBLE_TRIM = 0.7;
const CHOIR_TRIM = 0.85;

// ── Small helpers ────────────────────────────────────────────

// A repeatable "random" number from 0 to 1: the same bar and step always
// give the same value, so the song plays the same way every time.
function hash(bar, step, salt = 0) {
  let h = Math.imul(bar + 1, 73856093) ^ Math.imul(step + 1, 19349663) ^ Math.imul(salt + 1, 83492791);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// The character for bar i of a per-bar string like "AAFF DDBB" (it loops)
const cleaned = new Map();
function barChar(text, i) {
  if (!cleaned.has(text)) cleaned.set(text, text.replace(/[\s|]/g, ""));
  const s = cleaned.get(text);
  return s[i % s.length];
}

// The choir chord for this bar of a section (two bars each)
function chordFor(section) {
  const names = section.chords.trim().split(/\s+/);
  return CHORDS[names[Math.floor(section.bar / 2) % names.length]];
}

// Reads an acid riff. Returns what starts on this step:
//   { note, accent, slide: false, length }  a new note (length in 16ths,
//                                           including any slides and holds after it)
//   { note, accent, slide: true }           glide the sounding note to here
const riffs = new Map();
function acidAt(riff, step) {
  if (!riffs.has(riff)) {
    const events = [];
    let head = null; // the note that holds and slides extend
    riff
      .trim()
      .split(/[\s|]+/)
      .forEach((token, i) => {
        if (token === "-" && head) head.length++;
        else if (token === "." || token === "-") head = null;
        else {
          const note = token.replace(/[!~]/g, "");
          const accent = token.includes("!");
          if (token.includes("~") && head) {
            head.length++;
            events[i] = { note, accent, slide: true };
          } else {
            events[i] = head = { note, accent, slide: false, length: 1 };
          }
        }
      });
    riffs.set(riff, events);
  }
  return riffs.get(riff)[step];
}

const isLastBar = (section) => section.bar === section.bars - 1;

export function createSong() {
  const { add, dispose } = collector();

  // ── Mixing ──────────────────────────────────────────────────
  //   drums ─→ drumFilter ──────────────┐
  //   kick ─→ rumble reverb ─→ duck ────┤
  //   acid, choir bass ─→ pump ─────────┼→ out ─→ mixHighpass ─→ speakers
  //   choir, effects, hall, echo ───────┘
  // "pump" and the rumble dip on every kick (sidechain ducking).
  const mixHighpass = add(new Tone.Filter({ type: "highpass", frequency: 20, rolloff: -12 }).toDestination());
  const out = add(new Tone.Gain(1).connect(mixHighpass));

  // The cathedral: one long hall reverb that everything sends into
  const hall = add(new Tone.Reverb({ decay: 7.5, preDelay: 0.045, wet: 1 }));
  hall.chain(add(new Tone.Filter(180, "highpass")), add(new Tone.Filter(7000, "lowpass")), out);
  const toHall = (amount) => add(new Tone.Gain(amount).connect(hall));

  // A dotted-eighth echo for the acid and the rim
  const echo = add(new Tone.FeedbackDelay({ delayTime: "8n.", feedback: 0.38, wet: 1 }));
  const echoTone = add(new Tone.Filter(3200, "lowpass"));
  echo.chain(add(new Tone.Filter(250, "highpass")), echoTone, out);
  echoTone.connect(toHall(0.25));
  const toEcho = (amount) => add(new Tone.Gain(amount).connect(echo));

  const drumFilter = add(new Tone.Filter({ type: "lowpass", frequency: 18000, rolloff: -24 }).connect(out));
  const drums = add(new Tone.Gain(1).connect(drumFilter));
  const pump = add(new Tone.Gain(1).connect(out));

  // Tone throws an error if one synth is started twice at the same moment
  // (for example if two parts land on one step). oneAtATime() makes a drum
  // or noise synth ignore any hit less than 3 ms after its previous one.
  // timeArg: where the time is in triggerAttack's arguments (noise synths
  // have no note, so it's first; pitched synths take (note, time)).
  function oneAtATime(synth, timeArg = 1) {
    const attack = synth.triggerAttack.bind(synth);
    let last = -1;
    synth.triggerAttack = (...args) => {
      const time = args[timeArg];
      if (time - last < 0.003) return synth;
      last = time;
      return attack(...args);
    };
    return synth;
  }

  // ── Kick and rumble ─────────────────────────────────────────
  const kickSynth = oneAtATime(
    add(
      new Tone.MembraneSynth({
        pitchDecay: 0.045,
        octaves: 5.5,
        envelope: { attack: 0.001, decay: 0.42, sustain: 0, release: 0.05 },
        volume: -5,
      }).connect(drums),
    ),
  );

  // The rumble: the kick through its own short reverb, gently driven, then
  // lowpassed so only a low boom is left. It's ducked hard on every kick, so
  // it only swells up in the gaps between them.
  const rumbleVerb = add(new Tone.Reverb({ decay: 2.4, preDelay: 0.01, wet: 1 }));
  const rumbleDuck = add(new Tone.Gain(1));
  const rumbleLevel = add(new Tone.Gain(0));
  kickSynth.connect(rumbleVerb);
  rumbleVerb.chain(
    add(new Tone.Distortion({ distortion: 0.25, oversample: "4x" })),
    add(new Tone.Filter({ type: "lowpass", frequency: 150, rolloff: -24 })),
    add(new Tone.Filter({ type: "highpass", frequency: 32, rolloff: -12 })),
    rumbleDuck,
    rumbleLevel,
    out,
  );

  // Sidechain: the acid dips a little on each kick, the rumble all the way.
  function duck(time) {
    const start = Math.max(0, time - 0.008);
    const p = pump.gain;
    p.cancelAndHoldAtTime(start);
    p.linearRampToValueAtTime(0.55, time);
    p.linearRampToValueAtTime(0.55, time + 0.04);
    p.linearRampToValueAtTime(1, time + 0.2);
    const r = rumbleDuck.gain;
    r.cancelAndHoldAtTime(start);
    r.linearRampToValueAtTime(0, time);
    r.linearRampToValueAtTime(0, time + 0.07);
    r.linearRampToValueAtTime(1, time + 0.36);
  }

  const kick = (time, velocity = 1) => {
    kickSynth.triggerAttackRelease("A1", 0.25, time, velocity);
    duck(time);
  };

  // ── Hats, ride, shaker ──────────────────────────────────────
  // Filtered noise, never metallic synths (too harsh). noise() makes a
  // burst of white noise that dies away over `decay` seconds.
  const noise = (decay, volume, attack = 0.001) =>
    oneAtATime(
      add(new Tone.NoiseSynth({ noise: { type: "white" }, envelope: { attack, decay, sustain: 0 }, volume })),
      0,
    );

  const closedSynth = noise(0.03, -22);
  closedSynth.chain(add(new Tone.Filter(8200, "highpass")), drums);

  const openTone = add(new Tone.Filter(7200, "highpass"));
  const openSynth = noise(0.2, -25, 0.002);
  openSynth.chain(openTone, drums);
  openTone.connect(toHall(0.08));

  const rideTone = add(new Tone.Filter({ type: "bandpass", frequency: 7500, Q: 0.9 }));
  const rideSynth = noise(0.5, -28);
  rideSynth.chain(rideTone, drums);
  rideTone.connect(toHall(0.12));

  const shakerSynth = noise(0.045, -24, 0.005);
  shakerSynth.chain(add(new Tone.Filter({ type: "bandpass", frequency: 6500, Q: 1.3 })), drums);

  // A little random variation in loudness, so the hats feel played
  const human = (bar, step, salt) => 0.82 + 0.18 * hash(bar, step, salt);

  function hats(time, bar, step, closed, open = true) {
    const c = hit(closed, step);
    if (c) closedSynth.triggerAttack(time, c * 0.8 * human(bar, step, 1));
    if (open && hit(OPEN, step)) openSynth.triggerAttack(time, 0.7 * human(bar, step, 2));
    // now and then a quick double on the last 16th
    if (step === 15 && c && hash(bar, step, 3) > 0.6) closedSynth.triggerAttack(time + steps(0.5), 0.35);
  }

  // ── Clap and snare roll ─────────────────────────────────────
  // A clap is three quick bursts of noise and a longer tail.
  const clapFilter = add(new Tone.Filter({ type: "bandpass", frequency: 1300, Q: 1.1 }));
  const clapTone = add(new Tone.Filter(7000, "lowpass"));
  const clapSynth = noise(0.15, -11);
  clapSynth.chain(clapFilter, clapTone, drums);
  clapTone.connect(toHall(0.22));

  function clap(time, velocity = 1) {
    clapFilter.frequency.rampTo(1300, 0.008, time);
    clapSynth.envelope.decay = 0.011;
    for (let i = 0; i < 3; i++) clapSynth.triggerAttack(time + i * 0.011, velocity * 0.75);
    clapSynth.envelope.decay = 0.16;
    clapSynth.triggerAttack(time + 0.033, velocity);
  }

  // One short hit, for rolls (tone = the bandpass centre, rising through a build)
  function snare(time, velocity, tone = 1500) {
    clapFilter.frequency.rampTo(tone, 0.008, time);
    clapSynth.envelope.decay = 0.08;
    clapSynth.triggerAttack(time, Math.min(1, velocity));
  }

  // ── Percussion that builds up: rim, congas ──────────────────
  const rimTone = add(new Tone.Filter(700, "highpass"));
  const rimSynth = oneAtATime(
    add(
      new Tone.Synth({
        oscillator: { type: "triangle" },
        envelope: { attack: 0.002, decay: 0.05, sustain: 0, release: 0.02 },
        volume: -19,
      }),
    ),
  );
  rimSynth.chain(rimTone, drums);
  rimTone.connect(toEcho(0.35)); // the echo spreads it into a pattern
  const rim = (time, velocity) => rimSynth.triggerAttackRelease("E6", 0.03, time, velocity);

  const congaTone = add(new Tone.Filter(160, "highpass"));
  const congaSynth = oneAtATime(
    add(
      new Tone.MembraneSynth({
        pitchDecay: 0.025,
        octaves: 1.6,
        envelope: { attack: 0.001, decay: 0.22, sustain: 0, release: 0.05 },
        volume: -13,
      }),
    ),
  );
  congaSynth.chain(congaTone, drums);
  congaTone.connect(toHall(0.18));

  function congas(time, step, pattern, velocity = 1) {
    const n = noteAt(pattern, step);
    if (n) congaSynth.triggerAttackRelease(CONGA_NOTES[n.symbol], 0.15, time, velocity);
  }

  // ── The acid line ───────────────────────────────────────────
  // A mono sawtooth through a resonant lowpass. We play the filter
  // envelope ourselves on every note (below), so it can follow the
  // automation lanes, then push it into a little distortion and tame
  // the fizz with a second lowpass.
  const acid = add(
    new Tone.Synth({
      oscillator: { type: "sawtooth" },
      envelope: { attack: 0.003, decay: 0.3, sustain: 0.5, release: 0.03 },
      volume: -10,
    }),
  );
  const acidFilter = add(new Tone.Filter({ type: "lowpass", frequency: 200, rolloff: -12, Q: 4 }));
  const acidDrive = add(new Tone.Gain(0.05));
  const acidLevel = add(new Tone.Gain(0));
  acid.chain(
    acidFilter,
    acidDrive,
    add(new Tone.Distortion({ distortion: 0.3, oversample: "4x" })),
    add(new Tone.Filter({ type: "lowpass", frequency: 4800, rolloff: -12 })),
    add(new Tone.Filter({ type: "highpass", frequency: 60, rolloff: -12 })),
    acidLevel,
    pump,
  );
  const acidEcho = toEcho(0);
  const acidHall = toHall(0);
  acidLevel.connect(acidEcho);
  acidLevel.connect(acidHall);

  // One acid note. Accents are louder, open the filter further and snap
  // back faster. Slides glide the pitch without restarting anything.
  function playAcid(event, length, shift, time, position) {
    const frequency = Tone.Frequency(event.note).transpose(shift).toFrequency();
    const base = ACID_CUTOFF(position);
    const amount = ACID_ENV(position) + (event.accent ? 0.8 : 0);
    const peak = Math.min(base * 2 ** amount, 5000);
    const decay = ACID_DECAY(position) * (event.accent ? 0.7 : 1);
    const f = acidFilter.frequency;

    if (event.slide) {
      acid.portamento = SLIDE;
      acid.setNote(frequency, time);
      acid.portamento = 0;
      if (event.accent) {
        // an accented slide "wows" the filter up as it glides
        f.cancelAndHoldAtTime(time);
        f.exponentialRampToValueAtTime(Math.min(base * 2 ** (amount * 0.7), 5000), time + SLIDE);
        f.exponentialRampToValueAtTime(base, time + SLIDE + decay);
      }
      return;
    }

    f.cancelAndHoldAtTime(time);
    f.exponentialRampToValueAtTime(peak, time + 0.004);
    f.exponentialRampToValueAtTime(Math.min(peak, base * 2 ** (amount * 0.3)), time + 0.004 + decay * 0.35);
    f.exponentialRampToValueAtTime(base, time + 0.004 + decay);
    // Notes are gated short (like a 303), unless held or slid into.
    acid.triggerAttackRelease(frequency, steps(length - 0.45), time, event.accent ? 1 : 0.62);
  }

  // Play this step of the section's riff. In a roll (the last bar before a
  // drop) the first beat repeats, climbing, then stops for the last beat.
  function acidStep(time, step, section, position, roll = false) {
    const riff = RIFFS[barChar(section.riff, section.bar)];
    let shift = KEYS[barChar(section.key, section.bar)];
    let source = step;
    if (roll) {
      const beat = Math.floor(step / 4);
      if (beat === 3) return;
      source = step % 4;
      shift = ROLL_CLIMB[beat];
    }
    const event = acidAt(riff, source);
    if (!event) return;
    const length = roll ? Math.min(event.length ?? 1, 4 - source) : event.length;
    playAcid(event, length, shift, time, position);
  }

  // ── The choir ───────────────────────────────────────────────
  // Detuned saws through three formant bandpasses (plus a little warm
  // lowpassed body), a slow chorus, and a lot of hall. Chords of 4 notes
  // overlap by their release, so 8 voices are busy at a chord change;
  // 12 leaves headroom so no note is ever dropped.
  const choir = add(
    new Tone.PolySynth({
      voice: Tone.Synth,
      maxPolyphony: 12,
      volume: -12,
      options: {
        oscillator: { type: "fatsawtooth", count: 3, spread: 26 },
        envelope: { attack: 1.6, decay: 1, sustain: 0.85, release: 2.4 },
      },
    }),
  );
  const choirSum = add(new Tone.Gain(1));
  const formants = VOWELS.oo.map((frequency, i) => {
    const filter = add(new Tone.Filter({ type: "bandpass", frequency, Q: FORMANT_Q[i] }));
    choir.chain(filter, add(new Tone.Gain(FORMANT_GAIN[i])), choirSum);
    return filter;
  });
  choir.chain(add(new Tone.Filter(700, "lowpass")), add(new Tone.Gain(0.3)), choirSum);
  const chorus = add(new Tone.Chorus({ frequency: 0.5, delayTime: 4, depth: 0.5, spread: 180, wet: 0.5 }).start());
  const choirLevel = add(new Tone.Gain(0));
  choirSum.chain(chorus, choirLevel, out);
  choirLevel.connect(toHall(0.9));

  // The choir's bass voice: a deep sine under each chord (ducked with the acid)
  const lowVoice = add(
    new Tone.Synth({
      oscillator: { type: "sine" },
      envelope: { attack: 0.8, decay: 0.5, sustain: 0.9, release: 2 },
      volume: -17,
    }).connect(pump),
  );

  // A new chord every two bars (call on step 0)
  function choirChord(time, section, { low = true, length = steps(31) } = {}) {
    if (section.bar % 2 !== 0) return;
    const chord = chordFor(section);
    choir.triggerAttackRelease(chord.voices, length, time, 0.75);
    if (low) lowVoice.triggerAttackRelease(chord.low, length, time, 0.9);
  }

  // ── Transition effects ──────────────────────────────────────
  const crashTone = add(new Tone.Filter(9000, "lowpass"));
  const crashSynth = noise(2.6, -25, 0.002);
  crashSynth.chain(add(new Tone.Filter(2800, "highpass")), crashTone, out);
  crashTone.connect(toHall(0.45));
  const crash = (time, velocity = 1) => crashSynth.triggerAttack(time, velocity);

  // One noise voice does three jobs: riser (up through a build), swell
  // (a short reverse-cymbal whoosh) and downlifter (falling after a peak).
  const riserFilter = add(new Tone.Filter({ type: "bandpass", frequency: 300, Q: 2.5 }));
  const riser = oneAtATime(
    add(
      new Tone.NoiseSynth({
        noise: { type: "white" },
        envelope: { attack: 1, decay: 0.1, sustain: 1, release: 0.05 },
        volume: -40,
      }),
    ),
    0,
  );
  riser.chain(riserFilter, out);
  riserFilter.connect(toHall(0.45));

  function startRiser(time, bars) {
    riser.envelope.attack = 1.5;
    riser.triggerAttackRelease(steps(bars * 16 - 4), time);
  }

  function swell(time, length, level = -30) {
    riser.envelope.attack = length;
    const f = riserFilter.frequency;
    f.cancelAndHoldAtTime(time);
    f.exponentialRampToValueAtTime(400, time + 0.01);
    f.exponentialRampToValueAtTime(7000, time + length);
    const v = riser.volume;
    v.cancelAndHoldAtTime(time);
    v.linearRampToValueAtTime(-50, time + 0.01);
    v.exponentialRampToValueAtTime(level, time + length);
    riser.triggerAttackRelease(length, time);
  }

  function downlifter(time, length) {
    riser.envelope.attack = 0.01;
    const f = riserFilter.frequency;
    f.cancelAndHoldAtTime(time);
    f.exponentialRampToValueAtTime(7000, time + 0.01);
    f.exponentialRampToValueAtTime(180, time + length);
    const v = riser.volume;
    v.cancelAndHoldAtTime(time);
    v.linearRampToValueAtTime(-22, time + 0.01);
    v.exponentialRampToValueAtTime(-50, time + length);
    riser.triggerAttackRelease(length, time);
  }

  // ── Sections ────────────────────────────────────────────────
  // Each gets { time, bar, step, section, progress, position }:
  // section.bar counts from the start of the section.

  function intro({ time, bar, step, section }) {
    const b = section.bar;
    const last = isLastBar(section);
    if (hit(last ? KICK_SKIP : KICK, step)) kick(time);
    // hats arrive in stages: offbeats, then 16ths, then the open hat
    if (b >= 4) hats(time, bar, step, b < 8 ? CLOSED.off : b < 12 ? CLOSED.full : CLOSED.run, b >= 12);
    if (last) {
      if (step === 0) swell(time, steps(16));
      if (step >= 12 && step % 2 === 0) snare(time, 0.3 + (step - 12) * 0.1, 1500);
    }
  }

  // The steady grooves (Acid, Groove): layers join at the bars given in info
  function groove({ time, bar, step, section, position }) {
    const b = section.bar;
    const phraseEnd = b % 8 === 7;
    const busy = b >= section.busyFrom;
    if (b === 0 && step === 0) crash(time, 0.45);
    acidStep(time, step, section, position);

    if (hit(phraseEnd ? KICK_SKIP : KICK, step)) kick(time);
    hats(time, bar, step, CLOSED.run);
    if (b >= section.clapFrom) {
      const c = hit(b % 16 === 15 ? CLAP_FILL : busy ? CLAP_GHOST : CLAP, step);
      if (c) clap(time, c);
    }
    if (b >= section.rimFrom) {
      const r = hit(RIM[busy ? 1 : 0], step);
      if (r) rim(time, r * human(bar, step, 4));
    }
    const next = info.sections[section.index + 1];
    if (isLastBar(section) && step === 0 && next.type === "groove") swell(time, steps(16));
  }

  // The last stretch before a peak: riser, a snare roll that speeds up,
  // kick on every beat, then one beat of silence. b counts bars from the
  // start of the rise, bars is its length.
  function rise({ time, bar, step, b, bars, progress, next }) {
    const left = bars - b;
    if (b === 0 && step === 0) startRiser(time, bars);
    if (left === 1 && step >= 12) {
      // the breath before the drop
      if (step === 12) {
        choir.releaseAll(time);
        lowVoice.triggerRelease(time);
      }
      return;
    }
    riserFilter.frequency.rampTo(250 * 2 ** (progress * 5), steps(1), time);
    riser.volume.rampTo(-42 + progress * 26, steps(1), time);

    if (step % 4 === 0) kick(time, 0.75 + progress * 0.25);
    hats(time, bar, step, b < bars / 2 ? CLOSED.off : CLOSED.full, false);
    if (next.big && b >= bars / 2) {
      const s = hit(SHAKER, step);
      if (s) shakerSynth.triggerAttack(time, s * 0.6);
    }

    // A hit every 8, 4, 2, then 1 sixteenths, with 32nds at the very end
    const every = left === 1 ? 1 : left === 2 ? 2 : left <= 4 ? 4 : 8;
    if ((step - (every === 8 ? 4 : 0)) % every === 0) {
      const velocity = 0.3 + progress * 0.6;
      const tone = 1000 * 2 ** (progress * 1.3);
      snare(time, velocity, tone);
      if (left === 1 && step >= 8) snare(time + steps(0.5), velocity * 0.8, tone);
    }
  }

  // Rise and Build: a whole section of rising (Build keeps the choir going)
  function build({ time, bar, step, section, progress, position }) {
    if (step === 0 && section.chords) choirChord(time, section);
    acidStep(time, step, section, position, isLastBar(section));
    rise({ time, bar, step, b: section.bar, bars: section.bars, progress, next: info.sections[section.index + 1] });
  }

  function peak({ time, bar, step, section, position }) {
    const b = section.bar;
    const phrase = Math.floor(b / 8);
    const last = isLastBar(section);
    const phraseEnd = b % 8 === 7 && !last;
    // Peak 2 has a four-bar "pocket" with no hats or ride: just kick,
    // rumble, clap, congas and the acid, before everything slams back.
    const pocket = section.pocket && b >= section.pocket[0] && b < section.pocket[1];

    if (step === 0) {
      if (b === 0) crash(time, 1);
      else if (b % 8 === 0 || b === section.pocket?.[1]) crash(time, pocket ? 0.3 : 0.55);
      if (section.choir) choirChord(time, section, { low: false });
    }
    acidStep(time, step, section, position);

    // The last beat of the section: the beat stops, a snare roll leads on.
    if (last && step >= 12) {
      const n = step - 12;
      snare(time, 0.45 + n * 0.15, 1300 + n * 250);
      snare(time + steps(0.5), 0.35 + n * 0.15, 1400 + n * 250);
      if (section.big) congas(time, step, CONGA_FILL, 0.9);
      return;
    }

    if (hit(phraseEnd ? KICK_SKIP : KICK, step)) kick(time);
    if (!pocket) {
      hats(time, bar, step, CLOSED.run);
      // the ride joins in the second phrase of Peak 1 and is always in the big peaks
      const r = (section.big || phrase >= 1) && hit(RIDE, step);
      if (r) rideSynth.triggerAttack(time, r * 0.8 * human(bar, step, 5));
      const s = section.big && hit(SHAKER, step);
      if (s) shakerSynth.triggerAttack(time, s * 0.7 * human(bar, step, 6));
    }
    const c = hit(phraseEnd ? CLAP_FILL : phrase >= 1 ? CLAP_GHOST : CLAP, step);
    if (c) clap(time, c);
    const r = hit(RIM[phrase >= 1 ? 1 : 0], step);
    if (r) rim(time, r * human(bar, step, 4));
    // In the big peaks, now and then an extra ghost rim
    else if (section.big && step % 2 === 1 && hash(bar, step, 9) > 0.88) rim(time, 0.3);
    // Congas: from the second phrase of Peak 2, all through the Final
    if (section.big && (phrase >= 1 || section.choir)) {
      congas(time, step, phraseEnd ? CONGA_FILL : CONGA[phrase >= 2 ? 1 : 0]);
    }
  }

  function breakdown({ time, bar, step, section, position }) {
    const b = section.bar;
    if (b === 0 && step === 0) {
      crash(time, 0.6);
      downlifter(time, steps(32));
    }
    if (step === 0) choirChord(time, section);
    // Break 2 builds back up in its last bars (section.rise)
    const riseFrom = section.bars - (section.rise ?? 0);
    acidStep(time, step, section, position, Boolean(section.rise) && isLastBar(section));
    if (b >= riseFrom) {
      const bars = section.bars - riseFrom;
      const progress = ((b - riseFrom) * 16 + step) / (bars * 16);
      rise({ time, bar, step, b: b - riseFrom, bars, progress, next: info.sections[section.index + 1] });
    }
  }

  function outro({ time, bar, step, section, position }) {
    const b = section.bar;
    if (b === 0 && step === 0) {
      crash(time, 0.7);
      choirChord(time, section, { low: false, length: steps(20) }); // one last "amen"
    }
    // The very last bar: one hit that rings out with its rumble
    if (isLastBar(section)) {
      if (step === 0) {
        kick(time);
        openSynth.triggerAttack(time, 0.6);
        crash(time, 0.35);
      }
      return;
    }
    // Strip back: clap and rim go first, then the acid and open hats,
    // leaving kick and hats
    if (b < 8) acidStep(time, step, section, position);
    if (hit(KICK, step)) kick(time);
    hats(time, bar, step, b < 8 ? CLOSED.run : CLOSED.full, b < 8);
    if (b < 4) {
      const c = hit(CLAP, step);
      if (c) clap(time, c * 0.8);
      const r = hit(RIM[0], step);
      if (r) rim(time, r * 0.7);
    }
  }

  const PLAY = { intro, groove, build, peak, breakdown, outro };

  // ── The conductor: runs on every 16th note ──────────────────
  // If the clock ever hands us the same step twice, play it only once
  // (otherwise every synth would be started twice at the same moment).
  let lastStep = -1;
  add(
    everyStep(({ time, bar, step }) => {
      const n = bar * 16 + step;
      if (bar >= info.length || n === lastStep) return;
      lastStep = n;
      const section = sectionAt(info, bar);
      const position = bar + step / 16;
      const progress = (section.bar * 16 + step) / (section.bars * 16);

      // Follow the automation lanes.
      const glide = steps(1);
      acidFilter.Q.rampTo(ACID_Q(position), glide, time);
      acidDrive.gain.rampTo(ACID_DRIVE(position), glide, time);
      acidLevel.gain.rampTo(ACID_LEVEL(position) * ACID_TRIM, glide, time);
      acidEcho.gain.rampTo(ACID_ECHO(position), glide, time);
      acidHall.gain.rampTo(ACID_HALL(position), glide, time);
      rumbleLevel.gain.rampTo(RUMBLE(position) * RUMBLE_TRIM, glide, time);
      choirLevel.gain.rampTo(CHOIR_LEVEL(position) * CHOIR_TRIM, glide, time);
      drumFilter.frequency.rampTo(DRUM_CUTOFF(position), glide, time);
      mixHighpass.frequency.rampTo(MIX_HIGHPASS(position), glide, time);
      out.gain.rampTo(FADE_OUT(position), glide, time);
      // The choir's vowel moves slowly, so once a beat is plenty.
      if (step % 4 === 0) {
        const v = VOWEL(position);
        formants.forEach((filter, i) => {
          const target = VOWELS.oo[i] * (VOWELS.ah[i] / VOWELS.oo[i]) ** v;
          filter.frequency.rampTo(target, steps(4), time);
        });
      }

      PLAY[section.type]({ time, bar, step, section, progress, position });
    }),
  );

  return dispose;
}
