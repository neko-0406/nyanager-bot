import { EmbedBuilder, MessageFlags, SlashCommandBuilder } from "discord.js";
import {
  clearChannelHistory,
  generateMuseReply,
  getMuseBackendName,
} from "../muse/engine.ts";
import type { SlashCommand } from "../types/command.ts";

export const museCommand: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName("muse")
    .setDescription("キャラクターAI「Muse」と会話・設定確認を行います")
    .addSubcommand((sub) =>
      sub
        .setName("ask")
        .setDescription("Museに話しかけます")
        .addStringOption((opt) =>
          opt.setName("message").setDescription("Museへのメッセージ").setRequired(true),
        ),
    )
    .addSubcommand((sub) =>
      sub
        .setName("reset")
        .setDescription("このチャンネルでのMuseの会話履歴をリセットします"),
    )
    .addSubcommand((sub) =>
      sub
        .setName("profile")
        .setDescription("Museの現在のモードや喋るきっかけを確認します"),
    ),
  async execute(interaction) {
    const sub = interaction.options.getSubcommand(true);

    if (sub === "reset") {
      clearChannelHistory(interaction.channelId);
      await interaction.reply({
        content: "このチャンネルでの Muse の会話履歴をリセットしたよ！また新しく話しかけてね ✨",
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    if (sub === "profile") {
      const embed = new EmbedBuilder()
        .setColor(0xeb459e)
        .setTitle("✨ Muse（ミューズ）プロフィール")
        .setDescription("サーバーのみんなとお喋りするのが好きな、マネージャー気質のAIキャラクターだよ！")
        .addFields(
          { name: "現在の応答エンジン", value: getMuseBackendName(), inline: false },
          {
            name: "喋るきっかけ",
            value: [
              "• `@Muse` でメンションされたとき",
              "• Muse のメッセージにリプライされたとき",
              "• 「Muse / ミューズ」や挨拶・お疲れ・感謝などの言葉を見つけたとき",
              "• 新しいメンバーがサーバーに参加したとき",
              "• `/muse ask` で話しかけられたとき",
            ].join("\n"),
          },
        )
        .setTimestamp();

      await interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
      return;
    }

    const message = interaction.options.getString("message", true);
    await interaction.deferReply();

    try {
      const reply = await generateMuseReply({
        channelId: interaction.channelId,
        userName: interaction.user.displayName,
        message,
        trigger: { reason: "slash_command" },
      });
      await interaction.editReply(reply);
    } catch (error) {
      console.error("Muse /muse ask error:", error);
      await interaction.editReply("ごめんね、ちょっと頭が回らなかったみたい…少し時間を置いてもう一回話しかけてみて！");
    }
  },
};
