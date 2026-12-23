'use strict';
// Run the real extension and Webview scripts with a small VS Code API double.
// jsdom simulates the DOM, not Electron layout, pointer capture or the OS.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const Module = require('node:module');
const {test} = require('node:test');
const {JSDOM} = require('jsdom');
const root = path.resolve(process.argv[2] || path.join(__dirname,'..'));
const uri = file => ({scheme:'file', path:file, fsPath:file, toString:()=>file, with:opts=>uri(opts.path)});
const commands = new Map(), errors = [];
const dir = fs.mkdtempSync(path.join(os.tmpdir(),'swing-ui-'));
const file = path.join(dir,'Form.swing.json');
const target = path.join(dir,'MainForm.java');
const group = {tabs:[]};
let sidebar, provider, listener, document, panel, win, receive, clipboard;
const $ = selector => win.document.querySelector(selector);
const wait = async predicate => {
  for (let i=0;i<1500;i++) {
    if (predicate()) return;
    await new Promise(resolve=>setTimeout(resolve,10));
  }
  assert.fail('timeout: '+predicate+' '+errors.join(', '));
};
function makePanel() {
  let dispose;
  const view = {
    cspSource:'https://test.invalid',
    asWebviewUri:resource=>resource,
    onDidReceiveMessage:fn=>{receive=fn;},
    postMessage:async data=>{
      win.dispatchEvent(new win.MessageEvent('message',{data:structuredClone(data)}));
      return true;
    },
    set html(html) {
      assert(!html.includes('{{'));
      assert.match(html,/connect-src 'none'/);
      const dom = new JSDOM(html,{runScripts:'outside-only'});
      win = dom.window;
      win.structuredClone = structuredClone;
      win.acquireVsCodeApi = ()=>({postMessage:m=>receive(structuredClone(m))});
      for (const script of win.document.scripts) {
        assert(script.nonce && html.includes("'nonce-"+script.nonce+"'"));
        require('node:vm').runInContext(fs.readFileSync(script.getAttribute('src'),'utf8'),dom.getInternalVMContext());
      }
    }
  };
  panel = {webview:view,onDidDispose:fn=>{dispose=fn;},dispose(){dispose?.();win.close();},reveal(){}};
  return panel;
}
function openDoc(resource) {
  let text = fs.readFileSync(resource.fsPath,'utf8');
  return {uri:resource,getText:()=>text,positionAt:n=>n,isDirty:false,
    update(next) {
      text=next;
      this.isDirty=true;
      listener({document:this,contentChanges:[{}]});
    },
    async save(){ fs.writeFileSync(resource.fsPath,text); this.isDirty=false; return true; }};
}
const api = {
  Uri:{file:uri,joinPath:(resource,...parts)=>uri(path.join(resource.fsPath,...parts))},
  TreeItemCollapsibleState:{None:0},
  TreeItem:class {constructor(label,collapsibleState){Object.assign(this,{label,collapsibleState});}},
  ThemeIcon:class {constructor(id){this.id=id;}},
  TabInputText:class {}, TabInputCustom:class {}, Range:class {},
  WorkspaceEdit:class {replace(resource,range,text){this.text=text;}},
  commands:{
    registerCommand:(name,fn)=>commands.set(name,fn),
    async executeCommand(command,resource,viewType){
      assert.equal(command,'vscode.openWith');
      assert.equal(viewType,'swingDesigner.editor');
      document=openDoc(resource);
      group.activeTab={input:Object.assign(new api.TabInputCustom(),{uri:resource,viewType})};
      await provider.resolveCustomTextEditor(document,makePanel());
    }
  },
  window:{
    tabGroups:{activeTabGroup:group,close:tab=>{group.tabs=group.tabs.filter(t=>t!==tab);}},
    registerTreeDataProvider:(id,tree)=>{
      sidebar={id,tree};
      return {dispose(){sidebar=undefined;}};
    },
    registerCustomEditorProvider:(id,p)=>{provider=p;},
    showSaveDialog:async()=>uri(path.join(dir,'Form')),
    showOpenDialog:async()=>[uri(file)],
    showErrorMessage:s=>errors.push(s),
    showTextDocument:async resource=>{assert.equal(path.dirname(resource.fsPath),dir);},
    createWebviewPanel:()=>makePanel()
  },
  workspace:{
    getConfiguration:()=>({inspect:()=>({})}),
    onDidChangeTextDocument:fn=>{listener=fn;return {dispose:()=>{listener=null;}};},
    applyEdit:async edit=>{document.update(edit.text);return true;}
  },
  env:{clipboard:{writeText:async text=>{clipboard=text;}}},
  ViewColumn:{Beside:-2,Active:-1}
};
const original = Module._load;
Module._load = function(id,...args){return id==='vscode'?api:original.call(this,id,...args);};
const extension = require(path.join(root,require(path.join(root,'package.json')).main));
const activate = () => extension.activate({extensionUri:uri(root), subscriptions:[],
  globalState:{get:()=>false,update:async()=>{}}});
const command = name=>{
  const id='swingDesigner.'+name;
  const manifest=require(path.join(root,'package.json'));
  assert(manifest.contributes.commands.some(item=>item.command===id && item.title),'missing palette entry '+id);
  return commands.get(id)();
};
function fill(selector,value,event='change') {
  const input=$(selector);
  input.value=value;
  input.dispatchEvent(new win.Event(event));
}
test.after(()=>{Module._load=original;fs.rmSync(dir,{recursive:true,force:true});});

test('first startup with existing text tab → designer preview',async()=>{
  const u=uri(path.join(root,'examples/Enrollment.swing.json'));
  api.window.activeTextEditor={document:openDoc(u)};
  group.activeTab={input:Object.assign(new api.TabInputText(),{uri:u})};
  group.tabs=[group.activeTab];
  await activate();
  await wait(()=>win && $('.JButton') && !group.tabs.length);
  assert.equal($('#title').textContent,'選課登記');
  assert.equal($('.JButton').textContent,'登記');
  panel.dispose();
  api.window.activeTextEditor=undefined;
});
test('startup leaves dirty, invalid and user-associated files alone',async()=>{
  const u=uri(path.join(root,'examples/Enrollment.swing.json'));
  const doc=openDoc(u);
  api.window.activeTextEditor={document:doc};
  const tab={input:Object.assign(new api.TabInputText(),{uri:u})};
  group.activeTab=tab;
  group.tabs=[tab];
  const config=api.workspace.getConfiguration;
  api.workspace.getConfiguration=()=>({inspect:()=>({globalValue:{'*.swing.json':'default'}})});
  await activate();
  assert.equal(group.activeTab,tab);
  api.workspace.getConfiguration=config;
  doc.isDirty=true;
  await activate();
  assert.equal(group.activeTab,tab);
  doc.isDirty=false;
  doc.getText=()=>'{';
  await activate();
  assert.equal(group.activeTab,tab);
  api.window.activeTextEditor=undefined;
});

function sidebarItems() {
  const {tree}=sidebar;
  return tree.getChildren().map(row=>tree.getTreeItem(row));
}
function clickTool(label) {
  const item=sidebarItems().find(row=>row.label===label);
  assert(item?.command, 'missing sidebar action: '+label);
  return commands.get(item.command.command)(...(item.command.arguments || []));
}

test('Activity Bar → registered native tools, edition and event guidance',()=>{
  const {contributes,main,version}=require(path.join(root,'package.json'));
  const [container]=contributes.viewsContainers.activitybar;
  assert.equal(container.title,'Java Swing Designer');
  assert.match(fs.readFileSync(path.join(root,container.icon),'utf8'),/viewBox="0 0 24 24"/);
  const [view]=contributes.views[container.id];
  assert.equal(view.id,sidebar.id);
  assert.equal(view.type || 'tree','tree');
  const rows=sidebarItems();
  for (const row of rows) {
    assert(row.iconPath instanceof api.ThemeIcon && row.tooltip);
    assert.equal(row.collapsibleState,api.TreeItemCollapsibleState.None);
    assert.deepEqual(sidebar.tree.getChildren(row),[]);
    if (row.command) {
      assert(commands.has(row.command.command));
      assert(contributes.commands.some(c=>c.command===row.command.command));
    }
  }
  assert.deepEqual(rows.filter(row=>row.command).map(row=>row.command.command),
    ['new','open','reference','library','access'].map(name=>'swingDesigner.'+name));
  const hints=rows.filter(row=>!row.command);
  assert.equal(hints.length,2);
  assert.equal(hints[0].label,'事件與程式邏輯');
  assert.match(hints[0].tooltip,/選取.*組裝事件邏輯/);
  assert.equal(hints[1].label,(main.startsWith('./enhanced/')?'Enhanced ':'Standard ')+version);
});

