const S = require("../systems/database"),
  E = require("../systems/emojis");
const rods = require("../data/rods.json"),
  bait = require("../data/bait.json"),
  fish = require("../data/fish.json"),
  equipment = require("../data/equipment.json");
const catalog = [...rods, ...bait, ...equipment];
const icon = (n) => E.text(n);
module.exports = async (i) => {
  const id = i.user.id,
    u = S.user(id),
    o = i.options,
    cmd = i.commandName;
  let text;
  switch (cmd) {
    case "balance":
      text = `${icon("bgl")} ${Math.floor(u.wl / 10000)} BGL  ${icon("dl")} ${Math.floor(u.wl / 100) % 100} DL  ${icon("wl")} ${u.wl % 100} WL\n${icon("gems")} ${u.gems} Gems`;
      break;
    case "pay": {
      const target = o.getUser("user"),
        n = o.getInteger("amount");
      if (target.bot || target.id === id) throw Error("Invalid recipient.");
      S.db.transaction(() => {
        S.money(id, -n, "pay");
        S.money(target.id, n, "received");
      })();
      text = `Sent ${n} WL to ${target.username}.`;
      break;
    }
    case "inventory": {
      const rows = S.db
        .prepare("SELECT * FROM inventory WHERE id=? AND qty>0 ORDER BY item")
        .all(id);
      text =
        `Rod: ${u.rod}\nBait: ${u.bait}\n` +
        rows.map((r) => `${icon(r.item)} ${r.item} ×${r.qty}`).join("\n");
      break;
    }
    case "shop":
      text = catalog
        .map((r) => `${icon(r.name)} ${r.name}: ${r.price} WL`)
        .join("\n");
      break;
    case "buy":
    case "sell": {
      const buy = cmd === "buy",
        item = o.getString("item"),
        n = o.getInteger("amount") || 1,
        r = (buy ? catalog : fish).find(
          (x) => x.name.toLowerCase() === item.toLowerCase(),
        );
      if (!r) throw Error("Unknown item.");
      S.db.transaction(() => {
        if (buy) {
          S.money(id, -r.price * n, "buy");
          S.add(id, r.name, n);
        } else {
          S.take(id, r.name, n);
          S.money(id, r.price * n, "sell");
        }
      })();
      text = `${buy ? "Bought" : "Sold"} ${n} × ${r.name} for ${r.price * n} WL.`;
      break;
    }
    case "equip": {
      const item = o.getString("item"),
        r = [...rods, ...bait].find(
          (x) => x.name.toLowerCase() === item.toLowerCase(),
        );
      if (!r || !S.qty(id, r.name))
        throw Error("You do not own that rod or bait.");
      const field = rods.includes(r) ? "rod" : "bait";
      S.db.prepare(`UPDATE users SET ${field}=? WHERE id=?`).run(r.name, id);
      text = `Equipped ${r.name}.`;
      break;
    }
    case "daily": {
      const day = new Date().toISOString().slice(0, 10);
      S.db.transaction(() => {
        if (S.user(id).daily === day)
          throw Error("Already claimed today (UTC).");
        S.money(id, 5, "daily");
        S.add(id, "Wiggly Worm", 5);
        S.db.prepare("UPDATE users SET daily=? WHERE id=?").run(day, id);
      })();
      text = "Daily reward: 5 WL and 5 Wiggly Worms.";
      break;
    }
    case "leaderboard":
      text = S.db
        .prepare("SELECT id,wl,catches FROM users ORDER BY wl DESC LIMIT 10")
        .all()
        .map(
          (r, j) => `${j + 1}. <@${r.id}> — ${r.wl} WL | ${r.catches} catches`,
        )
        .join("\n");
      break;
    default:
      text =
        "GrowConomy: /balance /pay /fish /inventory /equip /shop /buy /sell /daily /leaderboard";
  }
  await i.reply({
    content: text.slice(0, 2000),
    allowedMentions: { parse: [] },
  });
};
