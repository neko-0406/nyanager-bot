import type { Message } from "discord.js";
import { generateMuseReply } from "../muse/engine.ts";
import { loadMuseConfig } from "../muse/persona.ts";
import { CooldownTracker, detectTriggerReason } from "../muse/triggers.ts";

const cooldownTracker = new CooldownTracker();

export async function handleMessageCreate(message: Message): Promise<void> {
  if (message.author.bot || !message.guild) {
    return;
  }

  const botUser = message.client.user;
  if (!botUser) {
    return;
  }

  const isMentioned = message.mentions.has(botUser);
  let isReplyToBot = false;
  if (message.reference?.messageId) {
    try {
      const referenced = await message.fetchReference();
      isReplyToBot = referenced.author.id === botUser.id;
    } catch {
      isReplyToBot = false;
    }
  }

  const trigger = detectTriggerReason(message.content, {
    isMentioned,
    isReplyToBot,
  });

  if (!trigger) {
    return;
  }

  const config = loadMuseConfig();
  const isDirectAddress = trigger.reason === "mention" || trigger.reason === "reply";

  // キーワードによる自発的反応はクールダウンを設けて連投を防止
  if (!isDirectAddress && !cooldownTracker.canTrigger(message.channelId, config.triggerCooldownMs)) {
    return;
  }

  const cleanedContent = message.content
    .replaceAll(`<@${botUser.id}>`, "")
    .replaceAll(`<@!${botUser.id}>`, "")
    .trim();

  try {
    if ("sendTyping" in message.channel) {
      await message.channel.sendTyping();
    }
    const reply = await generateMuseReply({
      channelId: message.channelId,
      userName: message.member?.displayName ?? message.author.displayName,
      message: cleanedContent || message.content,
      trigger,
      config,
    });
    await message.reply({
      content: reply,
      allowedMentions: { repliedUser: false },
    });
  } catch (error) {
    console.error("Muse message handler error:", error);
  }
}
