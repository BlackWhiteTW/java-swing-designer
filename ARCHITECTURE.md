# 設計結構與驗收

## 資料流

1. 入口為 Swing Designer 的 New / Open 命令及 *.swing.json 的 CustomTextEditorProvider。主機只處理本機檔案，保留 VS Code 文字文件的 dirty、關閉提醒與儲存流程。
2. Webview 僅載入隨套件提供的 media 資源。左側元件庫、中間模擬畫布、右側屬性和元件樹共享選取狀態。拖曳只在放開時送一筆變更。使用文字節點呈現使用者資料。
3. media/model.js 是 Node 和 Webview 共用的 v1 資料驗證器。主機重新檢查資料和版本，透過 WorkspaceEdit 更新文件。外部變更以文件為準。錯誤資料不自動修復或覆寫。
4. src/generator.js 是純函式，同一份模型固定產出同一份 UTF-8 Java 原始碼。主機先儲存設計再用排他建立方式輸出同目錄「類別名.java」。不執行 Java，不讀取既有 Java。無外部相依、遙測或網路請求。

## v1 結構

- 根物件包含 version (1)、className、title、width、height、components。尺寸是內容區像素。
- 元件以唯一 name 作為參照，type 為 Swing 類名。x、y、w、h 為整數，根層採絕對定位。parent 可指向一個根層 JPanel，面板以 columns 欄 GridLayout 依陣列順序排列子元件，忽略子元件座標。
- 選填 text、items（字串陣列）、group（互斥群組）、action（布林值）。表格與文字區自帶捲動容器。結構及限制以共用驗證器和 examples 為準。

## 驗收

- 在獨立 VS Code 測試設定安裝 VSIX，執行 New，拖入按鈕，再移動、縮放、修改文字與名稱。測試刪除、復原、儲存、關閉再開啟，確認座標和文字一致。
- 匯出後修改事件，再次匯出應失敗且原檔不變。更換類別名可再次匯出。
- 開啟 examples 的選課、文字編輯及資料表練習。驗證同組單選互斥，文字可捲動，表頭可見。Node 測試檢查 JSON 往返、錯誤輸入、特殊字元、重複產生一致性及 Java 8 編譯。

## 離線速查及編輯安全

- `swingDesigner.reference` 開啟獨立面板。資料來自 `src/reference.json`，僅收錄已整理的內建內容。主機將資料送至 Webview，搜尋與分類留在面板內處理。標題與標籤符合的項目優先顯示。
- 面板透過 ID 要求複製與插入。主機依自己的資料表重新取出原文，以 `SnippetString.appendText` 插入純文字，忽略訊息自帶的程式碼。只允許最後聚焦且仍可見的本機 Java 文字編輯器，避免多游標和覆蓋選取內容。SQL、CMD 只開放複製。
- 兩個 Webview 共用本機資源範圍與隨機 nonce。CSP 關閉網路連線。卸載面板時會移除事件監聽。屬性變更可能重建元件，所以拖曳由固定畫布接收指標事件並重新定位元件。

## 測試範圍

- `npm test` 以 javac --release 8 檢查五份設計器輸出及 26 則 Java 範例。10 份完整程式分別置於不同測試套件，16 則片段補上方法或類別及必要變數。此項不執行 SQL、檔案寫入範例或資料庫存取。
- `npm run test:webview` 在 jsdom 中載入實際 HTML、腳本與擴充套件入口，模擬 VS Code API，使用暫存檔案驗證儲存、重開、匯出與防覆寫。測試含首次開檔、無效資料、屬性失焦後移動與縮放、復原重做及速查操作。
- 實機驗收仍須使用隔離的桌面設定檔。除前述設計流程外，請先開啟 .java，再開速查，測試搜尋、切換編輯器、系統剪貼簿、插入與復原。模擬測試無法驗證 VS Code 啟動時序、原生拖放、排版及系統剪貼簿。
