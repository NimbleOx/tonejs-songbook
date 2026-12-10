import { createArrangement, loadArrangement } from "../lib/arranged-song.js";

// Chamber miniature, G minor. A four-note falling line stays recognisable
// while the piano's register and the harmony move around it. No drum kit.
// Both hands are a recorded grand piano; the strings are still synthesized.
export const info = {
  title: "Ink on the Platform", style: "Chamber piano", bpm: 72, swing: 0,
  description: "A handwritten G-minor piano theme, soft string replies and a Bb-major clearing; the final page returns to the opening with a gentler ending.",
  tags: ["melancholy", "acoustic", "cinematic", "astra-6-2-high"], length: 72,
  sections: [
    { name: "Unsent Letter", start: 0, groove: "slow", chords: .6, melody: "A", bass: .3, brightness: .7 },
    { name: "Passing Trains", start: 8, chords: .6, bass: .4, melody: "A", arp: "rain", arpPart: "chords", accent: .38, pad: .3 },
    { name: "A Name Remembered", start: 24, harmony: "B", chords: .7, bass: .45, melody: "B", answer: "strings", accent: .55, pad: .4 },
    { name: "Ink Runs", start: 40, groove: "rush", chords: .6, bass: .5, melody: "variation", arp: "rain", arpPart: "chords", accent: .34, pad: .42, brightness: 1.15 },
    { name: "The Last Platform", start: 56, chords: .6, bass: .4, melody: "A", answer: "return", accent: .4, pad: .45 },
    { name: "Fold the Page", start: 64, harmony: "end", groove: "slow", chords: .55, bass: .25, melody: "end", brightness: .65 },
  ],
};
export const score = {
  sound: { chords: "piano", lead: "piano", bass: "piano", accent: "strings", room: .8, echo: .08, leadVolume: 2.5, bassVolume: -8, accentVolume: -.5, padVolume: -3 }, strum: .02, arpLength: 2.5,
  harmony: {
    A: ["G2 Bb3 D4 F4 A4", "Eb2 Bb3 D4 G4 Bb4", "Bb1 Bb3 D4 F4 A4", "F2 A3 C4 F4 G4", "C2 G3 Bb3 D4 Eb4", "G2 G3 Bb3 D4 F4", "A1 G3 A3 C4 Eb4", "D2 F#3 A3 C4 Eb4"],
    B: ["Bb1 A3 C4 D4 F4", "F2 A3 C4 F4 G4", "G2 Bb3 D4 F4 A4", "D2 A3 D4 F4 A4", "Eb2 G3 Bb3 D4 F4", "C2 G3 Bb3 D4 Eb4", "F2 A3 C4 Eb4 G4", "D2 A3 C4 F#4 A4"],
    end: ["Eb2 G3 Bb3 D4 F4", "D2 A3 C4 F#4 A4", "G2 Bb3 D4 G4 A4", "G2 Bb3 D4 G4 A4"],
  },
  melodies: {
    A: ["D5 - - - | C5 - Bb4 - | A4 - - - | G4 - - -", "Bb4 - - - | D5 - - - | G5 - F5 - | Eb5 - D5 -", "C5 - - - | Bb4 - A4 - | F4 - - - | D4 - - -", "A4 - - - | G4 - F4 - | C5 - - - | . . . .", "G5 - - - | F5 - Eb5 - | D5 - - - | C5 - - -", "D5 - - - | Bb4 - A4 - | G4 - - - | F4 - - -", "Eb5 - - - | D5 - C5 - | A4 - - - | G4 - - -", "F#4 - - - | A4 - C5 - | D5 - - - | . . . ."],
    B: ["F5 - - - | A5 - - - | Bb5 - A5 - | F5 - D5 -", "C5 - - - | A4 - - - | G4 - A4 - | C5 - F5 -", "D5 - - - | F5 - - - | A5 - G5 - | F5 - D5 -", "E5 - - - | D5 - - - | A4 - - - | . . . .", "Bb4 - - - | D5 - F5 - | G5 - - - | F5 - Eb5 -", "D5 - - - | C5 - Bb4 - | G4 - - - | Eb4 - - -", "A4 - C5 - | Eb5 - G5 - | F5 - Eb5 - | C5 - A4 -", "F#4 - A4 - | C5 - D5 - | Eb5 - D5 - | . . . ."],
    variation: ["D6 - C6 Bb5 | A5 - G5 - | D5 - F5 A5 | G5 - D5 -", "Bb5 - A5 G5 | F5 - Eb5 - | D5 - G5 Bb5 | D6 - Bb5 -", "C6 - Bb5 A5 | F5 - D5 - | Bb4 - D5 F5 | A5 - F5 -", "A5 - G5 F5 | C5 - A4 - | G4 - A4 C5 | F5 - . .", "G5 - F5 Eb5 | D5 - C5 - | G4 - Bb4 D5 | Eb5 - G5 -", "D6 - Bb5 A5 | G5 - F5 - | D5 - Bb4 D5 | F5 - G5 -", "Eb5 - D5 C5 | A4 - G4 - | Eb4 - G4 A4 | C5 - Eb5 -", "F#5 - A5 - | C6 - D6 - | Eb6 - D6 - | A5 - . ."],
    end: ["G5 - - - | F5 - Eb5 - | D5 - - - | Bb4 - - -", "A4 - - - | C5 - - - | F#4 - - - | . . . .", "D5 - - - | Bb4 - A4 - | G4 - - - | - - - -", "G4 - - - | - - - - | . . . . | . . . ."],
  },
  answers: {
    strings: ["D4 - - - | - - - - | F4 - - - | - - - -", "C4 - - - | - - - - | A3 - - - | - - - -", "Bb3 - - - | - - - - | D4 - - - | - - - -", "F4 - - - | - - - - | D4 - - - | - - - -", "G4 - - - | - - - - | F4 - - - | - - - -", "Eb4 - - - | - - - - | D4 - - - | - - - -", "C4 - - - | - - - - | Eb4 - - - | - - - -", "F#4 - - - | - - - - | A4 - - - | - - - -"],
    return: ["Bb3 - - - | - - - - | D4 - - - | - - - -", "G4 - - - | - - - - | F4 - - - | - - - -", "F4 - - - | - - - - | D4 - - - | - - - -", "C4 - - - | - - - - | A3 - - - | - - - -", "Eb4 - - - | - - - - | G4 - - - | - - - -", "D4 - - - | - - - - | Bb3 - - - | - - - -", "C4 - - - | - - - - | Eb4 - - - | - - - -", "F#4 - - - | - - - - | D4 - - - | - - - -"],
  },
  arps: { rain: [null, null, null, 4, null, null, null, null, null, 5, null, null, null, null, null, null] },
  grooves: {
    main: { bass: "r-------f-------", comp: "x.....o.x.....o.", chordLength: 5 },
    slow: { bass: "r---------------", comp: "x.......o.......", chordLength: 7 },
    rush: { bass: "r-----f-o-----f-", comp: "x...o.x...o.x...", chordLength: 3 },
  },
};
export const load = () => loadArrangement(score);
export const createSong = () => createArrangement(info, score);
