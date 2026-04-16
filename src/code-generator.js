/**
 * code-generator.js
 * デザイン仕様またはFigmaノードデータからHTML/CSSコードを生成する
 */

/**
 * デザイン仕様からCSS変数定義を生成
 * @param {object} designSpec - analyzer.jsのdesignSpec
 * @returns {string} - CSS文字列
 */
export function generateCSSVariables(designSpec) {
  const { colorPalette, typography, layout } = designSpec;

  return `:root {
  /* Colors */
  --color-primary: ${colorPalette.primary};
  --color-secondary: ${colorPalette.secondary};
  --color-accent: ${colorPalette.accent};
  --color-bg: ${colorPalette.background};
  --color-text: ${colorPalette.text};
  --color-text-muted: #6b7280;
  --color-border: #e5e7eb;

  /* Typography */
  --font-primary: '${typography.fontFamily.primary}', sans-serif;
  --font-secondary: '${typography.fontFamily.secondary}', serif;
  --text-xs: ${typography.scale.xs}px;
  --text-sm: ${typography.scale.sm}px;
  --text-base: ${typography.scale.base}px;
  --text-lg: ${typography.scale.lg}px;
  --text-xl: ${typography.scale.xl}px;
  --text-2xl: ${typography.scale['2xl']}px;
  --text-3xl: ${typography.scale['3xl']}px;
  --text-4xl: ${typography.scale['4xl']}px;

  /* Layout */
  --max-width: ${layout.maxWidth}px;
  --gutter: ${layout.gutter}px;
  --section-padding: 80px;

  /* Shadows */
  --shadow-sm: 0 1px 3px rgba(0,0,0,0.08);
  --shadow-md: 0 4px 16px rgba(0,0,0,0.12);
  --shadow-lg: 0 8px 32px rgba(0,0,0,0.16);

  /* Border Radius */
  --radius-sm: 4px;
  --radius-md: 8px;
  --radius-lg: 16px;
  --radius-full: 9999px;

  /* Transitions */
  --transition: 0.2s ease;
}`;
}

/**
 * ベースCSSリセットとユーティリティ
 */
export function generateBaseCSS() {
  return `
*, *::before, *::after {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

html {
  scroll-behavior: smooth;
}

body {
  font-family: var(--font-primary);
  font-size: var(--text-base);
  color: var(--color-text);
  background: var(--color-bg);
  line-height: 1.6;
  -webkit-font-smoothing: antialiased;
}

img, video {
  max-width: 100%;
  height: auto;
  display: block;
}

a {
  color: inherit;
  text-decoration: none;
}

ul, ol {
  list-style: none;
}

button {
  cursor: pointer;
  border: none;
  background: none;
  font: inherit;
}

.container {
  width: 100%;
  max-width: var(--max-width);
  margin: 0 auto;
  padding: 0 var(--gutter);
}

.section {
  padding: var(--section-padding) 0;
}

/* ユーティリティ */
.text-center { text-align: center; }
.text-primary { color: var(--color-primary); }
.text-muted { color: var(--color-text-muted); }

.btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 12px 28px;
  border-radius: var(--radius-md);
  font-size: var(--text-base);
  font-weight: 600;
  transition: all var(--transition);
}

.btn-primary {
  background: var(--color-primary);
  color: #fff;
}

.btn-primary:hover {
  opacity: 0.9;
  transform: translateY(-1px);
  box-shadow: var(--shadow-md);
}

.btn-outline {
  background: transparent;
  color: var(--color-primary);
  border: 2px solid var(--color-primary);
}

.btn-outline:hover {
  background: var(--color-primary);
  color: #fff;
}

/* グリッド */
.grid {
  display: grid;
  gap: var(--gutter);
}

.grid-2 { grid-template-columns: repeat(2, 1fr); }
.grid-3 { grid-template-columns: repeat(3, 1fr); }
.grid-4 { grid-template-columns: repeat(4, 1fr); }

@media (max-width: 768px) {
  .grid-2, .grid-3, .grid-4 {
    grid-template-columns: 1fr;
  }
  :root {
    --section-padding: 48px;
    --text-3xl: 32px;
    --text-4xl: 40px;
  }
}

/* カード */
.card {
  background: #fff;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  padding: 32px;
  box-shadow: var(--shadow-sm);
  transition: box-shadow var(--transition), transform var(--transition);
}

.card:hover {
  box-shadow: var(--shadow-md);
  transform: translateY(-2px);
}`;
}

