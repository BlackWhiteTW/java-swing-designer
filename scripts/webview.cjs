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
let provider, listener, document, panel, win, receive, clipboard;
const $ = selector => win.document.querySelector(selector);
const wait = async predicate => {
  for (let i=0;i<300;i++) {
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
const extension = require(path.join(root,'src/extension.js'));
const activate = () => extension.activate({extensionUri:uri(root), subscriptions:[],
  globalState:{get:()=>false,update:async()=>{}}});
const command = name=>commands.get('swingDesigner.'+name)();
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

test('New → drop → properties → undo/redo → save → Open → export without overwrite',async()=>{
  await command('new');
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
  await command('open');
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
  await command('reference');
  await wait(()=>$('#insert') && !$('#insert').disabled);
  const count=()=>$('#results').children.length;
  assert.equal(count(),28);
  assert.equal($('#category').options.length,8);
  fill('#category','Swing GUI');
  assert.equal(count(),6);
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
