import { EmbedBuilder, SlashCommandBuilder } from "discord.js";
import type { SlashCommand } from "../types/command.ts";

export const userInfoCommand: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName("userinfo")
    .setDescription("ユーザーの情報を表示します")
    .addUserOption((option) =>
      option
        .setName("target")
        .setDescription("情報を表示するユーザー（省略時は自分）")
        .setRequired(false),
    ),
  async execute(interaction) {
    const user = interaction.options.getUser("target") ?? interaction.user;
    const member = interaction.guild?.members.cache.get(user.id) ?? null;

    const createdTimestamp = Math.floor(user.createdTimestamp / 1000);
    const embed = new EmbedBuilder()
      .setColor(0x5865f2)
      .setTitle(user.tag)
      .setThumbnail(user.displayAvatarURL())
      .addFields(
        { name: "ユーザーID", value: `\`${user.id}\``, inline: true },
        { name: "Bot", value: user.bot ? "はい" : "いいえ", inline: true },
        { name: "アカウント作成日", value: `<t:${createdTimestamp}:D> (<t:${createdTimestamp}:R>)` },
      );

    if (member?.joinedTimestamp) {
      const joinedTimestamp = Math.floor(member.joinedTimestamp / 1000);
      embed.addFields({
        name: "サーバー参加日",
        value: `<t:${joinedTimestamp}:D> (<t:${joinedTimestamp}:R>)`,
      });
    }

    await interaction.reply({ embeds: [embed] });
  },
};
