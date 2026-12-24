import { loadMuseConfig, MUSE_SYSTEM_PROMPT, type MuseConfig } from "./persona.ts";
import type { TriggerMatch } from "./triggers.ts";

export interface ChatTurn {
  role: "user" | "assistant";
  content: string;
}

const MAX_HISTORY_TURNS = 10;
const channelHistories = new Map<string, ChatTurn[]>();

export function clearChannelHistory(channelId: string): void {
  channelHistories.delete(channelId);
}

export function getChannelHistory(channelId: string): readonly ChatTurn[] {
  return channelHistories.get(channelId) ?? [];
}

function appendHistory(channelId: string, userText: string, assistantText: string): void {
  const history = channelHistories.get(channelId) ?? [];
  history.push({ role: "user", content: userText });
  history.push({ role: "assistant", content: assistantText });
  if (history.length > MAX_HISTORY_TURNS * 2) {
    history.splice(0, history.length - MAX_HISTORY_TURNS * 2);
  }
  channelHistories.set(channelId, history);
}

export function getMuseBackendName(config: MuseConfig = loadMuseConfig()): string {
  if (config.geminiApiKey) {
    return `Gemini (${config.geminiModel})`;
  }
  if (config.openaiApiKey) {
    return `OpenAI互換 (${config.openaiModel})`;
  }
  return "ローカル応答（APIキー未設定）";
}

export function buildFallbackReply(
  userName: string,
  message: string,
  trigger: TriggerMatch,
): string {
  switch (trigger.reason) {
    case "keyword_greeting":
      return `${userName}さん、こんにちは！今日もいい一日になりますように ✨ 何かお手伝いできることがあればいつでも呼んでね！`;
    case "keyword_tired":
      return `${userName}さん、お疲れさま…！無理しすぎないで、少しお茶でも飲んでひと息入れようね ☕`;
    case "keyword_thanks":
      return `どういたしまして、${userName}さん！またいつでも頼ってね 😊`;
    case "member_join":
      return `${userName}さん、ようこそ！これからよろしくお願いします ✨ 困ったことがあったら \`/help\` か \`@Muse\` で呼んでね！`;
    case "keyword_name":
    case "mention":
    case "reply":
    case "slash_command": {
      const cleaned = message.trim();
      if (!cleaned) {
        return `はーい、${userName}さん！どうしたの？何かお手伝いしようか？`;
      }
      if (/[?？]$/.test(cleaned)) {
        return `「${cleaned}」だね！いい質問✨（より自由なAI会話をしたいときは \`.env\` に \`GEMINI_API_KEY\` または \`OPENAI_API_KEY\` を設定してみてね！）`;
      }
      return `${userName}さん、「${cleaned}」だね！しっかり受け取ったよ〜 👍（AI会話モードは \`.env\` にAPIキーを設定すると解放されます！）`;
    }
  }
}

async function callGemini(
  config: MuseConfig,
  history: readonly ChatTurn[],
  userPrompt: string,
): Promise<string> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(config.geminiModel)}:generateContent?key=${encodeURIComponent(config.geminiApiKey!)}`;
  const contents = [
    ...history.map((turn) => ({
      role: turn.role === "assistant" ? "model" : "user",
      parts: [{ text: turn.content }],
    })),
    { role: "user", parts: [{ text: userPrompt }] },
  ];

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: MUSE_SYSTEM_PROMPT }] },
      contents,
      generationConfig: {
        temperature: 0.8,
        maxOutputTokens: 400,
      },
    }),
  });

  if (!res.ok) {
    throw new Error(`Gemini API error (${res.status}): ${await res.text()}`);
  }

  const data = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
  if (!text) {
    throw new Error("Gemini API returned empty response");
  }
  return text;
}

async function callOpenAI(
  config: MuseConfig,
  history: readonly ChatTurn[],
  userPrompt: string,
): Promise<string> {
  const url = `${config.openaiBaseUrl}/chat/completions`;
  const messages = [
    { role: "system", content: MUSE_SYSTEM_PROMPT },
    ...history,
    { role: "user", content: userPrompt },
  ];

  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${config.openaiApiKey}`,
    },
    body: JSON.stringify({
      model: config.openaiModel,
      messages,
      temperature: 0.8,
      max_tokens: 400,
    }),
  });

  if (!res.ok) {
    throw new Error(`OpenAI API error (${res.status}): ${await res.text()}`);
  }

  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const text = data.choices?.[0]?.message?.content?.trim();
  if (!text) {
    throw new Error("OpenAI API returned empty response");
  }
  return text;
}

export interface GenerateReplyParams {
  channelId: string;
  userName: string;
  message: string;
  trigger: TriggerMatch;
  config?: MuseConfig;
}

export async function generateMuseReply(params: GenerateReplyParams): Promise<string> {
  const config = params.config ?? loadMuseConfig();
  const history = getChannelHistory(params.channelId);

  const contextTag = params.trigger.hint ? `（きっかけ: ${params.trigger.hint}）` : "";
  const userPrompt = `${params.userName}${contextTag}: ${params.message}`;

  let reply: string;
  if (config.geminiApiKey) {
    reply = await callGemini(config, history, userPrompt);
  } else if (config.openaiApiKey) {
    reply = await callOpenAI(config, history, userPrompt);
  } else {
    reply = buildFallbackReply(params.userName, params.message, params.trigger);
  }

  appendHistory(params.channelId, userPrompt, reply);
  return reply.slice(0, 1900);
}
