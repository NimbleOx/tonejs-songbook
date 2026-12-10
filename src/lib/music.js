// Small helpers shared by the songs in src/songs/.
import * as Tone from "tone";

/**
 * Keeps track of everything a song creates so it can all be disposed at once
 * (when you stop, jump to a section, or save the file).
 *
 *   const { add, dispose } = collector();
 *   const synth = add(new Tone.Synth().toDestination());
 *   ...
 *   return dispose;
 */
export function collector() {
  const nodes = [];
  return {
    add: (node) => (nodes.push(node), node),
    dispose: () => nodes.forEach((node) => node.dispose()),
  };
}

// Patterns are strings with one character per 16th note. Spaces and | are
// ignored, so "x... x... x... x..." reads as four beats.
const cleaned = new Map();
const clean = (pattern) => {
  if (!cleaned.has(pattern)) cleaned.set(pattern, pattern.replace(/[\s|]/g, ""));
  return cleaned.get(pattern);
};

/** Drum grids: x = hit, o = soft hit, anything else = rest. Returns a velocity (0 = rest). */
export function hit(pattern, step) {
  const p = clean(pattern);
  return { x: 1, o: 0.4 }[p[step % p.length]] ?? 0;
}

/**
 * Note grids: any symbol starts a note, "-" holds it, "." is silence.
 * Returns the note that starts on this step, as { symbol, length } (length in 16ths),
 * or undefined.
 */
const parsed = new Map();
export function noteAt(pattern, step) {
  if (!parsed.has(pattern)) {
    const notes = [];
    let last = null;
    [...clean(pattern)].forEach((symbol, i) => {
      if (symbol === "-" && last) last.length++;
      else if (symbol === "." || symbol === "-") last = null;
      else notes[i] = last = { symbol, length: 1 };
    });
    parsed.set(pattern, notes);
  }
  return parsed.get(pattern)[step];
}

/**
 * Melody lines: note names separated by spaces, one per 16th note, with "-"
 * to hold and "." for silence, e.g. "D5 - - Bb4 - - D5 - ...".
 * Returns { note, length } for a note starting on this step, or undefined.
 */
const lines = new Map();
export function lineAt(pattern, step) {
  if (!lines.has(pattern)) {
    const notes = [];
    let last = null;
    pattern
      .trim()
      .split(/[\s|]+/)
      .forEach((token, i) => {
        if (token === "-" && last) last.length++;
        else if (token === "." || token === "-") last = null;
        else notes[i] = last = { note: token, length: 1 };
      });
    lines.set(pattern, notes);
  }
  return lines.get(pattern)[step];
}

/**
 * Automation, like drawing a line in a DAW: a list of [bar, value] points.
 * Returns a function that gives the value at any position in bars (fractions
 * allowed), sliding smoothly between points. Repeat a bar to jump instantly:
 * [[22, 0], [56, 0], [56, 0.8]] stays at 0 until bar 56, then jumps to 0.8.
 * Use { exponential: true } for frequencies so sweeps sound even.
 */
export function automation(points, { exponential = false } = {}) {
  return (position) => {
    const i = points.findIndex(([bar]) => bar > position);
    if (i === 0) return points[0][1];
    if (i === -1) return points.at(-1)[1];
    const [b0, v0] = points[i - 1];
    const [b1, v1] = points[i];
    const t = (position - b0) / (b1 - b0);
    return exponential ? v0 * (v1 / v0) ** t : v0 + (v1 - v0) * t;
  };
}

/** Length of n sixteenth notes in seconds, at the current tempo. */
export const steps = (n) => n * Tone.Time("16n").toSeconds();

/**
 * Calls back on every 16th note with { time, bar, step }, where bar counts
 * from 0 and step is 0-15 within the bar. Keeps working when you jump around
 * the song, because it reads the position from the Transport each time.
 */
export function everyStep(callback) {
  const transport = Tone.getTransport();
  const ticksPerStep = transport.PPQ / 4;
  return new Tone.Loop((time) => {
    const n = Math.floor(transport.getTicksAtTime(time) / ticksPerStep + 0.01);
    callback({ time, bar: Math.floor(n / 16), step: n % 16 });
  }, "16n").start(0);
}

/**
 * Which section of the song a bar falls in, from the song's info.sections.
 * Returns the section (with any extra fields you gave it) plus index, bar
 * (counted from the section's start) and bars (the section's length).
 */
export function sectionAt(info, bar) {
  const { sections = [{ name: "", start: 0 }], length = Infinity } = info;
  const index = Math.max(0, sections.findLastIndex((s) => bar >= s.start));
  const section = sections[index];
  const end = sections[index + 1]?.start ?? length;
  return { ...section, index, bar: bar - section.start, bars: end - section.start };
}
