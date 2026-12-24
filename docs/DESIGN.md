# nyanager-bot 設計書

## 1. プロジェクト概要

`nyanager-bot` は、**Bun + TypeScript + discord.js v14** で構築された Discord サーバー管理＆キャラクターAI「Muse（ミューズ）」搭載の Bot です。

- **リポジトリ:** https://github.com/neko-0406/nyanager-bot
- **ランタイム:** Bun (v1.2+)
- **言語:** TypeScript (`strict: true`)
- **主要ライブラリ:** `discord.js` v14

---

## 2. システム構成・ディレクトリ構成

```text
src/
├── commands/              # スラッシュコマンド定義
│   ├── index.ts           # コマンド一覧・Collection生成
│   ├── muse.ts            # /muse (ask, reset, profile)
│   ├── ping.ts            # /ping
│   ├── help.ts            # /help
│   ├── serverinfo.ts      # /serverinfo
│   ├── userinfo.ts        # /userinfo
│   ├── clear.ts           # /clear
│   └── poll.ts            # /poll（ボタン投票付きアンケート）
├── handlers/              # Discord イベントハンドラ
│   ├── interaction.ts     # InteractionCreate（コマンド・ボタン）
│   ├── message.ts         # MessageCreate（Muse メンション・キーワード反応）
│   └── member.ts          # GuildMemberAdd（新規参加ウェルカム）
├── muse/                  # キャラクターAI「Muse」モジュール
│   ├── persona.ts         # キャラクター設定・LLM設定ローダー
│   ├── triggers.ts        # 喋るきっかけ判定・クールダウン管理
│   └── engine.ts          # 応答生成（Gemini / OpenAI互換 / ローカル応答）& 会話履歴
├── types/
│   └── command.ts         # SlashCommand / BotClient 型定義
├── config.ts              # 必須環境変数（Token / ClientID / GuildID）バリデーション
├── deploy-commands.ts     # Discord REST API 経由のスラッシュコマンド登録スクリプト
└── index.ts               # Bot エントリーポイント
tests/
├── commands.test.ts       # コマンド登録・設定・アンケート集計のユニットテスト
└── muse.test.ts           # Muse トリガー判定・クールダウン・応答履歴のユニットテスト
```

---

## 3. Discord Gateway Intents & 権限設計

### Gateway Intents
| Intent | 用途 | Privileged Intent |
| --- | --- | --- |
| `Guilds` | サーバー情報・スラッシュコマンド・チャンネル参照 | 不要 |
| `GuildMessages` | チャンネル内のメッセージ受信 | 不要 |
| `MessageContent` | メンション以外のキーワード反応・本文読み取り | **要（Developer PortalでON）** |
| `GuildMembers` | 新規メンバー参加イベント（`GuildMemberAdd`）受信 | **要（Developer PortalでON）** |

### 必要な Bot 権限
- `Send Messages` / `Embed Links` / `Read Message History`
- `Manage Messages`（`/clear` コマンド利用時）

---

## 4. 機能仕様

### 4.1 スラッシュコマンド一覧

| コマンド | 引数 / サブコマンド | 権限 | 概要 |
| --- | --- | --- | --- |
| `/muse ask` | `message` (必須) | 全員 | キャラクターAI「Muse」に直接話しかける |
| `/muse reset` | なし | 全員 | 現在チャンネルの Muse 会話履歴をリセット |
| `/muse profile` | なし | 全員 | 現在の応答エンジン（Gemini / OpenAI / ローカル）とトリガー一覧を表示 |
| `/ping` | なし | 全員 | API往復レイテンシ・WebSocket Ping を表示 |
| `/help` | なし | 全員 | 登録済みコマンドの一覧を Embed で表示 |
| `/serverinfo` | なし | 全員 | サーバー名・ID・メンバー数・ブーストレベル・作成日を表示 |
| `/userinfo` | `target` (任意) | 全員 | ユーザーID・Bot判定・アカウント作成日・参加日を表示 |
| `/clear` | `amount` (1〜100) | `ManageMessages` | 14日以内のメッセージを指定件数一括削除 |
| `/poll` | `question`, `option1`〜`option4` | 全員 | ボタン投票によるリアルタイム集計アンケート（再押下で取り消し） |