test('New → drop → properties → undo/redo → save → Open → export without overwrite',async()=>{
  await clickTool('建立 Swing 設計');
  await wait(()=>$('#prop-className'));
  const canvas=$('#canvas');
  const drop = new win.MouseEvent('drop',{clientX:113,clientY:66,cancelable:true});
  Object.defineProperty(drop,'dataTransfer',{value:{getData:()=>'JButton'}});
  canvas.dispatchEvent(drop);
  assert.equal($('.JButton').style.left,'110px');
  fill('#prop-name','submit');
  fill('#prop-text','確認 < & "');
  $('#undo').click();
  assert.equal($('.JButton').textContent,'按鈕');
  $('#redo').click();
  $('#save').click();
  await wait(()=>$('#status').textContent.includes('已儲存'));
  const [button]=JSON.parse(fs.readFileSync(file,'utf8')).components;
  assert.deepEqual([button.name,button.text,button.x,button.y],['submit','確認 < & "',110,70]);
  panel.dispose();
  await clickTool('開啟 .swing.json');
  await wait(()=>$('.JButton'));
  assert.equal($('.JButton').textContent,button.text);
  $('#export').click();
  await wait(()=>$('#status').textContent.includes('已匯出'));
  assert.match(fs.readFileSync(target,'utf8'),/submit.addActionListener\(this::on_submit\)/);
  assert.deepEqual(errors,[]);
  fs.appendFileSync(target,'// keep\n');
  $('#export').click();
  await wait(()=>errors.length);
  assert.match(errors.shift(),/未覆寫/);
  assert.ok(fs.readFileSync(target,'utf8').endsWith('// keep\n'));
  panel.dispose();
});

test('commit on blur while dragging, resize, invalid JSON recovery and queued export',async()=>{
  await command('open');
  await wait(()=>$('.JButton'));
  $('#tree button:nth-child(2)').click();
  const canvas=$('#canvas');
  canvas.setPointerCapture=()=>assert(canvas.isConnected);
  const input=$('#prop-name');
  input.focus();
  input.onblur=()=>fill('#prop-name','confirm');
  const pointer=(type,x,y)=>Object.assign(new win.MouseEvent(type,{clientX:x,clientY:y}),{pointerId:1});
  function drag(handle,x,y){
    const down=pointer('pointerdown',0,0);
    Object.defineProperty(down,'target',{value:handle});
    handle.closest('.widget').onpointerdown(down);
    win.document.dispatchEvent(pointer('pointermove',x,y));
    win.document.dispatchEvent(pointer('pointerup',x,y));
  }
  drag($('.JButton'),20,30);
  assert.equal($('.JButton').style.top,'100px');
  assert.equal($('#prop-name').value,'confirm');
  drag($('.JButton .handle'),30,24);
  assert.equal($('.JButton').style.width,'140px');
  $('#save').click();
  await wait(()=>$('#status').textContent.includes('已儲存'));
  const valid=document.getText();
  document.update('{');
  assert($('#export').disabled && $('#save').disabled && $('#undo').disabled);
  assert.equal($('#canvas').childElementCount,0);
  document.update(valid);
  assert(!$('#export').disabled);
  $('#title').click();
  fill('#prop-className','Revised');
  $('#export').click();
  await wait(()=>$('#status').textContent.includes('已匯出'));
  assert.match(fs.readFileSync(path.join(dir,'Revised.java'),'utf8'),/confirm.setBounds\(130, 100, 140, 60\)/);
  assert.deepEqual(errors,[]);
  panel.dispose();
});

test('offline reference: filters, copy, insert and guard rails',async()=>{
  if(!sidebar)await activate();
  let active, visibility;
  const inserted=[];
  const ui=api.window;
  api.SnippetString=class {appendText(text){ this.text=text;return this; }};
  const dest={document:{uri:uri(target),languageId:'java'},selections:[{}],selection:{isEmpty:true,active:77},
    async insertSnippet(snippet,position){assert.equal(position,77);inserted.push(snippet.text);return true;}};
  ui.activeTextEditor=dest;
  ui.visibleTextEditors=[dest];
  ui.onDidChangeActiveTextEditor=fn=>{active=fn;return {dispose(){active=null;}};};
  ui.onDidChangeVisibleTextEditors=fn=>{visibility=fn;return {dispose(){visibility=null;}};};
  const savedPanel=ui.createWebviewPanel;
  let aside;
  ui.createWebviewPanel=(type,title,column,options)=>{
    assert.equal(type,'swingDesigner.reference');aside=column;
    return savedPanel(type,title,column,options);
  };
  await clickTool('Java 速查');
  ui.createWebviewPanel=savedPanel;
  await wait(()=>$('#insert') && !$('#insert').disabled);
  assert.equal(aside,api.ViewColumn.Beside);
  const count=()=>$('#results').children.length;
  assert.equal(count(),51);
  for(const card of require(path.join(root,'media/tasks')).cards){
    $('[data-id="'+card.id+'"]').click();
    assert.equal($('#completeCode').textContent,card.complete);
    assert($('#description').textContent && $('#contract').textContent && $('#tip').textContent);
    assert.equal($('#source').textContent,card.source);
  }
  for(const name of ['集合','文字','檔案','流程','OOP','Swing','資料庫','排錯']){
    $('#shortcuts [data-group="'+name+'"]').click();assert(count()>0);
    if(name==='排錯')assert.equal($('#collection').value,'errors');
    else assert.equal($('#category').value,name);
  }
  fill('#collection','tasks');
  for(const [q,id] of Object.entries(require('../test/reference-queries.json'))){
    fill('#search',q,'input');assert.equal($('#results button').dataset.id,'task'+id,q);
    $('#results button').click();
    assert($('#completeCode').textContent.includes('class Recipe'+id));
    assert($('#contract').textContent.includes('回傳'));
    assert($('#source').textContent.startsWith('https://docs.oracle.com/javase/8/docs/api/'));
  }
  $('#star').click();fill('#search','','input');fill('#collection','stars');
  assert.equal(count(),1);assert.equal($('#results button').dataset.id,'task36');
  fill('#collection','recent');assert.equal(count(),12);
  const expected=$('#related [data-recipe]').dataset.recipe;$('#related [data-recipe]').click();
  assert.equal($('#results button').dataset.id,expected);
  $('#categoryLabel').click();assert($('#category').value);
  fill('#collection','tasks');
  fill('#search','檔案讀入每一行清單排序','input');assert.equal($('#results button').dataset.id,'task34');
  $('#copyClass').click();await wait(()=>clipboard===$('#completeCode').textContent);
  $('#copyImports').click();await wait(()=>clipboard===$('#before').textContent.split('\n\n')[0]);
  $('#related [data-term]').click();assert.equal($('#search').value,'Collections.sort');assert(count());
  fill('#collection','tasks');fill('#search','ArrayList.remove','input');
  assert.match($('#title').textContent,/ArrayList.remove/);assert($('#insert').disabled);
  fill('#search','java.util.ArrayList.remove','input');assert.match($('#title').textContent,/ArrayList.remove/);
  fill('#search','沒這個功能xyz987','input');assert.equal(count(),0);assert(!$('#empty').hidden);
  const hints=win.document.querySelectorAll('#empty button');hints[hints.length-1].click();
  assert.equal($('#results button').dataset.id,'task17');

  for(const [q,id] of ["ArrayList怎麼排序","ArrayList由大到小排序","依姓名排序","讀取檔案文字到 label","檔案逐行讀進 ArrayList<String>","檔案文字讀成 String","從資料庫把資料加進下拉選單","選擇變更連動","查詢結果放入 JTable","重設選項","資料庫查詢無結果"].map((q,i)=>[q,[0,1,2,7,8,9,16,20,17,22,18][i]])){
    fill('#search',q,'input');assert.equal($('#results button').dataset.id,'task'+id,q);
  }
  const warn=ui.showWarningMessage;let accept=false;
  ui.showWarningMessage=async(_,o)=>{assert(o.modal&&o.detail.includes($('#code').textContent.replace(/^    /gm,'')));return accept?'插入':undefined};
  $('#insert').click();await wait(()=>$('#status').textContent.includes('已取消'));assert.equal(inserted.length,0);
  accept=true;$('#insert').click();await wait(()=>inserted.length===1);assert.equal(inserted.pop(),$('#code').textContent.replace(/^    /gm,''));ui.showWarningMessage=warn;
  $('#clear').click();fill('#collection','errors');fill('#search','NoSuchFileException','input');assert.equal($('#results button').dataset.id,'task13');
  $('#clear').click();fill('#collection','examples');
  assert.equal(count(),40);
  assert.equal($('#category').options.length,8);
  fill('#collection','api');assert(count()>=331);
  for(const [term,title] of [['文字改變','Document.addDocumentListener'],['BigDecimal.divide','BigDecimal.divide'],['下拉','JComboBox'],['setInt','PreparedStatement.setInt'],['進位','Integer.parseInt']]){
    fill('#search',term,'input');assert($('#results').textContent.includes(title),term)
  }
  fill('#search','ArrayList.remove','input');
  assert($('#results').textContent.includes('remove(int)')&&$('#results').textContent.includes('remove(Object)'));
  assert.match($('#description').textContent,/Java SE 8 API/);
  const sample=$('#code').textContent;$('#copy').click();await wait(()=>clipboard===sample);
  assert($('#insert').disabled);
  $('#clear').click();fill('#collection','examples');
  fill('#category','Swing GUI');
  assert.equal(count(),8);
  fill('#search','JTable','input');
  assert.match($('#title').textContent,/JTable/);
  const code=$('#code').textContent;
  $('#copy').click();
  await wait(()=>clipboard===code);
  $('#insert').click();
  await wait(()=>$('#status').textContent.includes('已插入'));
  assert.deepEqual(inserted,[code]);
  $('#clear').click();
  for(const [term,title] of [['讀檔','逐行讀取'],['ＵＣａｎＡｃｃｅｓｓ','Access'],
      ['preparedstatement SELECT','SELECT'],['繼承','繼承']]) {
    fill('#search',term,'input');
    assert($('#results').textContent.includes(title));
  }
  fill('#search','<script>','input');
  assert.equal(count(),0);
  assert($('#detail').hidden);
  $('#clear').click();
  $('[data-id="j24"]').click();
  assert($('#insert').disabled);
  await receive({kind:'insert',id:'j24'});
  await receive({kind:'insert',id:'custom',code:'unsafe'});
  dest.selection.isEmpty=false;
  await receive({kind:'insert',id:'j1'});
  dest.selection.isEmpty=true;
  ui.visibleTextEditors=[];
  visibility();
  await receive({kind:'insert',id:'j1'});
  const other={...dest,document:{uri:uri(file),languageId:'json'}};
  ui.visibleTextEditors=[other];
  active(other);
  await receive({kind:'insert',id:'j1'});
  assert.deepEqual(inserted,[code]);
  assert.deepEqual(errors,[]);
  panel.dispose();
  assert(!active && !visibility);
});

