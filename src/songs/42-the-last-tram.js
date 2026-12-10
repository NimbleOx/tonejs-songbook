import { createArrangement, loadArrangement } from "../lib/arranged-song.js";

// F# minor dub techno. Short chords leave space for dotted-eighth echoes;
// a sparse three-note hook only becomes a complete melody after the breakdown.
export const info = {
  title: "The Last Tram", style: "Dub techno", bpm: 126, swing: .06,
  description: "F#-minor chord echoes and a patient sub-bass pulse, with a three-note night-tram motif that opens into a full melody after the station break.",
  tags: ["night", "dark", "dance", "hypnotic", "astra-6-2-high"], length: 144,
  sections: [
    { name: "Empty Platform", start: 0, groove: "air", chords: .65, arp: "signal", accent: .35, brightness: .45, open: .2 },
    { name: "Rails", start: 16, groove: "rails", drums: .6, bass: .7, chords: .6, melody: "motif", brightness: .6, open: .15, fill: true },
    { name: "City in Glass", start: 32, drums: .8, bass: .8, chords: .65, melody: "motif", arp: "signal", accent: .3, pad: .3, brightness: .75, open: .25, fill: true },
    { name: "Station Without a Name", start: 64, harmony: "B", groove: "air", chords: .7, melody: "B", bass: .4, pad: .5, brightness: .5 },
    { name: "Doors Close", start: 80, harmony: "B", groove: "rails", drums: .6, bass: .65, chords: .6, arp: "signal", accent: .45, brightness: .4, open: .6, fill: true },
    { name: "Between Stations", start: 95, harmony: "suspension", groove: "rest", chords: .76, brightness: .9 },
    { name: "Last Connection", start: 96, drums: .85, bass: .8, chords: .65, melody: "A", arp: "signal", accent: .35, pad: .4, brightness: 1, fill: true },
    { name: "Beyond the River", start: 120, harmony: "B", drums: .7, bass: .75, chords: .6, melody: "B", pad: .5, brightness: .85, fill: true },
    { name: "Terminus", start: 136, harmony: "end", groove: "air", chords: .6, melody: "end", arp: "signal", accent: .25, brightness: .6, open: -.25 },
  ],
};
export const score = {
  sound: { chords: "analog", lead: "reed", accent: "glass", room: .88, echo: .65, chordEcho: .85, feedback: .48, delay: "8n.", bassWave: "sine", bassVolume: -16, leadVolume: -2 },
  harmony: {
    A: ["F#1 A3 C#4 E4 G#4", "F#1 A3 C#4 E4 G#4", "D2 A3 C#4 E4 F#4", "D2 A3 C#4 E4 F#4", "A1 G#3 B3 C#4 E4", "E2 G#3 B3 D4 F#4", "B1 A3 C#4 D4 F#4", "C#2 G#3 B3 D4 E#4"],
    B: ["D2 F#3 A3 C#4 E4", "E2 G#3 B3 D4 F#4", "A1 G#3 B3 C#4 E4", "A1 G#3 B3 C#4 E4", "B1 A3 C#4 D4 F#4", "D2 A3 C#4 E4 F#4", "C#2 G#3 B3 D4 F#4", "C#2 G#3 B3 D4 E#4"],
    suspension: ["C#2 G#3 B3 D4 E#4"],
    end: ["D2 A3 C#4 E4 F#4", "C#2 G#3 B3 D4 E#4", "F#1 A3 C#4 E4 G#4", "F#1 A3 C#4 E4 G#4"],
  },
  melodies: {
    motif: [". . C#5 - | - - . . | E5 - - - | G#5 - - -", ". . . . | . . . . | . . . . | . . . .", ". . C#5 - | - - . . | E5 - - - | F#5 - - -", ". . . . | . . . . | . . . . | . . . .", ". . B4 - | - - . . | C#5 - - - | E5 - - -", ". . . . | . . . . | F#5 - - - | D5 - - -", ". . C#5 - | - - . . | D5 - - - | F#5 - - -", "E#5 - - - | - - . . | . . . . | . . . ."],
    A: ["C#5 - - - | E5 - - - | G#5 - F#5 - | E5 - C#5 -", "B4 - - - | C#5 - - - | E5 - - - | . . . .", "C#5 - - - | E5 - F#5 - | A5 - G#5 - | F#5 - E5 -", "C#5 - - - | A4 - - - | F#4 - - - | . . . .", "B4 - - - | C#5 - E5 - | G#5 - E5 - | C#5 - B4 -", "G#4 - - - | B4 - D5 - | F#5 - E5 - | D5 - B4 -", "C#5 - - - | D5 - F#5 - | A5 - F#5 - | D5 - C#5 -", "B4 - - - | G#4 - - - | E#5 - - - | . . . ."],
    B: ["A4 - - - | C#5 - - - | E5 - - - | F#5 - - -", "G#5 - - - | F#5 - E5 - | D5 - - - | B4 - - -", "C#5 - - - | E5 - - - | G#5 - - - | B5 - - -", "A5 - - - | G#5 - E5 - | C#5 - - - | . . . .", "D5 - - - | F#5 - - - | A5 - - - | F#5 - D5 -", "C#5 - - - | E5 - - - | F#5 - - - | A5 - F#5 -", "F#5 - - - | D5 - - - | B4 - - - | G#4 - - -", "E#5 - - - | D5 - - - | C#5 - - - | . . . ."],
    end: ["C#5 - - - | E5 - - - | F#5 - - - | . . . .", "E#5 - - - | D5 - - - | C#5 - - - | . . . .", "C#5 - - - | E5 - - - | F#5 - - - | - - - -", ". . . . | . . . . | . . . . | . . . ."],
  },
  arps: { signal: [0, null, null, null, null, null, 2, null, null, null, null, null, 3, null, null, null] },
  grooves: {
    main: { kick: "x...x...x...x...", snare: "....o.......o...", hat: "..x...x...x...xo", rim: ".......o......o.", bass: "r--...f-r--...o-", comp: "..x...o....x....", chordLength: .8, fill: { rim: "............o.ox" } },
    rest: { comp: "x...............", chordLength: .8 },
    rails: { kick: "x...x...x...x...", hat: "..o...o...o...o.", bass: "r---..f-r---..c-", comp: "..x.......x.....", chordLength: 1.2, fill: { rim: "............x..o" } },
    air: { bass: "r---------------", comp: "x.........o.....", chordLength: 4 },
  },
};
export const load = () => loadArrangement(score);
export const createSong = () => createArrangement(info, score);
