# Swing Designer 1.4.0

繁體中文 · [English](README.en.md) · [更新紀錄](CHANGELOG.md)

在桌面版 VS Code 設計 Swing 視窗、查閱本機文件，以及建立 Access 連線範例。執行時無網路服務、遙測、生成式 AI 或自動解題。

## 先選一個版本

| 版本 | 安裝檔 | 使用方式 |
|---|---|---|
| 普通版 Standard | `java-swing-designer-standard-1.4.0.vsix` | 三大功能與關鍵字搜尋，不含 AI 推論程式、權重或開關。 |
| 強化版 Enhanced | `java-swing-designer-enhanced-1.4.0.vsix` | 普通版功能加上可選的本機詞向量檢索，模型需自行準備。 |

兩版使用同一識別碼 `local-swing.java-swing-designer`，請擇一安裝。切換時先解除安裝，關閉所有 VS Code 視窗後重開，再安裝另一份 VSIX。從擴充功能頁的 Standard 或 Enhanced 名稱確認。若課堂只允許自備工具與筆記，建議選普通版。考試前先向教授確認是否允許本機 AI。

強化版預設仍用關鍵字。在「本機文件檢索」按「啟用本機 AI 語意搜尋」後，確認並選擇事先備妥的 fastText 文字向量 `.vec` 或 `.vec.gz`。詳見[模型格式與限制](editions/usage.md)。

## 快速開始

1. 使用桌面版 VS Code 1.85 以上。按 Ctrl+Shift+X →「…」→ Install from VSIX…，選取安裝檔。依提示重載。
2. 點活動列的 Java Swing Designer。使用設計器和查閱工具不需安裝 Node 或 Java 擴充套件。編譯生成的程式須另備 JDK 8 以上。
3. 本機文件檢索及 Access 助手請使用本機視窗。不要選擇網路磁碟、同步中的私人資料或不可信任的檔案。

### 從側欄開始

1. 點 VS Code 左側活動列的視窗圖示 **Java Swing Designer**。若圖示被隱藏，在活動列按右鍵勾選同名項目。
2. 點「建立 Swing 設計」或「開啟 .swing.json」。也可直接點「Java 離線速查」、「本機文件檢索」或「Access / JDBC 連線助手」。清單底部顯示版別與版本號。
3. 「事件與程式邏輯」是操作提示。請在設計器選取支援事件的元件，再按右側「組裝事件邏輯」或「編輯事件步驟」。原有 Ctrl+Shift+P 命令仍可使用。

## 一、Swing 視覺設計器

- 選 New 建立 `MainForm.swing.json`，或用 Open 開啟既有 v1 設計檔。若首次看到 JSON，按「在設計器開啟」。手動修正可選 Reopen Editor With… → Text Editor。
- 左側元件庫可點選或拖入中央畫布。點視窗標題或右側元件樹的 JFrame 調整類別、標題、內容寬高與關閉事件。根層採絕對定位。拖動元件可移動，右下角調大小，可切換 10 px 吸附。
- 右側設定名稱、尺寸、位置、文字、初始值、啟用狀態及適用的可編輯選項。按 Tab 或點別處套用。字型可從 Java 邏輯字型選擇或輸入本機字型，字級 6–96、粗體、斜體。文字色與背景色可選色或輸入 `#RRGGBB`。JPanel 只設背景。實際字型與色彩依本機字型和 Swing 外觀而異。
- Ctrl+D 複製元件（面板只複製空容器），方向鍵微調 1 px，Shift 加方向鍵移動 10 px。Delete 刪除，Ctrl+Z / Ctrl+Y 復原及重做。刪除面板也會移除子元件。
- 支援 JLabel、JTextField、JPasswordField、JTextArea、JButton、JCheckBox、JRadioButton、JComboBox、JList、JTable、JPanel。單選按鈕用相同群組名稱互斥。選項及表頭每行一項。密碼欄不保存預設密碼。JTable 起始為空表，與文字區和清單自帶 JScrollPane。
- 在元件屬性指定容器即可加入一層 JPanel，按新增順序使用 GridLayout 或靠左 FlowLayout。GridLayout 等分，FlowLayout 依指定寬高換行。容器內由版面管理器定位。BorderLayout、BoxLayout 可查範例，沒有視覺化編排。未提供多選對齊、分布、JTabbedPane 或 Java 反向解析。
- 依元件可選 ActionListener（含文字欄 Enter）、ItemListener、KeyAdapter 的 keyReleased / keyTyped、DocumentListener 和視窗 WindowAdapter。實際鍵盤事件需元件取得焦點。另可設定預設按鈕、對齊和文字區換行。未組裝的事件保留 TODO。
- 按儲存、匯出 Java。程式在設計檔旁，名稱依類別決定。已存在的 Java 不會被覆寫。請在手寫事件前完成版面，重新匯出時改類別名稱並自行合併。使用終端機在檔案目錄執行

