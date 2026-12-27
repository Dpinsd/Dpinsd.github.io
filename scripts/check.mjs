import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const DIST = path.join(ROOT, 'dist');

const REQUIRED_FILES = [
  'index.html',
  'archive.html',
  'tags.html',
  'about.html',
  '404.html',
  'feed.xml',
  'sitemap.xml',
  'robots.txt',
  'assets/css/style.css',
  'assets/js/main.js',
  'assets/js/search-index.js',
  'assets/images/hero.svg',
  'assets/images/favicon.svg',
];

const errors = [];
let htmlCount = 0;
let linkCount = 0;
let skippedExternal = 0;

function walk(dir, files = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(fullPath, files);
    else files.push(fullPath);
  }
  return files;
}

function decodeEntities(value) {
  return value
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

function stripQueryAndHash(value) {
  const hashIndex = value.indexOf('#');
  const queryIndex = value.indexOf('?');
  let end = value.length;
  if (hashIndex !== -1) end = Math.min(end, hashIndex);
  if (queryIndex !== -1) end = Math.min(end, queryIndex);
  const clean = value.slice(0, end);
  const fragment = hashIndex !== -1 ? value.slice(hashIndex + 1) : '';
  return { clean, fragment };
}

for (const file of REQUIRED_FILES) {
  if (!fs.existsSync(path.join(DIST, file))) {
    errors.push(`缺少必需文件：${file}`);
  }
}

if (fs.existsSync(DIST)) {
  const files = walk(DIST);
  const htmlFiles = files.filter((file) => file.endsWith('.html'));

  for (const htmlFile of htmlFiles) {
    htmlCount += 1;
    const relativeFile = path.relative(DIST, htmlFile);
    const html = fs.readFileSync(htmlFile, 'utf8');

    if (!/<title>[^<]+<\/title>/.test(html)) {
      errors.push(`${relativeFile}: 缺少 <title>`);
    }

    if (!relativeFile.endsWith('404.html')) {
      if (!/<meta name="description" content="[^"]+"/.test(html)) {
        errors.push(`${relativeFile}: 缺少 meta description`);
      }
      if (!/<h1[\s>]/.test(html)) {
        errors.push(`${relativeFile}: 缺少 <h1>`);
      }
    }

    if (html.includes('[object Object]')) {
      errors.push(`${relativeFile}: 页面中出现 [object Object]`);
    }

    const attrPattern = /\b(href|src)="([^"]*)"/g;
    let match;
    while ((match = attrPattern.exec(html)) !== null) {
      const raw = decodeEntities(match[2]).trim();
      if (!raw) continue;
      if (/^(?:https?:|mailto:|tel:|data:|javascript:|\/\/)/i.test(raw)) {
        skippedExternal += 1;
        continue;
      }
      if (raw.startsWith('#')) {
        // Same-document anchor; id checks are skipped here.
        continue;
      }

      linkCount += 1;
      const { clean, fragment } = stripQueryAndHash(raw);
      if (!clean) continue;

      let target;
      if (clean.startsWith('/')) {
        // 404.html 是自包含页面，部署在项目子路径时使用根路径链接；跳过其目标检查。
        if (relativeFile === '404.html') continue;
        target = path.join(DIST, clean.replace(/^\/+/, ''));
      } else {
        target = path.resolve(path.dirname(htmlFile), clean);
      }

      try {
        let stat = fs.statSync(target);
        if (stat.isDirectory()) {
          target = path.join(target, 'index.html');
          stat = fs.statSync(target);
        }
      } catch {
        errors.push(`${relativeFile}: 链接目标不存在 → ${raw}`);
        continue;
      }

      if (fragment && target.endsWith('.html')) {
        const targetHtml = fs.readFileSync(target, 'utf8');
        const decodedFragment = decodeURIComponent(fragment);
        const escapedFragment = decodedFragment.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const idPattern = new RegExp(`\\bid="${escapedFragment}"`);
        if (!idPattern.test(targetHtml)) {
          errors.push(`${relativeFile}: 锚点不存在 → ${raw}`);
        }
      }
    }
  }

  const postCount = fs.readdirSync(path.join(DIST, 'posts')).filter((name) => name.endsWith('.html')).length;
  const sourceCount = fs
    .readdirSync(path.join(ROOT, 'posts'))
    .filter((name) => name.endsWith('.md')).length;
  if (postCount !== sourceCount) {
    errors.push(`文章数量不一致：源文件 ${sourceCount} 篇，输出 ${postCount} 篇`);
  }

  const searchIndexPath = path.join(DIST, 'assets/js/search-index.js');
  if (fs.existsSync(searchIndexPath)) {
    const searchJs = fs.readFileSync(searchIndexPath, 'utf8');
    const urls = [...searchJs.matchAll(/"url":\s*"([^"]+)"/g)].map((item) => item[1]);
    for (const url of urls) {
      if (!fs.existsSync(path.join(DIST, url))) {
        errors.push(`搜索索引指向不存在的文章：${url}`);
      }
    }
    if (urls.length !== sourceCount) {
      errors.push(`搜索索引文章数量不一致：源文件 ${sourceCount} 篇，索引 ${urls.length} 篇`);
    }
  }
}

if (errors.length) {
  console.error(`\n站点检查发现 ${errors.length} 个问题：\n`);
  for (const error of errors) console.error(`  - ${error}`);
  console.error('');
  process.exitCode = 1;
} else {
  console.log(`\n站点检查通过：${htmlCount} 个页面，${linkCount} 个内部链接，${skippedExternal} 个外部或特殊链接已跳过。\n`);
}
