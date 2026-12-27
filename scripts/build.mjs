import fs from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { marked, Renderer } from 'marked';
import { markedHighlight } from 'marked-highlight';
import hljs from 'highlight.js';

import {
  escapeHtml,
  escapeXml,
  parseDateParts,
  plainText,
  readingTime,
  makeExcerpt,
  rssDate,
} from '../src/utils.mjs';
import {
  homePage,
  postPage,
  archivePage,
  tagsPage,
  aboutPage,
  notFoundPage,
} from '../src/templates.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const DIST = path.join(ROOT, 'dist');
const POSTS_DIR = path.join(ROOT, 'posts');
const PAGES_DIR = path.join(ROOT, 'pages');

const CATEGORY_TONES = {
  技术: 'tech',
  前端: 'tech',
  生活: 'life',
  随笔: 'life',
  阅读: 'gold',
  思考: 'gold',
  成长: 'gold',
  方法: 'gold',
};

let headingCounter = 0;
let tocCollector = [];
let assetBase = '../';

const renderer = new Renderer();

renderer.heading = function ({ tokens, depth }) {
  const inner = this.parser.parseInline(tokens);
  if (depth === 2 || depth === 3) {
    const id = `section-${++headingCounter}`;
    tocCollector.push({ id, depth, text: plainText(inner) });
    return `<h${depth} id="${id}">${inner}</h${depth}>`;
  }
  return `<h${depth}>${inner}</h${depth}>`;
};

renderer.image = function ({ href, title, text }) {
  const src = rewriteAssetUrl(href);
  return `<img src="${escapeHtml(src)}" alt="${escapeHtml(text || '')}"${
    title ? ` title="${escapeHtml(title)}"` : ''
  } loading="lazy" decoding="async">`;
};

renderer.link = function ({ href, title, tokens }) {
  const inner = this.parser.parseInline(tokens);
  const url = rewriteAssetUrl(href);
  const external = /^https?:\/\//i.test(url);
  return `<a href="${escapeHtml(url)}"${title ? ` title="${escapeHtml(title)}"` : ''}${
    external ? ' target="_blank" rel="noopener noreferrer"' : ''
  }>${inner}</a>`;
};

marked.use(
  markedHighlight({
    emptyLangClass: 'hljs',
    langPrefix: 'hljs language-',
    highlight(code, lang) {
      const requested = String(lang || '').trim().split(/\s+/)[0];
      const language = requested && hljs.getLanguage(requested) ? requested : 'plaintext';
      return hljs.highlight(code, { language, ignoreIllegals: true }).value;
    },
  }),
);
marked.use({ renderer, gfm: true, breaks: false });

