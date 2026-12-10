// ─────────────────────────────────────────────────────────────
//  Für Elise: Beethoven's Bagatelle in A minor, WoO 59 (1810), on the
//  recorded grand piano.
//
//  Unlike the other songs here, this one isn't original: it's
//  Beethoven's piece, note for note. The score below is the Mutopia
//  Project's public-domain engraving (fur_Elise_WoO59.ly, typeset by
//  Stelios Samelis), written in LilyPond, the text format engravers
//  use. A short reader at the bottom of this file turns it into notes:
//  a'8 is the A above middle C held for an eighth, e'' an octave
//  higher, a, an octave lower, <c' e'> a chord, r a rest, and
//  \repeat volta 2 { ... } \alternative { ... } a repeat with first
//  and second endings. Change a note in RIGHT or LEFT, save, and you'll
//  hear it.
//
//  Time: the piece is in 3/8, but the player counts 4/4 bars, so each
//  of its bars holds two of Beethoven's (twelve sixteenth notes) at
//  84 bpm: an eighth note is about 126 a minute, "poco moto". The
//  pickup, E–D♯, starts the song on the first beat.
//
//  Form (125 measures of 3/8, about 3:05):
//     0  Theme             the famous tune, pianissimo, played twice
//     8  Interlude         a brighter turn to C and G major, the
//                          E–E octave sighs, and the theme again;
//                          all of it twice
//    22  F Major           a singing new tune that blossoms into
//                          rippling thirty-second notes over C major
//    29  Theme Returns     back to A minor
//    40  Storm             a low A thrums under dark chords
//    49  Cascade           arpeggios climb three octaves and fall
//                          chromatically back to the tune
//    51  Theme, Last Time  the tune once more, slowing to the end
//
//  Like the score, the sustain pedal is read from its own line (PEDAL):
//  a note held down by the pedal rings until the pedal lifts. A
//  restruck note damps the one before, as the hammer stops the string.
//  Dynamics and the ritardandos at the end are drawn as automation
//  (see DYNAMICS and TEMPO), and each note lands a hair early or late,
//  a little louder or softer, the same way on every playback.
// ─────────────────────────────────────────────────────────────
import * as Tone from "tone";
import { automation, collector, everyStep, steps } from "../lib/music.js";
import { roomImpulse } from "../lib/room.js";
import { loadSamples, sampler } from "../lib/samples.js";

export const info = {
  title: "Für Elise",
  description:
    "Beethoven's Bagatelle in A minor, WoO 59, played note for note from a public-domain score on a recorded grand piano, with its pedalling, dynamics and a slowing close.",
  style: "Classical piano",
  bpm: 84,
  swing: 0,
  tags: ["melancholy", "acoustic", "cinematic", "opus-5-5"],
  length: 65, // bars: 65 × 240 / 84 ≈ 3:05, with the last chord ringing
  sections: [
    { name: "Theme", start: 0 },
    { name: "Interlude", start: 8 },
    { name: "F Major", start: 22 },
    { name: "Theme Returns", start: 29 },
    { name: "Storm", start: 40 },
    { name: "Cascade", start: 49 },
    { name: "Theme, Last Time", start: 51 },
  ],
};

export const load = () => loadSamples("piano");

// Levels in dB: the first place to look when balancing.
const VOLUME = { piano: 0, room: -13 };

// ── The score ────────────────────────────────────────────────
// Times below are in sixteenth notes of the score, from the pickup.

