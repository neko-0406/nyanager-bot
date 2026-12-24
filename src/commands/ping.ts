import { MessageFlags, SlashCommandBuilder } from "discord.js";
import type { SlashCommand } from "../types/command.ts";

export const pingCommand: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName("ping")
    .setDescription("Botの応答速度（レイテンシ）を確認します"),
  async execute(interaction) {
    const start = Date.now();
    await interaction.reply({
      content: "計測中...",
      flags: MessageFlags.Ephemeral,
    });
    const roundtrip = Date.now() - start;
    const wsPing = interaction.client.ws.ping;

    await interaction.editReply(
      `Pong! 🏓\n- **API往復:** ${roundtrip}ms\n- **WebSocket:** ${wsPing >= 0 ? `${wsPing}ms` : "計測中"}`,
    );
  },
};
