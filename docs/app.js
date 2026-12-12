'use strict';
/* Code2Game Experiment Atlas: a static gallery over data/experiments.json (written by tools/publish.py).
   Every string from the index is inserted as text (never as HTML); asset paths must match SAFE. */
(() => {
  const $ = (id) => document.getElementById(id);
  const KIND = { video: '视频', image: '图片', html: '交互' };
  const PROJECT_NAMES = { solar: 'SolarRenderer', v2p: 'Video2Proxy', c2g: 'Code2Game' };
  const SAFE = /^runs\/[a-z0-9][a-z0-9_-]{0,79}\/[A-Za-z0-9_.-]+$/;
  const HOVER = window.matchMedia('(hover: hover)').matches;
  const state = { runs: [], projects: new Map(), project: '', tag: '', q: '', scroll: 0, lastId: '', show: null, missing: '' };

  function h(tag, props, ...kids) {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (v === undefined || v === null || v === false) continue;
      if (k === 'class') n.className = v;
      else if (k === 'text') n.textContent = v;
      else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v === true ? '' : String(v));
    }
    for (const kid of kids.flat()) {
      if (kid === null || kid === undefined || kid === false) continue;
      n.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
    }
    return n;
  }
  const safe = (a) => a && typeof a.path === 'string' && SAFE.test(a.path) && !a.path.includes('..') && KIND[a.kind];
  const assetsOf = (run) => (Array.isArray(run.assets) ? run.assets : []).filter(safe);
  const pad = (x) => String(x).padStart(2, '0');
  function fmtDate(iso) {
    const d = new Date(iso);
    return isNaN(d) ? '' : `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }
  function fmtBytes(b) {
    if (!Number.isFinite(b)) return '';
    return b >= 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`;
  }
  function fmtValue(v) {
    if (typeof v === 'number') return Number.isInteger(v) && Math.abs(v) >= 10000 ? v.toLocaleString('en-US') : String(v);
    return String(v);
  }
  function projectKey(id) {
    for (const part of String(id).split(/[-_]/)) if (part && !/^\d+$/.test(part)) return part.toLowerCase();
    return 'other';
  }
  const paragraphs = (text) => String(text || '').split(/\n+/).map((s) => s.trim()).filter(Boolean);

  /* ---------- small pieces ---------- */
  function badge(run) {
    const p = state.projects.get(run._project);
    const dot = h('i', { class: 'dot', 'aria-hidden': 'true' });
    dot.style.setProperty('--dot', p && p.slot ? `var(--cat-${p.slot})` : 'var(--cat-other)');
    return h('span', { class: 'badge' }, dot, p ? p.name : run._project);
  }
  function meta(run, extra) {
    return h('div', { class: 'meta' }, badge(run), h('time', { datetime: run.created_at || '', text: fmtDate(run.created_at) }), extra);
  }
  function tagList(tags, max) {
    const list = Array.isArray(tags) ? tags.filter((t) => typeof t === 'string') : [];
    if (!list.length) return null;
    const shown = max ? list.slice(0, max) : list;
    const ul = h('ul', { class: 'tags', 'aria-label': '标签' }, shown.map((t) => h('li', { text: t })));
    if (list.length > shown.length) ul.append(h('li', { text: `+${list.length - shown.length}` }));
    return ul;
  }
  function kindSummary(assets) {
    const n = {};
    for (const a of assets) n[a.kind] = (n[a.kind] || 0) + 1;
    return Object.entries(n).map(([k, c]) => `${c} ${KIND[k]}`).join(' · ');
  }
  function media(asset, mode) {
    // mode: 'stage' (full player), 'card' / 'thumb' (silent previews)
    if (asset.kind === 'video') {
      const v = document.createElement('video');
      v.muted = true; v.defaultMuted = true; v.setAttribute('muted', '');
      v.playsInline = true; v.setAttribute('playsinline', '');
      v.loop = true;
      v.preload = 'metadata';
      if (mode === 'stage') { v.controls = true; v.autoplay = true; v.src = asset.path; }
      else v.src = `${asset.path}#t=0.1`;
      v.setAttribute('aria-label', asset.label || '实验视频');
      v.addEventListener('error', () => v.dispatchEvent(new CustomEvent('unplayable', { bubbles: true })), { once: true });
      return v;
    }
    if (asset.kind === 'image') {
      return h('img', { src: asset.path, alt: asset.label || '实验图片', loading: mode === 'stage' ? 'eager' : 'lazy', decoding: 'async' });
    }
    if (mode !== 'stage') return h('div', { class: 'media-ph', text: '交互可视化' });
    return h('iframe', { src: asset.path, title: asset.label || '交互可视化', loading: 'lazy', sandbox: 'allow-scripts',
      referrerpolicy: 'no-referrer' });
  }

  /* ---------- gallery ---------- */
  function card(run) {
    const assets = assetsOf(run);
    const first = assets[0];
    const box = h('div', { class: 'card-media' });
    if (first) {
      box.append(media(first, 'card'));
      if (first.label) box.append(h('span', { class: 'card-caption', text: first.label }));
      box.append(h('span', { class: 'media-badge', text: assets.length > 1 ? `${assets.length} 项素材` : KIND[first.kind] }));
    } else box.append(h('div', { class: 'media-ph', text: '无预览' }));
    const excerpt = paragraphs(run.description)[0] || '';
    const metricsN = Object.keys(run.metrics || {}).length;
    const a = h('a', { class: 'card', href: `#${encodeURIComponent(run.id)}`, 'data-id': run.id },
      box,
      h('div', { class: 'card-body' },
        meta(run),
        h('h3', { class: 'card-title', text: run.title || run.id }),
        excerpt ? h('p', { class: 'card-desc', text: excerpt }) : null,
        tagList(run.tags, 4),
        h('div', { class: 'card-foot' }, h('span', { text: kindSummary(assets) || '无素材' }),
          metricsN ? h('span', { text: `${metricsN} 项指标` }) : null)));
    const v = box.querySelector('video');
    if (v) v.addEventListener('unplayable', () => {
      const img = assets.find((x) => x.kind === 'image');
      v.replaceWith(img ? media(img, 'card') : h('div', { class: 'media-ph', text: '▶ 视频（点击查看）' }));
    }, { once: true });
    if (v && HOVER) {
      a.addEventListener('mouseenter', () => { v.play().catch(() => {}); });
      a.addEventListener('mouseleave', () => { v.pause(); });
    }
    return a;
  }
  function visible() {
    const q = state.q.trim().toLowerCase();
    return state.runs.filter((r) => (!state.project || r._project === state.project) &&
      (!state.tag || (r.tags || []).includes(state.tag)) && (!q || r._text.includes(q)));
  }
  function renderChips() {
    const chip = (key, name, count, slot) => {
      const b = h('button', { class: 'chip', type: 'button', 'aria-pressed': String(state.project === key),
        onclick: () => { state.project = key; renderChips(); renderGallery(); } });
      if (slot !== undefined) {
        const d = h('i', { class: 'dot', 'aria-hidden': 'true' });
        d.style.setProperty('--dot', slot ? `var(--cat-${slot})` : 'var(--cat-other)');
        b.append(d);
      }
      b.append(h('span', { text: name }), h('span', { class: 'count', text: String(count) }));
      return b;
    };
    $('projects').replaceChildren(chip('', '全部', state.runs.length),
      ...[...state.projects.values()].map((p) => chip(p.key, p.name, p.count, p.slot)));
  }
  function renderTags() {
    const counts = new Map();
    for (const r of state.runs) for (const t of r.tags || []) counts.set(t, (counts.get(t) || 0) + 1);
    const sel = $('tag');
    sel.replaceChildren(new Option('全部标签', ''),
      ...[...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([t, c]) => new Option(`${t} (${c})`, t)));
    sel.value = state.tag;
  }
  function renderGallery() {
    const list = visible();
    $('grid').replaceChildren(...list.map(card));
    $('status').textContent = list.length ? (state.missing ? `没有找到实验「${state.missing}」，可能已改用新的 ID。` : '')
      : state.runs.length ? '没有匹配的实验，换个关键词或筛选试试。' : '展示站已就绪，第一批实验发布后会显示在这里。';
  }

  /* ---------- detail ---------- */
  function metricsTable(metrics) {
    const rows = Object.entries(metrics || {});
    if (!rows.length) return h('p', { class: 'muted', text: '未提供指标。' });
    const tbody = h('tbody');
    for (const [k, v] of rows) {
      const parts = String(k).split('_');
      const th = h('th', { scope: 'row' }, parts.flatMap((p, i) => (i < parts.length - 1 ? [`${p}_`, h('wbr')] : [p])));
      const text = fmtValue(v);
      tbody.append(h('tr', null, th, h('td', { class: typeof v === 'number' || text.length <= 12 ? 'num' : 'txt', text })));
    }
    return h('table', { class: 'metrics' }, h('caption', { class: 'visually-hidden', text: '实验指标' }), tbody);
  }
  function descBlock(text) {
    const paras = paragraphs(text);
    if (!paras.length) return [h('p', { class: 'muted', text: '暂无说明。' })];
    return paras.map((p) => {
      const m = p.match(/^([^：:\s\d][^：:\d]{0,13})[：:]\s*([\s\S]+)$/);
      return m ? h('p', null, h('strong', { text: `${m[1]}：` }), m[2]) : h('p', { text: p });
    });
  }
  function renderDetail(run) {
    const assets = assetsOf(run);
    const stageMedia = h('div', { class: 'stage-media' });
    const caption = h('figcaption', { class: 'stage-caption' });
    const strip = h('ol', { class: 'strip', 'aria-label': '全部素材' });
    let current = 0;
    const show = (i) => {
      if (!assets.length) return;
      current = (i + assets.length) % assets.length;
      const a = assets[current];
      stageMedia.classList.remove('actual');
      const node = media(a, 'stage');
      if (a.kind === 'image') node.addEventListener('click', () => stageMedia.classList.toggle('actual'));
      if (a.kind === 'video') node.addEventListener('unplayable', () => node.replaceWith(h('div', { class: 'media-ph' },
        '当前浏览器无法播放此视频（H.264 MP4）。', h('br'), h('a', { href: a.path, target: '_blank', rel: 'noopener noreferrer', text: '打开原始文件 ↗' }))), { once: true });
      stageMedia.replaceChildren(node);
      const nav = assets.length > 1 ? h('span', { class: 'stage-nav' },
        h('button', { type: 'button', 'aria-label': '上一个素材', title: '上一个（←）', onclick: () => show(current - 1), text: '‹' }),
        h('button', { type: 'button', 'aria-label': '下一个素材', title: '下一个（→）', onclick: () => show(current + 1), text: '›' })) : null;
      caption.replaceChildren(h('span', { class: 'stage-index', text: `${current + 1} / ${assets.length}` }),
        h('span', { class: 'stage-label', text: a.label || KIND[a.kind] }), h('span', { class: 'stage-size', text: fmtBytes(a.bytes) }),
        h('a', { class: 'stage-open', href: a.path, target: '_blank', rel: 'noopener noreferrer', text: '原始文件 ↗' }), nav);
      [...strip.querySelectorAll('.thumb')].forEach((b, j) => b.setAttribute('aria-current', String(j === current)));
    };
    assets.forEach((a, i) => strip.append(h('li', null,
      h('button', { class: 'thumb', type: 'button', title: a.label || '', onclick: () => show(i) },
        h('span', { class: 'thumb-media', onunplayable: (e) => e.target.replaceWith(h('span', { class: 'media-ph', text: '视频' })) }, media(a, 'thumb')),
        h('span', { class: 'thumb-text' }, h('b', { text: String(i + 1) }), a.label || KIND[a.kind])))));

    const copy = h('button', { class: 'ghost', type: 'button', text: '复制链接' });
    copy.addEventListener('click', async () => {
      const url = `${location.origin}${location.pathname}#${encodeURIComponent(run.id)}`;
      try { await navigator.clipboard.writeText(url); copy.textContent = '已复制'; }
      catch (e) { window.prompt('复制此链接', url); }
      setTimeout(() => { copy.textContent = '复制链接'; }, 1600);
    });
    const list = visible().some((r) => r.id === run.id) ? visible() : state.runs;
    const idx = list.findIndex((r) => r.id === run.id);
    const prev = list[idx - 1], next = list[idx + 1];
    const title = h('h1', { tabindex: '-1', text: run.title || run.id });
    const view = [
      h('a', { class: 'back', href: '#', text: '← 全部实验' }),
      h('header', { class: 'detail-head' }, meta(run, [h('code', { class: 'run-id', text: run.id }), copy]), title, tagList(run.tags)),
      h('figure', { class: 'stage' }, stageMedia, caption),
      assets.length > 1 ? strip : null,
      h('div', { class: 'info' },
        h('section', { class: 'desc' }, h('h2', { text: '实验说明' }), descBlock(run.description)),
        h('section', { class: 'panel' }, h('h2', { text: `指标 · ${Object.keys(run.metrics || {}).length}` }), metricsTable(run.metrics))),
      (prev || next) ? h('nav', { class: 'pager', 'aria-label': '相邻实验' },
        prev ? h('a', { class: 'prev', href: `#${encodeURIComponent(prev.id)}` }, h('small', { text: '← 上一个' }), h('span', { text: prev.title || prev.id })) : null,
        next ? h('a', { class: 'next', href: `#${encodeURIComponent(next.id)}` }, h('small', { text: '下一个 →' }), h('span', { text: next.title || next.id })) : null) : null,
    ];
    if (assets.length) show(0);
    else stageMedia.append(h('div', { class: 'media-ph', text: '没有可展示的素材' }));
    state.show = assets.length > 1 ? (d) => show(current + d) : null;
    return { view, title };
  }

  /* ---------- routing ---------- */
  function route() {
    let id = '';
    try { id = decodeURIComponent(location.hash.slice(1)); } catch (e) { id = ''; }
    const run = id && state.runs.find((r) => r.id === id);
    const gallery = $('gallery-view'), detail = $('detail-view');
    const missing = id && !run ? id : '';
    if (missing !== state.missing) { state.missing = missing; renderGallery(); }
    if (run) {
      if (!gallery.hidden) state.scroll = window.scrollY;
      const { view, title } = renderDetail(run);
      detail.replaceChildren(...view.filter(Boolean));
      gallery.hidden = true; detail.hidden = false;
      document.title = `${run.title || run.id} · Code2Game Atlas`;
      window.scrollTo(0, 0);
      title.focus({ preventScroll: true });
      state.lastId = run.id;
    } else {
      detail.replaceChildren(); detail.hidden = true; gallery.hidden = false; state.show = null;
      document.title = 'Code2Game · Experiment Atlas';
      requestAnimationFrame(() => {
        window.scrollTo(0, state.scroll);
        const back = state.lastId && [...document.querySelectorAll('.card')].find((c) => c.dataset.id === state.lastId);
        if (back) back.focus({ preventScroll: true });
      });
    }
  }

  /* ---------- theme ---------- */
  const THEMES = ['auto', 'light', 'dark'];
  const THEME_ICON = { auto: '◐', light: '☼', dark: '☾' };
  const THEME_NAME = { auto: '跟随系统', light: '浅色', dark: '深色' };
  function applyTheme(t) {
    if (t === 'auto') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = t;
    const b = $('theme');
    b.textContent = THEME_ICON[t];
    b.title = `主题：${THEME_NAME[t]}（点击切换）`;
    b.setAttribute('aria-label', b.title);
    try { localStorage.setItem('c2g-theme', t); } catch (e) { /* private mode */ }
  }
  let theme = document.documentElement.dataset.theme || 'auto';
  applyTheme(theme);
  $('theme').addEventListener('click', () => { theme = THEMES[(THEMES.indexOf(theme) + 1) % THEMES.length]; applyTheme(theme); });

  /* ---------- input ---------- */
  $('search').addEventListener('input', (e) => { state.q = e.target.value; if (location.hash.length > 1) location.hash = ''; renderGallery(); });
  $('tag').addEventListener('change', (e) => { state.tag = e.target.value; renderGallery(); });
  document.addEventListener('keydown', (e) => {
    if ($('detail-view').hidden || e.altKey || e.ctrlKey || e.metaKey) return;
    const t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'SELECT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
    if (e.key === 'Escape') { location.hash = ''; }
    else if (state.show && (e.key === 'ArrowRight' || e.key === 'ArrowLeft') && !(t && t.tagName === 'VIDEO')) {
      e.preventDefault(); state.show(e.key === 'ArrowRight' ? 1 : -1);
    }
  });
  window.addEventListener('hashchange', route);

  /* ---------- load ---------- */
  async function load() {
    try {
      const res = await fetch('data/experiments.json', { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const runs = (Array.isArray(data.experiments) ? data.experiments : []).filter((r) => r && typeof r.id === 'string');
      for (const r of runs) {
        r._project = projectKey(r.id);
        r._text = [r.id, r.title, r.description, ...(r.tags || []), PROJECT_NAMES[r._project] || r._project]
          .map((x) => String(x || '')).join(' ').toLowerCase();
      }
      // colour slots follow the project in order of its first publication, so filters never repaint a project
      const first = new Map();
      for (const r of runs) {
        const t = r.created_at || '';
        if (!first.has(r._project) || t < first.get(r._project)) first.set(r._project, t);
      }
      [...first.entries()].sort((a, b) => a[1].localeCompare(b[1])).forEach(([key], i) => {
        state.projects.set(key, { key, name: PROJECT_NAMES[key] || key.toUpperCase(), slot: i < 8 ? i + 1 : 0,
          count: runs.filter((r) => r._project === key).length });
      });
      state.runs = runs.sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || '')));
      const n = state.runs.length;
      $('summary').textContent = n
        ? `${n} 个实验 · ${state.projects.size} 个项目${data.updated_at ? ` · 最近更新 ${fmtDate(data.updated_at)}` : ''}`
        : '还没有发布的实验';
      renderChips(); renderTags(); renderGallery(); route();
    } catch (err) {
      $('summary').textContent = '索引加载失败';
      $('status').textContent = '实验索引加载失败，请刷新重试。';
      console.error(err);
    }
  }
  load();
})();
