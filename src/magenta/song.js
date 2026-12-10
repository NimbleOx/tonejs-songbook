// A whole song, from a style and one seed number:
//
//   plan      the name, key, tempo, chords and sections, from the style's lists
//   chordAt() the chord in any bar: the section's progression (the main one,
//             the lift for choruses and peaks, or the bridge's), with the
//             changes a band would make to it as the song goes on
//   material  Magenta's patterns for each part: a theme (A), a variation on it
//             (A2), a second theme grown from the first (B), a variation on
//             that (B2), and a morph from A to B in three steps (AB1-AB3); in
//             some styles, a drummer's feel for the drums, from GrooVAE
//   mixAt()   the arrangement: what every part does on every 16th note,
//             worked out by the style's arranger (arrange.js)
//
// The drums, the bass line and the hook keep the same themes through the song
// and change around them, so it hangs together: theme A first, a morph from A
// into B in the middle, theme B at the height of it.
import { restingMix } from "./arrange.js";
import { humanize, ideas, morph, variations } from "./models.js";
import { random } from "./random.js";
import { fillStart, isDiminished, pickBest, shapeDrums } from "./rules.js";

export const PARTS = ["drums", "bass", "hook"];
const MODEL = { drums: "drums", bass: "melody", hook: "melody" };

/**
 * Everything about a song that doesn't need Magenta: its name, form, key,
 * tempo and chords. Instant, so the page can show it while Magenta writes.
 */
export function planSong(seed, style) {
  const r = random(seed).fork(`${style.id}:plan`);
  const sections = [];
  let start = 0;
  for (const { bars, ...section } of style.form(r)) {
    sections.push({ ...section, start });
    start += bars;
  }
  const [first, second] = style.words;
  const title = `${r.pick(first)} ${r.pick(second)}`;
  const key = { root: r.int(12), scale: r.pick(style.scales) };
  const bpm = style.tempo[0] + r.int(style.tempo[1] - style.tempo[0] + 1);
  const progression = r.pick(style.progressions);
  // The rhythm the chords play in, for styles that don't just hold them
  const comp = style.chords.rhythms ? r.pick(style.chords.rhythms) : null;
  // The lift: the main progression started from its third chord, or another of
  // the style's. The bridge: one that heads for the dominant, to lead back in.
  const same = (a, b) => a.join() === b.join();
  const rotated = [...progression.slice(2), ...progression.slice(0, 2)];
  const others = style.progressions.filter((p) => !same(p, progression));
  const lift = r.chance(0.5) && !same(rotated, progression) ? rotated : r.pick(others);
  const bridge = r.pick((style.bridges ?? BRIDGES).filter((p) => !same(p, progression) && !same(p, lift)));
  // Whether every other pass swaps a chord for its relative
  const substitute = r.chance(0.6);
  return {
    seed, style, title, sections, length: start, key, bpm, comp,
    progression, progressions: { main: progression, lift, bridge }, substitute,
  };
}

/** Magenta's patterns for the song, part by part. */
export async function writeMaterial(seed, style, wildness, onPart = () => {}) {
  const material = {};
  for (const part of PARTS) {
    const r = random(seed).fork(`${style.id}:${part}`);
    const model = MODEL[part];
    const A = pickBest(part, await ideas(model, 4, r, wildness), style);
    const A2 = pickBest(part, await variations(model, A, 3, r, 0.85), style, A);
    const B = pickBest(part, await variations(model, A, 3, r, 0.55), style, A);
    const B2 = pickBest(part, await variations(model, B, 3, r, 0.85), style, B);
    const [AB1, AB2, AB3] = await morph(model, A, B, 4);
    material[part] = { A, A2, B, B2, AB1, AB2, AB3 };
    onPart(part);
    if (part === "drums" && style.groove) {
      await giveFeel(material.drums, style);
      onPart("groove");
    }
  }
  return material;
}

/**
 * A drummer's feel for each drum pattern, from GrooVAE: by drum and step, how
 * late the hit lands (in 16ths) and how much harder or softer than that drum's
 * average it's played. It reads the patterns as the style's rules shape them, so
 * the feel fits what plays.
 */
async function giveFeel(patterns, style) {
  const names = Object.keys(patterns);
  const shaped = names.map((name) => shapeDrums(patterns[name], style, { rules: true }).hits);
  const feels = await humanize(shaped);
  names.forEach((name, p) => {
    const hits = shaped[p].map((hit, i) => ({ hit, feel: feels[p][i] })).filter(({ feel }) => feel);
    const average = {};
    for (const voice of new Set(hits.map(({ hit }) => hit.voice))) {
      const levels = hits.filter(({ hit }) => hit.voice === voice).map(({ feel }) => feel.velocity);
      average[voice] = levels.reduce((sum, v) => sum + v, 0) / levels.length;
    }
    patterns[name].groove = new Map(
      hits.map(({ hit, feel }) => [`${hit.voice}:${hit.step}`, { late: feel.late, accent: feel.velocity / average[hit.voice] }]),
    );
  });
}

