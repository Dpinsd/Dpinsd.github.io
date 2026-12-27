import {
  escapeHtml,
  formatDateCN,
  formatMonthDay,
  formatMonthDayDot,
  parseDateParts,
} from './utils.mjs';

const NAV = [
  { key: 'home', label: '首页', href: 'index.html' },
  { key: 'archive', label: '归档', href: 'archive.html' },
  { key: 'tags', label: '标签', href: 'tags.html' },
  { key: 'about', label: '关于', href: 'about.html' },
];

const ICONS = {
  search: {
    body: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4.2-4.2"/>',
  },
  sun: {
    body: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.42 1.42M17.65 17.65l1.42 1.42M2 12h2M20 12h2M4.93 19.07l1.42-1.42M17.65 6.35l1.42-1.42"/>',
  },
  moon: {
    body: '<path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5 8.5 8.5 0 1 0 20.5 14.2Z"/>',
  },
  menu: {
    body: '<path d="M4 7h16M4 12h16M4 17h10"/>',
  },
  arrow: {
    body: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  },
  arrowUp: {
    body: '<path d="M12 19V5M5 12l7-7 7 7"/>',
  },
  link: {
    body: '<path d="M10 13a5 5 0 0 0 7.07 0l2-2A5 5 0 0 0 12 4l-1 1"/><path d="M14 11a5 5 0 0 0-7.07 0l-2 2A5 5 0 0 0 12 20l1-1"/>',
  },
  mail: {
    body: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  },
  rss: {
    body: '<path d="M5 11a8 8 0 0 1 8 8M5 5a14 14 0 0 1 14 14"/><circle cx="5" cy="19" r="1.5" fill="currentColor" stroke="none"/>',
  },
  github: {
    fill: true,
    body: '<path d="M12 .8C5.7.8.6 5.9.6 12.2c0 5 3.2 9.3 7.7 10.8.6.1.8-.2.8-.5v-2c-3.1.7-3.8-1.3-3.8-1.3-.5-1.3-1.2-1.7-1.2-1.7-1-.7.1-.7.1-.7 1.1.1 1.7 1.1 1.7 1.1 1 1.7 2.6 1.2 3.2.9.1-.7.4-1.2.7-1.5-2.5-.3-5.1-1.2-5.1-5.5 0-1.2.4-2.2 1.1-3-.1-.3-.5-1.4.1-2.9 0 0 1-.3 3.1 1.2a10.8 10.8 0 0 1 5.6 0c2.1-1.5 3.1-1.2 3.1-1.2.6 1.5.2 2.6.1 2.9.7.8 1.1 1.8 1.1 3 0 4.3-2.6 5.2-5.1 5.5.4.3.8 1 .8 2.1v3.1c0 .3.2.6.8.5a11.4 11.4 0 0 0 7.7-10.8C23.4 5.9 18.3.8 12 .8Z"/>',
  },
};

export function icon(name, className = '') {
  const def = ICONS[name];
  if (!def) return '';
  const attrs = def.fill
    ? 'fill="currentColor" stroke="none"'
    : 'fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"';
  return `<svg class="icon${className ? ` ${className}` : ''}" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false" ${attrs}>${def.body}</svg>`;
}

function firstChar(value, fallback = '拾') {
  return Array.from(String(value || fallback).trim())[0] || fallback;
}

function brand(site, root) {
  return `<a class="brand" href="${root}index.html">
    <span class="brand-seal" aria-hidden="true">${escapeHtml(firstChar(site.name))}</span>
    <span class="brand-text">
      <strong>${escapeHtml(site.name)}</strong>
      <small>${escapeHtml(site.nameEn || 'JOURNAL')}</small>
    </span>
    <span class="sr-only">首页</span>
  </a>`;
}

function socialLinks(site, root) {
  const links = [];
  if (site.github) {
    links.push({ href: site.github, label: 'GitHub', iconName: 'github', external: true });
  }
  if (site.email) {
    links.push({ href: `mailto:${site.email}`, label: '邮箱', iconName: 'mail', external: false });
  }
  links.push({ href: `${root}feed.xml`, label: 'RSS 订阅', iconName: 'rss', external: false });
  return links
    .map(
      (link) =>
        `<a class="social-link" href="${escapeHtml(link.href)}" aria-label="${escapeHtml(link.label)}" title="${escapeHtml(link.label)}"${
          link.external ? ' target="_blank" rel="noopener noreferrer"' : ''
        }>${icon(link.iconName)}</a>`,
    )
    .join('');
}