/**
 * セクションタイプ別のHTMLを生成
 * @param {object} section - セクションデータ
 * @param {object} designSpec - デザイン仕様
 * @returns {string} - HTML文字列
 */
export function generateSectionHTML(section, designSpec) {
  const generators = {
    header: generateHeader,
    hero: generateHero,
    features: generateFeatures,
    testimonials: generateTestimonials,
    pricing: generatePricing,
    cta: generateCTA,
    about: generateAbout,
    services: generateServices,
    team: generateTeam,
    'portfolio-grid': generatePortfolioGrid,
    'post-grid': generatePostGrid,
    'product-grid': generateProductGrid,
    footer: generateFooter,
    faq: generateFAQ,
  };

  const generator = generators[section.type] || generateGenericSection;
  return generator(section, designSpec);
}

function generateHeader(section, spec) {
  const navItems = section.navItems || spec.navigation || [];
  const navHTML = navItems
    .slice(0, 6)
    .map((n) => `<li><a href="${n.href || '#'}">${n.text}</a></li>`)
    .join('\n        ');

  return `<header class="site-header">
  <div class="container">
    <nav class="nav">
      <a href="/" class="nav__logo">${spec.title || 'Brand'}</a>
      <ul class="nav__links">
        ${navHTML}
      </ul>
      <a href="#contact" class="btn btn-primary">お問い合わせ</a>
      <button class="nav__toggle" aria-label="メニュー">
        <span></span><span></span><span></span>
      </button>
    </nav>
  </div>
</header>`;
}

function generateHero(section) {
  return `<section class="hero section">
  <div class="container">
    <div class="hero__content text-center">
      <h1 class="hero__heading">${section.heading || 'あなたのビジネスを<br>次のレベルへ'}</h1>
      <p class="hero__subheading">${section.subheading || '最高の体験をお届けします。今すぐ始めましょう。'}</p>
      <div class="hero__cta">
        <a href="#" class="btn btn-primary">${section.ctaText || '今すぐ始める'}</a>
        <a href="#" class="btn btn-outline">詳しく見る</a>
      </div>
    </div>
  </div>
</section>`;
}

function generateFeatures() {
  const features = [
    { icon: '⚡', title: '高速パフォーマンス', desc: '最適化されたコードで超高速なユーザー体験を実現します。' },
    { icon: '🔒', title: '安全・セキュア', desc: '業界最高水準のセキュリティで大切なデータを守ります。' },
    { icon: '📱', title: 'レスポンシブ対応', desc: 'スマホ・タブレット・PCすべてで美しく表示されます。' },
    { icon: '🎨', title: 'カスタマイズ自由', desc: 'ブランドに合わせて自由にデザインを変更できます。' },
    { icon: '📊', title: '詳細な分析', desc: 'リアルタイムのデータ分析で意思決定をサポートします。' },
    { icon: '🤝', title: '24時間サポート', desc: '専門のサポートチームがいつでもお手伝いします。' },
  ];

  const items = features
    .map(
      (f) => `    <div class="card feature-card">
      <div class="feature-card__icon">${f.icon}</div>
      <h3 class="feature-card__title">${f.title}</h3>
      <p class="feature-card__desc">${f.desc}</p>
    </div>`
    )
    .join('\n');

  return `<section class="features section" id="features">
  <div class="container">
    <div class="section-header text-center">
      <h2>主な機能</h2>
      <p class="text-muted">すべてのニーズに応える充実した機能</p>
    </div>
    <div class="grid grid-3">
${items}
    </div>
  </div>
</section>`;
}

