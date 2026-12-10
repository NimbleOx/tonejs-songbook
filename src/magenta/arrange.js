// How each kind of section goes: what every part does on every 16th note,
// from which of Magenta's patterns plays to where the filters sit. There are
// two families, and each style picks one and tunes it:
//
//   club   intro, groove, drop, breakdown, build, break, outro (DJ-friendly
//          dance music: techno, house, drum & bass)
//   song   intro, verse, chorus, bridge, outro (lo-fi, synthwave)
//
// A section is handed a context `c` (where in the song it is) and fills in the
// mix, which starts with everything resting:
//
//   drums   pattern (a material name, or null), layers (a level for each drum),
//           tone (0 muffled - 1 open), fill (a fill's name), roll (density),
//           rollVoice
//   bass    pattern, mode ("line" as written, "follow" the chords, "roots" of
//           the chords held, "pulse" eighth notes on the roots), level, tone
//   hook    pattern, level, tone, echo, octave (an octave-up double)
//   chords  level, tone
//   riser   0-1, a noise sweep for builds;  gap  silence before a drop
//   impact  a hit on a downbeat;  fade  the whole song's level (for the end)

import { fillStart } from "./rules.js";

const clamp = (x) => Math.min(1, Math.max(0, x));
export const ramp = (from, to, p) => from + (to - from) * clamp(p);

const ALL = { kick: 1, snare: 1, clap: 1, rim: 1, closed: 1, open: 1, tom: 1, ride: 1 };
const MORPH = ["AB1", "AB2", "AB3", "B"];

/** Which drums have come in by this bar, from a list of [bar, drum] */
const joined = (entries, bar) => Object.fromEntries(entries.filter(([from]) => bar >= from).map(([, voice]) => [voice, 1]));

export function restingMix(section, progress) {
  return {
    section,
    progress,
    drums: { pattern: null, layers: {}, tone: 1, fill: null, roll: 0, rollVoice: "snare" },
    bass: { pattern: null, mode: "line", level: 1, tone: 1 },
    hook: { pattern: null, level: 1, tone: 1, echo: 0.45, octave: 0 },
    chords: { level: 0, tone: 0.5 },
    riser: 0,
    gap: false,
    impact: false,
    fade: 1,
  };
}

// ── Club ────────────────────────────────────────────────────

