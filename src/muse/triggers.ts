export type TriggerReason =
  | "mention"
  | "reply"
  | "keyword_greeting"
  | "keyword_tired"
  | "keyword_thanks"
  | "keyword_name"
  | "slash_command"
  | "member_join";

export interface TriggerMatch {
  reason: TriggerReason;
  hint?: string;
}

const GREETING_PATTERNS = [/^(おはよう|おはよ|おっは|こんちは|こんにちは|こんばんは|こんばんわ|ただいま|おつかれ|お疲れ)/i];
const TIRED_PATTERNS = [/(疲れた|つかれた|しんどい|ねむい|眠い|やる気ない|だるい)/];
const THANKS_PATTERNS = [/(ありがとう|ありがと|助かった|サンキュー|thx)/i];
const NAME_PATTERNS = [/\bmuse\b/i, /ミューズ/];

/**
 * メッセージ内容からMuseが喋るべき「きっかけ（理由）」を判定する
 */
export function detectTriggerReason(
  content: string,
  options: { isMentioned: boolean; isReplyToBot: boolean },
): TriggerMatch | null {
  if (options.isMentioned) {
    return { reason: "mention" };
  }
  if (options.isReplyToBot) {
    return { reason: "reply" };
  }

  const trimmed = content.trim();
  if (!trimmed) {
    return null;
  }

  if (NAME_PATTERNS.some((re) => re.test(trimmed))) {
    return { reason: "keyword_name", hint: "自分の名前（Muse）が呼ばれた" };
  }
  if (GREETING_PATTERNS.some((re) => re.test(trimmed))) {
    return { reason: "keyword_greeting", hint: "挨拶が投稿された" };
  }
  if (TIRED_PATTERNS.some((re) => re.test(trimmed))) {
    return { reason: "keyword_tired", hint: "メンバーが疲れていそう" };
  }
  if (THANKS_PATTERNS.some((re) => re.test(trimmed))) {
    return { reason: "keyword_thanks", hint: "感謝の言葉が投稿された" };
  }

  return null;
}

export class CooldownTracker {
  private readonly lastTriggered = new Map<string, number>();

  canTrigger(channelId: string, cooldownMs: number, now = Date.now()): boolean {
    if (cooldownMs <= 0) return true;
    const prev = this.lastTriggered.get(channelId);
    if (prev !== undefined && now - prev < cooldownMs) {
      return false;
    }
    this.lastTriggered.set(channelId, now);
    return true;
  }
}
