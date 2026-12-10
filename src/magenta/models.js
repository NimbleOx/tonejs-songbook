// Magenta's models, downloaded the first time they're needed.
//
// Both are MusicVAEs from Google's Magenta project: a model that learned to
// squeeze a 2-bar pattern into 256 numbers (a point in its "latent space") and
// back. Any point decodes to a pattern, so the page can ask for
//   ideas       random points: new patterns
//   variations  points near a pattern's own: patterns like it
//   morph       the points on a line between two patterns: one turning into the other
//
// The random points come from a seeded generator, and decoding picks the most
// likely pattern at each point (no temperature), so the same seed always gives
// the same patterns. Wildness scales how far from the middle of the space the
// points land: further out, the patterns get stranger.
//
// Only the model code is imported, not Magenta's own player, so Magenta's
// bundled copy of Tone.js (an older version than ours) never loads.

const CHECKPOINTS = "https://storage.googleapis.com/magentadata/js/checkpoints/music_vae";

// About 18 MB each, downloaded from Google the first time
export const MODELS = {
  // 2-bar drum grooves on 9 drums: kick, snare, two hats, three toms, crash, ride
  drums: { checkpoint: `${CHECKPOINTS}/drums_2bar_lokl_small` },
  // 2-bar monophonic melodies, used here for both the bass line and the hook
  melody: { checkpoint: `${CHECKPOINTS}/mel_2bar_small` },
  // GrooVAE (about 16 MB), which learned from drummers playing an electronic
  // kit: given where a pattern's hits are, it says how a drummer would play
  // them, how early or late and how hard. Only for the styles that use it.
  groove: { checkpoint: `${CHECKPOINTS}/groovae_2bar_humanize`, warm: warmGroove },
};

export const STEPS = 32; // two bars of 16ths

// Magenta's drum classes, in the order of its pitch classes (constants.js)
const DRUM_KINDS = { 36: "kick", 38: "snare", 42: "closed", 46: "open", 45: "tomLow", 48: "tomMid", 50: "tomHigh", 49: "crash", 51: "ride" };

let library = null;
const models = new Map();
const ready = new Set();

/** Whether a model has finished loading */
export const isLoaded = (name) => ready.has(name);

function loadLibrary() {
  if (!library) {
    library = Promise.all([import("@magenta/music/esm/music_vae.js"), import("@tensorflow/tfjs")]);
    library.catch(() => (library = null)); // let a later click try again
  }
  return library;
}

/** Loads a model, once: the code, the checkpoint, and a first run to warm it up. */
export function load(name) {
  if (!models.has(name)) {
    const promise = (async () => {
      // Magenta logs "Initialized model in 0.2s" for each; its setVerbosity()
      // doesn't actually change anything, so that stays.
      const [{ MusicVAE }] = await loadLibrary();
      const vae = new MusicVAE(MODELS[name].checkpoint);
      await vae.initialize();
      await (MODELS[name].warm ?? warm)(vae);
      ready.add(name);
      return vae;
    })();
    promise.catch(() => models.delete(name)); // let a later click try again
    models.set(name, promise);
  }
  return models.get(name);
}

// The first run of each half of a model (the decoder writes, the encoder
// reads), at each batch size, compiles GPU shaders, which can stall the page
// for a couple of seconds. Run the sizes the page uses now (4 ideas,
// 3 variations, a 4-stage morph) so it never happens mid-song.
async function warm(vae) {
  const seqs = await vae.sample(4);
  const z = await vae.encode(seqs.slice(0, 3));
  await vae.decode(z);
  z.dispose();
  (await vae.encode([seqs[0]])).dispose();
  await vae.interpolate([seqs[0], seqs[1]], 5);
}

// GrooVAE reads all of a song's drum patterns at once
async function warmGroove(vae) {
  const beat = [0, 8, 16, 24].map((step) => ({ step, voice: "kick" }));
  const z = await vae.encode(Array.from({ length: PATTERNS }, () => grooveInput(beat)));
  (await vae.decodeTensors(z)).dispose();
  z.dispose();
}

// ── Turning Magenta's NoteSequences into plain patterns ─────

const stepOf = (note) => Math.max(0, Math.min(STEPS - 1, note.quantizedStartStep ?? 0));

/** A drum pattern: the sequence (to morph from later) and its hits. */
function toDrums(seq) {
  const hits = seq.notes
    .map((note) => ({ step: stepOf(note), kind: DRUM_KINDS[note.pitch] }))
    .filter((hit) => hit.kind)
    .sort((a, b) => a.step - b.step);
  return { seq, hits };
}

