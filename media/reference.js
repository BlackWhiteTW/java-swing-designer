'use strict';
const host = acquireVsCodeApi();
const $ = id => document.getElementById(id);
const normalize = text => text.normalize('NFKC').toLowerCase();
let entries = [], selected, target = '';

function updateTarget() {
  const java = selected?.language === 'Java';
  $('insert').disabled = !target || !java;
  $('hint').textContent = !java ? '此範例僅供複製' : target ?
    '插入至 ' + target + ' 的游標位置' : '請在旁邊開啟 Java 檔並放置游標';
}
function show(entry) {
  selected = entry;
  $('detail').hidden = !entry;
  $('empty').hidden = Boolean(entry);
  $('status').textContent = '離線查詢 · 只插入文字，不會執行程式';
  if (!entry) return;
  for (const button of $('results').children)
    button.setAttribute('aria-pressed',String(button.dataset.id === entry.id));
  $('categoryLabel').textContent = entry.cat + '  /  ' + entry.language;
  $('title').textContent = entry.title;
  $('description').textContent = entry.desc;
  $('code').textContent = entry.code;
  $('tip').textContent = entry.tip || '';
  $('detail').scrollTop = 0;
  $('code').parentElement.scrollLeft = 0;
  updateTarget();
}
function search() {
  const category = $('category').value;
  const words = normalize($('search').value).trim().split(/\s+/).filter(Boolean);
  const matches = [];
  for (const entry of entries) {
    if (category && entry.cat !== category) continue;
    const title = normalize(entry.title+' '+entry.tags);
    const body = normalize([entry.cat,entry.code,entry.desc,entry.tip].join(' '));
    if (!words.every(w=>title.includes(w) || body.includes(w))) continue;
    matches.push({entry,score:words.filter(w=>title.includes(w)).length});
  }
  matches.sort((a,b)=>b.score-a.score);
  $('count').textContent = matches.length + ' / ' + entries.length + ' 則';
  $('results').replaceChildren();
  for (const {entry} of matches) {
    const button = document.createElement('button');
    button.dataset.id = entry.id;
    button.textContent = entry.title;
    button.onclick = () => show(entry);
    $('results').append(button);
  }
  $('results').scrollTop = 0;
  show(matches[0]?.entry);
}
$('search').oninput = $('category').onchange = search;
$('clear').onclick = () => {
  $('search').value = $('category').value = '';
  search();
  $('search').focus();
};
for (const kind of ['copy','insert']) $(kind).onclick = () => {
  if (selected) host.postMessage({kind,id:selected.id});
};
window.addEventListener('message',({data})=>{
  if (data.kind === 'entries') {
    entries = data.entries;
    for (const cat of new Set(entries.map(entry=>entry.cat)))
      $('category').append(new Option(cat,cat));
    search();
  } else if (data.kind === 'target') {
    target = data.name;
    updateTarget();
  } else if (data.kind === 'status') $('status').textContent = data.text;
});
host.postMessage({kind:'ready'});
