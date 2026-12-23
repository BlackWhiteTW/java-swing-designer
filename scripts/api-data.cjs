'use strict';
const items = [];
let cat, imports;
function section(label, needed) {
  cat = label;
  imports = needed;
}
function group(type, receiver, setup, tip, lines, params = '') {
  for (const line of lines.split('~')) {
    const [call, desc, issue] = line.trim().split('|');
    if (!desc) throw Error(line);
    const invocation = (receiver ? receiver + '.' : '') + call + ';';
    const body = [setup, invocation].filter(Boolean).join('\n');
    items.push({ cat, type, imports, params, body, desc, tip: issue || tip });
  }
}
section('01 基礎與數學', 'java.util.* java.text.* java.io.PrintStream');
group(
  'Scanner',
  'in',
  'Scanner in = new Scanner("8 90\\nblue");',
  '先檢查 hasNext，耗盡會拋 NoSuchElementException。格式不符可能拋 InputMismatchException。',
  'next()|讀取下一個詞，移動輸入位置~nextLine()|讀取本行剩餘文字並換行|nextInt 後接 nextLine 可能得到空字串。~nextInt()|讀取 int 整數~nextLong()|讀取 long 長整數~nextFloat()|讀取單精度小數~nextDouble()|讀取雙精度小數~hasNext()|是否還有下一個詞，不消耗輸入|互動輸入可能等待。~hasNextInt()|下一個詞能否解析為整數|不消耗輸入，失敗後須處理無效詞。~hasNextLine()|是否還有下一行|不會移到下一行。~close()|關閉掃描器與可關閉的來源|包住 System.in 時也會關閉標準輸入。'
);
group(
  'PrintStream',
  'System.out',
  '',
  '寫到標準輸出。printf 格式與參數型別須匹配。',
  'print("A")|System.out.print 輸出不換行~println(42)|System.out.println 輸出整數換行~println("OK")|System.out.println 文字換行~printf("%.2f%n", 3.5)|System.out.printf 格式化小數兩位換行'
);
for (const [type, parse] of [
  ['Integer', 'parseInt'],
  ['Long', 'parseLong'],
  ['Double', 'parseDouble'],
])
  group(
    type,
    type,
    '',
    '不合格式會拋 NumberFormatException。整數不可超出範圍。',
    parse + '("42")|解析字串為數值~valueOf("42")|解析成包裝物件'
  );
