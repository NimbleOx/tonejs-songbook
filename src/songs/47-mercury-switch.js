import { createArrangement, loadArrangement } from "../lib/arranged-song.js";

export const info = {
  title: "Mercury Switch", style: "Acid electro", bpm: 146, length: 128,
  description: "A saw bass pitches up a semitone and snaps back over broken kicks. Halfway through, the beat straightens out and the bass plays its hook backwards.",
  tags: ["epic", "bass-heavy", "dance", "astra-6-2-high"],
  sections: [
    { name: "Tilt", start: 0, groove: "test", bass: .88, drums: .55, chords: .38 },
    { name: "Contact", start: 8, drums: .84, bass: .97, chords: .5, fill: true },
    { name: "Live Circuit", start: 24, drums: .94, bass: 1, chords: .56, melody: "arc", fill: true },
    { name: "Open Switch", start: 48, harmony: "open", groove: "float", bass: .58, pad: .5, melody: "open", brightness: .7 },
    { name: "Polarity Flip", start: 64, groove: "reverse", drums: .97, bass: 1, chords: .53, fill: true },
    { name: "Arc Flash", start: 80, groove: "reverse", drums: .95, bass: .98, chords: .58, melody: "flash", arp: "spark", accent: .36 },
    { name: "Breaker", start: 104, drums: .96, bass: 1, chords: .5, melody: "arc", fill: true },
    { name: "Ground Wire", start: 120, groove: "test", drums: .52, bass: .8, chords: .4, brightness: .75, open: -.35 },
  ],
};

export const score = {
  sound: { bassWave: "sawtooth", bassVolume: -9, bassResonance: .98,
    bassFilterEnvelope: { baseFrequency: 115, octaves: 4.4, decay: .17, sustain: .09 },
    kickVolume: -12, chords: "analog", lead: "pluck", accent: "glass", room: .38, echo: .25, delay: "8n" },
  harmony: {
    A: ["A1 E3 A3 C4", "A1 F3 A3 Bb3", "F1 F3 A3 C4", "E1 E3 G#3 D4"],
    open: ["F1 A3 C4 E4 G4", "G1 B3 D4 F4 A4", "A1 G3 B3 C4 E4", "E1 G#3 B3 D4 F4"],
  },
  melodies: {
    arc: [". . E5 - | . . Bb4 A4 | - . . . | . . . .", ". . . . | . . . . | F5 - E5 - | . C5 - .",
      "A4 - C5 - | . . E5 - | . . . . | . . . .", "G#4 - B4 - | . D5 - . | B4 - - - | . . . ."],
    open: ["A4 - - - | C5 - - - | G5 - E5 - | - - . .", "D5 - - - | B4 - D5 - | A5 - - - | . . . .",
      "G5 - E5 - | C5 - - - | B4 - A4 - | . . . .", "G#4 - - - | B4 - D5 - | F5 - E5 - | - - . ."],
    flash: ["E5 . . A5 | - . G5 - | E5 - C5 - | . . . .", "Bb4 - . F5 | - . E5 - | A4 - - - | . . . .",
      "A4 C5 . E5 | . G5 - . | F5 - E5 - | C5 - . .", "B4 - D5 - | G#5 - - . | E5 - . . | . . . ."],
  },
  arps: { spark: [null, null, null, 2, null, null, 4, null] },
  grooves: {
    main: { kick: "x..o......x..... ..x...x.x.....o.", snare: "....x.......x...", hat: ".ox.x.o...x.ox..",
      bassLine: ["A1 . Bb1 A1 | . E2 - . | . C2 . G1 | A1 - . .", "A1 - . Bb1 | A1 . E2 . | . F2 E2 . | C2 - . .",
        "F1 . A1 C2 | . F2 - . | E2 . C2 - | A1 . . .", "E1 - B1 . | D2 . B1 - | G#1 . E2 . | . G#1 - ."],
      comp: "...o......x.....", chordLength: 1.3, fill: { snare: "............x.ox" } },
    reverse: { kick: "x...x...x...x...", snare: "....x.......x...", hat: "..x...xo..x...xo", rim: ".......o.......x",
      bassLine: ["A1 . G1 C2 | . E2 - . | . A1 . Bb1 | A1 - . .", "C2 . E2 F2 | . E2 - . | . A1 Bb1 . | A1 - . .",
        "A1 - . C2 | E2 . F2 - | . C2 A1 . | F1 - . .", "G#1 - . E2 | G#1 . B1 - | D2 . B1 . | E1 - . ."],
      comp: "..x.......x..o..", chordLength: 1, fill: { tom: "............x.xx" } },
    test: { kick: "x.........x.....", hat: "..x.......o.....", comp: ".......o........", chordLength: 1,
      bassLine: ["A1 . Bb1 A1 | . E2 - . | . . . . | A1 - . .", "A1 - . . | . . . E2 | . . C2 - | . . . ."] },
    float: { bass: "r-----------f---" },
  },
};
export const load = () => loadArrangement(score);
export const createSong = () => createArrangement(info, score);
