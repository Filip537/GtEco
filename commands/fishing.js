const {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  AttachmentBuilder,
} = require("discord.js");
const S = require("../systems/database"),
  E = require("../systems/emojis"),
  render = require("../canvas/fishingCanvas");
const fish = require("../data/fish.json"),
  rods = require("../data/rods.json"),
  bait = require("../data/bait.json");
const active = new Set();
module.exports = async (i) => {
  const id = i.user.id;
  if (active.has(id))
    return i.reply({
      content: "Finish your current fishing session.",
      ephemeral: true,
    });
  const u = S.user(id);
  if (!S.qty(id, u.bait))
    return i.reply({ content: "Buy more bait first.", ephemeral: true });
  active.add(id);
  try {
    await i.deferReply();
    S.take(id, u.bait, 1);
    const s = {
      weather: i.options.getString("weather") || "snowy",
      message: "A fish is biting! Reel carefully.",
      tension: 25,
      progress: 0,
    };
    let done = false,
      busy = false;
    const row = () =>
      new ActionRowBuilder().addComponents(
        ...[
          ["reel", "Reel in", "arrow"],
          ["release", "Release", "fist"],
          ["wait", "Wait", "clock"],
          ["quit", "Quit", "cross"],
        ].map(([k, l, e]) => {
          const b = new ButtonBuilder()
            .setCustomId(k)
            .setLabel(l)
            .setStyle(ButtonStyle.Secondary)
            .setDisabled(done);
          const icon = E.button(e);
          if (icon) b.setEmoji(icon);
          return b;
        }),
      );
    const payload = async () => ({
      content: s.message,
      files: [new AttachmentBuilder(await render(s), { name: "fishing.png" })],
      attachments: [],
      components: [row()],
    });
    const msg = await i.editReply(await payload());
    const collector = msg.createMessageComponentCollector({ time: 120000 });
    collector.on("collect", async (b) => {
      if (b.user.id !== id || busy || done)
        return b
          .reply({ content: "Not your turn or session.", ephemeral: true })
          .catch(() => {});
      busy = true;
      try {
        await b.deferUpdate();
        const power = rods.findIndex((r) => r.name === u.rod);
        if (b.customId === "reel") {
          s.progress +=
            15 + Math.floor(Math.random() * 12) + Math.max(0, power);
          s.tension += 18 + Math.floor(Math.random() * 17);
        } else if (b.customId === "release") {
          s.tension -= 28;
          s.progress -= 5;
        } else if (b.customId === "wait") {
          s.tension -= 12;
        } else {
          done = true;
          s.message = "Fishing cancelled.";
        }
        s.tension = Math.max(0, s.tension);
        s.progress = Math.max(0, s.progress);
        if (!done && s.tension >= 100) {
          done = true;
          s.message = "The line snapped!";
        } else if (!done && s.progress >= 100) {
          done = true;
          const tier = Math.min(
            4,
            Math.floor(
              Math.max(
                0,
                bait.findIndex((r) => r.name === u.bait),
              ) / 3,
            ),
          );
          const pool = fish.filter((f) => f.tier <= tier);
          const f = pool[Math.floor(Math.random() * pool.length)];
          const weight = (0.5 + Math.random() * 19.5).toFixed(1);
          S.db.transaction(() => {
            S.add(id, f.name, 1);
            S.db
              .prepare("UPDATE users SET catches=catches+1 WHERE id=?")
              .run(id);
          })();
          s.message = `Caught ${f.name} (${weight} lb)! Added to backpack.`;
        } else if (!done)
          s.message = "Keep tension below 100% and reel to 100%.";
        await i.editReply(await payload());
        if (done) collector.stop("finished");
      } catch (e) {
        console.error(e);
        collector.stop("error");
      } finally {
        busy = false;
      }
    });
    collector.on("end", async () => {
      active.delete(id);
      if (!done) {
        done = true;
        s.message = "Fishing session ended.";
        await i.editReply(await payload()).catch(() => {});
      }
    });
  } catch (e) {
    active.delete(id);
    throw e;
  }
};
