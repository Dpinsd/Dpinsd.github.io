# 拾光志 · 一个为 GitHub Pages 打造的中文博客

一个不依赖服务器、数据库和外部 CDN 的静态博客。用 Markdown 写作，用 Git 管理，推送后由 GitHub Actions 自动构建并发布到 GitHub Pages。

站点内置首页、文章页、归档、标签、关于、404、RSS、Sitemap 和客户端全文搜索，支持深浅色主题、文章目录、阅读进度、代码高亮与复制，以及手机端适配。

![拾光志首页预览](preview.png)

## 特性

- **Markdown 写作**：文章就是 `posts/` 目录下的 `.md` 文件，支持 front matter、代码块、表格、引用和图片。
- **零外部运行时依赖**：页面不加载外部字体、统计脚本或 CDN 资源；构建只依赖 Node.js 和三个 npm 包。
- **自动适配仓库地址**：支持 `用户名.github.io` 用户站，也支持 `用户名.github.io/仓库名/` 项目站；站内链接使用相对路径。
- **完整 SEO 输出**：每页有标题、描述、Canonical、Open Graph、Twitter Card，文章带 JSON-LD；自动生成 `sitemap.xml`、`feed.xml`、`robots.txt`。
- **站内搜索**：构建时生成静态搜索索引，支持标题、标签、分类和摘要匹配，快捷键 `/` 或 `Ctrl/Cmd + K`。
- **阅读体验**：深色模式、阅读进度条、文内目录（滚动高亮）、上下篇文章、代码复制、返回顶部、移动端导航。
- **设计细节**：为每篇文章准备的手绘感 SVG 封面、响应式栅格、打印样式、`prefers-reduced-motion` 适配。
- **自动部署**：`.github/workflows/pages.yml` 自动安装依赖、构建、检查内部链接并发布到 GitHub Pages。

## 本地预览

需要 **Node.js 20 或更高版本**。

```bash
npm ci
npm run dev
```

打开 <http://127.0.0.1:4173>。`dev` 会先构建一次，然后监听 `posts/`、`pages/`、`assets/`、`src/` 和 `site.config.json`；保存文件后会自动重新构建，刷新浏览器即可看到变化。

其他常用命令：

```bash
npm run build   # 生成静态站点到 dist/
npm run check   # 检查内部链接、锚点、资源与基础 SEO 字段
```

端口被占用时，可以换一个端口：

```bash
# macOS / Linux
PORT=4174 npm run dev
```

```powershell
# Windows PowerShell
$env:PORT=4174; npm run dev
```

> `dist/`、`node_modules/` 和 `.npm-cache/` 已在 `.gitignore` 中，不需要提交。

## 发布到 GitHub Pages

### 1. 创建仓库并推送

在 GitHub 新建一个空仓库。博客站点有两种常见建法：

| 仓库名 | 访问地址 | 说明 |
| --- | --- | --- |
| `你的用户名.github.io` | `https://你的用户名.github.io/` | 用户站，一个账号只能有一个 |
| 任意名称，例如 `blog` | `https://你的用户名.github.io/blog/` | 项目站，可以建很多个 |

在本项目目录里初始化 Git 并推送（把地址换成你自己的仓库）：

```bash
git init -b main
git add .
git commit -m "init: 拾光志博客"
git remote add origin https://github.com/你的用户名/你的仓库名.git
git push -u origin main
```

工作流同时接受 `main` 和 `master` 分支，也会在 Actions 页面出现手动运行的按钮。

### 2. 打开 Pages 的 Actions 部署

进入仓库 **Settings → Pages → Build and deployment**，把 **Source** 选为 **GitHub Actions**。

这一步不能省：如果仍是 “Deploy from a branch”，`deploy-pages` 会失败。

### 3. 等待第一次部署

推送到 `main` 后，Actions 会自动运行 `Deploy blog to GitHub Pages`。完成后 Pages 设置页会显示访问地址，也可以直接打开：

- 用户站：`https://你的用户名.github.io/`
- 项目站：`https://你的用户名.github.io/仓库名/`

