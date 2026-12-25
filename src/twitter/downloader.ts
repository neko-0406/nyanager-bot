import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

export interface TweetRef {
  user: string;
  id: string;
  url: string;
}

export interface DownloadedImage {
  filePath: string;
  fileName: string;
  sourceUrl: string;
  bytes: number;
}

const TWITTER_URL_REGEX =
  /https?:\/\/(?:(?:www|mobile)\.)?(?:twitter\.com|x\.com|fxtwitter\.com|vxtwitter\.com|fixupx\.com)\/([A-Za-z0-9_]{1,15})\/status\/(\d+)/gi;

/**
 * メッセージ本文から重複を除いた Twitter/X ステータスURL一覧を抽出する
 */
export function extractTweetRefs(content: string): TweetRef[] {
  const seen = new Set<string>();
  const refs: TweetRef[] = [];

  for (const match of content.matchAll(TWITTER_URL_REGEX)) {
    const user = match[1];
    const id = match[2];
    if (!user || !id || seen.has(id)) {
      continue;
    }
    seen.add(id);
    refs.push({
      user,
      id,
      url: match[0],
    });
  }

  return refs;
}

/**
 * pbs.twimg.com の画像URLをオリジナル画質（name=orig）に正規化する
 */
export function toOriginalImageUrl(rawUrl: string): { url: string; ext: string } {
  const parsed = new URL(rawUrl);
  let ext = "jpg";

  if (parsed.hostname.endsWith("twimg.com")) {
    const pathnameMatch = parsed.pathname.match(/\.([a-zA-Z0-9]+)$/);
    if (pathnameMatch?.[1]) {
      ext = pathnameMatch[1].toLowerCase();
      parsed.pathname = parsed.pathname.replace(/\.[a-zA-Z0-9]+$/, "");
      parsed.searchParams.set("format", ext);
    } else if (parsed.searchParams.has("format")) {
      ext = (parsed.searchParams.get("format") ?? "jpg").toLowerCase();
    }
    parsed.searchParams.set("name", "orig");
  } else {
    const pathnameMatch = parsed.pathname.match(/\.([a-zA-Z0-9]+)$/);
    if (pathnameMatch?.[1]) {
      ext = pathnameMatch[1].toLowerCase();
    }
  }

  return { url: parsed.toString(), ext };
}

interface FxTwitterResponse {
  tweet?: {
    author?: { screen_name?: string };
    media?: {
      photos?: Array<{ url?: string }>;
      all?: Array<{ type?: string; url?: string }>;
    };
  };
}

interface VxTwitterResponse {
  user_screen_name?: string;
  media_extended?: Array<{ type?: string; url?: string }>;
}

/**
 * FxTwitter API（失敗時は VxTwitter API）を使ってツイートの画像URL一覧を取得する
 */
export async function fetchTweetPhotoUrls(
  ref: TweetRef,
  fetchFn: typeof fetch = fetch,
): Promise<{ author: string; urls: string[] }> {
  // 1. FxTwitter API
  try {
    const fxUrl = `https://api.fxtwitter.com/${encodeURIComponent(ref.user)}/status/${encodeURIComponent(ref.id)}`;
    const res = await fetchFn(fxUrl, {
      headers: { "User-Agent": "nyanager-bot/1.0" },
    });
    if (res.ok) {
      const data = (await res.json()) as FxTwitterResponse;
      const photoUrls =
        data.tweet?.media?.photos
          ?.map((p) => p.url)
          .filter((u): u is string => Boolean(u)) ??
        data.tweet?.media?.all
          ?.filter((m) => m.type === "photo" && m.url)
          .map((m) => m.url as string) ??
        [];

      if (photoUrls.length > 0) {
        return {
          author: data.tweet?.author?.screen_name ?? ref.user,
          urls: photoUrls,
        };
      }
      // ツイート自体は取得できたが画像がない場合
      if (data.tweet) {
        return {
          author: data.tweet.author?.screen_name ?? ref.user,
          urls: [],
        };
      }
    }
  } catch {
    // Fallback to VxTwitter below
  }

  // 2. VxTwitter API fallback
  const vxUrl = `https://api.vxtwitter.com/${encodeURIComponent(ref.user)}/status/${encodeURIComponent(ref.id)}`;
  const res = await fetchFn(vxUrl, {
    headers: { "User-Agent": "nyanager-bot/1.0" },
  });
  if (!res.ok) {
    throw new Error(`Failed to fetch tweet metadata (${res.status})`);
  }
  const data = (await res.json()) as VxTwitterResponse;
  const photoUrls =
    data.media_extended
      ?.filter((m) => m.type === "image" && m.url)
      .map((m) => m.url as string) ?? [];

  return {
    author: data.user_screen_name ?? ref.user,
    urls: photoUrls,
  };
}

/**
 * 指定されたツイートのオリジナル画像を指定フォルダへ保存する
 */
export async function downloadTweetOriginalImages(
  ref: TweetRef,
  downloadDir: string,
  fetchFn: typeof fetch = fetch,
): Promise<DownloadedImage[]> {
  const { author, urls } = await fetchTweetPhotoUrls(ref, fetchFn);
  if (urls.length === 0) {
    return [];
  }

  await mkdir(downloadDir, { recursive: true });
  const safeAuthor = author.replace(/[^A-Za-z0-9_]/g, "_");
  const saved: DownloadedImage[] = [];

  for (let i = 0; i < urls.length; i++) {
    const rawUrl = urls[i]!;
    const { url: origUrl, ext } = toOriginalImageUrl(rawUrl);

    const res = await fetchFn(origUrl, {
      headers: { "User-Agent": "nyanager-bot/1.0" },
    });
    if (!res.ok) {
      throw new Error(`Failed to download image (${res.status}): ${origUrl}`);
    }

    const buffer = new Uint8Array(await res.arrayBuffer());
    const fileName = `${safeAuthor}_${ref.id}_${i + 1}.${ext}`;
    const filePath = path.join(downloadDir, fileName);

    await writeFile(filePath, buffer);
    saved.push({
      filePath,
      fileName,
      sourceUrl: origUrl,
      bytes: buffer.byteLength,
    });
  }

  return saved;
}
