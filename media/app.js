'use strict';
const host = acquireVsCodeApi();
const {types, actions, validate} = SwingModel;
const $ = id => document.getElementById(id);
const canvas = $('canvas');
const clone = obj => structuredClone(obj);
let design, selected = '', drag;
const undo = [], redo = [];
function status(text, error = false) {
  $('status').textContent = text;
  $('status').classList.toggle('error', error);
}
function node(tag, parent, text) {
  const el = document.createElement(tag);
  if (text !== undefined) el.textContent = text;
  parent.append(el);
  return el;
}
function current() {
  return design.components.find(c => c.name === selected);
}
function restoreEdit(from, to) {
  if (!design || !from.length || drag) return;
  const before = design;
  to.push({design,selected});
  ({design,selected} = from.pop());
  host.postMessage({kind:'edit', before, design});
  render();
}
function change(update, rebuild = true) {
  if (!design) return;
  const before = clone(design);
  const old = selected;
  try {
    update();
    validate(design);
  } catch (e) {
    design = before;
    selected = old;
    render();
    status(e.message, true);
    return;
  }
  if (JSON.stringify(before) !== JSON.stringify(design)) {
    undo.push({design:before, selected:old});
    if (undo.length > 60) undo.shift();
    redo.length = 0;
    host.postMessage({kind:'edit', before, design});
  }
  render(rebuild);
}
function select(name) {
  if (!design) return;
  selected = name;
  render();
  canvas.focus({preventScroll:true});
}
function remove() {
  if (!current()) return;
  change(() => {
    design.components = design.components.filter(c => c.name !== selected && c.parent !== selected);
    selected = '';
  });
}
const limit = (n, max, min = 0) => Math.max(min, Math.min(max, n));
function snap(n) {
  return $('snap').checked ? Math.round(n/10)*10 : Math.round(n);
}
function fit(c) {
  c.w = Math.min(design.width, c.w);
  c.h = Math.min(design.height, c.h);
  c.x = limit(c.x, design.width - c.w);
  c.y = limit(c.y, design.height - c.h);
}
function add(type,x,y) {
  if (!design || !Object.hasOwn(types,type)) return;
  change(() => {
    const base = type[1].toLowerCase() + type.slice(2);
    let index = 1;
    while (design.components.some(c => c.name === base + index) || design.className === base + index) index++;
    const [w,h,text] = types[type];
    const offset = 20 + design.components.length * 20 % 180;
    const c = {type,name:base + index, x:snap(x ?? offset), y:snap(y ?? offset),w,h};
    fit(c);
    if (text !== undefined) c.text = text;
    if (type === 'JButton') c.action = true;
    if (type === 'JRadioButton') c.group = 'group1';
    if (type === 'JPanel') c.columns = 2;
    if (type === 'JComboBox') c.items = ['選項 1','選項 2'];
    if (type === 'JTable') c.items = ['欄位 A','欄位 B','欄位 C'];
    design.components.push(c);
    selected = c.name;
  });
  canvas.focus({preventScroll:true});
}
const icons = ['Aa','▭','▣','☰','▾','☐','◉','▦','⊞'];
Object.keys(types).forEach((type,i) => {
  const btn = node('button',$('palette'));
  node('b',btn,icons[i]);
  btn.append(type);
  btn.title = type;
  btn.draggable = true;
  btn.onclick = () => add(type);
  btn.ondragstart = e => e.dataTransfer.setData('text/plain',type);
});
canvas.ondragover = e => e.preventDefault();
canvas.ondrop = e => {
  e.preventDefault();
  const r = canvas.getBoundingClientRect();
  add(e.dataTransfer.getData('text/plain'), e.clientX-r.left, e.clientY-r.top);
};
canvas.onpointerdown = e => { if (e.target === canvas) select(''); };
function rect(el,c) {
  Object.assign(el.style,{left:c.x+'px',top:c.y+'px',width:c.w+'px',height:c.h+'px'});
}
function widget(c,parent) {
  const el = node('div',parent);
  el.dataset.name = c.name;
  el.title = c.type + ' · ' + c.name;
  el.className = 'widget ' + c.type + (c.name === selected ? ' selected' : '');
  if (!c.parent) rect(el,c);
  if (c.type === 'JPanel') {
    const children = design.components.filter(child => child.parent === c.name);
    el.style.gridTemplateColumns = 'repeat(' + c.columns + ',minmax(0,1fr))';
    el.style.gridAutoRows = 'minmax(0,1fr)';
    if (!children.length) el.textContent = c.name;
    children.forEach(child => widget(child,el));
  } else if (c.type === 'JTable') {
    c.items.forEach(value => node('span',el,value));
  } else {
    const prefix = c.type === 'JCheckBox' ? '☐  ' : c.type === 'JRadioButton' ? '○  ' : '';
    el.textContent = prefix + (c.items?.[0] ?? c.text ?? '');
  }
  if (selected === c.name && !c.parent) node('i',el).className = 'handle';
  el.onpointerdown = e => {
    e.stopPropagation();
    if (e.button !== 0 || drag) return;
    e.preventDefault();
    if (c.parent) return select(c.name);
    // Blurring an edited property can rebuild every widget during this event.
    const index = design.components.indexOf(c);
    const resize = e.target.classList.contains('handle');
    canvas.focus({preventScroll:true});
    const item = design.components[index];
    if (!item) return;
    selected = item.name;
    const live = canvas.querySelector('[data-name="' + selected + '"]');
    if (!live || item.parent) return select(selected);
    drag = {x:e.clientX,y:e.clientY, resize, original:clone(item),
      result:clone(item), el:live, id:e.pointerId};
    canvas.setPointerCapture(e.pointerId);
    canvas.querySelectorAll('.selected').forEach(n => n.classList.remove('selected'));
    live.classList.add('selected');
  };
}
document.addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return;
  const {original:o,result:r} = drag;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  if (Math.abs(dx)+Math.abs(dy)<3 && !drag.moved) return;
  drag.moved = true;
  if (drag.resize) {
    r.w = limit(snap(o.w+dx),design.width-o.x,20);
    r.h = limit(snap(o.h+dy),design.height-o.y,20);
  } else {
    r.x = limit(snap(o.x+dx),design.width-o.w);
    r.y = limit(snap(o.y+dy),design.height-o.h);
  }
  rect(drag.el,r);
  status(r.name + '　(' + r.x + ', ' + r.y + ')　' + r.w + ' × ' + r.h);
});
document.addEventListener('pointerup', e => {
  if (!drag || e.pointerId !== drag.id) return;
  const {result} = drag;
  drag = null;
  change(() => Object.assign(current(),result));
});
document.addEventListener('pointercancel', () => { if (drag) { drag=null; render(); } });

