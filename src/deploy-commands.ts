import { REST, Routes } from "discord.js";
import { allCommands } from "./commands/index.ts";
import { loadConfig } from "./config.ts";

const config = loadConfig();
const rest = new REST().setToken(config.token);
const body = allCommands.map((cmd) => cmd.data.toJSON());

if (config.guildId) {
  console.log(`Deploying ${body.length} guild commands to ${config.guildId}...`);
  await rest.put(Routes.applicationGuildCommands(config.clientId, config.guildId), { body });
  console.log("Successfully registered guild commands.");
} else {
  console.log(`Deploying ${body.length} global commands...`);
  await rest.put(Routes.applicationCommands(config.clientId), { body });
  console.log("Successfully registered global commands.");
}