function footer(site, root, recentPosts) {
  const year = new Date().getFullYear();
  const recent = recentPosts
    .map(
      (post) =>
        `<li><a href="${root}posts/${post.slug}.html">${escapeHtml(post.title)}</a></li>`,
    )
    .join('');
  const navLinks = NAV.map(
    (item) => `<li><a href="${root}${item.href}">${item.label}</a></li>`,
  ).join('');

  return `<footer class="site-footer">
  <div class="container">
    <div class="footer-top">
      <div class="footer-brand">
        ${brand(site, root)}
        <p class="footer-tagline">${escapeHtml(site.description)}</p>
        <div class="footer-socials">${socialLinks(site, root)}</div>
      </div>
      <div class="footer-col">
        <h3>浏览</h3>
        <ul>${navLinks}</ul>
      </div>
      <div class="footer-col footer-col--recent">
        <h3>最近更新</h3>
        <ul class="footer-posts">${recent}</ul>
      </div>
    </div>
    <div class="footer-bottom">
      <p>© ${year} ${escapeHtml(site.name)} · ${escapeHtml(site.tagline)}</p>
      <p>用 Markdown 写作 · 在 GitHub Pages 生长</p>
    </div>
  </div>
</footer>`;
}

function searchDialog() {
  return `<dialog class="search-dialog" id="searchDialog" aria-labelledby="searchTitle">
  <div class="search-panel">
    <h2 class="sr-only" id="searchTitle">搜索文章</h2>
    <div class="search-bar" role="search">
      ${icon('search')}
      <input id="searchInput" type="search" placeholder="搜索标题、标签或关键词…" aria-label="搜索文章" autocomplete="off" spellcheck="false" enterkeyhint="search">
      <button class="search-close" id="searchClose" type="button" aria-label="关闭搜索">关闭</button>
    </div>
    <div class="search-body">
      <p class="search-hint" id="searchHint">输入关键词开始搜索，或试试这些标签：</p>
      <div class="search-suggestions" id="searchSuggestions"></div>
      <div class="search-results" id="searchResults" aria-live="polite"></div>
    </div>
  </div>
</dialog>`;
}

function jsonLdScript(jsonLd) {
  if (!jsonLd) return '';
  return `<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>`;
}

