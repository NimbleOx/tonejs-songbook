// ─────────────────────────────────────────────────────────────
//  First Light: a lo-fi loop in A minor.
//
//  The drums, the upright bass and the vibraphone are recordings (see
//  src/lib/samples.js); the pad is a synthesizer.
//
//  Edit anything in here and save: the player swaps in the new
//  version while the music keeps playing (no reload needed).
// ─────────────────────────────────────────────────────────────
import * as Tone from "tone";
import { collector } from "../lib/music.js";
import { kit, loadSamples, sampler } from "../lib/samples.js";
export const info = {
  title: "First Light",
  description: "A lo-fi loop in A minor: soft drums, a warm pad and a wandering melody.",
  style: "Lo-fi loop", // a short label for the song list
  bpm: 84,
  tags: ["chill", "dreamy", "lo-fi", "opus-5-5-extra"],
  swing: 0.2, // 0 = straight, ~0.3 = lazy, applied to 16th notes
  // No length, so it loops until you stop it.
};

// The recordings the song plays; the player loads them before it starts.
export const load = () => Promise.all(["drums", "contrabass-pizz", "vibraphone"].map(loadSamples));

// Levels in dB of the recorded instruments: the first place to look when balancing.
const VOLUME = { kick: 4, snare: -22, hat: -16, bass: 0, vibes: -5 };

export function createSong() {
  // Everything we create goes through add() so it can be cleaned up
  // when you save this file (otherwise old and new versions would overlap).
  const { add, dispose } = collector();

  // ── Shared effects ────────────────────────────────────────
  const reverb = add(new Tone.Reverb({ decay: 5, wet: 0.35 }).toDestination());
  const delay = add(new Tone.FeedbackDelay({ delayTime: "8n.", feedback: 0.35, wet: 0.3 }).connect(reverb));

  // ── Drums ─────────────────────────────────────────────────
  // Muffled a little, like a sampled loop
  const drumTone = add(new Tone.Filter({ type: "lowpass", frequency: 7000, rolloff: -12 }).toDestination());
  const kick = add(kit("drums", { volume: VOLUME.kick }).connect(drumTone));
  const snare = add(kit("drums", { volume: VOLUME.snare }).connect(drumTone));
  snare.connect(reverb);
  const hat = add(kit("drums", { volume: VOLUME.hat }).connect(drumTone));

  // One character per 16th note: x = hit, o = soft hit, . = rest
  const drums = {
    kick:  "x......x..x.....",
    snare: "....x.......x..o",
    hat:   "x.o.x.o.x.o.x.oo",
  };

  const hit = (pattern, step) => ({ x: 1, o: 0.35 })[pattern[step]];

  add(
    new Tone.Sequence(
      (time, step) => {
        const k = hit(drums.kick, step);
        const s = hit(drums.snare, step);
        const h = hit(drums.hat, step);
        if (k) kick.play("kick", time, k);
        if (s) snare.play("snare", time, s);
        if (h) hat.play("hat", time, h);
      },
      [...Array(16).keys()], // steps 0..15
      "16n",
    ).start(0),
  );

  // ── Chords ────────────────────────────────────────────────
  // Am7 → Fmaj7 → Cmaj7 → G(add9), one chord per bar
  const chords = [
    ["A3", "C4", "E4", "G4"],
    ["F3", "A3", "C4", "E4"],
    ["G3", "C4", "E4", "B4"],
    ["G3", "B3", "D4", "A4"],
  ];

  const padFilter = add(new Tone.Filter(1200, "lowpass").connect(reverb));
  const pad = add(
    new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: "fatsawtooth", count: 3, spread: 20 },
      envelope: { attack: 0.4, decay: 0.5, sustain: 0.6, release: 2 },
      volume: -19,
    }).connect(padFilter),
  );

  add(
    new Tone.Sequence(
      (time, chord) => pad.triggerAttackRelease(chord, "1m", time),
      chords,
      "1m",
    ).start(0),
  );

  // ── Bass ──────────────────────────────────────────────────
  // A Part lists notes at exact times: "bar:beat:sixteenth"
  const bass = add(sampler("contrabass-pizz", { release: 0.3, volume: VOLUME.bass }).toDestination());

  const bassPart = add(
    new Tone.Part(
      (time, note) => bass.triggerAttackRelease(note.pitch, note.dur, time),
      [
        { time: "0:0:0", pitch: "A1", dur: "4n." },
        { time: "0:1:3", pitch: "A1", dur: "8n" },
        { time: "0:2:2", pitch: "E2", dur: "8n" },
        { time: "1:0:0", pitch: "F1", dur: "4n." },
        { time: "1:1:3", pitch: "F1", dur: "8n" },
        { time: "1:2:2", pitch: "C2", dur: "8n" },
        { time: "2:0:0", pitch: "C2", dur: "4n." },
        { time: "2:1:3", pitch: "C2", dur: "8n" },
        { time: "2:2:2", pitch: "G1", dur: "8n" },
        { time: "3:0:0", pitch: "G1", dur: "4n." },
        { time: "3:1:3", pitch: "G1", dur: "8n" },
        { time: "3:2:2", pitch: "B1", dur: "8n" },
      ],
    ),
  );
  bassPart.loop = true;
  bassPart.loopEnd = "4m";
  bassPart.start(0);

  // ── Melody (generative) ───────────────────────────────────
  // A random walk over the A minor pentatonic scale. Every 8th note
  // it *might* play (probability), stepping up or down from the last note.
  const scale = ["A4", "C5", "D5", "E5", "G5", "A5", "C6"];
  let index = 2;

  const lead = add(sampler("vibraphone", { release: 0.8, volume: VOLUME.vibes }).connect(delay));

  const melody = add(
    new Tone.Loop((time) => {
      const move = [-2, -1, 1, 2][Math.floor(Math.random() * 4)];
      index = Math.min(scale.length - 1, Math.max(0, index + move));
      lead.triggerAttackRelease(scale[index], "16n", time, 0.5 + Math.random() * 0.5);
    }, "8n"),
  );
  melody.probability = 0.35;
  melody.humanize = true;
  melody.start("4m"); // comes in after the first 4 bars

  // Called before a new version of this file takes over.
  return dispose;
}
