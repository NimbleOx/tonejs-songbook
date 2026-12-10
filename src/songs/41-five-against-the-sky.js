import { createArrangement, loadArrangement } from "../lib/arranged-song.js";

// The title is a rhythmic idea, not a meter change: a five-sixteenth ostinato
// moves across 4/4 bars. The melody remains singable above the shifting accent.
export const info = {
  title: "Five Against the Sky", style: "Cinematic electronica", bpm: 100, swing: 0,
  description: "A five-step mallet ostinato crosses a steady four-beat pulse; a C-minor brass theme grows through an Eb-major clearing into a broad final ascent.",
  tags: ["epic", "cinematic", "hypnotic", "astra-6-2-high"], length: 112,
  sections: [
    { name: "An Unsteady Horizon", start: 0, groove: "pulse", chords: .45, arp: "five", accent: .6, bass: .4, brightness: .6, open: .25 },
    { name: "First Climb", start: 8, groove: "pulse", drums: .55, bass: .65, chords: .45, melody: "A", arp: "five", accent: .4, pad: .4, fill: true },
    { name: "Weather Front", start: 24, drums: .75, bass: .75, chords: .55, melody: "A", arp: "five", accent: .5, pad: .65, fill: true },
    { name: "Above the Cloud", start: 40, harmony: "B", groove: "air", chords: .65, bass: .4, melody: "B", pad: .5, brightness: .8 },
    { name: "Steps in the Ice", start: 56, groove: "pulse", drums: .45, bass: .6, chords: .45, arp: "ten", accent: .65, pad: .3, brightness: .5, open: .7, fill: true },
    { name: "The Ascent", start: 72, drums: .85, bass: .8, chords: .6, melody: "summit", arp: "five", accent: .42, pad: .55, fill: true },
    { name: "Five Points of Light", start: 88, harmony: "B", drums: .8, bass: .75, chords: .6, melody: "B", arp: "ten", accent: .4, pad: .75, double: .3, fill: true },
    { name: "Horizon Holds", start: 104, harmony: "end", groove: "air", chords: .6, bass: .35, melody: "end", pad: .5, arp: "five", accent: .2 },
  ],
};
export const score = {
  sound: { chords: "strings", lead: "horn", accent: "marimba", room: .8, echo: .4, leadVolume: 1, chordsVolume: -3.5, padVolume: -4, bassVolume: -17, kickVolume: -15 }, arpLength: 1.4,
  harmony: {
    A: ["C2 G3 Bb3 D4 Eb4", "Ab1 G3 Bb3 C4 Eb4", "Eb2 G3 Bb3 D4 F4", "Bb1 F3 Bb3 C4 D4", "C2 G3 Bb3 D4 Eb4", "F1 Ab3 C4 Eb4 G4", "Ab1 G3 Bb3 C4 Eb4", "G1 F3 Ab3 B3 D4"],
    B: ["Eb2 G3 Bb3 D4 F4", "Bb1 F3 Bb3 D4 F4", "Ab1 G3 Bb3 C4 Eb4", "Eb2 G3 Bb3 D4 F4", "F1 Ab3 C4 Eb4 G4", "Bb1 Ab3 C4 D4 F4", "Eb2 G3 Bb3 D4 G4", "G1 F3 Ab3 B3 D4"],
    end: ["Ab1 G3 Bb3 C4 Eb4", "G1 F3 Ab3 B3 D4", "C2 G3 C4 D4 Eb4", "C2 G3 C4 D4 Eb4"],
  },
  melodies: {
    A: ["G4 - - - | C5 - - - | D5 - Eb5 - | G5 - - -", "Eb5 - - - | C5 - Bb4 - | Ab4 - - - | . . . .", "Bb4 - - - | Eb5 - - - | F5 - G5 - | Bb5 - - -", "A5 - Bb5 - | F5 - - - | D5 - - - | . . . .", "G4 - C5 - | D5 - Eb5 - | G5 - - - | Bb5 - G5 -", "Ab5 - G5 - | F5 - Eb5 - | C5 - - - | Ab4 - - -", "G4 - Bb4 - | C5 - Eb5 - | G5 - - - | Eb5 - C5 -", "B4 - - - | D5 - - - | G5 - - - | . . . ."],
    B: ["G5 - - - | F5 - Eb5 - | D5 - - - | Bb4 - - -", "D5 - - - | F5 - - - | Bb5 - - - | A5 - Bb5 -", "Ab5 - - - | G5 - Eb5 - | C5 - - - | Bb4 - C5 -", "D5 - - - | Eb5 - - - | G5 - - - | . . . .", "C6 - - - | Bb5 - Ab5 - | G5 - - - | F5 - - -", "F5 - - - | D5 - - - | C5 - Bb4 - | Ab4 - - -", "G4 - Bb4 - | D5 - Eb5 - | F5 - G5 - | Bb5 - - -", "B5 - - - | G5 - F5 - | D5 - - - | . . . ."],
    summit: ["C5 - D5 Eb5 | G5 - - - | Bb5 - G5 - | C6 - - -", "Bb5 - Ab5 G5 | Eb5 - - - | C5 - Eb5 - | G5 - - -", "Eb5 - F5 G5 | Bb5 - - - | D6 - Bb5 - | Eb6 - - -", "D6 - C6 Bb5 | F5 - - - | D5 - F5 - | Bb5 - - -", "G5 - Bb5 C6 | D6 - Eb6 - | D6 - C6 - | Bb5 - G5 -", "Ab5 - C6 - | Eb6 - C6 - | Ab5 - G5 - | F5 - Eb5 -", "G5 - Ab5 Bb5 | C6 - Eb6 - | G6 - - - | - - . .", "B5 - G5 - | F5 - D5 - | G5 - - - | . . . ."],
    end: ["Eb5 - - - | C5 - - - | Bb4 - - - | Ab4 - - -", "B4 - - - | D5 - - - | G4 - - - | . . . .", "C5 - - - | Eb5 - - - | D5 - C5 - | - - - -", "C5 - - - | - - - - | . . . . | . . . ."],
  },
  arps: { five: [0, null, 2, null, 3], ten: [0, null, 1, null, 2, 3, null, 2, null, 1] },
  grooves: {
    main: { kick: "x.......x..o....", snare: "........x.......", hat: "x...o...x...o...", tom: "...o..x......o..", bass: "r-----f-r---o---", comp: "x.......x.......", chordLength: 7, fill: { tom: "............x.ox", snare: "............o.o." } },
    pulse: { kick: "x.......o.......", tom: "......o.......o.", bass: "r-------f-------", comp: "x.......o.......", chordLength: 7, fill: { tom: "............x.ox" } },
    air: { bass: "r---------------", comp: "x...............", chordLength: 14 },
  },
};
export const load = () => loadArrangement(score);
export const createSong = () => createArrangement(info, score);
