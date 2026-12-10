const { REST, Routes, SlashCommandBuilder } = require("discord.js");
const { token, clientId } = require("./config");
const names = [
  "balance",
  "pay",
  "fish",
  "inventory",
  "equip",
  "shop",
  "buy",
  "sell",
  "daily",
  "leaderboard",
  "help",
];
const commands = names.map((n) => {
  const c = new SlashCommandBuilder()
    .setName(n)
    .setDescription("GrowConomy " + n);
  if (n === "pay")
    c.addUserOption((o) =>
      o.setName("user").setDescription("Recipient").setRequired(true),
    ).addIntegerOption((o) =>
      o
        .setName("amount")
        .setDescription("WL amount")
        .setRequired(true)
        .setMinValue(1)
        .setMaxValue(1000000),
    );
  if (["buy", "sell", "equip"].includes(n))
    c.addStringOption((o) =>
      o.setName("item").setDescription("Exact item name").setRequired(true),
    );
  if (["buy", "sell"].includes(n))
    c.addIntegerOption((o) =>
      o
        .setName("amount")
        .setDescription("Quantity")
        .setMinValue(1)
        .setMaxValue(1000),
    );
  if (n === "fish")
    c.addStringOption((o) =>
      o
        .setName("weather")
        .setDescription("Background")
        .addChoices(
          ...["snowy", "sunny", "night", "rainy"].map((v) => ({
            name: v,
            value: v,
          })),
        ),
    );
  return c.toJSON();
});
new REST({ version: "10" })
  .setToken(token)
  .put(Routes.applicationCommands(clientId), { body: commands })
  .then(() => console.log("Deployed"))
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
