import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

export interface TwitterConfig {
  downloadDir: string;
  envChannelIds: string[];
  storePath: string;
}

export function loadTwitterConfig(
  env: Record<string, string | undefined> = process.env,
): TwitterConfig {
  const downloadDir = env.TWITTER_DOWNLOAD_DIR?.trim() || "./downloads/twitter";
  const envChannelIds = (env.TWITTER_WATCH_CHANNEL_IDS ?? "")
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean);
  const storePath = env.TWITTER_WATCH_STORE_PATH?.trim() || "./data/twitter-watch.json";

  return {
    downloadDir,
    envChannelIds,
    storePath,
  };
}

interface StoredWatchData {
  channelIds: string[];
}

export class TwitterWatchStore {
  private readonly dynamicIds = new Set<string>();

  constructor(private readonly config: TwitterConfig = loadTwitterConfig()) {
    this.loadFromDisk();
  }

  private loadFromDisk(): void {
    if (!existsSync(this.config.storePath)) {
      return;
    }
    try {
      const raw = readFileSync(this.config.storePath, "utf-8");
      const parsed = JSON.parse(raw) as Partial<StoredWatchData>;
      if (Array.isArray(parsed.channelIds)) {
        for (const id of parsed.channelIds) {
          if (typeof id === "string" && id.trim()) {
            this.dynamicIds.add(id.trim());
          }
        }
      }
    } catch {
      // 破損時は空として扱う
    }
  }

  private saveToDisk(): void {
    const dir = path.dirname(this.config.storePath);
    mkdirSync(dir, { recursive: true });
    const data: StoredWatchData = {
      channelIds: [...this.dynamicIds],
    };
    writeFileSync(this.config.storePath, `${JSON.stringify(data, null, 2)}\n`, "utf-8");
  }

  getDownloadDir(): string {
    return this.config.downloadDir;
  }

  listAll(): string[] {
    return [...new Set([...this.config.envChannelIds, ...this.dynamicIds])];
  }

  isWatched(channelId: string, parentId?: string | null): boolean {
    const all = new Set(this.listAll());
    if (all.has(channelId)) {
      return true;
    }
    if (parentId && all.has(parentId)) {
      return true;
    }
    return false;
  }

  add(channelId: string): boolean {
    if (this.dynamicIds.has(channelId)) {
      return false;
    }
    this.dynamicIds.add(channelId);
    this.saveToDisk();
    return true;
  }

  remove(channelId: string): boolean {
    const existed = this.dynamicIds.delete(channelId);
    if (existed) {
      this.saveToDisk();
    }
    return existed;
  }
}

export const twitterWatchStore = new TwitterWatchStore();
