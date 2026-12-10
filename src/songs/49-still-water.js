import { createArrangement, loadArrangement } from "../lib/arranged-song.js";

// Ambient in Ab major, no drums. Soft piano swells and a deep sine drone carry
// a dreamy bell melody that drifts like light on water; the middle dips into
// the relative minor before the surface settles for good.
export const info = {
  title: "Still Water", style: "Ambient", bpm: 68, swing: 0,
  description: "Drumless ambient in Ab major: soft piano swells, a deep sine drone and a dreamy bell melody drift like light on still water, dipping into the relative minor before settling.",
  tags: ["chill", "dreamy", "cinematic", "qwen-4-35b"], length: 80,
  sections: [
    { name: "Surface", start: 0, groove: "still", chords: .5, pad: .62, brightness: .5 },
    { name: "Drift", start: 16, groove: "still", chords: .52, melody: "A", pad: .5, brightness: .62 },
    { name: "Deep Current", start: 48, harmony: "B", groove: "ripple", chords: .55, melody: "B", pad: .52, brightness: .55 },
    { name: "Stillness", start: 64, harmony: "end", groove: "still", chords: .5, melody: "end", pad: .55, brightness: .72 },
  ],
};
export const score = {
  sound: { chords: "felt", lead: "vibes", accent: "mallet", pad: "strings", bassWave: "sine", room: .85, echo: .45, chordEcho: .35, feedback: .3, delay: "8n." },
  harmony: {
    // Ab major: I – vi – IV – ii, lush ninths that keep the surface glowing
    A: ["Ab2 C4 Eb4 G4 Bb4", "F2 Ab3 C4 Eb4 G4", "Db2 F3 Ab3 C4 Eb4", "Bb2 Db4 F4 Ab4 C5"],
    // The middle dips into the relative minor, F, and floats there
    B: ["F2 Ab3 C4 Eb4 G4", "Db2 F3 Ab3 C4 Eb4", "Ab2 C4 Eb4 G4 Bb4", "F2 Ab3 C4 Eb4 G4"],
    end: ["Ab2 C4 Eb4 G4 Bb4", "Db2 F3 Ab3 C4 Eb4", "F2 Ab3 C4 Eb4 G4", "Ab2 C4 Eb4 G4 Bb4"],
  },
  melodies: {
    // A slow, floating line — three notes a bar, each left to ring into the next
    A: [
      "Eb5 - - - C5 - - - Ab4 - - - - - - -",
      "C5 - - - Ab4 - - - F4 - - - - - - -",
      "F5 - - - Eb5 - - - Db5 - - - - - - -",
      "Db5 - - - F5 - - - Ab5 - - - - - - -",
      "G5 - - - Eb5 - - - C5 - - - - - - -",
      "Ab4 - - - C5 - - - Eb5 - - - - - - -",
      "F5 - - - Eb5 - - - C5 - - - - - - -",
      "Db5 - - - C5 - - - Bb4 - - - - - - -",
    ],
    // The deep current's darker, leaning line over the minor fall
    B: [
      "C5 - - - Eb5 - - - F5 - - - - - - -",
      "Ab4 - - - C5 - - - Db5 - - - - - - -",
      "Eb5 - - - G5 - - - Bb5 - - - - - - -",
      "C5 - - - Ab4 - - - F4 - - - - - - -",
      "Ab4 - - - C5 - - - Eb5 - - - - - - -",
      "F5 - - - Eb5 - - - Db5 - - - - - - -",
      "C5 - - - Eb5 - - - G5 - - - - - - -",
      "F5 - - - Eb5 - - - C5 - - - - - - -",
    ],
    end: [
      "Eb5 - - - C5 - - - Ab4 - - - - - - -",
      "F5 - - - Eb5 - - - Db5 - - - - - - -",
      "C5 - - - Eb5 - - - F5 - - - - - - -",
      "Ab4 - - - C5 - - - Eb5 - - - - - - -",
      "G5 - - - Eb5 - - - C5 - - - - - - -",
      "Db5 - - - C5 - - - Ab4 - - - - - - -",
      "C5 - - - Eb5 - - - G5 - - - - - - -",
      "Ab4 - - - - - - - - - - - - - . .",
    ],
  },
  grooves: {
    still: { bass: "r---------------", comp: "x...............", chordLength: 14 },
    ripple: { bass: "r-------o-------", comp: "x.....o.........", chordLength: 7 },
  },
};
export const load = () => loadArrangement(score);
export const createSong = () => createArrangement(info, score);