const RIGHT = String.raw`
\repeat volta 2 {
\partial 8 e''16\pp
dis'' e'' dis'' e'' b' d'' c'' a'8 r16 c' e' a' b'8 r16 e' gis' b'
c''8 r16 e'_[ e'' dis''] e'' dis'' e'' b' d'' c'' a'8 r16 c' e' a' b'8 r16 e' c'' b' }
\alternative { { a'4 } { a'8 r16 b' c''16 d'' } }
\repeat volta 2 {
e''8. g'16[ f'' e''] d''8. f'16[ e'' d''] c''8. e'16[ d'' c''] b'8 r16 e'_[ e''] r r e''[ e'''] r r dis''
e''8 r16 dis'' e'' dis'' e''16 dis'' e'' b' d'' c''
a'8 r16 c' e' a' b'8 r16 e' gis' b' c''8 r16 e'_[ e'' dis''] e'' dis'' e'' b' d'' c'' a'8 r16 c' e' a' b'8 r16 e' c'' b'}
\alternative { { a'8 r16 b'[ c'' d''] } { a'8 r16 <e' c''>[ <f' c''> <e' g' c''>] } }

\grace { f'16[ a'] } c''4 f''16. e''32 e''8([ d'']) bes''16. a''32 a''16( g'' f'' e'' d'' c'')
bes'8[ a'] \appoggiatura bes'32 a'32[ g' a' bes'] c''4 d''16[ dis''] e''8. e''16[ f'' a'] c''4 d''16. b'32
c''32[ g'' g' g''] a'[ g'' b' g''] c''[ g'' d'' g''] e''[ g'' c''' b''] a''[ g'' f'' e''] d''[ g'' f'' d'']
c''32[ g'' g' g''] a'[ g'' b' g''] c''[ g'' d'' g''] e''[ g'' c''' b''] a''[ g'' f'' e''] d''[ g'' f'' d'']
e''32[ f'' e'' dis''] e''[ b' e'' dis''] e''[ b' e'' dis''] e''8. b'16[ e'' dis'']
e''8. b'16([ e'']) dis''( e'') dis''([ e'']) dis''([ e'']) dis''( e'') dis'' e'' b' d'' c''
a'8 r16 c' e' a' b'8 r16 e' gis' b' c''8 r16 e'_[ e'' dis''] e'' dis'' e'' b' d'' c'' a'8 r16 c' e' a' b'8 r16 e' c'' b'
a'8 r16 b'16 c'' d'' e''8. g'16[ f'' e''] d''8. f'16[ e'' d''] c''8. e'16[ d'' c''] b'8 r16 e'_[( e'']) r
r16 e''[( e''']) r r dis''( e'') r r dis''[ e'' dis''] e'' dis'' e'' b' d'' c''
a'8 r16 c' e' a' b'8 r16 e' gis' b' c''8 r16 e' e'' dis'' e'' dis'' e'' b' d'' c'' a'8 r16 c' e' a' b'8 r16 e' c'' b'

a'8 r r <e' g' bes' cis''>4. <f' a' d''>4 <cis'' e''>16[ <d'' f''>] <gis' d'' f''>4 <gis' d'' f''>8 <a' c''! e''>4.
<f' d''>4 <e' c''>16[ <d' b'>] <c' fis' a'>4 <c' a'>8 <c' a'>8[ <e' c''> <d' b'>] <c' a'>4.
<e' g' bes' cis''>4. <f' a' d''>4 <cis'' e''>16[ <d'' f''>] <d'' f''>4 <d'' f''>8 <d'' f''>4.
<g' ees''>4 <f' d''>16[ <ees' c''>] <d' f' bes'>4 <d' f' a'>8 <d' f' gis'>4 <d' f' gis'>8 <c' e'! a'>4 r8 <e' b'>8 r r
\tuplet 3/2 { a16\pp [ c' e'] a'[ c'' e''] d''[ c'' b'] a'[ c'' e''] a''[ c''' e'''] d'''[ c''' b'']
a''[ c''' e'''] a'''[ c'''' e''''] d''''[ c'''' b'''] bes'''[ a''' gis'''] g'''  [ fis''' f'''] e'''[ dis''' d''']
cis'''[ c''' b''] bes''[ a'' gis''] g''[ fis'' f''] }

e''16 dis'' e'' b' d'' c'' a'8 r16 c' e' a' b'8 r16 e' gis' b'
c''8 r16 e'_[ e'' dis''] e'' dis'' e'' b' d'' c'' a'8 r16 c' e' a' b'8 r16 e' c'' b'
a'8 r16 b'16 c'' d'' e''8. g'16[ f'' e''] d''8. f'16[ e'' d''] c''8. e'16[ d'' c''] b'8 r16 e'_[( e'']) r
r16 e''[( e''']) r r dis''( e'') r r dis''[ e'' dis''] e'' dis'' e'' b' d'' c''
a'8 r16 c' e' a' b'8 r16 e' gis' b' c''8 r16 e'_[ e'' dis''] e'' dis'' e'' b' d'' c'' a'8 r16 c' e' a' b'8 r16 e' c'' b'
a'8 r
`;