export function layout({
  site,
  root = '',
  pageTitle,
  description,
  canonicalPath = '',
  ogImage = '',
  ogType = 'website',
  active = '',
  bodyClass = '',
  content = '',
  recentPosts = [],
  jsonLd = null,
  readingProgress = false,
}) {
  const title = escapeHtml(pageTitle);
  const desc = escapeHtml(description || site.description);
  const canonical = site.url ? `${site.url}/${canonicalPath}` : '';
  const resolvedOgImage = ogImage || site.ogImage || 'assets/images/hero.svg';
  const imageHref = /^https?:\/\//.test(resolvedOgImage)
    ? resolvedOgImage
    : `${site.url}/${String(resolvedOgImage).replace(/^\/+/, '')}`;
  const navHtml = NAV.map(
    (item) =>
      `<a href="${root}${item.href}"${item.key === active ? ' aria-current="page"' : ''}>${item.label}</a>`,
  ).join('');

  return `<!doctype html>
<html lang="zh-CN" data-root="${root}" data-theme="light">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title}</title>
  <meta name="description" content="${desc}">
  <meta name="author" content="${escapeHtml(site.author)}">
  <meta name="robots" content="index, follow">
  <meta name="theme-color" content="#f4efe5">
  <script>
    (function () {
      var root = document.documentElement;
      root.classList.add('js');
      try {
        var saved = localStorage.getItem('sg-theme');
        var theme = saved || (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
        root.dataset.theme = theme;
      } catch (error) {}
    })();
  </script>
  <link rel="icon" href="${root}assets/images/favicon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="${root}assets/css/style.css">
  <link rel="alternate" type="application/rss+xml" title="${escapeHtml(site.name)}" href="${root}feed.xml">
  ${canonical ? `<link rel="canonical" href="${escapeHtml(canonical)}">` : ''}
  <meta property="og:type" content="${ogType}">
  <meta property="og:site_name" content="${escapeHtml(site.name)}">
  <meta property="og:locale" content="zh_CN">
  <meta property="og:title" content="${title}">
  <meta property="og:description" content="${desc}">
  <meta property="og:url" content="${escapeHtml(canonical || `${site.url}/`)}">
  <meta property="og:image" content="${escapeHtml(imageHref)}">
  <meta property="og:image:alt" content="${title}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${title}">
  <meta name="twitter:description" content="${desc}">
  <meta name="twitter:image" content="${escapeHtml(imageHref)}">
  <meta name="twitter:image:alt" content="${title}">
  ${jsonLdScript(jsonLd)}
</head>
<body class="${escapeHtml(bodyClass)}">
  <a class="skip-link" href="#main">跳到正文</a>
  ${readingProgress ? '<div class="reading-progress" aria-hidden="true"><span id="readingBar"></span></div>' : ''}
  <header class="site-header" id="siteHeader">
    <div class="container header-inner">
      ${brand(site, root)}
      <nav class="site-nav" id="siteNav" aria-label="主导航">${navHtml}</nav>
      <div class="header-actions">
        <button class="search-trigger" id="searchOpen" type="button" aria-label="搜索文章" aria-haspopup="dialog">
          ${icon('search')}<span>搜索</span><kbd>/</kbd>
        </button>
        <button class="icon-btn theme-toggle" id="themeToggle" type="button" aria-label="切换显示模式" title="切换深浅色模式">
          ${icon('moon', 'icon-moon')}${icon('sun', 'icon-sun')}
        </button>
        <button class="icon-btn nav-toggle" id="navToggle" type="button" aria-label="打开导航菜单" aria-controls="siteNav" aria-expanded="false">
          ${icon('menu')}
        </button>
      </div>
    </div>
  </header>
  <main id="main">
    ${content}
  </main>
  ${footer(site, root, recentPosts)}
  <button class="to-top" id="toTop" type="button" aria-label="回到顶部" title="回到顶部">${icon('arrowUp')}</button>
  ${searchDialog()}
  <div class="toast" id="toast" role="status" aria-live="polite"></div>
  <script src="${root}assets/js/search-index.js" defer></script>
  <script src="${root}assets/js/main.js" defer></script>
</body>
</html>
`;
}

function categoryPill(post) {
  return `<span class="pill pill--${post.tone}">${escapeHtml(post.category)}</span>`;
}

function tagChips(tags, root, limit = Infinity) {
  return tags
    .slice(0, limit)
    .map(
      (tag) =>
        `<a class="tag-chip" href="${root}tags.html#tag-${tag.index}">${escapeHtml(tag.name)}</a>`,
    )
    .join('');
}

function postCard(post, root, { delay = 0 } = {}) {
  const url = `${root}posts/${post.slug}.html`;
  return `<article class="post-card" data-reveal style="--reveal-delay:${delay}ms">
  <a class="card-cover" href="${url}" tabindex="-1" aria-hidden="true">
    <img src="${root}${post.cover}" alt="" width="1200" height="760" loading="lazy" decoding="async">
  </a>
  <div class="card-body">
    <div class="card-meta">
      ${categoryPill(post)}
      <time datetime="${post.date}">${formatMonthDay(post.date)}</time>
      <span aria-hidden="true">·</span>
      <span>${post.readingTime} 分钟</span>
    </div>
    <h3 class="card-title"><a href="${url}">${escapeHtml(post.title)}</a></h3>
    <p class="card-excerpt">${escapeHtml(post.excerpt)}</p>
    <div class="card-footer">
      <div class="card-tags">${tagChips(post.tags, root, 2)}</div>
      <span class="card-arrow" aria-hidden="true">${icon('arrow')}</span>
    </div>
  </div>
</article>`;
}

function featuredCard(post, root) {
  const url = `${root}posts/${post.slug}.html`;
  return `<article class="featured-card" data-reveal>
  <a class="featured-media" href="${url}" tabindex="-1" aria-hidden="true">
    <img src="${root}${post.cover}" alt="" width="1200" height="760" loading="eager" decoding="async">
    <span class="featured-badge">Editor's Pick</span>
  </a>
  <div class="featured-body">
    <div class="post-meta-row">
      ${categoryPill(post)}
      <time datetime="${post.date}">${formatDateCN(post.date)}</time>
      <span aria-hidden="true">·</span>
      <span>约 ${post.readingTime} 分钟</span>
    </div>
    <h3 class="featured-title"><a href="${url}">${escapeHtml(post.title)}</a></h3>
    <p class="featured-excerpt">${escapeHtml(post.excerpt)}</p>
    <div class="featured-tags">${tagChips(post.tags, root)}</div>
    <div class="featured-footer">
      <a class="read-more" href="${url}"><span>阅读全文</span><span class="read-arrow" aria-hidden="true">${icon('arrow')}</span></a>
      <span class="featured-index" aria-hidden="true">01 / ${escapeHtml(post.category)}</span>
    </div>
  </div>
</article>`;
}

