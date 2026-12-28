'use strict';
const app = document.getElementById('app'), bar = document.getElementById('bar');
const KEY = 'prompt_kyokasho_read_v1';
// 端末に残すのは、読み終えた番号だけ
let read = new Set();
try { read = new Set(JSON.parse(localStorage.getItem(KEY) || '[]').filter(n => LESSONS.some(l => l.n === n))); } catch (e) { /* 保存が使えなくても読める */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify([...read])); } catch (e) { /* 同上 */ } };
const el = (tag, attrs = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'on') for (const [ev, fn] of Object.entries(v)) e.addEventListener(ev, fn);
    else if (k === 'html') e.innerHTML = v;
    else if (v === true) e.setAttribute(k, '');
    else if (v !== false && v != null) e.setAttribute(k, v);
  }
  e.append(...kids.flat(3).filter(x => x != null && x !== false));
  return e;
};
const link = (t, h, cls = '') => el('a', { class: 'btn ' + cls, href: h }, t);
const bold = t => t.split('**').map((x, i) => i % 2 ? el('strong', {}, x) : x);
const chapterOf = n => CHAPTERS.find(c => c.ids.includes(n));
const h1 = (...t) => el('h1', { tabindex: -1, 'data-focus': true }, ...t);
const count = (...a) => { if (typeof countEvent === 'function') countEvent(...a); };
async function copy(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch (e) { /* 下の方法で試す */ }
  const t = el('textarea', { readonly: true, class: 'off' }); t.value = text;
  document.body.append(t); t.select(); t.setSelectionRange(0, text.length);
  let ok = false; try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
  t.remove(); return ok;
}
// 見本の文を、ふつうの文字と「押せる所」に分ける
function parse(s) {
  const out = []; let last = 0;
  for (const m of s.matchAll(/\[([^|\]]+)\|([^|\]]+)\|([^\]]+)\]/g)) {
    if (m.index > last) out.push({ t: s.slice(last, m.index) });
    out.push({ t: m[1], k: m[2], d: m[3] }); last = m.index + m[0].length;
  }
  if (last < s.length) out.push({ t: s.slice(last) });
  return out;
}

function render() {
  const h = location.hash.slice(1) || 'home', m = h.match(/^k(\d+)-([123])$/), c = h.match(/^c([1-4])$/), sc = SCENES.find(x => x.id === h);
  let page = 'home', body;
  if (m && LESSONS[m[1] - 1]) { page = 'lesson'; body = lesson(LESSONS[m[1] - 1], +m[2]); }
  else if (c) { page = 'sum'; body = chapterSum(CHAPTERS[c[1] - 1]); }
  else if (sc) { page = 'scene'; body = scenePage(sc); }
  else if (h === 'toc') { page = 'toc'; body = toc(); }
  else body = home();
  document.body.className = 'p-' + page; bar.hidden = page === 'home';
  app.replaceChildren(...body.flat().filter(Boolean)); scrollTo(0, 0);
  const f = app.querySelector('[data-focus]'); if (f && render.ran) f.focus({ preventScroll: true });
  render.ran = true;
}
addEventListener('hashchange', render);

