# Discord Bot (Bun + TypeScript + discord.js)

Bun と TypeScript、discord.js v14 で構築したシンプルな Discord Bot テンプレートです。

## 含まれているコマンド

| コマンド | 説明 |
| --- | --- |
| `/ping` | Botの応答速度（API往復 / WebSocket）を確認 |
| `/help` | 利用可能なコマンド一覧を表示 |
| `/serverinfo` | サーバー名・ID・メンバー数・ブーストレベル・作成日を表示 |
| `/userinfo` | 指定ユーザー（または自分）の情報を表示 |
| `/clear` | 指定件数（1〜100件）のメッセージを一括削除（要「メッセージの管理」権限） |
| `/poll` | ボタン投票付きのアンケートを作成（リアルタイム集計・投票取り消し対応） |

## セットアップ手順

### 1. Discord Developer Portal で Bot を作成

1. [Discord Developer Portal](https://discord.com/developers/applications) にアクセスし、「New Application」を作成します。
2. **General Information** から **Application ID** をコピーします（`DISCORD_CLIENT_ID`）。
3. **Bot** タブで **Reset Token** を押し、Bot Token をコピーします（`DISCORD_TOKEN`）。
4. **OAuth2 > URL Generator** で以下にチェックを入れ、生成されたURLからテストサーバーへBotを招待します。
   - **Scopes**: `bot`, `applications.commands`
   - **Bot Permissions**: `Send Messages`, `Embed Links`, `Manage Messages`（`/clear` を使う場合）

### 2. 環境変数の設定

Bun は `.env` ファイルを自動で読み込みます。`.env.example` をコピーして値を設定してください。

```bash
cp .env.example .env
```

### 3. スラッシュコマンドの登録

```bash
bun run deploy
```

> **Tip:** `.env` に `DISCORD_GUILD_ID` を設定すると、そのサーバーに即時反映されます（未設定の場合はグローバル登録になり、反映まで最大1時間ほどかかることがあります）。

### 4. Bot の起動

```bash
# 開発モード（ファイル変更で自動再起動）
bun run dev

# 通常起動
bun run start
```

## テスト・型チェック

```bash
bun run typecheck
bun test
```

## ディレクトリ構成

```text
src/
├── commands/          # 各スラッシュコマンドとコマンド登録一覧
├── handlers/          # InteractionCreate（コマンド・ボタン）ハンドラ
├── types/             # TypeScript 型定義
├── config.ts          # 環境変数読み込み・バリデーション
├── deploy-commands.ts # スラッシュコマンド登録スクリプト
└── index.ts           # Bot エントリーポイント
tests/
└── commands.test.ts   # コマンド定義・投票ロジックのユニットテスト
```