const LEFT = String.raw`
\repeat volta 2 {
\partial 8 r8\pp R4. a,16 e a r16 r8 e,16 e gis r r8
a,16 e a r r8 R4. a,16 e a r r8
e,16 e gis r r8 }
\alternative { { a,16 e a r } { a,16[ e a16] r r8 } }
\repeat volta 2 {
c16 g c' r r8 g,16 g b r r8
a,16 e a r r8 e,16 e e' r r e'16_[( e'']) r r dis''[ e''] r r16 dis''[ e''] r r8 R4.
a,16 e a r16 r8 e,16 e gis r r8
a,16 e a r r8 R4. a,16 e a r r8
e,16 e gis r r8 }
\alternative { { a,16 e a r r8 } { a,16[ e a] <bes c'>[ <a c'> <g bes c'>] } }

f16 a c' a c' a f bes d' bes d' bes f e' <f g bes> e' <f g bes> e' f a c' a c' a f a c' a c' a e a c' a <d d'> f
g16 e' g e' g f' <c' e'>8 r16 <f' g'>[ <e' g'> <d' f' g'>] <c' e' g'>8 <f a>8[ <g b>]
c'8 r16 <f' g'>[ <e' g'> <d' f' g'>] <c' e' g'>8 <f a>8[ <g b>] <gis b>8 r r R4.
R4. R4. R4. a,16 e a r16 r8 e,16 e gis r r8 a,16 e a r r8
R4. a,16 e a r r8 e,16 e gis r r8 a,16 e a r r8
c16 g c' r r8 g,16 g b r r8 a,16 e a r r8 e,16 e e' r r
e'16(_[ e'']) r r dis''([ e'']) r r dis''([ e'']) r r8 R4.
a,16 e a r16 r8 e,16 e gis r r8 a,16 e a r r8 R4. a,16 e a r r8 e,16 e gis r r8

a,16 a, a, a, a, a, a, a, a, a, a, a, a, a, a, a, a, a, a, a, a, a, a, a, a, a, a, a, a, a,
<d, a,> <d, a,> <d, a,> <d, a,> <d, a,> <d, a,> <dis, a,> <dis, a,> <dis, a,> <dis, a,> <dis, a,> <dis, a,>
<e, a,> <e, a,> <e, a,> <e, a,> <e, gis,> <e, gis,> <a,, a,> a, a, a, a, a, a, a, a, a, a, a, a, a, a, a, a, a, a, a, a, a, a, a,
bes, bes, bes, bes, bes, bes, bes, bes, bes, bes, bes, bes, bes, bes, bes, bes, bes, bes,
b,! b, b, b, b, b, c4 r8 <e gis>8 r r
a,,8 r <a c' e'> <a c' e'> r <a c' e'> <a c' e'> r <a c' e'> <a c' e'> r r R4.

R4. a,16 e a r r8 e,16 e gis r r8
a,16 e a r r8 R4.
a,16 e a r r8 e,16 e gis r r8 a,16 e a r r8
c16 g c' r r8 g,16 g b r r8
a,16 e a r r8 e,16 e( e') r r
e'16(_[ e'']) r r dis''([ e'']) r r dis''([ e'']) r r8 R4.
a,16 e a r16 r8 e,16 e gis r r8 a,16 e a r r8 R4.
a,16  e a r r8 e,16  e gis r r8  <a,, a,>8 r
`;