export function club(options = {}) {
  const o = {
    intro: [[0, "kick"], [4, "closed"], [8, "open"], [12, "rim"]], // when each drum joins
    introTone: [0.3, 1],
    introChords: null, // { from, level }
    introHook: null, // { from, level }
    bass: "line", // the bass in grooves and drops
    chords: { groove: 0, drop: 0, peak: 0.4 },
    chordTone: 0.45,
    rollVoice: "snare",
    outroChords: 0,
    ...options,
  };
  return {
    // The drums come in one by one, muffled and opening up
    intro({ s, p, mix, varied, fill }) {
      mix.drums = {
        ...mix.drums,
        pattern: varied("drums", "A"),
        layers: joined(o.intro, s.bar),
        tone: ramp(o.introTone[0], o.introTone[1], p * 1.4),
        fill: s.bar >= 8 ? fill() : null,
      };
      if (o.introChords && s.bar >= o.introChords.from) mix.chords = { level: o.introChords.level, tone: ramp(0.25, 0.6, p) };
      if (o.introHook && s.bar >= o.introHook.from) {
        mix.hook = { ...mix.hook, pattern: "A", level: o.introHook.level, tone: 0.35, echo: 0.65 };
      }
    },

    // The full kit (toms join halfway); the bass comes in with its filter
    // opening; the hook teases, muffled, in the last 8 bars
    groove({ s, p, mix, varied, fill }) {
      mix.drums = { ...mix.drums, pattern: varied("drums", "A"), layers: { ...ALL, ride: 0, tom: +(s.bar >= 8) }, fill: fill() };
      mix.bass = { ...mix.bass, pattern: varied("bass", "A"), mode: o.bass, tone: ramp(0.25, 0.85, p) };
      if (s.bar >= 8) mix.hook = { ...mix.hook, pattern: "A", level: 0.6, tone: 0.25, echo: 0.65 };
      if (o.chords.groove) mix.chords = { level: o.chords.groove, tone: ramp(0.3, o.chordTone, p) };
    },

    // Everything. The peak doubles the hook an octave up in its second half;
    // the final drop trades theme A and B every 8 bars.
    drop({ s, step, mix, varied, fill }) {
      const theme = s.theme === "AB" ? (Math.floor(s.bar / 8) % 2 ? "B" : "A") : s.theme;
      const late = s.bar >= 16;
      mix.drums = { ...mix.drums, pattern: varied("drums", theme), layers: { ...ALL, ride: +(late || !!s.peak) }, fill: fill() };
      mix.bass = { ...mix.bass, pattern: varied("bass", theme), mode: o.bass };
      mix.hook = { ...mix.hook, pattern: varied("hook", theme), octave: s.peak && late ? 0.45 : 0 };
      const chords = s.peak ? o.chords.peak : o.chords.drop;
      if (chords) mix.chords = { level: chords, tone: o.chordTone };
      mix.impact = s.bar === 0 && step === 0;
    },

    // The drums drop out (soft hats come back halfway), chords swell, the bass
    // holds their roots, and the hook comes in and morphs from A into B
    breakdown({ s, p, step, mix }) {
      mix.drums = { ...mix.drums, pattern: "A", layers: { closed: p > 0.5 ? 0.55 : 0 } };
      mix.bass = { ...mix.bass, mode: "roots", level: 0.75, tone: 0.3 };
      mix.chords = { level: ramp(0.55, 1, s.bar / 2 + step / 32), tone: ramp(0.35, 0.75, p) };
      const silent = s.bars >= 24 ? 8 : 4; // bars of chords alone first
      const stage = Math.floor((s.bar - silent) / 4);
      if (stage >= 0) {
        mix.hook = { ...mix.hook, pattern: MORPH[Math.min(3, stage)], level: 0.85, tone: ramp(0.55, 0.9, p), echo: 0.75 };
      }
    },

    // The kick comes back muffled and opens up while the drums morph towards
    // the next theme; a roll speeds up, the noise riser climbs, and the last
    // half beat is silent
    build({ s, p, step, mix, lastBar }) {
      const into = s.into;
      const stage = Math.min(3, Math.floor(s.bar / 2));
      mix.drums = {
        ...mix.drums,
        pattern: into === "B" ? MORPH[stage] : "A",
        layers: { kick: 1, closed: 1, open: +(s.bar < s.bars / 2) },
        tone: ramp(0.25, 1, p ** 1.5),
        roll: s.bar < s.bars / 2 ? 1 : s.bar < s.bars - 2 ? 2 : 3,
        rollVoice: o.rollVoice,
      };
      mix.bass = { ...mix.bass, pattern: into, mode: o.bass, level: lastBar ? 0 : 0.85, tone: ramp(0.25, 0.7, p) };
      mix.hook = { ...mix.hook, pattern: into, level: 0.8, tone: ramp(0.3, 1, p) };
      if (into === "B") mix.chords = { level: ramp(0.8, 0, p), tone: ramp(0.75, 1, p) };
      mix.riser = p ** 1.6;
      mix.gap = lastBar && step >= 14;
    },

    // Drums alone, swept down and back up, before the final drop
    break({ s, p, step, mix, varied, lastBar }) {
      mix.drums = {
        ...mix.drums,
        pattern: varied("drums", "B"),
        layers: { ...ALL, ride: 0 },
        tone: 1 - 0.55 * Math.sin(Math.PI * p),
        fill: lastBar && step >= 12 ? "snare" : null,
      };
      mix.riser = s.bar >= s.bars - 4 ? 0.6 * ((p - 0.5) * 2) ** 2 : 0;
    },

    // Back to theme A and stripped down to the kick and hats, closing up,
    // then fading out
    outro({ s, p, mix, varied }) {
      const half = s.bars / 2;
      mix.drums = {
        ...mix.drums,
        pattern: varied("drums", "A"),
        layers: { kick: 1, closed: 1, ride: +(s.bar < half), open: +(s.bar < half), clap: +(s.bar < half), snare: +(s.bar < half), rim: +(s.bar < half / 2) },
        tone: ramp(1, 0.35, (p - 0.5) * 2),
      };
      if (s.bar < half) mix.bass = { ...mix.bass, pattern: varied("bass", "A"), mode: o.bass, tone: ramp(1, 0.3, p * 2) };
      if (s.bar < half / 2) mix.hook = { ...mix.hook, pattern: "A", level: 0.7, echo: 0.7 };
      if (o.outroChords) mix.chords = { level: ramp(o.outroChords, 0, p), tone: ramp(0.6, 0.3, p) };
      mix.fade = ramp(1, 0, (p - 0.75) * 4);
    },
  };
}

// ── Song ────────────────────────────────────────────────────