export function homePage({ site, posts, featured, latest, tags, topTags, categories }) {
  const heroLines = (site.heroTitle || [site.tagline])
    .filter(Boolean)
    .map(
      (line, index, lines) =>
        `<span class="hero-line${index === lines.length - 1 ? ' hero-accent' : ''}">${escapeHtml(line)}</span>`,
    )
    .join('');

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: site.name,
    alternateName: site.nameEn,
    url: `${site.url}/`,
    description: site.description,
    inLanguage: 'zh-CN',
    author: { '@type': 'Person', name: site.author },
  };

  const topics = topTags.length
    ? `<section class="section topics-section" aria-labelledby="topics-title">
  <div class="container">
    <div class="topics-panel" data-reveal>
      <div class="topics-copy">
        <p class="section-kicker">Topics</p>
        <h2 id="topics-title">从你感兴趣的话题开始。</h2>
        <p>主题不必很大，足够具体就好。挑一个关键词，看看我在这些方向上留下过什么。</p>
        <a class="btn btn-light" href="tags.html">浏览全部标签 ${icon('arrow')}</a>
      </div>
      <ul class="topics-list">
        ${topTags
          .map(
            (tag) =>
              `<li><a href="tags.html#tag-${tag.index}"><span class="topic-hash">#</span><span class="topic-name">${escapeHtml(tag.name)}</span><span class="topic-count">${tag.count} 篇</span>${icon('arrow')}</a></li>`,
          )
          .join('')}
      </ul>
    </div>
  </div>
</section>`
    : '';

  const content = `<section class="hero" aria-labelledby="hero-title">
  <div class="container hero-grid">
    <div class="hero-copy">
      <p class="eyebrow"><span>Vol. 01</span><span class="eyebrow-dot" aria-hidden="true"></span><span>${escapeHtml(site.heroNote)}</span></p>
      <h1 id="hero-title">${heroLines}</h1>
      <p class="hero-lead">${escapeHtml(site.heroLead)}</p>
      <div class="hero-actions">
        <a class="btn btn-primary" href="#latest">开始阅读 ${icon('arrow')}</a>
        <a class="btn btn-ghost" href="about.html">关于这个博客</a>
      </div>
      <dl class="hero-stats">
        <div><dt>${String(posts.length).padStart(2, '0')}</dt><dd>篇文章</dd></div>
        <div><dt>${String(categories.length).padStart(2, '0')}</dt><dd>个主题</dd></div>
        <div><dt>${String(tags.length).padStart(2, '0')}</dt><dd>枚标签</dd></div>
      </dl>
    </div>
    <div class="hero-art">
      <div class="hero-art-back" aria-hidden="true"></div>
      <figure class="hero-art-frame">
        <img src="assets/images/hero.svg" alt="" width="900" height="1080" fetchpriority="high" decoding="async">
        <figcaption class="hero-art-caption"><span>Cover Story</span>把日常，过成素材</figcaption>
      </figure>
      <div class="art-stamp" aria-hidden="true">保持好奇<small>STAY CURIOUS</small></div>
      <div class="art-tag" aria-hidden="true">VOL. 01<span>SINCE ${escapeHtml(site.since || 2026)}</span></div>
    </div>
  </div>
</section>

<section class="section featured-section" id="featured" aria-labelledby="featured-title">
  <div class="container">
    <div class="section-head">
      <div>
        <p class="section-kicker">Editor's Pick</p>
        <h2 class="section-title" id="featured-title">本期推荐</h2>
      </div>
      <a class="text-link" href="archive.html">全部文章 ${icon('arrow')}</a>
    </div>
    ${featuredCard(featured, '')}
  </div>
</section>