// The sustain pedal, as the score marks it: s is a silent spacer,
// \sustainOn presses the pedal and \sustainOff lifts it.
const PEDAL = String.raw`
\repeat volta 2 {
  \partial 8 s8
  s4.
  s4\sustainOn s16. s32\sustainOff
  s4\sustainOn s16. s32\sustainOff
  s4\sustainOn s16. s32\sustainOff
  s4.
  s4\sustainOn s16. s32\sustainOff
  s4\sustainOn s16. s32\sustainOff
}
\alternative { { s4 } { s4. } }
\repeat volta 2 {
  s4\sustainOn s16. s32\sustainOff
  s4\sustainOn s16. s32\sustainOff
  s4.\sustainOn
  s4.
  s4 s16. s32\sustainOff
  s4.
  s4.
  s4\sustainOn s16. s32\sustainOff
  s4\sustainOn s16. s32\sustainOff
  s4\sustainOn s16. s32\sustainOff
  s4.
  s4\sustainOn s16. s32\sustainOff
  s4.
}
\alternative { { s4. } { s4. } }
\repeat unfold 17 { s4. }
s4\sustainOn s16. s32\sustainOff
s4\sustainOn s16. s32\sustainOff
s4.
s4\sustainOn s16. s32\sustainOff
s4\sustainOn s16. s32\sustainOff
s4.
s4\sustainOn s16. s32\sustainOff
s4.
s4.
s4.\sustainOn
s4 s16. s32\sustainOff
\repeat unfold 26 { s4. }
s4.\sustainOn
\repeat unfold 3 { s4. }
s4 s16. s32\sustainOff
s4.
s4\sustainOn s16. s32\sustainOff
s4\sustainOn s16. s32\sustainOff
s4\sustainOn s16. s32\sustainOff
s4.
s4\sustainOn s16. s32\sustainOff
s4\sustainOn s16. s32\sustainOff
s4.
s4\sustainOn s16. s32\sustainOff
s4\sustainOn s16. s32\sustainOff
s4\sustainOn s16. s32\sustainOff
s4.\sustainOn
s4 s16. s32\sustainOff
s4.
s4.
s4\sustainOn s16. s32\sustainOff
s4\sustainOn s16. s32\sustainOff
s4.
s4.
s4\sustainOn s16. s32\sustainOff
s4\sustainOn s16. s32\sustainOff
s4
`;

// ── Expression ───────────────────────────────────────────────
// How hard the keys are struck (velocity), at points in the score
// (in sixteenths), sliding between them.
const DYNAMICS = automation([
  [0, 0.42], [96, 0.42], // Theme: pianissimo, twice
  [98, 0.5], [130, 0.6], [146, 0.55], [158, 0.42], [182, 0.42], // Interlude
  [184, 0.5], [214, 0.6], [230, 0.55], [242, 0.42], [264, 0.46], // ... again
  [266, 0.56], [300, 0.64], [314, 0.58], [330, 0.66], [340, 0.6], [354, 0.42], // F Major
  [482, 0.42], // Theme Returns
  [488, 0.52], [520, 0.8], [548, 0.84], [570, 0.62], [588, 0.5], // Storm
  [590, 0.38], [605, 0.74], [620, 0.42], // Cascade: up, then falling away
  [700, 0.4], [750, 0.3], // Theme, last time, fading
]);

// How much slower than the beat (1 = in time), at points in the score:
// a breath at the bottom of the Cascade and a long ritardando at the end.
const TEMPO = automation([
  [0, 1], [610, 1], [620, 1.45], [621, 1], [726, 1], [744, 1.9],
]);
// Holding the last chord: how many seconds it rings
const LAST_CHORD = 4.5;

// The left hand sits under the right; inner notes of the right hand's
// arpeggios (below B4, off the beat) sit under the melody.
const LEFT_HAND = 0.74, INNER = 0.82;

// ── Playing ──────────────────────────────────────────────────
// A score sixteenth, in seconds: twelve to the player's 4/4 bar
const sixteenth = () => steps(16 / 12);

