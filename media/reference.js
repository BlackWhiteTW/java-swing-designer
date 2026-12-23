'use strict';
const host = acquireVsCodeApi();
const $ = (id) => document.getElementById(id);
const normalize = (text) => text.normalize('NFKC').toLowerCase();
let examples = [],
  entries = [],
  selected,
  target = '';

function updateTarget() {
  const java = selected?.language === 'Java';
  $('insert').disabled = !target || !java;
  $('hint').textContent = !java
    ? '此範例僅供複製'
    : target
      ? '插入至 ' + target + ' 的游標位置'
      : '請在旁邊開啟 Java 檔並放置游標';
}

const historyIds = [],
  stars = new Set();
const groups = ['集合', '文字', '檔案', '流程', 'OOP', 'Swing', '資料庫', '排錯'];
const allEntries = () => [...SwingTasks.cards, ...SwingKnowledge.entries, ...examples];
function chip(parent, title, fn) {
  const b = document.createElement('button');
  b.textContent = title;
  b.onclick = fn;
  parent.append(b);
  return b;
}
function jump(mode, query = '', category = '') {
  $('collection').value = mode;
  $('search').value = query;
  switchCollection(category);
}
function quick(name) {
  jump(name === '排錯' ? 'errors' : 'tasks', '', name === '排錯' ? '' : name);
}
for (const group of groups) chip($('shortcuts'), group, () => quick(group)).dataset.group = group;
for (const [name, mode] of [
  ['最近', 'recent'],
  ['收藏', 'stars'],
]) {
  chip($('shortcuts'), name, () => jump(mode)).title = '只在本次面板保留，關閉即清除';
}
function visit(entry) {
  const pos = historyIds.indexOf(entry.id);
  if (pos >= 0) historyIds.splice(pos, 1);
  historyIds.unshift(entry.id);
  historyIds.splice(12);
  show(entry);
}
function star() {
  $('star').textContent = stars.has(selected.id) ? '★ 已收藏' : '☆ 收藏';
  $('star').setAttribute('aria-pressed', String(stars.has(selected.id)));
}
$('star').onclick = () => {
  if (stars.has(selected.id)) stars.delete(selected.id);
  else stars.add(selected.id);
  star();
  if ($('collection').value === 'stars') switchCollection();
  else $('status').textContent = '收藏與最近查看只在本次面板保留。';
};
function show(entry) {
  selected = entry;
  $('detail').hidden = !entry;
  $('empty').hidden = Boolean(entry);
  $('status').textContent = '內建離線資料 · 只插入文字，不會執行程式';
  if (!entry) return;
  star();
  for (const button of $('results').children)
    button.setAttribute('aria-pressed', String(button.dataset.id === entry.id));
  const task = !!entry.complete;
  $('categoryLabel').textContent = entry.cat + ' · ' + entry.language;
  $('categoryLabel').onclick = () =>
    jump(task ? 'tasks' : entry.owner || entry.kind ? 'api' : 'examples', '', entry.cat);
  $('title').textContent = entry.title;
  $('description').textContent = task ? entry.usage : SwingKnowledge.help(entry);
  $('contract').hidden = !task;
  $('contract').textContent = task ? entry.api + '\n' + entry.contract : '';
  $('copyClass').hidden = !task;
  $('copyImports').hidden = !(task || entry.owner);
  $('copy').textContent = task ? '複製類別內片段' : '複製程式碼';
  $('insert').textContent = task ? '預覽並插入片段' : '插入 Java';
  $('before').textContent = task ? entry.imports + '\n\nclass Recipe' + entry.id.slice(4) + ' {\n' : '';
  $('code').textContent = task
    ? entry.code
        .split('\n')
        .map((line) => '    ' + line)
        .join('\n')
    : entry.code;
  $('after').textContent = task ? '\n}' : '';
  $('place').hidden = !task;
  $('tip').textContent = entry.tip ? '常見錯誤與比較　' + entry.tip : '';
  $('source').textContent = task
    ? entry.source
    : entry.owner
      ? 'https://docs.oracle.com/javase/8/docs/api/' + entry.owner.replaceAll('.', '/') + '.html'
      : '';
  $('source').hidden = !$('source').textContent;
  const links = $('related');
  links.replaceChildren();
  if (task) {
    for (const term of entry.related.split('、')) {
      if (term.includes('://')) {
        links.append(document.createTextNode(term));
        continue;
      }
      const query = term.replace(/\(.*\)$/, '');
      if (SwingTasks.find(query).length || SwingKnowledge.find(query).length)
        chip(links, term, () => jump('all', query)).dataset.term = term;
      else links.append(document.createTextNode(term));
    }
    const categories = {
      集合: '04',
      文字: '02',
      檔案: '06',
      流程: '09',
      OOP: '05',
      Swing: '07',
      資料庫: '08',
    };
    const cat = SwingKnowledge.entries.find((e) => e.cat.startsWith(categories[entry.cat]))?.cat;
    if (cat) chip(links, '更多 API · ' + entry.cat, () => jump('api', '', cat));
    for (const card of SwingTasks.related(entry))
      chip(links, '→ ' + card.title, () => {
        jump('tasks', card.title);
        visit(card);
      }).dataset.recipe = card.id;
  } else if (entry.owner) {
    chip(links, '同類別 · ' + entry.type, () => jump('api', entry.type));
    for (const card of SwingTasks.find(entry.type + '.' + entry.name).slice(0, 3))
      chip(links, '→ ' + card.title, () => {
        jump('tasks', card.title);
        visit(card);
      });
  }
  $('detail').scrollTop = 0;
  $('completeCode').scrollLeft = 0;
  updateTarget();
}
function search() {
  const category = $('category').value,
    mode = $('collection').value,
    q = $('search')
      .value.trim()
      .replace(/^(?:java|javax)(?:\.[a-z]+)+\.(?=[A-Z])/, '');
  const tasks = ['tasks', 'errors', 'all'].includes(mode),
    extra = mode === 'all' || (mode === 'tasks' && q.trim() && !category);
  const list =
    mode === 'examples' && q.trim() && !category ? [...examples, ...SwingKnowledge.entries] : entries;
  let matches = tasks
    ? SwingTasks.find(q, category, mode === 'errors')
    : SwingKnowledge.find(q, category, list);
  if (extra) {
    const other = SwingKnowledge.find(q, category, [...examples, ...SwingKnowledge.entries]);
    const apiQuery = q.normalize('NFKC').trim().toLowerCase();
    const exact = other.filter(
      (e) => e.owner && [e.title, e.type + '.' + e.name].some((s) => normalize(s) === apiQuery),
    );
    matches = [...exact, ...matches, ...other.filter((e) => !exact.includes(e))];
  }
  $('count').textContent = matches.length + ' / ' + (extra ? allEntries().length : list.length) + ' 則';
  $('results').replaceChildren();
  for (const entry of matches) {
    const b = chip($('results'), mode === 'errors' ? entry.tip : entry.title, () => visit(entry));
    b.dataset.id = entry.id;
  }
  for (const b of $('shortcuts').children) {
    const g = b.dataset.group;
    b.setAttribute(
      'aria-pressed',
      String(
        g
          ? g === '排錯'
            ? mode === 'errors'
            : mode === 'tasks' && g === category
          : mode === (b.textContent === '最近' ? 'recent' : 'stars'),
      ),
    );
  }
  if (!matches.length) {
    const empty = $('empty');
    empty.replaceChildren();
    empty.append(
      document.createTextNode(
        mode === 'recent' || mode === 'stars'
          ? '本次面板還沒有符合的項目。點選結果或按「☆ 收藏」後再查看。'
          : '找不到相符內容。可縮短成「讀檔 排序」，或試以下任務。',
      ),
    );
    if (q.trim() && mode !== 'all') chip(empty, '取消分類並搜尋全部', () => jump('all', q));
    for (const term of ['ArrayList 排序', '讀取檔案文字到 label', '查詢結果放入 JTable'])
      chip(empty, term, () => jump('tasks', term));
  }
  $('results').scrollTop = 0;
  show(matches[0]);
}
function switchCollection(category = '') {
  const mode = $('collection').value;
  if (mode === 'recent' || mode === 'stars') {
    const ids = mode === 'recent' ? historyIds : [...stars];
    entries = ids.map((id) => allEntries().find((e) => e.id === id)).filter(Boolean);
  } else
    entries =
      mode === 'api'
        ? SwingKnowledge.entries
        : mode === 'examples'
          ? examples
          : mode === 'all'
            ? allEntries()
            : SwingTasks.cards;
  $('category').replaceChildren(new Option('全部分類', ''));
  for (const cat of new Set(entries.map((x) => x.cat))) $('category').append(new Option(cat, cat));
  $('category').value = category;
  search();
}
$('collection').onchange = () => switchCollection();

$('search').oninput = $('category').onchange = search;
$('clear').onclick = () => {
  $('search').value = $('category').value = '';
  search();
  $('search').focus();
};
for (const kind of ['copy', 'copyClass', 'copyImports', 'insert'])
  $(kind).onclick = () => {
    if (selected) host.postMessage({ kind, id: selected.id });
  };
window.addEventListener('message', ({ data }) => {
  if (data.kind === 'entries') {
    examples = data.entries;
    switchCollection();
  } else if (data.kind === 'target') {
    target = data.name;
    updateTarget();
  } else if (data.kind === 'status') $('status').textContent = data.text;
});
host.postMessage({ kind: 'ready' });
