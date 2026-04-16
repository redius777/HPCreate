#!/usr/bin/env node
/**
 * cli.js
 * HPCreate CLIエントリポイント
 *
 * 使い方:
 *   node src/cli.js analyze <URL>          # URLを解析してdesign-spec.jsonを生成
 *   node src/cli.js generate <spec-file>   # デザイン仕様からHTML/CSSを生成
 *   node src/cli.js build <URL>            # 解析〜生成を一括実行
 */

import { program } from 'commander';
import chalk from 'chalk';
import ora from 'ora';
import { readFile, writeFile, mkdir } from 'fs/promises';
import { existsSync } from 'fs';
import path from 'path';
import { scrapeWebsite } from './scraper.js';
import { analyzeSiteData } from './analyzer.js';
import { generateFullHTML, generateCSSVariables } from './code-generator.js';
import { buildFigmaCreatePayload } from './figma-tools.js';

const OUTPUT_DIR = './output';

async function ensureOutputDir() {
  if (!existsSync(OUTPUT_DIR)) {
    await mkdir(OUTPUT_DIR, { recursive: true });
  }
}

/**
 * コマンド: analyze
 * URLを解析してデザイン仕様JSONを生成する
 */
program
  .command('analyze <url>')
  .description('既存ウェブサイトを解析してデザイン仕様を抽出する')
  .option('-o, --output <file>', '出力ファイル名', 'design-spec.json')
  .action(async (url, options) => {
    await ensureOutputDir();
    const spinner = ora(`${chalk.cyan(url)} を解析中...`).start();

    try {
      // スクレイピング
      spinner.text = 'ウェブサイトをスクレイピング中...';
      const siteData = await scrapeWebsite(url);

      // 解析
      spinner.text = 'デザイントークンを抽出中...';
      const designSpec = analyzeSiteData(siteData);

      // Figma用データも生成
      const figmaPayload = buildFigmaCreatePayload(designSpec);
      designSpec.figmaPayload = figmaPayload;

      // 保存
      const outPath = path.join(OUTPUT_DIR, options.output);
      await writeFile(outPath, JSON.stringify(designSpec, null, 2));

      spinner.succeed(chalk.green(`解析完了! → ${outPath}`));

      console.log('\n' + chalk.bold('=== 解析結果サマリー ==='));
      console.log(`サイト種別: ${chalk.cyan(designSpec.siteType)}`);
      console.log(`カラーパレット:`);
      console.log(`  Primary:    ${chalk.hex(designSpec.colorPalette.primary)(designSpec.colorPalette.primary)}`);
      console.log(`  Secondary:  ${chalk.hex(designSpec.colorPalette.secondary)(designSpec.colorPalette.secondary)}`);
      console.log(`  Accent:     ${chalk.hex(designSpec.colorPalette.accent)(designSpec.colorPalette.accent)}`);
      console.log(`フォント: ${chalk.cyan(designSpec.typography.fontFamily.primary)}`);
      console.log(`セクション数: ${chalk.cyan(designSpec.sections.length)}`);
      console.log(`\n次のステップ:`);
      console.log(`  1. ${chalk.yellow('node src/cli.js generate output/design-spec.json')}  # HTMLを生成`);
      console.log(`  2. Claude Code + Figma MCP で ${chalk.yellow('output/design-spec.json')} を使ってFigmaデザインを作成`);
    } catch (err) {
      spinner.fail(chalk.red('解析に失敗しました'));
      console.error(err.message);
      process.exit(1);
    }
  });

/**
 * コマンド: generate
 * デザイン仕様JSONからHTML/CSSを生成する
 */
program
  .command('generate <spec-file>')
  .description('デザイン仕様からHTML/CSSウェブサイトを生成する')
  .option('-o, --output <dir>', '出力ディレクトリ', 'output/site')
  .action(async (specFile, options) => {
    const spinner = ora('HTMLを生成中...').start();

    try {
      const specJson = await readFile(specFile, 'utf-8');
      const designSpec = JSON.parse(specJson);

      await mkdir(options.output, { recursive: true });

      // HTML生成
      spinner.text = 'HTML生成中...';
      const html = generateFullHTML(designSpec);
      await writeFile(path.join(options.output, 'index.html'), html);

      // CSS変数のみのファイルも生成
      const css = generateCSSVariables(designSpec);
      await writeFile(path.join(options.output, 'variables.css'), css);

      spinner.succeed(chalk.green(`生成完了! → ${options.output}/`));
      console.log(`\n生成ファイル:`);
      console.log(`  ${chalk.cyan(options.output + '/index.html')}`);
      console.log(`  ${chalk.cyan(options.output + '/variables.css')}`);
      console.log(`\nブラウザで確認: ${chalk.yellow('open ' + options.output + '/index.html')}`);
    } catch (err) {
      spinner.fail(chalk.red('生成に失敗しました'));
      console.error(err.message);
      process.exit(1);
    }
  });