<section class="section latest-section" id="latest" aria-labelledby="latest-title">
  <div class="container">
    <div class="section-head">
      <div>
        <p class="section-kicker">Latest Notes</p>
        <h2 class="section-title" id="latest-title">最近更新</h2>
      </div>
      <a class="text-link" href="archive.html">按时间归档 ${icon('arrow')}</a>
    </div>
    ${
      latest.length
        ? `<div class="post-grid">${latest.map((post, index) => postCard(post, '', { delay: Math.min(index, 5) * 70 })).join('')}</div>`
        : '<p class="empty-state">新文章正在路上。</p>'
    }
  </div>
</section>

${topics}`;

  return layout({
    site,
    root: '',
    pageTitle: `${site.name} · ${site.tagline}`,
    description: site.description,
    canonicalPath: '',
    ogImage: site.ogImage || 'assets/images/hero.svg',
    ogType: 'website',
    active: 'home',
    bodyClass: 'page-home',
    content,
    recentPosts: posts.slice(0, 3),
    jsonLd,
  });
}

export function postPage({ site, post, prev, next, recentPosts }) {
  const root = '../';
  const tocItems = post.toc
    .map(
      (item) =>
        `<li><a class="toc-link${item.depth === 3 ? ' toc-link--sub' : ''}" href="#${item.id}">${escapeHtml(item.text)}</a></li>`,
    )
    .join('');

  const toc = post.toc.length
    ? `<nav class="toc" aria-label="文章目录">
        <p class="toc-title">目录</p>
        <ol class="toc-list">${tocItems}</ol>
      </nav>`
    : '';
  const mobileToc = post.toc.length
    ? `<details class="toc-mobile">
        <summary>本文目录</summary>
        ${toc}
      </details>`
    : '';

  const navItems = [];
  if (prev) navItems.push({ post: prev, direction: 'prev', label: '上一篇' });
  if (next) navItems.push({ post: next, direction: 'next', label: '下一篇' });

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.excerpt,
    datePublished: post.date,
    dateModified: post.date,
    inLanguage: 'zh-CN',
    author: { '@type': 'Person', name: site.author },
    publisher: { '@type': 'Organization', name: site.name },
    mainEntityOfPage: `${site.url}/posts/${post.slug}.html`,
    image: `${site.url}/${post.jsonLdImage || post.ogImage || post.cover}`,
    keywords: post.tags.map((tag) => tag.name).join(','),
  };

  const content = `<article class="post">
  <header class="post-header container">
    <nav class="breadcrumb" aria-label="面包屑导航">
      <a href="../index.html">首页</a>
      <span aria-hidden="true">/</span>
      <a href="../archive.html">归档</a>
      <span aria-hidden="true">/</span>
      <span aria-current="page">${escapeHtml(post.category)}</span>
    </nav>
    <div class="post-kicker">
      ${categoryPill(post)}
      <time datetime="${post.date}">${formatDateCN(post.date)}</time>
    </div>
    <h1>${escapeHtml(post.title)}</h1>
    <p class="post-deck">${escapeHtml(post.excerpt)}</p>
    <div class="post-meta">
      <div class="post-author-mini">
        <span class="mini-seal" aria-hidden="true">${escapeHtml(firstChar(site.author))}</span>
        <span class="post-author-text"><strong>${escapeHtml(site.author)}</strong><small>作者</small></span>
      </div>
      <span class="meta-dot" aria-hidden="true"></span>
      <span>约 ${post.readingTime} 分钟阅读</span>
      <button class="copy-link-btn" type="button" data-copy-link>
        ${icon('link')}<span class="copy-label">复制链接</span>
      </button>
    </div>
  </header>

  <div class="post-cover container">
    <img src="${root}${post.cover}" alt="${escapeHtml(post.title)} 的封面" width="1200" height="760" fetchpriority="high" decoding="async">
  </div>

  <div class="post-layout container${post.toc.length ? '' : ' post-layout--no-toc'}">
    <aside class="post-aside" aria-label="文章侧栏">
      ${toc}
    </aside>
    <div class="post-main">
      ${mobileToc}
      <div class="prose" id="article-content">${post.html}</div>
      <p class="post-endnote">谢谢你读到这里。</p>
      <div class="post-end">
        <span class="post-end-label">标签</span>
        ${tagChips(post.tags, root)}
      </div>
    </div>
  </div>
</article>

