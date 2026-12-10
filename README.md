# warrick.band

Original songs written in code and played live in the browser with
[Tone.js](https://tonejs.github.io/): a player to listen with, and a place to write new ones.

```bash
npm install
npm run dev
```

Open the URL it prints (usually http://localhost:5173), pick a song and press **Play**.
Edit its file in `src/songs/` and save: the new version takes over without stopping playback.
The **Magenta** page (`/magenta/`) writes whole songs with machine learning, in eight styles: see
[The Magenta page](#the-magenta-page).

## Songs

Each file in `src/songs/` is one song. The first 32 were written by Claude Opus 5.5 at
extra effort, so they also carry the `opus-5-5-extra` tag (left out of the table below).

| # | Song | Style | Length | Tags |
| --- | --- | --- | --- | --- |
| 01 | First Light | Lo-fi loop, A minor, 84 bpm | loop | chill, dreamy, lo-fi |
| 02 | Gravity Well | Half-time bass music, G minor, 140 bpm | 5:02 | dark, epic, bass-heavy, half-time |
| 03 | Night Swim | Deep house, F minor, 122 bpm | 4:59 | night, dance, hypnotic |
| 04 | Neon Causeway | Synthwave, D minor, 104 bpm | 4:37 | night, uplifting, retro |
| 05 | Rainline | Liquid drum & bass, C minor, 174 bpm | 4:58 | night, melancholy, jazzy, dance |
| 06 | Glasshouse | Ambient, partly generative, D Lydian, 66 bpm | 4:07 | chill, dreamy, uplifting |
| 07 | Acid Cathedral | Acid techno, A minor, 132 bpm | 5:49 | dark, dance, hypnotic |
| 08 | Cartridge | Chiptune game theme, C major, 150 bpm | 3:06 | playful, uplifting, retro |
| 09 | Harbor Dub | Roots dub, B minor, 74 bpm | 4:58 | chill, bass-heavy, global, groovy |
| 10 | Paper Lanterns | Future bass, F major, 150 bpm half-time | 3:31 | uplifting, dance, half-time |
| 11 | Slow Orbit | Trip-hop, E minor, 86 bpm | 4:22 | night, melancholy, cinematic, lo-fi |
| 12 | Gearbox Funk | Glitch-hop funk, B flat minor, 108 bpm | 4:00 | playful, bass-heavy, groovy |
| 13 | Copper Sun | Afro house, A Dorian, 122 bpm | 4:59 | uplifting, global, dance, groovy |
| 14 | Velvet Hour | Neo-soul, E flat major, 78 bpm | 4:06 | chill, night, jazzy, groovy |
| 15 | Blue Ledger | Small-combo swing, B flat major, 140 bpm | 4:38 | night, acoustic, jazzy, groovy |
| 16 | Rude Junction | Ragga jungle, D minor, 164 bpm | 4:59 | dark, bass-heavy, dance |
| 17 | Kintsugi | Cinematic ambient, D "in" scale, 70 bpm | 4:00 | melancholy, acoustic, cinematic, global |
| 18 | Starfall Overture | Orchestral, C minor rising to E flat major, 92 bpm | 4:31 | uplifting, epic, cinematic |
| 19 | Pastel Highway | 1980s city pop, F major, 112 bpm | 4:00 | uplifting, retro, groovy |
| 20 | Halcyon Gate | Uplifting trance, B flat minor to D flat major, 138 bpm | 6:02 | uplifting, epic, dance |
| 21 | Lime & Linen | Bossa nova, D major, 132 bpm | 3:31 | chill, acoustic, global, jazzy |
| 22 | Sodium Streetlight | UK garage 2-step, G minor, 132 bpm | 4:00 | night, bass-heavy, dance, groovy |
| 23 | Carbon Lattice | Neurofunk drum & bass, F minor, 172 bpm | 5:01 | dark, bass-heavy, dance |
| 24 | Phase Garden | Minimalist phase music, A Mixolydian, 120 bpm | 4:56 | dreamy, acoustic, hypnotic |
| 25 | Saffron Courtyard | Rumba flamenca, A Phrygian, 112 bpm | 4:00 | uplifting, acoustic, global, groovy |
| 26 | Brick & Mortar | Boom-bap hip-hop, D minor, 90 bpm | 3:33 | chill, jazzy, lo-fi, groovy |
| 27 | Mirrorball Motel | Nu-disco, A minor lifting to C major, 118 bpm | 5:01 | playful, retro, dance, groovy |
| 28 | Lighthouse Keeper | Post-rock, D major and B minor, 96 bpm | 6:00 | melancholy, epic, cinematic |
| 29 | Dust Devil | Cinematic western, E minor, 84 bpm | 3:31 | epic, acoustic, cinematic |
| 30 | Tango for a Broken Clock | Tango nuevo, D minor, 118 bpm | 3:56 | dark, acoustic, global |
| 31 | Ember Drift | Half-time chillstep, C sharp minor, 140 bpm | 4:55 | chill, melancholy, bass-heavy, half-time |
| 32 | Moth Lullaby | Music-box lullaby in 12/8, F major, 56 bpm | 3:09 | dreamy, night, acoustic |
| 33 | Tidal Relay | Progressive breaks, 128 bpm | 4:15 | night, uplifting, bass-heavy, dance, astra-6-2-high |
| 34 | Apricot Steps | Jazz-funk, 102 bpm | 3:45 | playful, jazzy, groovy, astra-6-2-high |
| 35 | Red Mesa Wire | Desert blues, 112 bpm | 4:00 | hypnotic, global, groovy, astra-6-2-high |
| 36 | Folded Satellites | Melodic IDM, 96 bpm | 4:00 | dreamy, playful, hypnotic, astra-6-2-high |
| 37 | Sunday Windows | Gospel soul, 76 bpm | 3:47 | uplifting, chill, jazzy, groovy, astra-6-2-high |
| 38 | Afterimage Arcade | Electro, 124 bpm | 4:07 | retro, playful, bass-heavy, dance, astra-6-2-high |
| 39 | Ink on the Platform | Chamber piano, 72 bpm | 4:00 | melancholy, acoustic, cinematic, astra-6-2-high |
| 40 | Saltwater Polaroid | Balearic, 110 bpm | 4:04 | chill, uplifting, dance, groovy, astra-6-2-high |
| 41 | Five Against the Sky | Cinematic electronica, 100 bpm | 4:28 | epic, cinematic, hypnotic, astra-6-2-high |
| 42 | The Last Tram | Dub techno, 126 bpm | 4:34 | night, dark, dance, hypnotic, astra-6-2-high |
| 43 | Loose Gravel | Freeform bass, F minor, 144 bpm | 3:20 | dark, bass-heavy, half-time, astra-6-2-high |
| 44 | Kiln Teeth | Warehouse techno, E minor, 138 bpm | 3:43 | dark, bass-heavy, dance, hypnotic, astra-6-2-high |
| 45 | Pocket Dial | Bassline garage, B flat minor, 132 bpm | 3:24 | playful, bass-heavy, groovy, dance, astra-6-2-high |
| 46 | Brine Pool | Deep dub techno, G minor, 122 bpm | 3:56 | night, bass-heavy, hypnotic, astra-6-2-high |
| 47 | Mercury Switch | Acid electro, A minor, 146 bpm | 3:30 | epic, bass-heavy, dance, astra-6-2-high |

To add a song, create a new file in `src/songs/` (copy an existing one to start).
It shows up in the list automatically, ordered by file name. Each song file exports:

```js
export const info = {
  title: "My Song",
  description: "One line about it.",
  style: "Deep house", // optional; a short label for the song list
  bpm: 120,
  swing: 0,          // optional
  tags: ["chill", "jazzy", "groovy"], // optional; see Tags below
  length: 64,        // in bars; leave out to loop forever
  sections: [        // optional; shown as a clickable bar in the player
    { name: "Intro", start: 0 },
    { name: "Drop", start: 16 },
  ],
};

export function createSong() {
  // build instruments and patterns, then return a function that disposes them
}
```

### Recorded instruments

Synths are good at synth sounds, but a piano or a string section built from
oscillators sounds like a cheap keyboard. For real instruments, play recordings.
They live in `public/samples/` (each folder has a README with its source and
license), and `src/lib/samples.js` plays them.

Most songs play their acoustic instruments this way: drums, pianos, strings,
guitars, brass, mallets and hand percussion. What is meant to sound like a machine
stays synthesized: most basses, leads and synth pads in the electronic songs, the
drum-machine kicks, hats and claps of house and techno, and every sound in
Gravity Well, Neon Causeway, Acid Cathedral and Cartridge.

A song that uses samples also exports `load()`, and the player waits for it before
calling `createSong()`. The samples download the first time; after that every
rebuild (Stop, a section jump, a save) reuses them, so they play at once:

```js
import { kit, loadSamples, sampler } from "../lib/samples.js";

export const load = () => Promise.all(["piano", "drums"].map(loadSamples));

export function createSong() {
  // Instruments with notes take the same calls as a PolySynth
  const piano = sampler("piano", { release: 0.8 }).toDestination();
  // piano.triggerAttackRelease(["C4", "E4", "G4"], "2n", time, 0.6);

  // Kits play named hits; levels set them against each other, in dB
  const drums = kit("drums", { volume: -6, levels: { hatPedal: -8 } }).toDestination();
  // drums.play("snare", time, 0.7);
  // drums.play("tom", time, 0.8, { rate: 0.8 }); // rate retunes a hit
}
```

Every recording is levelled when it's built, so volume 0 is about as loud on one
instrument as another. Velocity sets how loud a note is and, where an instrument
was recorded at more than one dynamic, which recording plays, so a soft note
sounds soft rather than just quiet. Kits take turns between recordings of the
same hit, so a repeated hit doesn't sound like a machine. Blue Ledger is a full
example: a recorded kit, plucked bass, piano and muted trumpet, whose scoops and
falls are bends.

Songs built on `src/lib/arranged-song.js` choose recorded presets by name instead
(`sound: { chords: "piano", lead: "piano", bass: "piano" }`) and export
`load = () => loadArrangement(score)`. The recorded presets are `piano`, `felt` (the
same piano, darkened), `strings` (also every song's pad), `guitar` (steel strings),
`nylon`, `marimba`, `vibes`, `trumpet`, `horn`, `clarinet` and `violin` (solo).
`mallet`, `brass` and `reed` are their synthesized counterparts, kept for songs that
want a machine's sound, as are `electric`, `glass`, `organ`, `analog` and `pluck`. `kit: true` plays
the drums on the recorded kit, and an object swaps single drums for other hits:
Red Mesa Wire's `kit: { rim: "hand-percussion/congaHigh", hat: "hand-percussion/shaker" }`.
Ink on the Platform is the example.

The shared engine plays with a player's feel. The recorded presets, `electric` and
`organ` land a few milliseconds behind the beat, by a different amount on every note,
and no two notes are quite as loud; guitars strum back up on the off-beats. A recorded
kit gets the same feel, its snare laying back the most. Synthesizers and drum machines
keep exact time. The feel is the same on every playback; `sound: { feel: .5 }` halves
it and `feel: 0` turns it off. The engine's room is a convolution reverb whose impulse
`src/lib/room.js` builds once and keeps, so it is there from a section's first note;
`room` (0 to 1) sets its size.

The instruments (their names are what `sampler()` and `kit()` take):

| Kind | Instruments |
| --- | --- |
| Keys | `piano`, `harmonium` (also a stand-in for bandoneon) |
| Strings | `strings` (a section: cellos, violas, violins), `strings-spiccato` (the section's short bounced strokes), `violin` (solo), `contrabass` (bowed), `contrabass-pizz` (plucked: jazz and tango bass), `harp`, `guitar-nylon`, `guitar-acoustic` |
| Brass and wind | `trumpet`, `trumpet-harmon` (muted), `horn`, `trombone`, `flute`, `clarinet`, `bassoon`, `harmonica` (chromatic, with vibrato: also a stand-in for melodica) |
| Tuned percussion | `marimba`, `vibraphone`, `glockenspiel`, `timpani` |
| Kits | `drums` (kick, snare, ghost, rim, hat, hatOpen, hatPedal, tom, tomLow, ride, bell, crash), `orchestral-percussion` (bassDrum, cymbals, snare, gong), `hand-percussion` (cajonBass, cajonTone, cajonSlap, claps, clap, shaker, woodblock, claves, anvil, frameDrum, frameDrumMuted, handBell, conga, congaLow, congaHigh) |

`src/lib/sample-library.json` lists every file, note and dynamic.

The recordings come from the [VSCO 2 Community Edition](https://github.com/sgossner/VSCO-2-CE)
and the [Versilian Community Sample Library](https://github.com/sgossner/VCSL) (both
CC0), the Salamander Grand Piano by Alexander Holm (CC BY 3.0), and
[tonejs-instruments](https://github.com/nbrosowsky/tonejs-instruments) by Nicholaus
Brosowsky (CC BY 3.0) for the guitars and harmonium. Anything licensed CC BY needs a
credit in the page footer.

**Adding or changing one:** `scripts/samples.config.js` says which recordings each
instrument uses, pinned to a commit of its source. `npm run samples -- <name>`
(it needs [ffmpeg](https://ffmpeg.org/)) downloads them, trims the silence in front
so notes land on the beat, checks each note's pitch against its file name, levels
them, writes mono MP3s to `public/samples/<name>/` and updates the library. Run
`npm run samples -- --list` first to see which files it would take and how big the
result will be. Keep the total small: every song that uses an instrument downloads it.

## The player

The player sits at the top of the page, with every song in a grid below it.

- Click a section to jump there. ← and → move between sections.
- The buttons beside **Play** (or Shift ← and Shift →) go to the previous or next song,
  in the list as it's filtered. If a song is playing, the next one plays too.
- Stop returns to where you last started, so you can loop over the part you're working on.
- The tempo slider changes the speed live. Picking a song resets it to the song's tempo.
- The picture above the sections has four looks; pick one with the buttons in its corner,
  or press V (Shift V goes back). The page remembers your choice.
  - **Bars**: the spectrum, low notes on the left.
  - **Scope**: the waveform itself, like an oscilloscope, with a fading trail.
  - **Waterfall**: the spectrum scrolling past over about 15 seconds, bass at the bottom,
    with each section labelled where it starts. Good for seeing a song's shape.
  - **Halo**: a ring of the spectrum (bass at the bottom, treble at the top) that swells
    with the bass and throws off sparks on the beat.

Finding a song:

- **Search** (press `/`) looks through titles, styles, descriptions, tags and song
  numbers; every word you type has to match. Enter plays the first match, Esc clears it.
- **Tags** narrow the list. Press several to combine them (chill + jazzy shows songs
  with both); each tag shows how many songs you'd get, and greys out when that's none.
  A tag under the playing song's title shows every song with that tag.
- The search and tags are kept in the URL (`?tags=chill,jazzy&q=piano`), so a filtered
  list can be bookmarked. **clear**, next to the count, shows every song again.

### Tags

Tags come in four groups, and the song list shows them in rows by group. Give a song
three or four: one or two moods, then whichever sound and rhythm tags fit. Then add a
"made by" tag for who wrote it.

| Group | Tag | Means |
| --- | --- | --- |
| mood | `chill` | relaxed, easy to have on |
| | `dreamy` | floating, soft-focus, slow to change |
| | `night` | late-night: after hours, a drive, a club, bedtime |
| | `melancholy` | wistful, bittersweet, rainy |
| | `dark` | tense, heavy, menacing |
| | `playful` | fun, cheeky, bouncy |
| | `uplifting` | bright, hopeful, it lifts |
| | `epic` | big builds and a climax |
| sound | `acoustic` | played instruments (guitars, piano, horns, strings) rather than synths |
| | `bass-heavy` | the sub-bass leads |
| | `cinematic` | like a film score: themes, story, big dynamics |
| | `global` | built on a tradition from somewhere in particular (afro house, bossa, flamenco, tango, Japanese, dub) |
| | `jazzy` | jazz chords or a jazz band |
| | `lo-fi` | dusty, warm, sample-like |
| | `retro` | sounds of the 1980s, chiptune or disco |
| rhythm | `dance` | made for a dance floor (house, techno, drum & bass, trance, garage, disco) |
| | `groovy` | funky, swung, syncopated: it makes you nod |
| | `half-time` | a fast tempo with the drums at half speed |
| | `hypnotic` | repeats and slowly evolves |
| made by | `opus-5-5-extra` | written by Claude Opus 5.5 at extra effort (all of songs 1–32) |
| | `astra-6-2-high` | songs 33–47 |

The list lives in `src/tags.js`. A tag that isn't in it still works; it shows up in an
"other" row, so add it to the list (and here) if it's going to stay.

## The Magenta page

The second page, `/magenta/`, writes a whole song from one number, in one of eight styles.
Google's [Magenta](https://magenta.tensorflow.org/) writes the themes, and the style's
rules shape them and arrange the song around them. The same style and number always make
the same song, so the address (`/magenta/?style=house&song=1234`) is a link back to it.
Press N for a new song, S for the next style.

| Style | Tempo | Form | What makes it |
| --- | --- | --- | --- |
| Techno | 124-132 | club | Four on the floor, a rolling off-beat bass, a short saw hook through an echo, dark pads at the peak |
| House | 118-124 | club | A swung four on the floor, rootless ninth-chord stabs in a rhythm of their own, a round bass that follows the chords, a piano hook |
| Drum & Bass | 170-176 | club | Magenta's breakbeat over a two-step kick and snare, a reese bass (detuned saws over a sine sub), FM bells, wide pads |
| Lo-fi Hip-hop | 78-90 | song | A swung boom-bap, piano ninth chords changing every bar, a soft plucked bass that follows them, a vibraphone melody, a little tape darkness |
| Synthwave | 100-118 | song | Kicks on 1 and 3, a gated-reverb snare, straight eighth hats, an eighth-note bass pulse in the choruses, chorused pads, a vibrato saw lead, big tom fills |
| Hip-hop | 86-96 | song | A hard boom-bap on a recorded kit cut from a breakbeat, trumpet stabs, a dark piano melody, an electric bass following the chords, three verses |
| Rock | 112-136 | song | A recorded kit with the kick on 1 and 3, overdriven power chords double-tracked left and right, a lead guitar on the melody, bass eighths in the choruses, a guitar solo |
| Jazz | 118-140 | song | Swung eighths, a walking upright bass the rules write, rootless piano voicings comped in swing rhythms, a saxophone on the melody, a ride cymbal keeping time; head, solo, head |

Magenta's [MusicVAE](https://magenta.withgoogle.com/music-vae) models learned to squeeze a
two-bar pattern into a point in a space of 256 numbers, and back. Any point decodes to a
pattern, and nearby points to similar ones. For each part (drums, bass line, hook), the song
number picks the points, and Magenta writes:

- **Theme A**: the best of four ideas, by the style's taste (a breakbeat for drum & bass,
  a steady kick and hats for techno).
- **A, varied**: a point close to A.
- **Theme B**: a point further from A, related but different.
- **B, varied**: a point close to B.
- **A morph from A to B**: three points on the line between them.

Two models run in the browser: `drums_2bar_lokl_small` for the drums, and `mel_2bar_small`,
which writes both the bass line and the hook. They're about 18 MB each, downloaded from
Google's storage the first time you press Play. Writing a song's themes then takes about
two seconds.

The electronic styles play on synths, like the songs. The others play recorded instruments
(`src/magenta/samples.js`), downloaded the first time a song needs them, 1-5 MB a style:

- **Piano** (house, lo-fi, hip-hop, jazz): the Salamander Grand Piano by Alexander Holm
  (CC BY 3.0), as Tone.js hosts it, a note every minor third.
- **Drum kits** (hip-hop, rock, jazz): Tone.js's `acoustic-kit` and `breakbeat13` kits, one
  hit of each drum: kick, snare, hi-hat and three toms. The cymbals and open hats are still
  synthesized (jazz's ride is a metallic FM synth).
- **Electric guitar, electric bass, upright bass, saxophone, trumpet**: Nicholaus Brosowsky's
  [tonejs-instruments](https://github.com/nbrosowsky/tonejs-instruments) (samples CC BY 3.0),
  a note every three or four semitones. Rock's guitars go through an overdrive and a
  speaker-like low-pass; its chords are double-tracked, left and right 17 ms apart.

**Forms.** `src/magenta/arrange.js` holds two kinds of song, which each style tunes (which
drums come in when, how loud the chords are, how the bass plays):

| Club section | What happens |
| --- | --- |
| Intro | The drums come in one by one, muffled and opening up |
| Groove | The full kit and theme A's bass line; the hook teases, muffled |
| Drop | Everything, on theme A |
| Breakdown | The drums stop, chords swell, the bass holds their roots, and the hook morphs from A into B |
| Build | The kick returns muffled, the drums morph into B, a roll speeds up, a noise riser climbs, then half a beat of silence |
| Peak, Drop 2 | Everything on theme B; the hook doubles an octave up halfway |
| Break, Final | Sometimes: drums alone, swept down and up, then a last drop trading A and B |
| Outro | Back to A, stripped to the kick and hats, closing up and fading |

| Song section | What happens |
| --- | --- |
| Intro | Chords first, the drums coming in muffled |
| Verse | Theme A; the melody joins partway through the first verse |
| Chorus | Theme B, everything up; the last one doubles the melody an octave up |
| Bridge | The drums thin out, chords swell, the bass holds the roots (rock and jazz keep going: their solo), the melody morphs from A into B |
| Outro | Chords and a last look at theme A, the drums closing up, fading |

Within each 8 bars a theme plays as written, with its variation in some loops (the drums
and bass at the end of the phrase, the hook every other loop), and a fill ends the
phrase, chosen from the style's own (synthwave's big tom fills, lo-fi's gaps).

**Rules.** Magenta's models learned mostly from pop and rock MIDI files, so each style in
`src/magenta/styles/` shapes what they write. Some examples:

- **Drums**: techno and house put the kick on every beat and claps on 2 and 4; drum & bass
  lays a two-step kick and snare under Magenta's break and keeps its other kicks for the
  broken feel; lo-fi keeps Magenta's kicks and turns its other snares into rim clicks;
  synthwave plays straight eighths on the hat.
- **Bass**: moved into the key and the style's register. Techno and house move it out of
  the kick's way; house, lo-fi and synthwave move it along with the chords (a diatonic
  transposition of the riff onto each chord); synthwave's choruses replace it with an
  eighth-note pulse on the roots; rock's choruses play eighths on the roots; jazz's bass is
  written by the rules alone, a walking line (the root on 1, notes of the scale above it,
  and on 4 a step into the next chord's root).
- **Hook**: moved into the key and the style's register, with the style's note lengths.
- **Chords**: written by the rules alone, from the scale (Magenta's melody model doesn't
  do chords), in the style's voicing: sevenths for techno, rootless ninths for house,
  ninths for lo-fi, triads with a doubled root for synthwave, triads for hip-hop's horns,
  power chords (root, fifth, octave) for rock, rootless voicings (3rd, 5th, 7th, 9th) for
  jazz. Diminished chords become the major chord a third below, and a flat ninth is left out.
- **Chord progressions**: each song has three, from the style's lists (`chordAt()` in
  `song.js` says which chord plays in any bar):
  - the **main** one, for the intro, verses, grooves, first drops and outro;
  - the **lift**, for choruses, peaks and theme-B drops: the main one started from its
    third chord, or another of the style's (a final drop that trades A and B trades
    the two progressions too);
  - the **bridge**'s, for breakdowns, bridges and rock's solo, heading for the dominant
    to lead back in (jazz solos over the head's changes instead).

  Within a section, in about 60% of songs every second pass swaps the third chord for its
  relative (the chord a third below, sharing two of its notes: vi for I, ii for IV), and
  the last pass before a new section turns around on the dominant (V, or IV where V is
  already there) to lead into it. A changed chord is never diminished, nor the same as
  the chord next to it. The Chords card shows the pass that's playing, with changed
  chords underlined.
- **Swing**: house and hip-hop a little, lo-fi a lot (Tone's transport swing on 16ths);
  jazz swings its eighths to a triplet feel, and moves Magenta's melody onto them. Every
  style but techno and synthwave also varies its velocities slightly, as a player would.

The grids show what each part is playing right now and who wrote it: teal for Magenta,
orange for the rules, outlines for what Magenta wrote and the rules left out (and, on the
drums, for drums that are resting). Press R to switch the rules off and hear Magenta's
patterns as written. Change the key or tempo and the address keeps them; Wildness (how far
Magenta's themes stray) applies to the next new song.

Things to know about Magenta:

- `@magenta/music` hasn't had a release since 2022. It still works, but it brings its own
  older Tone.js (14) and TensorFlow.js (2.8). The page imports only the model code
  (`@magenta/music/esm/music_vae.js`), so Magenta's Tone never loads, and the songs page
  doesn't load Magenta at all.
- The first run of a model at each batch size compiles GPU shaders and can freeze the page
  for a couple of seconds. `load()` in `src/magenta/models.js` runs every batch size the page
  uses once while loading, so it never happens mid-song.
- Decoding a point without a temperature always gives the same pattern, which is what
  lets a number stand for a song. (Magenta's own `sample()` is random every time.)
- Magenta's `logging.setVerbosity()` does nothing, so its "Initialized model" lines stay in
  the console.
- `npm audit` flags Magenta's old dependencies (protobufjs 6, and some browserify tools it
  only uses for audio resampling). The page only feeds them patterns Magenta wrote itself.

## Files

- `src/songs/`: the music. Start here.
- `src/lib/arranged-song.js`: shared instruments and score playback for songs 33–47. Individual song files hold their voicings, melodies, grooves and arrangements.
- `src/lib/music.js`: helpers for songs (drum and note grids, sections, cleanup).
- `src/lib/samples.js`, `src/lib/sample-library.json` and `public/samples/`: recorded instruments,
  built by `scripts/build-samples.mjs` from `scripts/samples.config.js` (see Recorded instruments).
- `src/library.js`: finds the song files.
- `src/tags.js`: the tags, in groups.
- `src/main.js`: the player (song list, transport, sections, live reload).
- `src/visualizers.js`: the pictures above the transport (Bars, Scope, Waterfall, Halo).
- `index.html` and `src/style.css`: the page.
- `magenta/index.html` and `src/magenta/`: the Magenta page. `models.js` loads the models
  and asks them for patterns, `random.js` turns a song number into repeatable randomness,
  `song.js` plans a song and works out its mix, `arrange.js` holds the two song forms,
  `styles/` the eight styles, `rules.js` the rules they share, `rig.js` the instruments,
  `samples.js` the recorded instruments, `engine.js` plays the arrangement, and `main.js` runs the page.
- `vite.config.js`: tells the build about both pages.

## Two ways to write a song

**Tone.js patterns** (`First Light`): a `Tone.Sequence`, `Tone.Part` or `Tone.Loop` per
instrument, each looping on its own. Good for loops and grooves.

**One function per 16th note** (`Gravity Well`): `everyStep()` calls you on every 16th
with the bar and step, and you decide what plays. Good for songs with an arrangement
(intro, build, drop), because each section can do something different and jumping
anywhere in the song just works.

For smooth changes across sections, Gravity Well uses `automation()`: a list of
`[bar, value]` points, like drawing an automation line in a DAW. The conductor reads
each line on every 16th note, so filters open across a build and close in the outro
without sudden jumps.

## Keeping it clean

Things that make a mix sound scratchy, and what to do instead:

- **Hard jumps in a sound's volume, filter or pitch** click. Ramp them over a few
  milliseconds (`linearRampToValueAtTime`, `exponentialRampToValueAtTime`) instead of
  `setValueAtTime`.
- **Bitcrushers and heavy distortion** add fizz above 6 kHz. Keep distortion moderate,
  use `oversample: "4x"`, and put a lowpass filter after it.
- **No headroom.** If the song peaks above 0 dB it clips. Keep peaks around -2 dB and
  let the player's limiter catch the rest.
- **Too much above 6 kHz.** Wide supersaws, square and pulse waves, white-noise hats
  and claps all pile up up there. Lowpass supersaws and chip leads around 4–5.5 kHz,
  put a lowpass after noise drums, and keep hats quiet.
- **Freeverb on pianos, strings and voices** rings metallically. Use a convolution
  reverb: `new Tone.Convolver(roomImpulse(seconds))` with `roomImpulse` from
  `src/lib/room.js` is ready at once, even after a section jump.
- **Every played note exactly on the grid, at one loudness**, sounds like MIDI even on
  recordings. Nudge played parts a few milliseconds late and vary their velocity a
  little, by amounts from a hash of the bar and step so every playback is the same
  (Lime & Linen's `late()`). Leave drum machines and sequenced synths on the grid.
- **Aliased pulse waves.** Build narrow pulses from harmonics,
  `{ type: "custom", partials }` with `partials[n-1] = |2·sin(nπd) / (nπ)|` for duty `d`,
  instead of squaring off another wave.
- **Resonant steep filters.** A filter with `rolloff: -24` is two filters at the same
  `Q`, so its resonance counts twice. On basses, plucks and anything with a filter
  envelope, keep `Q` at about 1 or below, or every note starts with a spike.
- **White-noise risers.** A noise sweep that opens all the way up hisses over the
  whole build. Stop its filter at about 3.5 kHz; it still sounds like it's rising.

Things that make levels come out wrong:

- **FM instruments are quiet.** `Tone.FMSynth` plays about 10 dB below its `volume`,
  so FM pianos, guitars and bells need a much higher `volume` than other synths.
- **Exponential decays are short.** Tone's exponential decay and release die away far
  sooner than their numbers suggest. Use `decayCurve: "linear"` (or longer times) for
  sounds that should ring.
- **Compressors add gain.** Web Audio's compressor turns its output up on its own, so
  a compressor on a bus makes the song louder, not quieter.
- **Kick and bass on the same beat.** Their peaks add up. Duck the bass under each
  kick (its level down to about half for 60–80 ms) and the drop gets punchier too.
- **Detuned voices through narrow filters.** A `fat` oscillator through a bandpass
  (a vowel formant, say) beats: every so often its copies line up and the peak jumps
  well above the sound's loudness. Keep such parts a little lower than they sound right
  alone.

Things that make a song break or drop notes:

- **Too few voices.** A `PolySynth` voice stays busy until its release ends, so a
  four-note pad with a long release needs 12 to 16 voices (`maxPolyphony`). Extra
  voices cost nothing until they play. Set it with `synth.maxPolyphony = 16`, or with
  `new Tone.PolySynth({ voice: Tone.Synth, maxPolyphony: 16, options })`:
  `new Tone.PolySynth(Tone.Synth, { maxPolyphony })` quietly ignores it.
- **`fat` oscillators in a `PolySynth`.** Leave `count` at 3 (the default). Any other
  count rebuilds each new voice without a time, and live playback logs timing warnings.
- **Two notes at the same instant on a mono synth** (`Synth`, `MonoSynth`, `NoiseSynth`)
  throws an error. Give each drum or part its own synth, or skip the second hit.
- **Starting a sound source twice.** Start noise beds and LFOs once, when the song is
  built, and change their level instead of restarting them.
- **Scheduling without the callback's `time`.** Every trigger and ramp inside a
  callback needs that `time` (plus an offset if you want), or it lands late.
- **Silence at the start of a section.** Jumping to a section should be audible at
  once, so keep every bar above about -26 dB and fade quiet parts in over a bar.

## Tone.js basics

**Instruments** make sound when you trigger them:

```js
const synth = new Tone.Synth().toDestination();
synth.triggerAttackRelease("C4", "8n", time); // note, length, when
```

| Instrument | Good for |
| --- | --- |
| `Tone.Synth`, `Tone.MonoSynth` | Leads and bass |
| `Tone.PolySynth(Tone.Synth)` | Chords (several notes at once) |
| `Tone.FMSynth`, `Tone.AMSynth` | Bells, electric piano, metallic tones |
| `Tone.MembraneSynth` | Kick drums, toms |
| `Tone.NoiseSynth` | Snares, hi-hats, risers |
| `Tone.Sampler` | Real instruments from recordings (see Recorded instruments) |

**Effects** go between an instrument and the output:

```js
const reverb = new Tone.Reverb(3).toDestination();
synth.connect(reverb); // instead of synth.toDestination()
```

Try `Tone.FeedbackDelay`, `Tone.Chorus`, `Tone.Distortion`, `Tone.BitCrusher`,
`Tone.AutoFilter` and `Tone.Filter`.

**Time** is written musically, so it follows the tempo:

| Value | Meaning |
| --- | --- |
| `"4n"`, `"8n"`, `"16n"` | quarter, eighth, sixteenth note |
| `"8n."` | dotted eighth |
| `"8t"` | eighth-note triplet |
| `"1m"`, `"4m"` | one bar, four bars |
| `"2:1:0"` | bar 2, beat 1, sixteenth 0 (counting from 0) |

**Patterns** schedule notes on the Transport, Tone's clock:

| Class | What it does | Used in First Light for |
| --- | --- | --- |
| `Tone.Sequence` | Plays a list of values, evenly spaced | Drums, chords |
| `Tone.Part` | Plays notes at exact times you list | Bass |
| `Tone.Loop` | Calls a function at a fixed interval | Generative melody |

Always pass the `time` argument from the callback into `triggerAttackRelease`.
Without it, notes play late and drift out of time.

## Things to try

In First Light:

1. Change the drum grid strings, such as `kick: "x...x...x...x..."` for four-on-the-floor.
2. Swap the chord list for a different progression.
3. Change `oscillator.type` to `"square"`, `"sawtooth"`, `"fmsine"` or `"pulse"`.
4. Set `swing` to 0 for a straight feel, or 0.4 for a heavy shuffle.
5. Raise `melody.probability` for a busier lead.

In Gravity Well:

1. Rewrite a line of a groove's `bass` in `GROOVES`: `e` wobbles in eighths, `t` in
   triplets, `s` in 16ths, a capital letter goes an octave up, `-` holds and `.` rests.
2. Add `g`, `G` or `x` to a growl grid to answer the wobbles.
3. Change a groove's `roots` to move the bass line, such as `["G1", "Bb1", "C2", "F1"]`.
4. Rearrange the song: change `info.sections`, or the `grooves` list on a drop.
5. Rewrite `MELODY`, the lead that plays in the breakdown and the final drop.

Docs: https://tonejs.github.io/docs/ · Examples: https://tonejs.github.io/examples/
