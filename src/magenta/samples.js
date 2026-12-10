// Recorded instruments for the styles that want them, downloaded the first time
// a song needs them: the Salamander Grand Piano and the drum kits and drum
// machines Tone.js hosts, and guitar, basses, saxophone and trumpet from
// Nicholaus Brosowsky's tonejs-instruments (samples CC-BY 3.0). For each
// instrument, a note every few semitones: a Tone.Sampler bends the nearest one
// to the note it plays.
import * as Tone from "tone";

const TONE = "https://tonejs.github.io/audio";
const LIBRARY = "https://nbrosowsky.github.io/tonejs-instruments/samples";

export const SAMPLE_SETS = {
  piano: {
    base: `${TONE}/salamander/`,
    files: ["C3", "Ds3", "Fs3", "A3", "C4", "Ds4", "Fs4", "A4", "C5", "Ds5", "Fs5", "A5", "C6"],
    kb: 900,
  },
  guitar: {
    base: `${LIBRARY}/guitar-electric/`,
    files: ["E2", "A2", "C3", "Ds3", "Fs3", "A3", "C4", "Ds4", "Fs4", "A4", "C5", "Ds5", "Fs5", "A5"],
    kb: 1430,
  },
  bass: { base: `${LIBRARY}/bass-electric/`, files: ["E1", "As1", "E2", "As2", "E3"], kb: 1740 },
  upright: { base: `${LIBRARY}/contrabass/`, files: ["Fs1", "As1", "D2", "Fs2", "A2", "Cs3", "E3"], kb: 1660 },
  sax: { base: `${LIBRARY}/saxophone/`, files: ["E3", "G3", "As3", "Cs4", "E4", "G4", "As4", "Cs5", "E5", "G5"], kb: 1410 },
  trumpet: { base: `${LIBRARY}/trumpet/`, files: ["F3", "A3", "C4", "Ds4", "F4", "G4", "As4", "D5", "F5", "A5", "C6"], kb: 1550 },
  // Drum kits: one hit of each drum. Recorded kits, kits cut from breakbeats,
  // and drum machines (originally from Chromium's Web Audio drum machine demo)
  "acoustic-kit": drumKit("acoustic-kit", 45),
  "break-kit": drumKit("breakbeat13", 45),
  "break8-kit": drumKit("breakbeat8", 35),
  "techno-kit": drumKit("Techno", 39), // a techno drum machine
  "r8-kit": drumKit("R8", 21), // the Roland R-8
  "linn-kit": drumKit("LINN", 28), // the LinnDrum
  "kpr77-kit": drumKit("KPR77", 23), // the Korg KPR-77
  bongos: { base: `${TONE}/drum-samples/Bongos/`, files: ["tom1", "tom2", "tom3"], kb: 20 },
};

function drumKit(folder, kb) {
  return { base: `${TONE}/drum-samples/${folder}/`, files: ["kick", "snare", "hihat", "tom1", "tom2", "tom3"], kb };
}

const loading = new Map();
const loaded = new Set();

/** One instrument's samples as { "D#3": AudioBuffer, … } (or { kick: AudioBuffer, … } for a kit). */
export function loadSamples(name) {
  if (!loading.has(name)) {
    const { base, files } = SAMPLE_SETS[name];
    const promise = Promise.all(
      files.map(async (file) => {
        const response = await fetch(`${base}${file}.mp3`);
        if (!response.ok) throw new Error(`Sample ${name}/${file}: ${response.status}`);
        const buffer = await Tone.getContext().decodeAudioData(await response.arrayBuffer());
        // "Ds3" is D♯3 to Tone; drum names stay as they are
        return [/^[A-G]s?\d$/.test(file) ? file.replace("s", "#") : file, buffer];
      }),
    ).then(Object.fromEntries);
    promise.then(() => loaded.add(name), () => loading.delete(name));
    loading.set(name, promise);
  }
  return loading.get(name);
}

/** The sample sets a style plays */
export function samplesFor(style) {
  const { kit, bass, hook, chords } = style.sound;
  const drums = [kit?.samples, ...Object.values(kit?.from ?? {})];
  return [...new Set([...drums, bass.samples, hook.samples, chords.samples].filter(Boolean))];
}

/** All of a style's samples, as { piano: {…}, guitar: {…} }, for createRig() */
export async function loadStyleSamples(style) {
  const names = samplesFor(style);
  const sets = await Promise.all(names.map(loadSamples));
  return Object.fromEntries(names.map((name, i) => [name, sets[i]]));
}

/** Whether a style's samples have all downloaded */
export const samplesLoaded = (style) => samplesFor(style).every((name) => loaded.has(name));

/** About how much a style's samples weigh, in KB */
export const samplesSize = (style) => samplesFor(style).reduce((kb, name) => kb + SAMPLE_SETS[name].kb, 0);
