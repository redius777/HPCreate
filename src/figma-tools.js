/**
 * figma-tools.js
 * Figma MCP連携のためのヘルパー関数群
 *
 * このファイルはFigma MCP (figma-developer-mcp) と連携して使うユーティリティです。
 * Claude Code上でFigma MCPが有効な場合、以下のツールが使えます:
 *   - get_figma_data: FigmaファイルのノードデータをJSON取得
 *   - download_figma_images: Figmaのフレームを画像としてエクスポート
 *
 * Figma REST APIを使う関数群は、MCPが使えない環境でのフォールバックとして利用できます。
 */

import axios from 'axios';

const FIGMA_API_BASE = 'https://api.figma.com/v1';

/**
 * Figma APIクライアントを作成する
 * @param {string} apiKey - FigmaのPersonal Access Token
 */
export function createFigmaClient(apiKey) {
  const client = axios.create({
    baseURL: FIGMA_API_BASE,
    headers: {
      'X-Figma-Token': apiKey,
      'Content-Type': 'application/json',
    },
  });

  return {
    /**
     * Figmaファイルの情報を取得
     * @param {string} fileKey - FigmaファイルキーまたはURL
     */
    async getFile(fileKey) {
      const key = extractFileKey(fileKey);
      const res = await client.get(`/files/${key}`);
      return res.data;
    },

    /**
     * 特定ノードのデータを取得
     * @param {string} fileKey - Figmaファイルキー
     * @param {string[]} nodeIds - ノードIDの配列
     */
    async getNodes(fileKey, nodeIds) {
      const key = extractFileKey(fileKey);
      const ids = nodeIds.join(',');
      const res = await client.get(`/files/${key}/nodes?ids=${ids}`);
      return res.data;
    },

    /**
     * ファイルのスタイル一覧を取得
     * @param {string} fileKey - Figmaファイルキー
     */
    async getStyles(fileKey) {
      const key = extractFileKey(fileKey);
      const res = await client.get(`/files/${key}/styles`);
      return res.data;
    },

    /**
     * フレームを画像としてエクスポート
     * @param {string} fileKey - Figmaファイルキー
     * @param {string[]} nodeIds - エクスポートするノードID
     * @param {object} options - format, scale など
     */
    async exportImages(fileKey, nodeIds, options = {}) {
      const key = extractFileKey(fileKey);
      const { format = 'png', scale = 1 } = options;
      const ids = nodeIds.join(',');
      const res = await client.get(
        `/images/${key}?ids=${ids}&format=${format}&scale=${scale}`
      );
      return res.data;
    },
  };
}

/**
 * FigmaのURLまたはキーからファイルキーを抽出する
 * @param {string} input - URL or file key
 * @returns {string} - ファイルキー
 */
export function extractFileKey(input) {
  // URL形式: https://www.figma.com/file/XXXXX/...
  const urlMatch = input.match(/figma\.com\/(?:file|design)\/([a-zA-Z0-9]+)/);
  if (urlMatch) return urlMatch[1];
  return input;
}

/**
 * FigmaノードからデザイントークンをJavaScriptオブジェクトで抽出する
 * @param {object} fileData - Figma APIのレスポンス
 * @returns {object} - デザイントークン
 */
