const DB = require("better-sqlite3");
const path = require("path");
const db = new DB(path.join(__dirname, "../data/growconomy.sqlite"));
db.pragma("journal_mode = WAL");
db.exec(
  `CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY, wl INTEGER DEFAULT 20, gems INTEGER DEFAULT 0, rod TEXT DEFAULT 'Fishing Rod', bait TEXT DEFAULT 'Wiggly Worm', daily TEXT DEFAULT '', catches INTEGER DEFAULT 0); CREATE TABLE IF NOT EXISTS inventory(id TEXT,item TEXT,qty INTEGER CHECK(qty>=0),PRIMARY KEY(id,item)); CREATE TABLE IF NOT EXISTS transactions(id INTEGER PRIMARY KEY,user TEXT,delta INTEGER,reason TEXT,created INTEGER);`,
);
function user(id) {
  const r = db.prepare("INSERT OR IGNORE INTO users(id) VALUES(?)").run(id);
  if (r.changes) {
    add(id, "Fishing Rod", 1);
    add(id, "Wiggly Worm", 10);
  }
  return db.prepare("SELECT * FROM users WHERE id=?").get(id);
}
function add(id, item, n) {
  db.prepare(
    "INSERT INTO inventory VALUES(?,?,?) ON CONFLICT(id,item) DO UPDATE SET qty=qty+excluded.qty",
  ).run(id, item, n);
}
function qty(id, item) {
  return (
    db.prepare("SELECT qty FROM inventory WHERE id=? AND item=?").get(id, item)
      ?.qty || 0
  );
}
function take(id, item, n) {
  if (qty(id, item) < n) throw Error("Not enough items.");
  db.prepare("UPDATE inventory SET qty=qty-? WHERE id=? AND item=?").run(
    n,
    id,
    item,
  );
}
function money(id, n, reason) {
  if (
    !Number.isSafeInteger(n) ||
    !Number.isSafeInteger(user(id).wl + n) ||
    user(id).wl + n < 0
  )
    throw Error("Insufficient balance or invalid amount.");
  db.prepare("UPDATE users SET wl=wl+? WHERE id=?").run(n, id);
  db.prepare(
    "INSERT INTO transactions(user,delta,reason,created) VALUES(?,?,?,?)",
  ).run(id, n, reason, Date.now());
}
module.exports = { db, user, add, qty, take, money };
