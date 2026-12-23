# 設計結構與驗收

## 資料流

1. 入口為 Swing Designer 的 New / Open 命令及 *.swing.json 的 CustomTextEditorProvider。主機只處理本機檔案，保留 VS Code 文字文件的 dirty、關閉提醒與儲存流程。
2. Webview 僅載入隨套件提供的 media 資源。左側元件庫、中間模擬畫布、右側屬性和元件樹共享選取狀態。拖曳只在放開時送一筆變更。使用文字節點呈現使用者資料。
3. media/model.js 是 Node 和 Webview 共用的 v1 資料驗證器。主機重新檢查資料和版本，透過 WorkspaceEdit 更新文件。外部變更以文件為準。錯誤資料不自動修復或覆寫。
4. src/generator.js 沿用 media/generator.js 的純函式，同一份模型固定產出同一份 UTF-8 Java 原始碼。主機先儲存設計再用排他建立方式輸出同目錄「類別名.java」。同名檔開 diff，更新需確認並保留備份。測試執行另經核准與選擇 JDK。無外部相依、遙測或網路請求。

## v1 結構

- 根物件包含 version (1)、className、title、width、height、components。尺寸是內容區像素。
- 元件以唯一 name 作為參照，type 為 Swing 類名。x、y、w、h 為整數，根層採絕對定位。parent 可指向已存在且不會形成循環的 JPanel，面板以 columns 欄 GridLayout 依陣列順序排列子元件，忽略子元件座標。也可選 FlowLayout，依子元件尺寸靠左換行。
- 選填 text、items（字串陣列）、group（互斥群組）、action（布林值）。表格、清單與文字區自帶捲動容器。結構及限制以共用驗證器和 examples 為準。

## 驗收

- 在獨立 VS Code 測試設定安裝 VSIX，執行 New，拖入按鈕，再移動、縮放、修改文字與名稱。測試刪除、復原、儲存、關閉再開啟，確認座標和文字一致。
- 匯出後修改事件，再次匯出先檢視差異，取消時原檔應不變。更換類別名可再次匯出。
- 開啟 examples 的選課、文字編輯及資料表練習。驗證同組單選互斥，文字可捲動，表頭可見。Node 測試檢查 JSON 往返、錯誤輸入、特殊字元、重複產生一致性及 Java 8 編譯。

## 離線速查及編輯安全

- `swingDesigner.reference` 開啟獨立面板。資料來自 `src/reference.json`，僅收錄已整理的內建內容。主機將資料送至 Webview，搜尋與分類留在面板內處理。標題與標籤符合的項目優先顯示。
- 面板透過 ID 要求複製與插入。主機依自己的資料表重新取出原文，以 `SnippetString.appendText` 插入純文字，忽略訊息自帶的程式碼。只允許最後聚焦且仍可見的本機 Java 文字編輯器，避免多游標和覆蓋選取內容。SQL、CMD 只開放複製。
- 所有 Webview 共用本機資源範圍與隨機 nonce。CSP 關閉網路連線。卸載面板時會移除事件監聽。屬性變更可能重建元件，所以拖曳由固定畫布接收指標事件並重新定位元件。

## 測試範圍

- `npm test` 以 javac --release 8 檢查五份既有設計、全元件設計及 38 則 Java 範例。22 份完整程式分別置於不同測試套件，16 則片段補上方法或類別及必要變數。此項不執行 SQL、檔案寫入範例或資料庫存取。
- `npm run test:webview` 在 jsdom 中載入實際 HTML、腳本與擴充套件入口，模擬 VS Code API，使用暫存檔案驗證儲存、重開、匯出與防覆寫。測試含首次開檔、無效資料、屬性失焦後移動與縮放、復原重做及速查操作。
- 實機驗收仍須使用隔離的桌面設定檔。除前述設計流程外，請先開啟 .java，再開速查，測試搜尋、切換編輯器、系統剪貼簿、插入與復原。模擬測試無法驗證 VS Code 啟動時序、原生拖放、排版及系統剪貼簿。

## 1.2.0 發行驗證

- 根目錄 package.json 供開發與指令註冊。scripts/build.cjs 套用 editions/standard.json 或 editions/enhanced.json，以指定檔案清單建立兩個 dist 子目錄。僅後者加入 enhanced/extension.js 與 enhanced/engine.js。執行 `python3 scripts/verify-editions.py <普通版.vsix> <強化版.vsix>` 核對封裝清單、設定、共用檔案及 CSP。
- src/library.js 只依本機選取建立記憶體索引。src/searchPanel.js 僅接受當前搜尋結果的索引與代次，開檔前檢查路徑、檔案大小與修改時間。強化版主動選模型後才載入權重，模型與片段向量不寫入磁碟。可設 TEST_VEC 指向本機中文 fastText 樣本，另測「醫生」搜尋「醫院」。
- src/access.js 核對五份指定 JAR 的名稱和 ZIP 開頭。src/AccessInfo.java 以 Jackcess 唯讀開啟並拒絕外部連結表，JDBC 只列結構。使用 Maven Central 的 UCanAccess 3.0.3.1、Jackcess 2.1.3、HSQLDB 2.3.1（測試時檔名為 hsqldb.jar）、commons-lang 2.6、commons-logging 1.1.1，對合成 Access 2000 / 2010 各測一次。正式使用的 JAR 內容與版本須由使用者確認。可設 TEST_DRIVER 讓面板測試使用已備妥的五份檔案。
- 編譯驗證是 JDK 21 的 --release 8，實際連線測試則使用 JDK 21。未直接在 Windows 或 JDK 8 執行。測試過的公開驅動、向量及合成資料不隨程式發布。

