// Reading a song's source for the code view: splitting it into tokens to colour,
// and finding the patterns in it (the strings with one step per 16th note).
// Nothing here touches the page, so it can be tried out in Node.

const KEYWORDS = new Set(
  ("async await break case catch class const continue default delete do else export extends finally for from " +
    "function if import in instanceof let new of return static switch throw try typeof var void while yield")
    .split(" "),
);
const LITERALS = new Set(["true", "false", "null", "undefined", "Infinity", "NaN", "this"]);
// After one of these a "/" starts a regular expression; after anything else it divides
const BEFORE_REGEX = new Set([..."(,=:[!&|?{};+-*%<>~^"]);
const BEFORE_REGEX_WORDS = new Set(["return", "typeof", "case", "in", "of", "void", "delete", "throw", "yield", "await"]);

/**
 * Splits JavaScript into tokens: { type, text }, which joined back together give
 * the source. Types: comment, string, regex, number, keyword, literal, name,
 * call (a name followed by a bracket), key (a name followed by a colon), punct
 * and space. Strings also get quote and value (the text between the quotes).
 */
export function tokenize(source) {
  const tokens = [];
  let last = null; // the last token that isn't space or a comment
  const push = (type, text, extra) => {
    const token = { type, text, ...extra };
    tokens.push(token);
    if (type !== "space" && type !== "comment") last = token;
  };
  let i = 0;
  while (i < source.length) {
    const c = source[i];
    const rest = source.slice(i);
    let m;
    if ((m = /^\s+/.exec(rest))) push("space", m[0]);
    else if ((m = /^\/\/[^\n]*/.exec(rest)) || (m = /^\/\*[\s\S]*?\*\//.exec(rest))) push("comment", m[0]);
    else if (c === '"' || c === "'") {
      let j = i + 1;
      while (j < source.length && source[j] !== c && source[j] !== "\n") j += source[j] === "\\" ? 2 : 1;
      push("string", source.slice(i, j + 1), { quote: c, value: source.slice(i + 1, j) });
    } else if (c === "`") {
      // A template: up to the closing backtick, stepping over any ${ ... }
      let j = i + 1;
      let depth = 0;
      while (j < source.length && (depth > 0 || source[j] !== "`")) {
        if (source[j] === "\\") j++;
        else if (source[j] === "$" && source[j + 1] === "{") depth++;
        else if (source[j] === "}" && depth > 0) depth--;
        j++;
      }
      push("string", source.slice(i, j + 1), { quote: "`", value: source.slice(i + 1, j) });
    } else if (c === "/" && (!last || (last.type === "punct" && BEFORE_REGEX.has(last.text)) || BEFORE_REGEX_WORDS.has(last.text))) {
      let j = i + 1;
      let inClass = false;
      while (j < source.length && source[j] !== "\n" && (inClass || source[j] !== "/")) {
        if (source[j] === "\\") j++;
        else if (source[j] === "[") inClass = true;
        else if (source[j] === "]") inClass = false;
        j++;
      }
      j++;
      while (/[a-z]/.test(source[j] ?? "")) j++;
      push("regex", source.slice(i, j));
    } else if ((m = /^(0x[\da-f]+|(\d[\d_]*)?\.?\d[\d_]*(e[+-]?\d+)?)/i.exec(rest)) && !(c === "." && !/\d/.test(source[i + 1]))) {
      push("number", m[0]);
    } else if ((m = /^[A-Za-z_$][\w$]*/.exec(rest))) {
      const word = m[0];
      const after = /^\s*(.)/.exec(source.slice(i + word.length))?.[1];
      const isMember = last?.type === "punct" && last.text === ".";
      const type = isMember ? (after === "(" ? "call" : "name")
        : KEYWORDS.has(word) ? "keyword"
        : LITERALS.has(word) ? "literal"
        : after === "(" ? "call"
        : after === ":" && last?.type === "punct" && "{,".includes(last.text) ? "key"
        : "name";
      push(type, word);
    } else push("punct", c);
    i += tokens.at(-1).text.length;
  }
  return tokens;
}

const NOTE = /^[A-G](#|b)?-?\d$/;

/**
 * Is this string a pattern? Songs write them two ways (see src/lib/music.js):
 *
 *   line  "D5 - . F5 | - . A5 -"   note names, "-" to hold and "." for silence
 *   grid  "x..o x... x.o. x..."    one character per 16th note
 *
 * Spaces and | are only for reading. Returns { kind, steps }, or null for any
 * other string.
 */
export function patternOf(value) {
  const words = value.trim().split(/[\s|]+/);
  const quiet = words.filter((word) => word === "-" || word === ".").length;
  // Notes may carry marks ("~C#5", "D5*", "F5a"), or be chords or numbers ("Bbm", "12")
  const isLine =
    words.length >= 8 && words.length % 4 === 0 && quiet >= words.length / 4 && quiet < words.length &&
    words.every((word) => /^[\w#~*^!+.-]{1,6}$/.test(word)) &&
    words.some((word) => word.length > 1 || NOTE.test(word));
  if (isLine) return { kind: "line", steps: words.length };
  const grid = value.replace(/[\s|]/g, "");
  const rests = grid.replace(/[^.-]/g, "").length;
  // Enough rests to be a rhythm and not a word ("Trip-hop"), and not a few long
  // tokens spaced out ("Bmaj9 - - -")
  const isGrid = grid.length >= 8 && grid.length % 4 === 0 && /^[A-Za-z0-9.\-^~*+=<>!#_]+$/.test(grid) &&
    rests >= Math.max(2, grid.length / 8) && (grid.includes(".") || rests >= grid.length / 4) &&
    !(words.some((word) => word.length === 1) && words.some((word) => word.length > 1));
  return isGrid ? { kind: "grid", steps: grid.length } : null;
}

/**
 * Cuts a pattern's text into pieces, in order: { text, step } for each step and
 * { text } for the spaces and bar lines between them.
 */
export function cellsOf(value, kind) {
  const pieces = [];
  let step = 0;
  for (const text of value.match(kind === "line" ? /[\s|]+|[^\s|]+/g : /[\s|]+|[^\s|]/g) ?? []) {
    pieces.push(/^[\s|]/.test(text) ? { text } : { text, step: step++ });
  }
  return pieces;
}

/**
 * The file's landmarks, for the jump menu: its exports, and comments like
 * "// ── Drums ───". Each is { name, line } with lines counted from 0.
 */
export function outlineOf(source) {
  const marks = [];
  source.split("\n").forEach((text, line) => {
    const banner = /^\s*\/\/\s*[─━—–-]{2,}\s*([^─━—–]+?)\s*[─━—–-]*\s*$/.exec(text);
    const exported = /^export\s+(?:async\s+)?(?:const|let|function\*?|class)\s+([\w$]+)/.exec(text);
    if (banner) marks.push({ name: banner[1], line });
    else if (exported) marks.push({ name: exported[1], line, exported: true });
  });
  return marks;
}

/** The files under src/lib/ a song imports: ["arranged-song.js", ...]. */
export function importsOf(source) {
  return [...source.matchAll(/from\s+["']\.\.\/lib\/([\w.-]+)["']/g)].map((m) => m[1]);
}

/**
 * Every string in a score (see src/lib/arranged-song.js), in the order it's
 * written, with where it sits: { value, path: ["melodies", "A", 3] }.
 */
export function scoreStrings(score, path = [], out = []) {
  if (typeof score === "string") out.push({ value: score, path });
  else if (score && typeof score === "object") {
    for (const [key, value] of Object.entries(score)) {
      scoreStrings(value, [...path, Array.isArray(score) ? Number(key) : key], out);
    }
  }
  return out;
}

/**
 * Which of a score's strings is sounding on this step, the way createArrangement
 * plays them. `section` comes from sectionAt(). Returns { step } (the step
 * within the pattern; chords have none) or null when it's silent.
 */
export function scorePosition(score, path, section, step) {
  const [kind, name, ...rest] = path;
  const at = (list, index) => index === section.bar % list.length;
  if (kind === "harmony") {
    return name === (section.harmony ?? "A") && at(score.harmony[name], rest[0]) ? {} : null;
  }
  if (kind === "melodies" || kind === "answers") {
    return name === (kind === "melodies" ? section.melody : section.answer) && at(score[kind][name], rest[0])
      ? { step } : null;
  }
  if (kind !== "grooves" || name !== (section.groove ?? "main")) return null;
  const groove = score.grooves[name];
  const filling = Boolean(section.fill) && section.bar === section.bars - 1 && step >= 12;
  const [part, inner] = rest;
  const drums = ["kick", "snare", "hat", "rim", "tom"];
  const twoBars = (section.bar % 2) * 16 + step;
  const running = section.bar * 16 + step;
  if (drums.includes(part)) return section.drums && !(filling && groove.fill?.[part]) ? { step: twoBars } : null;
  if (part === "fill") return section.drums && filling ? { step: twoBars } : null;
  if (part === "bass") return section.bass && !groove.bassLine ? { step: running } : null;
  if (part === "bassLine") return section.bass && at(groove.bassLine, inner) ? { step } : null;
  if (part === "comp") return section.chords ? { step: running } : null;
  return null;
}
