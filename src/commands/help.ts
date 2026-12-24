import { EmbedBuilder, MessageFlags, SlashCommandBuilder } from "discord.js";
import type { BotClient, SlashCommand } from "../types/command.ts";

export const helpCommand: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName("help")
    .setDescription("利用可能なコマンド一覧を表示します"),
  async execute(interaction) {
    const client = interaction.client as BotClient;
    const lines = client.commands.map(
      (cmd) => `• \`/${cmd.data.name}\` — ${cmd.data.description}`,
    );

    const embed = new EmbedBuilder()
      .setColor(0x5865f2)
      .setTitle("コマンド一覧")
      .setDescription(lines.join("\n") || "登録されているコマンドはありません。")
      .setTimestamp();

    await interaction.reply({
      embeds: [embed],
      flags: MessageFlags.Ephemeral,
    });
  },
};
