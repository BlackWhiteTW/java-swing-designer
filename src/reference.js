'use strict';
const path = require('node:path');
const entries = require('./reference.json');

function register(vscode, media, webviewHtml, report) {
  let panel;
  const ui = vscode.window;
  return vscode.commands.registerCommand('swingDesigner.reference', async () => {
    if (panel) return panel.reveal();
    let target = ui.activeTextEditor;
    const current = ui.createWebviewPanel(
      'swingDesigner.reference',
      'Java 離線速查',
      vscode.ViewColumn.Beside,
      { retainContextWhenHidden: true },
    );
    panel = current;
    const view = current.webview;
    const editor = () => {
      const doc = target?.document;
      if (!doc || doc.isClosed || !ui.visibleTextEditors.includes(target)) return;
      if (!['file', 'untitled'].includes(doc.uri.scheme) || doc.uri.authority) return;
      if (doc.uri.scheme === 'untitled' ? doc.languageId === 'java' : /\.java$/i.test(doc.uri.fsPath))
        return target;
    };
    const status = (text) => view.postMessage({ kind: 'status', text });
    const update = () =>
      view.postMessage({ kind: 'target', name: editor() ? path.basename(target.document.uri.fsPath) : '' });
    const focus = ui.onDidChangeActiveTextEditor((next) => {
      if (next) {
        target = next;
        update();
      }
    });
    const visible = ui.onDidChangeVisibleTextEditors(update);
    current.onDidDispose(() => {
      focus.dispose();
      visible.dispose();
      panel = undefined;
    });
    view.onDidReceiveMessage(async (message) => {
      try {
        if (message?.kind === 'ready') {
          await view.postMessage({ kind: 'entries', entries });
          return update();
        }
        const task = require('../media/tasks').cards.find((e) => e.id === message?.id);
        const entry =
          task ||
          entries.find((e) => e.id === message?.id) ||
          require('../media/knowledge').entries.find((e) => e.id === message?.id);
        if (!entry) return;
        if (message.kind === 'copyClass' && task) {
          await vscode.env.clipboard.writeText(task.complete);
          return status('已複製完整類別與 imports');
        }
        if (message.kind === 'copyImports' && (task || entry.owner)) {
          const text = task
            ? task.imports
            : entry.imports
                .split(' ')
                .map((p) => 'import ' + p + ';')
                .join('\n');
          await vscode.env.clipboard.writeText(text);
          return status('已複製 imports，請放在類別前');
        }
        if (message.kind === 'copy') {
          await vscode.env.clipboard.writeText(entry.code);
          return status('已複製程式碼');
        }
        if (message.kind !== 'insert' || entry.language !== 'Java') return;
        const dest = editor();
        if (!dest) return status('請先在旁邊開啟 Java 檔並放置游標');
        if (dest.selections.length !== 1 || !dest.selection.isEmpty)
          return status('請取消選取並只保留一個游標，避免覆蓋文字');
        if (task) {
          const confirm = await ui.showWarningMessage(
            '將類別內片段插入 ' + path.basename(dest.document.uri.fsPath) + '？',
            { modal: true, detail: task.imports + '\n（請自行加入 import）\n' + task.code },
            '插入',
          );
          if (
            confirm !== '插入' ||
            editor() !== dest ||
            !dest.selection.isEmpty ||
            dest.selections.length !== 1
          )
            return status('已取消插入');
        }
        const snippet = new vscode.SnippetString().appendText(entry.code);
        const ok = await dest.insertSnippet(snippet, dest.selection.active);
        return status(
          ok
            ? '已插入 ' + path.basename(dest.document.uri.fsPath) + '，可用復原取消'
            : '無法插入，請確認檔案可編輯',
        );
      } catch (e) {
        report(e);
      }
    });
    try {
      const html = await webviewHtml(current, media, 'reference.html');
      if (panel === current) view.html = html;
    } catch (e) {
      current.dispose();
      report(e);
    }
  });
}
module.exports = { register };