group('Integer', 'Integer', '', '進位範圍 2 到 36。', 'parseInt("ff", 16)|十六進位轉整數');
group('Double', 'Double', '', 'NaN、正負無限大都回傳 false。', 'isFinite(1.25)|浮點數是否有限');
group(
  'Math',
  'Math',
  '',
  '運算產生新值，注意浮點誤差。',
  'abs(-9)|整數絕對值|Integer.MIN_VALUE 的絕對值仍是負數。~abs(-0.5)|浮點絕對值~pow(2, 3)|次方，底數在前~sqrt(9)|平方根|負數得到 NaN。~tan(Math.PI / 4)|正切函數|使用弧度。~floor(-1.2)|朝負無限大取整~max(2, 5)|整數最大值~max(2.5, 5.0)|浮點最大值~random()|大於等於 0 小於 1 的亂數|不含 1。'
);
group(
  'DecimalFormat',
  'fmt',
  'DecimalFormat fmt = new DecimalFormat("0.00");',
  '受地區設定影響，原數字不變。',
  'format(2.5)|小數格式化補零'
);
section('02 文字與正規表示式', 'java.util.* java.util.regex.* java.nio.charset.*');
group(
  'String',
  'text',
  'String text = "Alpha,beta";',
  'String 不可變，請接住回傳值。索引從 0 開始。',
  'charAt(0)|取得指定位置 UTF-16 字元|越界會拋 IndexOutOfBoundsException。~length()|字串長度以 UTF-16 單元計算~indexOf("beta")|搜尋文字位置|未找到回傳 -1。~isEmpty()|字串是否為空|空格也算字元。~equals("Alpha")|比較內容|勿用 == 比較字串內容。~equalsIgnoreCase("alpha,BETA")|忽略大小寫比較~substring(2)|擷取子字串到尾端~substring(0, 5)|擷取子字串，含起點不含終點|終點不得大於長度。~split(",")|分割字串，捨去尾端空欄|分隔符是正規表示式。~split(",", -1)|分欄保留尾端空字串~trim()|去除首尾空白|Java 8 只移除不超過 U+0020 的字元。~replace("beta", "B")|取代相同文字~replace(\'a\', \'A\')|取代字元~replaceAll("[a-z]", "_")|正規表示式全部取代|替代字串中的 $ 和反斜線有特殊意義。~replaceFirst("a", "A")|正規表示式取代第一筆~toCharArray()|複製為字元陣列~toLowerCase(Locale.ROOT)|轉小寫，不依系統語系~toLowerCase()|依預設地區轉小寫~getBytes(StandardCharsets.UTF_8)|編碼為 UTF-8 位元組陣列~contains("be")|包含指定片段~matches("[A-Za-z,]+")|整串符合正規表示式|查子字串用 Matcher.find。'
);
group(
  'String',
  'String',
  '',
  'join 分隔符在前。format 格式錯誤可能拋 IllegalFormatException。',
  'join("/", "A", "B")|串接多段文字~valueOf(35)|整數轉字串|回傳新文字。~format(Locale.ROOT, "%04d", 5)|格式化寬度與補零'
);
group(
  'StringBuilder',
  'b',
  'StringBuilder b = new StringBuilder("ab");',
  'append 與 reverse 修改同一物件。',
  'append("cd")|尾端追加字串~append(7)|尾端追加整數~reverse()|反轉字元順序~toString()|取得字串快照'
);
group(
  'StringJoiner',
  'j',
  'StringJoiner j = new StringJoiner(",");',
  'add 改變串接器，toString 取得當下結果。',
  'add("cat")|加入文字自動分隔~toString()|取得串接結果'
);
group(
  'Character',
  'Character',
  '',
  'char 只代表一個 UTF-16 單元。',
  "isDigit('3')|判斷數字字元，包含非 ASCII~isISOControl('\\n')|判斷控制字元"
);
group('Pattern', 'Pattern', '', '錯誤格式會拋 PatternSyntaxException。', 'compile("[0-9]+")|編譯正規表示式');
group(
  'Matcher',
  'm',
  'Matcher m = Pattern.compile("[0-9]+").matcher("A12");',
  '先匹配成功才可取值，否則拋 IllegalStateException。',
  'find()|搜尋下一段匹配，移動匹配位置'
);
group(
  'Matcher',
  'm',
  'Matcher m = Pattern.compile("[0-9]+").matcher("A12");\nif (!m.find()) return;',
  'group(0) 是完整匹配。',
  'group()|讀取最近一次匹配文字'
);
section('03 大數與精度', 'java.math.*');
group(
  'BigInteger',
  'a',
  'BigInteger a = new BigInteger("64");',
  '大整數不可變。除以零會拋 ArithmeticException。',
  'abs()|大整數絕對值~add(BigInteger.ONE)|大整數加法~subtract(BigInteger.ONE)|大整數減法~multiply(BigInteger.TEN)|大整數乘法~divide(BigInteger.TEN)|大整數除法，朝零截斷~gcd(BigInteger.TEN)|最大公因數~negate()|反轉正負號~or(BigInteger.ONE)|位元或~signum()|取得符號 -1、0、1~compareTo(BigInteger.TEN)|比較大小看正負~getLowestSetBit()|最低有效的 1 位元|零回傳 -1。~shiftLeft(2)|位元左移~shiftRight(1)|算術右移~toString()|十進位文字~toString(16)|指定進位文字'
);
group(
  'BigDecimal',
  'a',
  'BigDecimal a = new BigDecimal("1.20");',
  '不可變，用字串建構或 valueOf 避免浮點誤差。',
  'add(BigDecimal.ONE)|高精度加法~subtract(BigDecimal.ONE)|高精度減法~multiply(BigDecimal.TEN)|高精度乘法~divide(BigDecimal.TEN)|精確除法|無限循環小數或除零會拋 ArithmeticException。~divide(BigDecimal.valueOf(3), 2, RoundingMode.HALF_UP)|指定位數四捨五入除法~compareTo(BigDecimal.ONE)|按數值比較|equals 同時比較小數位數。~setScale(1, RoundingMode.HALF_UP)|設定小數位與捨入模式~movePointLeft(2)|小數點左移~stripTrailingZeros()|去除尾端多餘零~toPlainString()|輸出不帶指數的文字~signum()|正數、負數或零'
);
group('BigDecimal', 'BigDecimal', '', '拒絕 NaN 與無限大。', 'valueOf(0.25)|由 double 建立十進位小數');

