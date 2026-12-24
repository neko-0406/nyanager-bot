import { type Interaction, MessageFlags } from "discord.js";
import { handlePollButton, POLL_BUTTON_PREFIX } from "../commands/poll.ts";
import type { BotClient } from "../types/command.ts";

export async function handleInteraction(interaction: Interaction): Promise<void> {
  if (interaction.isButton()) {
    if (interaction.customId.startsWith(POLL_BUTTON_PREFIX)) {
      await handlePollButton(interaction);
    }
    return;
  }

  if (!interaction.isChatInputCommand()) {
    return;
  }

  const client = interaction.client as BotClient;
  const command = client.commands.get(interaction.commandName);

  if (!command) {
    console.error(`Command not found: ${interaction.commandName}`);
    return;
  }

  try {
    await command.execute(interaction);
  } catch (error) {
    console.error(`Error executing /${interaction.commandName}:`, error);
    const errorMessage = "コマンドの実行中にエラーが発生しました。";
    if (interaction.replied || interaction.deferred) {
      await interaction.followUp({ content: errorMessage, flags: MessageFlags.Ephemeral });
    } else {
      await interaction.reply({ content: errorMessage, flags: MessageFlags.Ephemeral });
    }
  }
}
