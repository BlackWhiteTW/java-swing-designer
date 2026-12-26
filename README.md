# Swing Designer 1.6.2

繁體中文 · [English](README.en.md) · [更新紀錄](CHANGELOG.md)

在桌面版 VS Code 設計 Swing 視窗、查閱本機文件，以及建立 Access 連線範例。執行時無網路服務、遙測、生成式 AI 或自動解題。

## 先選一個版本

> 原始碼目前為 1.6.2 候選版；下列安裝檔名稱為本機封裝產物，公開 Release 仍維持 1.6.0。

| 版本 | 安裝檔 | 使用方式 |
|---|---|---|
| 普通版 Standard | `java-swing-designer-standard-1.6.2.vsix` | 三大功能與關鍵字搜尋，不含 AI 推論程式、權重或開關。 |
| 強化版 Enhanced | `java-swing-designer-enhanced-1.6.2.vsix` | 普通版功能加上可選的本機詞向量檢索，模型需自行準備。 |

普通版識別碼為 `BlackWhiteTW.java-swing-designer-standard`，強化版為 `BlackWhiteTW.java-swing-designer-enhanced`。兩版可分別上架，但共享命令與編輯器，請擇一安裝或啟用。舊 ID `BlackWhiteTW.java-swing-designer` 不會自動遷移。切換時先解除安裝，關閉所有 VS Code 視窗後重開，再安裝另一份 VSIX。從擴充功能頁的 Standard 或 Enhanced 名稱確認。若課堂只允許自備工具與筆記，建議選普通版。考試前先向教授確認是否允許本機 AI。

強化版預設仍用關鍵字。在「本機文件檢索」按「啟用本機 AI 語意搜尋」後，確認並選擇事先備妥的 fastText 文字向量 `.vec` 或 `.vec.gz`。詳見[模型格式與限制](editions/usage.md)。

## 快速開始

> Marketplace 兩版為不同的擴充功能識別碼，但共用命令及編輯器；請擇一安裝或啟用。若有舊版，請先停用或移除。

1. 使用桌面版 VS Code 1.85 以上。按 Ctrl+Shift+X →「…」→ Install from VSIX…，選取安裝檔。依提示重載。
2. 點活動列的 Java Swing Designer。使用設計器和查閱工具不需安裝 Node 或 Java 擴充套件。編譯生成的程式須另備 JDK 8 以上。
3. 本機文件檢索及 Access 助手請使用本機視窗。不要選擇網路磁碟、同步中的私人資料或不可信任的檔案。

### 從側欄開始

1. 點 VS Code 左側活動列的視窗圖示 **Java Swing Designer**。若圖示被隱藏，在活動列按右鍵勾選同名項目。
2. 點「建立 Swing 設計」或「開啟 .swing.json」。也可直接點「Java 速查」、「本機文件檢索」或「Access / JDBC 連線助手」。清單底部顯示版別與版本號。
3. 「事件與程式邏輯」是操作提示。請在設計器選取支援事件的元件，再按右側「組裝事件邏輯」或「編輯事件步驟」。原有 Ctrl+Shift+P 命令仍可使用。

## 一、Swing 視覺設計器

- 選 New 建立 `MainForm.swing.json`，或用 Open 開啟既有 v1 設計檔。若首次看到 JSON，按「在設計器開啟」。手動修正可選 Reopen Editor With… → Text Editor。
- 左側元件庫可點選或拖入中央畫布。點視窗標題或右側元件樹的 JFrame 調整類別、標題、內容寬高與關閉事件。根層採絕對定位。拖動元件可移動，右下角調大小，可切換 10 px 吸附。
- 右側設定名稱、尺寸、位置、文字、初始值、啟用狀態及適用的可編輯選項。按 Tab 或點別處套用。字型可從 Java 邏輯字型選擇或輸入本機字型，字級 6–96、粗體、斜體。文字色與背景色可選色或輸入 `#RRGGBB`。JPanel 只設背景。實際字型與色彩依本機字型和 Swing 外觀而異。
- Ctrl+D 複製元件（面板只複製空容器），方向鍵微調 1 px，Shift 加方向鍵移動 10 px。Delete 刪除，Ctrl+Z / Ctrl+Y 復原及重做。刪除面板也會移除子元件。
- 支援 JLabel、JTextField、JPasswordField、JTextArea、JButton、JCheckBox、JRadioButton、JComboBox、JList、JTable、JPanel。單選按鈕用相同群組名稱互斥。選項及表頭每行一項。密碼欄不保存預設密碼。JTable 起始為空表，與文字區和清單自帶 JScrollPane。
- 用「容器」指定巢狀 JPanel，最多 12 層。GridLayout 等分、FlowLayout 換行，BorderLayout 每個方位一個元件，BoxLayout 可水平或垂直。預覽為近似值。Ctrl 點選可套用第一個元件外觀，根層可靠左、靠上、同尺寸或水平／垂直等距。
- 依元件可選 ActionListener（含文字欄 Enter）、ItemListener、KeyAdapter 的 keyReleased / keyTyped、DocumentListener 和視窗 WindowAdapter。實際鍵盤事件需元件取得焦點。另可設定預設按鈕、對齊和文字區換行。未組裝的事件保留 TODO。
- 按儲存、匯出 Java。程式在設計檔旁，名稱依類別決定。同名 Java 會先開啟差異檢視，更新須再次確認。請在手寫事件前完成版面，重新匯出時改類別名稱並自行合併。使用終端機在檔案目錄執行

