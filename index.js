const { Client, GatewayIntentBits, Events } = require("discord.js");
const config = require("./config"),
  E = require("./systems/emojis");
const client = new Client({ intents: [GatewayIntentBits.Guilds] });
client.once(Events.ClientReady, async () => {
  try {
    await E.init(client);
  } catch (e) {
    console.error("Emoji fetch failed", e);
  }
  console.log("Ready:", client.user.tag);
});
client.on(Events.InteractionCreate, async (i) => {
  if (!i.isChatInputCommand()) return;
  try {
    await (
      i.commandName === "fish"
        ? require("./commands/fishing")
        : require("./commands/eco")
    )(i);
  } catch (e) {
    console.error(e);
    const p = {
      content: e.message || "Something went wrong.",
      ephemeral: true,
    };
    if (i.deferred || i.replied) await i.followUp(p).catch(() => {});
    else await i.reply(p).catch(() => {});
  }
});
client.login(config.token);
