import * as Tone from "tone";
import { createArrangement, loadArrangement } from "../lib/arranged-song.js";
import { collector, everyStep, lineAt, sectionAt, steps } from "../lib/music.js";

export const info = {
  title: "Loose Gravel",
  description: "A chipped-glass bell calls across an empty quarry. A low synth picks up its three notes, stretches them over a half-time snare, then spits them back in threes.",
  style: "Freeform bass", bpm: 144, length: 120,
  tags: ["dark", "bass-heavy", "half-time", "astra-6-2-high"],
  sections: [
    { name: "Survey Mark", start: 0, harmony: "rim", groove: "air", chords: .5, melody: "mark", pad: .3 },
    { name: "Hairline", start: 8, groove: "crack", drums: .6, bass: .6, chords: .46, melody: "mark", brightness: .55, open: .55, fill: true },
    { name: "Slip Face", start: 16, groove: "drag", drums: .94, bass: .9, riff: "drag", pulses: 2 },
    { name: "Ricochet", start: 32, groove: "drag", drums: .94, bass: .85, riff: "drag", pulses: 3, answer: "chips", accent: .65, fill: true },
    { name: "Dust Hanging", start: 48, harmony: "rim", groove: "air", bass: .42, chords: .6, pad: .6, melody: "rim" },
    { name: "Count the Cracks", start: 64, groove: "crack", drums: .78, bass: .65, chords: .45, melody: "mark", brightness: .45, open: .85, fill: true },
    { name: "Rockfall", start: 72, groove: "skip", drums: .98, bass: .9, riff: "skip", pulses: 1, fill: true },
    { name: "Runout", start: 88, groove: "skip", drums: .92, bass: .85, riff: "skip", pulses: 2, melody: "mark", lead: .66, fill: true },
    { name: "Settling", start: 104, harmony: "rim", groove: "air", bass: .46, chords: .52, pad: .4, melody: "rim" },
    { name: "Survey Mark, Reprise", start: 112, harmony: "home", groove: "air", chords: .4, melody: "home", brightness: .7 },
  ],
};

const rest = ". . . . | . . . . | . . . . | . . . .";
export const score = {
  sound: { chords: "felt", lead: "glass", accent: "mallet", bassWave: "sine",
    bassVolume: -9, padVolume: -3, kickVolume: -11, snareVolume: -12, room: .57, echo: .65, delay: "8n.", feedback: .34 },
  harmony: {
    A: ["F1 Ab3 C4 Eb4 G4", "F1 Ab3 C4 Eb4 G4", "Db2 Ab3 C4 Db4 F4", "Eb2 G3 Bb3 Db4 F4"],
    rim: ["Db2 Ab3 C4 Eb4 F4", "Ab1 Ab3 Bb3 C4 Eb4", "Eb2 G3 Bb3 Eb4 F4", "F1 Ab3 C4 Eb4 G4"],
    home: ["F1 Ab3 C4 F4 G4"],
  },
  melodies: {
    mark: [
      "F5 - - . | . C5 . . | . Ab4 - - | . . . .", rest,
      ". . F5 - | . C5 . . | Ab4 - - - | . . C5 -",
      "Bb4 - - - | . . G4 - | . . . . | . . . .",
    ],
    rim: [
      "Ab4 - - - | - - C5 - | Eb5 - - - | F5 - - -",
      "C5 - - - | - - . . | Bb4 - Ab4 - | . . . .",
      ". . G4 - | Bb4 - - - | F5 - Eb5 - | Bb4 - - -",
      "C5 - - - | . . Ab4 - | G4 - F4 - | - - . .",
    ],
    home: ["F5 - - - | . C5 - - | Ab4 - - - | . . . .", rest,
      "G4 - - - | - - Ab4 - | F4 - - - | - - - -", rest],
  },
  answers: { chips: [rest, ". . . . | . . . . | . C5 . Eb5 | . . F5 -",
    rest, ". . . . | . . . . | Bb4 - . . | . G4 Bb4 ."] },
  grooves: {
    air: { comp: "x...............", chordLength: 13, bass: "r---------------" },
    crack: { kick: "x.........o.....", snare: "........x.......", hat: "..o...x...o...x.",
      comp: "...x..........o.", chordLength: 3, bass: "r------.....f-..", fill: { snare: "............xox." } },
    drag: { kick: "x.....o...x..... ...x........x...", snare: "........x....... ........x.....o.",
      hat: "..x...o...x..ox.", bass: "r------...f--... r--...o-----....", fill: { snare: "............o.xx" } },
    skip: { kick: "x.....x.....x... ...x......x.....", snare: "........x....... .....o..x.......",
      hat: "x..o..x...o.x..o", bass: "r-.r-.o-..f-r-.. ...r-.f-..o-..r-", fill: { snare: "............xo.x" } },
  },
};

// The first drop gives one long note two filter sweeps. The second attacks in
// groups of three sixteenths while the snare still lands squarely on beat three.
const riffs = {
  drag: [
    "F2 - - - | - - . C3 | . . Ab2 - | - . . .",
    ". . . F2 | - . C3 - | - - . . | Eb3 - . .",
    "Db3 - - - | - - . Ab2 | . . F2 - | - . . .",
    "Eb2 - - . | . Bb2 - . | . . . . | . . G2 -",
  ],
  skip: [
    "F2 - . C3 | - . Ab2 - | . . C3 . | F2 - . .",
    ". . . F2 | - . Ab2 - | . . Eb3 - | . . C3 .",
    "Db3 - . Ab2 | - . F2 - | . . Ab2 . | C3 - . .",
    ". . . Eb2 | - . Bb2 - | . . G2 - | . . . .",
  ],
};

export const load = () => loadArrangement(score);

export function createSong() {
  const { add, dispose } = collector();
  const mid = add(new Tone.Synth({
    oscillator: { type: "custom", partials: [1, .72, .5, .4, .3, .25, .18, .14, .11, .08] },
    envelope: { attack: .009, decay: .13, sustain: .82, release: .065 }, volume: -13,
  }));
  const throat = add(new Tone.Filter({ type: "lowpass", frequency: 280, Q: 1, rolloff: -24 }));
  mid.chain(add(new Tone.Filter(110, "highpass")), throat, Tone.getDestination());
  const stopBand = createArrangement(info, score);

  add(everyStep(({ bar, step, time }) => {
    if (bar >= info.length) return;
    const section = sectionAt(info, bar);
    if (!section.riff) return;
    const line = riffs[section.riff][section.bar % 4];
    const note = lineAt(line, step);
    if (!note) return;

    const duration = steps(note.length * .91);
    const pulses = note.length >= 4 ? section.pulses : 1;
    const cycle = duration / pulses;
    const high = section.bar % 2 ? 1550 : 960;
    throat.frequency.cancelAndHoldAtTime(time);
    for (let i = 0; i < pulses; i++) {
      const start = time + i * cycle;
      throat.frequency.exponentialRampToValueAtTime(high, start + cycle * .36);
      throat.frequency.exponentialRampToValueAtTime(250, start + cycle);
    }
    mid.triggerAttackRelease(note.note, duration, time, step % 4 ? .78 : .95);
  }));

  return () => {
    dispose();
    stopBand();
  };
}
