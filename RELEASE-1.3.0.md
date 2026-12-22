# Swing Designer 1.3.0｜事件與程式邏輯組裝器

這一版可直接在設計器選擇元件、組裝事件步驟，並在匯出前查看相同的 Java 事件方法。兩版共用固定的步驟與型別檢查，不需要模型，也不會執行使用者輸入的程式碼。

## 安裝與版本選擇

- **普通版**　下載 `java-swing-designer-standard-1.3.0.vsix`。包含 Swing 設計器、事件組裝器、離線速查、本機關鍵字檢索及 Access 連線助手，無 AI 模組。
- **強化版**　下載 `java-swing-designer-enhanced-1.3.0.vsix`。另外保留可手動啟用的本機詞向量檢索，模型需另備。考試前請向教授確認是否允許使用本機 AI。

兩版識別碼相同，請擇一安裝。切換版本時先解除安裝並關閉所有 VS Code 視窗。重開後按 Ctrl+Shift+X →「…」→ Install from VSIX…，選取安裝檔。

## 開始組裝

1. 按 Ctrl+Shift+P，搜尋 Swing Designer，選 New 或 Open。
2. 選取可接收事件的元件，按「組裝事件邏輯」。可依元件選擇放開按鍵或 ActionListener。
3. 加入讀取文字、宣告整數、逐字元走訪、判斷範圍、累加及顯示結果。迴圈與條件內各自有新增步驟的按鈕。可調整順序、復原及重做。
4. 確認預覽，再按 Ctrl+S 套用並儲存。回到畫布後按匯出 Java。現有 Java 檔不會被覆寫。

## 相容性與驗證

- 保留 v1 設計檔及未組裝事件的 TODO 骨架。新事件欄位請用 1.3.0 以上開啟。
- 每個事件最多 48 步、含最外層最多 5 層。無巢狀迴圈、自由程式碼輸入或自動解題。
- 已在隔離設定檔安裝兩版，模擬操作設計器、存檔重開並檢查預覽與匯出一致。生成程式以 JDK 21 的 `--release 8` 編譯，並在無頭 Swing 事件執行緒實際測試 KeyListener 與按鈕事件。
- 雲端未能啟動圖形桌面，尚未確認 Windows 原生拖放、按鍵焦點、剪貼簿及視窗外觀。

[繁體中文說明](https://github.com/BlackWhiteTW/java-swing-designer/blob/main/README.md) · [English](https://github.com/BlackWhiteTW/java-swing-designer/blob/main/README.en.md)
