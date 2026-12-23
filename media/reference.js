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
function show(entry) {
  selected = entry;
  $('detail').hidden = !entry;
  $('empty').hidden = Boolean(entry);
  $('status').textContent = '離線查詢 · 只插入文字，不會執行程式';
  if (!entry) return;
  for (const button of $('results').children)
    button.setAttribute('aria-pressed', String(button.dataset.id === entry.id));
  $('categoryLabel').textContent = entry.cat + '  /  ' + entry.language;
  $('title').textContent = entry.title;
  $('description').textContent = entry.aliases ? entry.desc : SwingKnowledge.help(entry);
  $('code').textContent = entry.code;
  $('tip').textContent = entry.tip || '';
  $('detail').scrollTop = 0;
  $('code').parentElement.scrollLeft = 0;
  updateTarget();
}
function search() {
  const category = $('category').value;
  const list =
    $('collection').value === 'examples' && $('search').value.trim() && !category
      ? [...examples, ...SwingKnowledge.entries]
      : entries;
  const mode = $('collection').value,
    q = $('search').value;
  const tasks = ['tasks', 'errors', 'all'].includes(mode);
  const extra = mode === 'all' || (mode === 'tasks' && q.trim() && !category);
  const matches = tasks
    ? SwingTasks.find(q, category, mode === 'errors')
    : SwingKnowledge.find(q, category, list);
  if (extra) matches.push(...SwingKnowledge.find(q, category, [...examples, ...SwingKnowledge.entries]));
  $('count').textContent =
    matches.length +
    ' / ' +
    (extra ? SwingTasks.cards.length + examples.length + SwingKnowledge.entries.length : list.length) +
    ' 則';
  $('results').replaceChildren();
  for (const entry of matches) {
    const button = document.createElement('button');
    button.dataset.id = entry.id;
    button.textContent = mode === 'errors' ? entry.tip : entry.title;
    button.onclick = () => show(entry);
    $('results').append(button);
  }
  $('results').scrollTop = 0;
  show(matches[0]);
}
function switchCollection() {
  entries =
    $('collection').value === 'examples'
      ? examples
      : $('collection').value === 'api'
        ? SwingKnowledge.entries
        : [...examples, ...SwingKnowledge.entries];
  if (['tasks', 'errors'].includes($('collection').value)) entries = SwingTasks.cards;
  if ($('collection').value === 'all') entries = [...SwingTasks.cards, ...entries];
  $('category').replaceChildren(new Option('全部分類', ''));
  for (const cat of new Set(entries.map((x) => x.cat))) $('category').append(new Option(cat, cat));
  search();
}
$('collection').onchange = switchCollection;
$('search').oninput = $('category').onchange = search;
$('clear').onclick = () => {
  $('search').value = $('category').value = '';
  search();
  $('search').focus();
};
for (const kind of ['copy', 'insert'])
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
