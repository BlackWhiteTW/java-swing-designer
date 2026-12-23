'use strict';
// Shared between the extension host and the local Webview.
(function (root) {
  const types = {
    JLabel: [110, 30, '標籤'], JTextField: [160, 30, ''],
    JButton: [110, 36, '按鈕'], JTextArea: [240, 120, ''],
    JComboBox: [150, 32], JCheckBox: [130, 30, '核取'],
    JRadioButton: [130, 30, '選項'], JTable: [360, 160], JPanel: [300, 130],
    JPasswordField: [160,30], JList: [160,100]
  };
  const actions = ['JPasswordField','JButton','JTextField','JComboBox','JRadioButton','JCheckBox'];
  const reserved = new Set(('abstract assert boolean break byte case catch char class const continue default do double else enum extends final finally float for goto if implements import instanceof int interface long native new package private protected public return short static strictfp super switch synchronized this throw throws transient try void volatile while true false null _ var yield record sealed permits when String Object JFrame JScrollPane SwingUtilities ButtonGroup GridLayout Dimension WindowConstants ActionEvent Override java javax serialVersionUID').split(' ').concat(Object.keys(types)));
  const check = (ok, reason) => { if (!ok) throw new Error(reason); };
  const string = (v, max = 4096) => typeof v === 'string' && v.length <= max;
  function label(v) {
    check(string(v) && !/^<html>/i.test(v), '文字最多 4096 字，不支援 HTML 標籤模式');
  }
  function identifier(v) {
    check(string(v, 64) && /^[a-zA-Z][a-zA-Z0-9_]*$/.test(v) && !reserved.has(v),
      '名稱須以英文字母開頭，限 64 位英數及底線，避開 Java 關鍵字與產生器使用的類名');
  }
  function number(v, min, max, key) {
    check(Number.isInteger(v) && v >= min && v <= max, key + ' 須為 ' + min + ' 至 ' + max + ' 的整數');
  }
  function fields(obj, allowed) {
    check(obj && typeof obj === 'object' && !Array.isArray(obj) &&
      Object.keys(obj).every(k => allowed.includes(k)), '設計中有不支援的欄位或結構');
  }
  const logic=(typeof module!=='undefined'?require('./logic'):root.SwingLogic).create(identifier,actions);
  function validate(d) {
    fields(d, ['version','className','title','width','height','components','windowEvent','teachingComments','state','database','methods','links']);
    check(d.teachingComments===undefined || typeof d.teachingComments==='boolean','教學註解開關需為布林值');
    check(d.windowEvent===undefined || typeof d.windowEvent==='boolean','視窗事件格式錯誤');
    check(Array.isArray(d.components) && d.components.length<=150,'最多 150 個元件');
    check(d.components.filter(c=>c?.defaultButton).length<=1,'只能設定一個預設按鈕');
    check(d.version === 1, '僅支援 version 1');
    identifier(d.className);
    check(!/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(d.className), '請避開 Windows 保留檔名');
    check(string(d.title, 128), '視窗標題最多 128 字');
    number(d.width, 160, 3000, '畫布寬');
    number(d.height, 100, 2000, '畫布高');
    const names = new Set([d.className]);
    const panels = new Set(), selectedGroups=new Set();
    for (const c of d.components) {
      check(c && typeof c.type === 'string' && Object.hasOwn(types, c.type), '無法辨識的 Swing 元件');
      const keys = ['type','name','x','y','w','h','parent','region'];
      check(c.region===undefined||['NORTH','WEST','CENTER','EAST','SOUTH'].includes(c.region),'無效的方位');
      keys.push('enabled','background','keyEvent');
      keys.push('keyTyped','logic','closing');
      const flags=['closing','enabled','keyEvent','keyTyped'];
      if (['JCheckBox','JRadioButton','JComboBox'].includes(c.type)) {
        keys.push('itemEvent','itemFilter');check(c.itemFilter===undefined||['both','selected','deselected'].includes(c.itemFilter),'無效的 Item 篩選');flags.push('itemEvent');
      }
      if (c.type==='JTextArea') {keys.push('wrap');flags.push('wrap');}
      if (c.type==='JButton') {keys.push('defaultButton');flags.push('defaultButton');}
      if (['JTextField','JPasswordField','JLabel','JButton'].includes(c.type)) {
        keys.push('align');
        check(c.align===undefined || ['LEFT','CENTER','RIGHT'].includes(c.align),'不支援的對齊方式');
      }
      if (c.type!=='JPanel') {
        keys.push('foreground','fontFamily','fontSize','bold','italic');
        flags.push('bold','italic');
        if (c.fontFamily!==undefined)
          check(string(c.fontFamily,64) && /^[\p{L}\p{N}][\p{L}\p{M}\p{N} ._-]*$/u.test(c.fontFamily) &&
            c.fontFamily.trim()===c.fontFamily, '字型名稱限 1 至 64 字，請使用文字、數字、空格或 ._-');
        if (c.fontSize!==undefined) number(c.fontSize,6,96,'字級');
      }
      for (const key of ['foreground','background']) if (c[key]!==undefined)
        check(string(c[key],7) && /^#[0-9a-f]{6}$/i.test(c[key]),'顏色格式須為 #RRGGBB');
      if (['JTextArea','JTextField','JPasswordField'].includes(c.type)) {
        keys.push('documentEvent'); flags.push('documentEvent');
      }
      if (['JTextArea','JTextField','JPasswordField','JTable','JComboBox'].includes(c.type)) {
        keys.push('editable');flags.push('editable');
      }
      if (['JCheckBox','JRadioButton'].includes(c.type)) {
        keys.push('selected');flags.push('selected');
        if (c.type==='JRadioButton' && c.selected) {
          check(!selectedGroups.has(c.group),'同一群組只能預選一個單選按鈕');
          selectedGroups.add(c.group);
        }
      }
      for (const key of flags) check(c[key]===undefined || typeof c[key]==='boolean',key+' 需為布林值');
      identifier(c.name);
      check(!names.has(c.name), '名稱重複 ' + c.name);
      names.add(c.name);
      if (c.type === 'JPanel') {
        keys.push('columns','layout');
        check(c.layout===undefined || ['GridLayout','FlowLayout','BorderLayout','BoxLayout.X','BoxLayout.Y'].includes(c.layout),'不支援的面板配置');
        number(c.columns, 1, 12, '面板欄數');
        panels.add(c.name);
      }
      if (types[c.type].length > 2) {
        keys.push('text');
        if (c.text !== undefined) label(c.text);
      }
      if (['JComboBox','JTable','JList'].includes(c.type)) {
        keys.push('items');
        check(Array.isArray(c.items) && c.items.length > 0 && c.items.length <= 100, '請輸入 1 到 100 行');
        if (c.type!=='JTable') {
          keys.push('selectedIndex');
          if (c.selectedIndex!==undefined) number(c.selectedIndex,-1,c.items.length-1,'初始選項');
        }
        c.items.forEach(v => { label(v); check(string(v,128) && !/[\r\n]/.test(v),'每項限單行 128 字'); });
      }
      if (actions.includes(c.type)) {
        keys.push('action');
        check(c.action === undefined || typeof c.action === 'boolean', '事件開關格式錯誤');
      }
      if (c.type === 'JRadioButton') {
        keys.push('group');
        check(string(c.group, 64) && c.group.trim(), '請輸入 1 到 64 字的群組名稱');
      }
      fields(c, keys);
      number(c.w, 20, 3000, '寬');
      number(c.h, 20, 2000, '高');
      number(c.x, 0, c.parent ? 3000 : d.width - c.w, 'X（請確認元件未超出畫布）');
      number(c.y, 0, c.parent ? 2000 : d.height - c.h, 'Y（請確認元件未超出畫布）');
    }
    for (const c of d.components) check(c.parent === undefined || panels.has(c.parent), '容器必須是已存在的 JPanel');
    const regions=new Set(),byName=new Map(d.components.map(c=>[c.name,c]));
    for(const c of d.components){
      let p=c,depth=0;
      while(p.parent){check(++depth<=12,'容器循環或超過 12 層');p=byName.get(p.parent)}
      if(byName.get(c.parent)?.layout==='BorderLayout'){
        const id=c.parent+':'+(c.region||'CENTER');
        check(!regions.has(id),'BorderLayout 方位重複，請改選空位');regions.add(id);
      }
    }
    if(d.database!==undefined)logic.blocks.database(d.database);
    (typeof module!=='undefined'?require('./links'):root.SwingLinks).validate(d,identifier);
    if(d.state!==undefined)check(Array.isArray(d.state),'狀態應為清單');
    logic.blocks.globals(d,identifier);logic.blocks.methods(d,identifier);
    check(d.components.filter(c=>c.logic?.closing).length<=1,'只需選一個元件組裝視窗關閉事件');
    for (const c of d.components) logic.programs(d,c);
    // setText synchronously fires the target's DocumentListener, including indirect writes.
    const pending=new Set(), checked=new Set();
    const programs=new Map(d.components.map(c=>[c.name,[c.logic?.document,c.logic?.item,c.type==='JComboBox'&&c.logic?.action].filter(Boolean).flat()]));
    function follow(name) {
      if (!programs.get(name) || checked.has(name)) return;
      check(!pending.has(name),'DocumentListener 循環回寫「'+name+'」，請改用其他目的元件');
      pending.add(name);
      for(const rule of d.links||[]) if(rule.sources.some(s=>s.id===name&&s.event==='document')){
        for(let next=rule;next;next=d.links.find(x=>x.name===next.after)){
          if(!['enabled','visible'].includes(next.kind))for(const t of next.targets)follow(t);
        }
      }
      logic.walk(programs.get(name),step=>{if (step.op==='show') follow(step.target);
        if (step.op==='output') follow(step.text);
        if (step.op==='append') follow(step.area);
        if (step.op==='select') follow(step.check);
        if (step.op==='query') follow(step.results);if(['clearText','clearChoice','replaceOptions','chooseIndex'].includes(step.op))follow(step.text||step.choice);if(step.targets)for(const t of step.targets)follow(t.name);});
      pending.delete(name);
      checked.add(name);
    }
    for (const c of d.components) follow(c.name);
    check(JSON.stringify(d).length <= 350000, '設計資料過大，請減少文字或項目');
    return d;
  }
  const api = {types, actions, validate, logic,identifier,
    blank: () => ({version:1, className:'MainForm', title:'我的視窗', width:600, height:360, components:[]}),
    encode: d => JSON.stringify(validate(d), null, 2) + '\n',
    decode: s => validate(JSON.parse(s.replace(/^\uFEFF/, '')))};
  if (typeof module !== 'undefined') module.exports = api;
  else root.SwingModel = api;
})(globalThis);