<section class="post-footer" aria-label="文章结尾">
  <div class="container narrow">
    <div class="author-card">
      <div class="author-avatar" aria-hidden="true">${escapeHtml(firstChar(site.author))}</div>
      <div class="author-body">
        <p class="author-card-label">Written by</p>
        <h2>${escapeHtml(site.author)}</h2>
        <p>${escapeHtml(site.authorBio)}</p>
      </div>
      <a class="author-link text-link" href="../about.html">关于我 ${icon('arrow')}</a>
    </div>
    ${
      navItems.length
        ? `<nav class="post-nav" aria-label="相邻文章">
      ${navItems
        .map(
          ({ post: item, direction, label }) =>
            `<a class="post-nav-item post-nav-item--${direction}" href="${item.slug}.html"><span class="post-nav-label">${direction === 'prev' ? `${icon('arrow')} ${label}` : `${label} ${icon('arrow')}`}</span><span class="post-nav-title">${escapeHtml(item.title)}</span></a>`,
        )
        .join('')}
    </nav>`
        : ''
    }
  </div>
</section>`;

  return layout({
    site,
    root,
    pageTitle: `${post.title} · ${site.name}`,
    description: post.excerpt,
    canonicalPath: `posts/${post.slug}.html`,
    ogImage: post.ogImage || post.cover,
    ogType: 'article',
    active: '',
    bodyClass: 'page-post',
    content,
    recentPosts,
    jsonLd,
    readingProgress: true,
  });
}

export function archivePage({ site, posts, recentPosts }) {
  const groups = [];
  for (const post of posts) {
    const parts = parseDateParts(post.date);
    const year = parts ? parts.year : '未知';
    let group = groups.find((item) => item.year === year);
    if (!group) {
      group = { year, posts: [] };
      groups.push(group);
    }
    group.posts.push(post);
  }

  const content = `<section class="page-hero" aria-labelledby="archive-title">
  <div class="container">
    <p class="eyebrow">Archive</p>
    <h1 id="archive-title">时间会把它们排好。</h1>
    <p class="page-lead">从最新到最早，这里收着这个博客全部的文章。按年份排列，像翻阅一本慢慢变厚的本子。</p>
    <div class="page-meta">
      <span>共 ${posts.length} 篇文章</span>
      <span>${groups.length} 个年份</span>
    </div>
  </div>
</section>

<section class="section">
  <div class="container">
    <div class="archive">
      ${groups
        .map(
          (group) => `<section class="archive-year" aria-labelledby="year-${group.year}">
        <div class="year-head">
          <h2 id="year-${group.year}">${group.year}</h2>
          <span>${group.posts.length} 篇</span>
        </div>
        <ol class="archive-list">
          ${group.posts
            .map(
              (post, index) => `<li class="archive-item" data-reveal style="--reveal-delay:${Math.min(index, 6) * 40}ms">
            <a class="archive-link" href="posts/${post.slug}.html">
              <time class="archive-date" datetime="${post.date}"><span class="archive-day">${Number(post.date.slice(8, 10))}</span><span class="archive-month">${Number(post.date.slice(5, 7))}月</span></time>
              <div class="archive-info">
                <h3>${escapeHtml(post.title)}</h3>
                <span class="archive-excerpt">${escapeHtml(post.excerpt)}</span>
              </div>
              ${categoryPill(post)}
              <span class="archive-arrow" aria-hidden="true">${icon('arrow')}</span>
            </a>
          </li>`,
            )
            .join('')}
        </ol>
      </section>`,
        )
        .join('')}
    </div>
  </div>
