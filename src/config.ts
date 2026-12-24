export interface BotConfig {
  token: string;
  clientId: string;
  guildId?: string;
}

export function loadConfig(env: Record<string, string | undefined> = process.env): BotConfig {
  const token = env.DISCORD_TOKEN?.trim();
  const clientId = env.DISCORD_CLIENT_ID?.trim();
  const guildId = env.DISCORD_GUILD_ID?.trim();

  if (!token) {
    throw new Error("Missing required environment variable: DISCORD_TOKEN");
  }
  if (!clientId) {
    throw new Error("Missing required environment variable: DISCORD_CLIENT_ID");
  }

  return {
    token,
    clientId,
    guildId: guildId || undefined,
  };
}
