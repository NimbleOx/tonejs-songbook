import { createArrangement, loadArrangement } from "../lib/arranged-song.js";

// Delicate A-minor IDM. A seven-step bell ostinato crosses the bar line;
// hand-written drum cells and a lyrical middle keep the irregularity grounded.
export const info = {
  title: "Folded Satellites", style: "Melodic IDM", bpm: 96, swing: 0,
  description: "Tiny glass-bell figures orbit in sevens around fractured drums; a warm A-minor melody unfolds into an unhurried, luminous middle.",
  tags: ["dreamy", "playful", "hypnotic", "astra-6-2-high"], length: 96,
  sections: [
    { name: "Paper Orbit", start: 0, groove: "still", chords: .6, arp: "seven", accent: .6, brightness: .7 },
    { name: "First Fold", start: 8, drums: .65, bass: .65, chords: .45, melody: "A", arp: "seven", accent: .45, fill: true },
    { name: "Refraction", start: 24, groove: "fracture", drums: .75, bass: .7, chords: .5, melody: "variation", arp: "five", accent: .32, fill: true },
    { name: "Weightless", start: 40, harmony: "B", groove: "still", chords: .7, melody: "B", pad: .5, bass: .4 },
    { name: "Reassembly", start: 56, groove: "fracture", drums: .55, bass: .65, chords: .5, arp: "seven", accent: .6, brightness: .55, open: .6, fill: true },
    { name: "Constellation", start: 64, drums: .8, bass: .7, chords: .5, melody: "A", arp: "five", accent: .4, pad: .45, double: .25, fill: true },
    { name: "Unfold", start: 80, harmony: "B", drums: .5, bass: .55, chords: .5, melody: "B", arp: "seven", accent: .3 },
    { name: "On the Desk", start: 88, harmony: "end", groove: "still", chords: .6, melody: "end", arp: "unfold", accent: .38, brightness: .7 },
  ],
};
export const score = {
  sound: { chords: "felt", lead: "vibes", accent: "glass", room: .77, roomVolume: -2.5, echo: .45, kickVolume: -17, bassVolume: -18, chordsVolume: -1, leadVolume: 0 }, arpLength: 1,
  harmony: {
    A: ["A1 C4 E4 G4 B4", "F2 C4 E4 A4 B4", "C2 B3 D4 E4 G4", "E2 B3 D4 G#4 A4", "A1 C4 E4 G4 B4", "D2 C4 E4 F4 A4", "F2 C4 E4 G4 A4", "E2 B3 D4 G#4 B4"],
    B: ["C2 E3 G3 B3 D4", "G1 D3 G3 A3 B3", "F2 E3 G3 A3 C4", "F2 E3 G3 A3 C4", "D2 F3 A3 C4 E4", "G1 F3 A3 B3 D4", "C2 E3 G3 B3 D4", "E2 E3 G#3 B3 D4"],
    end: ["A1 C4 E4 G4 B4", "F2 C4 E4 A4 B4", "A1 C4 E4 A4 B4", "A1 C4 E4 A4 B4"],
  },
  melodies: {
    A: [
      "E5 - . B5 | . . A5 - | G5 - . E5 | - - . .",
      "C5 - . E5 | . . A5 - | B5 - A5 - | E5 - . .",
      ". G5 - D5 | . E5 - . | B4 - - - | D5 - E5 -",
      "G#5 - . E5 | . B4 - . | D5 - - - | . . . .",
      "E5 - . B5 | . . C6 - | B5 - A5 - | G5 - E5 -",
      "F5 - . E5 | . C5 - . | A4 - C5 - | E5 - . .",
      "G5 - A5 - | E5 - . C5 | . E5 - . | G5 - E5 -",
      "G#5 - E5 - | D5 - B4 - | E5 - - - | . . . .",
    ],
    variation: [
      "B5 - A5 G5 | . E5 . B4 | E5 - G5 - | A5 - . .",
      "A5 - E5 C5 | . B4 . C5 | E5 - - - | . . . .",
      "G5 - E5 D5 | . B4 . G4 | D5 - E5 - | G5 - B5 -",
      "G#5 - E5 D5 | . . . . | B4 - - - | . . E5 -",
      "E5 G5 B5 . | A5 - G5 E5 | B4 - E5 - | G5 - B5 -",
      "A5 F5 E5 . | C5 - A4 C5 | E5 - F5 - | A5 - . .",
      "G5 E5 C5 . | A4 - C5 E5 | G5 - A5 - | B5 - A5 -",
      "G#5 E5 D5 . | B4 - G#4 B4 | E5 - - - | . . . .",
    ],
    B: [
      "E5 - - - | G5 - - - | B5 - - - | D6 - - -",
      "B5 - - - | A5 - - - | G5 - - - | D5 - - -",
      "E5 - - - | A5 - - - | G5 - - - | E5 - - -",
      "C5 - - - | - - . . | . . . . | . . . .",
      "F5 - - - | E5 - - - | C5 - - - | A4 - - -",
      "B4 - - - | D5 - - - | F5 - - - | A5 - - -",
      "G5 - - - | E5 - - - | D5 - - - | B4 - - -",
      "G#4 - - - | B4 - - - | E5 - - - | . . . .",
    ],
    end: ["B5 - - - | A5 - - - | G5 - - - | E5 - - -", "C5 - - - | E5 - - - | A5 - - - | . . . .", "A5 - - - | - - - - | . . . . | . . . .", ". . . . | . . . . | . . . . | . . . ."],
  },
  arps: { seven: [0, null, 2, 1, null, 3, null], five: [3, null, 1, null, 2], unfold: [0, null, null, null, 2, null, null] },
  grooves: {
    main: { kick: "x......o..x..... ...x....x.....o.", snare: "....x......o.x.. ....x.......x...", hat: "x..ox.o...x.ox.. .ox...x.ox..o.x.", rim: "..o......o......", bass: "r---..o-..f-.... ..r-....o---..c-", comp: "x........o..x...", chordLength: 5, fill: { snare: "............x..o", rim: ".............xx." } },
    fracture: { kick: "x..o......x..o.. ....x..o..x.....", snare: "......x.....x... ....x....o..x...", hat: "x.ox..o.x..ox.o.", rim: "...x.....x....o.", bass: "r-..o-....f-..r- ..r-..f-..o-..c-", comp: "...x...o..x.....", chordLength: 2, fill: { rim: "............x.xx" } },
    still: { bass: "r---------------", comp: "x.......o.......", chordLength: 7 },
  },
};
export const load = () => loadArrangement(score);
export const createSong = () => createArrangement(info, score);
