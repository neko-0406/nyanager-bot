import { describe, expect, test } from "bun:test";
import { allCommands, createCommandCollection } from "../src/commands/index.ts";
import { buildPollEmbed, type PollState, recordVote } from "../src/commands/poll.ts";
import { loadConfig } from "../src/config.ts";

describe("loadConfig", () => {
  test("loads required credentials and optional guildId", () => {
    const cfg = loadConfig({
      DISCORD_TOKEN: "test-token",
      DISCORD_CLIENT_ID: "123456789",
      DISCORD_GUILD_ID: "987654321",
    });
    expect(cfg).toEqual({
      token: "test-token",
      clientId: "123456789",
      guildId: "987654321",
    });
  });

  test("throws when DISCORD_TOKEN is missing", () => {
    expect(() => loadConfig({ DISCORD_CLIENT_ID: "123" })).toThrow("DISCORD_TOKEN");
  });

  test("throws when DISCORD_CLIENT_ID is missing", () => {
    expect(() => loadConfig({ DISCORD_TOKEN: "tok" })).toThrow("DISCORD_CLIENT_ID");
  });
});

describe("command registry", () => {
  test("all commands have unique names and valid JSON payloads", () => {
    const collection = createCommandCollection();
    expect(collection.size).toBe(allCommands.length);
    for (const cmd of allCommands) {
      const json = cmd.data.toJSON();
      expect(json.name).toBe(cmd.data.name);
      expect(json.description.length).toBeGreaterThan(0);
    }
  });
});

describe("poll voting logic", () => {
  test("records, changes, and removes votes", () => {
    const poll: PollState = {
      question: "好きな言語は？",
      options: ["TypeScript", "Python", "Rust"],
      votes: new Map(),
    };

    expect(recordVote(poll, "user1", 0)).toBe("voted");
    expect(recordVote(poll, "user2", 0)).toBe("voted");
    expect(recordVote(poll, "user1", 2)).toBe("changed");
    expect(recordVote(poll, "user1", 2)).toBe("removed");
    expect(poll.votes.size).toBe(1);
    expect(poll.votes.get("user2")).toBe(0);

    const embed = buildPollEmbed(poll).toJSON();
    expect(embed.title).toContain("好きな言語は？");
    expect(embed.description).toContain("1票 (100%)");
    expect(embed.footer?.text).toContain("合計投票数: 1票");
  });

  test("throws on out-of-range option index", () => {
    const poll: PollState = {
      question: "test",
      options: ["A", "B"],
      votes: new Map(),
    };
    expect(() => recordVote(poll, "user1", 5)).toThrow(RangeError);
  });
});
