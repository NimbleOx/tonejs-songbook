// The rules every style shares. Magenta learned from pop and rock MIDI files,
// so what it writes is shaped before it plays: each style (styles/) says how its
// drums go and where its bass and hook sit; this file does the work.
//
// Every hit and note keeps track of where it came from (source "magenta" or
// "rule"), and what the rules left out is kept in `dropped`, so the page can
// show who wrote what. With the rules off, Magenta's patterns play as written.
import { STEPS } from "./models.js";

export const NOTE_NAMES = ["C", "C♯", "D", "E♭", "E", "F", "F♯", "G", "A♭", "A", "B♭", "B"];

export const SCALES = {
  minor: { name: "Minor", steps: [0, 2, 3, 5, 7, 8, 10] },
  dorian: { name: "Dorian", steps: [0, 2, 3, 5, 7, 9, 10] },
  phrygian: { name: "Phrygian", steps: [0, 1, 3, 5, 7, 8, 10] },
  major: { name: "Major", steps: [0, 2, 4, 5, 7, 9, 11] },
};

export const mod12 = (n) => ((n % 12) + 12) % 12;
const mod7 = (n) => ((n % 7) + 7) % 7;

// Steps in a 2-bar pattern (16 to a bar)
export const BEATS = [0, 4, 8, 12, 16, 20, 24, 28];
export const BACKBEATS = [4, 12, 20, 28]; // 2 and 4
export const OFFBEATS = [2, 6, 10, 14, 18, 22, 26, 30]; // the "and" between beats
export const EIGHTHS = Array.from({ length: 16 }, (_, i) => i * 2);

// ── Drums ────────────────────────────────────────────────────

export const TOM_PITCH = { tomLow: 0, tomMid: 1, tomHigh: 2 };

/**
 * A blank drum pattern for a style's rules to fill in, with Magenta's pattern
 * to read from. One hit per drum per step (a drum can't play twice at once).
 */
export function drumKit(raw) {
  const hits = [];
  const dropped = [];
  const taken = new Set();
  return {
    raw: raw.hits,
    hits,
    dropped,
    add(step, voice, velocity, source, extra = {}) {
      if (taken.has(`${voice}${step}`)) return;
      taken.add(`${voice}${step}`);
      hits.push({ step, voice, velocity, source, ...extra });
    },
    drop: (step, voice) => dropped.push({ step, voice }),
    /** Whether Magenta wrote one of these drums on this step */
    wrote: (kinds, step) => raw.hits.some((h) => kinds.includes(h.kind) && h.step === step),
    /** Magenta's hits of these kinds */
    of: (...kinds) => raw.hits.filter((h) => kinds.includes(h.kind)),
    /** Where the rules put a drum: "magenta" if Magenta wrote it there too */
    source: (kinds, step) => (raw.hits.some((h) => kinds.includes(h.kind) && h.step === step) ? "magenta" : "rule"),
  };
}

export function shapeDrums(raw, style, { rules }) {
  const kit = drumKit(raw);
  if (!rules) {
    // As written: each of Magenta's drums plays on the nearest of the style's
    const map = {
      kick: "kick", snare: style.backbeat, closed: "closed", open: "open",
      tomLow: "tom", tomMid: "tom", tomHigh: "tom", crash: "ride", ride: "ride",
    };
    for (const { step, kind } of raw.hits) {
      kit.add(step, map[kind], step % 4 === 0 ? 0.95 : 0.75, "magenta", { pitch: TOM_PITCH[kind] ?? 1 });
    }
  } else {
    style.drums(kit);
  }
  return { hits: kit.hits, dropped: kit.dropped };
}

/** How many of Magenta's hits are of these kinds (and, optionally, on these steps) */
export const count = (hits, kinds, steps) =>
  hits.filter((h) => kinds.includes(h.kind) && (!steps || steps.includes(h.step))).length;

// ── Lines: bass and hook ─────────────────────────────────────

/** Where a part's root sits in a key: the lowest pitch of that note in its register */
export const rootOf = (style, part, key) => {
  const { lowest } = style.registers[part];
  return lowest + mod12(key.root - lowest);
};

// The transposition that puts the most of a line in the key (counting long notes
// more, and notes on the root a bit more again), preferring small moves.
function bestTransposition(notes, key) {
  const scale = new Set(SCALES[key.scale].steps);
  let best = { shift: 0, score: -Infinity };
  for (let shift = -6; shift <= 5; shift++) {
    let score = -Math.abs(shift) * 0.01;
    for (const { pitch, length } of notes) {
      const degree = mod12(pitch + shift - key.root);
      if (scale.has(degree)) score += length;
      if (degree === 0) score += length / 2;
    }
    if (score > best.score) best = { shift, score };
  }
  return best.shift;
}

// A note outside the key moves to the nearest note in it, preferring down.
function snap(pitch, key) {
  const scale = SCALES[key.scale].steps;
  for (const move of [0, -1, 1, -2, 2]) {
    if (scale.includes(mod12(pitch + move - key.root))) return pitch + move;
  }
  return pitch;
}

