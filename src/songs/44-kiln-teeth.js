import { createArrangement, loadArrangement } from "../lib/arranged-song.js";

export const info = {
  title: "Kiln Teeth", style: "Warehouse techno", bpm: 138, length: 128,
  description: "A square bass gnaws at the gaps between four-on-the-floor kicks. Three iron taps keep slipping past it until the whole room lands on E.",
  tags: ["dark", "bass-heavy", "dance", "hypnotic", "astra-6-2-high"],
  sections: [
    { name: "Pilot Light", start: 0, groove: "pilot", drums: .64, bass: .74, arp: "teeth", accent: .4 },
    { name: "Feed", start: 8, drums: .88, bass: .93, chords: .43, brightness: .52, open: .25 },
    { name: "Iron Choir", start: 24, drums: .96, bass: .98, chords: .55, arp: "teeth", melody: "iron", fill: true },
    { name: "White Heat", start: 48, groove: "hammer", drums: .98, bass: .98, chords: .52, melody: "flare" },
    { name: "Banked Coals", start: 64, harmony: "ash", groove: "pilot", chords: .48, bass: .65, pad: .55, melody: "ash", brightness: .65 },
    { name: "Bellows", start: 80, groove: "hammer", drums: .82, bass: .9, arp: "teeth", chords: .42, brightness: .45, open: .8, fill: true },
    { name: "Tap the Furnace", start: 96, drums: .98, bass: 1, chords: .64, arp: "teeth", melody: "flare", fill: true },
    { name: "Black Iron", start: 120, harmony: "home", groove: "pilot", drums: .55, bass: .8, melody: "iron", brightness: .72, open: -.28 },
  ],
};

export const score = {
  sound: { bassWave: "square", bassVolume: -11, kickVolume: -12, chords: "brass",
    lead: "analog", accent: "mallet", room: .44, echo: .17, bassFilterEnvelope: { baseFrequency: 98, octaves: 2.8, decay: .105 } },
  harmony: {
    A: ["E1 G3 B3 D4", "E1 F3 B3 D4", "E1 G3 B3 E4", "E1 A3 C4 D4"],
    ash: ["C2 G3 B3 E4", "A1 G3 C4 E4", "F1 A3 C4 E4", "E1 G3 B3 E4"],
    home: ["E1 G3 B3 E4"],
  },
  melodies: {
    iron: ["E4 - . . | . . . . | . G4 - . | F4 - . .", ". . . . | . . B3 - | . . . . | . . . ."],
    flare: ["E4 - . B4 | - . G4 - | . F4 E4 - | . . . .", ". . E4 - | . . F4 G4 | B4 - - - | . . . .",
      "E5 - - - | . B4 - . | G4 - F4 - | . . . .", "A4 - . . | . C5 - . | B4 - - - | . . F4 -"],
    ash: ["G4 - - - | - - E4 - | . . . . | B3 - - -", "C4 - - - | - - . . | . E4 - - | - - . .",
      "A4 - - - | G4 - E4 - | F4 - - - | . . . .", "B3 - - - | E4 - - - | - - - - | . . . ."],
  },
  arps: { teeth: [0, null, null, 2, null, null, 1] },
  grooves: {
    main: { kick: "x...x...x...x...", snare: "....o.......x...", hat: "..x...x...x...xo", tom: ".......o......x.",
      bassLine: [" . E1 E2 . | . E1 - G1 | . E1 E2 . | . F1 - .", ". E1 E2 . | . E1 - . | . G1 F1 . | E1 - . B1"],
      comp: "...x......o..x..", chordLength: 1, fill: { tom: "............x.ox" } },
    hammer: { kick: "x...x...x...x...", rim: "...x..o....x..o.", snare: "....x.......x...", hat: "..x...xo..x...x.",
      bassLine: ["E1 - . E1 | - . B1 - | . E2 - . | G1 . F1 .", "E1 - . E1 | - . G1 - | . F1 - . | B1 - - ."],
      comp: "......x.......x.", chordLength: 1.3, fill: { snare: "............x.xx" } },
    pilot: { kick: "x.......x.......", rim: "......o.......x.", comp: "x...............", chordLength: 8, bass: "r-------..o-..f-" },
  },
};
export const load = () => loadArrangement(score);
export const createSong = () => createArrangement(info, score);
