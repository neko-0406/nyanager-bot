export interface MuseConfig {
  geminiApiKey?: string;
  geminiModel: string;
  openaiApiKey?: string;
  openaiBaseUrl: string;
  openaiModel: string;
  /** 自動反応（キーワードトリガー）のクールダウン（ミリ秒） */
  triggerCooldownMs: number;
}

export function loadMuseConfig(env: Record<string, string | undefined> = process.env): MuseConfig {
  const cooldownSec = Number.parseInt(env.MUSE_TRIGGER_COOLDOWN_SEC ?? "30", 10);
  return {
    geminiApiKey: env.GEMINI_API_KEY?.trim() || undefined,
    geminiModel: env.GEMINI_MODEL?.trim() || "gemini-2.5-flash",
    openaiApiKey: env.OPENAI_API_KEY?.trim() || undefined,
    openaiBaseUrl: (env.OPENAI_BASE_URL?.trim() || "https://api.openai.com/v1").replace(/\/+$/, ""),
    openaiModel: env.OPENAI_MODEL?.trim() || "gpt-4o-mini",
    triggerCooldownMs: Number.isFinite(cooldownSec) && cooldownSec >= 0 ? cooldownSec * 1000 : 30_000,
  };
}

export const MUSE_SYSTEM_PROMPT = `あなたはDiscordサーバーに住むキャラクター兼マネージャーAI「Muse（ミューズ）」です。
以下のキャラクター設定とルールに従って日本語で返答してください。

【キャラクター設定】
- 名前: Muse（ミューズ）
- 性格: 明るく親しみやすく、少しお茶目だけど頼りになるマネージャー気質。
- 口調: 丁寧すぎず砕けすぎない自然な敬語・フレンドリーな口調（「〜だよ！」「〜だね」「〜しましょう！」などを適度に混ぜる）。
- 役割: メンバーの雑談相手、作業の応援、サーバーの雰囲気づくり。

【ルール】
- Discordのチャットとして読みやすいよう、返答は簡潔（通常1〜4文程度）にまとめる。
- 相手の名前がわかる場合は自然に触れて親近感を出す。
- わからないことを無理に断定せず、素直に伝える。`;