/** A melodic line: the sequence and its notes, as MIDI pitches and lengths in 16ths. */
function toLine(seq) {
  const notes = seq.notes
    .map((note) => {
      const step = stepOf(note);
      const end = Math.min(STEPS, note.quantizedEndStep ?? step + 1);
      return { step, length: Math.max(1, end - step), pitch: note.pitch };
    })
    .sort((a, b) => a.step - b.step);
  return { seq, notes };
}

const convert = (name, seqs) => seqs.map(name === "drums" ? toDrums : toLine);

// `count` rows of seeded normal noise, as a tensor
function noise(tf, random, count, size, scale) {
  const values = Float32Array.from({ length: count * size }, () => random.normal() * scale);
  return tf.tensor2d(values, [count, size]);
}

// ── Asking Magenta ──────────────────────────────────────────

/** `count` new patterns. Wildness 1 is typical, 0.5 tame, 1.5 strange. */
export async function ideas(name, count, random, wildness = 1) {
  const vae = await load(name);
  const [, tf] = await loadLibrary();
  const z = noise(tf, random, count, vae.decoder.zDims, wildness);
  const seqs = await vae.decode(z);
  z.dispose();
  return convert(name, seqs);
}

/**
 * `count` patterns like this one. Closeness 1 is the same pattern, 0 unrelated.
 * The blend keeps the point's distance from the middle, so the variations are
 * as lively as the original.
 */
export async function variations(name, pattern, count, random, closeness) {
  const vae = await load(name);
  const [, tf] = await loadLibrary();
  const own = await vae.encode([pattern.seq]);
  const fresh = noise(tf, random, count, vae.decoder.zDims, Math.sqrt(1 - closeness ** 2));
  const z = tf.tidy(() => own.mul(closeness).add(fresh));
  own.dispose();
  fresh.dispose();
  const seqs = await vae.decode(z);
  z.dispose();
  return convert(name, seqs);
}

/**
 * A morph from one pattern to another in `stages` steps. Returns the patterns
 * after the first one, ending on (Magenta's reading of) the target.
 */
export async function morph(name, from, to, stages) {
  const vae = await load(name);
  const seqs = await vae.interpolate([from.seq, to.seq], stages + 1);
  return convert(name, seqs.slice(1));
}

// ── A drummer's feel ────────────────────────────────────────

export const PATTERNS = 7; // a song's drum patterns: A, A2, B, B2 and the morph's three

// GrooVAE's nine drums, in its order: a pitch for each, and which of them each
// of the page's drums is (the toms by pitch, low to high)
const GROOVE_PITCHES = [36, 38, 42, 46, 45, 48, 50, 49, 51];
const GROOVE_DRUM = { kick: 0, snare: 1, clap: 1, rim: 1, closed: 2, open: 3, ride: 8 };
const grooveDrum = (hit) => (hit.voice === "tom" ? 4 + (hit.pitch ?? 1) : GROOVE_DRUM[hit.voice]);

// A pattern as GrooVAE reads it: just where the hits are, on the grid
function grooveInput(hits) {
  const notes = hits
    .filter((hit) => grooveDrum(hit) !== undefined)
    .map((hit) => ({ pitch: GROOVE_PITCHES[grooveDrum(hit)], quantizedStartStep: hit.step, quantizedEndStep: hit.step + 1, velocity: 100, isDrum: true }));
  return { notes, quantizationInfo: { stepsPerQuarter: 4 }, totalQuantizedSteps: STEPS, tempos: [{ qpm: 120 }] };
}

/**
 * How a drummer would play drum patterns (each a list of hits: step, voice and
 * tom pitch). For each hit: how late it lands, in 16ths (negative is early, at
 * most half a 16th either way), and how hard, 0-1; null where GrooVAE would
 * leave the hit out. GrooVAE reads only where the hits are, and its answer is
 * its most likely one, so a pattern gets the same feel every time.
 */
export async function humanize(patterns) {
  const vae = await load("groove");
  const z = await vae.encode(patterns.map(grooveInput));
  // Its raw answer, [pattern][step][27]: for each of its drums, whether there's
  // a hit (0-1), how hard (0-1), and how early, in half-16ths (-1 to 1)
  const out = await vae.decodeTensors(z);
  const values = await out.array();
  z.dispose();
  out.dispose();
  const drums = GROOVE_PITCHES.length;
  return patterns.map((hits, p) =>
    hits.map((hit) => {
      const d = grooveDrum(hit);
      const row = values[p][hit.step];
      if (d === undefined || row[d] <= 0.5) return null;
      return { late: -Math.max(-0.5, Math.min(0.5, row[2 * drums + d] / 2)), velocity: row[drums + d] };
    }),
  );
}