```sh
javac -encoding UTF-8 MainForm.java
java MainForm
```

### 讓文字欄控制標籤

1. 從左側加入 JTextField 和 JLabel。選取文字欄，右側會顯示類型、可修改的 Java 變數名（例如 `textField1`）和常用方法。點方法可複製含實際變數名的 Java 片段。
2. 雙擊文字欄，在「① 觸發」選 **KeyAdapter · keyReleased**。新文字欄預設為此事件。若也要回應滑鼠貼上，改選 **DocumentListener**。
3. 在「快速連接文字」確認「② 讀取」是文字欄的 `getText()`，「③ 更新」是標籤的 `setText(String)`。按「加入讀取與更新」，確認右側程式碼，再按「套用步驟」。若已有步驟，展開快速連接可附加，或直接改現有步驟。
4. 儲存並匯出 Java。編譯執行後在文字欄鍵入 `abc`，標籤會顯示 `abc`，刪光文字後標籤也會清空。設計畫布只負責編輯，不會執行事件。

### 在畫布與 Java 之間定位

- 工具列可切換「設計／並排／程式碼」。寬視窗預設並排，窄視窗可按「查看對應 Java」，並排空間不足時改為上下顯示。
- 點畫布或元件樹，預覽會標出宣告與初始化、設定及相關事件。用行號選單跳轉，按「複製此段」或「複製全部」。程式碼區可點關聯行或變數名反查，或用上下鍵選行後按 Enter。元件樹與畫布會同步選取。
- 預覽和匯出共用 Java 產生器。修改屬性後按 Tab 或點別處，拖曳放開後更新。預覽唯讀，不會從手寫的 Java 反推畫面，也不會覆寫現有檔案。

### Java 教學註解

工具列的「Java 教學註解」預設勾選，舊設計也會顯示。預覽、事件方法、複製與匯出都使用同一設定。取消勾選可隱藏附加的繁體中文 `//` 說明，原有 TODO 和程式邏輯不變。開關可復原與重做，儲存後會記住這份設計的選擇。

例如勾選文字欄的「輸入字元」與「放開按鍵」事件後，Java 方法前會標示觸發時機。

```java
// textField1 輸入字元時觸發 keyTyped，此時文字可能尚未更新
// textField1 放開按鍵時觸發 keyReleased，包括不產生字元的按鍵
```

要追蹤滑鼠貼上等文字變更，請使用 DocumentListener。其他註解會說明主程式、建構子、元件用途、版面、監聽器和已組裝的邏輯。文字內容、標題與選項不會複製進註解。

### 組裝事件邏輯

1. 雙擊可接收事件的元件，或在畫布選取後按 Enter，也可按右側屬性的「組裝事件邏輯」。有步驟時按鈕顯示「編輯事件步驟」。
2. 依元件選擇放開按鍵、ActionListener（按鈕點擊、文字欄 Enter）、DocumentListener（文字變更）或 ItemListener（選取或取消）。切換下拉選項可能觸發兩次。DocumentListener 禁止直接或間接回寫觸發欄位。JLabel 和 JPanel 不提供組裝入口。
3. 在清單下方選步驟並按「新增步驟」。迴圈與條件各有自己的新增列，左側色線表示內部區塊。用上移、下移、刪除或復原、重做調整。預覽只顯示選定事件的 Java 綁定方法，匯出會使用同一段內容。
4. 按「套用步驟」啟用有步驟的事件並回到畫布，再按儲存。Ctrl+S 可在組裝器內套用並儲存。取消或 Esc 會捨棄本次草稿。套用後可在畫布復原整次變更。
5. 刪除某事件的全部步驟並套用，會保留原本勾選的 TODO 骨架。此時可再取消該事件。改名會更新來源與目的引用。若要刪除仍被引用的元件，請先改選來源或目的。

| 步驟 | 參數與規則 |
|---|---|
| 讀取文字 | 選 JTextField、JTextArea 或 JLabel，指定新的 String 變數。 |
| 宣告整數 | 設定 int 名稱與初始值。每次事件觸發都會重新初始化。 |
| 逐字元走訪 | 選已宣告的字串，指定每次走訪的 char 名稱。 |
| 判斷字元範圍 | 選區塊內可用的 char，輸入含首尾的單一字元範圍。 |
| 整數累加 | 指定已宣告的 int，每次加 1，或在限定為 0 到 9 之內的條件區塊，加上該數字字元的值。 |
| 顯示結果 | 明確選擇 String 或 int 變數及目的文字元件。若只要顯示最後結果，請放在迴圈外。 |

例如要計算大寫英文字母個數，可讀取文字、宣告整數、逐字元走訪，在 A 到 Z 的條件區塊內每次加 1，最後在外層顯示結果。這些步驟由你自行組裝。

