// Every file in src/songs/ is a song. Add one and it shows up in the player.
// Files are listed in name order, so a number prefix (03-...) sets the order.
//
// A song file exports:
//   info        { title, description, bpm, swing?, length?, sections?, tags? }
//               length is in bars; leave it out and the song loops forever.
//   createSong  builds the instruments and patterns, returns a cleanup function.
//   load        optional: loads recorded samples (returns a promise). The player
//               waits for it before calling createSong.
const modules = import.meta.glob("./songs/*.js", { eager: true });

export const songs = Object.keys(modules)
  .sort()
  .flatMap((path) => {
    const module = modules[path];
    if (!module.info || typeof module.createSong !== "function") {
      console.warn(`${path} needs to export info and createSong(); skipping it.`);
      return [];
    }
    const id = path.replace(/^.*\/(\d+-)?/, "").replace(/\.js$/, "");
    return [{ id, path, module, info: module.info, createSong: module.createSong, load: module.load }];
  });
