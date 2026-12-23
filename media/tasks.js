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
    '把 ucanaccess-3.0.3.1.jar、jackcess-2.1.3.jar、hsqldb.jar、commons-lang-2.6.jar 和 commons-logging-1.1.1.jar 放在 driver，從上層目錄執行。傳入本機副本的 Path，例如 java.nio.file.Paths.get("sample.accdb")。連線由方法關閉。',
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

  group('集合', 'java.util.* java.math.BigDecimal');
  add(
    '依姓氏排序自訂物件，再比名字',
    '物件排序|姓氏|姓氏優先|sort by surname|thenComparing',
    'default Comparator<T> thenComparing(Comparator<? super T> other)',
    '傳入可修改的 Person 清單，原地依姓再依名排列。用兩個欄位保留複姓。',
    'static class Person {\n    final String family, given;\n    Person(String f, String g) { family = f; given = g; }\n}\nstatic void order(List<Person> rows) {\n    rows.sort(Comparator.comparing((Person p) -> p.family)\n        .thenComparing(p -> p.given));\n}',
    '預設依字元順序，並非筆畫。若資料只有全名，不宜直接截第一個字當姓。',
    'Comparator.comparing、List.sort',
    'java.util.Comparator',
  );
  add(
    '商品按價格降序，同價依名稱升冪',
    '價格排序|售價由高到低|descending price|Comparator.reversed',
    'default Comparator<T> reversed()',
    '傳入商品清單並原地排序。只反轉第一個比較器，保留同價品名的順序規則。',
    'static class Product {\n    final String name;\n    final BigDecimal price;\n    Product(String n, String p) { name = n; price = new BigDecimal(p); }\n}\nstatic void prices(List<Product> rows) {\n    rows.sort(Comparator.comparing((Product p) -> p.price)\n        .reversed().thenComparing(p -> p.name));\n}',
    '金額請傳合法十進位字串，否則會拋 NumberFormatException。若把 reversed 放在最後會連名稱也倒序。',
    'BigDecimal.compareTo、Comparator.thenComparing',
    'java.util.Comparator',
  );
  add(
    '刪除清單內符合條件的項目，不跳過相鄰值',
    '刪除項目|移除空白|Iterator.remove|removeIf|remove from list',
    'void Iterator.remove()',
    '傳入可修改的 ArrayList，原地移除 null 或空白，回傳刪除數。',
    'static int clean(ArrayList<String> rows) {\n    int before = rows.size();\n    Iterator<String> it = rows.iterator();\n    while (it.hasNext()) {\n        String s = it.next();\n        if (s == null || s.trim().isEmpty()) it.remove();\n    }\n    return before - rows.size();\n}',
    '每次 next 後才可 remove 一次。增序用索引刪除會跳過下一項。只需過濾可用 rows.removeIf(s -> s == null || s.trim().isEmpty())。',
    'ArrayList.removeIf、Iterator.next',
    'java.util.Iterator',
  );
  add(
    '搜尋清單、計數與找最大最小值',
    'indexOf|清單尋找|統計次數|最大最小|frequency',
    'static int Collections.frequency(Collection<?> c, Object o)',
    '輸入不含 null 的整數清單和目標。回傳第一個索引、出現次數及上下界。',
    'static String stats(List<Integer> list, int key) {\n    if (list.isEmpty()) return "空清單";\n    return "位置=" + list.indexOf(key) + " 次數=" + Collections.frequency(list, key)\n        + " 最小=" + Collections.min(list) + " 最大=" + Collections.max(list);\n}',
    '找不到時 indexOf 是 -1。直接對空清單呼叫 min 或 max 會拋 NoSuchElementException。',
    'List.contains、Collections.max、Collections.min',
    'java.util.Collections',
  );
  add(
    '用 Map 分組並去重，保留加入順序',
    '分組去重|group by|LinkedHashMap|computeIfAbsent',
    'default V Map.computeIfAbsent(K key, java.util.function.Function<? super K,? extends V> mappingFunction)',
    '傳入「分類,名稱」各列，回傳分類對應的不重複名稱集合。',
    'static Map<String, Set<String>> group(List<String> lines) {\n    Map<String, Set<String>> result = new LinkedHashMap<>();\n    for (String line : lines) {\n        String[] f = line.split(",", 2);\n        if (f.length == 2) result.computeIfAbsent(f[0].trim(), k -> new LinkedHashSet<>())\n                               .add(f[1].trim());\n    }\n    return result;\n}',
    '只解析第一個逗號，不處理引號。要允許重複值時改用 List。',
    'LinkedHashSet.add、Map.merge',
    'java.util.Map',
  );
  add(
    '陣列和可增刪 ArrayList 雙向轉換',
    'List轉array|array轉ArrayList|toArray|Arrays.asList',
    '<T> T[] List.toArray(T[] a)',
    '傳入字串陣列，建立可增刪清單後回傳新的字串陣列。',
    'static String[] convert(String[] input) {\n    ArrayList<String> list = new ArrayList<>(Arrays.asList(input));\n    list.add("new");\n    return list.toArray(new String[0]);\n}',
    'Arrays.asList 回傳固定大小的檢視，直接 add 會拋 UnsupportedOperationException。int[] 不是 Integer[]。',
    'Arrays.asList、ArrayList.add',
    'java.util.List',
  );

  group(
    '檔案',
    'java.nio.file.* java.nio.charset.* java.io.* java.util.* javax.swing.* javax.swing.table.DefaultTableModel',
  );
  add(
    '逐行讀取文字檔到 ArrayList 再排序',
    '文字檔每一行|逐行讀檔排序|read file lines sort|讀檔清單排序',
    'static List<String> Files.readAllLines(Path path, Charset cs) throws IOException',
    '輸入 UTF-8 路徑，回傳升冪排列的可增刪清單。例如兩行 pear、apple 會得到 [apple, pear]。',
    'static ArrayList<String> sortedLines(Path path) throws IOException {\n    ArrayList<String> rows = new ArrayList<>(Files.readAllLines(path, StandardCharsets.UTF_8));\n    if (!rows.isEmpty()) rows.set(0, rows.get(0).replaceFirst("^\\uFEFF", ""));\n    Collections.sort(rows);\n    return rows;\n}',
    '按文字比較時 10 在 2 前面。若每行是數字，改用 rows.sort(Comparator.comparingInt(Integer::parseInt)) 並先處理空行。',
    'Collections.sort、Files.newBufferedReader',
    'java.nio.file.Files',
  );
  add(
    '讀取多行中文檔案，安全顯示到 JLabel',
    '多行檔到標籤|中文文字檔標籤|multiline file label|多行文字 label',
    'void JLabel.setText(String text)',
    '傳入小型 UTF-8 檔路徑與標籤。每行都顯示，空檔清空。請在 Swing 事件執行緒更新元件。',
    'static void fileLines(Path path, JLabel label) throws IOException {\n    List<String> rows = Files.readAllLines(path, StandardCharsets.UTF_8);\n    StringJoiner html = new StringJoiner("<br>", "<html>", "</html>");\n    for (String s : rows) html.add(s.replace("&", "&amp;")\n        .replace("<", "&lt;").replace(">", "&gt;"));\n    label.putClientProperty("html.disable", null);\n    label.setText(rows.isEmpty() ? "" : html.toString());\n}',
    'JLabel 不會單靠換行符換行。先跳脫外部內容再加標籤。大檔用背景執行緒讀取，改顯示在 JTextArea。',
    'JTextArea.setText、Files.readAllLines',
    'javax.swing.JLabel',
  );
  add(
    '讀取中文檔，選擇 UTF-8 或 MS950 並移除 BOM',
    '亂碼|編碼|Big5|MS950|BOM|BufferedReader',
    'static BufferedReader Files.newBufferedReader(Path path, Charset cs) throws IOException',
    '傳入路徑與已確認的舊編碼旗標。回傳逐行字串，僅移除檔首 BOM。',
    'static ArrayList<String> decode(Path path, boolean legacy) throws IOException {\n    Charset cs = legacy ? Charset.forName("MS950") : StandardCharsets.UTF_8;\n    ArrayList<String> result = new ArrayList<>();\n    try (BufferedReader in = Files.newBufferedReader(path, cs)) {\n        String line;\n        while ((line = in.readLine()) != null) {\n            if (result.isEmpty() && line.startsWith("\\uFEFF")) line = line.substring(1);\n            result.add(line);\n        }\n    }\n    return result;\n}',
    '這不是自動偵測。無此編碼會拋 UnsupportedCharsetException，解碼失敗可檢查 MalformedInputException。',
    'Charset.isSupported、BufferedReader.readLine',
    'java.nio.file.Files',
  );
  add(
    '讀檔失敗時分辨路徑、權限及編碼',
    '讀檔失敗|錯誤處理|IOException|NoSuchFileException|檔案打不開',
    'static List<String> Files.readAllLines(Path path, Charset cs) throws IOException',
    '傳入本機 Path，回傳內容或可顯示在狀態列的錯誤訊息。',
    'static String tryRead(Path path) {\n    try {\n        return String.join("\\n", Files.readAllLines(path, StandardCharsets.UTF_8));\n    } catch (NoSuchFileException ex) {\n        return "找不到 " + path.toAbsolutePath();\n    } catch (AccessDeniedException ex) {\n        return "沒有讀取權限";\n    } catch (MalformedInputException ex) {\n        return "請確認檔案是否為 UTF-8";\n    } catch (IOException ex) {\n        return "讀檔失敗 " + ex.getMessage();\n    }\n}',
    '子類別例外要放在 IOException 前面。正式程式可將內容和錯誤分開傳給呼叫端。',
    'Path.toAbsolutePath、Files.isRegularFile',
    'java.io.IOException',
  );
  add(
    '檔案逐行分欄，依數量排序後填入表格、文字區及選單',
    '文字檔分欄|檔案排序到JTable|檔案到下拉選單|file to combo|file to table',
    'void JTable.setModel(javax.swing.table.TableModel dataModel)',
    '輸入 UTF-8 小檔，每行如 pen,12。先存入物件清單，再依數量升冪更新三個元件。輸入錯誤保留舊畫面。',
    'static class Row {\n    String name; int qty;\n    Row(String n, int q) { name = n; qty = q; }\n}\nstatic void load(Path path, JTable table, JComboBox<String> box, JTextArea area) throws IOException {\n    ArrayList<Row> rows = new ArrayList<>();\n    for (String s : Files.readAllLines(path, StandardCharsets.UTF_8)) {\n        String[] f = s.split(",", -1);\n        if (f.length != 2) throw new IOException("欄數錯誤");\n        try { rows.add(new Row(f[0].trim(), Integer.parseInt(f[1].trim()))); }\n        catch (NumberFormatException ex) { throw new IOException("數量必須是整數", ex); }\n    }\n    rows.sort(Comparator.comparingInt(r -> r.qty));\n    DefaultTableModel model = new DefaultTableModel(new String[]{"名稱", "數量"}, 0);\n    DefaultComboBoxModel<String> choices = new DefaultComboBoxModel<>();\n    StringBuilder text = new StringBuilder();\n    for (Row r : rows) {\n        model.addRow(new Object[]{r.name, r.qty});\n        choices.addElement(r.name);\n        text.append(r.name).append(" ").append(r.qty).append("\\n");\n    }\n    table.setModel(model);\n    box.setModel(choices);\n    area.setText(text.toString());\n}',
    '只適用簡單逗號分欄，含引號或欄內逗號要用 CSV 解析器。大檔應分開背景讀取與介面更新。',
    'String.split、DefaultTableModel.addRow、Comparator.comparingInt',
    'javax.swing.JTable',
  );

  group('資料庫', 'java.sql.* java.util.* javax.swing.*');
  add(
    '將資料庫每一列的所有欄位讀成 ArrayList',
    '結果集清單|ResultSet轉ArrayList|jdbc rows list|每列所有欄',
    'Object ResultSet.getObject(int columnIndex) throws SQLException',
    '傳入未呼叫 next 的查詢結果。回傳每列一個 Object[] 的清單，保留 SQL NULL，呼叫端負責關閉。',
    'static ArrayList<Object[]> readRows(ResultSet rs) throws SQLException {\n    int width = rs.getMetaData().getColumnCount();\n    ArrayList<Object[]> rows = new ArrayList<>();\n    while (rs.next()) {\n        Object[] row = new Object[width];\n        for (int i = 0; i < width; i++) row[i] = rs.getObject(i + 1);\n        rows.add(row);\n    }\n    return rows;\n}',
    'JDBC 欄位從 1 起算，陣列從 0 起算。每列要建立新的陣列。若只要文字，可改用 getString。',
    'ResultSetMetaData.getColumnCount、ResultSet.wasNull',
    'java.sql.ResultSet',
  );
  add(
    'PreparedStatement 動態組合多個條件與 LIKE',
    '多參數|選填條件|動態查詢|PreparedStatement AND LIKE|jdbc optional filters',
    'PreparedStatement Connection.prepareStatement(String sql) throws SQLException',
    '傳入已開啟的連線、可空白的名稱與可為 null 的數量下限，回傳符合的名稱清單。表名及欄名固定，只有條件值可由輸入提供。',
    'static List<String> search(Connection db, String name, Integer min) throws SQLException {\n    boolean byName = name != null && !name.trim().isEmpty();\n    String sql = "SELECT Title FROM Items WHERE 1=1";\n    if (byName) sql += " AND Title LIKE ?";\n    if (min != null) sql += " AND Qty >= ?";\n    List<String> results = new ArrayList<>();\n    try (PreparedStatement q = db.prepareStatement(sql)) {\n        int p = 1;\n        if (byName) q.setString(p++, "%" + name.trim() + "%");\n        if (min != null) q.setInt(p++, min);\n        try (ResultSet rs = q.executeQuery()) {\n            while (rs.next()) results.add(rs.getString(1));\n        }\n    }\n    return results;\n}',
    '綁定順序要和條件一致。% 與 _ 有萬用字元語意。兩個條件都空時會讀全部，必要時先拒絕。',
    'PreparedStatement.setString、PreparedStatement.setInt',
    'java.sql.Connection',
  );
  add(
    '先清空下拉清單再重新載入查詢結果',
    '下拉選單刷新|清除並重查|reload combo|重新載入選項|removeAllElements',
    'void JComboBox.setModel(ComboBoxModel<E> aModel)',
    '傳入表單已有的選單與查詢結果。先換成空模型，載入成功後再換入完成的模型，無資料或失敗不會沿用舊選項。',
    'static void reload(JComboBox<String> box, ResultSet rs) throws SQLException {\n    box.setModel(new DefaultComboBoxModel<String>());\n    DefaultComboBoxModel<String> next = new DefaultComboBoxModel<>();\n    while (rs.next()) {\n        String value = rs.getString(1);\n        if (value != null) next.addElement(value);\n    }\n    box.setModel(next);\n}',
    '呼叫端負責關閉 rs。若要避免兩次換模型，先建好新模型再一次替換。更新後主動呼叫下層 refresh。',
    'DefaultComboBoxModel.addElement、JComboBox.getSelectedIndex',
    'javax.swing.JComboBox',
  );
  add(
    '選取 ComboBox 後顯示同一筆資料的其他欄位',
    '選單對應欄位|選擇後顯示其它欄|combobox show details|ItemEvent.SELECTED',
    'void JComboBox.addItemListener(java.awt.event.ItemListener aListener)',
    '在 Controller 建立 Map<String, String> details = new LinkedHashMap<>()，用 Runnable refresh = bind(ui.combo, ui.label, details) 綁定一次。查詢後傳入 load(rs, ui.combo, details, refresh)，第一欄為選單鍵，第二欄顯示在標籤。請換成自己的元件名。',
    'static Runnable bind(JComboBox<String> box, JLabel label, Map<String, String> details) {\n    label.putClientProperty("html.disable", Boolean.TRUE);\n    Runnable refresh = () -> {\n        Object key = box.getSelectedItem();\n        label.setText(key == null ? "" : Objects.toString(details.get(key), ""));\n    };\n    box.addItemListener(e -> {\n        if (e.getStateChange() == java.awt.event.ItemEvent.SELECTED\n                || box.getSelectedItem() == null) refresh.run();\n    });\n    refresh.run();\n    return refresh;\n}\nstatic void load(ResultSet rows, JComboBox<String> box,\n                 Map<String, String> details, Runnable refresh) throws SQLException {\n    Map<String, String> next = new LinkedHashMap<>();\n    while (rows.next()) {\n        String key = rows.getString(1);\n        if (key != null) next.put(key, rows.getString(2));\n    }\n    details.clear();\n    details.putAll(next);\n    box.setModel(new DefaultComboBoxModel<>(details.keySet().toArray(new String[0])));\n    refresh.run();\n}',
    '第一欄要唯一，重複鍵會保留最後一筆。空結果與取消選取會清空標籤。load 可能拋 SQLException，由呼叫端關閉結果集。Action 可能重選也觸發，Item 切換時會先取消再選取。',
    'JComboBox.getSelectedItem、ItemEvent.getStateChange',
    'javax.swing.JComboBox',
  );
  add(
    '查詢失敗時讀取 SQLException 並關閉資源',
    'SQLState|SQLException|資料庫錯誤|關閉連線',
    'String SQLException.getSQLState()',
    '傳入可信任的本機 JDBC URL，回傳資料筆數或簡短錯誤訊息。連線、敘述與結果依反序關閉。',
    'static String count(String url) {\n    try (Connection db = DriverManager.getConnection(url);\n         PreparedStatement ps = db.prepareStatement("SELECT COUNT(*) FROM Items");\n         ResultSet rs = ps.executeQuery()) {\n        return rs.next() ? Long.toString(rs.getLong(1)) : "查無資料";\n    } catch (SQLException e) {\n        return "SQLState=" + e.getSQLState() + " code=" + e.getErrorCode();\n    }\n}',
    'SQLState 可能為 null。請先確認 JAR、工作目錄、表名與權限，不要把含密碼的連線字串寫入紀錄。',
    'DriverManager.getConnection、SQLException.getMessage',
    'java.sql.SQLException',
  );

  group('Swing', 'javax.swing.* java.util.List java.awt.event.*');
  add(
    '重建選單模型時避免連動重入，初始化只綁一次',
    'setModel重入|連動迴圈|重複觸發|refresh combo',
    'void JComboBox.setModel(ComboBoxModel<E> aModel)',
    '為同一個下拉框建立一個 Binding。之後傳入清單呼叫 load，更新模型後明確更新標籤一次。',
    'static class Binding {\n    final JComboBox<String> box; final JLabel out;\n    boolean busy;\n    Binding(JComboBox<String> b, JLabel label) {\n        box = b; out = label;\n        box.addItemListener(e -> {\n            if (!busy && e.getStateChange() == ItemEvent.SELECTED) refresh();\n        });\n    }\n    void load(List<String> values) {\n        if (busy) return;\n        busy = true;\n        try {\n            box.setModel(new DefaultComboBoxModel<>(values.toArray(new String[0])));\n            refresh();\n        } finally { busy = false; }\n    }\n    void refresh() {\n        out.putClientProperty("html.disable", Boolean.TRUE);\n        out.setText(java.util.Objects.toString(box.getSelectedItem(), ""));\n    }\n}',
    'busy 只能擋同步且有檢查旗標的回呼。不要在 load 裡反覆 addItemListener。',
    'ItemEvent.SELECTED、JComboBox.addActionListener',
    'javax.swing.JComboBox',
  );
  add(
    '文字欄按 Enter 或按鈕送出，判斷空白',
    'JTextField.getText|按下Enter|輸入框取值|ActionListener',
    'String javax.swing.text.JTextComponent.getText()',
    '綁定一次，兩種動作共用同一段讀取與顯示邏輯。',
    'static void submit(JTextField text, JButton go, JLabel out) {\n    out.putClientProperty("html.disable", Boolean.TRUE);\n    ActionListener action = e -> {\n        String s = text.getText().trim();\n        out.setText(s.isEmpty() ? "請輸入內容" : s);\n    };\n    text.addActionListener(action);\n    go.addActionListener(action);\n}',
    'getText 回傳字串。不要用 == 比內容。若要在每次增刪時更新請改用 DocumentListener。',
    'String.trim、JLabel.setText',
    'javax.swing.text.JTextComponent',
  );

  group('流程', 'java.util.Scanner java.math.*');
  add(
    'Scanner 先讀整數再讀下一行',
    'Scanner.nextLine|跳過一行|nextInt換行',
    'String Scanner.nextLine()',
    '傳入現有 Scanner，讀取首行整數並回傳下一行說明。資源由呼叫端管理。',
    'static String read(Scanner in) {\n    if (!in.hasNextInt()) return "請輸入整數";\n    int n = in.nextInt();\n    if (in.hasNextLine()) in.nextLine();\n    return n + " " + (in.hasNextLine() ? in.nextLine() : "");\n}',
    'nextInt 不會讀掉行尾。此例捨棄第一行剩餘內容。沒有下一行直接讀會拋 NoSuchElementException。',
    'Scanner.hasNextLine、Scanner.nextInt',
    'java.util.Scanner',
  );
  add(
    '用迴圈與 BigInteger 累乘大整數',
    '階乘|大數乘法|for迴圈|BigInteger.multiply',
    'BigInteger BigInteger.multiply(BigInteger val)',
    '輸入非負整數，回傳連乘結果。零次迴圈回傳一。',
    'static BigInteger product(int n) {\n    if (n < 0) throw new IllegalArgumentException("不可為負");\n    BigInteger result = BigInteger.ONE;\n    for (long i = 2; i <= n; i++) result = result.multiply(BigInteger.valueOf(i));\n    return result;\n}',
    'BigInteger 不可變，須接回傳值。大輸入仍會耗費記憶體及時間。',
    'BigInteger.valueOf、BigInteger.add',
    'java.math.BigInteger',
  );
  add(
    'BigDecimal 除法與四捨五入',
    '小數精度|金額平均|BigDecimal.divide|四捨五入',
    'BigDecimal BigDecimal.divide(BigDecimal divisor, int scale, RoundingMode roundingMode)',
    '輸入金額字串與正的份數，回傳保留兩位小數的文字。',
    'static String share(String amount, int n) {\n    if (n <= 0) throw new IllegalArgumentException("份數須為正");\n    return new BigDecimal(amount).divide(BigDecimal.valueOf(n), 2, RoundingMode.HALF_UP)\n        .toPlainString();\n}',
    '無法整除時省略捨入模式可能拋 ArithmeticException，無效字串會拋 NumberFormatException。',
    'BigDecimal.setScale、RoundingMode.HALF_UP',
    'java.math.BigDecimal',
  );
  add(
    '方法與遞迴，拆解字串計數',
    '遞迴終止條件|recursive method|字元出現次數',
    'char String.charAt(int index)',
    '輸入短字串與目標字元，回傳命中次數。每次只推進一格。',
    'static int count(String s, char target) { return visit(s, target, 0); }\nstatic int visit(String s, char target, int i) {\n    if (i >= s.length()) return 0;\n    return (s.charAt(i) == target ? 1 : 0) + visit(s, target, i + 1);\n}',
    '超長文字可能 StackOverflowError，請改用迴圈。char 代表一個 UTF-16 單位。',
    'String.length、String.charAt',
    'java.lang.String',
  );
  group('OOP', 'java.util.List');
  add(
    '介面與多型，讓不同物件共用一個方法',
    '實作介面|覆寫方法|implements|override|polymorphism',
    'T List.get(int index)',
    '傳入實作 Named 的清單，呼叫各物件自己的 name。空清單回傳空字串。',
    'interface Named { String name(); }\nstatic class Tag implements Named {\n    private final String value;\n    Tag(String text) { this.value = text; }\n    @Override public String name() { return value; }\n}\nstatic String first(List<? extends Named> items) {\n    return items.isEmpty() ? "" : items.get(0).name();\n}',
    '介面方法實作須為 public。覆寫保留簽章，多載則更換參數。空清單取第零項會拋 IndexOutOfBoundsException。',
    'List.isEmpty、Override',
    'java.util.List',
  );

  const concepts = {
    file: /檔案|檔|file|讀入文字/,
    lines: /逐行|每一?行|多行|分行|lines|一行一行/,
    list: /arraylist|清單|列表|list/,
    sort: /排序|排列|排好|sort|升冪|降冪|降序|由大到小|由小到大|高到低|descending/,
    down: /降序|降冪|由大到小|高到低|descending|reverseorder/,
    family: /姓氏|依姓|照姓|surname/,
    person: /物件|對象|object|person/,
    price: /價格|售價|金額|price/,
    remove: /刪|移除|跳過|removeif|iterator/,
    label: /label|標籤/,
    text: /string|字串/,
    db: /資料庫|查詢|jdbc|resultset|sql|資料表/,
    row: /每一?列|逐筆|每筆|每一?行|rows/,
    column: /欄|column|細節|details/,
    box: /combo|下拉|選單/,
    clear: /清空|清除|重設|reset|清掉/,
    reload: /重新|重載|重讀|刷新|reload|再載入/,
    select: /選取|選擇|選中|點選|selected/,
    show: /顯示|呈現|show/,
    table: /表格|表單格|jtable|tablemodel/,
    condition: /條件|where|參數|filters/,
    bind: /preparedstatement|參數化/,
    dynamic: /動態|多個|多重|選填|optional/,
    failure: /失敗|錯誤|例外|exception|找不到檔/,
    encoding: /編碼|亂碼|ms950|big5|bom/,
    guard: /重入|重複觸發|重複執行|防止迴圈/,
    model: /模型|model/,
    split: /分欄|切割|split/,
    area: /textarea|文字區/,
  };
  const intent = [
    'list sort',
    'list sort down',
    'list sort person',
    'list sort column',
    'list',
    'text split',
    'text',
    'file label show',
    'file lines list text',
    'file text',
    'file area lines show',
    'file lines',
    'file',
    'file failure',
    'db',
    'db condition bind',
    'db box',
    'db table show',
    'db clear table',
    'db',
    'box select show label',
    'box select',
    'clear',
    'reload',
    'area show',
    'box model',
    'select',
    'label lines show',
    'family person sort list',
    'price sort down list',
    'remove list',
    'list',
    'list',
    'list',
    'file lines list sort',
    'file lines label show',
    'file encoding lines',
    'file failure',
    'file column split sort table box area lines',
    'db row column list',
    'db condition bind dynamic',
    'box clear reload db',
    'box select column show',
    'db failure',
    'box model guard',
    'label show',
    'lines',
    '',
    'price',
    'text',
    'person',
  ];
  const norm = (s) =>
    s
      .normalize('NFKC')
      .toLowerCase()
      .replace(/怎麼|如何|請問|我要|[^\p{L}\p{N}]+/gu, '');
  const index = cards.map((c, i) => {
    if (i < 28) c.cat = i < 5 ? '集合' : i < 7 ? '文字' : i < 14 ? '檔案' : i < 20 ? '資料庫' : 'Swing';
    const names = [c.title, ...c.aliases].map(norm);
    const body = norm([c.api, c.tip, c.usage, c.code, ...names].join(' '));
    const contract = c.code.match(/static (?!class )([^\n{}]+?) (\w+)\(([^)]*)\)(?: throws ([\w., ]+))? \{/);
    c.contract = contract
      ? [
          '參數　' + (contract[3] || '無'),
          '回傳　' + (contract[1] === 'void' ? 'void，直接執行操作' : contract[1]),
          '宣告例外　' + (contract[4] || '無受檢例外'),
        ].join('\n')
      : '建立 Binding(box, label)，傳入 List<String> 呼叫 load。無回傳值，無受檢例外。';
    c.complete =
      c.imports +
      '\n\nclass Recipe' +
      i +
      ' {\n' +
      c.code
        .split('\n')
        .map((line) => '    ' + line)
        .join('\n') +
      '\n}';
    return { c, names, body, terms: intent[i].split(' ').filter(Boolean) };
  });
  function find(query, category = '', errors = false) {
    const q = norm(query),
      words = query.split(/\s+/).map(norm).filter(Boolean);
    if (!q && query.trim()) return [];
    const wanted = Object.entries(concepts)
      .filter(([, re]) => re.test(q))
      .map(([k]) => k);
    return index
      .filter(({ c }) => !category || c.cat === category)
      .map(({ c, names, body, terms }) => {
        if (!q) return { c, score: 1 };
        const hits = terms.filter((t) => wanted.includes(t)).length;
        const score = names.includes(q)
          ? 500
          : (names.some((n) => n.includes(q))
              ? 40
              : body.includes(q)
                ? 20
                : words.every((w) => body.includes(w))
                  ? 15
                  : names.some((n) => n.length >= 3 && q.includes(n))
                    ? 8
                    : 0) +
            (errors && norm(c.tip).includes(q) ? 55 : 0) +
            (hits && hits * 2 >= wanted.length ? hits * 32 + (hits / terms.length) * 12 : 0);
        return { c, score };
      })
      .filter((r) => r.score > 0)
      .sort((a, b) => b.score - a.score)
      .map((r) => r.c);
  }
  function related(card) {
    const here = index.find((x) => x.c === card);
    if (!here) return [];
    return index
      .filter((x) => x !== here)
      .map((x) => ({
        c: x.c,
        score: (x.c.cat === card.cat ? 2 : 0) + x.terms.filter((t) => here.terms.includes(t)).length * 3,
      }))
      .filter((x) => x.score)
      .sort((a, b) => b.score - a.score)
      .slice(0, 4)
      .map((x) => x.c);
  }
  const api = { cards, find, related };

  if (typeof module !== 'undefined') module.exports = api;
  else root.SwingTasks = api;
})(globalThis);
