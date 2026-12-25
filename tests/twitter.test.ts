import { afterEach, describe, expect, test } from "bun:test";
import { existsSync, mkdirSync, readFileSync, rmSync } from "node:fs";
import path from "node:path";
import {
  downloadTweetOriginalImages,
  extractTweetRefs,
  toOriginalImageUrl,
} from "../src/twitter/downloader.ts";
import { loadTwitterConfig, TwitterWatchStore } from "../src/twitter/store.ts";

const TEST_TMP_DIR = "/tmp/nyanager-twitter-test";

afterEach(() => {
  if (existsSync(TEST_TMP_DIR)) {
    rmSync(TEST_TMP_DIR, { recursive: true, force: true });
  }
});

describe("extractTweetRefs", () => {
  test("extracts unique twitter.com and x.com status URLs", () => {
    const content = [
      "これ見て https://x.com/neko_0406/status/123456789012345?s=20",
      "同じのも https://twitter.com/neko_0406/status/123456789012345",
      "別の投稿 https://mobile.twitter.com/user_a/status/999888777",
    ].join("\n");

    const refs = extractTweetRefs(content);
    expect(refs).toHaveLength(2);
    expect(refs[0]).toEqual({
      user: "neko_0406",
      id: "123456789012345",
      url: "https://x.com/neko_0406/status/123456789012345",
    });
    expect(refs[1]?.id).toBe("999888777");
  });
});

describe("toOriginalImageUrl", () => {
  test("normalizes twimg.com URL to name=orig", () => {
    const res = toOriginalImageUrl("https://pbs.twimg.com/media/AbCdEfG123.png");
    expect(res.ext).toBe("png");
    expect(res.url).toBe("https://pbs.twimg.com/media/AbCdEfG123?format=png&name=orig");
  });

  test("preserves format query param and upgrades name to orig", () => {
    const res = toOriginalImageUrl("https://pbs.twimg.com/media/XYZ?format=webp&name=small");
    expect(res.ext).toBe("webp");
    expect(res.url).toBe("https://pbs.twimg.com/media/XYZ?format=webp&name=orig");
  });
});

describe("TwitterWatchStore", () => {
  test("persists dynamic channels and matches thread parentId", () => {
    mkdirSync(TEST_TMP_DIR, { recursive: true });
    const storePath = path.join(TEST_TMP_DIR, "watch.json");

    const store = new TwitterWatchStore(
      loadTwitterConfig({
        TWITTER_WATCH_CHANNEL_IDS: "env-ch-1",
        TWITTER_DOWNLOAD_DIR: "/tmp/custom-dl",
        TWITTER_WATCH_STORE_PATH: storePath,
      }),
    );

    expect(store.getDownloadDir()).toBe("/tmp/custom-dl");
    expect(store.isWatched("env-ch-1")).toBe(true);
    expect(store.isWatched("thread-1", "env-ch-1")).toBe(true);
    expect(store.isWatched("other-ch")).toBe(false);

    expect(store.add("dyn-ch-1")).toBe(true);
    expect(store.add("dyn-ch-1")).toBe(false);
    expect(store.isWatched("dyn-ch-1")).toBe(true);

    // Reload from disk to verify persistence
    const reloaded = new TwitterWatchStore(
      loadTwitterConfig({
        TWITTER_WATCH_STORE_PATH: storePath,
      }),
    );
    expect(reloaded.isWatched("dyn-ch-1")).toBe(true);
    expect(reloaded.remove("dyn-ch-1")).toBe(true);
    expect(reloaded.isWatched("dyn-ch-1")).toBe(false);
  });
});

describe("downloadTweetOriginalImages", () => {
  test("downloads original images from mocked FxTwitter API", async () => {
    const dlDir = path.join(TEST_TMP_DIR, "dl");
    const fakeBytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47]);

    const mockFetch = (async (input: string | URL | Request) => {
      const url = input.toString();
      if (url.startsWith("https://api.fxtwitter.com/")) {
        return new Response(
          JSON.stringify({
            tweet: {
              author: { screen_name: "neko_0406" },
              media: {
                photos: [
                  { url: "https://pbs.twimg.com/media/ImgOne.jpg" },
                  { url: "https://pbs.twimg.com/media/ImgTwo.png" },
                ],
              },
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      if (url.includes("name=orig")) {
        return new Response(fakeBytes, { status: 200 });
      }
      return new Response("Not Found", { status: 404 });
    }) as typeof fetch;

    const saved = await downloadTweetOriginalImages(
      {
        user: "neko_0406",
        id: "777",
        url: "https://x.com/neko_0406/status/777",
      },
      dlDir,
      mockFetch,
    );

    expect(saved).toHaveLength(2);
    expect(saved[0]?.fileName).toBe("neko_0406_777_1.jpg");
    expect(saved[1]?.fileName).toBe("neko_0406_777_2.png");
    expect(readFileSync(saved[0]!.filePath)).toEqual(Buffer.from(fakeBytes));
  });
});
