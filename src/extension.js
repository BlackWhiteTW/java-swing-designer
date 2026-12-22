'use strict';
const vscode = require('vscode');
const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');
const model = require('../media/model');
const {reviewed} = require('./export');
const editor = 'swingDesigner.editor';

function local(uri) {
  if (uri.scheme !== 'file' || uri.authority || !uri.fsPath.endsWith('.swing.json')) {
    throw new Error('請選擇本機的 .swing.json 設計檔');
  }
  return uri.fsPath;
}
function report(e) {
  vscode.window.showErrorMessage('Swing Designer • ' + (e.code === 'EEXIST'
    ? '檔案已存在，未覆寫。請換檔名或 Java 類別名。' : e.message));
}
async function showDesign(uri = vscode.window.activeTextEditor?.document.uri) {
  try {
    if (!uri) return;
    local(uri);
    const group = vscode.window.tabGroups.activeTabGroup;
    const original = group.activeTab;
    await vscode.commands.executeCommand('vscode.openWith', uri, editor);
    // openWith can leave the original text tab beside the new designer.
    const opened = group.activeTab?.input;
    if (original?.input instanceof vscode.TabInputText && !original.isDirty &&
        !original.isPinned && group.tabs.includes(original) &&
        original.input.uri.toString() === uri.toString() &&
        opened instanceof vscode.TabInputCustom && opened.viewType === editor &&
        opened.uri.toString() === uri.toString()) {
      await vscode.window.tabGroups.close(original, true);
    }
  } catch (e) { report(e); }
}
// A fresh profile may resolve a startup file before caching custom editors.
// Never take over a dirty buffer, a diff, a broken design or a user association.
function startupDesign() {
  const doc = vscode.window.activeTextEditor?.document;
  const input = vscode.window.tabGroups.activeTabGroup.activeTab?.input;
  if (!doc || doc.isDirty || !(input instanceof vscode.TabInputText) ||
      input.uri.toString() !== doc.uri.toString()) return;
  try {
    local(doc.uri);
    const settings = vscode.workspace.getConfiguration('workbench', doc.uri)
      .inspect('editorAssociations');
    if (settings?.globalValue || settings?.workspaceValue || settings?.workspaceFolderValue) return;
    model.decode(doc.getText());
    return doc.uri;
  } catch { return; }
}
async function start(create) {
  try {
    let uri;
    if (create) {
      const folder = vscode.workspace.workspaceFolders?.[0]?.uri;
      uri = await vscode.window.showSaveDialog({
        defaultUri: folder && folder.scheme === 'file'
          ? vscode.Uri.joinPath(folder, 'MainForm.swing.json')
          : vscode.Uri.file(path.join(require('os').homedir(), 'MainForm.swing.json')),
        saveLabel: '新增 Swing 設計'
      });
      if (!uri) return;
      if (!uri.path.endsWith('.swing.json')) uri = uri.with({path:uri.path + '.swing.json'});
      await fs.writeFile(local(uri), model.encode(model.blank()), {flag:'wx'});
    } else {
      [uri] = await vscode.window.showOpenDialog({canSelectMany:false,
        filters:{'Swing Design':['json']}, openLabel:'開啟 Swing 設計'}) || [];
      if (!uri) return;
      local(uri);
    }
    await showDesign(uri);
  } catch (e) { report(e); }
}
async function webviewHtml(panel, media, filename) {
  const view = panel.webview;
  view.options = {enableScripts:true, localResourceRoots:[media]};
  const resource = name => view.asWebviewUri(vscode.Uri.joinPath(media, name)).toString();
  const nonce = crypto.randomBytes(20).toString('hex');
  const template = await fs.readFile(vscode.Uri.joinPath(media, filename).fsPath, 'utf8');
  return template.replaceAll('{{nonce}}', nonce).replaceAll('{{source}}', view.cspSource)
    .replace(/\{\{file:([a-z.]+)\}\}/g, (_, name) => resource(name));
}
async function resolve(document, panel, media) {
  const file = local(document.uri);
  const view = panel.webview;
  const html = await webviewHtml(panel, media, 'index.html');
  const read = () => model.decode(document.getText());
  const post = message => view.postMessage(message);
  function refresh() {
    try { post({kind:'load', design:read()}); }
    catch (e) { post({kind:'invalid', error:e.message}); }
  }
  let expected;
  const listener = vscode.workspace.onDidChangeTextDocument(event => {
    if (event.document !== document || !event.contentChanges.length) return;
    if (document.getText().replace(/\r\n/g, '\n') !== expected) refresh();
  });
  panel.onDidDispose(() => listener.dispose());

  async function handle(message) {
    const {kind, design} = message;
    if (kind === 'ready') return refresh();
    if(kind==='schema'){
      const ext=message.format==='mdb'?'mdb':'accdb';
      const job={className:'AccessInfo',components:[],database:{file:'sample.'+ext}};
      void require('./runner').start(vscode,job,true).then(data=>post({kind:'schema',data}),e=>{post({kind:'schema'});report(e)});
      return
    }
    if (kind === 'copyJava' && typeof message.text==='string' && message.text.length<=4000000) {
      await vscode.env.clipboard.writeText(message.text);
      return post({kind:'status',text:'已複製 Java 程式碼'});
    }
    if (!['edit','save','export','run'].includes(kind)) return;
    const current = model.encode(read());
    if (current !== model.encode(kind === 'edit' ? message.before : design)) {
      throw new Error('文件已變更，已重新讀取最新內容。');
    }
    if (kind === 'edit') {
      const next = model.encode(design);
      const edit = new vscode.WorkspaceEdit();
      edit.replace(document.uri, new vscode.Range(document.positionAt(0),
        document.positionAt(document.getText().length)), next);
      expected = next;
      try {
        if (!await vscode.workspace.applyEdit(edit)) throw new Error('套用失敗，請重試');
      } finally { expected = undefined; }
      return;
    }
    if (document.isDirty && !await document.save()) throw new Error('設計未儲存，已停止操作');
    if (model.encode(read()) !== current) throw new Error('文件已變更，請重試');
    if (kind === 'save') return post({kind:'status', text:'已儲存 ' + path.basename(file)});
    if(kind==='run'){
      const dir=await require('./runner').start(vscode,design);
      if(dir)post({kind:'status',text:'測試目錄（結束後可刪除） '+dir});
      return
    }
    const target=await reviewed(vscode,path.dirname(file),design);
    if(!target)return;
    post({kind:'status', text:'已匯出 ' + path.basename(target)});
    await vscode.window.showTextDocument(vscode.Uri.file(target), {preview:false});
  }
  // Serialize edits and toolbar actions so a quick export waits for the last drag.
  let queue = Promise.resolve();
  view.onDidReceiveMessage(message => {
    queue = queue.then(() => handle(message)).catch(e => {
      if (message.kind === 'edit') refresh();
      report(e);
    });
  });
  view.html = html;
}
function activate(context,searchEngine) {
  const media = vscode.Uri.joinPath(context.extensionUri, 'media');
  context.subscriptions.push(
    require('./sidebar').register(vscode, searchEngine ? 'Enhanced' : 'Standard'),
    require('./access').register(vscode,media,webviewHtml,report),
    require('./searchPanel').register(vscode,media,webviewHtml,report,searchEngine),
    require('./reference').register(vscode, media, webviewHtml, report),
    vscode.commands.registerCommand('swingDesigner.new', () => start(true)),
    vscode.commands.registerCommand('swingDesigner.open', () => start(false)),
    vscode.commands.registerCommand('swingDesigner.show', showDesign),
    vscode.window.registerCustomEditorProvider(editor, {
      resolveCustomTextEditor: (doc,panel) => resolve(doc,panel,media)
    }, {webviewOptions:{retainContextWhenHidden:true}, supportsMultipleEditorsPerDocument:false})
  );
  if (!context.globalState.get('initialized')) {
    const uri = startupDesign();
    if (uri) void showDesign(uri);
    return context.globalState.update('initialized', true);
  }
}
module.exports = {activate};
