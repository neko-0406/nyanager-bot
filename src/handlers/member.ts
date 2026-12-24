import type { GuildMember } from "discord.js";
import { generateMuseReply } from "../muse/engine.ts";

export async function handleGuildMemberAdd(member: GuildMember): Promise<void> {
  if (member.user.bot) {
    return;
  }

  const channel = member.guild.systemChannel;
  if (!channel || !channel.isTextBased()) {
    return;
  }

  try {
    const welcome = await generateMuseReply({
      channelId: channel.id,
      userName: member.displayName,
      message: `${member.guild.name} に新しく参加しました！`,
      trigger: {
        reason: "member_join",
        hint: `新しいメンバー ${member.displayName} がサーバー「${member.guild.name}」に参加した`,
      },
    });
    await channel.send(welcome);
  } catch (error) {
    console.error("Muse member join welcome error:", error);
  }
}