```sh
javac -encoding UTF-8 MainForm.java
java MainForm
```

### 用連動設定元件互動

1. 從左側 Java Swing Designer 建立設計，放入兩個 JComboBox 和一個 JLabel。把上層選項設成兩行 `A`、`B`。雙擊下層選單，按「連動／用 Java 編寫」。也可單擊後在屬性面板進入。
2. 保留「只選取 SELECTED」，選「顯示來源文字／選取值」，勾選標籤，按「套用連動」。記下連動名，例如 `link1`。
3. 在上層選單新增連動，選「替換下拉選項」，讀取上層，輸入兩行 `A=紅,藍` 和 `B=綠,黃`，目標勾下層。若要固定選項則每行放一個值，不加等號。「更新完再呼叫」選 `link1`，只在上層勾初始化。預覽 Java 再套用。要修改或刪除，重開連動後從「新增或修改」挑選名稱。
4. 需要查詢時，在「專案」選 `both`，用相對檔名、欄名和條件新增命名查詢。從連動選「命名查詢」，選定每個參數的讀值元件，再勾選結果目標。LIKE 的百分號須自行加在參數值中。表格取全部欄，選單和文字區逐筆取第一欄，標籤和單行文字取首筆第一欄。查無資料會清空。可新增按鈕或 Enter 共用這個方法。請使用資料庫副本。
5. 按鈕選「重設整組單選」並指定組中一個按鈕。要隨勾選啟用或顯示欄位，來源選核取方塊，用 Item 兩者及「依勾選」。文字改變可接收貼上，不能同步回寫同一份文件。

新選單連動預設略過取消、空選取及索引 -1。同一項再確認可能觸發 Action。舊 Item 預設仍接收兩者，要在屬性的「Item 篩選」明確改為只選取。新連動在更新期間會阻止其他新連動自動重入，跨層請選下一個方法。既有積木和手寫監聽器獨立，請勿重複綁定。多筆或慢查詢會佔用 Swing 事件執行緒，建議改用 SwingWorker。

### 在 Java 接手

選「用 Java 編寫」→「套用並跳到 Java 函式」，再匯出表單。以 MainForm 為例，在同目錄 `MainFormController.java` 的 `handle` 依連動名稱 `action` 分流。用 `ui.元件名` 存取元件，`event` 為對應事件物件，初始化與跨層呼叫為 null。多個來源可共用同一個方法。動態清單可在方法內寫 `ui.combo.setModel(new DefaultComboBoxModel<>(values.toArray(new String[0])));`，將 combo 換成實際名稱，values 為自己取得的 List<String>。

Controller 只在檔案不存在時建立。改名、刪元件或新增連動後請自行更新手寫引用及分支。另存目錄會建立新範本，手寫檔請自行帶過去。主表單仍按整份檔案比對並經確認備份更新。含手寫檔時停用隔離執行，請在可信任目錄用終端機編譯兩檔。Windows 搭配資料庫可用下列指令。

```cmd
javac -encoding UTF-8 -cp ".;driver\*" MainForm.java MainFormController.java
java -Djava.io.tmpdir=. -cp ".;driver\*" MainForm
```

### 搜尋常見任務

從左側按「Java 速查」，在 Java 編輯器旁直接查閱 51 張內建任務卡。不必先選檔案、設定索引或使用模型。可搜尋「如何把文字檔每一行讀到 ArrayList 再排序」、「如何將查詢值放進表格」或精確方法名 `ArrayList.remove`。點分類、方法名或相關任務繼續查閱。「最近」與「收藏」只保留到面板關閉。

可複製含 imports 的完整 Java 8 範例類別、單獨複製 imports 或只取類別內片段。範例類別用來編譯和呼叫，沒有獨立 main。要插入片段，先在可見 Java 檔的類別內、其他方法外放置單一游標，確認預覽後再自行補上 imports。程式範例讀取檔案或 Access 時才需要自己的測試副本及相應驅動程式。