const median = (values) => {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)] ?? 0;
};

/** Fold a pitch by octaves into a part's range around its root */
export function fold(pitch, root, register) {
  while (pitch > root + register.above) pitch -= 12;
  while (pitch < root - register.below) pitch += 12;
  return pitch;
}

export function shapeLine(raw, part, style, { rules, key }) {
  const register = style.registers[part];
  const root = rootOf(style, part, key);
  const dropped = [];
  if (raw.notes.length === 0) return { notes: [], dropped, root };

  // Move the whole line by octaves so it sits around the part's root
  const octaves = (pitches) => 12 * Math.round((root + 4 - median(pitches)) / 12);

  if (!rules) {
    const shift = octaves(raw.notes.map((n) => n.pitch));
    const notes = raw.notes.map((n) => ({ ...n, pitch: n.pitch + shift, velocity: 0.8, source: "magenta" }));
    return { notes, dropped, root };
  }

  // In key: transpose to fit, then nudge any stragglers onto the scale
  const shift = bestTransposition(raw.notes, key);
  const keyed = raw.notes.map((n) => snap(n.pitch + shift, key));
  const toOctave = octaves(keyed);
  let notes = raw.notes.map((n, i) => ({
    step: n.step,
    length: n.length,
    pitch: fold(keyed[i] + toOctave, root, register),
    velocity: 0.8,
    source: "magenta",
  }));

  // The style's own rules for this part (the bass out of the kick's way, say)
  notes = style.lines?.[part]?.(notes, { root, dropped, key }) ?? notes;
  notes.sort((a, b) => a.step - b.step);

  // Lengths: a line stays monophonic (each note ends before the next begins),
  // and no longer than the style likes
  notes.forEach((n, i) => {
    const next = notes[i + 1]?.step ?? STEPS;
    n.length = Math.max(1, Math.min(n.length, register.longest, next - n.step));
  });
  return { notes, dropped, root };
}

/**
 * A note of a line fitted to the chord under it. Magenta's hooks and bass lines
 * are written once, in the key, but the chords change under them, so a note can
 * land a semitone above one of the chord's (F over C major's E, say, or a flat
 * ninth over its root). If it lands on a beat, or is held, it's heard against the
 * chord and rubs, so it steps down onto that chord note, the way a singer would
 * resolve it. Notes in passing are left alone, as are notes in the chord.
 */
export function fitToChord(note, chord) {
  if (note.step % 4 !== 0 && note.length < 3) return note.pitch;
  const tones = new Set([chord.bass, ...chord.notes].map(mod12));
  return !tones.has(mod12(note.pitch)) && tones.has(mod12(note.pitch - 1)) ? note.pitch - 1 : note.pitch;
}

/**
 * A bass out of a four-on-the-floor kick's way: a note on a beat moves to the
 * off-beat after it (or goes, if that's taken). A sparse line gets the root on
 * the empty off-beats, and the off-beats are accented: the classic rolling feel.
 */
export function offbeatBass(notes, { root, dropped }) {
  const starts = new Set(notes.filter((n) => n.step % 4 !== 0).map((n) => n.step));
  const moved = notes.flatMap((n) => {
    if (n.step % 4 !== 0) return [n];
    dropped.push({ step: n.step, length: n.length, pitch: n.pitch });
    const step = n.step + 2;
    if (starts.has(step)) return [];
    starts.add(step);
    return [{ ...n, step, source: "rule" }];
  });
  if (moved.length < 6) {
    for (const step of OFFBEATS) {
      if (!starts.has(step)) moved.push({ step, length: 1, pitch: root, velocity: 0.8, source: "rule" });
    }
  }
  for (const n of moved) n.velocity = n.step % 4 === 2 ? 0.95 : 0.75;
  return moved;
}

/**
 * Move a pitch in the key by a number of scale steps (a diatonic transposition):
 * how a bass riff follows the chords. Pitches off the scale count from the
 * scale note below them.
 */
export function moveInKey(pitch, steps, key) {
  const scale = SCALES[key.scale].steps;
  const relative = pitch - key.root;
  const octave = Math.floor(relative / 12);
  const pitchClass = mod12(relative);
  let index = scale.length - 1;
  while (index > 0 && scale[index] > pitchClass) index--;
  const target = index + steps;
  return key.root + 12 * (octave + Math.floor(target / 7)) + scale[mod7(target)] + (pitchClass - scale[index]);
}

// ── Picking the best of Magenta's ideas ─────────────────────

// Magenta writes a few patterns at once; the style's scores say which suits it
// best. Nothing gets added here: it only chooses between Magenta's own patterns.
export function lineScore({ notes }, ideal) {
  if (notes.length < 4) return -Infinity;
  const pitches = notes.map((n) => n.pitch);
  const range = Math.max(...pitches) - Math.min(...pitches);
  return -Math.abs(notes.length - ideal) - Math.max(0, range - 12) / 2;
}

