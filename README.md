# nyanager-bot (Bun + TypeScript + discord.js)

Bun と TypeScript、discord.js v14 で構築した Discord 管理＆キャラクターAI「Muse」搭載の Bot です。

## 含まれている機能

### スラッシュコマンド
| コマンド | 説明 |
| --- | --- |
| `/muse ask <message>` | キャラクターAI「Muse」に話しかける |
| `/muse reset` | 現在のチャンネルでの Muse の会話履歴をリセット |
| `/muse profile` | Muse の現在の応答エンジンや喋るきっかけを表示 |
| `/twitter add [channel]` | 指定（または現在）のチャンネル・スレッドを Twitter/X 画像自動保存の対象に追加 |
| `/twitter remove [channel]` | Twitter/X 画像自動保存の対象から解除 |
| `/twitter list` | 監視中のチャンネル・スレッドと保存先フォルダを表示 |
| `/ping` | Botの応答速度（API往復 / WebSocket）を確認 |
| `/help` | 利用可能なコマンド一覧を表示 |
| `/serverinfo` | サーバー名・ID・メンバー数・ブーストレベル・作成日を表示 |
| `/userinfo` | 指定ユーザー（または自分）の情報を表示 |
| `/clear` | 指定件数（1〜100件）のメッセージを一括削除（要「メッセージの管理」権限） |
| `/poll` | ボタン投票付きのアンケートを作成（リアルタイム集計・投票取り消し対応） |

### Twitter/X オリジナル画像自動保存
- 監視対象に登録したチャンネル／スレッド（または監視対象チャンネル配下のスレッド）に `twitter.com` / `x.com` のリンクを貼ると、オリジナル画質（`name=orig`）の画像を自動で `TWITTER_DOWNLOAD_DIR`（デフォルト `./downloads/twitter`）に保存します。

### Muse が Discord 上で喋るきっかけ
- `@Muse` でメンションされたとき
- Muse のメッセージにリプライされたとき
- チャット内で「Muse / ミューズ」や挨拶（「おはよう」など）・お疲れ（「疲れた」など）・感謝（「ありがとう」など）を見つけたとき（クールダウン付き）
- 新しいメンバーがサーバーに参加したとき（システムチャンネルへ歓迎メッセージ）

## セットアップ手順

### 1. Discord Developer Portal で Bot を作成

1. [Discord Developer Portal](https://discord.com/developers/applications) にアクセスし、「New Application」を作成します。
2. **General Information** から **Application ID** をコピーします（`DISCORD_CLIENT_ID`）。
3. **Bot** タブで **Reset Token** を押し、Bot Token をコピーします（`DISCORD_TOKEN`）。
4. **Bot > Privileged Gateway Intents** で以下を **ON** にします。
   - **Message Content Intent**（メンションやキーワード反応に必要）
   - **Server Members Intent**（新規参加ウェルカムメッセージに必要）
5. **OAuth2 > URL Generator** で以下にチェックを入れ、生成されたURLからテストサーバーへBotを招待します。
   - **Scopes**: `bot`, `applications.commands`
   - **Bot Permissions**: `Send Messages`, `Embed Links`, `Read Message History`, `Manage Messages`（`/clear` を使う場合）

### 2. 環境変数の設定

Bun は `.env` ファイルを自動で読み込みます。`.env.example` をコピーして値を設定してください。

```bash
cp .env.example .env
```

> **AI会話を有効にする場合（任意）:** `.env` に `GEMINI_API_KEY` または `OPENAI_API_KEY` を設定すると、Muse が LLM を使って文脈を覚えた自然な会話をします（未設定の場合はローカル応答モードで動作します）。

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

## Docker での起動（Docker Compose）

`.env` を用意した状態で以下を実行すると、コンテナ上で Bot が常駐起動します。  
ダウンロードされた画像（`./downloads`）と監視チャンネル設定（`./data`）はホスト側に永続化されます。

```bash
# スラッシュコマンドを登録（初回またはコマンド追加時）
docker compose run --rm bot bun run deploy

# ビルドしてバックグラウンド起動
docker compose up -d --build

# ログ確認
docker compose logs -f

# 停止
docker compose down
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
├── handlers/          # Interaction / Message / Member イベントハンドラ
├── muse/              # Muse の人格定義・AI/ローカル応答エンジン・トリガー判定
├── types/             # TypeScript 型定義
├── config.ts          # 環境変数読み込み・バリデーション
├── deploy-commands.ts # スラッシュコマンド登録スクリプト
└── index.ts           # Bot エントリーポイント
tests/
├── commands.test.ts   # コマンド定義・投票ロジックのユニットテスト
└── muse.test.ts       # Muse トリガー判定・応答エンジン・履歴のユニットテスト
```