### 讓文字欄控制標籤

1. 從左側加入 JTextField 和 JLabel。選取文字欄，右側會顯示類型、可修改的 Java 變數名（例如 `textField1`）和常用方法。點方法可複製含實際變數名的 Java 片段。
2. 雙擊文字欄，在「① 觸發」選 **KeyAdapter · keyReleased**。新文字欄預設為此事件。若也要回應滑鼠貼上，改選 **DocumentListener**。
3. 在「快速連接文字」確認「② 讀取」是文字欄的 `getText()`，「③ 更新」是標籤的 `setText(String)`。按「加入讀取與更新」，確認右側程式碼，再按「套用步驟」。若已有步驟，展開快速連接可附加，或直接改現有步驟。
4. 儲存並匯出 Java。編譯執行後在文字欄鍵入 `abc`，標籤會顯示 `abc`，刪光文字後標籤也會清空。設計畫布只負責編輯，不會執行事件。

### 在畫布與 Java 之間定位

- 工具列可切換「設計／並排／程式碼」。寬視窗預設並排，窄視窗可按「查看對應 Java」，並排空間不足時改為上下顯示。
- 點畫布或元件樹，預覽會標出宣告與初始化、設定及相關事件。用行號選單跳轉，按「複製此段」或「複製全部」。程式碼區可點關聯行或變數名反查，或用上下鍵選行後按 Enter。元件樹與畫布會同步選取。
- 預覽和匯出共用 Java 產生器。修改屬性後按 Tab 或點別處，拖曳放開後更新。預覽唯讀，不會從手寫的 Java 反推畫面，未經確認不替換現有檔案。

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

每個事件最多 48 步、含外層最多 5 層，舊版逐字元步驟不能放進另一個迴圈。字元採 Java UTF-16 char，整數遵循 Java int 溢位規則。按鍵事件需要焦點，滑鼠貼上不一定觸發。變數只在宣告後及其區塊內有效，請避開元件、類別及其他變數的名稱。參數有誤時依編號修正，未完成的草稿不能套用。既有設計檔仍為 v1，含 document 或 item 步驟的檔案請使用 1.4.0 或更新版本。

### 1.5.0 操作指南

1. 從左側工具建立空白設計，加入 JTextField、JLabel，雙擊文字欄。依需要選 keyReleased、keyTyped、Action、Document、Item 或視窗關閉事件。keyTyped 可取當次字元，讀取更新後文字請用 keyReleased 或 Document。關閉事件只需在一個支援事件的元件上設定。
2. 搜尋「設定文字」，拖到插入列或按工具箱按鈕。選目標標籤，在 String 插槽選「去空白」，再於內層選「讀取文字」和來源欄位。右側會出現 setText 與 trim。按「套用步驟」。不用輸入 Java。
3. 拖曳步驟標題至另一個步驟前或內層插入列。也可用 Tab、方向鍵、Enter 操作下拉選單、上下移動或「工具箱插入此處」。同型別運算式可拖曳複製。跨捲動區時用「複製」「貼上」，只在目前組裝器保留。未完成時看步驟編號及可生成的前段，修正後再套用。
4. 「專案」可新增每個視窗獨立的狀態。事件中的宣告只在區塊內有效。支援 String、char、boolean、int、long、double、BigInteger、BigDecimal、String[]、字串 List／Set 與整數清單 Ints。可組合條件、多個 case 與 default 的文字 switch、計次、逐筆、while、字串與正規表示式、數學、亂數、格式化、清單排序、去重與洗牌。集合初始為空。跨型別可先轉文字再解析。請避免無窮迴圈。
5. 在組裝器展開「自訂方法」，新增 1 至 8 個具型別參數、最多 16 個依序計算的區域變數，再填回傳插槽。每步只能用參數或較早步驟的值。完成後在回傳型別相符的插槽呼叫。也能從宣告擷取單參數運算式。方法用於純計算，不能放任意敘述、元件操作、檔案、亂數或其他方法。在「專案」改名或移除。可附加已儲存事件的副本，系統會重新檢查變數和引用。
6. 展開「逐步測試」，輸入測試文字，按下一步觀察局部、全域與元件值。限部分文字、布林、int 與迴圈，最多 256 步、2,048 次運算。停止可重設。此功能不執行 Java、檔案、資料庫或正規表示式。其他功能請實際編譯測試。

### 專案、測試與匯出安全

