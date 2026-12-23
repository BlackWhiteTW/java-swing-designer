'use strict';
const {version} = require('../package.json');

function register(vscode, edition) {
  function item(label, icon, tooltip, action) {
    const row = new vscode.TreeItem(label, vscode.TreeItemCollapsibleState.None);
    row.iconPath = new vscode.ThemeIcon(icon);
    row.tooltip = tooltip;
    if (action) row.command = {command: 'swingDesigner.' + action, title: label};
    return row;
  }

  // Selection belongs to each designer Webview. Never guess which form to edit.
  const events = item('事件與程式邏輯', 'lightbulb',
    '在設計器選取支援事件的元件，按右側「連動／用 Java 編寫」、「組裝事件邏輯」或「編輯事件步驟」。');
  events.description = '先選取元件 → 連動／Java';
  const rows = [
    item('建立 Swing 設計', 'new-file', '選擇新設計檔的儲存位置', 'new'),
    item('開啟 .swing.json', 'folder-opened', '開啟本機 Swing 設計檔', 'open'),
    item('Java 速查', 'book', '離線查閱內建 Java 8 任務、API 與錯誤說明，並排開啟', 'reference'),
    item('本機文件檢索', 'search', '選擇本機資料夾或檔案後搜尋', 'library'),
    item('Access / JDBC 連線助手', 'database', '檢查驅動程式並建立連線範例', 'access'),
    events,
    item(edition + ' ' + version, 'info', '目前安裝的 Java Swing Designer 版本')
  ];
  return vscode.window.registerTreeDataProvider('swingDesigner.tools', {
    getChildren: parent => parent ? [] : rows,
    getTreeItem: row => row
  });
}

module.exports = {register};