function rewriteAssetUrl(url) {
  if (!url) return url;
  if (/^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(url)) return url;
  const cleaned = String(url).replace(/^\.\//, '');
  if (cleaned.startsWith('/assets/')) return `${assetBase}${cleaned.slice(1)}`;
  if (cleaned.startsWith('assets/')) return `${assetBase}${cleaned}`;
  if (cleaned.startsWith('posts/')) return `${assetBase}${cleaned}`;
  return url;
}

function renderMarkdown(markdown, { assetBase: base = '../' } = {}) {
  headingCounter = 0;
  tocCollector = [];
  assetBase = base;
  let html = String(marked.parse(markdown));
  html = html
    .replace(/<pre>/g, '<pre tabindex="0">')
    .replace(
      /<table>/g,
      '<div class="table-wrap" tabindex="0" role="group" aria-label="数据表格"><table>',
    )
    .replace(/<\/table>/g, '</table></div>');
  return { html, toc: [...tocCollector] };
}

function parseScalar(value) {
  const text = String(value).trim();
  if (
    (text.startsWith('"') && text.endsWith('"')) ||
    (text.startsWith("'") && text.endsWith("'"))
  ) {
    return text.slice(1, -1).replace(/\\"/g, '"').replace(/\\'/g, "'");
  }
  if (text === 'true') return true;
  if (text === 'false') return false;
  return text;
}

function parseValue(value) {
  const text = String(value).trim();
  if (text.startsWith('[') && text.endsWith(']')) {
    return text
      .slice(1, -1)
      .split(',')
      .map((item) => parseScalar(item))
      .filter((item) => item !== '');
  }
  return parseScalar(text);
}

export function parseFrontmatter(raw, sourceName = 'markdown') {
  const normalized = String(raw).replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
  if (!normalized.startsWith('---\n')) {
    throw new Error(`${sourceName}: 文件需要以 --- 包裹的 front matter 开头`);
  }
  const end = normalized.indexOf('\n---', 4);
  if (end === -1) {
    throw new Error(`${sourceName}: front matter 缺少结束的 ---`);
  }
  const frontmatter = normalized.slice(4, end);
  const body = normalized.slice(end + 4).replace(/^\n+/, '');
  const data = {};
  let listKey = null;

  for (const line of frontmatter.split('\n')) {
    if (!line.trim() || line.trim().startsWith('#')) continue;

    const listItem = /^\s*-\s+(.*)$/.exec(line);
    if (listItem && listKey) {
      data[listKey].push(parseScalar(listItem[1]));
      continue;
    }

    const pair = /^([A-Za-z][A-Za-z0-9_-]*):(?:\s*(.*))?$/.exec(line);
    if (!pair) {
      throw new Error(`${sourceName}: 无法解析 front matter 行：${line}`);
    }
    const key = pair[1];
    const value = (pair[2] ?? '').trim();
    if (value === '') {
      data[key] = [];
      listKey = key;
    } else {
      data[key] = parseValue(value);
      listKey = null;
    }
  }

  return { data, body };
}

function resolveSiteUrl(config) {
  const explicit = String(process.env.SITE_URL || config.url || '').trim();
  if (explicit) return explicit.replace(/\/+$/, '');
  if (config.cname) return `https://${String(config.cname).trim()}`.replace(/\/+$/, '');

  const repository = process.env.GITHUB_REPOSITORY || '';
  if (repository.includes('/')) {
    const [owner, repo] = repository.split('/');
    if (repo.toLowerCase().endsWith('.github.io')) {
      return `https://${owner.toLowerCase()}.github.io`;
    }
    return `https://${owner.toLowerCase()}.github.io/${repo}`;
  }
  return 'http://localhost:4173';
}

function assertString(value, field, source) {
  if (typeof value !== 'string' || !value.trim()) {
    throw new Error(`${source}: 缺少必填字段 ${field}`);
  }
  return value.trim();
}

function resolvePostOgImage(cover, declared, source) {
  if (typeof declared === 'string' && declared.trim()) {
    const custom = declared.trim().replace(/^\/+/, '');
    if (!existsSync(path.join(ROOT, custom))) {
      throw new Error(`${source}: ogImage 文件不存在：${custom}`);
    }
    return custom;
  }

  const base = path.basename(cover).replace(/\.[^.]+$/, '');
  const candidates = [`assets/images/og/${base}.jpg`, `assets/images/og/${base}.png`];
  return candidates.find((candidate) => existsSync(path.join(ROOT, candidate))) || cover;
}

async function loadPosts(config) {
  const files = (await fs.readdir(POSTS_DIR))
    .filter((file) => file.endsWith('.md'))
    .sort((a, b) => a.localeCompare(b));

  if (!files.length) {
    throw new Error('posts/ 目录里还没有 Markdown 文章');
  }

  const posts = [];
  for (const file of files) {
    const source = `posts/${file}`;
    const raw = await fs.readFile(path.join(POSTS_DIR, file), 'utf8');
    const { data, body } = parseFrontmatter(raw, source);

    if (data.draft === true || data.draft === 'true') {
      if (process.env.SHOW_DRAFTS !== '1') continue;
    }

    const slug = file.replace(/\.md$/, '');
    if (!/^[a-z0-9][a-z0-9-]*$/i.test(slug)) {
      throw new Error(`${source}: 文件名只能使用字母、数字和连字符，例如 my-first-post.md`);
    }

    const title = assertString(data.title, 'title', source);
    const date = assertString(String(data.date ?? ''), 'date', source);
    if (!parseDateParts(date)) {
      throw new Error(`${source}: date 需要是 YYYY-MM-DD 格式，例如 2026-12-20`);
    }

    const category = typeof data.category === 'string' && data.category.trim() ? data.category.trim() : '随笔';
    const rawTags = Array.isArray(data.tags)
      ? data.tags
      : typeof data.tags === 'string' && data.tags.trim()
        ? [data.tags.trim()]
        : [];
    const tags = rawTags.map((tag) => String(tag).trim()).filter(Boolean);
    const cover =
      typeof data.cover === 'string' && data.cover.trim()
        ? data.cover.trim().replace(/^\/+/, '')
        : 'assets/images/cover-default.svg';
    const coverPath = path.join(ROOT, cover);
    if (!existsSync(coverPath)) {
      throw new Error(`${source}: 封面文件不存在：${cover}`);
    }

    const excerpt =
      typeof data.excerpt === 'string' && data.excerpt.trim()
        ? data.excerpt.trim()
        : makeExcerpt(body, 120);
    const rendered = renderMarkdown(body, { assetBase: '../' });
    const ogImage = resolvePostOgImage(cover, data.ogImage, source);

    posts.push({
      slug,
      title,
      date,
      category,
      tone: CATEGORY_TONES[category] || 'gold',
      rawTags: [...new Set(tags)],
      cover,
      ogImage,
      excerpt,
      featured: data.featured === true || data.featured === 'true',
      readingTime: readingTime(body),
      html: rendered.html,
      toc: rendered.toc,
      jsonLdImage: ogImage,
    });
  }

  if (!posts.length) {
    throw new Error('没有可发布的文章（草稿已跳过）');
  }

  posts.sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title, 'zh-Hans-CN'));

  const tagMap = new Map();
  for (const post of posts) {
    for (const name of post.rawTags) {
      if (!tagMap.has(name)) tagMap.set(name, []);
      tagMap.get(name).push(post);
    }
  }

  const tags = [...tagMap.entries()]
    .map(([name, tagPosts]) => ({ name, count: tagPosts.length, posts: tagPosts }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'zh-Hans-CN'));
  tags.forEach((tag, index) => {
    tag.index = index;
  });
  const tagByName = new Map(tags.map((tag) => [tag.name, tag]));

  for (const post of posts) {
    post.tags = post.rawTags.map((name) => tagByName.get(name));
    delete post.rawTags;
  }

  const categoryMap = new Map();
  for (const post of posts) {
    categoryMap.set(post.category, (categoryMap.get(post.category) || 0) + 1);
  }
  const categories = [...categoryMap.entries()]
    .map(([name, count]) => ({ name, count, tone: CATEGORY_TONES[name] || 'gold' }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'zh-Hans-CN'));

  const featured = posts.find((post) => post.featured) || posts[0];
  const latest = posts.filter((post) => post !== featured).slice(0, 6);

  return { posts, tags, categories, featured, latest };
}