section('04 集合與演算法', 'java.util.* java.util.concurrent.ThreadLocalRandom');
group(
  'ArrayList',
  'a',
  'ArrayList<String> a = new ArrayList<>(Arrays.asList("b","a"));',
  '索引從 0 開始，越界拋 IndexOutOfBoundsException。修改清單時注意迭代器失效。',
  'add("c")|新增元素至尾端~get(0)|讀取元素~set(0, "x")|替換並回傳原值~remove(0)|刪除指定索引|Integer 元素要按值移除可傳 Integer.valueOf。~remove("a")|按值移除第一個相符元素~removeIf(s -> s.isEmpty())|依條件移除符合元素~clear()|清空清單~size()|元素數量~isEmpty()|檢查空清單~toArray()|轉 Object 陣列~toArray(new String[0])|轉有型別陣列'
);
for (const t of ['HashSet', 'LinkedHashSet', 'TreeSet'])
  group(
    t,
    'a',
    t + '<String> a = new ' + t + '<>();',
    { HashSet: '迭代順序未指定。', LinkedHashSet: '保留加入順序。', TreeSet: '按排序比較結果判定是否重複。' }[
      t
    ],
    'add("a")|新增元素，重複時回傳 false~contains("a")|查是否存在~removeAll(Collections.singletonList("a"))|移除與另一集合重疊的元素~clear()|移除所有元素~size()|計算不重複數量'
  );
for (const t of ['Map', 'LinkedHashMap'])
  group(
    t,
    'counts',
    t + '<String,Integer> counts = new LinkedHashMap<>();',
    'get 回傳 null 也可能是值為 null。keySet、values 是原映射的檢視。',
    'put("A", 1)|寫入鍵值並回傳舊值~get("A")|按鍵查值~values()|取得所有值的檢視~keySet()|鍵集合檢視~merge("A", 1, Integer::sum)|新增鍵或合併累計|合併函式回傳 null 時刪除該鍵。'
  );
group(
  'Arrays',
  'Arrays',
  'int[] a = {2,1};',
  '原地排序，沒有回傳陣列。',
  'sort(a)|陣列排序~sort(a, 0, 2)|排序指定區間，不含終點'
);
group(
  'Arrays',
  'Arrays',
  '',
  '固定長度，增刪可能拋 UnsupportedOperationException。',
  'asList("a","b")|陣列轉固定長度清單'
);
group(
  'Collections',
  'Collections',
  'List<String> a = new ArrayList<>(Arrays.asList("b","a"));',
  '會修改原清單順序。',
  'sort(a)|自然順序排序~shuffle(a)|隨機洗牌打亂清單'
);
group('Collections', 'Collections', '', '不可修改長度與元素。', 'singletonList("a")|單元素清單');
group(
  'Comparator',
  'cmp',
  'Comparator<Integer> cmp = Comparator.naturalOrder();',
  '比較大小看正負或零，不假設一定是 -1 或 1。',
  'compare(4, 6)|比較排序先後'
);
group('Comparator', 'Comparator', '', '元素必須可比較。', 'naturalOrder()|取得自然順序比較器');
group(
  'Random',
  'rng',
  'Random rng = new Random();',
  '上界必須為正，否則拋 IllegalArgumentException。',
  'nextInt(10)|亂數整數從 0 到 9'
);
group(
  'ThreadLocalRandom',
  'ThreadLocalRandom',
  '',
  '不同執行緒分別使用。',
  'current()|取得當前執行緒亂數來源'
);
group(
  'ThreadLocalRandom',
  'ThreadLocalRandom.current()',
  '',
  '下界小於上界，上界不包含。',
  'nextInt(5, 10)|指定區間亂數~nextInt(10)|指定上限亂數'
);
section('05 物件與執行緒', 'java.lang.*');
group(
  'Thread',
  'worker',
  'Thread worker = new Thread(() -> System.out.println("ready"));',
  '同一個執行緒只能啟動一次，重複會拋 IllegalThreadStateException。',
  'start()|啟動另一個執行緒'
);
group(
  'Runnable',
  'job',
  'Runnable job = () -> System.out.println("ready");',
  '直接呼叫不會建立新執行緒。',
  'run()|在目前執行緒執行工作'
);
group(
  'Exception',
  'e',
  'Exception e = new Exception("bad value");',
  '可能回傳 null，避免輸出敏感資訊。',
  'getMessage()|讀取例外訊息'
);
section('06 檔案與路徑', 'java.io.* java.nio.file.* java.nio.charset.* java.util.Arrays');
group(
  'File',
  'file',
  'File file = new File("notes.txt");',
  '相對路徑以執行目錄為準，取得路徑不代表檔案存在。',
  'isFile()|是否一般檔案~getPath()|讀取路徑文字~getAbsolutePath()|取得絕對路徑~toPath()|轉換為 NIO Path~toURI()|轉為 URI，注意 File.toURI 的大寫'
);
group(
  'Paths',
  'Paths',
  '',
  '非法路徑可能拋 InvalidPathException。',
  'get("data","notes.txt")|以系統分隔符組合相對路徑'
);
group(
  'Path',
  'p',
  'Path p = Paths.get("data","input.txt");',
  '傳入絕對路徑會取代基底。Path 的方法是 toUri，File 才是 toURI。',
  'resolve("a")|附加子路徑~resolveSibling("next.txt")|改成同層另一檔名~toAbsolutePath()|取得絕對路徑~toUri()|轉為 URI'
);
group(
  'Files',
  'Files',
  'Path p = Paths.get("notes.txt");',
  '讀寫可能拋 IOException，資料量大請逐行讀。',
  'isRegularFile(p)|檢查一般檔案~readAllBytes(p)|一次讀取全部位元組~readAllLines(p, StandardCharsets.UTF_8)|讀檔 UTF-8 逐行清單~readAllLines(p)|一次讀取 UTF-8 行清單~write(p, Arrays.asList("A"), StandardCharsets.UTF_8, StandardOpenOption.CREATE, StandardOpenOption.APPEND)|寫檔，建立或追加 UTF-8 文字|會實際修改檔案，未指定追加時預設會截斷既有內容。'
);
for (const [method, kind] of [
  ['newBufferedReader', '讀取'],
  ['newBufferedWriter', '寫入'],
])
  group(
    'Files',
    'Files',
    'Path p = Paths.get("notes.txt");',
    '請用 try-with-resources 關閉串流。預設寫入會清空原檔。',
    method + '(p, StandardCharsets.UTF_8)|開啟 UTF-8 緩衝' + kind + '串流'
  );
