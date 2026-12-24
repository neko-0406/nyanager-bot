import { EmbedBuilder, MessageFlags, SlashCommandBuilder } from "discord.js";
import type { SlashCommand } from "../types/command.ts";

export const serverInfoCommand: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName("serverinfo")
    .setDescription("現在のサーバー情報を表示します"),
  async execute(interaction) {
    const guild = interaction.guild;
    if (!guild) {
      await interaction.reply({
        content: "このコマンドはサーバー内でのみ使用できます。",
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const createdTimestamp = Math.floor(guild.createdTimestamp / 1000);
    const embed = new EmbedBuilder()
      .setColor(0x57f287)
      .setTitle(guild.name)
      .setThumbnail(guild.iconURL())
      .addFields(
        { name: "サーバーID", value: `\`${guild.id}\``, inline: true },
        { name: "メンバー数", value: `${guild.memberCount}人`, inline: true },
        { name: "ブーストレベル", value: `Tier ${guild.premiumTier}`, inline: true },
        { name: "作成日", value: `<t:${createdTimestamp}:D> (<t:${createdTimestamp}:R>)` },
      )
      .setTimestamp();

    await interaction.reply({ embeds: [embed] });
  },
};