## 1.3.0 事件組裝器

- 外層設計維持 version 1。元件可增加 logic 物件，內含 version 1 及 keyReleased 或 action 陣列。對應的 keyEvent 或 action 旗標必須開啟。兩者可以並存。刪除所有程式後移除 logic，原有旗標及 TODO 行為保留。
- media/composer.js 管理尚未套用的草稿。套用前再次驗證整份候選設計。套用後沿用原有 change、復原紀錄、WorkspaceEdit 和儲存流程。外部文件重載會關閉草稿，避免覆寫其他編輯。
- media/logic.js 僅接受 read、int、each、range、add、show。each 和 range 以 body 陣列保存子區塊。區塊複製外層變數型別與已確認的數字範圍，區塊內的宣告不外洩。名稱及參數必須符合白名單，事件不得包含原始 Java 片段。
- 預覽與匯出共同產生靜態事件綁定方法，建構子在版面初始化後以具名元件作參數呼叫。未組裝事件繼續使用原有處理方法。避免同一事件綁定兩次。
- test/LogicSmoke.java 不建立 JFrame。它在 Swing EDT 以實際文字區、按鈕及標籤呼叫生成的綁定方法，送出 KeyEvent 給註冊的 KeyListener，並呼叫 JButton.doClick。測試覆蓋空白、英文字母、數字、混合文字、刪除與重算，另以大寫字母計數驗證同一組步驟可重用。scripts/webview.cjs 也會對從介面操作匯出的原始碼執行相同測試。

## 1.4.0 雙向定位與文字連接

- media/generator.js 的 preview 回傳 source 和 rows。每行記錄原始文字、區段、所屬元件和關聯元件，陣列從 0 起算，介面行號從 1 起算。generate 直接取同一結果的 source。media/preview.js 使用文字節點著色和呈現，不把設計文字當 HTML。
- 仍以唯一的元件名引用。改名同步更新來源、目的與面板參照，提交時驗證，預覽資料隨設計重建，不寫入 JSON。滑鼠放開才提交拖曳。雙擊及屬性按鈕共用事件編輯器。
- logic.version 仍為 1，新增 document、item 陣列搭配 documentEvent、itemEvent。快速連接只附加 read 和 show 步驟。模型驗證每個 DocumentListener 的寫入目標，以深度優先走訪阻擋循環。主機與 Webview 執行相同驗證。

- v1 設計可選布林欄位 teachingComments，省略時預設開啟。關閉時只略過生成器和事件編譯器的教學註解，不對最終字串做取代。新增註解一併計入來源映射，切換時依區段種類與順序保留定位。
- Java 編譯器會在解析註解前處理 Unicode 跳脫序列。教學註解只組合固定詞句、驗證過的識別字、型別和數值，不插入標題、元件文字、選項、群組名稱或字元範圍原文。

## 1.5.0 操作驗收對照

- media/blocks.js 定義型別插槽、敘述、查詢與多參數純方法。media/logic.js 驗證作用域、事件擁有者與引用，保存每行對應的步驟，media/generator.js 產出 Java 與定位資料。v1 設計可加 state、methods、database。面板容器可巢狀並指定 BorderLayout 的 region 或 BoxLayout 軸向。
- media/trace.js 是獨立的受限逐步直譯器。每次按鈕推進一次，不編譯程式，不存取檔案或資料庫。超過運算上限或遇不支援操作會停止。
- src/runner.js 在信任的本機工作區以 ProcessExecution 直接啟動所選 JDK。src/RunDesign.java 以 JavaCompiler 編譯單一原始檔，停用 annotation processing，依 _source.map 印出診斷位置。指定測試副本複製到全新目錄，結構讀取結束後清理，主動執行的工作目錄留給使用者檢查。五個 JAR 在載入前檢查 manifest，拒絕外加 Class-Path。檢查不能證明來源可信，未知來源的 JAR 不可執行。
- src/export.js 初次匯出使用 wx。同名先比對，更新時再次確認磁碟內容和未存編輯，原件移到唯一備份目錄，重新核對後以 wx 建立替代檔。備份保留。沒有手寫區塊合併。
- TEST_DRIVER 指定公開測試相依檔。scripts/webview.cjs 透過擴充的側欄註冊與新建命令，以 jsdom 從空白操作元件及巢狀插槽，儲存重開，確認複製和匯出一致。test/ScenarioSmoke.java 在 EDT 觸發產生的事件，使用 Jackcess 建立獨立的 Access 2010 測試資料庫，讀取前後比較位元組。下表只列合成案例所驗證的主要行為。

