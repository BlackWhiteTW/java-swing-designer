# Swing Designer 離線介面設計器

使用桌面版 VS Code 1.85 以上，在本機設計 Java Swing 視窗。套件不需要 Java 擴充功能、Node 安裝、登入或連網。編譯與執行 Java 需事先備妥 JDK 8 以上。

## 第一次使用

1. 先把 VSIX 存到本機。按 Ctrl+Shift+X，從「…」選 Install from VSIX…，選取該檔案。依提示重新載入。
2. 按 Ctrl+Shift+P，搜尋 Swing Designer，選 New，指定新的 MainForm.swing.json。也能用 Open 或直接點選既有的 .swing.json。
3. 在右側設定類別名稱、標題及內容區尺寸。點選畫布空白處或元件樹的 JFrame 可回到這些設定。
4. 點左側元件或拖入畫布。拖動元件可移動，拉右下角可調尺寸。選取後按 Delete 刪除。右側屬性改完按 Tab 或點別處套用。可開關 10 px 吸附。
5. 按「儲存」，再按「匯出 Java」。同目錄產生 MainForm.java。請先完成版面再手寫事件，重新匯出時換類別名並自行合併差異。任何已存在的 Java 檔都不會被取代。
6. 在該資料夾開終端機執行

```sh
javac -encoding UTF-8 MainForm.java
java MainForm
```

如果第一次直接開檔顯示 JSON，請按文字編輯器右上角的「在設計器開啟」，或用命令選擇區執行 Swing Designer 的同名命令。若要手改 JSON，請選 Reopen Editor With… → Text Editor。修正無效 JSON 前，畫布會停用儲存及匯出。

## Java 離線速查（1.1.0）

1. 開啟要編輯的本機 .java 檔，將游標放在插入位置。按 Ctrl+Shift+P 搜尋「Java 離線速查」。面板會在旁邊開啟，也能單獨使用搜尋與複製。
2. 內建 28 則範例，涵蓋基本語法、檔案處理、物件導向、Swing GUI、資料庫 JDBC / Access、演算法與除錯。可選分類或輸入多個關鍵字，例如「PreparedStatement SELECT」、「讀檔」與「JTable」。搜尋不分英文字母大小寫，空格代表同時符合。
3. 按「複製程式碼」取得整段文字。要直接插入，請確認面板顯示的檔名，再按「插入 Java」。只接受目前可見的本機 .java 檔或設為 Java 的未命名分頁，且需單一游標、沒有反白文字。可用 Ctrl+Z 復原。擴充套件不會主動儲存或執行插入的程式。
4. 完整程式請放在空白檔，注意 public class 名稱和檔名一致。片段請依說明補上 import、方法、元件及連線變數。SQL 和 Windows CMD 指令限複製。執行 Access 範例需自備 UCanAccess 和相依 JAR。涉及檔案寫入和資料庫更新的範例，請先使用資料副本測試。

本版收錄固定範例及搜尋功能。原獨立 HTML 的個人筆記與匯入功能仍保留在原工具中，不會讀取或上傳任何筆記。設計器與速查皆可完全離線使用，無遙測或網路服務。

## 練習方式

- 在文字欄、按鈕、核取、單選或下拉元件勾選 ActionListener，匯出後搜尋 TODO。元件是欄位，可在方法中使用 nameField.getText() 等。檔案讀寫、JDBC、Access 及事件內容需自行撰寫。
- 新增 JPanel，調整欄數，選取其他元件並把「容器」改為該面板。面板內依新增順序自動分格。要自由移動請先把容器改回 JFrame。刪除面板也會移除內含元件。
- 同組 JRadioButton 使用相同群組名稱。JComboBox 選項、JTable 欄名每行一個。JTable 初始為空表，與 JTextArea 均自動放入 JScrollPane。
- 原始碼包的 examples 有三份練習檔，可複製後直接用 Open 開啟。這些是課堂練習情境，正式考試範圍與攜帶規定請以授課教師公告為準。

## 限制

畫布是模擬預覽，原生 Swing 的字型、邊框和間距會有差異，請執行 Java 檢查。根層絕對定位，請避免重疊。只支援一層 GridLayout 面板。沒有 Java 反向解析、JavaFX、資料庫驅動、AI 或自動解題。僅編輯本機 v1 設計檔，若 JSON 損壞可用 Reopen Editor With… → Text Editor 修正。

## 本機開發

- 使用 Node.js 18 以上與 JDK 17 以上。執行 `npm test` 測試模型、匯出與 Java 8 編譯，不需要安裝 npm 相依套件。有桌面環境時設定環境變數 `SWING_SMOKE=1` 再執行，另驗證 Swing 元件。
- Webview 整合測試需在開發時先執行 `npm ci --ignore-scripts`，再用 `npm run test:webview`。這些開發工具不隨 VSIX 發布。
- 已備妥 vsce 時執行 `vsce package --no-dependencies --skip-license`。若要測試安裝後的程式，可執行 `node scripts/webview.cjs <已安裝的擴充套件資料夾>`。
