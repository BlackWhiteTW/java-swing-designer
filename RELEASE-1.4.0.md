# Java Swing Designer 1.4.0｜雙擊元件接上事件，搭配繁中 Java 教學註解

## 讓文字欄控制標籤

1. 在 VS Code 活動列點 Java Swing Designer，建立設計並加入 JTextField 和 JLabel。
2. 雙擊文字欄，選 **KeyAdapter · keyReleased**。要讓滑鼠貼上也觸發更新，可改選 **DocumentListener**。
3. 在「快速連接文字」選擇讀取文字欄、更新標籤，按「加入讀取與更新」再按「套用步驟」。
4. 儲存並匯出 Java，編譯執行後試著輸入、修改及清空文字。事件只在執行生成的 Java 時生效。

## 如何看懂生成的 Java

工具列「Java 教學註解」預設開啟。主程式、建構子、元件用途、佈局、監聽器及組裝步驟前會出現繁中 `//` 說明。例如 `keyTyped` 代表輸入字元，當下文字可能還沒更新。即使按鍵沒有產生字元，放開時也可能觸發 `keyReleased`。

取消勾選即可同步更新預覽、複製內容和匯出結果，保留 TODO 與原有邏輯。可復原、重做，並隨設計檔儲存。舊檔預設開啟。

## 這次更新

- 切換設計、並排和唯讀程式碼檢視。從畫布、元件樹或 Java 預覽選取元件，查看變數名、宣告與初始化、設定及相關事件。支援行號跳轉、語法著色、方法說明和分段複製。
- 點選新增元件時會尋找空位。拖曳仍依指定位置放置。可雙擊、從屬性面板或在畫布按 Enter 編輯事件。
- 快速連接會加入可再編輯的步驟，保留原有判斷、迴圈與數字累加。新增文字變更、選項改變事件，檢查失效引用和文字事件循環回寫。
- 舊 v1 設計可開啟。使用 document 或 item 步驟的檔案請用 1.4.0 以上版本。預覽不能反推手寫 Java，匯出不覆寫已有檔案。

## 安裝

普通版 `java-swing-designer-standard-1.4.0.vsix` 不含 AI。強化版 `java-swing-designer-enhanced-1.4.0.vsix` 另提供自願啟用的本機詞向量檢索，模型需另備，考試前請向教授確認。設計器及事件功能兩版相同，完全離線。

兩版擇一安裝。切換版別時先解除安裝，關閉所有 VS Code 視窗後重開。桌面版 VS Code 1.85 以上按 Ctrl+Shift+X →「…」→ Install from VSIX…，選取安裝檔並依提示重載。

## 驗證與限制

以官方 VS Code CLI 隔離安裝，從安裝內容模擬側欄、設計、事件、儲存、重開與匯出。另以無頭 Chromium 和模擬主機操作 Webview。開啟及關閉教學註解的生成結果均使用 JDK 21 的 `--release 8` 編譯，實際執行無頭 Swing 事件。未實測 Windows 原生 VS Code 桌面、系統剪貼簿或實體 Access 資料庫。

[繁體中文說明](https://github.com/BlackWhiteTW/java-swing-designer/blob/main/README.md) · [English](https://github.com/BlackWhiteTW/java-swing-designer/blob/main/README.en.md)
