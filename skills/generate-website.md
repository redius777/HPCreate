# スキル: generate-website

デザイン仕様またはFigmaデータからHTML/CSSウェブサイトを生成します。

## トリガーフレーズ
- 「ウェブサイトのコードを生成して」
- 「HTMLを作って」
- 「コードに変換して」
- 「サイトを出力して」

## 前提条件
- `output/design-spec.json` が存在すること

## 実行手順

### Step 1: デザイン仕様の確認
```bash
cat output/design-spec.json | head -50
```
主要フィールドを確認する。

### Step 2: HTMLを生成
```bash
node src/cli.js generate output/design-spec.json
```

### Step 3: 生成確認
以下のファイルが生成されたことを確認:
- `output/site/index.html`
- `output/site/variables.css`

### Step 4: ユーザーへの報告

```
✅ ウェブサイト生成完了

📁 生成ファイル:
- output/site/index.html  (メインHTML+CSS)
- output/site/variables.css  (CSS変数定義)

🌐 確認方法:
open output/site/index.html

🎨 カスタマイズのヒント:
- 色を変更: output/site/variables.css の --color-primary など
- フォント変更: --font-primary を編集
- セクション追加: src/code-generator.js に新しいgeneratorを追加
```

## 生成されるHTML構造

```html
<!DOCTYPE html>
<html lang="ja">
<head>
  <!-- CSS変数・ベーススタイル・セクションスタイルが内包される -->
</head>
<body>
  <header class="site-header">...</header>
  <section class="hero section">...</section>
  <section class="features section">...</section>
  <!-- 各セクション -->
  <footer class="site-footer">...</footer>
  <script><!-- モバイルメニュー・スクロールアニメーション --></script>
</body>
</html>
```

## カスタマイズポイント

| 変更内容 | ファイル | 変数/場所 |
|---------|---------|---------|
| カラー変更 | `variables.css` | `--color-primary` など |
| フォント変更 | `variables.css` | `--font-primary` |
| セクション追加 | `code-generator.js` | `generateSectionHTML()` に追加 |
| レイアウト変更 | `code-generator.js` | `generateBaseCSS()` |

## Figmaからの生成 (上級)

Figmaデータが取得できている場合:

1. `figma-tools.js` の `normalizeFigmaNodes()` でノードデータを整形
2. 整形データを `code-generator.js` に渡してコードを生成
3. FigmaのデザイントークンをCSS変数に変換

```javascript
import { normalizeFigmaNodes } from './figma-tools.js';
const nodes = normalizeFigmaNodes(figmaApiResponse);
// nodes からHTML生成ロジックを適用
```