function generateTestimonials() {
  const items = [
    { name: '田中 太郎', role: 'マーケティング部長', text: 'このサービスを導入してから売上が30%増加しました。チームの生産性も大幅に向上しています。' },
    { name: '鈴木 花子', role: 'CTOエンジニア', text: '技術的な質が非常に高く、実装がスムーズでした。サポートも丁寧で安心して使えます。' },
    { name: '佐藤 次郎', role: '代表取締役', text: 'コストパフォーマンスが抜群です。投資対効果を考えると最高の選択でした。' },
  ].map(
    (t) => `    <div class="card testimonial-card">
      <p class="testimonial-card__text">"${t.text}"</p>
      <div class="testimonial-card__author">
        <div class="testimonial-card__avatar"></div>
        <div>
          <strong>${t.name}</strong>
          <span class="text-muted">${t.role}</span>
        </div>
      </div>
    </div>`
  ).join('\n');

  return `<section class="testimonials section" id="testimonials">
  <div class="container">
    <div class="section-header text-center">
      <h2>お客様の声</h2>
      <p class="text-muted">多くのお客様にご満足いただいています</p>
    </div>
    <div class="grid grid-3">
${items}
    </div>
  </div>
</section>`;
}

function generatePricing() {
  const plans = [
    { name: 'スターター', price: '¥5,000', period: '/月', features: ['機能A', '機能B', '機能C', 'メールサポート'], cta: '無料で試す', highlight: false },
    { name: 'プロ', price: '¥15,000', period: '/月', features: ['すべてのスターター機能', '機能D', '機能E', '優先サポート', 'API連携'], cta: '今すぐ始める', highlight: true },
    { name: 'エンタープライズ', price: 'お問い合わせ', period: '', features: ['すべてのプロ機能', 'カスタム機能', '専任サポート', 'SLA保証'], cta: '相談する', highlight: false },
  ].map(
    (p) => `    <div class="card pricing-card ${p.highlight ? 'pricing-card--highlight' : ''}">
      ${p.highlight ? '<span class="pricing-card__badge">人気</span>' : ''}
      <h3>${p.name}</h3>
      <div class="pricing-card__price">${p.price}<span>${p.period}</span></div>
      <ul class="pricing-card__features">
        ${p.features.map((f) => `<li>✓ ${f}</li>`).join('\n        ')}
      </ul>
      <a href="#" class="btn ${p.highlight ? 'btn-primary' : 'btn-outline'}">${p.cta}</a>
    </div>`
  ).join('\n');

  return `<section class="pricing section" id="pricing">
  <div class="container">
    <div class="section-header text-center">
      <h2>料金プラン</h2>
      <p class="text-muted">あなたのニーズに合ったプランをお選びください</p>
    </div>
    <div class="grid grid-3">
${plans}
    </div>
  </div>
</section>`;
}

function generateCTA(section) {
  return `<section class="cta-section section">
  <div class="container">
    <div class="cta-section__inner text-center">
      <h2>${section.heading || '今すぐ始めましょう'}</h2>
      <p>${section.subheading || '無料トライアルで、すべての機能をお試しください。'}</p>
      <a href="#" class="btn btn-primary">${section.ctaText || '無料で試す'}</a>
    </div>
  </div>
</section>`;
}

function generateAbout(section, spec) {
  return `<section class="about section" id="about">
  <div class="container">
    <div class="about__inner">
      <div class="about__content">
        <h2>私たちについて</h2>
        <p>${spec.description || 'より良い未来を創るために、私たちは日々革新を続けています。お客様のビジネスの成長を全力でサポートします。'}</p>
        <a href="#" class="btn btn-primary">詳しく見る</a>
      </div>
      <div class="about__image">
        <div class="about__image-placeholder"></div>
      </div>
    </div>
  </div>
</section>`;
}