test('visual styles, state, keyboard duplicate, preview, Java export and compilation',async()=>{
  const {execFileSync}=require('node:child_process');
  api.window.showSaveDialog=async()=>uri(path.join(dir,'Styled.swing.json'));
  await command('new');
  await wait(()=>$('#prop-className'));
  fill('#prop-className','Styled');
  fill('#prop-width',720);
  fill('#prop-height',480);
  $('#prop-windowEvent').click();
  $('#palette button[title="JButton"]').click();
  fill('#prop-fontFamily','Microsoft JhengHei');
  fill('#prop-fontSize',19);
  $('#prop-bold').click();$('#prop-italic').click();
  fill('#prop-foreground','#123456');fill('#pick-background','#abcdef');
  $('#prop-keyEvent').click();$('#prop-defaultButton').click();
  assert.equal($('.JButton').style.fontSize,'19px');
  assert.equal($('.JButton').style.color,'rgb(18, 52, 86)');
  assert.equal($('.JButton').style.background,'rgb(171, 205, 239)');
  $('#canvas').dispatchEvent(new win.KeyboardEvent('keydown',{key:'d',ctrlKey:true,bubbles:true}));
  $('#canvas').dispatchEvent(new win.KeyboardEvent('keydown',{key:'ArrowRight',shiftKey:true,bubbles:true}));
  assert.equal($('.JButton.selected').style.left,'50px');
  for (const type of ['JList','JPasswordField','JTable','JTextField','JComboBox','JTextArea','JPanel']) {
    $('#palette button[title="'+type+'"]').click();
    if (type==='JPanel') fill('#prop-layout','FlowLayout');
    if ($('#prop-documentEvent')) $('#prop-documentEvent').click();
    if ($('#prop-itemEvent')) $('#prop-itemEvent').click();
    if ($('#prop-selectedIndex')) fill('#prop-selectedIndex',1);
    if (type==='JTable') {fill('#prop-background','#123456');$('#prop-editable').click();}
  }
  $('#export').click();
  await wait(()=>$('#status').textContent.includes('已匯出'));
  const java=path.join(dir,'Styled.java');
  const code=fs.readFileSync(java,'utf8');
  for(const text of ['Microsoft JhengHei','java.awt.Font.BOLD | java.awt.Font.ITALIC',
      '0xabcdef','new Dimension(720, 480)','FlowLayout','getViewport','addDocumentListener',
      'addItemListener','setDefaultButton','setSelectedIndex(1)','windowClosing'])
    assert(code.includes(text),text);
  execFileSync('javac',['--release','8','-encoding','UTF-8',java]);
  assert.deepEqual(errors,[]);
  panel.dispose();
});
const tick=()=>new Promise(resolve=>setImmediate(resolve));
test('local search panel → select folder → question → open exact lines → refresh → clear',async()=>{
  const notes=path.join(dir,'筆記');
  fs.mkdirSync(notes);
  const file=path.join(notes,'sample.txt');
  fs.writeFileSync(file,'<b>example</b>\n\nBufferedReader br;\nbr.readLine();\n\n醫院\n\n汽車');
  api.window.showOpenDialog=async()=>[uri(notes)];
  let shown;
  api.workspace.openTextDocument=async resource=>({uri:resource,lineAt:n=>({text:fs.readFileSync(resource.fsPath,'utf8').split('\n')[n]})});
  api.Range=class {constructor(...args){this.args=args;}};
  api.window.showTextDocument=async (doc,opts)=>{shown=[doc.uri.fsPath,...opts.selection.args];};
  await clickTool('本機文件檢索');
  await tick();
  const enhanced=require(path.join(root,'package.json')).main.includes('enhanced');
  assert.equal(Boolean($('#configure')),enhanced);
  assert.match($('#mode').textContent,/關鍵字/);
  $('#folder').click();
  await wait(()=>$('#stats').textContent.includes('1 個檔案'));
  await tick();
  fill('#query','如何讀取文字檔案？');$('#search').click();
  await wait(()=>$('#results button'));
  assert.match($('#results button').textContent,/第 3–4 行/);
  await tick();
  $('#results button').click();
  await wait(()=>shown);
  assert.deepEqual(shown,[file,2,0,3,14]);
  await tick();
  fs.appendFileSync(file,'\n\n更新用字');
  $('#results button').click();
  await wait(()=>$('#status').textContent.includes('原檔已變更'));
  await tick();
  $('#refresh').click();
  await wait(()=>$('#stats').textContent.includes('5 個片段'));
  await tick();
  if (enhanced) {
    const fixture=path.join(dir,'test.vec');
    fs.writeFileSync(fixture,'3 2\n醫生 1 0\n醫院 1 0.01\n汽車 0 1');
    api.window.showOpenDialog=async()=>[uri(process.env.TEST_VEC||fixture)];
    api.window.showInformationMessage=async (m,o,ok)=>ok;
    $('#configure').click();
    await wait(()=>$('#mode').textContent.includes('維'));
    console.log('model:', $('#mode').textContent);
    await tick();
    fill('#query','醫生');$('#search').click();
    await wait(()=>$('#results pre'));
    assert.equal($('#results pre').textContent,'醫院');
    assert.match($('#mode').textContent,/詞向量/);
    await tick();
    fill('#query','zzzzzzunknown');$('#search').click();
    await wait(()=>$('#mode').textContent.includes('查詢詞不在'));
  }
  await tick();
  $('#clear').click();
  await wait(()=>$('#status').textContent.includes('已清除'));
  assert.equal($('#results').childElementCount,0);
  assert.equal($('#mode').textContent,'關鍵字／模糊搜尋');
  panel.dispose();
});
test('Access assistant → driver / database → exclusive save and classpath',async()=>{
  const driver=process.env.TEST_DRIVER||path.join(dir,'driver');
  if (!process.env.TEST_DRIVER) {
    fs.mkdirSync(driver);
    for(const name of require(path.join(root,'src/access.js')).required)
      fs.writeFileSync(path.join(driver,name),'PK\x03\x04');
  }
  const db=path.join(dir,'本機 測試.accdb');
  fs.writeFileSync(db,'');
  const sample=path.join(dir,'AccessInfo.java');
  api.window.showOpenDialog=async opts=>[uri(opts.canSelectFolders?driver:db)];
  api.window.showSaveDialog=async()=>uri(sample);
  await clickTool('Access / JDBC 連線助手');await tick();
  $('#driver').click();
  await wait(()=>$('#checks').textContent.includes('已找到'));
  assert.equal($('#checks').textContent.match(/已找到/g).length,5);
  $('#database').click();
  await wait(()=>$('#db').textContent.includes('accdb'));
  $('#save').click();
  await wait(()=>!$('#copy').disabled);
  $('#copy').click();
  await wait(()=>clipboard.includes('AccessInfo.java'));
  assert(clipboard.includes('本機 測試.accdb'));
  assert.equal(fs.readFileSync(sample,'utf8'),$('#template').textContent);
  $('#save').click();
  await wait(()=>errors.length);
  assert.match(errors.shift(),/未覆寫/);
  panel.dispose();
});

