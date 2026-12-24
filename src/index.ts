import { Client, Events, GatewayIntentBits } from "discord.js";
import { createCommandCollection } from "./commands/index.ts";
import { loadConfig } from "./config.ts";
import { handleInteraction } from "./handlers/interaction.ts";
import type { BotClient } from "./types/command.ts";

const config = loadConfig();

const client = new Client({
  intents: [GatewayIntentBits.Guilds],
}) as BotClient;

client.commands = createCommandCollection();

client.once(Events.ClientReady, (readyClient) => {
  console.log(`Ready! Logged in as ${readyClient.user.tag} (${client.commands.size} commands)`);
});

client.on(Events.InteractionCreate, handleInteraction);

await client.login(config.token);