group(
  'BufferedReader',
  'reader',
  '',
  '讀到檔尾回傳 null，回傳的行文字不含換行。',
  'readLine()|讀檔，讀取下一行並前進',
  'BufferedReader reader'
);
group(
  'BufferedWriter',
  'writer',
  '',
  '緩衝內容需 flush 或 close 才能確保寫出。',
  'write("line")|寫入文字，不附加換行~newLine()|寫入平台換行',
  'BufferedWriter writer'
);
group('FileReader', '', '', '使用系統預設編碼。請關閉串流。', 'new FileReader("notes.txt")|開啟文字檔');
section(
  '07 Swing 介面',
  'javax.swing.* javax.swing.table.* javax.swing.text.Document java.awt.* java.awt.event.*'
);
const uiTip = '請在 Swing 事件派送執行緒更新介面。版面管理器可能重新計算位置和尺寸。';
for (const [t, note, arg] of [
  ['JFrame', '主視窗', '"Preview"'],
  ['JPanel', '容器面板'],
  ['JLabel', '標籤', '"Info"'],
  ['JTextField', '文字欄', '12'],
  ['JTextArea', '多行文字區', '4,20'],
  ['JPasswordField', '密碼欄'],
  ['JButton', '按鈕', '"Go"'],
  ['JCheckBox', '核取方塊'],
  ['JRadioButton', '單選按鈕'],
  ['JComboBox', '下拉選項'],
  ['JList', '清單元件'],
  ['JTable', '表格'],
  ['JScrollPane', '捲動窗格', 'new JTextArea()'],
  ['ButtonGroup', '互斥單選群組'],
  ['DefaultComboBoxModel', '選項模型'],
  ['DefaultTableModel', '表格模型'],
  ['BorderLayout', '東西南北中配置'],
  ['FlowLayout', '流式配置'],
  ['GridLayout', '格線配置', '0,2'],
  ['BoxLayout', '盒狀配置', 'panel, BoxLayout.Y_AXIS'],
  ['Insets', '內距', '2,4,2,4'],
  ['Font', '字型', '"Dialog", Font.BOLD, 16'],
  ['Color', '顏色', '24,95,140'],
]) {
  group(
    t,
    '',
    t === 'BoxLayout' ? 'JPanel panel = new JPanel();' : '',
    uiTip,
    'new ' +
      t +
      (['JComboBox', 'JList', 'DefaultComboBoxModel'].includes(t) ? '<String>' : '') +
      '(' +
      (arg || '') +
      ')|建立' +
      note
  );
}
function swing(t, lines, tip = uiTip) {
  group(t, 'view', t + ' view = new ' + t + '();', tip, lines);
}
swing(
  'JFrame',
  'setSize(500,320)|調整視窗大小~setLocationRelativeTo(null)|視窗置中~setVisible(true)|顯示視窗~setContentPane(new JPanel())|更換內容面板~setDefaultCloseOperation(JFrame.DISPOSE_ON_CLOSE)|設定關閉方式~dispose()|釋放視窗資源'
);
swing(
  'JPanel',
  'add(new JButton("A"))|加入子元件~setLayout(new FlowLayout())|設定版面配置~setBackground(Color.WHITE)|背景顏色~setBorder(BorderFactory.createEmptyBorder())|設定邊框'
);
swing(
  'JButton',
  'setBounds(10,20,90,32)|指定座標與尺寸~setMargin(new Insets(2,4,2,4))|按鈕文字內距~setEnabled(false)|停用按鈕~addActionListener(e -> System.out.println(e.getActionCommand()))|點擊按鈕註冊動作事件'
);
group(
  'BorderFactory',
  'BorderFactory',
  '',
  uiTip,
  'createEmptyBorder(2,4,2,4)|建立上下左右留白，順序為上左下右'
);
for (const t of ['JLabel', 'JTextField', 'JTextArea', 'JButton'])
  swing(
    t,
    'getText()|讀取文字~setText("ok")|設定文字，取代舊內容~setFont(new Font("Dialog", Font.PLAIN, 16))|設定字型~setForeground(Color.BLUE)|文字顏色~setBackground(Color.WHITE)|背景色，標籤需 opaque 才會繪製'
  );
