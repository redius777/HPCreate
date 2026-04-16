/**
 * scraper.js
 * Puppeteerを使って既存ウェブサイトのデザイン情報を抽出するモジュール
 */

import puppeteer from 'puppeteer';
import * as cheerio from 'cheerio';

/**
 * ウェブサイトをスクレイピングしてデザイン情報を抽出する
 * @param {string} url - 解析対象のURL
 * @returns {Promise<SiteData>} - サイトのデザインデータ
 */
export async function scrapeWebsite(url) {
  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1440, height: 900 });
    await page.goto(url, { waitUntil: 'networkidle2', timeout: 30000 });

    // スクリーンショット取得
    const screenshot = await page.screenshot({
      fullPage: false,
      type: 'png',
    });

    // CSS変数・スタイル情報を取得
    const styleData = await page.evaluate(() => {
      const computedStyles = {};
      const elements = document.querySelectorAll('*');
      const colorSet = new Set();
      const fontSet = new Set();
      const fontSizeSet = new Set();

      elements.forEach((el) => {
        const style = window.getComputedStyle(el);

        // 色の収集
        ['color', 'backgroundColor', 'borderColor'].forEach((prop) => {
          const val = style[prop];
          if (val && val !== 'rgba(0, 0, 0, 0)' && val !== 'transparent') {
            colorSet.add(val);
          }
        });

        // フォントの収集
        const fontFamily = style.fontFamily;
        if (fontFamily) fontSet.add(fontFamily.split(',')[0].replace(/['"]/g, '').trim());

        // フォントサイズの収集
        const fontSize = style.fontSize;
        if (fontSize) fontSizeSet.add(fontSize);
      });

      // CSS変数を収集
      const cssVars = {};
      const rootStyle = window.getComputedStyle(document.documentElement);
      // CSS変数の取得(ブラウザ対応)
      try {
        const styleSheets = Array.from(document.styleSheets);
        styleSheets.forEach((sheet) => {
          try {
            const rules = Array.from(sheet.cssRules || []);
            rules.forEach((rule) => {
              if (rule.selectorText === ':root' || rule.selectorText === 'html') {
                const style = rule.style;
                for (let i = 0; i < style.length; i++) {
                  const prop = style[i];
                  if (prop.startsWith('--')) {
                    cssVars[prop] = style.getPropertyValue(prop).trim();
                  }
                }
              }
            });
          } catch {
            // CORSなどで読めないシートは無視
          }
        });
      } catch {}

      return {
        colors: Array.from(colorSet).slice(0, 30),
        fonts: Array.from(fontSet),
        fontSizes: Array.from(fontSizeSet),
        cssVars,
        title: document.title,
        description:
          document.querySelector('meta[name="description"]')?.content || '',
      };
    });

    // HTML構造を取得
    const html = await page.content();
    const structure = parseStructure(html);

    // レイアウト情報を取得
    const layoutData = await page.evaluate(() => {
      const sections = [];
      const candidates = document.querySelectorAll(
        'header, nav, main, section, article, aside, footer, [class*="hero"], [class*="banner"], [class*="section"]'
      );

      candidates.forEach((el) => {
        const rect = el.getBoundingClientRect();
        const style = window.getComputedStyle(el);
        sections.push({
          tag: el.tagName.toLowerCase(),
          className: el.className,
          id: el.id,
          width: rect.width,
          height: rect.height,
          top: rect.top + window.scrollY,
          backgroundColor: style.backgroundColor,
          display: style.display,
          flexDirection: style.flexDirection,
          gridTemplateColumns: style.gridTemplateColumns,
        });
      });

      return {
        sections,
        viewport: {
          width: window.innerWidth,
          height: window.innerHeight,
        },
        scrollHeight: document.documentElement.scrollHeight,
      };
    });

    return {
      url,
      screenshot: screenshot.toString('base64'),
      styleData,
      structure,
      layoutData,
      capturedAt: new Date().toISOString(),
    };
  } finally {
    await browser.close();
  }
}

/**
 * HTMLからサイト構造を解析する
 * @param {string} html - HTML文字列
 * @returns {object} - 構造化されたサイトデータ
 */
function parseStructure(html) {
  const $ = cheerio.load(html);
  const structure = {
    hasHeader: false,
    hasNav: false,
    hasHero: false,
    hasSidebar: false,
    hasFooter: false,
    sections: [],
    navigation: [],
    headings: [],
    images: [],
    buttons: [],
  };

  // ヘッダー・ナビ
  structure.hasHeader = $('header').length > 0;
  structure.hasNav = $('nav').length > 0;
  structure.hasFooter = $('footer').length > 0;

  // ヒーローセクション検出
  const heroSelectors = [
    '[class*="hero"]',
    '[class*="banner"]',
    '[class*="jumbotron"]',
    '[id*="hero"]',
  ];
  structure.hasHero = heroSelectors.some((sel) => $(sel).length > 0);

  // サイドバー検出
  structure.hasSidebar =
    $('aside, [class*="sidebar"], [role="complementary"]').length > 0;

  // ナビゲーション項目
  $('nav a, header a').each((_, el) => {
    const text = $(el).text().trim();
    const href = $(el).attr('href');
    if (text && href) {
      structure.navigation.push({ text, href });
    }
  });

  // 見出し構造
  $('h1, h2, h3').each((_, el) => {
    structure.headings.push({
      level: el.tagName.toLowerCase(),
      text: $(el).text().trim().slice(0, 100),
    });
  });

  // 画像
  $('img').each((_, el) => {
    const src = $(el).attr('src');
    const alt = $(el).attr('alt');
    if (src) structure.images.push({ src, alt });
  });

  // ボタン・CTA
  $('button, a[class*="btn"], a[class*="button"], input[type="submit"]').each(
    (_, el) => {
      const text = $(el).text().trim();
      if (text) structure.buttons.push({ text });
    }
  );

  // セクション
  $('section, main > div, article').each((_, el) => {
    const className = $(el).attr('class') || '';
    const id = $(el).attr('id') || '';
    const text = $(el).text().trim().slice(0, 200);
    structure.sections.push({ className, id, textPreview: text });
  });

  return structure;
}