function generateServices() {
  const services = [
    { icon: '💡', title: 'コンサルティング', desc: '専門家による戦略立案と実行支援を提供します。' },
    { icon: '🛠', title: '開発・実装', desc: '最新技術を活用した高品質な開発を行います。' },
    { icon: '📈', title: 'グロース支援', desc: 'データ駆動のアプローチでビジネス成長を加速します。' },
  ].map(
    (s) => `    <div class="card service-card">
      <div class="service-card__icon">${s.icon}</div>
      <h3>${s.title}</h3>
      <p>${s.desc}</p>
    </div>`
  ).join('\n');

  return `<section class="services section" id="services">
  <div class="container">
    <div class="section-header text-center">
      <h2>サービス</h2>
    </div>
    <div class="grid grid-3">
${services}
    </div>
  </div>
</section>`;
}

function generateTeam() {
  const members = ['山田 一郎 / CEO', '伊藤 二郎 / CTO', '渡辺 三郎 / デザイナー', '小林 四郎 / エンジニア'].map(
    (m) => {
      const [name, role] = m.split(' / ');
      return `    <div class="card team-card text-center">
      <div class="team-card__avatar"></div>
      <h3>${name}</h3>
      <p class="text-muted">${role}</p>
    </div>`;
    }
  ).join('\n');

  return `<section class="team section" id="team">
  <div class="container">
    <div class="section-header text-center"><h2>チーム</h2></div>
    <div class="grid grid-4">
${members}
    </div>
  </div>
</section>`;
}

function generatePortfolioGrid() {
  const items = Array.from({ length: 6 }, (_, i) => `    <div class="portfolio-item">
      <div class="portfolio-item__image"></div>
      <div class="portfolio-item__overlay">
        <h3>プロジェクト ${i + 1}</h3>
        <p>Webデザイン / 開発</p>
      </div>
    </div>`).join('\n');

  return `<section class="portfolio section" id="works">
  <div class="container">
    <div class="section-header text-center"><h2>制作実績</h2></div>
    <div class="grid grid-3">
${items}
    </div>
  </div>
</section>`;
}

function generatePostGrid() {
  const posts = Array.from({ length: 3 }, (_, i) => `    <article class="card post-card">
      <div class="post-card__image"></div>
      <div class="post-card__body">
        <span class="post-card__category text-primary">カテゴリー</span>
        <h3>記事タイトル ${i + 1}</h3>
        <p class="text-muted">記事の概要テキストがここに入ります。</p>
        <a href="#" class="btn btn-outline">続きを読む</a>
      </div>
    </article>`).join('\n');

  return `<section class="blog section" id="blog">
  <div class="container">
    <div class="section-header text-center"><h2>最新記事</h2></div>
    <div class="grid grid-3">
${posts}
    </div>
  </div>
</section>`;
}

function generateProductGrid() {
  const products = Array.from({ length: 4 }, (_, i) => `    <div class="card product-card">
      <div class="product-card__image"></div>
      <div class="product-card__body">
        <h3>商品名 ${i + 1}</h3>
        <p class="text-muted">商品の説明文がここに入ります。</p>
        <div class="product-card__footer">
          <span class="product-card__price">¥${(i + 1) * 5000}</span>
          <button class="btn btn-primary">カートに追加</button>
        </div>
      </div>
    </div>`).join('\n');

  return `<section class="products section" id="products">
  <div class="container">
    <div class="section-header text-center"><h2>商品一覧</h2></div>
    <div class="grid grid-4">
${products}
    </div>
  </div>
</section>`;
}

function generateFAQ() {
  const faqs = [
    { q: 'サービスの開始方法は？', a: 'アカウントを作成してすぐに利用開始できます。' },
    { q: '料金はいくらですか？', a: 'プランによって異なります。料金ページをご確認ください。' },
    { q: 'サポートは受けられますか？', a: 'メール・チャット・電話での24時間サポートを提供しています。' },
    { q: 'キャンセルはできますか？', a: 'いつでもキャンセル可能です。違約金はありません。' },
  ].map(
    (f, i) => `    <details class="faq-item">
      <summary>${f.q}</summary>
      <p>${f.a}</p>
    </details>`
  ).join('\n');

  return `<section class="faq section" id="faq">
  <div class="container">
    <div class="section-header text-center"><h2>よくある質問</h2></div>
    <div class="faq__list">
${faqs}
    </div>
  </div>
</section>`;
}

