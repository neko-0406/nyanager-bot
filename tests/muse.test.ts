import { describe, expect, test } from "bun:test";
import {
  clearChannelHistory,
  generateMuseReply,
  getChannelHistory,
  getMuseBackendName,
} from "../src/muse/engine.ts";
import { loadMuseConfig } from "../src/muse/persona.ts";
import { CooldownTracker, detectTriggerReason } from "../src/muse/triggers.ts";

describe("detectTriggerReason", () => {
  test("prioritizes mention and reply", () => {
    expect(detectTriggerReason("おはよう", { isMentioned: true, isReplyToBot: false })?.reason).toBe(
      "mention",
    );
    expect(detectTriggerReason("なるほど", { isMentioned: false, isReplyToBot: true })?.reason).toBe(
      "reply",
    );
  });

  test("detects keyword triggers", () => {
    expect(detectTriggerReason("Muse、調子どう？", { isMentioned: false, isReplyToBot: false })?.reason).toBe(
      "keyword_name",
    );
    expect(detectTriggerReason("おはようございます！", { isMentioned: false, isReplyToBot: false })?.reason).toBe(
      "keyword_greeting",
    );
    expect(detectTriggerReason("今日めちゃくちゃ疲れた", { isMentioned: false, isReplyToBot: false })?.reason).toBe(
      "keyword_tired",
    );
    expect(detectTriggerReason("助かった、ありがとう！", { isMentioned: false, isReplyToBot: false })?.reason).toBe(
      "keyword_thanks",
    );
  });

  test("returns null for unrelated chat", () => {
    expect(detectTriggerReason("今日のランチはラーメンにした", { isMentioned: false, isReplyToBot: false })).toBeNull();
  });
});

describe("CooldownTracker", () => {
  test("enforces per-channel cooldown", () => {
    const tracker = new CooldownTracker();
    expect(tracker.canTrigger("ch1", 10_000, 1000)).toBe(true);
    expect(tracker.canTrigger("ch1", 10_000, 5000)).toBe(false);
    expect(tracker.canTrigger("ch2", 10_000, 5000)).toBe(true);
    expect(tracker.canTrigger("ch1", 10_000, 11_000)).toBe(true);
  });
});

describe("Muse engine", () => {
  test("reports backend name based on env", () => {
    expect(getMuseBackendName(loadMuseConfig({}))).toContain("ローカル応答");
    expect(getMuseBackendName(loadMuseConfig({ GEMINI_API_KEY: "g-key" }))).toContain("Gemini");
    expect(getMuseBackendName(loadMuseConfig({ OPENAI_API_KEY: "o-key" }))).toContain("OpenAI互換");
  });

  test("generates fallback reply and tracks channel history", async () => {
    const channelId = "test-channel-muse";
    clearChannelHistory(channelId);

    const reply = await generateMuseReply({
      channelId,
      userName: "ねこ",
      message: "おはよう！",
      trigger: { reason: "keyword_greeting" },
      config: loadMuseConfig({}),
    });

    expect(reply).toContain("ねこ");
    expect(getChannelHistory(channelId).length).toBe(2);

    clearChannelHistory(channelId);
    expect(getChannelHistory(channelId).length).toBe(0);
  });
});