// Exercise each generated listener with both persisted teaching-comment settings.
const testRoot=dir;
for (const teaching of [true,false]) test('comments '+teaching+' · composer UI: nested events, validation, undo, rename, save, reopen and execute exported Java',async()=>{
  const {execFileSync}=require('node:child_process');
  const dir=fs.mkdtempSync(path.join(testRoot,'sum-'));
  const designFile=path.join(dir,'LogicForm.swing.json');
  api.window.showSaveDialog=async()=>uri(designFile);
  api.window.showOpenDialog=async()=>[uri(designFile)];
  api.window.showTextDocument=async resource=>assert.equal(path.dirname(resource.fsPath),dir);
  await command('new');
  await wait(()=>$('#prop-className'));
  fill('#prop-className','LogicForm');
  assert($('#teaching-comments').checked);
  if (!teaching) $('#teaching-comments').click();
  function widget(type,name) {
    $('#palette button[title="'+type+'"]').click();
    fill('#prop-name',name);
  }
  function select(name) {
    [...win.document.querySelectorAll('#tree button')].find(b=>b.textContent.trim()===name).click();
  }
  const ctrl=key=>$('#composer [data-action="'+key+'"]');
  function add(op,where='root') {
    const row='.logic-list[data-path="'+where+'"] > .logic-insert';
    fill(row+' select',op);
    $(row+' button').click();
  }
  function edit(op,field,value) {
    const selector='.logic-step[data-op="'+op+'"] > .logic-params [data-field="'+field+'"]';
    fill(selector,value,$(selector).tagName==='INPUT'?'input':'change');
  }
  function compose(from,to,mode,target) {
    add('read');
    assert(ctrl('apply').disabled);
    edit('read','source','entry');
    add('int');
    add('each');
    assert.match($('#logic-status').textContent,/至少需要/);
    add('range','3');
    edit('range','from',from);
    edit('range','to',to);
    add('add','3.1');
    edit('add','mode',mode);
    add('show');
    assert(ctrl('apply').disabled);
    edit('show','value','total');
    edit('show','target',target);
    assert(!ctrl('apply').disabled,$('#logic-status').textContent);
    assert.match($('#logic-code').textContent,/for \(char ch/);
  }
  widget('JLabel','beforeRename');
  widget('JTextArea','entry');
  $('#compose').click();
  assert.equal($('#logic-event').value,'keyReleased');
  compose('1','9','digit','beforeRename');
  $('.logic-step[data-op="each"] [data-action="up"]').click();
  assert(ctrl('apply').disabled);
  assert.match($('#logic-status').textContent,/int/);
  $('.logic-step[data-op="each"] [data-action="down"]').click();
  assert(!ctrl('apply').disabled);
  $('.logic-step[data-op="add"] [data-action="delete"]').click();
  assert(ctrl('apply').disabled);
  ctrl('undo').click(); assert(!ctrl('apply').disabled);
  ctrl('redo').click(); assert(ctrl('apply').disabled);
  ctrl('undo').click();
  ctrl('apply').click();
  assert($('#prop-keyEvent').checked);
  $('#undo').click(); assert(!$('#prop-keyEvent').checked);
  $('#redo').click(); assert($('#prop-keyEvent').checked);
  $('#prop-keyEvent').click();
  assert.match($('#status').textContent,/取消勾選/);
  select('beforeRename');
  $('#canvas').dispatchEvent(new win.KeyboardEvent('keydown',{key:'Delete',bubbles:true}));
  assert.match($('#status').textContent,/不存在/);
  assert($('.JLabel'));
  fill('#prop-name','result');
  widget('JButton','count');
  $('#compose').click();
  assert.equal($('#logic-event').value,'action');
  compose('A','Z','one','result');
  const actionPreview=$('#logic-code').textContent;
  fill('#logic-event','keyReleased');
  add('int');
  ctrl('cancel').click();
  assert.equal($('#compose').textContent,'組裝事件邏輯');
  $('#compose').click();
  compose('A','Z','one','result');
  $('#composer').dispatchEvent(new win.KeyboardEvent('keydown',{key:'s',ctrlKey:true,bubbles:true}));
  await wait(()=>$('#status').textContent.includes('已儲存'));
  const stored=JSON.parse(fs.readFileSync(designFile,'utf8'));
  assert.equal(stored.components[1].logic.keyReleased[3].target,'result');
  assert.equal(stored.components[2].logic.version,1);
  panel.dispose();
  await command('open');await wait(()=>$('.JTextArea'));
  select('entry');
  $('#compose').click();
  const keyPreview=$('#logic-code').textContent;
  assert.match(keyPreview,/result.setText/);
  for (let i=0;i<4;i++) $('.logic-list[data-path="root"] > .logic-step [data-action="delete"]').click();
  ctrl('apply').click();
  assert($('#prop-keyEvent').checked);
  assert.equal($('#compose').textContent,'組裝事件邏輯');
  $('#undo').click();
  $('#save').click();
  await wait(()=>$('#status').textContent.includes('已儲存'));
  const valid=document.getText();
  const bad=JSON.parse(valid);
  bad.components[1].logic.keyReleased[3].target='absent';
  document.update(JSON.stringify(bad));
  assert($('#export').disabled);
  assert.match($('#status').textContent,/absent/);
  document.update(valid);
  assert(!$('#export').disabled);
  $('#export').click();
  await wait(()=>$('#status').textContent.includes('已匯出'));
  const source=path.join(dir,'LogicForm.java');
  const text=fs.readFileSync(source,'utf8');
  assert(text.includes(keyPreview) && text.includes(actionPreview));
  for (const note of ['讀取 entry','逐一走訪 text','指定字元範圍','數字字元 ch','顯示在 result'])
    assert.equal(keyPreview.includes(note),teaching,note);
  assert.equal($('#teaching-comments').checked,teaching);
  assert.equal(text.includes('// 主程式'),teaching);
  execFileSync('javac',['--release','8','-encoding','UTF-8','-d',dir,source,path.join(__dirname,'../test/LogicSmoke.java')]);
  const run=execFileSync('java',['-Djava.awt.headless=true','-cp',dir,'LogicSmoke'],{timeout:20000,encoding:'utf8'});
  assert.match(run,/PASS: keyReleased x9 and ActionListener x2/);
  console.log(run.trim());
  assert.deepEqual(errors,[]);
  panel.dispose();
});

for (const teaching of [true,false]) test('comments '+teaching+' · sidebar → split → double click → link → map, copy, edit, save/reopen and run Java',async()=>{
  const {execFileSync}=require('node:child_process');
  const dir=fs.mkdtempSync(path.join(testRoot,'link-'));
  api.window.showTextDocument=async resource=>assert.equal(path.dirname(resource.fsPath),dir);
  const file=path.join(dir,'LinkForm.swing.json');
  api.window.showSaveDialog=async()=>uri(file);
  api.window.showOpenDialog=async()=>[uri(file)];
  await clickTool('建立 Swing 設計');
  await wait(()=>$('#prop-className'));
  fill('#prop-className','LinkForm');
  const mode=name=>$('button[data-mode="'+name+'"]').click();
  mode('split');
  const code=()=>Array.from($('#java-code').children,line=>line.textContent).join('\n');
  function add(type,name) {
    $('#palette button[title="'+type+'"]').click();
    fill('#prop-name',name);
  }
  const step=name=>$('#composer [data-action="'+name+'"]');
  add('JTextField','entry');
  add('JLabel','beforeRename');
  assert(parseInt($('.JLabel').style.top)>=parseInt($('.JTextField').style.top)+30);
  fill('#prop-text','<img src=x> "entry" // sample');
  assert.equal($('#java-code img'),null);
  assert($('.java-line.related .literal'));
  assert(!$('.java-line.related [data-ref="entry"]'));
  $('#tree button:nth-child(2)').click();
  assert.equal($('.java-line.related').dataset.owner,'entry');
  assert.equal($('#prop-name').value,'entry');
  $('#java-methods button').click();
  await wait(()=>clipboard==='entry.getText();');
  $('#canvas').setPointerCapture=()=>{};
  for (let i=0;i<2;i++) {
    const pointer=type=>Object.assign(new win.MouseEvent(type,{bubbles:true}),{pointerId:1});
    // jsdom does not wire onpointerdown properties to dispatchEvent.
    const down=pointer('pointerdown');
    Object.defineProperty(down,'target',{value:$('.JTextField')});
    $('.JTextField').onpointerdown(down);
    win.document.dispatchEvent(pointer('pointerup'));
  }
  assert.equal($('#logic-event').value,'keyReleased');
  assert.equal($('#link-source').value,'entry');
  assert.equal($('#link-target').value,'beforeRename');
  step('connect').click();
  const preview=$('#logic-code').textContent;
  step('copy-event').click();
  await wait(()=>clipboard===preview);
  step('apply').click();
  assert(code().includes(preview));
  mode('code');
  $('.java-line[data-kind="event"] [data-ref="beforeRename"]').click();
  assert($('.JLabel.selected'));
  assert.match($('#tree .active').textContent,/beforeRename/);
  assert($('.java-line.related[data-kind="event"]'));
  assert($('.java-line.related[data-kind="setup"]'));
  $('#java-part').selectedIndex=0;
  $('#java-part').dispatchEvent(new win.Event('change'));
  $('#copy-part').click();
  await wait(()=>clipboard.includes('private final JLabel'));
  mode('design');
  fill('#prop-name','entry');
  assert.match($('#status').textContent,/重複/);
  fill('#prop-name','output');
  $('#view-java').click();
  assert.match(code(),/output.setText/);
  $('#undo').click();assert.match(code(),/beforeRename.setText/);
  $('#redo').click();assert(!code().includes('beforeRename'));
  $('.java-line[data-owner="entry"]').click();
  $('#compose').click();
  assert.equal($('.logic-step[data-op="show"] [data-field="target"]').value,'output');
  fill('#logic-event','document');
  assert(!$('#link-target option[value="entry"]'));
  step('connect').click();
  step('apply').click();
  add('JCheckBox','box');
  $('.JCheckBox').dispatchEvent(new win.MouseEvent('dblclick',{bubbles:true}));
  fill('#logic-event','item');
  step('connect').click();step('apply').click();
  assert($('#teaching-comments').checked);
  const annotated=code();
  assert.match(annotated,/\/\/ 主程式/);
  const eventIndex=Array.from($('#java-part').options).findIndex(option=>option.textContent.startsWith('事件'));
  assert(eventIndex>=0);
  $('#java-part').selectedIndex=eventIndex;
  $('#java-part').dispatchEvent(new win.Event('change'));
  $('#teaching-comments').click();
  const plain=code();
  assert(!plain.includes('// 主程式'));
  assert.equal($('#java-part').selectedIndex,eventIndex);
  assert($('.java-line.cursor[data-kind="event"]'));
  $('#undo').click();
  assert($('#teaching-comments').checked);
  assert.equal(code(),annotated);
  $('#redo').click();
  assert(!$('#teaching-comments').checked);
  assert.equal(code(),plain);
  if (teaching) $('#teaching-comments').click();
  const displayed=code();
  assert.equal(displayed.includes('// 主程式'),teaching);
  assert.equal(displayed.match(/addDocumentListener/g).length,1);
  assert.equal(displayed.match(/addItemListener/g).length,1);
  $('#save').click();
  await wait(()=>$('#status').textContent.includes('已儲存'));
  panel.dispose();
  await clickTool('開啟 .swing.json');
  await wait(()=>$('.JTextField'));
  mode('code');
  assert.equal(code(),displayed);
  assert.equal($('#teaching-comments').checked,teaching);
  const row=$('.java-line[data-owner="entry"][data-kind="declare"]');
  row.click();
  assert.equal($('.widget.selected').dataset.name,'entry');
  assert.equal(Number(row.dataset.line),displayed.split('\n').indexOf(row.textContent)+1);
  assert($('.java-line.related[data-kind="event"]'));
  assert.equal(row.textContent.trim().startsWith('//'),teaching);
  $('#copy-all').click();await wait(()=>clipboard===displayed);
  $('#export').click();
  await wait(()=>$('#status').textContent.includes('已匯出'));
  const source=path.join(dir,'LinkForm.java');
  assert.equal(fs.readFileSync(source,'utf8'),displayed);
  execFileSync('javac',['--release','8','-encoding','UTF-8','-d',dir,source,path.join(__dirname,'../test/LinkSmoke.java')]);
  const run=execFileSync('java',['-Djava.awt.headless=true','-cp',dir,'LinkSmoke'],{timeout:20000,encoding:'utf8'});
  assert.match(run,/PASS: keyReleased x6, document x3, item x2/);
  console.log(run.trim());
  assert.deepEqual(errors,[]);
  panel.dispose();
});

// Optional integration suite. The directory must contain trusted public test dependencies.
// Every case starts with the registered sidebar command, without a supplied design.
if (process.env.TEST_DRIVER)
  test('28 blank designs → DOM slots → save/reopen → export → Java EDT + synthetic Access', async () => {
    const { execFileSync } = require('node:child_process');
    if (!sidebar) await activate();
    const cwd = fs.mkdtempSync(path.join(dir, '合成 介面-'));
    const sources = [];
    const n = (v) => ['litint', String(v)],
      s = (v) => ['litString', v],
      x = ['text', 'entry'],
      num = ['parseint', x],
      d = ['parsedouble', x];
    const disp = (value, t = 'int') => ['output', 'result', ['str' + t, value]];
    const paired = (op, t) => disp([op + t, ['parse' + t, x], ['parse' + t, ['text', 'operand']]], t);
    const csv = ['list', ['split', x, s(',')]],
      v = ['varList', 'value'],
      load = ['load', '範例 data.txt'];
    const cases = [
      [paired('add', 'int')],
      [paired('subtract', 'long')],
      [paired('multiply', 'BigInteger')],
      [paired('divide', 'BigDecimal')],
      [['assign', 'value1', ['addint', ['varint', 'value1'], num]], disp(['varint', 'value1'])],
      [
        ['write', '範例 data.txt', ['join', s('User:'), x]],
        ['output', 'result', ['lines', s(''), load]],
      ],
      [
        [
          'output',
          'result',
          [
            'format',
            s('0.00'),
            ['dividedouble', d, ['pow', ['parsedouble', ['text', 'operand']], ['litdouble', '2']]],
          ],
        ],
      ],
      [disp(['remainderint', num, n(3)])],
      [
        ['let', 'int', ['random', n(10)]],
        [
          'output',
          'result',
          [
            'pick',
            ['gtint', num, ['varint', 'value']],
            s('high'),
            ['pick', ['eqint', num, ['varint', 'value']], s('same'), s('low')],
          ],
        ],
      ],
      [['read', 'entry'], ['int'], ['each'], ['range'], ['add'], ['show']],
      [
        ['appendFile', '追加 file.txt', x],
        ['output', 'result', ['lines', s(''), ['load','追加 file.txt']]],
      ],
      [
        ['let', 'List', ['entries', ['unique', csv]]],
        ['shuffle', 'value'],
        ['output', 'result', ['lines', s(''), v]],
      ],
      [
        ['let', 'int', ['random', n(3)]],
        ['let', 'int', ['remainderint', ['addint', ['subtractint', num, ['varint', 'value']], n(3)], n(3)]],
        [
          'output',
          'result',
          [
            'join',
            ['strint', ['varint', 'value']],
            [
              'pick',
              ['eqint', ['varint', 'value2'], n(0)],
              s('draw'),
              ['pick', ['eqint', ['varint', 'value2'], n(1)], s('win'), s('lose')],
            ],
          ],
        ],
      ],
      [
        [
          'output',
          'result',
          ['pick', ['selected', 'include'], ['strint', ['multiplyint', num, n(4)]], s('0')],
        ],
      ],
      [
        ['output', 'result', ['at', csv, ['varint', 'value1']]],
        ['assign', 'value1', ['remainderint', ['addint', ['varint', 'value1'], n(1)], ['size', csv]]],
      ],
      [disp(['multiplydouble', ['subtractdouble', d, ['litdouble', '3']], ['litdouble', '5']], 'double')],
      [['output', 'result', ['replace', ['trim', x], s(':'), s('-')]]],
      ...Array.from({ length: 8 }, () => [['query', 'result', x]]),
      [['output', 'result', ['regex', x, s('[^0-9]'), s('')]]],
      [
        ['let', 'List', csv],
        ['sort', 'value'],
        ['output', 'result', ['lines', s('/'), v]],
      ],
      [['write', '清單 file.txt', ['lines', s('\n'), ['entries', ['unique', csv]]]], disp(['size', ['load','清單 file.txt']])],
    ];
    assert.equal(cases.length, 28);
    for (const [i, program] of cases.entries()) {
      const id = i + 1,
        name = 'Sample' + id,
        db = id >= 18 && id <= 25;
      const designFile = path.join(cwd, name + '.swing.json');
      api.window.showSaveDialog = async () => uri(designFile);
      api.window.showOpenDialog = async () => [uri(designFile)];
      api.window.showTextDocument = async (resource) => assert.equal(path.dirname(resource.fsPath), cwd);
      await clickTool('建立 Swing 設計');
      await wait(() => $('#prop-className'));
      assert.equal($('#canvas').children.length, 0);
      fill('#prop-className', name);
      if (id === 5 || id === 15 || db) {
        $('#project').click();
        const field = (k, val) => fill('#settings [data-key="' + k + '"]', val);
        if (db) {
          field('mode', 'both');
          field('file', '資料 sample.accdb');
          field('columns', id === 18 ? 'Name,Qty' : 'Name');
          if ([19, 20, 21, 23, 24, 25].includes(id)) field('filter', 'Name');
          if ([20, 21, 23].includes(id)) field('operator', 'LIKE');
          if (id === 22) {
            $('#settings [data-key="distinct"]').click();
            field('order', 'Name');
          }
        } else
          [...win.document.querySelectorAll('#settings button')]
            .find((b) => b.textContent.includes('狀態變數'))
            .click();
        assert(!$('#settings .primary').disabled, $('#settings').textContent);
        $('#settings .primary').click();
      }
      const widget = (t, k) => {
        $('#palette button[title="' + t + '"]').click();
        fill('#prop-name', k);
      };
      widget(
        { 18: 'JTable', 19: 'JTable', 20: 'JComboBox', 21: 'JList', 22: 'JTable', 25: 'JTable' }[id] ||
          'JLabel',
        'result',
      );
      if (id < 5 || id === 7) {
        widget('JTextField', 'operand');
        fill('#prop-text', '2');
      }
      if (id === 14) {
        widget('JCheckBox', 'include');
        $('#prop-selected').click();
      }
      widget('JTextField', 'entry');
      if (id === 5) {
        widget('JButton', 'digit');
        fill('#prop-text', '4');
        $('#compose').click();
        $('.toolbox [data-kind=output]').click();
        fill('.logic-step [data-field=text]', 'entry');
        fill('.slot select', 'join');
        const child = (k) => '.slot > .slot:nth-last-child(' + k + ') ';
        fill(child(2) + 'select', 'text');
        fill(child(2) + '[data-arg]', 'entry');
        fill(child(1) + 'select', 'text');
        fill(child(1) + '[data-arg]', 'digit');
        $('#composer [data-action=apply]').click();
        assert(!$('#composer'));
      }
      if (id === 19) {
        widget('JComboBox', 'choice');
        fill('#prop-items', 'Amber\nBlue');
      }
      const key = [8, 10, 23].includes(id);
      if (!key && id !== 19) widget('JButton', 'go');
      $('#compose').click();
      assert.equal($('#logic-event').value, key ? 'keyReleased' : 'action');
      if (id === 19) fill('#logic-event', 'item');
      const set = (parent, value, kind = 'change') => {
        assert(parent, 'missing field ' + value + ' in ' + id);
        parent.value = value;
        assert.equal(parent.value, value, 'unavailable slot ' + value + ' in ' + id);
        parent.dispatchEvent(new win.Event(kind));
      };
      function slot(find, [op, ...args]) {
        set(find().querySelector(':scope > label > select'), op);
        if (typeof args[0] === 'string') {
          const el = find().querySelector(':scope > [data-arg]');
          set(el, args[0], el.tagName === 'SELECT' ? 'change' : 'input');
        } else args.forEach((a, j) => slot(() => find().querySelectorAll(':scope > .slot')[j], a));
      }
      for (const [j, [op, param, expr]] of program.entries()) {
        const where = id === 10 ? ['root', 'root', 'root', '3', '3.1', 'root'][j] : 'root';
        const row = '.logic-list[data-path="' + where + '"] > .logic-insert';
        fill(row + ' select', op);
        $(row + ' button').click();
        const card = () =>
          $(row.split(' > ')[0]).querySelector(':scope > .logic-step:last-of-type') ||
          [...$(row.split(' > ')[0]).querySelectorAll(':scope > .logic-step')].at(-1);
        const field = (k, val) => {
          const el = card().querySelector('[data-field="' + k + '"]');
          set(el, val, el.type === 'text' && id === 10 ? 'input' : 'change');
        };
        if (id === 10) {
          if (op === 'read') field('source', 'entry');
          if (op === 'range') {
            field('from', '1');
            field('to', '9');
          }
          if (op === 'add') field('mode', 'digit');
          if (op === 'show') {
            field('target', 'result');
            field('value', 'total');
          }
        } else if (param)
          field(
            {
              output: 'text',
              assign: 'variable',
              query: 'results',
              write: 'file',
              appendFile: 'file',
              let: 'type',
              sort: 'list',
              shuffle: 'list',
            }[op],
            param,
          );
        if (expr) slot(() => card().querySelector(':scope > .slot'), id === 19 ? ['option', 'choice'] : expr);
      }
      const apply = $('#composer [data-action="apply"]');
      assert(!apply.disabled, id + ' ' + $('#logic-status').textContent);
      apply.click();
      $('#save').click();
      await wait(() => $('#status').textContent.includes('已儲存'));
      panel.dispose();
      await clickTool('開啟 .swing.json');
      await wait(() => $('.JTextField'));
      $('[data-mode="split"]').click();
      clipboard = undefined;
      $('#copy-all').click();
      await wait(() => clipboard);
      $('#export').click();
      await wait(() => $('#status').textContent.includes('已匯出'));
      const source = path.join(cwd, name + '.java');
      assert.equal(fs.readFileSync(source, 'utf8'), clipboard);
      sources.push(source);
      panel.dispose();
    }
    const cp = '.' + path.delimiter + path.resolve(process.env.TEST_DRIVER) + '/*';
    execFileSync(
      'javac',
      [
        '--release',
        '8',
        '-encoding',
        'UTF-8',
        '-parameters',
        '-cp',
        cp,
        '-d',
        '.',
        ...sources,
        path.resolve(__dirname, '../test/ScenarioSmoke.java'),
      ],
      { cwd, stdio: 'inherit' },
    );
    execFileSync('java', ['-Djava.awt.headless=true', '-cp', cp, 'ScenarioSmoke'], {
      cwd,
      stdio: 'inherit',
      timeout: 60000,
    });
    assert.deepEqual(errors, []);

    // Run the production process command without a shell. Only the task API is simulated.
    const db = path.join(cwd, '資料 sample.accdb');
    const before = fs.readFileSync(db);
    const jdk = path.dirname(
      path.dirname(
        fs.realpathSync(
          execFileSync(process.platform === 'win32' ? 'where' : 'which', ['javac'], {
            encoding: 'utf8',
          }).split(/\r?\n/)[0],
        ),
      ),
    );
    let endTask, output, ran;
    api.workspace.isTrusted = true;
    api.TaskScope = { Global: 1 };
    api.ProcessExecution = class {
      constructor(exe, args, opts) {
        Object.assign(this, { exe, args, opts });
      }
    };
    api.Task = class {
      constructor(t, s, label, source, process) {
        this.process = process;
      }
    };
    api.tasks = {
      onDidEndTaskProcess(fn) {
        endTask = fn;
        return {
          dispose() {
            endTask = null;
          },
        };
      },
      async executeTask({ process: p }) {
        const exec = {};
        ran = p.opts.cwd;
        output = execFileSync(p.exe, p.args, {
          ...p.opts,
          env: { ...process.env, ...p.opts.env },
          encoding: 'utf8',
          timeout: 30000,
        });
        setImmediate(() => endTask?.({ execution: exec, exitCode: 0 }));
        return exec;
      },
    };
    api.window.showWarningMessage = async (m, o, ok) => ok;
    const queue = [jdk, path.resolve(process.env.TEST_DRIVER), db];
    api.window.showOpenDialog = async () => [uri(queue.shift())];
    api.window.showSaveDialog = async () => uri(path.join(cwd, 'Query.swing.json'));
    await clickTool('建立 Swing 設計');
    await wait(() => $('#prop-className'));
    fill('#prop-className', 'Query');
    $('#project').click();
    fill('#settings [data-key=mode]', 'only');
    const browse = [...win.document.querySelectorAll('#settings button')].find((b) =>
      b.textContent.startsWith('讀取測試'),
    );
    browse.click();
    await wait(() => $('#settings summary') || errors.length);
    assert.deepEqual(errors, []);
    assert.match($('#settings summary').textContent, /items/i);
    $('#settings details button').click();
    assert.match($('#settings [data-key=columns]').value, /qty/i);
    $('#settings .primary').click();
    queue.push(jdk, path.resolve(process.env.TEST_DRIVER), db);
    $('#run').click();
    await wait(() => $('#status').textContent.includes('測試目錄') || errors.length);
    assert.deepEqual(errors, []);
    assert.match(output, /Blue, 1/);
    assert.deepEqual(fs.readFileSync(db), before);
    assert(!fs.readFileSync(path.join(ran, 'Query.java'), 'utf8').includes('javax.swing'));
    assert(!fs.readFileSync(path.join(cwd, 'Query.swing.json'), 'utf8').includes(cwd));
    assert.equal(fs.readFileSync(path.join(ran, 'Query.class')).readUInt16BE(6), 52);
    if (path.dirname(ran) === os.tmpdir() && path.basename(ran).startsWith('Swing-test-'))
      fs.rmSync(ran, { recursive: true, force: true });
    $('#project').click();
    fill('#settings [data-key=filter]', 'Name');
    fill('#settings [data-key=operator]', 'LIKE');
    const press = title => [...win.document.querySelectorAll('#settings button')].find(b=>b.textContent.includes(title)).click();
    press('新增命名查詢');
    press('＋ 條件');
    const last = '.filter-row + .filter-row ';
    fill(last+'[data-key=column]', 'Qty');
    fill(last+'[data-key=operator]', '>=');
    fill(last+'[data-key=type]', 'int');
    assert(!$('#settings .primary').disabled);
    $('#settings .primary').click();
    queue.push(jdk, path.resolve(process.env.TEST_DRIVER), db);
    const values = ['B%', '2'];
    api.window.showQuickPick = async list => list.find(x=>x==='query1');
    api.window.showInputBox = async () => values.shift();
    output = '';
    $('#run').click();
    await wait(() => output || errors.length);
    assert.deepEqual(errors, []);
    assert.deepEqual(values, []);
    assert.match(output,/Blue, 3/);
    assert.doesNotMatch(output,/Amber|Blue, 1/);
    assert(!fs.existsSync(path.join(ran, '_input.args')));
    assert.deepEqual(fs.readFileSync(db), before);
    if (path.dirname(ran) === os.tmpdir() && path.basename(ran).startsWith('Swing-test-'))
      fs.rmSync(ran, { recursive: true, force: true });
    panel.dispose();
    console.log('PASS named query with two prompted parameters');
    console.log('PASS schema → DB-only → RunDesign → real local JDK + five JARs');
  });

// Each scenario is built with DOM events, without supplying JSON to the Webview.
if(process.env.TEST_DRIVER)test('typed queries, joins, empty refresh, file models, methods and cases from empty designs',async()=>{
 if(!sidebar)await activate();
 const cwd=fs.mkdtempSync(path.join(dir,'介面 tests '));
 const {execFileSync}=require('node:child_process');
 const files=[],all=s=>[...win.document.querySelectorAll(s)];
 const set=(node,value,kind='change')=>{
   assert(node,'missing input for '+value);node.value=String(value);assert.equal(node.value,String(value));
   node.dispatchEvent(new win.Event(kind))
 };
 const click=(where,title)=>{const b=all(where+' button').find(x=>x.textContent.includes(title));assert(b,title);b.click()};
 const key=(parent,name,value)=>set(parent.querySelector('[data-key="'+name+'"]'),value);
 const widget=(type,name)=>{$('#palette [title="'+type+'"]').click();fill('#prop-name',name)};
 const select=name=>all('#tree button').find(b=>b.textContent.trim()===name).click();
 const apply=()=>{const b=$('#composer [data-action=apply]');assert(!b.disabled,$('#logic-status').textContent);b.click()};
 const add=(op,at='root')=>{
   const row='.logic-list[data-path="'+at+'"] > .logic-insert';
   fill(row+' select',op);$(row+' button').click();
   return ()=>all('.logic-list[data-path="'+at+'"] > .logic-step').at(-1)
 };
 function slot(get,[op,...args]){
   set(get().querySelector(':scope > label > select'),op);
   if(typeof args[0]==='string'){
     const field=get().querySelector(':scope > [data-arg]');
     set(field,args[0],field.tagName==='SELECT'?'change':'input')
   }else args.forEach((child,i)=>slot(()=>get().querySelectorAll(':scope > .slot')[i],child))
 }
 const n=v=>['litint',String(v)],s=v=>['litString',v],x=['text','entry'];
 const first=get=>()=>get().querySelector(':scope > .slot');
 const field=(get,k,v)=>set(get().querySelector('[data-field="'+k+'"]'),v);
 const variants=['Only','Q2','Q3','Q4','Q51','Q52','Q6','Q7','Q8','Q9','Files10','Files11','Methods'];
 for(const name of variants){
   const file=path.join(cwd,name+'.swing.json');
   api.window.showSaveDialog=async()=>uri(file);api.window.showOpenDialog=async()=>[uri(file)];
   api.window.showTextDocument=async()=>{};
   await clickTool('建立 Swing 設計');await wait(()=>$('#prop-className'));assert.equal($('#canvas').children.length,0);fill('#prop-className',name);
   const only=name==='Only',rich=name==='Q4',join=name==='Q7',db=only||name.startsWith('Q');
   if(db){
     $('#project').click();const project=$('#settings');
     key(project,'mode',only?'only':'both');key(project,'file','資料 file.accdb');key(project,'table','Stock');
     key(project,'columns','Title,Qty');
     click('#settings','新增命名查詢');
     if(join) {
       click('.query-form','INNER JOIN');const fields=$('.query-form');key(fields,'table','Stock');key(fields,'columns','Stock.Title,Tags.Category');
       set(fields.querySelectorAll('[data-key=table]')[1],'Tags');
       key(fields,'left','Qty');key(fields,'right','NumberId')
     }
     const cond=(column,op,type,logic='AND')=>{
       click('.query-form','＋ 條件');const row=all('.filter-row').at(-1);
       key(row,'column',column);key(row,'operator',op);key(row,'type',type);
       if(logic!=='AND')key(row,'logic',logic)
     };
     cond(join?'Stock.Title':'Title',name==='Q2'?'=':'LIKE','String');
     if(!['Q2','Q51','Q6'].includes(name))cond(join?'Stock.Qty':'Qty','>=','int',name==='Q3'?'OR':'AND');
     if(rich){
       cond('Qty','<=','long');cond('Cost','>','double');cond('Cost','<=','BigDecimal');
       click('#settings','新增命名查詢')
     }
     if(name==='Q9')key($('.query-form'),'order','Qty');
     if(name==='Q6'){key($('.query-form'),'columns','Family,GroupId');$('.query-form [data-key=distinct]').click()}
     const ok=$('#settings .primary');assert(!ok.disabled,name+all('#settings p').at(-1).textContent);ok.click()
   }
   if(!only){
     widget('JLabel','result');widget('JTable','grid');widget('JComboBox','choices');widget('JTextArea','log');widget('JTextField','entry');widget('JButton','go');
     if(name==='Q8')select('entry');
     $('#compose').click();
     if(db){
       function bind(index,args,targets){
         const card=add('named');field(card,'queryId','query'+index);
         args.forEach((a,i)=>slot(()=>card().querySelectorAll(':scope > .slot')[i],a));
         for(const [target,col] of targets){
           card().querySelector('[data-action=target]').click();
           const row=()=>[...card().querySelectorAll('.result-binding')].at(-1);
           set(row().querySelector('select'),target);set(row().querySelectorAll('select')[1],col)
         }
       }
       const args=[x];if(!['Q2','Q51','Q6'].includes(name))args.push(n(name==='Q3'?3:name==='Q9'?1:2));
       if(rich)args.push(['litlong','4'],['litdouble','1.0'],['litBigDecimal','8.5']);
       bind(1,args,[['grid',0],['choices',0],['result',1]]);
       if(rich){
         const append=add('append','1');slot(first(append),['arrayAt',['varArray','recordRow'],n(0)]);
         apply();select('entry');$('#compose').click();bind(2,[],[['grid',0],['choices',0],['result',0]])
       }
     }else if(name==='Files10'){
       const list=add('let');field(list,'type','List');slot(first(list),['load','輸入.txt']);
       add('sort');const opt=add('replaceOptions');slot(first(opt),['varList','value']);
       add('clearRows');const each=add('eachLine');slot(first(each),['varList','value']);
       const row=add('row','5');slot(first(row),['split',['varString','value2'],s(',')])
     }else if(name==='Files11'){
       const clear=add('clearText');field(clear,'text','log');
       const loop=add('eachLine');slot(first(loop),['load','輸入.txt']);
       const append=add('append','2');slot(first(append),['join',['trim',['varString','value']],s('|')]);
       const color=add('color');field(color,'any','log');field(color,'hex','#456789');add('caret')
     }else{
       $('[data-action=new-method]').click();$('[data-action=new-arg]').click();
       $('[data-action=new-local]').click();slot(()=>$('.local-def > .slot'),['addint',['varint','arg1'],['varint','arg2']]);
       $('[data-action=new-local]').click();slot(()=>all('.local-def > .slot').at(-1),['multiplyint',['varint','part1'],n(2)]);
       slot(()=>$('.return-def > .slot'),['varint','part2']);$('[data-action=close-method]').click();
       const sw=add('switchText');field(sw,'match','a');slot(first(sw),x);
       sw().querySelector('[data-action=new-case]').click();
       set(sw().querySelector(':scope > label > input'),'b','input');
       for(const [path,num] of [['1',2],['1c1',3],['1b',4]]){
         const out=add('output',path);field(out,'text','result');
         slot(first(out),['strint',['call:method1',n(num),n(2)]])
       }
     }
     apply()
   }
   $('#save').click();await wait(()=>$('#status').textContent.includes('已儲存'));panel.dispose();
   await clickTool('開啟 .swing.json');await wait(()=>$('#prop-className')||$('.JButton'));
   $('button[data-mode=split]').click();clipboard=undefined;$('#copy-all').click();await wait(()=>clipboard);
   $('#export').click();await wait(()=>$('#status').textContent.includes('已匯出')||errors.length);assert.deepEqual(errors,[]);
   const source=path.join(cwd,name+'.java');assert.equal(fs.readFileSync(source,'utf8'),clipboard);files.push(source);panel.dispose()
 }
 const cp='.'+path.delimiter+path.resolve(process.env.TEST_DRIVER)+'/*';
 execFileSync('javac',['--release','8','-encoding','UTF-8','-parameters','-cp',cp,'-d','.',...files,path.resolve(__dirname,'../test/VariantSmoke.java')],{cwd,stdio:'inherit'});
 execFileSync('java',['-Djava.awt.headless=true','-cp',cp,'VariantSmoke'],{cwd,stdio:'inherit',timeout:60000});
 const res=execFileSync('java',['-cp',cp,'Only','@query1','A%','2'],{cwd,encoding:'utf8'});
 assert.match(res,/Amber/);assert(!res.includes('Blue'))
});

if(process.env.TEST_DRIVER)test('1.6 sidebar → component links, controller, review twice, EDT + Access',async()=>{
 if(!sidebar)await activate();
 errors.length=0;
 const cwd=fs.mkdtempSync(path.join(dir,'連動 ')),f=path.join(cwd,'Bound.swing.json'),helper=path.join(cwd,'BoundController.java');
 const all=s=>[...win.document.querySelectorAll(s)];
 const opened=[];
 api.window.showSaveDialog=async()=>uri(f);api.window.showOpenDialog=async()=>[uri(f)];
 api.window.showTextDocument=async(u,o)=>opened.push([u.fsPath,o]);
 await clickTool('建立 Swing 設計');await wait(()=>$('#prop-className'));assert.equal($('#canvas').children.length,0);
 fill('#prop-className','Bound');
 $('#project').click();
 const set=(k,v)=>fill('#settings [data-key='+k+']',v);
 set('mode','both');set('file','資料 file.accdb');set('table','Stock');set('columns','Title,Qty');set('filter','Category');set('order','Title');
 const press=t=>all('#settings button').find(b=>b.textContent.includes(t)).click();
 press('新增命名查詢');press('＋ 條件');
 for(const [k,v] of Object.entries({column:'Qty',operator:'>=',type:'int'}))fill('.filter-row + .filter-row [data-key='+k+']',v);
 assert(!$('#settings .primary').disabled);$('#settings .primary').click();
 for(const [t,list] of Object.entries({JComboBox:'parent child kind names',JTextField:'minimum value',JLabel:'label first extra',JTextArea:'log',JButton:'go reset',JCheckBox:'active',JRadioButton:'one two',JTable:'grid'})){
   for(const n of list.split(' ')){
     $('#palette [title="'+t+'"]').click();fill('#prop-name',n);
     if(n==='parent'||n==='kind')fill('#prop-items',n==='parent'?'A\nB':'F\nM');
     if(n==='minimum')fill('#prop-text','1');
   }
 }
 const select=n=>all('#tree button').find(b=>b.textContent.trim()===n).click();
 function link(n,k,targets,setup=()=>{},double=false){
   select(n);
   if(double){
     $('.JComboBox').dispatchEvent(new win.MouseEvent('dblclick',{bubbles:true}));
     $('#composer [data-action=links]').click();
   }else $('#link').click();
   assert.equal($('#link-source0').value,n);fill('#link-kind',k);
   setup();for(const t of targets) $('[data-link-target="'+t+'"]').click();
   assert(!$('#link-save').disabled,$('#links p').textContent);
   assert.match($('#links pre').textContent,/refresh_link/);
   $(k==='java'?'#link-open':'#link-save').click();assert(!$('#links'));
 }
 link('child','text',['label','value']);
 link('parent','options',['child'],()=>{
   fill('#link-options','A=a\nB=b,c','input');fill('#link-after','link1');$('#link-init').click()
 },true);
 link('kind','query',['names','first','grid','log'],()=>{
   fill('#link-arg0','kind');fill('#link-arg1','minimum');$('#link-init').click();
   $('#link-add').click();fill('#link-source1','go')
 });
 link('reset','group',['one']);
 link('reset','clear',['label','child']);
 link('child','index',['extra']);
 link('active','visible',['log'],()=>fill('#link-flag','checked'));
 link('minimum','table',['grid'],()=>fill('#link-event0','action'));
 link('active','enabled',['value'],()=>fill('#link-flag','checked'));
 link('value','text',['extra']);
 link('reset','java',[],()=>{$('#link-add').click();fill('#link-source1','minimum');fill('#link-event1','action')});
 await wait(()=>opened.length||errors.length);assert.deepEqual(errors,[]);assert.equal(opened[0][0],helper);assert(opened[0][1].selection);
 const body=fs.readFileSync(helper,'utf8').replace('public void handle','private int count;\n    public void handle').replace('// TODO 在此加入 Java 邏輯','ui.go.setText("manual" + (++count));');
 assert(body.includes('manual'));fs.writeFileSync(helper,body);
 await wait(()=>fs.existsSync(f));panel.dispose();
 await clickTool('開啟 .swing.json');await wait(()=>$('.JButton'));
 let diffs=0;const exec=api.commands.executeCommand;
 api.commands.executeCommand=async(cmd,...a)=>{if(cmd==='vscode.diff'){diffs++;return}return exec(cmd,...a)};
 api.Uri.parse=uri;api.workspace.textDocuments=[];
 api.workspace.registerTextDocumentContentProvider=()=>({dispose(){}});
 api.window.showWarningMessage=async()=> '備份後更新';
 api.window.showInformationMessage=async()=>{};
 for(let i=0;i<3;i++){
   select('label');fill('#prop-w',String(140+i));$('button[data-mode=split]').click();
   clipboard=undefined;$('#copy-all').click();await wait(()=>clipboard);
   $('#export').click();await wait(()=>opened.length===i+2||errors.length);
   assert.deepEqual(errors,[]);assert.equal(fs.readFileSync(path.join(cwd,'Bound.java'),'utf8'),clipboard);
   assert(fs.readFileSync(helper).equals(Buffer.from(body)));
 }
 assert.equal(diffs,2);assert.equal(fs.readdirSync(cwd).filter(n=>n.includes('.backup-')).length,2);
 panel.dispose();api.commands.executeCommand=exec;
 const cp='.'+path.delimiter+path.resolve(process.env.TEST_DRIVER)+'/*';
 const {execFileSync}=require('node:child_process');
 execFileSync('javac',['--release','8','-encoding','UTF-8','-cp',cp,'-d','.','Bound.java','BoundController.java',path.resolve(__dirname,'../test/BoundSmoke.java')],{cwd,stdio:'inherit'});
 execFileSync('java',['-Djava.awt.headless=true','-cp',cp,'BoundSmoke'],{cwd,stdio:'inherit',timeout:60000});
});