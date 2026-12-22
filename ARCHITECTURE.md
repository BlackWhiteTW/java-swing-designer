# 設計結構與驗收

## 資料流

1. 入口為 Swing Designer 的 New / Open 命令及 *.swing.json 的 CustomTextEditorProvider。主機只處理本機檔案，保留 VS Code 文字文件的 dirty、關閉提醒與儲存流程。
2. Webview 僅載入隨套件提供的 media 資源。左側元件庫、中間模擬畫布、右側屬性和元件樹共享選取狀態。拖曳只在放開時送一筆變更。使用文字節點呈現使用者資料。
3. media/model.js 是 Node 和 Webview 共用的 v1 資料驗證器。主機重新檢查資料和版本，透過 WorkspaceEdit 更新文件。外部變更以文件為準。錯誤資料不自動修復或覆寫。
4. src/generator.js 沿用 media/generator.js 的純函式，同一份模型固定產出同一份 UTF-8 Java 原始碼。主機先儲存設計再用排他建立方式輸出同目錄「類別名.java」。不執行 Java，不讀取既有 Java。無外部相依、遙測或網路請求。

## v1 結構

- 根物件包含 version (1)、className、title、width、height、components。尺寸是內容區像素。
- 元件以唯一 name 作為參照，type 為 Swing 類名。x、y、w、h 為整數，根層採絕對定位。parent 可指向一個根層 JPanel，面板以 columns 欄 GridLayout 依陣列順序排列子元件，忽略子元件座標。也可選 FlowLayout，依子元件尺寸靠左換行。
- 選填 text、items（字串陣列）、group（互斥群組）、action（布林值）。表格、清單與文字區自帶捲動容器。結構及限制以共用驗證器和 examples 為準。

## 驗收

- 在獨立 VS Code 測試設定安裝 VSIX，執行 New，拖入按鈕，再移動、縮放、修改文字與名稱。測試刪除、復原、儲存、關閉再開啟，確認座標和文字一致。
- 匯出後修改事件，再次匯出應失敗且原檔不變。更換類別名可再次匯出。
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