站点地址不需要手填：`build` 脚本在 GitHub Actions 中会根据 `GITHUB_REPOSITORY` 自动判断，并据此生成 Canonical、RSS、Sitemap 和 404 页面的路径。

## 把它变成你的博客

### 站点配置：`site.config.json`

```json
{
  "name": "拾光志",
  "nameEn": "SHIGUANG JOURNAL",
  "tagline": "慢一点，把日子写成文章。",
  "description": "……",
  "heroTitle": ["慢一点，", "把日子", "写成文章。"],
  "heroLead": "……",
  "heroNote": "记录代码、阅读与生活",
  "author": "拾光人",
  "authorBio": "白天写代码，晚上写点字。相信缓慢积累的力量。",
  "email": "hello@example.com",
  "github": "https://github.com/your-name",
  "url": "",
  "cname": "",
  "since": 2026
}
```

需要重点修改的内容：

- `name`、`nameEn`、`tagline`、`description`、`author`、`authorBio`：站点名称、作者和简介。
- `heroTitle`：首页大标题，按数组分成多行，最后一行会使用强调色。
- `email`、`github`：示例里是占位内容，请换成你自己的邮箱和 GitHub 地址；留空则不会显示对应入口。
- `url`：留空时，Actions 会用仓库自动推导地址；本地构建会回退到 `http://localhost:4173`。配置自定义域名时填 `https://你的域名`。
- `cname`：配置自定义域名时填写裸域名或子域名，构建时会生成 `CNAME` 文件。
- `since`：首页艺术卡片上的起始年份。

### 写一篇文章

在 `posts/` 下新建一个使用英文小写和连字符命名的 Markdown 文件，例如 `my-first-post.md`：

```markdown
---
title: "一篇新文章的标题"
date: 2027-01-01
category: 生活
tags: [生活, 随笔]
excerpt: "显示在文章列表、搜索结果和分享卡片里的一段摘要。"
cover: assets/images/cover-default.svg
featured: false
draft: false
---

从这里开始写正文。

## 一个小标题

正文支持 **粗体**、*斜体*、[链接](https://example.com)、列表、引用、表格和代码块。
```

字段说明：

- `title`、`date` 必填。日期必须是 `YYYY-MM-DD`。
- `category` 决定分类标签的颜色：`技术`、`前端` 使用绿色，`生活`、`随笔` 使用陶土色，`阅读`、`思考`、`成长`、`方法` 使用金色；其他分类默认金色。
- `tags` 可以为空。标签页和站内搜索会根据所有文章自动生成。
- `excerpt` 不填时会自动截取正文开头。
- `cover` 不填时使用 `assets/images/cover-default.svg`；建议尺寸为 1200 × 760 的 SVG、PNG 或 JPG。
- `ogImage` 可选，用来指定社交分享图；不写时会自动查找 `assets/images/og/` 下与封面同名的 `.jpg` 或 `.png`，找不到则退回使用封面本身。
- `featured: true` 会把文章放到首页“本期推荐”；没有标记时默认选最新的一篇。
- `draft: true` 的文章默认跳过。本地需要临时预览时，可在 macOS/Linux 使用 `SHOW_DRAFTS=1 npm run build`，在 PowerShell 使用 `$env:SHOW_DRAFTS=1; npm run build`。

### 图片与站内链接

- 图片放在 `assets/images/` 下，在 Markdown 里直接写 `![说明](assets/images/your-image.png)` 即可，构建时会自动转换成相对于文章页的正确路径。
- 链接其他文章时写 `[另一篇文章](posts/other-post.html)`；构建时也会自动处理相对路径。
- 外部链接会自动在新标签页打开，并带上 `rel="noopener noreferrer"`。
- 自定义封面可以使用 SVG（体积小、清晰），本项目的示例封面都放在 `assets/images/`。
- 社交分享图（Open Graph / Twitter Card）以 1200 × 630 的位图为佳，存放在 `assets/images/og/`。示例文章已经各自配好了一张；首页和栏目页默认使用 `cover-pages.jpg`。添加新文章时，可以放一张同名的 `cover-your-post.jpg` 到该目录，或在 front matter 里用 `ogImage` 直接指定。

