# HPCreate - Figma MCP連携 ウェブサイト自動生成システム

既存ホームページのURLを受け取り、デザインを解析して似たウェブサイトを生成するシステムです。
Figma MCPと連携することで、Figmaデザインの作成〜コード生成まで自動化できます。

## システム概要

```
URL入力
  ↓ src/scraper.js    → Puppeteerでスクレイピング（色・フォント・レイアウト・構造）
  ↓ src/analyzer.js   → デザイントークン抽出（カラーパレット・タイポグラフィ・サイト種別）
  ↓ Figma MCP         → Figmaでデザイン作成（オプション）
  ↓ src/code-generator.js → HTML/CSS生成
  ↓ output/site/      → 完成ウェブサイト
```

## セットアップ

```bash
# 依存パッケージをインストール
npm install

# 環境変数を設定
cp .env.example .env
# .envを編集してFIGMA_API_KEYを設定

# Figma MCPサーバーを設定 (.mcp.jsonを使用)
# CLAUDE.md と同じディレクトリに .mcp.json があれば自動で読み込まれます
```

## 使い方

### 基本ワークフロー

```bash
# 1. URLを解析してデザイン仕様を生成
node src/cli.js analyze https://example.com

# 2. デザイン仕様からHTMLを生成
node src/cli.js generate output/design-spec.json

# 3. 解析〜生成を一括実行
node src/cli.js build https://example.com

# 4. ブラウザで確認
open output/site/index.html
```

### Figma MCP連携ワークフロー

Figma MCPが有効な環境（Claude Code + `.mcp.json`設定済み）では、以下のワークフローでFigmaデザインも作成できます。

```bash
# 1. まずURLを解析
node src/cli.js analyze https://example.com

# 2. Figma MCPプロンプトを生成
node src/cli.js figma-prompt output/design-spec.json
# → プロンプトが出力されるので、Claude Codeに貼り付けて実行

# 3. Figmaでデザイン確認・調整後、コードを生成
node src/cli.js generate output/design-spec.json
```

---

## スキル: analyze-website

**トリガー**: 「このURLのサイトを解析して」「このホームページを真似たサイトを作って」

### 手順

1. URLを受け取る
2. `node src/cli.js analyze <URL>` を実行
3. `output/design-spec.json` の内容をユーザーに要約して見せる
4. カラーパレット・フォント・サイト種別を報告する
5. 次のステップ（Figma作成 or HTML直接生成）を確認する

### 出力形式

```
解析完了:
- サイト種別: corporate / landing / saas / portfolio / blog / ecommerce
- プライマリカラー: #xxxxxx
- フォント: Font Name
- セクション: Header, Hero, Features, ...
```

---

## スキル: create-figma-design

**トリガー**: 「Figmaでデザインを作って」「Figmaにデザインを起こして」

**前提**: Figma MCPが有効であること、`output/design-spec.json` が存在すること

### 手順

1. `output/design-spec.json` を読み込む
2. `figmaPayload` の内容を確認する
3. Figma MCPツール (`get_figma_data`, `download_figma_images` など) を使って既存ファイルを確認
4. 以下の順序でFigmaデザインを作成:
   a. カラースタイルを登録 (`colorStyles` の各エントリ)
   b. テキストスタイルを登録 (`textStyles` の各エントリ)
   c. 各セクションのフレームを作成 (`frames` の各エントリ)
   d. グリッドを設定
5. FigmaのURLをユーザーに報告する

### Figma MCP利用可能ツール

| ツール名 | 用途 |
|---------|------|
| `get_figma_data` | FigmaファイルのノードデータをJSONで取得 |
| `download_figma_images` | Figmaフレームを画像としてエクスポート |

### Figmaデザイン作成プロンプト例