for (const t of ['JTextArea', 'JTextField'])
  swing(
    t,
    'setEditable(false)|設為唯讀~setEnabled(true)|啟用欄位~requestFocusInWindow()|請求輸入焦點~getDocument()|取得文字文件模型~setTransferHandler(null)|移除傳輸處理器~setCaretPosition(0)|移動游標至開頭|位置超出文件長度會拋 IllegalArgumentException。~addKeyListener(new KeyAdapter() {})|註冊鍵盤事件 keyTyped keyReleased'
  );
swing(
  'JTextField',
  'addActionListener(e -> System.out.println(view.getText()))|按 Enter 觸發動作~setHorizontalAlignment(JTextField.CENTER)|文字置中'
);
swing('JLabel', 'setHorizontalAlignment(JLabel.RIGHT)|標籤靠右~setOpaque(true)|啟用不透明背景');
swing('JTextArea', 'append("end")|追加文字~setLineWrap(true)|啟用換行~setWrapStyleWord(true)|依單字換行');
group(
  'Document',
  'doc',
  'Document doc = new JTextField().getDocument();',
  '文件變更回呼中不可同步寫回同一文件。',
  'getLength()|取得文件長度~addDocumentListener(listener)|文字改變事件，含貼上與刪除',
  'javax.swing.event.DocumentListener listener'
);
for (const t of ['JRadioButton', 'JCheckBox'])
  swing(
    t,
    'isSelected()|讀取勾選狀態~setSelected(true)|勾選，可能觸發事件~addItemListener(e -> System.out.println(e.getStateChange()))|註冊選取事件'
  );
swing('ButtonGroup', 'add(new JRadioButton("A"))|加入互斥選項~clearSelection()|清空單選群組');
for (const t of ['JList', 'JComboBox'])
  group(
    t,
    'view',
    t + '<String> view = new ' + t + '<>(new String[]{"A"});',
    '索引從 0 開始，未選取為 -1。更換模型可能再觸發事件。',
    'getSelectedIndex()|取得選取索引~setSelectedIndex(0)|選取指定項目~setModel(new DefaultComboBoxModel<String>())|更換資料模型清空舊項目'
  );