### 关于页与作者卡

- `pages/about.md` 是“关于”页的 Markdown 正文，顶部的 `heading`、`eyebrow`、`description` 控制页头文字。
- 文章底部的作者卡读取 `site.config.json` 里的 `author` 和 `authorBio`。

### 换颜色和字体

打开 `assets/css/style.css`，最上方的 `:root` 和 `html[data-theme="dark"]` 定义了全部颜色变量：背景、纸面、墨色、分隔线、强调色、绿色和金色。修改这些变量即可整体换肤；字体栈也在同处设置，默认全部使用系统字体。

## 目录结构

```text
.
├─ .github/workflows/pages.yml   # GitHub Actions 自动部署
├─ assets/
│  ├─ css/style.css              # 全站样式与深色主题
│  ├─ js/main.js                 # 主题切换、搜索、目录、复制、菜单
│  └─ images/                    # 封面、首页插画、favicon、og/ 社交分享图
├─ pages/about.md                # 关于页正文
├─ posts/*.md                    # 你的文章
├─ scripts/
│  ├─ build.mjs                  # 静态站点生成器
│  ├─ dev.mjs                    # 本地预览 + 监听重建
│  └─ check.mjs                  # 内部链接与页面检查
├─ src/
│  ├─ templates.mjs              # 页面模板
│  └─ utils.mjs                  # 日期、摘要、阅读时长等工具
├─ site.config.json              # 站点配置
├─ package.json
└─ README.md
```

构建产物全部在 `dist/` 中：首页、文章页、归档、标签、关于、404、`feed.xml`、`sitemap.xml`、`robots.txt`、搜索索引和静态资源。`dist/` 不提交到仓库，由 Actions 生成。

## 自定义域名

1. 在 `site.config.json` 中设置：

   ```json
   {
     "url": "https://blog.example.com",
     "cname": "blog.example.com"
   }
   ```

2. 在域名服务商处添加 DNS 记录：
   - 子域名（如 `blog.example.com`）：添加一条 `CNAME` 指向 `你的用户名.github.io`。
   - 根域名（如 `example.com`）：按 GitHub 文档添加 A 记录；具体 IP 以 GitHub 官方文档为准。
3. 在仓库 **Settings → Pages → Custom domain** 填入域名，等待 DNS 检查通过，再开启 **Enforce HTTPS**。

配置完成后，Canonical、RSS、Sitemap、JSON-LD 和 404 页面都会使用 `url` 里的域名。

## 说明与排查

- **搜索是纯客户端的**：构建时把文章标题、标签、分类和摘要写入 `assets/js/search-index.js`，不会把全文发到任何服务。文章数量到几百篇也仍然够用。
- **不要用 `file://` 直接打开 `dist/index.html`**：请用 `npm run dev` 或其他静态服务器预览；发布到 Pages 后由 HTTP 服务提供。
- **Actions 报 Pages 相关错误**：先确认 Settings → Pages → Source 已选为 **GitHub Actions**。
- **部署后样式没变**：等待 Actions 完成；确认浏览器没有缓存旧页面，或检查部署的是否为最新 commit。
- **路径不要以 `/` 开头**：在 Markdown 中写 `assets/images/...` 或 `posts/...`，构建会自动处理前缀；硬编码 `/assets/...` 在项目站点的子路径下会失效。
- **本地与线上的绝对地址不同**：`url` 留空即可；本地构建的 RSS/Sitemap 使用 `http://localhost:4173`，Actions 中会自动替换为真实站点地址。
- **不包含评论系统**：本站没有后端，所以没有集成评论。需要的话可以在文章模板中加入 Giscus 等基于 GitHub Discussions 的方案。

## 技术栈

- 构建：[marked](https://marked.js.org/) + [highlight.js](https://highlightjs.org/)（构建期使用，页面运行时不加载高亮库）
- 部署：GitHub Actions + GitHub Pages
- 页面：原生 HTML / CSS / JavaScript，无前端框架

祝写作愉快。