```
output/design-spec.jsonのfigmaPayloadを使って、以下の手順でFigmaデザインを作成してください:

1. 新しいFigmaファイル "HPCreate - [サイト名]" を作成
2. カラースタイルを登録: primary=#xxx, secondary=#xxx, accent=#xxx
3. テキストスタイルを登録: H1(48px/700), H2(32px/600), Body(16px/400)
4. 各セクションのフレーム(幅1280px)を縦に並べて作成:
   - Header (80px高)
   - Hero (600px高, primary背景)
   - Features (500px高)
   - ... (design-spec.jsonのsectionsに従う)
5. 12カラム・24pxガターのグリッドを設定
```

---

## スキル: generate-website

**トリガー**: 「ウェブサイトのコードを生成して」「HTMLを作って」「コードに変換して」

**前提**: `output/design-spec.json` が存在すること

### 手順

1. `output/design-spec.json` を読み込む
2. `node src/cli.js generate output/design-spec.json` を実行
3. `output/site/index.html` が生成されたことを確認
4. 生成されたHTMLの主要部分をユーザーに見せる
5. カスタマイズポイントを案内する

### 生成されるファイル

| ファイル | 内容 |
|---------|------|
| `output/site/index.html` | 完全なHTMLファイル（CSS内包） |
| `output/site/variables.css` | CSS変数定義のみ |

---

## スキル: full-workflow

**トリガー**: 「URLからサイトを作って」「このホームページを参考に新しいサイトを作って」

これは `analyze-website` → `create-figma-design` (任意) → `generate-website` の完全フローです。

### 手順

1. ユーザーにURLを確認する（渡されていなければ聞く）
2. Figmaデザインも作るか確認する
3. `node src/cli.js build <URL>` を実行
4. 結果をユーザーに報告する
5. Figmaデザインが必要な場合は `create-figma-design` スキルに続く
6. 生成されたHTMLをブラウザで確認するよう案内する

---

## ファイル構成

```
HPCreate/
├── CLAUDE.md                 # このファイル (スキル定義 + ドキュメント)
├── package.json              # Node.js設定
├── .env.example              # 環境変数テンプレート
├── .mcp.json                 # Figma MCPサーバー設定
├── src/
│   ├── cli.js                # CLIエントリポイント
│   ├── scraper.js            # Puppeteerスクレイパー
│   ├── analyzer.js           # デザイントークン解析
│   ├── figma-tools.js        # Figma API/MCP ヘルパー
│   └── code-generator.js     # HTML/CSS生成エンジン
├── skills/
│   ├── analyze-website.md    # スキル詳細ドキュメント
│   ├── create-figma-design.md
│   └── generate-website.md
├── templates/
│   └── base.html             # ベースHTMLテンプレート参照用
└── output/                   # 生成ファイル出力先 (gitignore)
    ├── design-spec.json      # 解析結果
    └── site/
        ├── index.html        # 生成されたウェブサイト
        └── variables.css     # CSS変数
```

## 環境変数

| 変数名 | 説明 | 必須 |
|-------|------|------|
| `FIGMA_API_KEY` | FigmaのPersonal Access Token | Figma MCP利用時 |
| `FIGMA_FILE_URL` | デザインを作成するFigmaファイルのURL | Figma MCP利用時 |

## Figma MCP設定

`.mcp.json` にFigma MCPサーバーが設定されています。

Figma APIキーの取得方法:
1. Figma にログイン
2. Settings → Account → Personal access tokens
3. "Generate new token" をクリック

## トラブルシューティング

### Puppeteerが起動しない
```bash
# Linux環境では追加の依存が必要な場合があります
npx puppeteer browsers install chrome
```

### スクレイピングがタイムアウトする
- URLが正しいか確認
- ネットワーク接続を確認
- `scraper.js` の `timeout` 値を増やす (デフォルト: 30000ms)

### Figma MCPが使えない
- `.mcp.json` が正しく設定されているか確認
- `FIGMA_API_KEY` 環境変数が設定されているか確認
- Claude Code の MCP設定でFigmaサーバーが有効になっているか確認
