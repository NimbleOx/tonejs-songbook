import { createArrangement, loadArrangement } from "../lib/arranged-song.js";

// D minor progressive breaks. The rising D–F–A cell becomes a long,
// descending answer in the relative-major bridge; a plucked pickup answers the final relay.
export const info = {
  title: "Tidal Relay",
  description: "Progressive breaks in D minor: a glassy three-note signal, skipping sub-bass and a wide F-major bridge before the final surge.",
  style: "Progressive breaks", bpm: 128, swing: .04,
  tags: ["night", "uplifting", "bass-heavy", "dance", "astra-6-2-high"], length: 136,
  sections: [
    { name: "Signal", start: 0, groove: "air", chords: .5, arp: "signal", accent: .55, brightness: .55, open: .3 },
    { name: "Undertow", start: 8, groove: "main", drums: .65, bass: .7, chords: .42, melody: "A", fill: true },
    { name: "Relay", start: 24, groove: "main", drums: .85, bass: .8, chords: .5, melody: "A", arp: "run", pad: .4, fill: true },
    { name: "Open Water", start: 48, harmony: "B", groove: "air", chords: .65, bass: .45, melody: "B", pad: .6, brightness: .7 },
    { name: "Pressure", start: 64, harmony: "B", groove: "build", drums: .65, bass: .65, chords: .4, arp: "run", pad: .4, brightness: .45, open: .9, fill: true },
    { name: "Second Relay", start: 80, drums: .95, bass: .85, chords: .5, melody: "C", arp: "signal", pad: .55, fill: true },
    { name: "High Tide", start: 104, drums: .95, bass: .85, chords: .55, melody: "A", answer: "beacon", accent: .55, pad: .55, fill: true },
    { name: "Shore", start: 128, harmony: "end", groove: "air", chords: .6, melody: "end", arp: "signal", brightness: .8, open: -.3 },
  ],
};
export const score = {
  sound: { kit: true, padVolume: -3.5, chords: "analog", lead: "glass", accent: "pluck", bassWave: "sawtooth", room: .76, echo: .5 },
  harmony: {
    A: ["D2 F3 A3 C4 E4", "D2 F3 A3 C4 E4", "Bb1 F3 A3 D4 F4", "Bb1 F3 A3 C4 D4", "F2 F3 A3 C4 E4", "C2 E3 G3 Bb3 D4", "G1 F3 A3 Bb3 D4", "A1 G3 A3 C#4 E4"],
    B: ["F2 A3 C4 E4 G4", "C2 G3 C4 E4 G4", "D2 A3 C4 F4 A4", "Bb1 A3 Bb3 D4 F4", "G1 Bb3 D4 F4 A4", "C2 Bb3 D4 E4 G4", "Bb1 A3 C4 D4 F4", "A1 G3 Bb3 C#4 E4"],
    end: ["D2 F3 A3 C4 E4", "Bb1 F3 A3 C4 D4", "D2 F3 A3 D4 E4", "D2 F3 A3 D4 E4"],
  },
  melodies: {
    A: [
      "D5 - . F5 | - . A5 - | - - E5 - | F5 - . .",
      ". . D5 - | - - C5 - | A4 - - - | . . C5 -",
      "D5 - . F5 | - . A5 - | - - F5 - | D5 - C5 -",
      "A4 - - - | . . C5 - | D5 - - - | - - . .",
      "C5 - . F5 | - . G5 - | A5 - - - | G5 - E5 -",
      "D5 - - - | E5 - G5 - | Bb5 - - - | G5 - . .",
      "A5 - G5 - | F5 - D5 - | Bb4 - - - | D5 - E5 -",
      "C#5 - - - | E5 - - - | A4 - - - | . . . .",
    ],
    B: [
      "A5 - - - | - - G5 - | F5 - - - | E5 - - -",
      "G5 - - - | E5 - - - | C5 - - - | - - . .",
      "F5 - - - | A5 - - - | E5 - - - | D5 - - -",
      "F5 - - - | D5 - - - | C5 - - - | - - . .",
      "Bb4 - D5 - | F5 - - - | A5 - - - | G5 - F5 -",
      "E5 - - - | D5 - - - | C5 - - - | - - . .",
      "D5 - - - | F5 - - - | A5 - - - | F5 - - -",
      "E5 - - - | C#5 - - - | A4 - - - | - - . .",
    ],
    C: [
      "D5 F5 . A5 | . E5 F5 . | D5 - A4 - | C5 D5 . .",
      "F5 - E5 D5 | . C5 A4 . | D5 - - - | . . C5 -",
      "F5 A5 . D6 | . A5 F5 . | D5 - C5 - | A4 C5 . .",
      "D5 - F5 D5 | . C5 A4 . | Bb4 - - - | . . D5 -",
      "A5 - G5 F5 | . E5 C5 . | F5 - A5 - | C6 - A5 -",
      "G5 E5 . D5 | . C5 Bb4 . | E5 - G5 - | Bb5 - G5 -",
      "A5 G5 F5 . | D5 - Bb4 - | D5 F5 . A5 | . G5 F5 .",
      "E5 - C#5 - | A4 - E5 - | C#5 - - - | . . . .",
    ],
    end: ["D5 - - - | F5 - - - | E5 - - - | D5 - - -", "C5 - - - | A4 - - - | . . . . | . . . .", "D5 - - - | - - - - | - - - - | . . . .", ". . . . | . . . . | . . . . | . . . ."],
  },
  answers: {
    beacon: [
      ". . . . | . . . . | . . . . | . . A4 C5",
      ". . . . | . . . . | . . . . | D5 - . .",
      ". . . . | . . . . | . . . . | . . . .",
      ". . . . | . . . . | . . . . | . . F4 A4",
      ". . . . | . . . . | . . . . | . . . .",
      ". . . . | . . . . | . . . . | . . E5 G5",
      ". . . . | . . . . | . . . . | . . . .",
      ". . . . | . . . . | . . . . | A4 - C#5 -",
    ],
  },
  arps: { signal: [0, null, null, 1, null, null, 2, null, null, null, 3, null, 2, null, null, null], run: [0, null, 2, null, 1, null, 3, null, 2, null, 4, null, 3, null, 1, null] },
  grooves: {
    main: { kick: "x.....x...x..... x..o....x.....x.", snare: "....x.......x...", hat: "x.oxx.oxx.oxx.ox", bass: "r--...r.f-..o-.. r-..r-..f--...c-", comp: "..x...o...x...o.", chordLength: 2, fill: { snare: "............x.ox", tom: ".............x.x" } },
    air: { bass: "r---------------", comp: "x.......o.......", chordLength: 7 },
    build: { kick: "x.......x.......", snare: "....x.......x.ox", hat: "..x...x...x...x.", bass: "r--...f-r--...o-", comp: "..x...x...x...x.", fill: { snare: "............xxxx" } },
  },
};
export const load = () => loadArrangement(score);
export const createSong = () => createArrangement(info, score);
