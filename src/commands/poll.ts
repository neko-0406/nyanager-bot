import {
  ActionRowBuilder,
  ButtonBuilder,
  type ButtonInteraction,
  ButtonStyle,
  EmbedBuilder,
  MessageFlags,
  SlashCommandBuilder,
} from "discord.js";
import type { SlashCommand } from "../types/command.ts";

export const POLL_BUTTON_PREFIX = "poll_vote:";

export interface PollState {
  question: string;
  options: string[];
  /** userId -> optionIndex */
  votes: Map<string, number>;
}

const activePolls = new Map<string, PollState>();

export function recordVote(poll: PollState, userId: string, optionIndex: number): "voted" | "changed" | "removed" {
  if (optionIndex < 0 || optionIndex >= poll.options.length) {
    throw new RangeError(`Invalid option index: ${optionIndex}`);
  }
  const previous = poll.votes.get(userId);
  if (previous === optionIndex) {
    poll.votes.delete(userId);
    return "removed";
  }
  poll.votes.set(userId, optionIndex);
  return previous === undefined ? "voted" : "changed";
}

export function buildPollEmbed(poll: PollState): EmbedBuilder {
  const counts = poll.options.map(() => 0);
  for (const idx of poll.votes.values()) {
    if (counts[idx] !== undefined) {
      counts[idx] += 1;
    }
  }
  const total = poll.votes.size;

  const lines = poll.options.map((label, idx) => {
    const count = counts[idx] ?? 0;
    const pct = total > 0 ? Math.round((count / total) * 100) : 0;
    const barLength = total > 0 ? Math.round((count / total) * 10) : 0;
    const bar = "█".repeat(barLength) + "░".repeat(10 - barLength);
    return `**${idx + 1}. ${label}**\n${bar} ${count}票 (${pct}%)`;
  });

  return new EmbedBuilder()
    .setColor(0x5865f2)
    .setTitle(`📊 ${poll.question}`)
    .setDescription(lines.join("\n\n"))
    .setFooter({ text: `合計投票数: ${total}票（同じボタンをもう一度押すと取り消し）` })
    .setTimestamp();
}

export async function handlePollButton(interaction: ButtonInteraction): Promise<void> {
  const rawIndex = interaction.customId.slice(POLL_BUTTON_PREFIX.length);
  const optionIndex = Number.parseInt(rawIndex, 10);
  const poll = activePolls.get(interaction.message.id);

  if (!poll || Number.isNaN(optionIndex)) {
    await interaction.reply({
      content: "この投票は終了しているか、Botの再起動により無効になりました。",
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  recordVote(poll, interaction.user.id, optionIndex);
  await interaction.update({
    embeds: [buildPollEmbed(poll)],
  });
}

export const pollCommand: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName("poll")
    .setDescription("ボタンで投票できるアンケートを作成します")
    .addStringOption((option) =>
      option.setName("question").setDescription("アンケートの質問").setRequired(true),
    )
    .addStringOption((option) =>
      option.setName("option1").setDescription("選択肢1").setRequired(true),
    )
    .addStringOption((option) =>
      option.setName("option2").setDescription("選択肢2").setRequired(true),
    )
    .addStringOption((option) =>
      option.setName("option3").setDescription("選択肢3（任意）").setRequired(false),
    )
    .addStringOption((option) =>
      option.setName("option4").setDescription("選択肢4（任意）").setRequired(false),
    ),
  async execute(interaction) {
    const question = interaction.options.getString("question", true);
    const options = [
      interaction.options.getString("option1", true),
      interaction.options.getString("option2", true),
      interaction.options.getString("option3"),
      interaction.options.getString("option4"),
    ].filter((v): v is string => Boolean(v));

    const poll: PollState = {
      question,
      options,
      votes: new Map(),
    };

    const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
      options.map((label, idx) =>
        new ButtonBuilder()
          .setCustomId(`${POLL_BUTTON_PREFIX}${idx}`)
          .setLabel(`${idx + 1}. ${label}`.slice(0, 80))
          .setStyle(ButtonStyle.Primary),
      ),
    );

    const response = await interaction.reply({
      embeds: [buildPollEmbed(poll)],
      components: [row],
      withResponse: true,
    });

    const messageId = response.resource?.message?.id;
    if (messageId) {
      activePolls.set(messageId, poll);
    }
  },
};
