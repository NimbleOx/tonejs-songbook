import { createArrangement, loadArrangement } from "../lib/arranged-song.js";

// Electro rather than straight disco: syncopated kicks, clipped bass answers,
// and a narrow triangle hook. The B section changes to C Lydian colours.
export const info = {
  title: "Afterimage Arcade", style: "Electro", bpm: 124, swing: .02,
  description: "A clipped E-minor machine groove, elastic bass and a bright triangle hook; the middle opens into C-Lydian colour before the machines return.",
  tags: ["retro", "playful", "bass-heavy", "dance", "astra-6-2-high"], length: 128,
  sections: [
    { name: "Power On", start: 0, groove: "boot", drums: .45, chords: .5, arp: "scan", brightness: .45, open: .5 },
    { name: "Coin Drop", start: 8, drums: .8, bass: .8, chords: .45, melody: "A", fill: true },
    { name: "Vector Run", start: 24, drums: .85, bass: .85, chords: .5, melody: "A", arp: "scan", accent: .45, fill: true },
    { name: "Bonus Room", start: 48, harmony: "B", groove: "float", drums: .45, bass: .55, chords: .65, melody: "B", pad: .45, fill: true },
    { name: "Boss Circuit", start: 64, groove: "machine", drums: .9, bass: .85, chords: .5, melody: "run", arp: "zigzag", accent: .35, fill: true },
    { name: "High Score", start: 88, drums: .9, bass: .85, chords: .55, melody: "A", pad: .45, double: .3, arp: "scan", accent: .4, fill: true },
    { name: "Continue?", start: 112, harmony: "B", groove: "boot", drums: .45, chords: .6, melody: "B", bass: .55 },
    { name: "Power Down", start: 120, harmony: "end", groove: "float", chords: .5, melody: "end", arp: "scan", accent: .25, brightness: .8, open: -.4 },
  ],
};
export const score = {
  sound: { chords: "analog", lead: "pluck", accent: "mallet", bassWave: "sawtooth", room: .45, echo: .25, delay: "8n" },
  harmony: {
    A: ["E1 G3 B3 D4 F#4", "E1 G3 B3 D4 F#4", "C2 G3 B3 D4 E4", "D2 F#3 A3 C4 E4", "E1 G3 B3 D4 F#4", "G1 G3 B3 D4 A4", "A1 G3 A3 C4 E4", "B1 F#3 A3 D#4 F#4"],
    B: ["C2 E3 G3 B3 F#4", "C2 E3 G3 B3 F#4", "G1 D3 G3 A3 B3", "D2 D3 F#3 A3 E4", "A1 E3 G3 B3 C4", "C2 E3 G3 B3 D4", "F#1 E3 A3 C4 F#4", "B1 D#3 A3 B3 F#4"],
    end: ["E1 G3 B3 D4 F#4", "C2 G3 B3 D4 E4", "E1 G3 B3 E4 F#4", "E1 G3 B3 E4 F#4"],
  },
  melodies: {
    A: ["E5 . E5 - | . B4 . D5 | E5 - . G5 | . F#5 E5 .", ". B4 . D5 | E5 - . B5 | G5 - F#5 - | E5 - . .", "G5 . G5 - | . E5 . D5 | B4 - . D5 | . E5 G5 .", "F#5 - E5 - | D5 . A4 . | C5 - E5 - | D5 - . .", "E5 . E5 - | . B4 . D5 | E5 - . B5 | . G5 E5 .", "D5 . G5 - | . A5 . B5 | A5 - G5 - | D5 - . .", "E5 . C5 - | . A4 . C5 | G5 - E5 - | C5 - A4 -", "D#5 . F#5 - | . A5 . F#5 | D#5 - B4 - | . . . ."],
    B: ["F#5 - - - | G5 - - - | B5 - - - | G5 - F#5 -", "E5 - - - | D5 - E5 - | B4 - - - | . . . .", "D5 - - - | G5 - - - | A5 - B5 - | A5 - G5 -", "F#5 - - - | E5 - - - | D5 - - - | . . . .", "E5 - - - | G5 - B5 - | C6 - B5 - | G5 - E5 -", "D5 - - - | E5 - G5 - | B5 - - - | G5 - E5 -", "F#5 - - - | E5 - C5 - | A4 - - - | C5 - E5 -", "D#5 - - - | F#5 - - - | B4 - - - | . . . ."],
    run: ["E5 B4 D5 E5 | . G5 F#5 E5 | B4 . E5 B5 | G5 - E5 -", "B5 G5 E5 D5 | . B4 D5 E5 | F#5 - - - | . . . .", "G5 E5 D5 B4 | . G4 B4 D5 | E5 . G5 B5 | G5 - E5 -", "F#5 E5 D5 A4 | . F#4 A4 C5 | E5 . F#5 A5 | F#5 - D5 -", "E5 G5 B5 E6 | . B5 G5 E5 | D5 . B4 D5 | E5 - G5 -", "D5 G5 A5 B5 | . A5 G5 D5 | B4 . D5 G5 | A5 - B5 -", "C6 B5 G5 E5 | . C5 A4 C5 | E5 . G5 A5 | C6 - A5 -", "B5 A5 F#5 D#5 | . B4 A4 F#4 | D#5 - - - | . . . ."],
    end: ["E5 - - - | B4 - - - | D5 - - - | E5 - - -", "G5 - - - | E5 - - - | D5 - - - | B4 - - -", "E5 - - - | - - - - | . . . . | . . . .", ". . . . | . . . . | . . . . | . . . ."],
  },
  arps: { scan: [0, null, 2, null, 1, null, 3, null, 4, null, 3, null, 2, null, 1, null], zigzag: [null, null, null, null, 3, null, null, null, null, 1, null, null, null, null, 4, null] },
  grooves: {
    main: { kick: "x..o....x.x..... ..x...o.x.....x.", snare: "....x.......x...", hat: "..x...x...x.x.x.", bass: "r-..o-.fr-..r-f- r-..o-..f-..c-..", comp: "..x...x...x...o.", chordLength: 1.5, fill: { snare: "............x.ox", tom: ".............x.x" } },
    machine: { kick: "x..x....x.x..o..", snare: "....x.......x..o", hat: "x.oxx.oxx.oxx.ox", bass: "r.or..f.r.or..c.", comp: "..x..o....x..o..", chordLength: 1.2, fill: { snare: "............xxxx" } },
    boot: { hat: "..x...x...x...x.", rim: "....x.......x...", bass: "r---..f-r---..c-", comp: "x.......x.......", chordLength: 3 },
    float: { kick: "x.......x.......", hat: "..o...o...o...o.", bass: "r-------f-------", comp: "x.......o.......", chordLength: 7 },
  },
};
export const load = () => loadArrangement(score);
export const createSong = () => createArrangement(info, score);
