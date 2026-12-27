/* 拾光志 · 交互脚本 */
(function () {
  'use strict';

  var docEl = document.documentElement;
  var root = docEl.dataset.root || '';
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function $(selector, context) {
    return (context || document).querySelector(selector);
  }

  function $$(selector, context) {
    return Array.prototype.slice.call((context || document).querySelectorAll(selector));
  }

  function isTyping(target) {
    if (!target) return false;
    var tag = target.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
  }

  // If anything unexpected happens later, never leave scroll-reveal content hidden.
  function revealAllFallback() {
    $$('[data-reveal]').forEach(function (el) {
      el.classList.add('is-visible');
    });
  }
  window.addEventListener('error', revealAllFallback);
  window.addEventListener('unhandledrejection', revealAllFallback);

  /* ---------- Toast ---------- */
  var toastEl = $('#toast');
  var toastTimer = null;

  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add('is-visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      toastEl.classList.remove('is-visible');
    }, 2200);
  }

  /* ---------- Clipboard ---------- */
  function legacyCopy(text) {
    var area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.top = '-9999px';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    area.setSelectionRange(0, area.value.length);
    var ok = false;
    try {
      ok = document.execCommand('copy');
    } catch (error) {
      ok = false;
    }
    area.remove();
    return ok;
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(
        function () {
          return true;
        },
        function () {
          return legacyCopy(text);
        },
      );
    }
    return Promise.resolve(legacyCopy(text));
  }

  /* ---------- Theme ---------- */
  var themeToggle = $('#themeToggle');
  var themeMeta = $('meta[name="theme-color"]');

  function syncThemeUi() {
    if (!themeToggle) return;
    var isDark = docEl.dataset.theme === 'dark';
    var label = isDark ? '切换到浅色模式' : '切换到深色模式';
    themeToggle.setAttribute('aria-label', label);
    themeToggle.setAttribute('title', label);
    if (themeMeta) themeMeta.setAttribute('content', isDark ? '#161411' : '#f4efe5');
  }

  if (themeToggle) {
    themeToggle.addEventListener('click', function () {
      var next = docEl.dataset.theme === 'dark' ? 'light' : 'dark';
      docEl.dataset.theme = next;
      try {
        localStorage.setItem('sg-theme', next);
      } catch (error) {
        /* storage is optional */
      }
      syncThemeUi();
    });
  }
  syncThemeUi();

  /* ---------- Header & mobile navigation ---------- */
  var header = $('#siteHeader');
  var navToggle = $('#navToggle');
  var toTop = $('#toTop');

  function setNav(open) {
    if (!header || !navToggle) return;
    header.classList.toggle('nav-open', open);
    navToggle.setAttribute('aria-expanded', String(open));
    navToggle.setAttribute('aria-label', open ? '关闭导航菜单' : '打开导航菜单');
  }

  if (navToggle && header) {
    navToggle.addEventListener('click', function (event) {
      event.stopPropagation();
      setNav(!header.classList.contains('nav-open'));
    });

    $$('.site-nav a').forEach(function (link) {
      link.addEventListener('click', function () {
        setNav(false);
      });
    });

    document.addEventListener('click', function (event) {
      if (header.classList.contains('nav-open') && !header.contains(event.target)) {
        setNav(false);
      }
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') setNav(false);
    });

    window.addEventListener('resize', function () {
      if (window.innerWidth > 900) setNav(false);
    });
  }

  /* ---------- Scroll: header state, progress, TOC, back-to-top ---------- */
  var readingBar = $('#readingBar');
  var articleContent = $('#article-content');
  var tocLinks = $$('.toc-link');
  var headings = articleContent ? $$('h2[id], h3[id]', articleContent) : [];
  var scrollQueued = false;

  function updateActiveToc() {
    if (!headings.length || !tocLinks.length) return;
    var currentId = headings[0].id;
    for (var i = 0; i < headings.length; i += 1) {
      if (headings[i].getBoundingClientRect().top - 130 <= 0) {
        currentId = headings[i].id;
      } else {
        break;
      }
    }
    tocLinks.forEach(function (link) {
      var active = link.getAttribute('href') === '#' + currentId;
      link.classList.toggle('is-active', active);
      if (active) {
        link.setAttribute('aria-current', 'location');
      } else {
        link.removeAttribute('aria-current');
      }
    });
  }

  function updateReadingProgress() {
    if (!readingBar || !articleContent) return;
    var rect = articleContent.getBoundingClientRect();
    var y = window.scrollY || window.pageYOffset || 0;
    var viewport = window.innerHeight || docEl.clientHeight;
    var contentTop = rect.top + y;
    var start = contentTop - viewport * 0.35;
    var total = rect.height - viewport * 0.35;
    var ratio = total > 0 ? (y - start) / total : 0;
    ratio = Math.max(0, Math.min(1, ratio));
    readingBar.style.width = (ratio * 100).toFixed(2) + '%';
  }

  function onScrollFrame() {
    scrollQueued = false;
    var y = window.scrollY || window.pageYOffset || 0;
    if (header) header.classList.toggle('is-scrolled', y > 6);
    if (toTop) toTop.classList.toggle('is-visible', y > 520);
    updateReadingProgress();
    updateActiveToc();
  }

  function requestScrollUpdate() {
    if (scrollQueued) return;
    scrollQueued = true;
    window.requestAnimationFrame(onScrollFrame);
  }

  window.addEventListener('scroll', requestScrollUpdate, { passive: true });
  window.addEventListener('resize', requestScrollUpdate);
  requestScrollUpdate();

  if (toTop) {
    toTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    });
  }

  $$('.toc-mobile a').forEach(function (link) {
    link.addEventListener('click', function () {
      var details = link.closest('details');
      if (details) {
        window.setTimeout(function () {
          details.open = false;
        }, 0);
      }
    });
  });

  /* ---------- Copy article link ---------- */
  $$('[data-copy-link]').forEach(function (button) {
    button.addEventListener('click', function () {
      var label = $('.copy-label', button);
      copyText(window.location.href.split('#')[0]).then(function (ok) {
        if (label) label.textContent = ok ? '已复制' : '复制失败';
        showToast(ok ? '文章链接已复制' : '复制失败，请手动复制地址栏链接');
        window.setTimeout(function () {
          if (label) label.textContent = '复制链接';
        }, 1800);
      });
    });
  });

  /* ---------- Code blocks: language label + copy button ---------- */
  var LANGUAGE_LABELS = {
    js: 'JavaScript',
    javascript: 'JavaScript',
    ts: 'TypeScript',
    typescript: 'TypeScript',
    css: 'CSS',
    scss: 'SCSS',
    html: 'HTML',
    xml: 'XML',
    bash: 'Bash',
    sh: 'Shell',
    shell: 'Shell',
    json: 'JSON',
    md: 'Markdown',
    markdown: 'Markdown',
    yaml: 'YAML',
    yml: 'YAML',
    python: 'Python',
    py: 'Python',
    sql: 'SQL',
    diff: 'Diff',
    text: 'Text',
    plaintext: 'Text',
  };

  $$('.prose pre').forEach(function (pre) {
    var code = $('code', pre);
    if (!code) return;

    var wrapper = document.createElement('div');
    wrapper.className = 'code-block';

    var languageClass = Array.prototype.slice.call(code.classList).filter(function (name) {
      return name.indexOf('language-') === 0;
    })[0];
    if (languageClass) {
      var language = languageClass.slice('language-'.length);
      var label = LANGUAGE_LABELS[language.toLowerCase()] || language.toUpperCase();
      if (label && label !== 'TEXT' && label !== 'PLAINTEXT') {
        wrapper.setAttribute('data-lang', label);
      }
    }

    pre.parentNode.insertBefore(wrapper, pre);
    wrapper.appendChild(pre);

    var copyButton = document.createElement('button');
    copyButton.type = 'button';
    copyButton.className = 'code-copy';
    copyButton.textContent = '复制';
    wrapper.appendChild(copyButton);

    copyButton.addEventListener('click', function () {
      copyText(code.innerText || code.textContent || '').then(function (ok) {
        copyButton.textContent = ok ? '已复制' : '复制失败';
        showToast(ok ? '代码已复制' : '复制失败，请手动选择代码');
        window.setTimeout(function () {
          copyButton.textContent = '复制';
        }, 1600);
      });
    });
  });

  /* ---------- Scroll reveal ---------- */
  var revealEls = $$('[data-reveal]');
  if (!reduceMotion && 'IntersectionObserver' in window && revealEls.length) {
    if ('requestAnimationFrame' in window) {
      revealEls.forEach(function (el) {
        el.classList.add('reveal');
      });
      var revealObserver = new IntersectionObserver(
        function (entries, observer) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-visible');
              observer.unobserve(entry.target);
            }
          });
        },
        { rootMargin: '0px 0px -6% 0px', threshold: 0.05 },
      );
      revealEls.forEach(function (el) {
        revealObserver.observe(el);
      });
    }
  }

  /* ---------- Search ---------- */
  var searchDialog = $('#searchDialog');
  var searchOpenBtn = $('#searchOpen');
  var searchInput = $('#searchInput');
  var searchHint = $('#searchHint');
  var searchSuggestions = $('#searchSuggestions');
  var searchResults = $('#searchResults');
  var searchCloseBtn = $('#searchClose');

  if (searchDialog && searchInput && searchResults) {
    var searchIndex = Array.isArray(window.__SEARCH_INDEX__) ? window.__SEARCH_INDEX__ : [];
    var chipsBuilt = false;

    function normalize(value) {
      var text = String(value == null ? '' : value).toLowerCase();
      try {
        return text.normalize('NFKC');
      } catch (error) {
        return text;
      }
    }

    function escapeRegExp(value) {
      return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }

    function formatDate(dateString) {
      var parts = String(dateString || '').split('-');
      if (parts.length !== 3) return dateString || '';
      return parts[0] + '年' + Number(parts[1]) + '月' + Number(parts[2]) + '日';
    }

    function appendHighlighted(element, text, terms) {
      if (!terms.length) {
        element.textContent = text;
        return;
      }
      var sorted = terms.slice().sort(function (a, b) {
        return b.length - a.length;
      });
      var pattern = new RegExp('(' + sorted.map(escapeRegExp).join('|') + ')', 'gi');
      var pieces = String(text).split(pattern);
      pieces.forEach(function (piece) {
        if (!piece) return;
        if (terms.indexOf(piece.toLowerCase()) !== -1) {
          var mark = document.createElement('mark');
          mark.textContent = piece;
          element.appendChild(mark);
        } else {
          element.appendChild(document.createTextNode(piece));
        }
      });
    }

    function scoreItem(item, terms) {
      var title = normalize(item.title);
      var tags = normalize((item.tags || []).join(' '));
      var category = normalize(item.category || '');
      var excerpt = normalize(item.excerpt || '');
      var total = 0;
      var phrase = normalize(terms.join(' '));

      for (var i = 0; i < terms.length; i += 1) {
        var term = terms[i];
        var value = 0;
        if (title.indexOf(term) !== -1) value += title.indexOf(term) === 0 ? 12 : 9;
        if (tags.indexOf(term) !== -1) value += 6;
        if (category.indexOf(term) !== -1) value += 4;
        if (excerpt.indexOf(term) !== -1) value += 2;
        if (!value) return 0;
        total += value;
      }

      if (terms.length > 1 && title.indexOf(phrase) !== -1) total += 5;
      return total;
    }

    function buildSuggestions() {
      if (chipsBuilt) return;
      chipsBuilt = true;
      searchSuggestions.replaceChildren();
      if (!searchIndex.length) return;

      var counts = {};
      searchIndex.forEach(function (item) {
        (item.tags || []).forEach(function (tag) {
          counts[tag] = (counts[tag] || 0) + 1;
        });
      });
      var topTags = Object.keys(counts)
        .sort(function (a, b) {
          return counts[b] - counts[a] || a.localeCompare(b, 'zh-Hans-CN');
        })
        .slice(0, 7);

      topTags.forEach(function (tag) {
        var chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'search-chip';
        chip.textContent = '#' + tag;
        chip.addEventListener('click', function () {
          searchInput.value = tag;
          runSearch();
          searchInput.focus();
          searchResults.scrollTop = 0;
        });
        searchSuggestions.appendChild(chip);
      });
    }

    function makeResult(item, terms) {
      var link = document.createElement('a');
      link.className = 'search-result';
      link.href = root + item.url;

      var title = document.createElement('span');
      title.className = 'search-result-title';
      appendHighlighted(title, item.title, terms);

      var meta = document.createElement('span');
      meta.className = 'search-result-meta';
      var tags = (item.tags || []).slice(0, 2).map(function (tag) {
        return '#' + tag;
      });
      meta.textContent = formatDate(item.date) + ' · ' + item.category + (tags.length ? ' · ' + tags.join(' ') : '');

      var excerpt = document.createElement('p');
      excerpt.className = 'search-result-excerpt';
      appendHighlighted(excerpt, item.excerpt || '', terms);

      link.appendChild(title);
      link.appendChild(meta);
      link.appendChild(excerpt);
      return link;
    }

    function runSearch() {
      var rawQuery = searchInput.value.trim();
      var terms = normalize(rawQuery).split(/\s+/).filter(Boolean);
      searchResults.replaceChildren();

      if (!terms.length) {
        if (searchHint) {
          searchHint.textContent = searchIndex.length
            ? '输入关键词开始搜索，或试试这些标签：'
            : '搜索索引暂时不可用，请先运行 npm run build。';
        }
        if (searchSuggestions) searchSuggestions.classList.remove('is-hidden');
        return;
      }

      if (searchSuggestions) searchSuggestions.classList.add('is-hidden');

      if (!searchIndex.length) {
        if (searchHint) searchHint.textContent = '没有可搜索的文章。';
        return;
      }

      var ranked = searchIndex
        .map(function (item) {
          return { item: item, score: scoreItem(item, terms) };
        })
        .filter(function (entry) {
          return entry.score > 0;
        })
        .sort(function (a, b) {
          return b.score - a.score || b.item.date.localeCompare(a.item.date);
        });

      if (searchHint) {
        searchHint.textContent = ranked.length
          ? '找到 ' + ranked.length + ' 篇与「' + rawQuery + '」相关的文章'
          : '没有找到与「' + rawQuery + '」相关的文章，换个关键词试试。';
      }

      if (!ranked.length) {
        var empty = document.createElement('p');
        empty.className = 'search-empty';
        empty.textContent = '也可以试试更短的关键词，例如“阅读”“CSS”“方法”。';
        searchResults.appendChild(empty);
        return;
      }

      var fragment = document.createDocumentFragment();
      ranked.slice(0, 10).forEach(function (entry) {
        fragment.appendChild(makeResult(entry.item, terms));
      });
      searchResults.appendChild(fragment);
    }

    function openSearch() {
      if (!searchDialog.open) {
        searchDialog.showModal();
        document.body.classList.add('search-open');
        buildSuggestions();
        runSearch();
        searchInput.focus();
        searchInput.select();
      }
    }

    function closeSearch() {
      if (searchDialog.open) searchDialog.close();
    }

    if (searchOpenBtn) {
      searchOpenBtn.addEventListener('click', openSearch);
    }

    if (searchCloseBtn) {
      searchCloseBtn.addEventListener('click', closeSearch);
    }

    searchDialog.addEventListener('close', function () {
      document.body.classList.remove('search-open');
      setNav(false);
    });

    searchDialog.addEventListener('click', function (event) {
      if (event.target === searchDialog) closeSearch();
    });

    searchInput.addEventListener('input', runSearch);

    searchInput.addEventListener('keydown', function (event) {
      if (event.key === 'Enter') {
        event.preventDefault();
        var first = $('.search-result', searchResults);
        if (first) window.location.assign(first.href);
      }
    });

    document.addEventListener('keydown', function (event) {
      var key = event.key.toLowerCase();
      if ((event.ctrlKey || event.metaKey) && key === 'k') {
        event.preventDefault();
        if (searchDialog.open) {
          searchInput.focus();
          searchInput.select();
        } else {
          openSearch();
        }
        return;
      }
      if (
        event.key === '/' &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey &&
        !searchDialog.open &&
        !isTyping(event.target)
      ) {
        event.preventDefault();
        openSearch();
      }
    });
  }
})();
