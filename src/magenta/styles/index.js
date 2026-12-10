// The styles the Magenta page can write in. Each one says how its drums go,
// where its bass and hook sit, which chords it likes and how it plays them, the
// shape of its songs, and what its instruments sound like (synthesized, or
// recorded: see samples.js).
import dnb from "./dnb.js";
import hiphop from "./hiphop.js";
import house from "./house.js";
import jazz from "./jazz.js";
import lofi from "./lofi.js";
import rock from "./rock.js";
import synthwave from "./synthwave.js";
import techno from "./techno.js";

export const STYLES = [techno, house, dnb, synthwave, lofi, hiphop, rock, jazz];

export const styleById = (id) => STYLES.find((s) => s.id === id) ?? techno;
