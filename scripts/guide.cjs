const { cards } = require('../media/tasks');
console.log(
  '# Java 8 離線任務速查｜1.6.0\n\n用 Ctrl+F 找中文任務或 Java 方法。每張卡可獨立使用，import 放在 class 前，方法放進 class 內。Swing 更新放在事件執行緒，大檔及慢查詢用 SwingWorker 處理，完成後回到事件執行緒更新畫面。範例只使用自訂欄名，請依自己的測試資料修改。\n\nAccess 需自備 ucanaccess-3.0.3.1.jar、jackcess-2.1.3.jar、hsqldb.jar、commons-lang-2.6.jar、commons-logging-1.1.1.jar。用連線助手檢查後放在 driver，從專案目錄於 Windows 執行 `java -Djava.io.tmpdir=. -cp ".;driver\\*" MainForm`。資料庫請先複製。驅動文件 https://ucanaccess.sourceforge.net/site.html 。考試請遵守授課規則。\n',
);
for (const [i, c] of cards.entries()) console.log(i + 1 + '. ' + c.title.replaceAll('<', '&lt;'));
for (const [i, c] of cards.entries())
  console.log(
    '\n## ' +
      (i + 1) +
      '　' +
      c.title.replaceAll('<', '&lt;') +
      '\n\n' +
      c.usage +
      '\n\n`' +
      c.api +
      '`\n\n```java\n' +
      c.imports +
      '\n\n' +
      c.code +
      '\n```\n\n**常見錯誤**　' +
      c.tip +
      '\n\n**相關**　' +
      c.related +
      '　[Java SE 8](' +
      c.source +
      ')',
  );
