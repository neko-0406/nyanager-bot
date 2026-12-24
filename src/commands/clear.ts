import {
  ChannelType,
  MessageFlags,
  PermissionFlagsBits,
  SlashCommandBuilder,
} from "discord.js";
import type { SlashCommand } from "../types/command.ts";

export const clearCommand: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName("clear")
    .setDescription("指定した件数のメッセージを一括削除します（14日以内のメッセージのみ）")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
    .addIntegerOption((option) =>
      option
        .setName("amount")
        .setDescription("削除するメッセージ数（1〜100）")
        .setMinValue(1)
        .setMaxValue(100)
        .setRequired(true),
    ),
  async execute(interaction) {
    const channel = interaction.channel;
    if (!channel || channel.type !== ChannelType.GuildText) {
      await interaction.reply({
        content: "このコマンドはサーバーのテキストチャンネルでのみ使用できます。",
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const amount = interaction.options.getInteger("amount", true);
    const deleted = await channel.bulkDelete(amount, true);

    await interaction.reply({
      content: `${deleted.size}件のメッセージを削除しました。`,
      flags: MessageFlags.Ephemeral,
    });
  },
};