| 編號 | 驗證行為 |
|---|---|
| 01 | 兩欄 int 加法 |
| 02 | 兩欄 long 減法 |
| 03 | 超過 long 範圍的 BigInteger 乘法 |
| 04 | BigDecimal 除法 |
| 05 | 數字鍵附加輸入，另一個按鈕兩次更新視窗狀態 |
| 06 | 表單串接中文、UTF-8 寫入與讀回 |
| 07 | 兩個 double 輸入、次方與兩位小數格式 |
| 08 | 放開按鍵重新計算整數餘數 |
| 09 | 與隨機值比較，驗證上界外輸入的分支 |
| 10 | 逐字元範圍判斷與加總 |
| 11 | 追加並核對既有文字保留 |
| 12 | 分欄、去重與洗牌，驗證元素集合 |
| 13 | 三種隨機選項的循環勝負，依抽出結果驗證 |
| 14 | 勾選與數量乘價 |
| 15 | 兩次點擊依狀態切換至下一筆 |
| 16 | 差額、乘積、浮點輸出 |
| 17 | 去空白與分隔字元取代 |
| 18 | JTable 多列多欄與 Number 型別 |
| 19 | JComboBox 選項事件綁定等值參數 |
| 20 | LIKE 結果接 JComboBox |
| 21 | LIKE 結果接 JList |
| 22 | DISTINCT 及 ORDER BY |
| 23 | keyReleased 參數接 JLabel |
| 24 | 空結果清空標籤 |
| 25 | 含單引號的輸入仍為參數 |
| 26 | 正規表示式整理文字 |
| 27 | 分欄與清單排序 |
| 28 | 去重、逐行寫檔、讀回計數 |

另驗證獨立 JDBC 輸出與 schema 取得。測試 06、11、28 分別使用不同的合成檔案。各設計均重新建立。Chromium 測試由 scripts/chromium.py 在無外部網路資源的模擬 Webview 內驅動。自訂方法、巢狀面板、事件拖放、同型別運算式複製、窄窗鍵盤操作和多選有個別檢查。未在原生 Windows、低階電腦或實際課程網站驗收。

## 新增驗收與資料來源

另有 13 個從空白開始的設計，沿用側欄、Webview 表單、存檔、重開及匯出路徑。test/VariantSmoke.java 在合成的 Stock、Tags 表和 UTF-8 文字檔上驗收。兩組共 41 個設計，只驗證列出的行為。

| 設計 | 主要檢查 |
|---|---|
| Only | 獨立 JDBC 命令列使用兩個參數。另以 Query 測試「編譯執行」選擇命名查詢並輸入兩個值 |
| Q2、Q3 | 等值及 LIKE OR 數量下限 |
| Q4 | 五個型別化參數、兩個事件切換查詢、三個結果目標及逐筆處理、空結果清空與重查 |
| Q51、Q52 | LIKE、LIKE AND 數量下限 |
| Q6、Q7 | 重複資料去重、兩表等值 INNER JOIN 及雙條件 |
| Q8、Q9 | keyReleased 帶入條件、兩參數與三列遞增排序 |
| Files10、Files11 | 兩次讀檔、排序、重建選項及表格、清空後逐行整理追加、色彩及游標 |
| Methods | 兩個參數、兩個局部計算、回傳、兩個 case 和 default |

scripts/api-data.cjs 維護自寫的範例、說明和提醒。執行 `node scripts/generate-api.cjs` 時會分組編譯以檢查匯入，並透過 scripts/Resolve.java 和 javac 的 `--release 8` 解析多載、實際宣告者、參數、呼叫方式、範例回傳型別與宣告例外。產物 media/api.js 不依賴網路或 JDK。media/knowledge.js 提供語法條目、同義詞及排序。test/knowledge.test.js 會重建比對每筆簽章、檢查名稱和繁中用途可搜尋、測試下列分類並編譯語法範例。這些檢查無法代替每個 API 的實際環境測試。

| 分類 | API 數量 | 檢查詞及代表項目 |
|---|---:|---|
| 基礎與數學 | 32 | 輸入、Scanner.nextInt |
| 文字與正規表示式 | 35 | 子字串、String.substring |
| 大數與精度 | 27 | 四捨五入、BigDecimal.setScale |
| 集合與演算法 | 48 | 不重複、LinkedHashSet.add |
| 物件與執行緒 | 3 | 執行緒、Thread.start |
| 檔案與路徑 | 21 | 讀檔、Files.readAllLines |
| Swing | 116 | 文字改變、Document.addDocumentListener |
| JDBC | 30 | 查詢、PreparedStatement.executeQuery |
| 另列語法及查詢主題 | 17 + 2 則 | 繼承、extends、SQL、UCanAccess |

核對來源包含 [Java SE 8 API](https://docs.oracle.com/javase/8/docs/api/)、[Java SE 8 語言規格](https://docs.oracle.com/javase/specs/jls/se8/html/index.html) 與 OpenJDK 內附 Java SE 8 簽章。IDE 內查閱不會開啟外部連線。
