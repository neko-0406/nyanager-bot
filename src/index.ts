import { Client, Events, GatewayIntentBits } from "discord.js";
import { createCommandCollection } from "./commands/index.ts";
import { loadConfig } from "./config.ts";
import { handleInteraction } from "./handlers/interaction.ts";
import { handleGuildMemberAdd } from "./handlers/member.ts";
import { handleMessageCreate } from "./handlers/message.ts";
import type { BotClient } from "./types/command.ts";

const config = loadConfig();

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMembers,
  ],
}) as BotClient;

client.commands = createCommandCollection();

client.once(Events.ClientReady, (readyClient) => {
  console.log(`Ready! Logged in as ${readyClient.user.tag} (${client.commands.size} commands)`);
});

client.on(Events.InteractionCreate, handleInteraction);
client.on(Events.MessageCreate, handleMessageCreate);
client.on(Events.GuildMemberAdd, handleGuildMemberAdd);

await client.login(config.token);
