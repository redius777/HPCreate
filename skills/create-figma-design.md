# スキル: create-figma-design

デザイン仕様をもとに、Figma MCPを使ってFigmaデザインを作成します。

## 前提条件
- `.mcp.json` が設定済みで Figma MCP が有効
- `FIGMA_API_KEY` 環境変数が設定済み
- `output/design-spec.json` が存在する

## トリガーフレーズ
- 「Figmaでデザインを作って」
- 「Figmaにデザインを起こして」
- 「Figmaファイルを生成して」

## 実行手順

### Step 1: デザイン仕様の読み込み
`output/design-spec.json` の `figmaPayload` を確認する。

### Step 2: Figmaプロンプト生成
```bash
node src/cli.js figma-prompt output/design-spec.json
```

### Step 3: Figma MCP でデザイン作成

Figma MCP ツールを使って以下を実行:

#### 3-1. カラースタイルの設定
```
figmaPayload.colorStyles の各エントリに対して:
- スタイル名: "Primary", "Secondary", "Accent", "Background", "Text"
- 対応するHEXカラーを設定
```

#### 3-2. テキストスタイルの設定
```
figmaPayload.textStyles の各エントリに対して:
- スタイル名: "Heading/H1", "Heading/H2", "Body/Base" など
- fontFamily, fontSize, fontWeight を設定
```

#### 3-3. フレームの作成
各セクションを縦に並べたフレームを作成:
```
figmaPayload.frames の各エントリ:
- name: セクション名
- width: 1280px (または layout.maxWidth)
- height: セクションタイプ別の高さ
- backgroundColor: セクションタイプに応じた背景色
```

#### セクションタイプ別デザインガイド

| タイプ | 高さ | 背景 | レイアウト |
|-------|------|------|---------|
| header | 80px | 白/透明 | 横並び、ロゴ左・ナビ右 |
| hero | 600px | Primary色グラデーション | 中央揃え、大見出し |
| features | 500px | 白 | 3カラムグリッド |
| testimonials | 400px | 薄グレー | 3カラムグリッド |
| pricing | 600px | 白 | 3カラム、中央強調 |
| cta | 300px | Primaryグラデーション | 中央揃え |
| footer | 300px | Primary色 | 2カラム |

### Step 4: Figma URLをユーザーに報告

```
✅ Figmaデザイン作成完了

🎨 Figmaファイル: [URL]

作成されたセクション:
- [セクション一覧]

次のステップ:
- Figmaでデザインを確認・調整してください
- コード生成は: node src/cli.js generate output/design-spec.json
```

## Figma MCP 利用可能ツール

```
get_figma_data(fileKey, nodeId?)  → Figmaデータを取得
download_figma_images(fileKey, nodeIds, format?)  → 画像エクスポート
```

## 注意事項
- Figma MCP は現在読み取り専用のツールが主です
- デザイン作成はFigma APIの書き込み権限が必要です
- 書き込みAPIが利用できない場合は、プロンプトを生成してユーザーに手動作成を案内してください
