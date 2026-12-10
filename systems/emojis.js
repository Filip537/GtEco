const { loadImage } = require("@napi-rs/canvas");
const fs = require("fs/promises");
const path = require("path");
const map = new Map(),
  images = new Map();
const norm = (s) =>
  s
    .toLowerCase()
    .replace(/\d+x\d+\d*$/, "")
    .replace(/[^a-z0-9]/g, "");
const aliases = {
  wl: "worldlock",
  dl: "diamondlock",
  bgl: "bluegemlock",
  gems: "gemsitem",
  check: "checkmark",
  cross: "xmark",
  arrow: "bigoldsidewaysarrow",
};
function get(s) {
  return map.get(aliases[norm(s)] || norm(s));
}
async function init(client) {
  const all = await client.application.emojis.fetch();
  for (const e of [...all.values()].sort((a, b) => a.id.localeCompare(b.id))) {
    const k = norm(e.name);
    if (!map.has(k)) map.set(k, e);
    else console.log("Duplicate emoji:", e.name);
  }
  console.log("Loaded", map.size, "unique emojis");
}
async function sprite(s) {
  const e = get(s);
  if (!e) return null;
  if (!images.has(e.id)) {
    images.set(
      e.id,
      (async () => {
        const p = path.join(__dirname, "../assets/emojis", e.id + ".png");
        let b;
        try {
          b = await fs.readFile(p);
        } catch {
          const r = await fetch(
            `https://cdn.discordapp.com/emojis/${e.id}.png?size=128`,
            {
              signal: AbortSignal.timeout(5000),
            },
          );
          if (!r.ok) throw Error("Sprite unavailable");
          b = Buffer.from(await r.arrayBuffer());
          await fs.writeFile(p, b);
        }
        return loadImage(b);
      })().catch(() => {
        images.delete(e.id);
        return null;
      }),
    );
  }
  return images.get(e.id);
}
module.exports = {
  init,
  get,
  sprite,
  text: (s) => get(s)?.toString() || "",
  button: (s) => (get(s) ? { id: get(s).id } : undefined),
};