const score = (part, pattern, style) =>
  part === "drums" ? (pattern.hits.length < 6 ? -Infinity : style.scores.drums(pattern.hits)) : lineScore(pattern, style.scores[part]);

// What a pattern plays, to tell whether two are the same
const signature = (p) => JSON.stringify(p.hits ?? p.notes);

/**
 * The pattern that suits the style best. With `unlike`, one that differs from
 * that pattern if there is one (a variation that changes nothing isn't one).
 */
export function pickBest(part, patterns, style, unlike) {
  const different = unlike ? patterns.filter((p) => signature(p) !== signature(unlike)) : patterns;
  const pool = different.length ? different : patterns;
  return pool.reduce((best, p) => (score(part, p, style) > score(part, best, style) ? p : best));
}

// ── Fills and rolls ──────────────────────────────────────────

// The end of a phrase: the last beat of its last bar (steps 12-15), or the last
// two beats for the big tom fill. Each is a list of [step, voice, velocity, tom
// pitch]. While one plays, the beat's usual hats, claps and rims rest; the kick stays.
export const FILLS = {
  toms: [[12, "tom", 0.7, 2], [13, "tom", 0.6, 2], [14, "tom", 0.75, 1], [15, "tom", 0.85, 0]],
  bigToms: [[8, "tom", 0.7, 2], [10, "tom", 0.7, 2], [12, "tom", 0.75, 1], [13, "tom", 0.7, 1], [14, "tom", 0.85, 0], [15, "tom", 0.9, 0]],
  snare: [[12, "snare", 0.45], [13, "snare", 0.55], [14, "snare", 0.7], [15, "snare", 0.85]],
  claps: [[12, "clap", 0.9], [14, "clap", 0.6], [15, "clap", 0.8]],
  space: [[14, "open", 0.8]], // just an open hat, and room to breathe
};

/** The step a fill takes over the bar from: the last beat, or its first hit if that's sooner */
export const fillStart = (name) => Math.min(12, ...FILLS[name].map(([step]) => step));

/** A roll for builds: 1 plays quarters, 2 eighths, 3 sixteenths. */
export function rollHit(density, step) {
  const every = [0, 4, 2, 1][density];
  return every && step % every === 0;
}

// ── Chords ───────────────────────────────────────────────────

/**
 * The chords of a progression (scale degrees, 0 the root) in a key: a name, the
 * notes the style voices them with, and a bass root. Built from the scale, so
 * any progression fits any key and mode.
 */
/** Whether the triad on a scale degree is diminished (in major, vii°) */
export function isDiminished(degree, scaleName) {
  const scale = SCALES[scaleName].steps;
  const at = (d) => scale[d % 7] + 12 * Math.floor(d / 7);
  return at(degree + 2) - at(degree) === 3 && at(degree + 4) - at(degree) === 6;
}

export function chordsFor(progression, key, style) {
  const scale = SCALES[key.scale].steps;
  const degree = (d) => scale[d % 7] + 12 * Math.floor(d / 7);
  const interval = (d, offset) => degree(d + offset) - degree(d);
  const qualityOf = (d) => {
    const third = interval(d, 2);
    const fifth = interval(d, 4);
    return { "3,7": "m", "4,7": "", "3,6": "°", "4,8": "+" }[`${third},${fifth}`] ?? "";
  };
  const { voicing, lowest, stacked } = style.chords;
  return progression.map((written) => {
    // A diminished chord sounds unresolved under a groove: use the major chord a
    // third below instead (in dorian, IV for vi°), still in the scale
    const d = qualityOf(written) === "°" ? (written + 5) % 7 : written;
    const root = mod12(key.root + scale[d]);
    // A flat ninth clashes in a chord this close: leave it out
    const offsets = voicing.filter((o) => o !== 8 || interval(d, 8) !== 13);
    // Each note in the octave above `lowest` (so chords move smoothly from one to
    // the next), and a doubled note an octave higher. A stacked chord (a rock
    // power chord) keeps its root at the bottom, each note above the last.
    const notes = [];
    for (const offset of offsets) {
      const below = stacked && notes.length ? notes.at(-1) + 1 : lowest;
      let pitch = below + mod12(key.root + degree(d + offset) - below);
      while (notes.includes(pitch)) pitch += 12;
      notes.push(pitch);
    }
    notes.sort((a, b) => a - b);
    let quality = qualityOf(d);
    if (!offsets.includes(2)) quality = "5"; // no third: a power chord
    else if (offsets.includes(6)) {
      const seventh = interval(d, 6);
      quality = quality === "m" ? "m7" : seventh === 11 ? "maj7" : `${quality}7`;
    }
    return { name: `${NOTE_NAMES[root]}${quality}`, degree: d, notes, bass: rootOf(style, "bass", { ...key, root }) };
  });
}