// Same every playback: a hash of the note's position, 0 to 1
const jitter = (time, pitch, seed) => {
  const x = Math.sin(time * 12.9898 + pitch * 78.233 + seed * 37.719) * 43758.5453;
  return x - Math.floor(x);
};

// Score time → played time, both in sixteenths, following TEMPO
const warp = (() => {
  const table = [0];
  for (let t = 0; t < 800; t += 0.125) table.push(table.at(-1) + 0.125 * TEMPO(t + 0.0625));
  return (t) => {
    const i = Math.max(0, Math.min(table.length - 2, Math.floor(t / 0.125)));
    return table[i] + (table[i + 1] - table[i]) * (t / 0.125 - i);
  };
})();

let notes; // read once, kept between rebuilds
function readNotes() {
  const pedal = readScore(PEDAL).pedal;
  // When the pedal next lifts after a time (or never)
  const lifts = (t) => pedal.find((p) => !p.down && p.time > t)?.time;
  const pressed = (t) => pedal.findLast((p) => p.time <= t)?.down ?? false;
  const hands = [[readScore(RIGHT), 1], [readScore(LEFT), LEFT_HAND]];
  const all = [];
  for (const [{ events }, level] of hands) {
    for (const event of events) {
      let end = event.time + event.length;
      if (pressed(end - 0.01)) end = Math.max(end, lifts(end - 0.01) ?? end);
      for (const pitch of event.notes) {
        const inner = level === 1 && pitch < 71 && (event.time - 2) % 6 !== 0 ? INNER : 1;
        all.push({ time: event.time, end, pitch, level: level * inner, grace: event.grace });
      }
    }
  }
  const last = Math.max(...all.map((n) => n.time));
  for (const n of all) {
    n.start = warp(n.time);
    n.stop = n.time === last ? warp(n.time) + LAST_CHORD / sixteenth() : warp(n.end);
  }
  return all.sort((a, b) => a.start - b.start);
}

export function createSong() {
  const { add, dispose } = collector();
  notes ??= readNotes();

  // The piano, a touch darkened, in a medium room
  const out = add(new Tone.Gain(1).toDestination());
  const tone = add(new Tone.Filter({ type: "lowpass", frequency: 7500, rolloff: -12 }).connect(out));
  const room = add(new Tone.Convolver(roomImpulse(2.2, { bright: 5500, dark: 1200 })));
  room.chain(add(new Tone.Volume(VOLUME.room)), out);
  tone.connect(room);
  const piano = add(sampler("piano", { release: 0.35, volume: VOLUME.piano }));
  piano.connect(tone);

  // At the start of each bar, play every note that starts in it
  const byBar = Map.groupBy(notes, (n) => Math.floor(n.start / 12));
  add(everyStep(({ time, bar, step }) => {
    if (step !== 0) return;
    const s = sixteenth();
    for (const n of byBar.get(bar) ?? []) {
      const late = (jitter(n.time, n.pitch, 1) - 0.5) * 0.012;
      const at = time + (n.start - bar * 12) * s + Math.max(0, late);
      const velocity = DYNAMICS(n.time) * n.level * (0.93 + 0.12 * jitter(n.time, n.pitch, 2)) * (n.grace ? 0.8 : 1);
      const note = Tone.Frequency(n.pitch, "midi").toNote();
      piano.triggerRelease(note, at); // the hammer damps the string's last note
      piano.triggerAttackRelease(note, Math.max(0.05, (n.stop - n.start) * s), at, velocity);
    }
  }));

  return dispose;
}

