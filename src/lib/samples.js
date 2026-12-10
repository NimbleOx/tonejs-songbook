// Recorded instruments, played with Tone.Sampler. The audio lives in public/samples/.
//
// A song that uses one exports load() (see the README), and the player waits for it
// before building the song. Each instrument loads once; every later copy of a song
// (a section jump or a save rebuilds it) reuses the same audio, so it's ready at once.
import * as Tone from "tone";

const notesEveryMinorThird = (from, to) => {
  const notes = [];
  for (let midi = Tone.Frequency(from).toMidi(); midi <= Tone.Frequency(to).toMidi(); midi += 3) {
    notes.push(Tone.Frequency(midi, "midi").toNote());
  }
  return notes;
};

const LIBRARY = {
  // Salamander Grand Piano (a Yamaha C5) by Alexander Holm, CC BY 3.0: see
  // public/samples/piano/README.md. One note every minor third, so the sampler
  // never repitches a recording by more than a semitone and a half.
  piano: { folder: "samples/piano/", notes: notesEveryMinorThird("A0", "C8") },
};

const fileOf = (note) => `${note.replace("#", "s")}.mp3`; // D#4 → Ds4.mp3
const loading = new Map(); // instrument → promise of its buffers
const loaded = new Map(); // instrument → { note: AudioBuffer }

/** Starts loading an instrument (once) and resolves when it can play. */
export function loadSamples(name) {
  if (!LIBRARY[name]) throw new Error(`No sampled instrument called "${name}"`);
  if (!loading.has(name)) {
    const { folder, notes } = LIBRARY[name];
    const base = import.meta.env.BASE_URL + folder;
    const promise = Promise.all(notes.map((note) => Tone.ToneAudioBuffer.fromUrl(base + fileOf(note)))).then(
      (buffers) => {
        // Keep the raw AudioBuffers: a Sampler disposes the ToneAudioBuffers it's
        // given, which would empty them for the next copy of the song.
        loaded.set(name, Object.fromEntries(notes.map((note, i) => [note, buffers[i].get()])));
      },
    );
    promise.catch(() => loading.delete(name)); // so pressing Play again retries
    loading.set(name, promise);
  }
  return loading.get(name);
}

/** A Tone.Sampler for an instrument that has finished loading. */
export function sampler(name, options = {}) {
  const urls = loaded.get(name);
  if (!urls) throw new Error(`The ${name} samples haven't loaded: export load() from the song (see the README).`);
  return new Tone.Sampler({ urls, ...options });
}