每個事件最多 48 步、含外層最多 5 層，不支援巢狀迴圈。字元採 Java UTF-16 char，整數遵循 Java int 溢位規則。按鍵事件需要焦點，滑鼠貼上不一定觸發。變數只在宣告後及其區塊內有效，請避開元件、類別及其他變數的名稱。參數有誤時依編號修正，未完成的草稿不能套用。既有設計檔仍為 v1，含 document 或 item 步驟的檔案請使用 1.4.0 或更新版本。

## 二、離線知識庫

**Java 離線速查** 內建 40 則教學範例，含 38 則 Java、1 則 SQL、1 則 CMD。可依分類、名稱或多個關鍵字搜尋。按「複製程式碼」或在旁邊可見的 .java 檔或未命名 Java 分頁放置單一游標後插入。沒有反白文字時才允許插入，SQL / CMD 限複製。完整程式放在空白 Main.java，片段須依說明補齊變數和 import。寫檔及資料庫修改範例請先在副本測試。

**本機文件檢索** 只檢索手動選擇的資料夾及其子目錄，或一次選擇的多個檔案。限已存檔的 UTF-8 .java、.md、.txt。新選取會取代之前的索引。輸入「如何讀取文字檔」或 BufferedReader 等問題與關鍵字，按搜尋。支援中文雙字比對、常見 Java 關鍵字對應與英數拼字容錯。最多顯示 20 筆，點檔名與行號開啟原文。修改後按更新索引。

索引僅保留在記憶體，全部清除或關閉面板即可釋放。略過符號連結、隱藏檔與常見建置子目錄。單檔上限 256 KiB，總計 300 檔、3 MiB、3,000 個片段，最多巡覽 6,000 個項目及 12 層。搜尋結果是原始片段，請回到原文判讀。

## 三、Access / JDBC 連線助手

1. 從命令選擇區開啟「Access / JDBC 連線助手」。選取專案 `driver` 目錄，請只放下列五個可信任的檔案。助手核對檔名與 ZIP 開頭，無法驗證內部版本或真偽。

   - `ucanaccess-3.0.3.1.jar`
   - `jackcess-2.1.3.jar`
   - `hsqldb.jar`
   - `commons-lang-2.6.jar`
   - `commons-logging-1.1.1.jar`

2. 選自己的本機 .mdb 或 .accdb，檢視樣板後在專案建立 `AccessInfo.java`。不覆寫舊檔。支援中文和空格，避免分號與連結表。安裝檔不含 JAR 或資料庫。
3. 複製顯示的相對或絕對路徑指令，確認內容後在 PowerShell 或本機終端機逐行執行。範例如下。

```powershell
javac -encoding UTF-8 -cp ".;driver\*" AccessInfo.java
java "-Djava.io.tmpdir=." -cp ".;driver\*" AccessInfo "資料 範例.accdb"
```

樣板使用 Jackcess 唯讀開啟與 JDBC DatabaseMetaData，只列出表名、欄名及型別。驅動可能在本機建立記憶體鏡像。請先備份並只使用可信任、未加密且獨立的資料庫。擴充套件不自動執行 JAR 或 SQL。找不到類別時檢查 classpath，遇到 SQLException 時檢查格式、權限和驅動相容性。

## 已知練習主題對照

| 練習 | 支援內容 |
|---|---|
| 1–3 | Scanner、DecimalFormat、Math、字串、迴圈、陣列排序、進位轉換、最大公因數、RLE、矩陣 |
| 4 | 遞迴、DFS、回溯、動態規劃、貪婪選取、BigInteger 組合計數 |
| 5–6 | 建構子、多載、覆寫、抽象類別、介面、繼承與多型 |
| 7 | Files / Paths、BufferedReader / Writer、例外、Thread、synchronized |
| 8–9 | 版面與事件、JOptionPane、表單讀值、空值預設、重設、結束、顏色、換行 |
| 10 | JDBC、LIKE、PreparedStatement、ResultSetMetaData、DefaultTableModel、JTable、選項與鍵盤事件 |

這份對照列出設計工具與通用教學範例，實際考題、允許的工具及評分方式以教師公告為準。

## 開發與驗證

使用 Node.js 18+、JDK 17+。執行 `npm test`，再以 `npm ci --ignore-scripts` 安裝開發用 jsdom 並執行 `npm run test:webview`。建置時用 `npm run build:editions`，分別在 dist/standard 和 dist/enhanced 執行 `vsce package --no-dependencies --skip-license` 並指定不同的 `--out` 路徑。

測試涵蓋 Java 8 相容編譯、舊檔、外觀和事件、離線搜尋、模型回退及 Access 助手。用 `node scripts/webview.cjs <安裝資料夾>` 測試已安裝版本。組裝器測試會執行編譯後的無頭 Swing 事件。工具清單註冊、五項點選和介面流程使用 jsdom 與模擬 VS Code API，不能取代活動列主題顯示、原生拖放、剪貼簿或實機 Swing 驗收。有桌面時可設 `SWING_SMOKE=1` 執行核心測試。詳細資料見 [ARCHITECTURE.md](ARCHITECTURE.md)。
