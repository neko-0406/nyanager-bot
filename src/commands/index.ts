import { Collection } from "discord.js";
import type { SlashCommand } from "../types/command.ts";
import { clearCommand } from "./clear.ts";
import { helpCommand } from "./help.ts";
import { museCommand } from "./muse.ts";
import { pingCommand } from "./ping.ts";
import { pollCommand } from "./poll.ts";
import { serverInfoCommand } from "./serverinfo.ts";
import { twitterCommand } from "./twitter.ts";
import { userInfoCommand } from "./userinfo.ts";

export const allCommands: SlashCommand[] = [
  pingCommand,
  helpCommand,
  museCommand,
  twitterCommand,
  serverInfoCommand,
  userInfoCommand,
  clearCommand,
  pollCommand,
];

export function createCommandCollection(): Collection<string, SlashCommand> {
  const collection = new Collection<string, SlashCommand>();
  for (const command of allCommands) {
    collection.set(command.data.name, command);
  }
  return collection;
}