### 4.2 キャラクターAI「Muse」設計

#### キャラクター設定
- **名前:** Muse（ミューズ）
- **性格:** 明るく親しみやすく、少しお茶目だが頼りになるサーバーのマネージャー気質。

#### 喋るきっかけ（トリガー優先度）
`src/muse/triggers.ts` の `detectTriggerReason()` により以下の順で判定します。

1. **直接の呼びかけ（クールダウン対象外）**
   - `@Muse` へのメンション（`mention`）
   - Muse の投稿へのリプライ（`reply`）
   - `/muse ask` コマンド（`slash_command`）
2. **自発的発話トリガー（チャンネル単位のクールダウン付き：デフォルト30秒）**
   - 名前呼びかけ：`Muse` / `ミューズ`（`keyword_name`）
   - 挨拶：`おはよう`, `こんにちは`, `こんばんは`, `お疲れ` など（`keyword_greeting`）
   - 労い対象：`疲れた`, `しんどい`, `眠い` など（`keyword_tired`）
   - 感謝：`ありがとう`, `助かった`, `サンキュー` など（`keyword_thanks`）
3. **サーバーイベント**
   - 新規メンバー参加（`GuildMemberAdd`）時にシステムチャンネルへ歓迎メッセージを送信（`member_join`）

#### 応答エンジンとフォールバック戦略
`src/muse/engine.ts` は環境変数に応じて自動的に応答バックエンドを切り替えます。

1. `GEMINI_API_KEY` 設定時 → Google Gemini API（デフォルト: `gemini-2.5-flash`）
2. `OPENAI_API_KEY` 設定時 → OpenAI互換 Chat Completions API（デフォルト: `gpt-4o-mini`）
3. いずれも未設定時 → **ローカル応答モード**（トリガー種別に応じたキャラクター定型応答）

チャンネルごとに直近 **10往復（20メッセージ）** の会話履歴をインメモリ保持し、文脈を踏まえた返答を行います。

---

## 5. 環境変数設計（`.env`）

| 変数名 | 必須 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `DISCORD_TOKEN` | 必須 | - | Discord Bot トークン |
| `DISCORD_CLIENT_ID` | 必須 | - | Application ID |
| `DISCORD_GUILD_ID` | 任意 | - | 指定時は該当サーバーへコマンド即時登録 |
| `GEMINI_API_KEY` | 任意 | - | Gemini API キー |
| `GEMINI_MODEL` | 任意 | `gemini-2.5-flash` | 使用する Gemini モデル |
| `OPENAI_API_KEY` | 任意 | - | OpenAI 互換 API キー |
| `OPENAI_BASE_URL` | 任意 | `https://api.openai.com/v1` | OpenAI 互換エンドポイント |
| `OPENAI_MODEL` | 任意 | `gpt-4o-mini` | 使用するモデル名 |
| `MUSE_TRIGGER_COOLDOWN_SEC` | 任意 | `30` | キーワード自動反応のクールダウン秒数 |

---

## 6. テスト・品質管理

- **型チェック:** `bun run typecheck` (`tsc --noEmit`)
- **ユニットテスト:** `bun test`
  - `tests/commands.test.ts`: 環境変数バリデーション、コマンド定義整合性、アンケート投票集計ロジック
  - `tests/muse.test.ts`: トリガー判定優先度、クールダウン制御、バックエンド切替、会話履歴管理

---

## 7. 今後の拡張予定

- **重い処理の並列化:** 画像生成や大量データ集計などを導入する際、`worker_threads` を使って WebSocket Heartbeat を止めずに別スレッドで処理する構成へ拡張可能。
- **永続化:** 会話履歴やアンケート状態を SQLite（`bun:sqlite`）や外部 DB に永続化し、再起動後も状態を維持する。
- **スケジュール通知:** 定期リマインダーや特定時刻の Muse 発話機能の追加。
