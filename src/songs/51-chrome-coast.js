import { createArrangement, loadArrangement } from "../lib/arranged-song.js";

// Synthwave in D minor. A driving sawtooth bass and nostalgic analog chords
// carry a soaring retro melody down a neon coast; the middle lifts into the
// relative major before the drive returns for the run into sunset.
export const info = {
  title: "Chrome Coast", style: "Synthwave", bpm: 100, swing: 0,
  description: "Synthwave in D minor: a driving sawtooth bass, nostalgic analog chords and a soaring retro melody race down a neon coast at dusk, lifting once before the run into sunset.",
  tags: ["night", "uplifting", "retro", "dance", "qwen-4-35b"], length: 104,
  sections: [
    { name: "Chrome Coast", start: 0, groove: "air", chords: .5, pad: .55, arp: "shimmer", accent: .32, brightness: .5 },
    { name: "Drive", start: 8, groove: "main", drums: .8, bass: .82, chords: .5, melody: "A", fill: true },
    { name: "Neon Lift", start: 40, harmony: "B", groove: "lift", drums: .6, bass: .6, chords: .55, melody: "B", pad: .45, arp: "shimmer", accent: .35, fill: true },
    { name: "Return", start: 56, groove: "main", drums: .86, bass: .86, chords: .52, melody: "A", fill: true },
    { name: "Sunset", start: 88, harmony: "end", groove: "air", chords: .5, melody: "end", pad: .45, brightness: .72 },
  ],
};
export const score = {
  sound: { chords: "analog", lead: "reed", accent: "glass", pad: "strings", bassWave: "sawtooth", room: .7, echo: .45, chordEcho: .35, leadVolume: 3, delay: "8n." },
  harmony: {
    // D minor: i – VI – III – VII – i – VI – iv – v, the classic nostalgic turn
    A: ["D2 F3 A3 D4 F4", "Bb1 D3 F3 Bb3 D4", "F2 A3 C4 F4 A4", "C2 E3 G3 C4 E4",
        "D2 F3 A3 D4 F4", "Bb1 D3 F3 Bb3 D4", "G2 G3 Bb3 D4 F4", "A2 A3 C4 E4 G4"],
    // The lift brightens into F major (the relative major) and turns home
    B: ["F2 A3 C4 F4 A4", "D2 F3 A3 D4 F4", "Bb1 D3 F3 Bb3 D4", "C2 E3 G3 C4 E4"],
    end: ["D2 F3 A3 D4 F4", "Bb1 D3 F3 Bb3 D4", "F2 A3 C4 F4 A4", "D2 F3 A3 D4 F4"],
  },
  melodies: {
    // A descending, wistful line that climbs to a bright peak, then sighs home
    A: [
      "A4 - - F4 - - D4 - - - F4 - - - - -",
      "Bb4 - - A4 - - F4 - - - D4 - - - - -",
      "F4 - - A4 - - C5 - - - A4 - - - - -",
      "G4 - - E4 - - C4 - - - G4 - - - - -",
      "D5 - - C5 - - A4 - - - D5 - - - - -",
      "D5 - - F5 - - Bb5 - - - A5 - - - - -",
      "A5 - - F5 - - C5 - - - A4 - - - - -",
      "G4 - - E4 - - C4 - - - D4 - - - - -",
    ],
    // The lift's brighter answer, reaching up before it turns back
    B: [
      "A4 - - C5 - - F5 - - - C5 - - - - -",
      "D5 - - C5 - - A4 - - - F4 - - - - -",
      "Bb4 - - D5 - - F5 - - - D5 - - - - -",
      "G4 - - E4 - - C4 - - - G4 - - - - -",
      "C5 - - F5 - - A5 - - - F5 - - - - -",
      "A5 - - F5 - - D5 - - - F5 - - - - -",
      "Bb4 - - D5 - - F5 - - - Bb4 - - - - -",
      "G4 - - E4 - - C4 - - - D4 - - - - -",
    ],
    end: [
      "F4 - - A4 - - D5 - - - A4 - - - - -",
      "Bb4 - - A4 - - F4 - - - D4 - - - - -",
      "C5 - - A4 - - F4 - - - A4 - - - - -",
      "D4 - - F4 - - A4 - - - D5 - - - - -",
      "A4 - - F4 - - D4 - - - F4 - - - - -",
      "D4 - - F4 - - Bb4 - - - A4 - - - - -",
      "A4 - - C5 - - F5 - - - C5 - - - - -",
      "D4 - - - - - - - - - - - - - . .",
    ],
  },
  arps: { shimmer: [0, null, 2, null, 1, null, 3, null, 2, null, 1, null, 2, null, null, null] },
  grooves: {
    main: {
      kick: "x...x...x...x...", snare: "....x.......x...", hat: "x.x.x.x.x.x.x.x.",
      bass: "r.o.r.o.r.o.r.o.", comp: "..x...o...x...o.", chordLength: 2,
      fill: { snare: "............xxxx", tom: ".............x.x" },
    },
    lift: {
      kick: "x.......x.......", snare: "....x.......x...", hat: "x.x.x.x.x.x.x.x.",
      bass: "r-------o-------", comp: "x.......x.......", chordLength: 3.5,
    },
    air: { bass: "r---------------", comp: "x...............", chordLength: 13 },
  },
};
export const load = () => loadArrangement(score);
export const createSong = () => createArrangement(info, score);