// ── The arrangement ─────────────────────────────────────────

/** The section a bar falls in, with where in it the bar is. */
export function sectionAt(song, bar) {
  const index = Math.max(0, song.sections.findLastIndex((s) => bar >= s.start));
  const section = song.sections[index];
  const end = song.sections[index + 1]?.start ?? song.length;
  return { ...section, index, bar: bar - section.start, bars: end - section.start };
}

// Within each 8-bar phrase (four 2-bar loops) a theme plays as written, with its
// variation in some loops: the drums and bass at the end of the phrase, the hook
// answering itself every other loop.
const VARIED_LOOPS = { drums: [3], bass: [3], hook: [1, 3] };

/** What every part does at this 16th note */
export function mixAt(song, bar, step) {
  const { style } = song;
  const s = sectionAt(song, bar);
  const p = (s.bar + step / 16) / s.bars; // how far through the section, 0-1
  const c = {
    song,
    s,
    p,
    step,
    lastBar: s.bar === s.bars - 1,
    mix: restingMix(s, p),
    varied: (part, theme) => (VARIED_LOOPS[part].includes(Math.floor(s.bar / 2) % 4) ? `${theme}2` : theme),
    // A fill at the end of every 8 bars, the same each time the song plays
    fill: () => {
      if (s.bar % 8 !== 7) return null;
      const name = style.fills[(song.seed + Math.floor(bar / 8) * 7) % style.fills.length];
      return step >= fillStart(name) ? name : null;
    },
  };
  style.arrange[s.type](c);
  return c.mix;
}

// Bridges, as scale degrees: away from the home chord, ending on the dominant
// (in major, [3, 4, 2, 5] is IV - V - iii - vi, and [5, 3, 4, 4] is vi - IV - V - V)
const BRIDGES = [[3, 4, 2, 5], [5, 3, 4, 4], [3, 5, 4, 4], [5, 4, 3, 4], [3, 0, 4, 4], [1, 3, 4, 4]];

// The progression each kind of section plays (a style's form can name another)
const HARMONY = { chorus: "lift", break: "lift", breakdown: "bridge", bridge: "bridge" };

function harmonyOf(section, pass) {
  if (section.harmony) return section.harmony;
  if (section.type === "drop") {
    // The final drop trades A and B, so it trades their progressions too
    if (section.theme === "AB") return pass % 2 ? "lift" : "main";
    return section.theme === "B" ? "lift" : "main";
  }
  return HARMONY[section.type] ?? "main";
}

/**
 * The chord in a bar, as a scale degree, with which progression it's from
 * ("main", "lift" or "bridge"), its place in it (0-3), and which pass through
 * the progression this is. In some songs, every other pass swaps the third
 * chord for its relative (the chord a third below, which shares two of its
 * notes: vi for I, ii for IV). The last pass before a new section turns around
 * on the dominant, to lead into it.
 */
export function chordAt(song, bar, key = song.key) {
  const s = sectionAt(song, Math.max(0, Math.min(bar, song.length - 1)));
  const per = song.style.chords.bars;
  const n = Math.floor(s.bar / per);
  const index = n % 4;
  const pass = Math.floor(n / 4);
  const passes = Math.ceil(s.bars / (4 * per));
  const harmony = harmonyOf(s, pass);
  // This pass's chords as they're played (chordsFor() plays a diminished chord
  // as the one a third below), then changed. A changed chord is never
  // diminished (that sounds unresolved here), nor the same as a chord next to it.
  const played = (d) => (isDiminished(d, key.scale) ? (d + 5) % 7 : d);
  const degrees = song.progressions[harmony].map(played);
  const changes = [null, null, null, null];
  const usable = (d, ...neighbours) => !isDiminished(d, key.scale) && !neighbours.includes(d);
  if (song.substitute && pass % 2 === 1) {
    // The relative a third below, or else the one a third above
    const was = degrees[2];
    const relative = [(was + 5) % 7, (was + 2) % 7].find((d) => usable(d, was, degrees[1], degrees[3]));
    if (relative !== undefined) [degrees[2], changes[2]] = [relative, "relative"];
  }
  const next = song.sections[s.index + 1];
  if (next && passes > 1 && pass === passes - 1) {
    // The dominant (V), or the subdominant (IV) where V is already there
    const after = played(song.progressions[harmonyOf(next, 0)][0]);
    const turn = [4, 3].find((d) => usable(d, degrees[3], degrees[2], after));
    if (turn !== undefined) [degrees[3], changes[3]] = [turn, "turnaround"];
  }
  return { degree: degrees[index], harmony, index, pass, change: changes[index] };
}

/** The four chords of the pass through a progression that a bar is in */
export function passAt(song, bar, key = song.key) {
  const s = sectionAt(song, Math.max(0, Math.min(bar, song.length - 1)));
  const per = song.style.chords.bars;
  const first = s.start + Math.floor(s.bar / (4 * per)) * 4 * per;
  return [0, 1, 2, 3].map((i) => chordAt(song, first + i * per, key));
}
