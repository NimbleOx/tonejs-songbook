import { createArrangement, loadArrangement } from "../lib/arranged-song.js";

// Nocturnal deep house in F minor. A rolling sub-bass and a dreamy bell melody
// open like a flower over a slow i–VI–III–VII turn, bloom into a full warm
// groove after the breakdown, then dissolve back into the night.
export const info = {
  title: "Midnight Bloom", style: "Deep house", bpm: 122, swing: .05,
  description: "Nocturnal F-minor deep house: a rolling sub-bass and dreamy bell melody unfold from a whisper into full, warm groove, then dissolve back into the night.",
  tags: ["night", "bass-heavy", "dance", "groovy", "qwen-4-35b"], length: 128,
  sections: [
    { name: "After Hours", start: 0, groove: "air", chords: .5, pad: .55, brightness: .5 },
    { name: "Midnight Bloom", start: 8, groove: "main", drums: .8, bass: .82, chords: .5, melody: "A", fill: true },
    { name: "Held Breath", start: 40, harmony: "B", groove: "air", chords: .62, melody: "B", pad: .55, brightness: .6 },
    { name: "Rising", start: 56, groove: "build", drums: .6, bass: .6, chords: .42, brightness: .5, open: .9, fill: true },
    { name: "Full Bloom", start: 64, groove: "main", drums: .9, bass: .86, chords: .56, melody: "A", pad: .4, arp: "petal", accent: .4, fill: true },
    { name: "Still Warm", start: 104, harmony: "end", groove: "air", chords: .5, melody: "end", pad: .45, brightness: .7 },
  ],
};
export const score = {
  sound: { chords: "electric", lead: "vibes", accent: "marimba", pad: "strings", bassWave: "sawtooth", room: .62, echo: .4, chordEcho: .28, delay: "8n." },
  harmony: {
    // F minor: i – VI – III – VII, each a lush ninth that keeps the night glowing
    A: ["F2 Ab3 C4 Eb4 G4", "Db2 F3 Ab3 C4 Eb4", "Ab2 C4 Eb4 G4 Bb4", "Eb2 Gb3 Bb3 Db4 F4"],
    // The breakdown lifts into the relative major, Ab, and floats there
    B: ["Ab2 C4 Eb4 G4 Bb4", "Db2 F3 Ab3 C4 Eb4", "F2 Ab3 C4 Eb4 G4", "Eb2 Gb3 Bb3 Db4 F4"],
    end: ["F2 Ab3 C4 Eb4 G4", "Db2 F3 Ab3 C4 Eb4", "Ab2 C4 Eb4 G4 Bb4", "F2 Ab3 C4 Eb4 G4"],
  },
  melodies: {
    // A rising, falling line that leans on the chord tones and lets each phrase breathe
    A: [
      "C5 - - Eb5 - - F5 - - Eb5 - - - - - .",
      "Db5 - - - C5 - - Ab4 - - - - - - - .",
      "C5 - - Eb5 - - G5 - - Ab5 - - - - - .",
      "F5 - - Eb5 - - Db5 - - - - - - - . .",
      "G5 - - F5 - - Eb5 - - C5 - - - - - .",
      "Db5 - - F5 - - Ab5 - - F5 - - - - - .",
      "Eb5 - - G5 - - Ab5 - - G5 - - - - - .",
      "F5 - - Eb5 - - Db5 - - Bb4 - - - - - .",
    ],
    // The breakdown's airy answer, sung an octave of light over the lifted harmony
    B: [
      "Eb5 - - - G5 - - - Ab5 - - - G5 - - -",
      "F5 - - - Ab5 - - - Eb5 - - - C5 - - -",
      "C5 - - - Eb5 - - - F5 - - - G5 - - -",
      "Bb4 - - - Db5 - - - F5 - - - Eb5 - - -",
      "Ab5 - - - G5 - - - Eb5 - - - C5 - - -",
      "Db5 - - - F5 - - - Ab5 - - - F5 - - -",
      "G5 - - - F5 - - - Eb5 - - - C5 - - -",
      "Db5 - - - C5 - - - Bb4 - - - - - - -",
    ],
    end: [
      "C5 - - - Eb5 - - - F5 - - - - - - -",
      "Db5 - - - C5 - - - Ab4 - - - - - - -",
      "C5 - - - Eb5 - - - G5 - - - - - - -",
      "F5 - - - Eb5 - - - C5 - - - - - - -",
      "Ab4 - - - C5 - - - Eb5 - - - - - - -",
      "F5 - - - Eb5 - - - Db5 - - - - - - -",
      "Eb5 - - - G5 - - - Ab5 - - - - - - -",
      "F5 - - - Eb5 - - - C5 - - - - - - -",
    ],
  },
  arps: { petal: [0, null, 2, null, 3, null, 2, null, 1, null, 2, null, 4, null, 2, null] },
  grooves: {
    main: {
      kick: "x...x...x...x...", snare: "....x.......x...", hat: "..x...x...x...xo",
      bass: "r-..o-.fr-..r-f-", comp: "..x...o...x...o.", chordLength: 2,
      fill: { snare: "............x.ox", rim: ".............x.x" },
    },
    air: { bass: "r---------------", comp: "x...............", chordLength: 13 },
    build: {
      kick: "x.......x.......", snare: "....x.......x.ox", hat: "..x...x...x...x.",
      bass: "r--...f-r--...o-", comp: "..x...x...x...x.", fill: { snare: "............xxxx" },
    },
  },
};
export const load = () => loadArrangement(score);
export const createSong = () => createArrangement(info, score);