export function extractDesignTokensFromFigma(fileData) {
  const tokens = {
    colors: {},
    typography: {},
    spacing: {},
    borderRadius: {},
    shadows: {},
  };

  const styles = fileData.styles || {};

  Object.entries(styles).forEach(([nodeId, style]) => {
    const styleType = style.style_type;
    const name = style.name
      .toLowerCase()
      .replace(/\s+/g, '-')
      .replace(/\//g, '-');

    if (styleType === 'FILL') {
      tokens.colors[name] = nodeId;
    } else if (styleType === 'TEXT') {
      tokens.typography[name] = nodeId;
    } else if (styleType === 'EFFECT') {
      tokens.shadows[name] = nodeId;
    }
  });

  return tokens;
}

/**
 * デザイン仕様からFigmaフレーム作成用の構造データを生成する
 * このデータをClaude + Figma MCPで使用してFigmaデザインを作成します
 *
 * @param {object} designSpec - analyzer.jsで生成したデザイン仕様
 * @returns {FigmaCreatePayload} - Figma作成用データ
 */
export function buildFigmaCreatePayload(designSpec) {
  const { colorPalette, typography, sections, layout } = designSpec;

  return {
    fileName: `HPCreate - ${designSpec.title}`,
    description: `Generated from ${designSpec.url}`,

    // カラースタイル定義
    colorStyles: [
      { name: 'Primary', hex: colorPalette.primary },
      { name: 'Secondary', hex: colorPalette.secondary },
      { name: 'Accent', hex: colorPalette.accent },
      { name: 'Background', hex: colorPalette.background },
      { name: 'Text', hex: colorPalette.text },
      ...colorPalette.all.slice(0, 5).map((hex, i) => ({
        name: `Brand/${i + 1}`,
        hex,
      })),
    ],

    // テキストスタイル定義
    textStyles: [
      {
        name: 'Heading/H1',
        fontFamily: typography.fontFamily.primary,
        fontSize: typography.scale['3xl'],
        fontWeight: 700,
      },
      {
        name: 'Heading/H2',
        fontFamily: typography.fontFamily.primary,
        fontSize: typography.scale['2xl'],
        fontWeight: 600,
      },
      {
        name: 'Heading/H3',
        fontFamily: typography.fontFamily.primary,
        fontSize: typography.scale.xl,
        fontWeight: 600,
      },
      {
        name: 'Body/Large',
        fontFamily: typography.fontFamily.primary,
        fontSize: typography.scale.lg,
        fontWeight: 400,
      },
      {
        name: 'Body/Base',
        fontFamily: typography.fontFamily.primary,
        fontSize: typography.scale.base,
        fontWeight: 400,
      },
      {
        name: 'Body/Small',
        fontFamily: typography.fontFamily.primary,
        fontSize: typography.scale.sm,
        fontWeight: 400,
      },
    ],

    // フレーム定義 (各セクション = 1フレーム)
    frames: sections.map((section, index) => ({
      name: section.name,
      type: section.type,
      width: layout.maxWidth,
      height: estimateSectionHeight(section.type),
      y: index * 100, // Figma上での縦位置オフセット(実際の高さで調整)
      backgroundColor: getSectionBgColor(section.type, colorPalette),
      data: section,
    })),

    // グリッド設定
    grid: {
      columns: layout.columns,
      gutter: layout.gutter,
      margin: 80,
    },
  };
}

/**
 * セクションタイプから適切な高さを推定
 */
function estimateSectionHeight(type) {
  const heights = {
    header: 80,
    hero: 600,
    features: 500,
    testimonials: 400,
    pricing: 600,
    cta: 300,
    about: 500,
    services: 500,
    team: 500,
    'portfolio-grid': 600,
    'post-grid': 600,
    'product-grid': 700,
    categories: 400,
    footer: 300,
    faq: 500,
    skills: 400,
    'featured-posts': 400,
  };
  return heights[type] || 400;
}

/**
 * セクションタイプから背景色を決定
 */
function getSectionBgColor(type, palette) {
  const lightSections = ['hero', 'cta', 'pricing'];
  const altSections = ['features', 'testimonials', 'team', 'faq'];

  if (lightSections.includes(type)) return palette.primary;
  if (altSections.includes(type)) return '#f8f9fa';
  return palette.background;
}

/**
 * Figmaからコードを生成するためのプロンプト用ノードデータ整形
 * @param {object} figmaNodes - Figma APIのノードデータ
 * @returns {object} - コード生成に使いやすい形式
 */
export function normalizeFigmaNodes(figmaNodes) {
  const normalized = {};

  function processNode(node, depth = 0) {
    if (!node) return null;

    const result = {
      id: node.id,
      name: node.name,
      type: node.type,
      depth,
    };

    // 位置とサイズ
    if (node.absoluteBoundingBox) {
      result.bounds = node.absoluteBoundingBox;
    }

    // テキスト
    if (node.type === 'TEXT') {
      result.text = node.characters;
      result.style = {
        fontSize: node.style?.fontSize,
        fontFamily: node.style?.fontFamily,
        fontWeight: node.style?.fontWeight,
        textAlign: node.style?.textAlignHorizontal,
      };
    }

    // 塗りつぶし
    if (node.fills && node.fills.length > 0) {
      const fill = node.fills[0];
      if (fill.type === 'SOLID') {
        const { r, g, b, a = 1 } = fill.color;
        result.fill = {
          r: Math.round(r * 255),
          g: Math.round(g * 255),
          b: Math.round(b * 255),
          a,
          hex:
            '#' +
            [r, g, b]
              .map((c) => Math.round(c * 255).toString(16).padStart(2, '0'))
              .join(''),
        };
      }
    }

    // 角丸
    if (node.cornerRadius) {
      result.borderRadius = node.cornerRadius;
    }

    // 子ノード
    if (node.children && node.children.length > 0) {
      result.children = node.children
        .map((child) => processNode(child, depth + 1))
        .filter(Boolean);
    }

    return result;
  }

  Object.entries(figmaNodes.nodes || {}).forEach(([id, { document }]) => {
    normalized[id] = processNode(document);
  });

  return normalized;
}