- 「專案」的 ui 只輸出介面，both 同時產生查詢，only 只輸出命令列 JDBC。切換會保留已套用的設定與步驟。ui 暫停查詢，only 略過介面。資料庫請用相對檔名，驅動與測試資料每次自行選取，不保存本機絕對路徑或密碼。
- 選 both 或 only，填寫檔名，按「讀取測試副本的表格與欄位」並選擇可信任的 JDK 根目錄、下方五個 JAR 的目錄與獨立測試副本。檢查內容後確認，展開資料表、勾選欄位，按「使用」。只讀取結構供選擇。基本查詢保留一個選填文字參數。選「從上方表格新增命名查詢」可建立最多 16 個查詢，每個最多 12 個參數。欄位用半形逗號分隔，可用 表名.欄名。支援單次等值 INNER JOIN、DISTINCT、單欄遞增排序。條件由上往下依序加括號，例如 A OR B AND C 會組成 (A OR B) AND C。值由 PreparedStatement 綁定，可選 String、int、long、double、boolean 或 BigDecimal。LIKE 限 String，萬用字元請自行加 %。不提供更新或連結表。
- both 在事件加入「執行命名查詢」，選名稱、填入對應型別插槽，再按「結果目標」新增一個或多個元件。JTable 取整表，JComboBox、JList 取指定欄，JLabel、JTextField、JTextArea 取首筆的指定欄。沒有結果會清空綁定的元件。下方可逐筆以 String[] 處理資料。要改變已綁定參數數量或型別，先建另一查詢，再切換事件並重填插槽。
- only 可在「編譯執行」選查詢並輸入測試值，或在類別名後加上 `"@query1" "A%" 2` 等參數，順序須符合條件。未指定命名查詢時，使用原有基本查詢，第一個引數為文字條件。Windows 手動編譯含查詢的 MainForm 可使用 `javac -encoding UTF-8 -cp ".;driver\*" MainForm.java` 和 `java -Djava.io.tmpdir=. -cp ".;driver\*" MainForm`。其他系統請將 classpath 分隔符改為冒號。
- 可信任的本機工作區按「編譯執行」，選 JDK 11+ 並確認執行。以 --release 8、-proc:none 編譯生成檔，診斷會附上可定位的元件、事件與步驟。資料使用新暫存目錄中的測試副本（每檔最多 64 MiB）。可在 VS Code 終止工作，結束後手動刪除顯示的暫存目錄。請只使用可信任的設計、JDK、驅動與合成資料，實際執行沒有安全沙箱或自動逾時。檔案和查詢會同步執行，大量資料可能使介面暫停。
- UTF-8 讀寫限工作目錄中的 .txt 或 .csv 檔名。「寫入」會清空該檔再寫，「追加」保留舊內容。自行執行匯出檔時會使用實際工作目錄，請另備副本。Java 同名檔會先開差異檢視。可取消、另存至其他資料夾，或再次確認後將原檔移入旁邊的 .backup-* 目錄，再建立新檔。更新替換整份 Java，不自動合併手寫內容。遇到外部修改請重新比對。


## 二、離線知識庫

本機檢索新增 BM25、英數前綴、CamelCase、點號、中文二／三字詞與人工同義詞，顯示命中片段並可複製。可依檔名、類型、含中文／英文、主題、元件或事件篩選。主題等文字條件比對片段原文。更新時重用未變更片段。

**Java 速查** 的「函式／類別與語法」收錄 312 項 Java 8 方法多載與建構子、19 則語法與資料庫主題。搜尋「文字改變」、「四捨五入」或 `ArrayList.remove`，可比較參數、回傳、靜態或實例、宣告例外、匯入及注意事項。條目標示宣告類別，泛型回傳依範例推導。API 範例供複製，請依上下文補齊 import、例外處理和資源關閉。

選取設計元件後展開「Java 8 API」，或在組裝器開啟「依元件、事件與變數查 API」。輸入關鍵字可跨類型搜尋，也能再選型別篩選。只有提供對應積木的項目可按「附加」，例如按鈕的 setText。請自行填值並核對預覽。

「通用範例」內建 40 則教學範例，含 38 則 Java、1 則 SQL、1 則 CMD。可依分類、名稱或多個關鍵字搜尋。按「複製程式碼」或在旁邊可見的 .java 檔或未命名 Java 分頁放置單一游標後插入。沒有反白文字時才允許插入，SQL / CMD 限複製。完整程式放在空白 Main.java，片段須依說明補齊變數和 import。寫檔及資料庫修改範例請先在副本測試。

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

設定 TEST_DRIVER 為五個可信任測試 JAR 所在目錄可加跑 41 個從空白設計開始的合成案例和結構讀取、純 JDBC 啟動。Chromium 測試需 Python Playwright，設定 CHROMIUM 為可執行檔後執行 python3 scripts/chromium.py <安裝目錄>。未測原生 Windows、JDK 8 或低階 CPU。合成案例只驗證關鍵行為。新連動需 1.6.0，請先備份舊檔。