function properties(c) {
  const box = $('properties');
  box.replaceChildren();
  const target = c || design;
  function field(title,key,kind = 'text', choices = []) {
    const label = node('label',box,title);
    if (kind === 'number') label.className = 'half';
    const input = node(['textarea','select'].includes(kind) ? kind : 'input',label);
    if (input.tagName === 'INPUT') input.type = kind;
    input.id = 'prop-' + key;
    for (const [value,name] of choices) node('option',input,name).value = value;
    if (kind === 'checkbox') input.checked = Boolean(target[key]);
    else input.value = key === 'items' ? target.items.join('\n') : target[key] ?? '';
    input.onchange = () => change(() => {
      let v = input.value;
      if (kind === 'number') v = input.valueAsNumber;
      if (kind === 'checkbox') v = input.checked;
      if (key === 'items') v = v.split('\n');
      if (key === 'name') {
        for (const child of design.components) if (child.parent === c.name) child.parent = v;
        selected = v;
      }
      if (key === 'parent' && !v) {
        delete c.parent;
        fit(c);
      } else target[key] = v;
    }, key === 'parent');
    input.onkeydown = e => { if (e.key === 'Enter' && kind !== 'textarea') input.blur(); };
  }
  if (!c) {
    field('Java 類別','className');
    field('視窗標題','title');
    field('寬','width','number');
    field('高','height','number');
    return;
  }
  node('strong',box,c.type);
  field('元件名稱','name');
  if (c.type !== 'JPanel') field('容器','parent','select', [['','JFrame'], ...design.components
    .filter(item => item.type === 'JPanel').map(p => [p.name,p.name])]);
  if (!c.parent) {
    for (const [key,title] of Object.entries({x:'X',y:'Y',w:'寬',h:'高'})) field(title,key,'number');
  } else node('small',box,'GridLayout 自動排列');
  if (types[c.type].length > 2) field('文字','text',c.type === 'JTextArea' ? 'textarea':'text');
  if (c.items) field(c.type === 'JTable' ? '欄名（每行一個）':'選項（每行一個）','items','textarea');
  if (c.type === 'JPanel') field('格線欄數','columns','number');
  if (c.type === 'JRadioButton') field('互斥群組','group');
  if (actions.includes(c.type)) field('ActionListener ','action','checkbox');
  node('button',box,c.type === 'JPanel' ? '刪除面板及子元件':'刪除元件').onclick = remove;
}
function render(rebuild = true) {
  const c = current();
  if (!c) selected = '';
  $('undo').disabled = !undo.length;
  $('redo').disabled = !redo.length;
  $('title').textContent = design.title;
  $('title').style.width = canvas.style.width = design.width+'px';
  canvas.style.height = design.height+'px';
  canvas.classList.toggle('plain',!$('snap').checked);
  $('size').textContent = design.width + ' × ' + design.height;
  canvas.replaceChildren();
  const tree = $('tree');
  tree.replaceChildren();
  function branch(name,caption) {
    const button = node('button',tree,caption);
    button.classList.toggle('active',name === selected);
    button.title = caption;
    button.onclick = () => select(name);
  }
  branch('', 'JFrame · ' + design.className);
  for (const item of design.components.filter(item => !item.parent)) {
    widget(item,canvas);
    branch(item.name,'　' + item.name);
    if (item.type === 'JPanel') {
      for (const child of design.components.filter(child => child.parent === item.name))
        branch(child.name,'　　↳ ' + child.name);
    }
  }
  if (rebuild) properties(c);
  status(c ? c.name + '　·　' + (c.parent ? '由面板排列':'拖動調整位置，右下角調整大小') :
    design.className + '.java　·　' + design.components.length + ' 個元件　·　匯出至設計檔所在資料夾');
}
$('snap').onchange = () => design && render();
$('title').onclick = () => select('');
$('undo').onclick = () => restoreEdit(undo,redo);
$('redo').onclick = () => restoreEdit(redo,undo);
for (const kind of ['save','export']) $(kind).onclick = () => {
  if (design) host.postMessage({kind,design});
};
document.addEventListener('keydown', e => {
  if (!design || drag) return;
  const key = e.key.toLowerCase();
  const mod = e.ctrlKey || e.metaKey;
  if (mod && key === 's') {
    e.preventDefault();
    document.activeElement.blur();
    $('save').click();
    return;
  }
  if (e.target.matches('input,textarea,select')) return;
  if (mod && (key === 'z' || key === 'y')) {
    e.preventDefault();
    e.stopPropagation();
    $(key === 'y' || e.shiftKey ? 'redo' : 'undo').click();
  } else if (e.key === 'Delete') remove();
  else if (e.key === 'Escape') select('');
});
window.addEventListener('message', e => {
  const m = e.data;
  if (m.kind === 'load') {
    design = validate(m.design);
    $('save').disabled = $('export').disabled = false;
    undo.length = redo.length = 0;
    drag = null;
    render();
  } else if (m.kind === 'invalid') {
    design = null;
    undo.length = redo.length = 0;
    for (const id of ['save','export','undo','redo']) $(id).disabled = true;
    $('title').textContent = $('size').textContent = '';
    drag = null;
    for (const id of ['canvas','tree','properties']) $(id).replaceChildren();
    status('讀取失敗，請用文字編輯器修正設計檔。' + m.error,true);
  } else if (m.kind === 'status') status(m.text);
});
host.postMessage({kind:'ready'});
