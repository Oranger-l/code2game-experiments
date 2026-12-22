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
  // Only known, reviewed renders have condition sheets. Keys are content digests,
  // independent of gallery order, local paths, labels and the current UI language.
  const refRun='c2g-ocbind-reference-20261222-v1';
  const refKeys={
    "n6a": "3a02151787401719adccb0c8b37049d9437c02ef412d97fced6d394de127f76f",
    "n6bg": "5ee3b90bab3d02221b84753aeb2390cf6b1d73d388ea564ef4b7f2d7969c8235",
    "n7a": "82dc84d59a31534c65dca9b08a9e61d90e54a89351c71fee92826ee1df825d13",
    "n7bg": "635c5e30efd0d8ece54faadcba722a69301e592bc3f7882fa844928fb8e19d37",
    "pa": "ea0784515329ae63c0757c8e3f5decd89b4bcf089114b27f5bc32552de724677",
    "pb": "4791f722d406431e1ef61fad09b2b2b913ffc473d1a23ad01e1dcf83cc3bbac5",
    "pbg": "23063d41c8fea192034327495ef1d28f72d158c1ec5c719eaf0b718f1b4d6635",
    "turn": "56cd27c7e5dc3120870d388fdc01a2cb248cbc9f8af103a8737409dc2610ec56",
    "c3a": "aa076a681731687936ff8ffd7edd36c52a14a51a603f6533b437f0e407073bfd",
    "c3b": "f5af39b77fa6e649252c3f5e546004a461c8376e1ff12d6a63ea243ab3d0ee49",
    "c3bg": "ea3f664e093a72600667e7fc1f1249c10c19f9dcce27e359fca92d000aad0fcb",
    "c4a": "8b3e754fc65c059810d062ed054fd45e238b0941e4645a3991845f0d679d6f5b",
    "c4bg": "fb880710223d398ab94f7473e9417a4f8297268861d60a23f4f967ec31e95567",
    "c5a": "bcf9eef77dee726b3b2b38907b566d30cae3dcec94da858d70f424a104a325cf",
    "c5bg": "ca106d50de949c2cc920b0774f1fa2638a27b16e8297b13096a56b043c212a0a"
};
  const refRecipes={
    "3ff86ab038857bf897dd984809a4a7d1c9e2b255352c94eb588edcfedb227965": "snow",
    "2bff674d02674c0dc4d104bfd42801e4693a6034625735bb439364a0ea61d0d5": "snow",
    "5c6354b807f7c35d39f39069ee479903a036aac87f608c2fa8b8f1aa4828fa54": "bridge",
    "af6e02a11ec64d678a5980fe7d153128e35b146073104a55199c68125eb14ea1": "bridge",
    "e0dea284a3385fe0d967402107b97b96041bff14ffcc71cda252da51a57ae72c": "palace",
    "ffadf5e42d27efb4fa86e9b76092aa4c9e4e4ddc8ef9300667ea1db71d5b4c61": "follow",
    "4512af3f0b970522480aea8b854845c0eb8ab5879709eea8af9d9833df49b6ec": "turn",
    "3259e237f426aed14d054ebf4bdaa5a852f781ce3b68be3192b3ef896e0614fb": "ftPalace",
    "f8f958d0e018ffe7f3d97eda47b97c416aee4d6ec481e47181b4b081440abaa6": "turn",
    "f547dca89753d090d3e88990b8381941d416f3237569b7567d7258f4251efb2e": "ftMirror",
    "5161b533bbbae2dfe2dde6f30a250be36da7b38a8f61ec27b97237c4a41f4e0d": "ftTemple",
    "56df53261118c180440d54673f3faeb2ed34265150a7390efdef277e753c4476": "ftTown",
    "d0a1f95b42575b31e54bdea8921579480f4b4aa62faea7d2fa0bde771c8cf9a4": "mvpGlobal",
    "e6cdff69cbdfa555045a90faf8dc8c13c71b1923842439e3d28d3069f7534448": "mvpFollow",
    "caf3ebc0713f66cc0d354a446a1440cf165fe66de38622e3bb5496c784500f9e": "turnMvp",
    "f618933089c617870a4a13f109f812dcf0370ff0dfab6f5bcc1ab3fd5e848f8c": "turntable"
};
  function bindReferences(a,video,aside) {
    const kind=refRecipes[a.sha256];
    const album=state.runs.find(r=>r.id===refRun);
    if (!kind || !album || a.kind!=='video') return;
    const paths=new Map(assetsOf(album).filter(x=>x.kind==='image').map(x=>[x.sha256,x.path]));
    const url=id=>paths.get(refKeys[id]);
    if (!Object.keys(refKeys).every(url)) return;

    const sequence={
      ftPalace:['原始配对','交换路由','交换参考图','跟拍 B'],
      ftMirror:['原始配对','交换路由','交换参考图','跟拍 B'],
      ftTemple:['全景','跟拍 A'], ftTown:['单图 · 行走','四视图 · 转身']
    }[kind];
    const angles=['0°','90°','180°','270°'];
    const rail=h('div',{class:'ref-rail'}), slot=h('div',{class:'ref-slot'});
    const small=h('span',{text:'点图放大'});
    const top=h('div',{class:'ref-head'},h('b',{text:'Reference'}),small);
    aside.replaceChildren(top,slot,rail);
    aside.hidden=false;
    const detail=(key,title)=>{
      const played=!video.paused;
      video.pause();
      const dialog=h('dialog',{class:'ref-lightbox','aria-label':title});
      const close=h('button',{type:'button',text:'关闭 ×',onclick:()=>dialog.close()});
      dialog.append(h('div',{class:'ref-lighttitle'},h('b',{text:title}),close),h('img',{src:url(key),alt:title}));
      dialog.addEventListener('keydown',e=>e.stopPropagation());
      dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
      dialog.addEventListener('close',()=>{dialog.remove();if(played && video.isConnected) video.play().catch(()=>{})},{once:true});
      document.body.append(dialog); dialog.showModal();
    };
    const tile=(key,label,multi=false)=>{
      const caption=multi ? label+' · '+angles.join('  /  '):label;
      return h('button',{type:'button',class:'ref-pic'+(multi?' ref-four':''),title:caption+' · 点击放大',
        'aria-label':'放大 '+caption,onclick:()=>detail(key,caption)},
        h('span',{class:'ref-name',text:label}),h('img',{src:url(key),alt:caption}),
        multi?h('div',{class:'ref-yaws'},angles.map(v=>h('span',{text:v}))):null);
    };
    // For simultaneous contrasts the user selects a column without seeking.
    let selected=0;
    const columns=kind==='palace'?['左 · 原始','中 · 换路由','右 · 换图']:kind==='mvpFollow'?['常规组','右下 · 换路由']:null;
    if (columns) columns.forEach((label,i)=>rail.append(h('button',{type:'button',text:label,
      onclick:()=>{selected=i;sync()}})));
    const len=158/24;
    if (sequence) sequence.forEach((label,i)=>rail.append(h('button',{type:'button',text:label,
      title:'跳至 '+(i*len).toFixed(2)+' 秒',onclick:()=>{video.currentTime=i*len+.01;sync()}})));
    let last=-1;
    function sync(){
      // The compact LoRA clips use 79 frames at 12 Hz per comparison.
      const idx=sequence?Math.min(sequence.length-1,Math.floor((video.currentTime+1e-5)/len)):selected;
      if (idx===last || !aside.contains(slot)) return;
      last=idx;
      Array.from(rail.children).forEach((b,i)=>b.setAttribute('aria-pressed',String(i===idx)));
      let cards=[],hint='';
      const pair=(x,y,bg)=>{cards=[tile(x,'角色 A'),tile(y,'角色 B'),tile(bg,'背景')]};
      if (kind==='snow') {
        cards=[tile('n6a','A · Greystone',true),tile('n6bg','背景 · 全景')];
        hint='Mid 与 Bare 使用相同的四视图。';
      } else if (kind==='bridge') {
        cards=[tile('n7a','A · Quantum'),tile('n7bg','背景 · A 机位')];
        hint='人物只输入正面图。对照背部的背包和衣着。';
      } else if (kind==='turntable') {
        cards=[tile('turn','Aegis-IV · 四视图',true)];
        hint='转台展示参考资产本身。';
      } else if (['turn','turnMvp'].includes(kind)) {
        cards=[tile('turn','角色 A · Aegis-IV',true),tile('pa','角色 B'),tile('pbg','背景')];
        hint=kind==='turnMvp'?'单视图对照只用 0°。留意 A 转身后的披风。':'看 A 的品红披风是否误画到 B 身上。';
      } else if (columns) {
        pair(idx?'pb':'pa',idx?'pa':'pb','pbg');
        hint=kind==='palace'?['左栏目标为 A 红、B 蓝。选栏查看期望配对。','中栏只交换绑定路由，输入图片顺序不变。','右栏交换输入图片，目标为 A 蓝、B 红。'][idx]
          :idx?'右下角将两张图分配给对方。':'其余使用图片的栏位保持常规配对。';
      } else if (kind==='ftTemple' || kind==='ftTown') {
        const town=kind==='ftTown',turn=town && idx===1;
        cards=[tile(turn?'turn':town?'c5a':'c4a',turn?'角色 A · Aegis-IV':'角色 A',turn),tile(town?'c5bg':'c4bg','背景')];
        hint=turn?'本段改用四个方向的盔甲图。':'背景参考保持不变。';
      } else if (kind==='ftMirror' || kind==='ftPalace') {
        const k=kind==='ftMirror'?'c3':'p', swapped=(idx===1 || idx===2);
        pair(k+(swapped?'b':'a'), k+(swapped?'a':'b'), k+'bg');
        hint=['当前显示原始配对。','显示交换后的目标。Zing 列沿用原配对。','两张人物输入图对调，文本不变。','跟随 B，恢复原始配对。'][idx];
      } else {
        pair('pa','pb','pbg');
        hint=kind==='follow'?'跟拍 B。背景参考来自全景机位。':'按原始 A、B 配对。纯文本对照不使用图片。';
      }
      slot.replaceChildren(h('div',{class:'ref-grid'+(cards.length===3?' three':'')},cards),h('p',{text:hint}));
    }
    sync();
    if (sequence) {
      video.addEventListener('seeking',sync);video.addEventListener('timeupdate',sync);
      if(video.requestVideoFrameCallback) {
        const tick=()=>{if (video.isConnected && aside.contains(slot)) {sync();video.requestVideoFrameCallback(tick)}};
        video.requestVideoFrameCallback(tick);
      }
    }
  }

  function renderDetail(run) {
    const assets = assetsOf(run);
    const stageMedia = h('div', { class: 'stage-media' });
    const refs=h('aside',{class:'refs',hidden:true,'aria-label':'参考图与目标角色'});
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
      refs.replaceChildren(); refs.hidden=true;
      if (a.kind==='video') bindReferences(a,node,refs);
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
      run.id===refRun ? h('nav',{class:'ref-jumps','aria-label':'关联视频'},
        h('a',{href:'#c2g-ocbind-rope-20261222-stage0-v2',text:'观看 v2 视频 ↗'}),
        h('a',{href:'#c2g-ocbind-rope-lora-ft-20261215-v1',text:'查看 LoRA 微调 ↗'}),
        h('a',{href:'#c2g-ocbind-rope-mvp-20261214-v1',text:'查看原型 ↗'})) : null,
      h('figure', { class: 'stage' }, h('div',{class:'stage-flex'},stageMedia,refs), caption),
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