function xmlUrl(url) {
  return escapeXml(encodeURI(url));
}

function feedXml(site, posts) {
  const items = posts
    .slice(0, 20)
    .map((post) => {
      const url = `${site.url}/posts/${post.slug}.html`;
      return `    <item>
      <title>${escapeXml(post.title)}</title>
      <link>${xmlUrl(url)}</link>
      <guid isPermaLink="true">${xmlUrl(url)}</guid>
      <pubDate>${rssDate(post.date)}</pubDate>
      <category>${escapeXml(post.category)}</category>
      ${post.tags.map((tag) => `<category>${escapeXml(tag.name)}</category>`).join('\n      ')}
      <description>${escapeXml(post.excerpt)}</description>
    </item>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(site.name)}</title>
    <link>${xmlUrl(`${site.url}/`)}</link>
    <description>${escapeXml(site.description)}</description>
    <language>zh-CN</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    <generator>Shiguang static blog builder</generator>
    <atom:link href="${xmlUrl(`${site.url}/feed.xml`)}" rel="self" type="application/rss+xml"/>
${items}
  </channel>
</rss>
`;
}

function sitemapXml(site, posts) {
  const latestDate = posts[0].date;
  const entries = [
    { loc: `${site.url}/`, lastmod: latestDate, priority: '1.0' },
    { loc: `${site.url}/archive.html`, lastmod: latestDate, priority: '0.8' },
    { loc: `${site.url}/tags.html`, lastmod: latestDate, priority: '0.7' },
    { loc: `${site.url}/about.html`, lastmod: latestDate, priority: '0.6' },
    ...posts.map((post) => ({
      loc: `${site.url}/posts/${post.slug}.html`,
      lastmod: post.date,
      priority: '0.8',
    })),
  ];

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries
  .map(
    (entry) =>
      `  <url>\n    <loc>${xmlUrl(entry.loc)}</loc>\n    <lastmod>${entry.lastmod}</lastmod>\n    <priority>${entry.priority}</priority>\n  </url>`,
  )
  .join('\n')}
</urlset>
`;
}

async function write(relativePath, content) {
  const target = path.join(DIST, relativePath);
  await fs.mkdir(path.dirname(target), { recursive: true });
  await fs.writeFile(target, content, 'utf8');
}

async function build() {
  const config = JSON.parse(await fs.readFile(path.join(ROOT, 'site.config.json'), 'utf8'));
  for (const field of ['name', 'tagline', 'description', 'author', 'heroLead']) {
    if (typeof config[field] !== 'string' || !config[field].trim()) {
      throw new Error(`site.config.json: 缺少必填字段 ${field}`);
    }
  }

  const siteUrl = resolveSiteUrl(config);
  try {
    new URL(siteUrl);
  } catch {
    throw new Error(`站点地址无效：${siteUrl}`);
  }
  const site = { ...config, url: siteUrl };

  const { posts, tags, categories, featured, latest } = await loadPosts(config);
  const recentPosts = posts.slice(0, 3);
  site.ogImage =
    ['assets/images/og/cover-pages.jpg', 'assets/images/og/cover-pages.png'].find((candidate) =>
      existsSync(path.join(ROOT, candidate)),
    ) || 'assets/images/hero.svg';

  const aboutRaw = await fs.readFile(path.join(PAGES_DIR, 'about.md'), 'utf8');
  const aboutData = parseFrontmatter(aboutRaw, 'pages/about.md');
  const aboutRendered = renderMarkdown(aboutData.body, { assetBase: '' });

  await fs.rm(DIST, { recursive: true, force: true });
  await fs.mkdir(DIST, { recursive: true });
  await fs.cp(path.join(ROOT, 'assets'), path.join(DIST, 'assets'), { recursive: true });

  await write('.nojekyll', '');
  await write(
    'index.html',
    homePage({ site, posts, featured, latest, tags, topTags: tags.slice(0, 6), categories }),
  );
  await write('archive.html', archivePage({ site, posts, recentPosts }));
  await write('tags.html', tagsPage({ site, tags, recentPosts }));
  await write(
    'about.html',
    aboutPage({
      site,
      page: {
        title: aboutData.data.title || '关于',
        eyebrow: aboutData.data.eyebrow || 'About',
        heading: aboutData.data.heading || aboutData.data.title || '关于',
        description: aboutData.data.description || '',
      },
      html: aboutRendered.html,
      recentPosts,
    }),
  );

  for (let index = 0; index < posts.length; index += 1) {
    const post = posts[index];
    const prev = posts[index - 1] || null;
    const next = posts[index + 1] || null;
    await write(
      `posts/${post.slug}.html`,
      postPage({ site, post, prev, next, recentPosts }),
    );
  }

  const basePath = new URL(siteUrl).pathname.replace(/\/+$/, '');
  await write('404.html', notFoundPage({ site, basePath }));

  const searchIndex = posts.map((post) => ({
    title: post.title,
    url: `posts/${post.slug}.html`,
    date: post.date,
    category: post.category,
    tags: post.tags.map((tag) => tag.name),
    excerpt: post.excerpt,
  }));
  await write('assets/js/search-index.js', `window.__SEARCH_INDEX__ = ${JSON.stringify(searchIndex, null, 2)};\n`);

  await write('feed.xml', feedXml(site, posts));
  await write('sitemap.xml', sitemapXml(site, posts));
  await write('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${siteUrl}/sitemap.xml\n`);
  if (site.cname) {
    await write('CNAME', `${String(site.cname).trim()}\n`);
  }

  const tagNames = tags.map((tag) => tag.name).join(' · ');
  console.log(`\n${site.name} · 构建完成`);
  console.log(`  站点地址  ${siteUrl}`);
  console.log(`  文章      ${posts.length} 篇（推荐：${featured.title}）`);
  console.log(`  分类      ${categories.map((item) => `${item.name}×${item.count}`).join('  ')}`);
  console.log(`  标签      ${tags.length} 个：${tagNames}`);
  console.log(`  输出目录  ${DIST}\n`);
}

build().catch((error) => {
  console.error(`\n构建失败：${error.message}\n`);
  process.exitCode = 1;
});
