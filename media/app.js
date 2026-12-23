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
  multi.clear();const before = design;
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
function linkEvent(){
  const source=current(),before=design;
  if(!source||$('links'))return;
  openLinks(design,source,links=>{
    if(before!==design)throw Error('設計變更，請重開連動');
    change(()=>{design.links=links});
  },()=>host.postMessage({kind:'controller',design}));
}
function editEvent() {
  const c=current();
  if (!c || !SwingModel.logic.available(c).length || $('composer')) return;
  SwingComposer.open(design,c,(next,methods)=>change(()=>{
    if(methods.length)design.methods=methods;
    design.components[design.components.indexOf(c)]=next;
  }),()=>$('save').click(),linkEvent);
}
function select(name) {
  if (!design) return;
  multi.clear();selected = name;
  render();
  SwingPreview.reveal();
  canvas.focus({preventScroll:true});
}
function remove() {
  if (!current()) return;
  change(() => {
    const removed=new Set([selected]);
    for(let i=0;i<12;i++)for(const c of design.components)if(removed.has(c.parent))removed.add(c.name);
    design.components=design.components.filter(c=>!removed.has(c.name));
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
// Try free space below or beside existing controls for palette clicks only.
function place(c) {
  const widgets=design.components.filter(item=>!item.parent);
  const free=(x,y)=>x+c.w<=design.width && y+c.h<=design.height && !widgets.some(other=>
    x<other.x+other.w && x+c.w>other.x && y<other.y+other.h && y+c.h>other.y);
  if (free(c.x,c.y)) return;
  const xs=[20,...widgets.map(item=>snap(item.x+item.w+10)),0];
  const ys=[20,...widgets.map(item=>snap(item.y+item.h+10)),0];
  for (const x of new Set(xs)) for (const y of new Set(ys)) {
    if (free(x,y)) {c.x=x;c.y=y;return;}
  }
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
    if (x===undefined && y===undefined) place(c);
    if (text !== undefined) c.text = text;
    if (type === 'JButton') c.action = true;
    if (type === 'JRadioButton') c.group = 'group1';
    if (type === 'JPanel') c.columns = 2;
    if (type === 'JComboBox' || type==='JList') c.items = ['選項 1','選項 2'];
    if (type === 'JTable') c.items = ['欄位 A','欄位 B','欄位 C'];
    design.components.push(c);
    multi.clear();selected = c.name;
  });
  canvas.focus({preventScroll:true});
}
function duplicate() {
  const original=current();
  if (!original) return;
  change(()=>{
    const copy=clone(original);
    const stem=copy.name.replace(/\d+$/,'').slice(0,59);
    let n=1;
    while (design.components.some(item=>item.name===stem+n) || design.className===stem+n) n++;
    copy.name=stem+n;
    SwingModel.logic.rename(copy,original.name,copy.name);
    delete copy.defaultButton;
    if (copy.type==='JRadioButton') copy.selected=false;
    if (!copy.parent) {copy.x+=20;copy.y+=20;fit(copy);}
    design.components.push(copy);
    selected=copy.name;
  });
  canvas.focus({preventScroll:true});
}
const icons = ['Aa','▭','▣','☰','▾','☐','◉','▦','⊞','••','☷'];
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
// Pointer capture and rebuilding on selection can replace the DOM target between clicks.
let lastTap;
function tap(item,e) {
  if (lastTap && item===lastTap.item && e.timeStamp-lastTap.time<500 &&
      Math.hypot(e.clientX-lastTap.x,e.clientY-lastTap.y)<5) {
    lastTap=null;
    editEvent();
  } else lastTap={item,time:e.timeStamp,x:e.clientX,y:e.clientY};
}
function widget(c,parent) {
  const el = node('div',parent);
  el.dataset.name = c.name;
  el.title = c.type + ' · ' + c.name;
  el.className = 'widget ' + c.type + (c.name === selected || multi.has(c.name) ? ' selected' : '');
  if (!c.parent) rect(el,c);
  else if(parent.classList.contains('border'))el.style.gridArea=c.region||'CENTER';
  else if (parent.classList.contains('flow')||parent.classList.contains('box')) {
    el.style.width=c.w+'px'; el.style.height=c.h+'px';
  }
  if (c.defaultButton) el.style.boxShadow='inset 0 0 0 2px #1477df';
  if (c.wrap) {el.style.whiteSpace='pre-wrap';el.style.overflowWrap='anywhere';}
  if (c.align) el.style.justifyContent={LEFT:'start',CENTER:'center',RIGHT:'end'}[c.align];
  if (c.enabled===false) el.classList.add('disabled');
  if (c.foreground) el.style.color=c.foreground;
  if (c.background) el.style.background=c.background;
  if (c.fontFamily || c.fontSize || c.bold!==undefined || c.italic!==undefined) {
    const fonts={Dialog:'sans-serif',DialogInput:'monospace',Monospaced:'monospace',
      Serif:'serif',SansSerif:'sans-serif'};
    const name=c.fontFamily||'Dialog';
    el.style.fontFamily=Object.hasOwn(fonts,name)?fonts[name]:'"'+name+'", sans-serif';
    el.style.fontSize=(c.fontSize||14)+'px';
    el.style.fontWeight=c.bold?'bold':'normal';
    el.style.fontStyle=c.italic?'italic':'normal';
  }
  if (c.type === 'JPanel') {
    const children = design.components.filter(child => child.parent === c.name);
    if (c.layout==='FlowLayout') el.classList.add('flow');
    el.style.gridTemplateColumns = 'repeat(' + c.columns + ',minmax(0,1fr))';
    el.style.gridAutoRows = 'minmax(0,1fr)';
    if(c.layout==='BorderLayout'){
      el.classList.add('border');el.style.gridTemplateColumns='auto 1fr auto';
    }
    if(c.layout?.startsWith('Box')){
      el.classList.add('box');el.style.flexDirection=c.layout.endsWith('X')?'row':'column';
    }
    if (!children.length) el.textContent = c.name;
    children.forEach(child => widget(child,el));
  } else if (c.type === 'JTable') {
    c.items.forEach(value => {
      const header=node('span',el,value);
      if (c.background) header.style.background=c.background;
    });
  } else if (c.type==='JList') {
    c.items.forEach((value,i)=>node('span',el,value).classList.toggle('chosen',i===c.selectedIndex));
  } else {
    const prefix = c.type === 'JCheckBox' ? (c.selected?'☑  ':'☐  ') : c.type === 'JRadioButton' ? (c.selected?'●  ':'○  ') : '';
    el.textContent = prefix + (c.items?.[c.selectedIndex??0] ?? c.text ?? '');
  }
  if (selected === c.name && !c.parent) node('i',el).className = 'handle';
  el.ondblclick=e=>{
    e.stopPropagation();
    if (!drag && !e.target.classList.contains('handle')) {
      select(c.name);
      editEvent();
    }
  };
  el.onpointerdown = e => {
    e.stopPropagation();
    if (e.button !== 0 || drag) return;
    e.preventDefault();
    if(e.ctrlKey||e.metaKey)return toggleGroup(c);
    multi.clear();
    if (c.parent) {select(c.name);tap(c,e);return;}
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
  const {result,moved,resize} = drag;
  drag = null;
  if (moved || resize) {
    lastTap=null;
    change(() => Object.assign(current(),result));
  } else {
    render();
    tap(current(),e);
  }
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
    if (kind === 'checkbox') input.checked = target[key] ?? (key==='enabled' || (key==='editable' && c.type!=='JComboBox'));
    else input.value = key === 'items' ? target.items.join('\n') : target[key] ?? '';
    input.onchange = () => change(() => {
      let v = input.value;
      if (kind === 'number') v = input.valueAsNumber;
      if (kind === 'checkbox') v = input.checked;
      if (key === 'items') v = v.split('\n');
      if (key==='items' && c.selectedIndex>=v.length) delete c.selectedIndex;
      if (key==='defaultButton' && v) for(const other of design.components) delete other.defaultButton;
      if (key==='selected' && v && c.type==='JRadioButton') {
        for (const other of design.components)
          if (other.type==='JRadioButton' && other.group===c.group && other!==c) other.selected=false;
      }
      if (key==='name' && c.type==='JPanel' && !v) throw Error('面板需有名稱');
      if (key === 'name') {
        for (const child of design.components) {
          if (child.parent === c.name) child.parent = v;
          SwingModel.logic.rename(child,c.name,v);
        }
        SwingLinks.rename(design,c.name,v);
        selected = v;
      }
      if(key==='parent' && design.components.find(x=>x.name===v)?.layout==='BorderLayout')
        c.region=['CENTER','NORTH','WEST','EAST','SOUTH'].find(r=>!design.components.some(x=>x.parent===v&&(x.region||'CENTER')===r));
      if(key==='layout' && v==='BorderLayout')
        design.components.filter(x=>x.parent===c.name).forEach((x,i)=>x.region=['CENTER','NORTH','WEST','EAST','SOUTH'][i]);
      if (key === 'parent' && !v) {
        delete c.parent;
        fit(c);
      } else target[key] = v;
    }, ['name','parent','items','layout'].includes(key));
    input.onkeydown = e => { if (e.key === 'Enter' && kind !== 'textarea') input.blur(); };
    return input;
  }
  if (!c) {
    field('Java 類別','className');
    field('視窗標題','title');
    field('寬','width','number');
    field('高','height','number');
    field('WindowAdapter · 關閉 ','windowEvent','checkbox');
    return;
  }
  node('strong',box,c.type);groupTools(box,c);
  if (SwingModel.logic.available(c).length) {
    if(SwingLinks.triggers(c.type).length){
      const links=node('button',box,'連動／用 Java 編寫');
      links.id='link';links.className='primary';links.onclick=linkEvent;
    }
    const compose=node('button',box,c.logic?'編輯事件步驟':'組裝事件邏輯');
    compose.id='compose';
    compose.className='primary';
    compose.onclick=editEvent;
  }
  field('Java 變數名','name');
  const view=node('button',box,'查看對應 Java →');
  view.id='view-java';
  view.onclick=()=>SwingPreview.mode(window.innerWidth<660?'code':'split');
  SwingPreview.guide(box,c);
  field('容器','parent','select', [['','JFrame'], ...design.components
    .filter(item => item.type === 'JPanel'&&item!==c).map(p => [p.name,p.name])]);
  if(design.components.find(x=>x.name===c.parent)?.layout==='BorderLayout')
    field('方位','region','select',['CENTER','NORTH','WEST','EAST','SOUTH'].map(r=>[r,r])).value=c.region||'CENTER';
  if (!c.parent) {
    for (const [key,title] of Object.entries({x:'X',y:'Y',w:'寬',h:'高'})) field(title,key,'number');
  } else if (design.components.find(item=>item.name===c.parent).layout!=='GridLayout' && design.components.find(item=>item.name===c.parent).layout) {
    field('寬','w','number'); field('高','h','number');
  } else node('small',box,'GridLayout 自動排列');
  if (types[c.type].length > 2) field('文字','text',c.type === 'JTextArea' ? 'textarea':'text');
  if (c.items) field(c.type === 'JTable' ? '欄名（每行一個）':'選項（每行一個）','items','textarea');
  if (c.type === 'JPanel') {
    field('配置','layout','select',['GridLayout','FlowLayout','BorderLayout','BoxLayout.X','BoxLayout.Y'].map(x=>[x,x])).value=c.layout||'GridLayout';
    if (!c.layout||c.layout==='GridLayout') field('格線欄數','columns','number');
  }
  if (c.type === 'JRadioButton') field('互斥群組','group');
  if (['JRadioButton','JCheckBox'].includes(c.type)) field('初始勾選 ','selected','checkbox');
  if (['JComboBox','JList'].includes(c.type)) {
    const input=field('初始選項','selectedIndex','select',[[-1,'未選取'],...c.items.map((value,i)=>[i,value])]);
    input.value=c.selectedIndex??(c.type==='JComboBox'?0:-1);
    input.onchange=()=>change(()=>{c.selectedIndex=Number(input.value);},false);
  }
  field('啟用 ','enabled','checkbox');
  if (c.type==='JButton') field('預設按鈕 ','defaultButton','checkbox');
  if (c.type==='JTextArea') field('自動換行 ','wrap','checkbox');
  if (['JTextField','JPasswordField','JLabel','JButton'].includes(c.type))
    field('水平對齊','align','select',[['LEFT','靠左'],['CENTER','置中'],['RIGHT','靠右']]).value=c.align||(c.type==='JButton'?'CENTER':'LEFT');
  if (['JTextField','JPasswordField','JTextArea','JComboBox','JTable'].includes(c.type))
    field('可編輯 ','editable','checkbox');
  const section=title=>node('h3',box,title);
  section('外觀');
  if (c.type!=='JPanel') {
    const family=field('字型（可自訂）','fontFamily');
    family.placeholder='預設字型';
    const list=node('datalist',box);
    list.id='fonts';
    for(const name of ['Dialog','DialogInput','SansSerif','Serif','Monospaced','Microsoft JhengHei','Consolas'])
      node('option',list).value=name;
    family.setAttribute('list',list.id);
    const size=field('字級','fontSize','number');
    size.min=6;size.max=96;size.placeholder='6–96';
    for (const input of [family,size]) {
      const apply=input.onchange;
      input.onchange=()=>input.value===''?change(()=>{delete c[input===family?'fontFamily':'fontSize'];},false):apply();
    }
    for (const [title,key] of [['粗體 ','bold'],['斜體 ','italic']])
      field(title,key,'checkbox').parentElement.className='half';
  }
  function color(title,key,initial) {
    const label=node('label',box,title);
    const row=node('span',label);
    row.className='colors';
    const picker=node('input',row);
    picker.type='color'; picker.id='pick-'+key; picker.value=c[key]||initial;
    picker.setAttribute('aria-label',title+'選色器');
    const hex=node('input',row);
    hex.type='text'; hex.id='prop-'+key; hex.placeholder='#RRGGBB'; hex.value=c[key]||'';
    hex.setAttribute('aria-label',title+'色碼');
    picker.onchange=()=>{hex.value=picker.value;hex.onchange();};
    hex.onchange=()=>change(()=>{
      const value=hex.value.trim();
      if (value) {c[key]=value;picker.value=value;} else {delete c[key];picker.value=initial;}
    },false);
    hex.onkeydown=e=>{if (e.key==='Enter') hex.blur();};
  }
  if (c.type!=='JPanel') color('文字色','foreground','#172436');
  color('背景色','background','#ffffff');
  node('button',box,'還原預設外觀').onclick=()=>change(()=>{
    for (const key of ['foreground','background','fontFamily','fontSize','bold','italic']) delete c[key];
  });
  section('事件');
  if (actions.includes(c.type)) field('ActionListener ','action','checkbox');
  if (['JComboBox','JCheckBox','JRadioButton'].includes(c.type)) {
    field('ItemListener ','itemEvent','checkbox');
    field('Item 篩選（原事件）','itemFilter','select',[['both','選取及取消'],['selected','只選取'],['deselected','只取消']]).value=c.itemFilter||'both';
  }
  field('KeyAdapter · 放開按鍵 ','keyEvent','checkbox');
  field('KeyAdapter · 輸入字元 ','keyTyped','checkbox');
  if (['JTextField','JPasswordField','JTextArea'].includes(c.type))
    field('DocumentListener ','documentEvent','checkbox');
  node('button',box,c.type==='JPanel'?'複製空面板 · Ctrl+D':'複製元件 · Ctrl+D').onclick=duplicate;
  node('button',box,c.type === 'JPanel' ? '刪除面板及子元件':'刪除元件').onclick = remove;
}
function render(rebuild = true) {
  const c = current();
  if (!c) selected = '';
  $('teaching-comments').disabled=false;
  $('teaching-comments').checked=design.teachingComments!==false;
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
    button.onclick = e => name&&(e.ctrlKey||e.metaKey)?toggleGroup(design.components.find(c=>c.name===name)):select(name);
  }
  branch('', 'JFrame · ' + design.className);
  for (const item of design.components.filter(item => !item.parent)) {
    widget(item,canvas);
    branch(item.name,'　' + item.name);
    function descendants(parent,indent){
      for(const child of design.components.filter(x=>x.parent===parent)){
        branch(child.name,indent+'↳ '+child.name);descendants(child.name,indent+'　')
      }
    }
    descendants(item.name,'　　');
  }
  if (rebuild) {
    properties(c);
    if ($('properties').dataset.owner!==selected) $('properties').scrollTop=0;
    $('properties').dataset.owner=selected;
  }
  tree.querySelector('.active')?.scrollIntoView?.({block:'nearest'});
  SwingPreview.update();
  status(c ? c.name + '　·　' + (c.parent ? '由面板排列':'拖動調整位置，右下角調整大小') :
    design.className + '.java　·　' + design.components.length + ' 個元件　·　匯出至設計檔所在資料夾');
}
$('teaching-comments').onchange=()=>change(()=>{
  // Omission is the default, so switching back on preserves the original v1 schema.
  if ($('teaching-comments').checked) delete design.teachingComments;
  else design.teachingComments=false;
},false);
$('snap').onchange = () => design && render();
$('title').onclick = () => select('');
$('undo').onclick = () => restoreEdit(undo,redo);
$('redo').onclick = () => restoreEdit(redo,undo);
$('project').onclick=()=>design&&projectSettings(design,d=>change(()=>{design=d}));
for (const kind of ['save','export','run']) $(kind).onclick = () => {
  if (design) host.postMessage({kind,design});
};
document.addEventListener('keydown', e => {
  if (!design || drag || $('links') || $('composer')) return;
  const key = e.key.toLowerCase();
  const mod = e.ctrlKey || e.metaKey;
  if (mod && key === 's') {
    e.preventDefault();
    document.activeElement.blur();
    $('save').click();
    return;
  }
  if (e.target.matches('input,textarea,select')) return;
  if ((e.target.closest('#java') || $('studio').dataset.mode==='code') &&
      !(mod && ['z','y'].includes(key))) return;
  if (e.key==='Enter' && e.target===canvas) {editEvent();return;}
  if (mod && key==='d' && current()) {
    e.preventDefault();e.stopPropagation();duplicate();return;
  }
  const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
  if (!mod && Array.isArray(delta) && current() && !current().parent) {
    e.preventDefault();
    const step=e.shiftKey?10:1;
    change(()=>{const item=current(); item.x+=delta[0]*step;item.y+=delta[1]*step;fit(item);});
    return;
  }
  if (mod && (key === 'z' || key === 'y')) {
    e.preventDefault();
    e.stopPropagation();
    $(key === 'y' || e.shiftKey ? 'redo' : 'undo').click();
  } else if (e.key === 'Delete') remove();
  else if (e.key === 'Escape') select('');
});
window.addEventListener('message', e => {
  const m = e.data;
  if(m.kind==='schema')$('settings')?.showSchema(m.data);
  if (m.kind==='load' || m.kind==='invalid') {SwingComposer.close();$('settings')?.remove();multi.clear()}
  if (m.kind === 'load') {
    design = validate(m.design);
    $('save').disabled = $('export').disabled = false;
    undo.length = redo.length = 0;
    drag = null;
    render();
  } else if (m.kind === 'invalid') {
    design = null;
    SwingPreview.reset();
    undo.length = redo.length = 0;
    for (const id of ['save','export','undo','redo','teaching-comments']) $(id).disabled = true;
    $('title').textContent = $('size').textContent = '';
    drag = null;
    for (const id of ['canvas','tree','properties']) $(id).replaceChildren();
    status('讀取失敗，請用文字編輯器修正設計檔。' + m.error,true);
  } else if (m.kind === 'status') {
    status(m.text);
    if ($('logic-status') && $('logic-status').textContent==='正在複製事件方法…')
      $('logic-status').textContent=m.text;
  }
});
SwingPreview.reset();
SwingPreview.mode(window.innerWidth>=1100?'split':'design');
host.postMessage({kind:'ready'});