export function songForm(options = {}) {
  const o = {
    intro: { drums: [[4, "closed"]], tone: [0.3, 0.7], chords: 0.8, bass: null },
    drumTone: 1,
    kit: { ...ALL, ride: 0 }, // the drums that play in verses and choruses
    verse: { hook: 0.6, hookFrom: 8, chords: 0.7, bass: "follow" },
    chorus: { bass: "follow", chords: 0.9, impact: false, octave: 0 },
    bridge: { drums: { closed: 0.7, rim: 1, open: 0.5 } },
    outro: { drums: [["closed", 1], ["kick", 0.5]] },
    lastFill: null, // a fill for the last bar of every section, instead of the usual
    ...options,
  };
  // A section's last bar gets the style's big fill, if it has one
  const fillFor = ({ fill, lastBar, step }) => (lastBar && o.lastFill && step >= fillStart(o.lastFill) ? o.lastFill : fill());
  return {
    // Chords first, the drums coming in muffled
    intro(c) {
      const { s, p, mix } = c;
      mix.drums = { ...mix.drums, pattern: "A", layers: joined(o.intro.drums, s.bar), tone: ramp(o.intro.tone[0], o.intro.tone[1], p), fill: fillFor(c) };
      mix.chords = { level: o.intro.chords, tone: ramp(0.45, 0.7, p) };
      if (o.intro.bass && s.bar >= o.intro.bass.from) {
        mix.bass = { ...mix.bass, pattern: "A", mode: o.intro.bass.mode, level: 0.8, tone: ramp(0.2, 0.6, p) };
      }
    },

    // Theme A. The melody joins partway through the first verse, from the
    // start of later ones.
    verse(c) {
      const { s, mix, varied } = c;
      mix.drums = { ...mix.drums, pattern: varied("drums", "A"), layers: o.verse.drums ?? o.kit, tone: o.drumTone, fill: fillFor(c) };
      mix.bass = { ...mix.bass, pattern: varied("bass", "A"), mode: o.verse.bass, tone: 0.75 };
      mix.chords = { level: o.verse.chords, tone: 0.55 };
      if (s.bar >= (s.n > 1 ? 0 : o.verse.hookFrom)) {
        mix.hook = { ...mix.hook, pattern: varied("hook", "A"), level: o.verse.hook, tone: 0.7 };
      }
    },

    // Theme B, everything up. The last chorus doubles the melody an octave up
    // in its second half.
    chorus(c) {
      const { s, step, mix, varied } = c;
      mix.drums = { ...mix.drums, pattern: varied("drums", "B"), layers: o.chorus.drums ?? o.kit, tone: Math.min(1, o.drumTone + 0.1), fill: fillFor(c) };
      mix.bass = { ...mix.bass, pattern: varied("bass", "B"), mode: o.chorus.bass, tone: 0.9 };
      mix.chords = { level: o.chorus.chords, tone: 0.75 };
      mix.hook = { ...mix.hook, pattern: varied("hook", "B"), tone: 0.95, octave: s.last && s.bar >= s.bars / 2 ? o.chorus.octave : 0 };
      mix.impact = o.chorus.impact && s.bar === 0 && step === 0;
    },

    // The drums thin out, chords swell, the bass holds the roots (or keeps
    // going, in rock and jazz), and the melody morphs from A into B: a solo
    bridge(c) {
      const { s, p, mix } = c;
      const [from, to] = o.bridge.tone ?? [0.5, 0.9];
      mix.drums = { ...mix.drums, pattern: "B", layers: o.bridge.drums, tone: ramp(from, to, p), fill: fillFor(c) };
      mix.bass = o.bridge.bass
        ? { ...mix.bass, pattern: "B", mode: o.bridge.bass, level: 0.9, tone: 0.7 }
        : { ...mix.bass, mode: "roots", level: 0.75, tone: 0.45 };
      mix.chords = { level: 1, tone: ramp(0.45, 0.85, p) };
      mix.hook = { ...mix.hook, pattern: MORPH[Math.min(3, Math.floor((s.bar / s.bars) * 4))], level: 0.85, tone: 0.8, echo: 0.7 };
    },

    // Chords and a last look at theme A, the drums closing up, fading
    outro({ s, p, mix }) {
      const half = s.bar < s.bars / 2;
      mix.drums = {
        ...mix.drums,
        pattern: "A",
        layers: Object.fromEntries(o.outro.drums.map(([voice, level]) => [voice, half ? 1 : level])),
        tone: ramp(o.drumTone, 0.3, p),
      };
      mix.chords = { level: 0.9, tone: ramp(0.6, 0.3, p) };
      if (half) mix.hook = { ...mix.hook, pattern: "A", level: 0.6, tone: 0.6, echo: 0.7 };
      mix.bass = half ? { ...mix.bass, mode: "roots", level: 0.6, tone: 0.4 } : { ...mix.bass, level: 0 };
      mix.fade = ramp(1, 0, (p - 0.5) * 2);
    },
  };
}
