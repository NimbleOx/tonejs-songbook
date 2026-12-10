import { resolve } from "node:path";
import { defineConfig } from "vite";
import { tokenize } from "./src/code/read.js";

// The track view names each track after the variable its instrument is kept in.
// A running program can't see variable names, so as a song file is loaded two
// things are written into it (the file itself, and the code view, don't change):
//
//   const kick = add(new Tone.MembraneSynth())
//     → the add() names what it's given "kick": any add() takes the name of the
//       declaration it's written inside (or of its key, in `kick: add(...)`)
//
//   const lead = pulseVoice({ ... })
//     → whatever comes back is named "lead", if it's an instrument or holds
//       some. This is how an instrument made by a helper gets a name of its
//       own rather than the helper's.
//
// Both are in src/lib/music.js, and both do nothing unless the track view is
// running through the song.
const nameInstruments = {
  name: "name-instruments",
  enforce: "pre",
  transform(code, id) {
    const [file, query] = id.split("?");
    if (query?.includes("raw") || !/\/src\/songs\/[^/]+\.js$/.test(file)) return null;
    const tokens = tokenize(code);
    const real = tokens.filter((token) => token.type !== "space" && token.type !== "comment");
    const is = (token, text) => token?.type === "punct" && token.text === text;
    const open = []; // the declarations being written: { name, depth }
    let depth = 0;
    real.forEach((token, i) => {
      if (token.type === "punct") {
        if ("([{".includes(token.text)) depth++;
        else if (")]}".includes(token.text)) depth--;
        while (open.length && (depth < open.at(-1).depth || (token.text === ";" && depth === open.at(-1).depth))) open.pop();
        return;
      }
      const [next, after] = [real[i + 1], real[i + 2]];
      // const name = ...
      if (token.type === "keyword" && (token.text === "const" || token.text === "let") &&
          ["name", "call"].includes(next?.type) && is(after, "=") && !is(real[i + 3], "=")) {
        open.push({ name: next.text, depth });
        // A function keeps its own name only if it's assigned straight to the variable
        let j = i + 3;
        if (is(real[j], "(")) {
          for (let nested = 0; j < real.length; j++) {
            if (is(real[j], "(")) nested++;
            else if (is(real[j], ")") && --nested === 0) break;
          }
        }
        const isFunction = ["function", "class", "async"].includes(real[i + 3]?.text) || (is(real[j + 1], "=") && is(real[j + 2], ">"));
        if (!isFunction) after.text = `= (globalThis.__named ?? {}).${next.text} =`;
      }
      // add(...)
      if (token.text === "add" && is(next, "(") && !is(real[i - 1], ".")) {
        const key = is(real[i - 1], ":") && ["key", "name"].includes(real[i - 2]?.type) ? real[i - 2].text : null;
        const name = key ?? open.at(-1)?.name;
        if (name) token.text = `(add.named?.("${name}") ?? add)`;
      }
    });
    const named = tokens.map((token) => token.text).join("");
    return named === code ? null : { code: named, map: null };
  },
};

// Two pages: the songbook (/) and the Magenta page (/magenta/).
export default defineConfig({
  plugins: [nameInstruments],
  // The Magenta page imports Magenta and TensorFlow.js (which Magenta runs on) separately.
  // Pre-bundling them together keeps one copy of TensorFlow.js between them.
  optimizeDeps: {
    include: ["@magenta/music/esm/music_vae.js", "@tensorflow/tfjs"],
  },
  build: {
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, "index.html"),
        magenta: resolve(import.meta.dirname, "magenta/index.html"),
      },
    },
  },
});
