import type { Message } from "discord.js";
import { generateMuseReply } from "../muse/engine.ts";
import { loadMuseConfig } from "../muse/persona.ts";
import { CooldownTracker, detectTriggerReason } from "../muse/triggers.ts";
import { downloadTweetOriginalImages, extractTweetRefs } from "../twitter/downloader.ts";
import { twitterWatchStore } from "../twitter/store.ts";

const cooldownTracker = new CooldownTracker();

async function handleWatchedTwitterLinks(message: Message): Promise<boolean> {
  const parentId = "parentId" in message.channel ? message.channel.parentId : null;
  if (!twitterWatchStore.isWatched(message.channelId, parentId)) {
    return false;
  }

  const refs = extractTweetRefs(message.content);
  if (refs.length === 0) {
    return false;
  }

  const downloadDir = twitterWatchStore.getDownloadDir();
  const savedFiles: string[] = [];

  for (const ref of refs) {
    try {
      const results = await downloadTweetOriginalImages(ref, downloadDir);
      for (const item of results) {
        savedFiles.push(item.fileName);
      }
    } catch (error) {
      console.error(`Failed to download Twitter images for ${ref.url}:`, error);
    }
  }

  if (savedFiles.length > 0) {
    try {
      await message.react("📥");
    } catch {
      // リアクション権限がない場合は無視
    }
    await message.reply({
      content: `オリジナル画像を ${savedFiles.length}枚 保存したよ！\n${savedFiles.map((f) => `• \`${f}\``).join("\n")}`,
      allowedMentions: { repliedUser: false },
    });
    return true;
  }

  return false;
}

export async function handleMessageCreate(message: Message): Promise<void> {
  if (message.author.bot || !message.guild) {
    return;
  }

  const botUser = message.client.user;
  if (!botUser) {
    return;
  }

  await handleWatchedTwitterLinks(message);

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
