import { createArrangement, loadArrangement } from "../lib/arranged-song.js";

// Cinematic in Bb major. Soft piano and swelling strings carry a soaring
// melody from a quiet dawn into a radiant, full-bodied climax, then let the
// light fade — an aurora gathering, breaking over the horizon, and settling.
export const info = {
  title: "Aurora", style: "Cinematic", bpm: 88, swing: 0,
  description: "Cinematic Bb-major arc: soft piano and swelling strings lift a soaring melody from a quiet dawn into a radiant climax, then let the light slowly fade.",
  tags: ["epic", "cinematic", "uplifting", "qwen-4-35b"], length: 96,
  sections: [
    { name: "Aurora", start: 0, groove: "swell", chords: .5, pad: .62, brightness: .5 },
    { name: "First Light", start: 16, groove: "pulse", drums: .5, bass: .55, chords: .5, melody: "A", pad: .5, fill: true },
    { name: "Radiant", start: 48, groove: "climb", drums: .72, bass: .72, chords: .55, melody: "B", pad: .55, fill: true },
    { name: "Afterglow", start: 80, harmony: "end", groove: "swell", chords: .5, melody: "end", pad: .5, brightness: .72 },
  ],
};
export const score = {
  sound: { kit: true, chords: "felt", lead: "violin", accent: "glass", pad: "strings", bassWave: "sine", room: .85, echo: .4, chordEcho: .3, leadVolume: 1.2, delay: "8n." },
  harmony: {
    // Bb major: I – vi – IV – V – I – IV – vi – V, an open, hopeful turn
    A: ["Bb2 D3 F3 A3 C4", "G2 Bb3 D4 F4 A4", "Eb2 G3 Bb3 D4 F4", "F2 A3 C4 F4 A4",
        "Bb2 D3 F3 A3 C4", "Eb2 G3 Bb3 D4 F4", "G2 Bb3 D4 F4 A4", "F2 A3 C4 F4 A4"],
    end: ["Bb2 D3 F3 A3 C4", "Eb2 G3 Bb3 D4 F4", "F2 A3 C4 F4 A4", "Bb2 D3 F3 A3 C4"],
  },
  melodies: {
    // The dawn theme: a rising line that gathers height, then breathes out
    A: [
      "F4 - - A4 - - D5 - - - C5 - - - - -",
      "Bb4 - - G4 - - F4 - - - D4 - - - - -",
      "G4 - - Bb4 - - D5 - - - Eb5 - - - - -",
      "C5 - - A4 - - F4 - - - A4 - - - - -",
      "D5 - - F5 - - A5 - - - Bb5 - - - - -",
      "G5 - - F5 - - Eb5 - - - D5 - - - - -",
      "Bb4 - - D5 - - F5 - - - G5 - - - - -",
      "F5 - - C5 - - A4 - - - F4 - - - - -",
    ],
    // The radiant climax: the theme lifted an octave of light, soaring to its peak
    B: [
      "D5 - - F5 - - A5 - - - Bb5 - - - - -",
      "Bb5 - - A5 - - G5 - - - F5 - - - - -",
      "G5 - - Bb5 - - D6 - - - Bb5 - - - - -",
      "A5 - - F5 - - C5 - - - F5 - - - - -",
      "F5 - - A5 - - C6 - - - Bb5 - - - - -",
      "G5 - - F5 - - Eb5 - - - D5 - - - - -",
      "Bb4 - - D5 - - F5 - - - G5 - - - - -",
      "A4 - - C5 - - F5 - - - A4 - - - - -",
    ],
    end: [
      "F4 - - A4 - - D5 - - - C5 - - - - -",
      "Bb4 - - G4 - - F4 - - - D4 - - - - -",
      "C5 - - A4 - - F4 - - - A4 - - - - -",
      "D5 - - C5 - - A4 - - - F4 - - - - -",
      "F4 - - A4 - - D5 - - - C5 - - - - -",
      "Bb4 - - G4 - - F4 - - - D4 - - - - -",
      "C5 - - A4 - - F4 - - - A4 - - - - -",
      "Bb4 - - - - - - - - - - - - - . .",
    ],
  },
  grooves: {
    swell: { bass: "r---------------", comp: "x...............", chordLength: 14 },
    pulse: {
      kick: "x.......x.......", tom: "......o.......o.", bass: "r-------f-------",
      comp: "x.......o.......", chordLength: 7, fill: { tom: "............x.ox" },
    },
    climb: {
      kick: "x.......x.......", snare: "....o.......o...", tom: "..o...o...o...o.",
      bass: "r--...f-r--...o-", comp: "..x...x...x...x.", chordLength: 3,
      fill: { snare: "............o.ox", tom: ".............x.x" },
    },
  },
};
export const load = () => loadArrangement(score);
export const createSong = () => createArrangement(info, score);