// ── Reading the score ────────────────────────────────────────
// The LilyPond the score above uses, turned into
// { events: [{ time, length, notes: [midi], grace }], pedal: [{ time, down }], length },
// with times and lengths in sixteenth notes and repeats played out.
const NAMES = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
const TOKEN = /\\[a-zA-Z]+|[{}<]|>\d*\.*|[a-zA-Z]+[',]*!?\d*\.*|\d+\/\d+|\d+/g;
const NOTE = /^(?:[a-g](?:is|es)*|[rRs])[',]*!?\d*\.*$/;

function midiOf(word) {
  const [, name, acc, marks] = word.match(/^([a-g])((?:is|es)*)([',]*)/);
  let midi = 48 + NAMES[name]; // c with no marks is C3
  midi += (acc.match(/is/g) ?? []).length - (acc.match(/es/g) ?? []).length;
  for (const m of marks) midi += m === "'" ? 12 : -12;
  return midi;
}
const lengthOf = (digits, dots) => {
  let len = 16 / Number(digits), add = len;
  for (let i = 0; i < dots; i++) len += add /= 2;
  return len;
};

function readScore(text) {
  const tokens = text
    .replace(/%.*$/gm, "")
    .replace(/\\markup\s*\{(?:[^{}]|\{[^{}]*\})*\}/g, "")
    .replace(/\\key \w+ \\\w+|\\(?:clef|time|tupletSpan|partial|ottava) \S+|"[^"]*"|#\([^)]*\)|#'?\S+/g, "")
    .match(TOKEN);
  let i = 0;
  // Parse into a tree first, so repeats can unfold
  function block() {
    const items = [];
    while (i < tokens.length && tokens[i] !== "}") {
      const t = tokens[i++];
      if (t === "{") { items.push({ seq: block() }); i++; }
      else if (t === "\\repeat") {
        const kind = tokens[i++], times = Number(tokens[i++]);
        i++; // {
        const body = block(); i++;
        let alts = null;
        if (tokens[i] === "\\alternative") {
          i += 2; alts = [];
          while (tokens[i] === "{") { i++; alts.push(block()); i++; }
          i++;
        }
        items.push({ repeat: kind, times, body, alts });
      } else if (t === "\\tuplet") {
        const [n, d] = tokens[i++].split("/").map(Number);
        i++; const body = block(); i++;
        items.push({ scale: d / n, body });
      } else if (t === "\\grace" || t === "\\appoggiatura") {
        if (tokens[i] === "{") { i++; items.push({ grace: block() }); i++; }
        else items.push({ grace: [tokens[i++]] });
      } else if (t === "<") {
        const notes = [];
        while (!tokens[i].startsWith(">")) notes.push(tokens[i++]);
        const close = tokens[i++];
        items.push({ chord: notes, dur: close.slice(1) });
      } else if (t === "\\sustainOn" || t === "\\sustainOff") items.push({ pedal: t === "\\sustainOn" });
      else if (NOTE.test(t)) items.push({ word: t });
      // anything else (\pp, numbers) is ignored
    }
    return items;
  }
  const tree = block();

  const events = [], pedal = [];
  let now = 0, last = 1;
  const duration = (spec) => {
    const m = spec.match(/(\d+)(\.*)/);
    if (m) last = lengthOf(m[1], m[2].length);
    return last;
  };
  function play(items, scale = 1) {
    for (const item of items) {
      if (item.seq) play(item.seq, scale);
      else if (item.repeat) {
        for (let n = 0; n < item.times; n++) {
          play(item.body, scale);
          if (item.alts) play(item.alts[Math.min(n, item.alts.length - 1)], scale);
        }
      } else if (item.scale) play(item.body, scale * item.scale);
      else if (item.grace) {
        // grace notes: quick, just before the beat
        const notes = item.grace.filter((w) => /^[a-g]/.test(w));
        notes.forEach((w, k) => events.push({ time: now - (notes.length - k) * 0.4, length: 0.4, notes: [midiOf(w)], grace: true }));
      } else if (item.pedal !== undefined) pedal.push({ time: now, down: item.pedal });
      else if (item.chord) {
        const len = duration(item.dur) * scale;
        events.push({ time: now, length: len, notes: item.chord.map(midiOf) });
        now += len;
      } else {
        const w = item.word;
        const len = duration(w.replace(/^[a-g](?:is|es)*[',]*!?|^[rRs]/, "")) * scale;
        if (/^[a-g]/.test(w)) events.push({ time: now, length: len, notes: [midiOf(w)] });
        now += len;
      }
    }
  }
  play(tree);
  return { events, pedal, length: now };
}

