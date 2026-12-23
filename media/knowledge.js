'use strict';
(function (root) {
  const api = typeof module !== 'undefined' ? require('./api') : root.SwingAPI;
  const topics = [];
  function topic(section, title, desc, code, tip, src = 'Java SE 8 JLS §' + section) {
    topics.push({
      id: 'topic' + topics.length,
      title,
      cat: section === 'DB' ? '08 JDBC 與查詢' : '09 語法、演算法與物件',
      desc,
      tip,
      code,
      source: src,
      kind: '主題',
      language: section === 'DB' ? 'SQL' : '語法',
    });
  }
  topic(
    '15',
    '算式、整數除法、型別轉換',
    '運算優先序可用括號明示，除法前先轉 double。',
    'double mean = (3 + 4) / 2.0;',
    '兩個 int 先相除會截掉小數。'
  );
  topic(
    '14.9',
    'if / else 條件判斷',
    '先檢查空值，再讀取長度。',
    'String s = "Ab";\nif (s != null && !s.isEmpty()) {\n    System.out.println(s);\n} else { System.out.println("-"); }',
    '&& 和 || 會短路。'
  );
  topic(
    '14.11',
    'switch / case / default 多分支',
    '根據整數、字串或列舉值選擇分支。',
    'int choice = 2;\nswitch (choice) {\n    case 1: System.out.println("A"); break;\n    case 2: System.out.println("B"); break;\n    default: break;\n}',
    '省略 break 時會接著執行下一分支。'
  );
  topic(
    '14.14',
    'for / break / continue 計次迴圈',
    'continue 跳過本輪，break 結束最內層迴圈。',
    'for (int i = 0; i < 6; i++) {\n    if (i == 0) continue;\n    if (i == 4) break;\n    System.out.println(i);\n}',
    '檢查上界是否包含最後一項。'
  );
  topic(
    '14.12–14.13',
    'while / do-while 迴圈',
    'while 先判斷。do-while 至少執行一次。',
    'int i = 0;\nwhile (i < 2) i++;\ndo { i--; } while (i > 0);',
    '條件需能結束，do-while 最後有分號。'
  );
  topic(
    '10',
    'array / matrix 陣列、矩陣、foreach',
    '二維陣列的各列可以有不同長度。',
    'int[][] grid = {{1,2},{3}};\nfor (int[] row : grid) {\n    for (int v : row) System.out.println(v);\n}',
    '陣列是 length，字串是 length()。'
  );
  topic(
    '8.4',
    '方法與遞迴 recursion',
    '回傳值需符合宣告，每次遞迴縮小問題。',
    'static int depth(int n) {\n    return n <= 0 ? 0 : 1 + depth(n - 1);\n}',
    '放在類別內。深度過大可能 StackOverflowError。'
  );
  topic(
    '8.4.9',
    'overload 多載與參數',
    '同名方法可有不同的參數列。',
    'static int twice(int n) { return n * 2; }\nstatic double twice(double n) { return n * 2; }',
    '單改回傳型別不能多載。'
  );
  topic(
    '8',
    'class 類別、物件、建構子、this、getter / setter',
    'private 欄位可由公開方法存取。',
    'class Box {\n    private int size;\n    Box(int size) { this.size = size; }\n    public int getSize() { return size; }\n    public void setSize(int size) { this.size = size; }\n}\nBox b = new Box(3);',
    '建構子和類別同名，沒有回傳型別。'
  );
  topic(
    '6.6',
    '存取修飾 public protected private、作用域 scope',
    '區域變數限宣告後的區塊。省略成員存取修飾代表同套件可用。',
    'class RecordBox { private int id; protected int value; public int get() { return id; } }',
    'protected 的跨套件存取還受子類別及接收者限制。'
  );
  topic(
    '8.3',
    'static / final 靜態欄位與常數',
    'static 由類別共用，final 限制再次指派。',
    'class Limits { static final int CAP = 12; }',
    'final 參照所指向的物件仍可改變。'
  );
  topic(
    '8.4.8',
    'extends / abstract / super / override 繼承、覆寫與多型',
    '父類別陣列可以持有子類別物件。',
    'abstract class Base { Base(int n) {} abstract int id(); }\nclass Child extends Base {\n    Child() { super(1); }\n    @Override int id() { return 1; }\n}\nBase[] rows = {new Child()};\nSystem.out.println(rows[0].id());',
    '建構子中的 super 呼叫須在第一行。'
  );
  topic(
    '9',
    'interface / implements 介面與實作',
    '類別提供介面定義的方法。',
    'interface Named { String name(); }\nclass Tag implements Named { public String name() { return "A"; } }',
    '請放在類別層級，實作公開方法需用 public。'
  );
  topic(
    '14.19',
    'synchronized 同步與鎖',
    '共用同一把鎖保護資料。',
    'class Counter {\n    private int n;\n    synchronized int next() { return ++n; }\n}',
    '不同實例的實例鎖彼此獨立。'
  );
  topic(
    '14.20',
    'try / catch 例外處理',
    '捕捉能處理的例外並提示格式。',
    'try { Integer.parseInt("x"); }\ncatch (NumberFormatException e) { System.out.println(e.getMessage()); }',
    '子類別例外寫在父類別前面。'
  );
  topic(
    '14.20.3',
    'try-with-resources 自動關閉、逐行讀檔',
    '在區塊離開時逆序關閉 AutoCloseable 資源。',
    'try (java.io.BufferedReader in = java.nio.file.Files.newBufferedReader(\n        java.nio.file.Paths.get("sample.txt"), java.nio.charset.StandardCharsets.UTF_8)) {\n    String line;\n    while ((line = in.readLine()) != null) System.out.println(line);\n} catch (java.io.IOException e) { System.err.println(e.getMessage()); }',
    '相對路徑依目前執行目錄，不一定等於原始碼位置。'
  );
  topic(
    '14.20.3',
    'JDBC try-with-resources 多條件參數查詢',
    '連線由呼叫端提供，查詢和結果集在本方法關閉。',
    'static void read(java.sql.Connection db, int min, String prefix) throws java.sql.SQLException {\n    String sql = "SELECT Name FROM Items WHERE Qty >= ? AND Name LIKE ?";\n    try (java.sql.PreparedStatement q = db.prepareStatement(sql)) {\n        q.setInt(1, min);\n        q.setString(2, prefix + "%");\n        try (java.sql.ResultSet rows = q.executeQuery()) {\n            while (rows.next()) System.out.println(rows.getString(1));\n        }\n    }\n}',
    '條件值用參數，欄位名用白名單。'
  );
  topic(
    'DB',
    'SELECT DISTINCT WHERE AND OR LIKE ORDER BY NULL',
    'SELECT 選欄位，WHERE 過濾，DISTINCT 去重，ORDER BY 排序，括號決定 AND 與 OR 分組。',
    'SELECT DISTINCT Name FROM Items\nWHERE (Name LIKE ? OR Name IS NULL) AND Qty >= ?\nORDER BY Name',
    'SQL NULL 要用 IS NULL，不能用 = NULL。',
    'JDBC 4.2 PreparedStatement 與 SQL 查詢語法'
  );
  topic(
    'DB',
    'UCanAccess 相對路徑、五個 JAR 與 classpath',
    '將本機授權驅動放在 driver 子資料夾，使用 Access 助手核對。',
    'ucanaccess-3.0.3.1.jar\njackcess-2.1.3.jar\nhsqldb.jar\ncommons-lang-2.6.jar\ncommons-logging-1.1.1.jar\n\njavac -encoding UTF-8 -cp ".;driver\\*" MainForm.java\njava -Djava.io.tmpdir=. -cp ".;driver\\*" MainForm',
    'Windows 使用分號。macOS 與 Linux 使用冒號。只使用可信任副本。',
    '本機連線助手 · UCanAccess 3.0.3.1'
  );
  topics.at(-1).language = '環境';
  const aliases = [
    ['輸入 掃描', 'Scanner'],
    ['鍵盤 按鍵', 'KeyEvent addKeyListener'],
    ['字串 整數', 'String Integer'],
    ['檔案 路徑', 'Files Path File'],
    ['文字變動 文字改變 即時更新 輸入時', 'addDocumentListener addKeyListener keyReleased'],
    ['顏色 色彩 換色', 'setForeground setBackground Color'],
    ['查詢 參數 資料庫', 'prepareStatement executeQuery setString ResultSet'],
    ['讀檔 讀取檔案 檔案讀取', 'readAllLines readLine newBufferedReader'],
    ['寫檔 存檔 追加', 'write newBufferedWriter append'],
    ['對話框 彈窗 提示訊息', 'showMessageDialog'],
    ['亂數 隨機 抽籤', 'random nextInt shuffle'],
    ['去重 不重複', 'HashSet LinkedHashSet TreeSet'],
    ['排序 比較器', 'sort compare naturalOrder'],
    ['按鈕 點擊 按下', 'addActionListener JButton'],
    ['游標 光標', 'setCaretPosition'],
    ['截取 擷取 子字串', 'substring'],
    ['表格 清單模型', 'JTable DefaultTableModel addRow setModel'],
    ['下拉 選取 選項', 'JComboBox getSelectedItem getSelectedIndex'],
    ['解析 數字轉換 字串轉整數', 'parseInt parseLong parseDouble'],
    ['四捨五入 捨入', 'setScale RoundingMode'],
    ['執行緒 同步 多執行緒', 'Thread Runnable synchronized'],
    ['空值 空字串', 'isEmpty wasNull setNull'],
  ];
  const norm = (s) => s.normalize('NFKC').toLowerCase();
  const entries = [...api, ...topics].map((x) => {
    const terms = aliases
      .filter(([, keys]) => keys.split(' ').some((k) => (x.title + ' ' + x.desc).includes(k)))
      .map(([s]) => s);
    return {
      ...x,
      language: x.language || 'API',
      tags: [...terms, x.owner, x.name, x.signature, x.type, x.returns, x.errors, x.kind].join(' '),
    };
  });
  function find(query, cat = '', list = entries) {
    const words = norm(query).trim().split(/\s+/).filter(Boolean);
    return list
      .filter((e) => !cat || e.cat === cat)
      .map((e) => {
        const title = norm(e.title),
          tags = norm(e.tags || ''),
          body = norm([e.desc, e.code, e.cat, e.tip].join(' '));
        const scores = words.map((w) =>
          title.startsWith(w + '(')
            ? 16
            : title.includes(w)
              ? 8
              : tags.includes(w)
                ? 4
                : body.includes(w)
                  ? 1
                  : 0
        );
        return scores.includes(0) ? null : { e, score: scores.reduce((a, b) => a + b, 0) };
      })
      .filter(Boolean)
      .sort((a, b) => b.score - a.score)
      .map((x) => x.e);
  }
  function help(x) {
    if (!x.owner) return x.desc + (x.source ? '\n\n來源　' + x.source : '');
    return [
      x.desc,
      '',
      x.kind + '　' + x.title,
      '參數　' + (x.signature || '無'),
      '回傳　' + x.returns,
      '宣告例外　' + (x.errors || '無受檢例外'),
      '範例匯入　' +
        x.imports
          .split(' ')
          .map((s) => 'import ' + s + ';')
          .join(' '),
      '來源　Java SE 8 API · ' + x.owner + ' · ' + x.name,
    ].join('\n');
  }
  const data = { entries, find, help };
  if (typeof module !== 'undefined') module.exports = data;
  else root.SwingKnowledge = data;
})(globalThis);