function generateFooter(section, spec) {
  const navItems = section.navItems || spec.navigation || [];
  const links = navItems
    .map((n) => `<li><a href="${n.href || '#'}">${n.text}</a></li>`)
    .join('\n        ');

  return `<footer class="site-footer">
  <div class="container">
    <div class="footer__inner">
      <div class="footer__brand">
        <a href="/" class="footer__logo">${spec.title || 'Brand'}</a>
        <p>${spec.description || 'あなたのビジネスをサポートします。'}</p>
      </div>
      <nav class="footer__nav">
        <ul>
          ${links}
        </ul>
      </nav>
    </div>
    <div class="footer__bottom">
      <p>&copy; ${new Date().getFullYear()} ${spec.title || 'Brand'}. All rights reserved.</p>
    </div>
  </div>
</footer>`;
}

function generateGenericSection(section) {
  return `<section class="${section.type} section" id="${section.type}">
  <div class="container">
    <div class="section-header text-center">
      <h2>${section.name}</h2>
    </div>
    <!-- ${section.name} コンテンツ -->
  </div>
</section>`;
}

/**
 * デザイン仕様からセクション固有CSSを生成
 */
export function generateSectionCSS() {
  return `
/* Header */
.site-header {
  position: sticky;
  top: 0;
  z-index: 100;
  background: rgba(255,255,255,0.95);
  backdrop-filter: blur(8px);
  border-bottom: 1px solid var(--color-border);
  padding: 16px 0;
}

.nav {
  display: flex;
  align-items: center;
  gap: 32px;
}

.nav__logo {
  font-size: var(--text-xl);
  font-weight: 800;
  color: var(--color-primary);
  margin-right: auto;
}

.nav__links {
  display: flex;
  gap: 24px;
}

.nav__links a {
  font-size: var(--text-sm);
  font-weight: 500;
  color: var(--color-text-muted);
  transition: color var(--transition);
}

.nav__links a:hover {
  color: var(--color-primary);
}

.nav__toggle {
  display: none;
  flex-direction: column;
  gap: 5px;
  padding: 4px;
}

.nav__toggle span {
  display: block;
  width: 24px;
  height: 2px;
  background: var(--color-text);
  border-radius: var(--radius-full);
  transition: all var(--transition);
}

/* Hero */
.hero {
  background: linear-gradient(135deg, var(--color-primary) 0%, var(--color-secondary) 100%);
  color: #fff;
  padding: 120px 0;
  text-align: center;
}

.hero__heading {
  font-size: var(--text-4xl);
  font-weight: 800;
  line-height: 1.2;
  margin-bottom: 24px;
}

.hero__subheading {
  font-size: var(--text-xl);
  opacity: 0.9;
  max-width: 600px;
  margin: 0 auto 40px;
  line-height: 1.6;
}

.hero__cta {
  display: flex;
  gap: 16px;
  justify-content: center;
  flex-wrap: wrap;
}

.hero .btn-primary {
  background: #fff;
  color: var(--color-primary);
}

.hero .btn-outline {
  border-color: rgba(255,255,255,0.6);
  color: #fff;
}

.hero .btn-outline:hover {
  background: rgba(255,255,255,0.15);
  color: #fff;
}

/* Section header */
.section-header {
  margin-bottom: 56px;
}

.section-header h2 {
  font-size: var(--text-3xl);
  font-weight: 700;
  margin-bottom: 12px;
}

.section-header p {
  font-size: var(--text-lg);
  max-width: 560px;
  margin: 0 auto;
}

/* Features */
.feature-card__icon {
  font-size: 40px;
  margin-bottom: 16px;
}

.feature-card__title {
  font-size: var(--text-lg);
  font-weight: 600;
  margin-bottom: 8px;
}

/* Testimonials */
.testimonials {
  background: #f8f9fa;
}

.testimonial-card__text {
  font-size: var(--text-base);
  line-height: 1.7;
  color: var(--color-text-muted);
  margin-bottom: 24px;
}

.testimonial-card__author {
  display: flex;
  align-items: center;
  gap: 12px;
}

.testimonial-card__avatar {
  width: 48px;
  height: 48px;
  border-radius: var(--radius-full);
  background: var(--color-border);
  flex-shrink: 0;
}

/* Pricing */
.pricing-card {
  position: relative;
  text-align: center;
}

.pricing-card--highlight {
  border-color: var(--color-primary);
  box-shadow: var(--shadow-lg);
  transform: scale(1.04);
}

.pricing-card__badge {
  position: absolute;
  top: -12px;
  left: 50%;
  transform: translateX(-50%);
  background: var(--color-accent);
  color: #fff;
  font-size: var(--text-xs);
  font-weight: 700;
  padding: 4px 16px;
  border-radius: var(--radius-full);
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.pricing-card__price {
  font-size: var(--text-3xl);
  font-weight: 800;
  color: var(--color-primary);
  margin: 16px 0;
}

.pricing-card__price span {
  font-size: var(--text-base);
  font-weight: 400;
  color: var(--color-text-muted);
}

.pricing-card__features {
  text-align: left;
  margin: 24px 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
  font-size: var(--text-sm);
}

/* CTA */
.cta-section {
  background: linear-gradient(135deg, var(--color-primary), var(--color-accent));
  color: #fff;
}

.cta-section__inner h2 {
  font-size: var(--text-3xl);
  font-weight: 700;
  margin-bottom: 16px;
}

.cta-section__inner p {
  font-size: var(--text-lg);
  opacity: 0.9;
  margin-bottom: 40px;
}

.cta-section .btn-primary {
  background: #fff;
  color: var(--color-primary);
  font-size: var(--text-lg);
  padding: 16px 40px;
}

/* About */
.about__inner {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 80px;
  align-items: center;
}

.about__content h2 {
  font-size: var(--text-3xl);
  font-weight: 700;
  margin-bottom: 24px;
}

.about__content p {
  color: var(--color-text-muted);
  line-height: 1.8;
  margin-bottom: 32px;
}

.about__image-placeholder {
  width: 100%;
  height: 400px;
  background: linear-gradient(135deg, var(--color-primary), var(--color-secondary));
  border-radius: var(--radius-lg);
  opacity: 0.15;
}

/* Team */
.team-card__avatar {
  width: 80px;
  height: 80px;
  border-radius: var(--radius-full);
  background: var(--color-border);
  margin: 0 auto 16px;
}

/* Portfolio */
.portfolio-item {
  position: relative;
  overflow: hidden;
  border-radius: var(--radius-lg);
  aspect-ratio: 4/3;
  background: var(--color-border);
}

.portfolio-item__image {
  width: 100%;
  height: 100%;
  background: linear-gradient(135deg, var(--color-primary), var(--color-accent));
  opacity: 0.3;
}

.portfolio-item__overlay {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  padding: 24px;
  background: linear-gradient(to top, rgba(0,0,0,0.7), transparent);
  color: #fff;
  opacity: 0;
  transition: opacity var(--transition);
}

.portfolio-item:hover .portfolio-item__overlay {
  opacity: 1;
}

/* Post card */
.post-card__image {
  height: 200px;
  background: var(--color-border);
  border-radius: var(--radius-md) var(--radius-md) 0 0;
  margin: -32px -32px 24px;
}

.post-card__category {
  font-size: var(--text-xs);
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.1em;
  display: block;
  margin-bottom: 8px;
}

/* Product card */
.product-card__image {
  height: 220px;
  background: var(--color-border);
  border-radius: var(--radius-md) var(--radius-md) 0 0;
  margin: -32px -32px 24px;
}

.product-card__footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 16px;
}

.product-card__price {
  font-size: var(--text-xl);
  font-weight: 700;
  color: var(--color-primary);
}

/* FAQ */
.faq__list {
  max-width: 760px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.faq-item {
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  overflow: hidden;
}

.faq-item summary {
  padding: 20px 24px;
  font-weight: 600;
  cursor: pointer;
  list-style: none;
  display: flex;
  justify-content: space-between;
  align-items: center;
  transition: background var(--transition);
}

.faq-item summary:hover {
  background: #f8f9fa;
}

.faq-item summary::after {
  content: '+';
  font-size: var(--text-xl);
  color: var(--color-primary);
}

.faq-item[open] summary::after {
  content: '−';
}

.faq-item p {
  padding: 0 24px 20px;
  color: var(--color-text-muted);
  line-height: 1.7;
}

/* Footer */
.site-footer {
  background: var(--color-primary);
  color: rgba(255,255,255,0.85);
  padding: 64px 0 32px;
}

.footer__inner {
  display: grid;
  grid-template-columns: 2fr 1fr;
  gap: 80px;
  margin-bottom: 48px;
}

.footer__logo {
  font-size: var(--text-xl);
  font-weight: 800;
  color: #fff;
  display: block;
  margin-bottom: 12px;
}

.footer__brand p {
  font-size: var(--text-sm);
  opacity: 0.7;
  line-height: 1.6;
}

.footer__nav ul {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.footer__nav a {
  font-size: var(--text-sm);
  opacity: 0.7;
  transition: opacity var(--transition);
}

.footer__nav a:hover {
  opacity: 1;
}

.footer__bottom {
  border-top: 1px solid rgba(255,255,255,0.15);
  padding-top: 24px;
  text-align: center;
  font-size: var(--text-sm);
  opacity: 0.6;
}

/* Responsive */
@media (max-width: 768px) {
  .nav__links, .nav .btn {
    display: none;
  }

  .nav__toggle {
    display: flex;
  }

  .hero {
    padding: 80px 0;
  }

  .hero__heading {
    font-size: var(--text-2xl);
  }

  .about__inner, .footer__inner {
    grid-template-columns: 1fr;
    gap: 40px;
  }

  .pricing-card--highlight {
    transform: none;
  }
}`;
}

