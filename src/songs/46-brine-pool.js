import { createArrangement, loadArrangement } from "../lib/arranged-song.js";

export const info = {
  title: "Brine Pool", style: "Deep dub techno", bpm: 122, length: 120,
  description: "A sine sub holds its breath under a single delayed chord. When the kick drops away, a four-bar bass melody surfaces and stays for the return.",
  tags: ["night", "bass-heavy", "hypnotic", "astra-6-2-high"],
  sections: [
    { name: "Sounding Line", start: 0, groove: "sounding", bass: .82, chords: .6, brightness: .5, open: .2 },
    { name: "Down Current", start: 8, drums: .74, bass: .95, chords: .62 },
    { name: "Salt Fingers", start: 24, drums: .83, bass: 1, chords: .65, answer: "bubbles", accent: .48 },
    { name: "Below the Lip", start: 40, harmony: "shelf", groove: "shelf", bass: .96, pad: .48, chords: .46 },
    { name: "Halocline", start: 56, harmony: "shelf", groove: "return", drums: .8, bass: 1, chords: .64, melody: "float", fill: true },
    { name: "Black Water", start: 80, drums: .87, bass: 1, chords: .66, melody: "sonar", answer: "bubbles", accent: .45 },
    { name: "Ascent", start: 104, harmony: "shelf", groove: "shelf", bass: .84, chords: .6, melody: "float", brightness: .8 },
    { name: "Waterline", start: 116, harmony: "home", groove: "sounding", bass: .74, chords: .52, brightness: .65, open: -.2 },
  ],
};

const undertow = [
  "G1 - - - | - . . D2 | - - Bb1 - | . . . .",
  "Eb2 - - - | . Bb1 - - | - . G1 - | . . D2 -",
  "C2 - - G1 | - - . . | Bb1 - - - | . . C2 -",
  "D2 - - - | A1 - - . | . C2 - - | F#1 - . .",
];
export const score = {
  sound: { chords: "organ", lead: "glass", accent: "pluck", bassWave: "sine", bassVolume: -7,
    kickVolume: -15, chordEcho: .95, delay: "8n.", feedback: .57, echo: .45, room: .82 },
  harmony: {
    A: ["G1 Bb3 D4 F4 A4", "G1 Bb3 D4 F4 A4", "G1 A3 C4 Eb4 G4", "G1 A3 C4 D4 G4"],
    shelf: ["G1 Bb3 D4 F4 A4", "Eb2 G3 Bb3 D4 F4", "C2 G3 Bb3 D4 Eb4", "D2 A3 C4 D4 F#4"],
    home: ["G1 Bb3 D4 G4 A4"],
  },
  melodies: {
    float: ["D5 - - - | - - . . | Bb4 - - - | . . . .", ". . G4 - | Bb4 - - - | D5 - F5 - | - - . .",
      "Eb5 - - - | D5 - - - | . . . . | Bb4 - . .", "A4 - - - | . . F#4 - | D4 - - - | . . . ."],
    sonar: ["D5 - - - | . . . . | . . . . | . . . .", ". . . . | . . . . | A4 - - - | . . Bb4 -"],
  },
  answers: { bubbles: [". . . . | . . . G4 | . . . . | . D5 - .", ". . . . | . . . . | . . . A4 | . . . ."] },
  grooves: {
    main: { kick: "x...x...x...x...", hat: "..o...x...o...x.", rim: ".......o....x...",
      bass: "..r-----..f---.. ..r-----..o-..f-", comp: "...x.........o.. ..........x.....", chordLength: 1.1 },
    shelf: { bassLine: undertow, comp: ".x..............", chordLength: 2.5 },
    return: { bassLine: undertow, kick: "x...x...x...x...", hat: "..x...o...x..oo.", rim: "....o.......x...",
      comp: "......x.......o.", chordLength: 1.2, fill: { rim: "............o..x" } },
    sounding: { bass: "r--------------.", comp: "x.........o.....", chordLength: 2 },
  },
};
export const load = () => loadArrangement(score);
export const createSong = () => createArrangement(info, score);