</section>`;

  return layout({
    site,
    root: '',
    pageTitle: `归档 · ${site.name}`,
    description: `${site.name}的全部文章归档，按年份整理。`,
    canonicalPath: 'archive.html',
    active: 'archive',
    bodyClass: 'page-archive',
    content,
    recentPosts,
  });
}

export function tagsPage({ site, tags, recentPosts }) {
  const cloud = tags
    .map(
      (tag) =>
        `<a class="tag-cloud-item" href="#tag-${tag.index}"><span aria-hidden="true">#</span>${escapeHtml(tag.name)}<em>${tag.count}</em></a>`,
    )
    .join('');

  const blocks = tags
    .map(
      (tag) => `<section class="tag-block" id="tag-${tag.index}" aria-labelledby="tag-title-${tag.index}">
      <div class="tag-block-head">
        <h2 id="tag-title-${tag.index}"><span aria-hidden="true">#</span>${escapeHtml(tag.name)}</h2>
        <span>${tag.count} 篇文章</span>
      </div>
      <ul class="tag-posts">
        ${tag.posts
          .map(
            (post) => `<li class="tag-post">
          <a href="posts/${post.slug}.html">
            <time datetime="${post.date}">${formatMonthDayDot(post.date)}</time>
            <h3>${escapeHtml(post.title)}</h3>
            <span class="tag-post-cat">${escapeHtml(post.category)}</span>
            ${icon('arrow')}
          </a>
        </li>`,
          )
          .join('')}
      </ul>
    </section>`,
    )
    .join('');

  const content = `<section class="page-hero" aria-labelledby="tags-title">
  <div class="container">
    <p class="eyebrow">Tags</p>
    <h1 id="tags-title">沿着标签，找到同类。</h1>
    <p class="page-lead">把散落在不同时间里的文字，按关键词重新排列。也许某一个标签，正好是你最近在想的事。</p>
    <div class="page-meta"><span>共 ${tags.length} 个标签</span></div>
    <nav class="tag-cloud" aria-label="全部标签">${cloud}</nav>
  </div>
</section>

<section class="section">
  <div class="container">
    <div class="tags-index">
      ${blocks}
    </div>
  </div>
</section>`;

  return layout({
    site,
    root: '',
    pageTitle: `标签 · ${site.name}`,
    description: `${site.name}的全部文章标签与对应文章。`,
    canonicalPath: 'tags.html',
    active: 'tags',
    bodyClass: 'page-tags',
    content,
    recentPosts,
  });
}

export function aboutPage({ site, page, html, recentPosts }) {
  const content = `<section class="page-hero" aria-labelledby="about-title">
  <div class="container">
    <p class="eyebrow">${escapeHtml(page.eyebrow || 'About')}</p>
    <h1 id="about-title">${escapeHtml(page.heading || page.title)}</h1>
    <p class="page-lead">${escapeHtml(page.description || '')}</p>
  </div>
</section>

<section class="section">
  <div class="container narrow">
    <div class="about-layout">
      <div class="about-card">
        <div class="about-avatar" aria-hidden="true">${escapeHtml(firstChar(site.author))}</div>
        <div class="about-card-body">
          <p class="about-card-label">About the author</p>
          <h2>${escapeHtml(site.author)}</h2>
          <p>${escapeHtml(site.authorBio)}</p>
        </div>
      </div>
      <div class="prose about-body">${html}</div>
    </div>
  </div>
</section>`;

  return layout({
    site,
    root: '',
    pageTitle: `${page.title || '关于'} · ${site.name}`,
    description: page.description || `关于 ${site.name} 和它的作者。`,
    canonicalPath: 'about.html',
    active: 'about',
    bodyClass: 'page-about',
    content,
    recentPosts,
  });
}