const SHARE = 'プロンプトの書き方を、見本を分解しながら学べる教科書！\nhttps://kimagurenayatsu.github.io/prompt-kyokasho/\n#プロンプトの教科書';
function shareBox() {
  const msg = el('p', { class: 'fine', role: 'status' });
  return el('div', { class: 'share' }, el('button', { class: 'btn', type: 'button', on: { click: async () => {
    if (navigator.share) { try { await navigator.share({ text: SHARE }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    msg.textContent = await copy(SHARE) ? '紹介文をコピーしました。SNSやメッセージに貼ってください。' : '共有できませんでした。';
  } } }, '友だちに紹介する'), msg);
}
const nextLesson = () => LESSONS.find(l => !read.has(l.n));

function home() {
  const n = nextLesson();
  return [
    el('section', { class: 'cover' },
      el('div', { class: 'cover-in' },
        h1('プロンプトの', el('br'), '教科書'),
        el('div', { class: 'demo', 'aria-hidden': 'true' },
          el('p', {}, el('span', { 'data-l': '場面' }, '平日の夕飯'), 'を、', el('span', { 'data-l': '数字' }, '20分以内'), 'で。')),
        el('p', { class: 'cover-lead' }, 'どこが、なぜ効くのか。良い見本を分解しながら学ぶ、10のコツ。'),
        el('div', { class: 'cover-btn' }, n ? link(read.size ? `続きから（コツ${n.n}）` : 'コツ1から読む', `#k${n.n}-1`, 'white') : link('もう一度読む', '#k1-1', 'white'), link('目次を見る', '#toc', 'line')))),
    el('section', { class: 'about' },
      el('p', {}, '1つ3分くらい。どこから読んでも大丈夫です。ChatGPT、Gemini、Claudeなど、どのAIでも使えます。'),
      el('p', { class: 'fine' }, '無料、登録なし。読んだ所の印だけを、この端末に残します。使われた回数や、どのサイトから来たかだけを、個人がわからない形で数えています。'),
      shareBox(),
      el('p', { class: 'to-box' }, el('a', { href: 'https://kimagurenayatsu.github.io/ai-dougubako/' }, 'ほかのAIの道具を見る（AI道具箱）')))
  ];
}
function toc() {
  const n = nextLesson();
  return [
    h1('目次'), el('p', { class: 'lead' }, read.size === LESSONS.length ? '10個、全部読みました。' : `${read.size} / ${LESSONS.length} 読みました`),
    CHAPTERS.map(c => el('section', { class: 'chap' },
      el('div', { class: 'chap-h' }, el('span', { class: 'chap-n', 'aria-hidden': 'true' }, c.n), el('div', {}, el('h2', {}, el('span', { class: 'sr' }, `第${c.n}章 `), c.name), el('p', {}, c.lead))),
      el('ol', {}, c.ids.map(i => { const l = LESSONS[i - 1]; return el('li', {}, el('a', { href: `#k${i}-1`, class: n && n.n === i ? 'next' : '' }, el('i', {}, i), el('b', {}, l.title), read.has(i) ? el('em', {}, '読んだ') : null)); })),
      el('a', { class: 'sum-link', href: '#c' + c.n }, `第${c.n}章のまとめ`))),
    el('section', { class: 'chap' },
      el('div', { class: 'chap-h' }, el('span', { class: 'chap-n', 'aria-hidden': 'true' }, '付'), el('div', {}, el('h2', {}, '付録'), el('p', {}, '場面で使うプロンプト。コピーして使えます。'))),
      el('ul', {}, SCENES.map(x => el('li', {}, el('a', { href: '#' + x.id }, el('b', {}, x.title)))))),
    el('section', { class: 'after' }, el('h2', {}, '読んだら、使ってみる'),
      el('ul', {}, el('li', {}, el('a', { href: 'https://kimagurenayatsu.github.io/ai-tanomibun/' }, 'AIへの頼み文メーカー'), '：選ぶだけでプロンプトができる'), el('li', {}, el('a', { href: 'https://kimagurenayatsu.github.io/hajimete-ai/' }, 'はじめてのAI'), '：安全な使い方をクイズで学ぶ'))),
    read.size ? el('p', { class: 'center' }, el('button', { class: 'text-btn', type: 'button', on: { click: () => { read.clear(); save(); render(); } } }, '読んだ印を全部消す')) : null
  ].flat();
}
const PAGES = ['読む', '分解して見る', 'まとめ'];
function lesson(l, p) {
  const c = chapterOf(l.n), end = c.ids.at(-1) === l.n;
  const head = el('div', { class: 'l-head' },
    el('span', { class: 'big', 'aria-hidden': 'true' }, l.n),
    el('div', {}, el('p', { class: 'where' }, `第${c.n}章 ${c.name}`), h1(el('span', { class: 'sr' }, `コツ${l.n} `), l.title)));
  const nav = el('nav', { class: 'pages', 'aria-label': 'このコツのページ' }, PAGES.map((t, i) => el('a', { href: `#k${l.n}-${i + 1}`, 'aria-current': i + 1 === p ? 'page' : false }, t)));
  const back = p > 1 ? `#k${l.n}-${p - 1}` : '#toc';
  const out = [head, nav, [readPage, partsPage, sumPage][p - 1](l)];
  out.push(el('div', { class: 'foot' }, link(p > 1 ? 'もどる' : '目次へ', back), p < 3 ? link(p === 1 ? '見本を分解して見る' : 'まとめへ', `#k${l.n}-${p + 1}`, 'main') : link(end ? `第${c.n}章のまとめ` : `コツ${l.n + 1}へ`, end ? '#c' + c.n : `#k${l.n + 1}-1`, 'main')));
  if (p === 3 && !read.has(l.n)) { read.add(l.n); save(); count('kyokasho-read-' + l.n, `プロンプトの教科書：コツ${l.n}を読んだ`); if (read.size === LESSONS.length) count('kyokasho-finish', 'プロンプトの教科書：全部読んだ'); }
  return out;
}
const readPage = l => el('div', { class: 'read' },
  el('figure', {}, el('div', { class: 'fig', html: l.fig }), el('figcaption', {}, l.cap)),
  el('div', { class: 'txt' }, l.read.map(t => el('p', {}, bold(t)))));
const plain = good => parse(good).map(x => x.t).join('');
function copyBtn(text, label, cls, id, name) {
  const cp = el('button', { class: 'btn ' + cls, type: 'button', on: { click: async () => {
    const ok = await copy(text); cp.textContent = ok ? 'コピーしました' : 'コピーできませんでした';
    if (ok) count('kyokasho-copy-' + id, `プロンプトの教科書：${name}の見本をコピー`);
    clearTimeout(cp.t); cp.t = setTimeout(() => { cp.textContent = label; }, 2400);
  } } }, label);
  return cp;
}
// 見本の文と、押すと出る理由。コツと付録の両方で使う
function sampleBox(good, title, cp) {
  const parts = parse(good), hot = parts.filter(x => x.k);
  let cur = 0;
  const note = el('div', { class: 'why', role: 'status' });
  const btns = hot.map((x, i) => el('span', { role: 'button', tabindex: 0, class: 'hot', on: { click: () => pick(i, 1), keydown: e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(i, 1); } } } }, x.t));
  const step = el('button', { class: 'btn small', type: 'button', on: { click: () => pick((cur + 1) % hot.length, 1) } });
  function pick(i, user) {
    cur = i; btns.forEach((b, j) => b.setAttribute('aria-pressed', i === j));
    note.replaceChildren(el('b', {}, hot[i].k), el('p', {}, hot[i].d));
    step.textContent = i + 1 < hot.length ? `次の線へ（${i + 1} / ${hot.length}）` : `最初の線へ（${hot.length} / ${hot.length}）`;
    // 説明が下のボタンに隠れるときだけ、見える所まで動かす
    if (user) { const over = step.getBoundingClientRect().bottom + 12 - app.querySelector('.foot').getBoundingClientRect().top; if (over > 0) scrollBy({ top: over, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }
  }
  pick(0);
  let k = 0;
  return el('section', { class: 'good' }, el('h2', {}, el('span', { 'aria-hidden': 'true' }, '○'), title), el('p', { class: 'tip' }, '線の所を押すと、効く理由が出ます。'),
    el('div', { class: 'sample' }, parts.map(x => x.k ? btns[k++] : x.t)), note, el('div', { class: cp ? 'two' : 'one' }, step, cp));
}
const partsPage = l => el('div', { class: 'parts' },
  el('section', { class: 'bad' }, el('h2', {}, el('span', { 'aria-hidden': 'true' }, '✕'), l.n === 10 ? 'もったいない使い方' : 'もったいないプロンプト'), el('p', { class: 'q' }, l.bad), el('p', {}, l.why)),
  sampleBox(l.good, '良いプロンプト', copyBtn(plain(l.good), '見本をコピー', 'small', l.n, `コツ${l.n}`)));
// 付録：場面で使うプロンプト。#kenka のように、動画の概要欄などから直接開ける
const scenePage = x => [
  el('div', { class: 'l-head' }, el('span', { class: 'big', 'aria-hidden': 'true' }, '付'), el('div', {}, el('p', { class: 'where' }, '付録　場面で使うプロンプト'), h1(x.title))),
  el('p', { class: 'scene-lead' }, x.lead),
  el('div', { class: 'parts' }, sampleBox(x.good, x.head || 'そのまま使えるプロンプト'),
    el('section', {}, el('h2', {}, '使い方'), el('div', { class: 'fig', html: x.how }))),
  el('div', { class: 'foot' }, link('目次へ', '#toc'), copyBtn(plain(x.good), 'プロンプトをコピー', 'main', x.id, x.title))
];
const sumPage = l => el('div', { class: 'sumup' }, el('div', { class: 'card' }, el('p', { class: 'card-k' }, l.key)),
  el('ul', { class: 'points' }, parse(l.good).filter(x => x.k).map(x => el('li', {}, el('b', {}, x.k), el('span', {}, x.t.replace(/\n/g, ' '))))));
function chapterSum(c) {
  const next = CHAPTERS[c.n];
  return [
    el('div', { class: 'l-head' }, el('span', { class: 'big', 'aria-hidden': 'true' }, c.n), el('div', {}, el('p', { class: 'where' }, `第${c.n}章 ${c.name}`), h1('この章のまとめ'))),
    el('ol', { class: 'cards' }, c.ids.map(i => { const l = LESSONS[i - 1]; return el('li', { class: 'card' }, el('a', { href: `#k${i}-1` }, `コツ${i}　${l.title}`), el('p', { class: 'card-k' }, l.key)); })),
    next ? null : el('p', { class: 'note' }, 'これで最後の章です。次に何かを頼むとき、どれか1つだけ試してみてください。'),
    next ? null : shareBox(),
    el('div', { class: 'foot' }, link('目次へ', '#toc'), next ? link(`第${next.n}章へ`, `#k${next.ids[0]}-1`, 'main') : link('頼み文メーカーで試す', 'https://kimagurenayatsu.github.io/ai-tanomibun/', 'main'))
  ];
}
render();