/**
 * 完全なHTMLファイルを生成
 * @param {object} designSpec - デザイン仕様
 * @returns {string} - 完全なHTMLファイル文字列
 */
export function generateFullHTML(designSpec) {
  const sectionsHTML = designSpec.sections
    .map((section) => generateSectionHTML(section, designSpec))
    .join('\n\n');

  const cssVars = generateCSSVariables(designSpec);
  const baseCSS = generateBaseCSS();
  const sectionCSS = generateSectionCSS();

  return `<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${designSpec.title}</title>
  <meta name="description" content="${designSpec.description}">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
  <style>
${cssVars}
${baseCSS}
${sectionCSS}
  </style>
</head>
<body>

${sectionsHTML}

<script>
  // モバイルメニュー
  const toggle = document.querySelector('.nav__toggle');
  const links = document.querySelector('.nav__links');
  if (toggle && links) {
    toggle.addEventListener('click', () => {
      links.style.display = links.style.display === 'flex' ? 'none' : 'flex';
      links.style.flexDirection = 'column';
      links.style.position = 'absolute';
      links.style.top = '100%';
      links.style.left = '0';
      links.style.right = '0';
      links.style.background = '#fff';
      links.style.padding = '16px 24px';
      links.style.borderBottom = '1px solid var(--color-border)';
    });
  }

  // スクロールアニメーション
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.style.opacity = '1';
        entry.target.style.transform = 'translateY(0)';
      }
    });
  }, { threshold: 0.1 });

  document.querySelectorAll('.card, .hero__content').forEach((el) => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(20px)';
    el.style.transition = 'opacity 0.5s ease, transform 0.5s ease';
    observer.observe(el);
  });
</script>
</body>
</html>`;
}
