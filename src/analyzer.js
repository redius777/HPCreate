/**
 * analyzer.js
 * スクレイピングデータからデザイントークンとサイト設計を抽出する
 */

/**
 * RGB/RGBA文字列を16進数カラーコードに変換
 * @param {string} rgb - "rgb(r, g, b)" または "rgba(r, g, b, a)"
 * @returns {string|null} - "#rrggbb" 形式
 */
function rgbToHex(rgb) {
  const match = rgb.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  if (!match) return null;
  const [, r, g, b] = match.map(Number);
  return '#' + [r, g, b].map((x) => x.toString(16).padStart(2, '0')).join('');
}

/**
 * 色の輝度を計算 (0.0 〜 1.0)
 */
function getLuminance(hex) {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

/**
 * 色配列から重複を除いてカラーパレットを生成
 */
function buildColorPalette(rawColors) {
  const hexColors = rawColors
    .map(rgbToHex)
    .filter(Boolean)
    .filter((c) => c !== '#000000' && c !== '#ffffff');

  const unique = [...new Set(hexColors)];

  // 輝度でソートしてプライマリ/セカンダリ/アクセントを推定
  const sorted = unique.sort((a, b) => getLuminance(b) - getLuminance(a));

  const palette = {
    primary: sorted[0] || '#1a1a2e',
    secondary: sorted[1] || '#16213e',
    accent: sorted[sorted.length - 1] || '#0f3460',
    background: '#ffffff',
    text: '#1a1a1a',
    all: sorted.slice(0, 8),
  };

  // 暗い色をプライマリとして再設定
  const darkColors = sorted.filter((c) => getLuminance(c) < 0.5);
  const lightColors = sorted.filter((c) => getLuminance(c) > 0.8);

  if (darkColors.length > 0) palette.primary = darkColors[0];
  if (lightColors.length > 0) palette.background = lightColors[0];

  return palette;
}

/**
 * フォントサイズ配列からタイポグラフィスケールを生成
 */
function buildTypographyScale(rawSizes, rawFonts) {
  const sizes = rawSizes
    .map((s) => parseFloat(s))
    .filter((n) => !isNaN(n) && n > 0)
    .sort((a, b) => a - b);

  const uniqueSizes = [...new Set(sizes)];

  return {
    fontFamily: {
      primary: rawFonts[0] || 'Inter, sans-serif',
      secondary: rawFonts[1] || 'Georgia, serif',
    },
    scale: {
      xs: uniqueSizes[0] || 12,
      sm: uniqueSizes[1] || 14,
      base: uniqueSizes[2] || 16,
      lg: uniqueSizes[3] || 18,
      xl: uniqueSizes[4] || 24,
      '2xl': uniqueSizes[5] || 32,
      '3xl': uniqueSizes[6] || 48,
      '4xl': uniqueSizes[7] || 64,
    },
  };
}

/**
 * レイアウト情報からグリッドシステムを推定
 */
function inferLayoutSystem(layoutData) {
  const sections = layoutData.sections || [];

  // Flexboxかグリッドか推定
  const usesGrid = sections.some(
    (s) =>
      s.gridTemplateColumns &&
      s.gridTemplateColumns !== 'none' &&
      s.gridTemplateColumns !== ''
  );
  const usesFlex = sections.some(
    (s) => s.display === 'flex' || s.display === 'inline-flex'
  );

  // セクション高さの平均
  const sectionHeights = sections
    .filter((s) => s.height > 100)
    .map((s) => s.height);
  const avgSectionHeight =
    sectionHeights.length > 0
      ? Math.round(
          sectionHeights.reduce((a, b) => a + b, 0) / sectionHeights.length
        )
      : 500;

  return {
    type: usesGrid ? 'grid' : usesFlex ? 'flex' : 'block',
    maxWidth: 1280,
    columns: 12,
    gutter: 24,
    avgSectionHeight,
    sectionCount: sections.filter(
      (s) =>
        ['header', 'section', 'main', 'footer'].includes(s.tag) ||
        s.className.includes('section')
    ).length,
  };
}

/**
 * サイトの種類を推定
 */
function inferSiteType(structure) {
  const headingTexts = structure.headings.map((h) => h.text.toLowerCase()).join(' ');
  const navTexts = structure.navigation.map((n) => n.text.toLowerCase()).join(' ');
  const allText = headingTexts + ' ' + navTexts;

  if (allText.match(/shop|cart|product|buy|price|store/)) return 'ecommerce';
  if (allText.match(/blog|post|article|news|read/)) return 'blog';
  if (allText.match(/portfolio|work|project|design|creative/)) return 'portfolio';
  if (allText.match(/service|about|contact|team|company/)) return 'corporate';
  if (allText.match(/app|download|feature|pricing|sign up/)) return 'saas';
  return 'landing';
}

/**
 * スクレイピングデータを解析してデザイン仕様を生成する
 * @param {object} siteData - scraper.jsから取得したサイトデータ
 * @returns {DesignSpec} - Figma生成に使うデザイン仕様
 */
export function analyzeSiteData(siteData) {
  const { styleData, structure, layoutData } = siteData;

  const colorPalette = buildColorPalette(styleData.colors || []);
  const typography = buildTypographyScale(
    styleData.fontSizes || [],
    styleData.fonts || []
  );
  const layout = inferLayoutSystem(layoutData);
  const siteType = inferSiteType(structure);

  // セクション一覧を生成
  const sections = buildSectionList(structure, siteType);

  return {
    url: siteData.url,
    title: styleData.title || 'Untitled',
    description: styleData.description || '',
    siteType,
    colorPalette,
    typography,
    layout,
    sections,
    navigation: structure.navigation.slice(0, 8),
    hasHero: structure.hasHero,
    hasSidebar: structure.hasSidebar,
    cssVars: styleData.cssVars || {},
    analyzedAt: new Date().toISOString(),
  };
}

/**
 * 構造情報からセクション一覧を生成
 */
function buildSectionList(structure, siteType) {
  const sections = [];

  // 常にヘッダー
  sections.push({
    name: 'Header',
    type: 'header',
    hasNav: structure.hasNav,
    navItems: structure.navigation.slice(0, 6),
  });

  // ヒーローセクション
  if (structure.hasHero || siteType === 'landing' || siteType === 'saas') {
    sections.push({
      name: 'Hero',
      type: 'hero',
      heading: structure.headings[0]?.text || 'キャッチコピーをここに入力',
      subheading: structure.headings[1]?.text || 'サブテキストをここに入力',
      ctaText: structure.buttons[0]?.text || '今すぐ始める',
    });
  }

  // サイトタイプ別のセクション追加
  const typeSpecificSections = {
    landing: [
      { name: 'Features', type: 'features' },
      { name: 'Testimonials', type: 'testimonials' },
      { name: 'CTA', type: 'cta' },
    ],
    corporate: [
      { name: 'About', type: 'about' },
      { name: 'Services', type: 'services' },
      { name: 'Team', type: 'team' },
    ],
    saas: [
      { name: 'Features', type: 'features' },
      { name: 'Pricing', type: 'pricing' },
      { name: 'FAQ', type: 'faq' },
    ],
    portfolio: [
      { name: 'About', type: 'about' },
      { name: 'Works', type: 'portfolio-grid' },
      { name: 'Skills', type: 'skills' },
    ],
    blog: [
      { name: 'Featured Posts', type: 'featured-posts' },
      { name: 'Recent Posts', type: 'post-grid' },
    ],
    ecommerce: [
      { name: 'Featured Products', type: 'product-grid' },
      { name: 'Categories', type: 'categories' },
    ],
  };

  const specific = typeSpecificSections[siteType] || typeSpecificSections.landing;
  sections.push(...specific);

  // 常にフッター
  sections.push({
    name: 'Footer',
    type: 'footer',
    navItems: structure.navigation.slice(0, 4),
  });

  return sections;
}