swing(
  'JComboBox',
  'getSelectedItem()|讀取選項文字或物件~addItemListener(e -> System.out.println(e.getItem()))|選項改變事件|一次切換可能有取消與選取兩次通知。'
);
swing('JList', 'clearSelection()|清除選取~getSelectedValue()|讀取選取值');
swing(
  'JTable',
  'setModel(new DefaultTableModel())|重設表格資料~getSelectedRow()|讀取選取列，未選取為 -1~getRowCount()|列數'
);
swing(
  'DefaultTableModel',
  'addRow(new Object[]{"A",1})|追加一列|先設定欄名與欄數，否則新增內容看不到。~setRowCount(0)|清除表格所有列，保留欄位'
);
swing('DefaultComboBoxModel', 'addElement("A")|新增選項~removeAllElements()|清空選項');
group(
  'JRootPane',
  'root',
  'JRootPane root = new JRootPane();',
  uiTip,
  'setDefaultButton(new JButton("OK"))|設定 Enter 預設按鈕'
);
swing('JFrame', 'addWindowListener(new WindowAdapter() {})|註冊視窗事件 windowClosing');
group(
  'JOptionPane',
  'JOptionPane',
  '',
  '在事件派送執行緒呼叫，對話框關閉後才繼續。無圖形環境可能拋 HeadlessException。',
  'showMessageDialog(null, "Ready")|顯示訊息對話框~showMessageDialog(null, "Check input", "Info", JOptionPane.WARNING_MESSAGE)|用標題和圖示顯示警告'
);
group(
  'SwingUtilities',
  'SwingUtilities',
  '',
  '排入事件佇列後立即返回，避免用來跑長時間工作。',
  'invokeLater(() -> new JLabel("A"))|安排在事件派送執行緒執行'
);
for (const [t, lines] of [
  ['ActionEvent', 'getActionCommand()|取得動作指令'],
  ['ItemEvent', 'getItem()|取得變動選項~getStateChange()|選取或取消狀態'],
  ['KeyEvent', 'getKeyChar()|讀取鍵入字元~consume()|消耗鍵盤事件'],
])
  group(t, 'event', '', '按鍵放開不一定有字元，文字即時變更可使用 DocumentListener。', lines, t + ' event');

section('08 JDBC 與查詢', 'java.sql.*');
group(
  'DriverManager',
  'DriverManager',
  '',
  '只連接可信任的本機測試副本。需要 JDBC 驅動並用 try-with-resources 關閉 Connection。',
  'getConnection("jdbc:ucanaccess://sample.accdb")|建立資料庫連線'
);
group(
  'Class',
  'Class',
  '',
  '會載入並初始化類別。JDBC 4 驅動通常可自動註冊。',
  'forName("net.ucanaccess.jdbc.UcanaccessDriver")|載入驅動類別'
);
function jdbc(t, lines, tip) {
  group(t, 'obj', '', tip || '欄位與參數編號從 1 開始。請在資源關閉前讀取。', lines, t + ' obj');
}
jdbc(
  'Connection',
  'prepareStatement("SELECT Name FROM Items WHERE Qty >= ? AND Name LIKE ?")|建立多條件參數化查詢|參數只能代值，資料表與欄位名須由白名單決定。~getMetaData()|取得資料庫結構資訊~close()|關閉連線'
);
jdbc(
  'PreparedStatement',
  'setString(1,"A%")|綁定文字，LIKE 百分號模糊搜尋~setInt(1, 3)|綁定整數~setLong(1, 3L)|綁定長整數~setDouble(1, 2.5)|綁定浮點數~setBoolean(1, true)|綁定布林值~setBigDecimal(1, new java.math.BigDecimal("2.50"))|綁定十進位數值~setObject(1, "A")|綁定物件，由驅動對應型別~setNull(1, Types.INTEGER)|指定 SQL 型別綁定 NULL~executeQuery()|執行 SELECT 查詢取得結果集|先綁定全部參數，查詢完成要關閉 ResultSet。~close()|關閉預備敘述'
);
jdbc('Statement', 'close()|關閉敘述與其結果');
jdbc(
  'ResultSet',
  'next()|逐筆讀取，游標移到下一列|一開始位在首列之前，先確認 next 為 true。~getString(1)|取文字，SQL NULL 回傳 null~getString("Name")|按欄位標籤取文字~getInt(1)|取整數，NULL 回傳零|立刻用 wasNull 區分零與 NULL。~getDouble(1)|讀取浮點數~getObject(1)|保留 JDBC 對應物件型別~wasNull()|上一個讀出的值是否為 NULL~getMetaData()|取得查詢欄位描述~close()|關閉結果集'
);
jdbc(
  'ResultSetMetaData',
  'getColumnCount()|欄位總數~getColumnName(1)|資料來源欄名~getColumnLabel(1)|顯示名稱，優先取 AS 別名'
);
jdbc(
  'DatabaseMetaData',
  'getTables(null,null,"%",new String[]{"TABLE"})|列出資料庫表格~getColumns(null,null,"Items","%")|列出欄位結構'
);
module.exports = items;
