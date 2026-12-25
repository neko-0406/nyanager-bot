import { EmbedBuilder, MessageFlags, PermissionFlagsBits, SlashCommandBuilder } from "discord.js";
import { twitterWatchStore } from "../twitter/store.ts";
import type { SlashCommand } from "../types/command.ts";

export const twitterCommand: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName("twitter")
    .setDescription("Twitter/Xリンクのオリジナル画像自動保存を設定します")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels)
    .addSubcommand((sub) =>
      sub
        .setName("add")
        .setDescription("このチャンネル／スレッド（または指定チャンネル）を監視対象に追加します")
        .addChannelOption((opt) =>
          opt
            .setName("channel")
            .setDescription("対象のチャンネル（省略時は現在のチャンネル・スレッド）")
            .setRequired(false),
        ),
    )
    .addSubcommand((sub) =>
      sub
        .setName("remove")
        .setDescription("監視対象からチャンネル／スレッドを解除します")
        .addChannelOption((opt) =>
          opt
            .setName("channel")
            .setDescription("解除するチャンネル（省略時は現在のチャンネル・スレッド）")
            .setRequired(false),
        ),
    )
    .addSubcommand((sub) =>
      sub
        .setName("list")
        .setDescription("監視中のチャンネル・スレッドと保存先フォルダを表示します"),
    ),
  async execute(interaction) {
    const sub = interaction.options.getSubcommand(true);

    if (sub === "list") {
      const ids = twitterWatchStore.listAll();
      const embed = new EmbedBuilder()
        .setColor(0x1da1f2)
        .setTitle("Twitter/X 画像自動保存の設定")
        .addFields(
          {
            name: "保存先フォルダ",
            value: `\`${twitterWatchStore.getDownloadDir()}\``,
          },
          {
            name: `監視中のチャンネル / スレッド (${ids.length}件)`,
            value: ids.length > 0 ? ids.map((id) => `• <#${id}> (\`${id}\`)`).join("\n") : "なし",
          },
        )
        .setTimestamp();

      await interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
      return;
    }

    const target = interaction.options.getChannel("channel");
    const targetId = target?.id ?? interaction.channelId;

    if (sub === "add") {
      const added = twitterWatchStore.add(targetId);
      await interaction.reply({
        content: added
          ? `<#${targetId}> を Twitter/X 画像の自動保存対象に追加しました！（保存先: \`${twitterWatchStore.getDownloadDir()}\`）`
          : `<#${targetId}> はすでに監視対象に登録されています。`,
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    if (sub === "remove") {
      const removed = twitterWatchStore.remove(targetId);
      await interaction.reply({
        content: removed
          ? `<#${targetId}> を監視対象から解除しました。`
          : `<#${targetId}> は動的な監視リストに登録されていません（\`.env\` で指定されている場合は \`.env\` を編集してください）。`,
        flags: MessageFlags.Ephemeral,
      });
    }
  },
};