/**
 * コマンド: build
 * URLから解析〜HTML生成まで一括実行
 */
program
  .command('build <url>')
  .description('URLから解析〜HTML生成までを一括実行する')
  .option('-o, --output <dir>', '出力ディレクトリ', 'output/site')
  .option('--no-figma', 'Figmaデータ生成をスキップ')
  .action(async (url, options) => {
    await ensureOutputDir();

    console.log(chalk.bold.blue('\n🏗  HPCreate - ウェブサイト生成システム'));
    console.log(chalk.gray(`対象URL: ${url}\n`));

    const spinner = ora('ウェブサイトを解析中...').start();

    try {
      // Step 1: スクレイピング
      spinner.text = '[1/3] ウェブサイトをスクレイピング中...';
      const siteData = await scrapeWebsite(url);

      // Step 2: 解析
      spinner.text = '[2/3] デザイントークンを抽出中...';
      const designSpec = analyzeSiteData(siteData);

      if (!options.noFigma) {
        const figmaPayload = buildFigmaCreatePayload(designSpec);
        designSpec.figmaPayload = figmaPayload;
      }

      // spec保存
      await writeFile(
        path.join(OUTPUT_DIR, 'design-spec.json'),
        JSON.stringify(designSpec, null, 2)
      );

      // Step 3: HTML生成
      spinner.text = '[3/3] HTMLを生成中...';
      await mkdir(options.output, { recursive: true });
      const html = generateFullHTML(designSpec);
      await writeFile(path.join(options.output, 'index.html'), html);
      await writeFile(
        path.join(options.output, 'variables.css'),
        generateCSSVariables(designSpec)
      );

      spinner.succeed(chalk.green('完了!'));

      console.log('\n' + chalk.bold('=== 生成結果 ==='));
      console.log(`サイト種別: ${chalk.cyan(designSpec.siteType)}`);
      console.log(`セクション: ${designSpec.sections.map((s) => chalk.cyan(s.name)).join(', ')}`);
      console.log(`\n生成ファイル:`);
      console.log(`  ${chalk.cyan('output/design-spec.json')}  (デザイン仕様 + Figmaデータ)`);
      console.log(`  ${chalk.cyan(options.output + '/index.html')}  (生成されたウェブサイト)`);
      console.log(`\n${chalk.bold('Figma MCP連携 (任意):')}`);
      console.log(`  Claude Code で以下を実行してFigmaデザインを作成できます:`);
      console.log(`  ${chalk.yellow('> output/design-spec.json のfigmaPayloadを使ってFigmaデザインを作成して')}`);
    } catch (err) {
      spinner.fail(chalk.red('失敗しました: ' + err.message));
      process.exit(1);
    }
  });

/**
 * コマンド: figma-prompt
 * Figma MCPへ渡すプロンプトを生成する
 */
program
  .command('figma-prompt <spec-file>')
  .description('Figma MCP用のプロンプトテキストを生成する')
  .action(async (specFile) => {
    try {
      const specJson = await readFile(specFile, 'utf-8');
      const designSpec = JSON.parse(specJson);
      const prompt = buildFigmaPrompt(designSpec);
      console.log(prompt);
    } catch (err) {
      console.error(chalk.red('エラー: ' + err.message));
      process.exit(1);
    }
  });

/**
 * Figma MCPへ渡すプロンプトを構築
 */
function buildFigmaPrompt(spec) {
  const { colorPalette, typography, sections, siteType, title } = spec;

  return `
# Figma デザイン作成リクエスト

以下の仕様で "${title}" のウェブサイトデザインをFigmaで作成してください。

## サイト情報
- タイプ: ${siteType}
- タイトル: ${title}
- 元URL: ${spec.url}

## カラーパレット
- Primary: ${colorPalette.primary}
- Secondary: ${colorPalette.secondary}
- Accent: ${colorPalette.accent}
- Background: ${colorPalette.background}
- Text: ${colorPalette.text}

## タイポグラフィ
- フォント: ${typography.fontFamily.primary}
- H1サイズ: ${typography.scale['3xl']}px
- H2サイズ: ${typography.scale['2xl']}px
- 本文サイズ: ${typography.scale.base}px

## 作成するセクション
${sections.map((s, i) => `${i + 1}. ${s.name} (${s.type})`).join('\n')}

## レイアウト
- 最大幅: ${spec.layout.maxWidth}px
- グリッド: ${spec.layout.columns}カラム
- ガター: ${spec.layout.gutter}px

各セクションを幅${spec.layout.maxWidth}pxのフレームとして作成し、カラースタイルとテキストスタイルを設定してください。
`.trim();
}

program.name('hp-create').description('Figma MCP連携 ウェブサイト自動生成CLI').version('1.0.0');

program.parse();
