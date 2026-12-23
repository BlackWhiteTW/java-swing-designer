'use strict';
(function (root) {
  const cards = [];
  let cat, imports;
  function group(category, packages) {
    cat = category;
    imports = packages
      .split(' ')
      .map((pkg) => 'import ' + pkg + ';')
      .join('\n');
  }
  function add(title, aliases, api, usage, code, tip, related, owner) {
    const source = 'https://docs.oracle.com/javase/8/docs/api/' + owner.replaceAll('.', '/') + '.html';
    const desc =
      usage +
      '\n\n方法　' +
      api +
      '\n放置位置　把 import 放在類別前，下面的完整方法放在類別內、其他方法外。\n' +
      imports +
      '\n相關　' +
      related +
      '\n來源　' +
      source;
    cards.push({
      id: 'task' + cards.length,
      title,
      aliases: aliases.split('|'),
      cat,
      api,
      usage,
      imports,
      desc,
      code,
      tip,
      related,
      source,
      language: 'Java',
      tags: aliases + ' ' + api,
    });
  }
  group('集合與文字', 'java.util.*');
  add(
    'ArrayList 排序，從小到大',
    'ArrayList怎麼排序|排序|升冪|sort arraylist|Collections.sort',
    'static <T extends Comparable<? super T>> void Collections.sort(List<T> list)',
    '傳入可修改的數字清單，原地升冪排序，沒有回傳值。例子會印出 [2, 10, 30]。',
    'static void ascending() {\n    ArrayList<Integer> values = new ArrayList<>(Arrays.asList(30, 2, 10));\n    Collections.sort(values);\n    System.out.println(values);\n}',
    '字串的 10 排在 2 前面。數字要先轉 Integer。',
    'List.sort、Integer.parseInt',
    'java.util.Collections',
  );
  add(
    'ArrayList 由大到小排序',
    'ArrayList由大到小排序|降冪|倒序排序|descending|Collections.reverseOrder',
    'void List.sort(Comparator<? super E> c)',
    '傳入數字，回傳排序後的新清單，不更動原本的資料。',
    'static List<Integer> descending(List<Integer> input) {\n    List<Integer> copy = new ArrayList<>(input);\n    copy.sort(Collections.reverseOrder());\n    return copy;\n}',
    '先排再反轉和單純 reverse 不同。此例不接受 null 元素。',
    'Collections.sort、Comparator.reverseOrder',
    'java.util.List',
  );
  add(
    '依姓名排序物件',
    '依姓名排序|按姓名|物件排序|sort by name|Comparator.comparing',
    'static <T,U extends Comparable<? super U>> Comparator<T> Comparator.comparing(java.util.function.Function<? super T,? extends U> keyExtractor)',
    '列物件有 name 欄位。取出字串作為排序鍵，直接修改原清單。',
    'static class Person { String name; Person(String s) { name = s; } }\nstatic void byName(List<Person> rows) {\n    rows.sort(Comparator.comparing(p -> p.name));\n}',
    '自然順序不等於筆畫或拼音。中文可另傳 Collator。',
    'Collator.getInstance、thenComparing',
    'java.util.Comparator',
  );
  add(
    '按數字欄位排序，避免 10 排在 2 前',
    '依年齡排序|數字排序|comparingInt',
    'static <T> Comparator<T> Comparator.comparingInt(java.util.function.ToIntFunction<? super T> keyExtractor)',
    '資料每列至少兩欄，索引 1 為整數文字。直接修改排序。',
    'static void byScore(List<String[]> rows) {\n    rows.sort(Comparator.comparingInt(r -> Integer.parseInt(r[1].trim())));\n}',
    '先驗證缺欄與整數格式，避免比較到一半拋例外。',
    'List.sort、NumberFormatException',
    'java.util.Comparator',
  );
  add(
    '保留順序去掉重複文字',
    '去重|不重複|unique|LinkedHashSet',
    'LinkedHashSet(Collection<? extends E> c)',
    '傳入文字清單，回傳保留每一種文字第一次出現順序的 ArrayList。',
    'static ArrayList<String> distinct(List<String> rows) {\n    return new ArrayList<>(new LinkedHashSet<>(rows));\n}',
    '大小寫和前後空白會影響相等判斷。',
    'String.trim、Set.add',
    'java.util.LinkedHashSet',
  );
  add(
    '分割一行文字並保留空欄',
    '字串切割|分欄|split|空欄',
    'String[] String.split(String regex, int limit)',
    '以逗號切割，回傳陣列。輸入 a,b, 會保留第三欄空字串。',
    'static String[] fields(String line) {\n    return line.split(",", -1);\n}',
    '分隔符是正規表示式，含引號及內嵌逗號的 CSV 要另外處理。',
    'Pattern.quote、String.join',
    'java.lang.String',
  );
  add(
    '文字轉整數，格式錯誤時提示',
    'NumberFormatException|字串轉數字|parseInt|空白',
    'static int Integer.parseInt(String s)',
    '傳入可能有空白的文字。失敗回傳 null，呼叫端先檢查再運算。',
    'static Integer readNumber(String text) {\n    if (text == null) return null;\n    try { return Integer.parseInt(text.trim()); }\n    catch (NumberFormatException ex) { return null; }\n}',
    '小數、空字串或超出 int 範圍都會失敗。',
    'Long.parseLong、BigInteger',
    'java.lang.Integer',
  );
  group(
    'UTF-8 檔案',
    'java.nio.file.* java.nio.charset.StandardCharsets java.io.* java.util.List java.util.ArrayList javax.swing.*',
  );
  add(
    '讀取檔案文字到 JLabel',
    '讀取檔案文字到 label|讀檔顯示標籤|讀取檔案到JLabel|file to label|讀檔到label',
    'static List<String> Files.readAllLines(Path path, java.nio.charset.Charset cs) throws IOException · void JLabel.setText(String text)',
    '把小檔第一行顯示在 label。按鈕事件可傳入 Paths.get("notes.txt") 和畫布標籤。空檔清空。',
    'static void fileLabel(Path path, JLabel label) throws IOException {\n    List<String> lines = Files.readAllLines(path, StandardCharsets.UTF_8);\n    label.putClientProperty("html.disable", Boolean.TRUE);\n    label.setText(lines.isEmpty() ? "" : lines.get(0));\n}',
    'JLabel 不會用換行符自動分行。顯示整份請用 JTextArea。預先處理 IOException。',
    'JTextArea.setText、Files.newBufferedReader',
    'java.nio.file.Files',
  );
  add(
    '檔案逐行讀進 ArrayList<String>',
    '檔案逐行讀進 ArrayList<String>|讀取檔案文字到string ArrayList|讀檔到ArrayList|每行一個元素|read file into arraylist',
    'static List<String> Files.readAllLines(Path path, java.nio.charset.Charset cs) throws IOException',
    '回傳可增刪或排序的 ArrayList，每行一筆，不含換行字元。呼叫 readRows(Paths.get("notes.txt"))。',
    'static ArrayList<String> readRows(Path path) throws IOException {\n    List<String> lines = Files.readAllLines(path, StandardCharsets.UTF_8);\n    return new ArrayList<>(lines);\n}',
    '不要把回傳的 List 強制轉型成 ArrayList。大檔改用 readLine。',
    'Collections.sort、BufferedReader.readLine',
    'java.nio.file.Files',
  );
  add(
    '檔案文字讀成一個 String',
    '檔案文字讀成 String|讀取檔案文字到string|讀整份檔案|readAllBytes|file to string',
    'static byte[] Files.readAllBytes(Path path) throws IOException',
    '小檔一次讀入並保留原本換行。回傳 UTF-8 字串。',
    'static String readText(Path path) throws IOException {\n    return new String(Files.readAllBytes(path), StandardCharsets.UTF_8);\n}',
    'Java 8 沒有 Files.readString。路徑相對於執行目錄。',
    'Paths.get、Path.toAbsolutePath',
    'java.nio.file.Files',
  );
  add(
    '整份檔案顯示在多行文字區',
    '讀取檔案到JTextArea|多行顯示|檔案到文字區|file to textarea',
    'void JTextArea.setText(String t) · void JTextArea.setCaretPosition(int position)',
    '讀取小檔後更新文字區，游標移回第一行。',
    'static void previewFile(Path path, JTextArea area) throws IOException {\n    String body = new String(Files.readAllBytes(path), StandardCharsets.UTF_8);\n    area.setText(body);\n    area.setCaretPosition(0);\n}',
    '大型 I/O 放背景工作，元件更新回 Swing EDT。',
    'SwingWorker、JScrollPane',
    'javax.swing.text.JTextComponent',
  );
  add(
    '逐行讀大檔並略過空白',
    '逐行讀檔|BufferedReader.readLine|讀大檔|newBufferedReader',
    'String BufferedReader.readLine() throws IOException',
    '傳入路徑，回傳非空行數。區塊結束自動關閉檔案。',
    'static long countRows(Path path) throws IOException {\n    long count = 0;\n    try (BufferedReader in = Files.newBufferedReader(path, StandardCharsets.UTF_8)) {\n        String line;\n        while ((line = in.readLine()) != null) {\n            if (!line.trim().isEmpty()) count++;\n        }\n    }\n    return count;\n}',
    '讀到檔尾才回 null。空字串仍是一行。',
    'Files.readAllLines、try-with-resources',
    'java.io.BufferedReader',
  );
  add(
    '寫入檔案或追加一行',
    '寫檔|存檔|追加文字|Files.write|append file',
    'static Path Files.write(Path path, byte[] bytes, OpenOption... options) throws IOException',
    '傳 true 追加，false 覆寫。回傳寫入的路徑。先選測試檔。',
    'static Path saveLine(Path path, String text, boolean append) throws IOException {\n    byte[] data = (text + System.lineSeparator()).getBytes(StandardCharsets.UTF_8);\n    return Files.write(path, data, StandardOpenOption.CREATE,\n        append ? StandardOpenOption.APPEND : StandardOpenOption.TRUNCATE_EXISTING);\n}',
    '覆寫會清空舊內容。上層目錄必須存在。',
    'Files.newBufferedWriter、CREATE_NEW',
    'java.nio.file.Files',
  );
  add(
    '找出相對路徑指向哪個檔案',
    '找不到檔案|NoSuchFileException|FileNotFoundException|相對路徑',
    'Path Path.toAbsolutePath()',
    '傳入檔名，檢查是否為一般檔案，回傳實際查找的絕對路徑。',
    'static Path locate(String name) throws IOException {\n    Path p = Paths.get(name).toAbsolutePath().normalize();\n    if (!Files.isRegularFile(p)) throw new FileNotFoundException(p.toString());\n    return p;\n}',
    '目前目錄未必是 .java 所在的資料夾。',
    'Files.isRegularFile、Path.resolve',
    'java.nio.file.Path',
  );
  group('JDBC 與資料庫', 'java.sql.* javax.swing.* javax.swing.table.DefaultTableModel java.nio.file.Path');
  add(
    '用本機 UCanAccess 開啟 Access 副本',
    '資料庫連線|連接mdb|accdb|找不到驅動|No suitable driver|UCanAccess',
    'static Connection DriverManager.getConnection(String url) throws SQLException',
    '先在 Access 助手選五份本機 JAR。使用獨立副本，傳入 Path。連線由此方法關閉。',
    'static void connect(Path copy) throws SQLException {\n    String url = "jdbc:ucanaccess://" + copy.toAbsolutePath();\n    try (Connection db = DriverManager.getConnection(url)) {\n        System.out.println(db.getMetaData().getDriverName());\n    }\n}',
    '只用可信任的本機路徑及驅動。Windows 執行時使用 -cp ".;driver\\\\*"。',
    'DatabaseMetaData、https://ucanaccess.sourceforge.net/site.html',
    'java.sql.DriverManager',
  );
  add(
    '用兩個條件和 LIKE 查詢',
    '多條件查詢|模糊搜尋|PreparedStatement.setInt|setString|like and',
    'void PreparedStatement.setString(int parameterIndex, String x) throws SQLException · void PreparedStatement.setInt(int parameterIndex, int x) throws SQLException',
    '傳入已開啟的連線、關鍵字和最低數量。輸出符合的名稱和數量，保留外層連線。',
    'static void filter(Connection db, String word, int min) throws SQLException {\n    String sql = "SELECT Name, Qty FROM Items WHERE Name LIKE ? AND Qty >= ?";\n    try (PreparedStatement q = db.prepareStatement(sql)) {\n        q.setString(1, "%" + word + "%");\n        q.setInt(2, min);\n        try (ResultSet r = q.executeQuery()) {\n            while (r.next()) System.out.println(r.getString(1) + " " + r.getInt(2));\n        }\n    }\n}',
    '參數從 1 開始。不要把問號包在引號中。LIKE 的 % 會匹配任意長度。',
    'Connection.prepareStatement、ResultSet.next',
    'java.sql.PreparedStatement',
  );
  add(
    '從資料庫把資料加進下拉選單',
    '從資料庫把資料加進下拉選單|資料庫下拉|查詢結果到JComboBox|jdbc combobox|資料庫載入選項',
    'void DefaultComboBoxModel.addElement(E anObject) · void JComboBox.setModel(ComboBoxModel<E> aModel)',
    '傳入尚未呼叫 next 的查詢結果，讀取第一欄建立新模型，再一次替換原選單。呼叫端關閉結果集。',
    'static void fillCombo(ResultSet rows, JComboBox<String> box) throws SQLException {\n    DefaultComboBoxModel<String> m = new DefaultComboBoxModel<>();\n    while (rows.next()) {\n        String v = rows.getString(1);\n        if (v != null) m.addElement(v);\n    }\n    box.setModel(m);\n}',
    '先組好模型再換入。空結果也要換入空模型。不要依賴換模型自動觸發下層刷新。',
    'DISTINCT、ORDER BY、getSelectedItem',
    'javax.swing.DefaultComboBoxModel',
  );
  add(
    '查詢結果放入 JTable',
    '查詢結果放入 JTable|資料庫顯示表格|ResultSet到表格|jdbc table|DefaultTableModel.addRow',
    'ResultSetMetaData ResultSet.getMetaData() throws SQLException · void DefaultTableModel.addRow(Object[] rowData)',
    '輸入未讀的 ResultSet 及表格，自動依欄位標籤產生表頭並顯示所有列。',
    'static void showRows(ResultSet rows, JTable table) throws SQLException {\n    ResultSetMetaData meta = rows.getMetaData();\n    int count = meta.getColumnCount();\n    DefaultTableModel model = new DefaultTableModel();\n    for (int i = 1; i <= count; i++) model.addColumn(meta.getColumnLabel(i));\n    while (rows.next()) {\n        Object[] row = new Object[count];\n        for (int i = 0; i < count; i++) row[i] = rows.getObject(i + 1);\n        model.addRow(row);\n    }\n    table.setModel(model);\n}',
    'JDBC 欄號從 1 開始，陣列從 0 開始。呼叫端要關閉 ResultSet。',
    'JTable.setModel、ResultSet.getObject',
    'java.sql.ResultSetMetaData',
  );
  add(
    '資料庫查詢無結果，清除舊顯示',
    '資料庫查詢無結果|查不到|查無資料|清空表格|setRowCount',
    'boolean ResultSet.next() throws SQLException · void DefaultTableModel.setRowCount(int rowCount)',
    '輸入剛查出的結果、兩欄模型和訊息標籤。先清掉舊列，再逐列加入。',
    'static void reload(ResultSet rows, DefaultTableModel model, JLabel info) throws SQLException {\n    model.setRowCount(0);\n    while (rows.next()) model.addRow(new Object[]{rows.getString(1), rows.getObject(2)});\n    info.setText(model.getRowCount() == 0 ? "查無資料" : "");\n}',
    '先呼叫一次 next 再 while(next()) 會漏掉第一列。',
    'ResultSet.getString、JTable.getModel',
    'javax.swing.table.DefaultTableModel',
  );
  add(
    '區分資料庫 NULL 和數值零',
    'ResultSet.wasNull|空值|SQL NULL|getInt',
    'int ResultSet.getInt(int columnIndex) throws SQLException · boolean ResultSet.wasNull() throws SQLException',
    '游標須在有效列，回傳可為 null 的整數。',
    'static Integer quantity(ResultSet row) throws SQLException {\n    int value = row.getInt(1);\n    return row.wasNull() ? null : Integer.valueOf(value);\n}',
    'wasNull 只檢查上一次讀取的欄位。',
    'ResultSet.getObject、PreparedStatement.setNull',
    'java.sql.ResultSet',
  );

  group('元件連動', 'javax.swing.* java.awt.event.* javax.swing.event.*');
  add(
    '選擇變更連動，只處理新選項',
    '選擇變更連動|下拉選單連動|ItemEvent.SELECTED|JComboBox.addItemListener|item listener',
    'void JComboBox.addItemListener(ItemListener aListener) · int ItemEvent.getStateChange()',
    '在建構子綁定一次。選取新值才更新標籤，不處理取消選取。',
    'static void bind(JComboBox<String> box, JLabel out) {\n    box.addItemListener(e -> {\n        if (e.getStateChange() != ItemEvent.SELECTED) return;\n        out.setText(String.valueOf(e.getItem()));\n    });\n}',
    '從 A 換 B 通常先取消 A 才選 B。清空時沒有 SELECTED，要另清除目標。',
    'JComboBox.addActionListener、getSelectedIndex',
    'java.awt.event.ItemEvent',
  );
  add(
    '取得選中值或索引，處理空項',
    'JComboBox.getSelectedItem|索引|選單值|下拉選單',
    'Object JComboBox.getSelectedItem() · int JComboBox.getSelectedIndex()',
    '傳入下拉選單，回傳索引與文字。第一項是 0。',
    'static String current(JComboBox<String> box) {\n    Object value = box.getSelectedItem();\n    int index = box.getSelectedIndex();\n    return index < 0 || value == null ? "" : index + " " + value;\n}',
    '可編輯選單輸入清單外的文字也可能回傳 -1。',
    'setSelectedIndex(-1)',
    'javax.swing.JComboBox',
  );
  add(
    '重設選項，取消整組單選',
    '重設選項|清空單選|ButtonGroup.clearSelection|reset',
    'void ButtonGroup.clearSelection()',
    '將既有群組傳入，清除全部選取，不移除按鈕。',
    'static void reset(JButton button, ButtonGroup group, JLabel info) {\n    button.addActionListener(e -> {\n        group.clearSelection();\n        info.setText("");\n    });\n}',
    '用原來執行 group.add 的群組。取消也可能發出 ItemEvent。',
    'ButtonGroup.getSelection、isSelected',
    'javax.swing.ButtonGroup',
  );
  add(
    '初始化和按鈕共用更新方法',
    '共享 refresh|初始化|按鈕點擊|ActionListener|refresh()',
    'void AbstractButton.addActionListener(ActionListener l) · void Runnable.run()',
    '元件與模型備妥後綁定一次，再主動呼叫一次。',
    'static void connect(JButton button, JTextField source, JLabel dest) {\n    Runnable refresh = () -> dest.setText(source.getText().trim());\n    button.addActionListener(e -> refresh.run());\n    source.addActionListener(e -> refresh.run());\n    refresh.run();\n}',
    'Enter 才觸發文字欄的 Action。不要在 refresh 內再次註冊。',
    'DocumentListener、SwingUtilities.invokeLater',
    'javax.swing.AbstractButton',
  );
  add(
    '文字改變立即顯示，包含貼上',
    '文字變動|DocumentListener|JTextField.getText|即時更新',
    'void Document.addDocumentListener(DocumentListener listener)',
    '綁到輸入欄的文件，將增刪後的文字寫到另一元件。',
    'static void mirror(JTextField field, JTextArea area) {\n    field.getDocument().addDocumentListener(new DocumentListener() {\n        void update() { area.setText(field.getText()); }\n        public void insertUpdate(DocumentEvent e) { update(); }\n        public void removeUpdate(DocumentEvent e) { update(); }\n        public void changedUpdate(DocumentEvent e) { update(); }\n    });\n}',
    '不可在通知中改同一份 Document。取代字串可能先刪後加。',
    'KeyAdapter.keyReleased',
    'javax.swing.text.Document',
  );
  add(
    '替換下拉清單並明確更新下一層',
    '重建模型|DefaultComboBoxModel|動態 List|setModel',
    'void JComboBox.setModel(ComboBoxModel<E> aModel)',
    '傳入清單和更新下一層的動作，整批替換後呼叫一次。',
    'static void replace(JComboBox<String> box, java.util.List<String> data, Runnable refresh) {\n    DefaultComboBoxModel<String> model = new DefaultComboBoxModel<>();\n    for (String item : data) model.addElement(item);\n    box.setModel(model);\n    refresh.run();\n}',
    '空清單的選取值是 null。避免再讓另一個監聽器做同一件事。',
    'DefaultComboBoxModel.addElement',
    'javax.swing.JComboBox',
  );
  add(
    '勾選後啟用輸入框',
    '勾選連動|setEnabled|JCheckBox.isSelected',
    'boolean AbstractButton.isSelected() · void JComponent.setEnabled(boolean enabled)',
    '依目前是否勾選設定欄位，並跟隨後續變更。',
    'static void enable(JCheckBox check, JTextField field) {\n    field.setEnabled(check.isSelected());\n    check.addItemListener(e -> field.setEnabled(check.isSelected()));\n}',
    '停用控制項仍保留舊值。需要清空請另用 setText("")。',
    'setVisible、setEditable',
    'javax.swing.AbstractButton',
  );
  add(
    'JLabel 安全顯示多行純文字',
    '多行標籤|JLabel.setText|html escape',
    'void JLabel.setText(String text)',
    '先轉義外部文字再加 HTML 換行，長文建議用 JTextArea。',
    'static void lines(JLabel label, String text) {\n    String safe = text.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;");\n    label.setText("<html>" + safe.replace("\\r\\n", "\\n").replace("\\n", "<br>") + "</html>");\n}',
    '不要直接拼入未轉義的文字，HTML 可包含圖片連結。',
    'JTextArea.setLineWrap',
    'javax.swing.JLabel',
  );
  const norm = (s) =>
    s
      .normalize('NFKC')
      .toLowerCase()
      .replace(/怎麼|如何|請問|我要|[^\p{L}\p{N}]+/gu, '');
  function find(query, category = '', errors = false) {
    const q = norm(query),
      words = query.split(/\s+/).map(norm).filter(Boolean);
    return cards
      .filter((c) => !category || c.cat === category)
      .map((c) => {
        const names = [c.title, ...c.aliases].map(norm),
          all = norm([c.api, c.tip, c.usage, c.code, ...names].join(' '));
        const score = !q
          ? 1
          : names.includes(q)
            ? 100
            : names.some((n) => n.includes(q))
              ? 70
              : errors && norm(c.tip).includes(q)
                ? 65
                : all.includes(q)
                  ? 50
                  : words.every((w) => all.includes(w))
                    ? 25
                    : names.some((n) => n.length >= 3 && q.includes(n))
                      ? 10
                      : 0;
        return { c, score };
      })
      .filter((r) => r.score)
      .sort((a, b) => b.score - a.score)
      .map((r) => r.c);
  }
  const api = { cards, find };
  if (typeof module !== 'undefined') module.exports = api;
  else root.SwingTasks = api;
})(globalThis);