export function notFoundPage({ site, basePath = '' }) {
  const year = new Date().getFullYear();
  const home = `${basePath}/`;
  return `<!doctype html>
<html lang="zh-CN" data-theme="light">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>页面走丢了 · ${escapeHtml(site.name)}</title>
  <meta name="robots" content="noindex">
  <meta name="theme-color" content="#f4efe5">
  <script>
    (function () {
      try {
        var saved = localStorage.getItem('sg-theme');
        if (saved === 'dark' || saved === 'light') {
          document.documentElement.dataset.theme = saved;
        } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
          document.documentElement.dataset.theme = 'dark';
        }
      } catch (error) {}
    })();
  </script>
  <link rel="icon" href="${basePath}/assets/images/favicon.svg" type="image/svg+xml">
  <style>
    :root {
      color-scheme: light;
      --bg: #f4efe5;
      --ink: #211d18;
      --ink-soft: #554c40;
      --muted: #766d60;
      --accent: #b4462b;
      --accent-soft: #f0dbd0;
      --line: #d9cebd;
      --surface: #fffdf8;
      --serif: "Noto Serif SC", "Source Han Serif SC", "Songti SC", "STSong", "SimSun", Georgia, serif;
      --sans: "Noto Sans SC", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
    }
    * { box-sizing: border-box; }
    html, body { margin: 0; min-height: 100%; }
    body {
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 32px 20px;
      background:
        radial-gradient(circle at 78% 18%, rgba(180, 70, 43, 0.14), transparent 34%),
        radial-gradient(circle at 12% 88%, rgba(82, 99, 74, 0.12), transparent 30%),
        var(--bg);
      color: var(--ink);
      font-family: var(--sans);
      line-height: 1.8;
      -webkit-font-smoothing: antialiased;
    }
    .wrap { width: min(760px, 100%); text-align: center; position: relative; }
    .seal {
      display: inline-grid;
      place-items: center;
      width: 52px;
      height: 52px;
      margin-bottom: 26px;
      border-radius: 14px 14px 14px 4px;
      background: var(--accent);
      color: #fff8ed;
      font-family: var(--serif);
      font-size: 1.7rem;
      font-weight: 700;
      text-decoration: none;
      box-shadow: inset 0 0 0 2px rgba(255, 255, 255, 0.16);
    }
    .code {
      margin: 0;
      font-family: var(--serif);
      font-size: clamp(6rem, 22vw, 11rem);
      font-weight: 700;
      line-height: 0.95;
      letter-spacing: -0.06em;
      color: var(--accent);
      opacity: 0.95;
    }
    .code::after {
      content: "";
      display: block;
      width: 72px;
      height: 4px;
      margin: 24px auto 0;
      border-radius: 99px;
      background: var(--ink);
    }
    h1 {
      margin: 28px 0 14px;
      font-family: var(--serif);
      font-size: clamp(1.9rem, 4vw, 2.8rem);
      line-height: 1.35;
      letter-spacing: 0.01em;
    }
    .lead {
      max-width: 34rem;
      margin: 0 auto;
      color: var(--ink-soft);
      font-size: 0.98rem;
      text-wrap: balance;
    }
    .actions {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 12px;
      margin-top: 34px;
    }
    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding: 12px 24px;
      border: 1px solid var(--ink);
      border-radius: 999px;
      font-size: 0.9rem;
      font-weight: 600;
      text-decoration: none;
      transition: transform 0.2s ease, background 0.2s ease, color 0.2s ease, border-color 0.2s ease;
    }
    .btn:hover { transform: translateY(-2px); }
    .btn--primary { background: var(--ink); color: var(--bg); }
    .btn--primary:hover { background: var(--accent); border-color: var(--accent); color: #fff8ed; }
    .btn--ghost { color: var(--ink); background: transparent; border-color: var(--line); }
    .btn--ghost:hover { border-color: var(--accent); color: var(--accent); background: var(--surface); }
    .dots {
      display: flex;
      justify-content: center;
      gap: 10px;
      margin-top: 44px;
      color: var(--accent);
      font-family: var(--serif);
      font-size: 1.2rem;
      letter-spacing: 0.3em;
    }
    footer {
      margin-top: 46px;
      color: var(--muted);
      font-size: 0.76rem;
      letter-spacing: 0.04em;
    }
    html[data-theme="dark"] {
      color-scheme: dark;
      --bg: #161411;
      --ink: #f0e8da;
      --ink-soft: #c8beb0;
      --muted: #9e9382;
      --accent: #e98466;
      --accent-soft: #3a2620;
      --line: #38312a;
      --surface: #211e1a;
    }
    html[data-theme="dark"] body {
      background:
        radial-gradient(circle at 78% 18%, rgba(233, 132, 102, 0.12), transparent 34%),
        radial-gradient(circle at 12% 88%, rgba(146, 183, 157, 0.08), transparent 30%),
        var(--bg);
    }
    html[data-theme="dark"] .seal { color: #1b1512; }
    html[data-theme="dark"] .btn--primary:hover { color: #1b1512; }
  </style>
</head>
<body>
  <main class="wrap">
    <a class="seal" href="${home}" aria-label="${escapeHtml(site.name)} 首页">${escapeHtml(firstChar(site.name))}</a>
    <p class="code" aria-hidden="true">404</p>
    <h1>这一页走丢了。</h1>
    <p class="lead">它可能被移动、改名，或者从未存在过。不如回到首页，从最近的文章重新开始。</p>
    <div class="actions">
      <a class="btn btn--primary" href="${home}">返回首页</a>
      <a class="btn btn--ghost" href="${basePath}/archive.html">看看归档</a>
    </div>
    <div class="dots" aria-hidden="true">· · ·</div>
    <footer>© ${year} ${escapeHtml(site.name)} · ${escapeHtml(site.tagline)}</footer>
  </main>
</body>
</html>
`;
}
