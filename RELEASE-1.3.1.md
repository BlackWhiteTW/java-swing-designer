# Java Swing Designer 1.3.1｜從 VS Code 左側開啟工具

安裝後點左側活動列的 **Java Swing Designer** 視窗圖示，就能直接使用「建立 Swing 設計」、「開啟 .swing.json」、「Java 離線速查」、「本機文件檢索」和「Access / JDBC 連線助手」。若圖示被隱藏，在活動列按右鍵勾選 Java Swing Designer。

側欄底部顯示版別與版本號。「事件與程式邏輯」提供操作提示。請在設計器選取支援事件的元件，按右側「組裝事件邏輯」或「編輯事件步驟」。既有命令與設計檔格式均保留。

## 安裝與更新

- **普通版**　選用 `java-swing-designer-standard-1.3.1.vsix`，含本機關鍵字檢索，無 AI 模組。
- **強化版**　選用 `java-swing-designer-enhanced-1.3.1.vsix`。預設使用關鍵字，只有在本機文件檢索內手動啟用並選擇自備模型後才使用詞向量。考試前請向教授確認使用規定。

兩版共用識別碼，請擇一安裝。切換版別時先解除安裝，關閉所有 VS Code 視窗後重開。桌面版 VS Code 1.85 以上按 Ctrl+Shift+X →「…」→ Install from VSIX…，選取安裝檔並依提示重載。本次更新不新增執行依賴、網路服務或 VS Code 設定。

## 驗證範圍

兩版皆透過官方 VS Code CLI 在隔離目錄安裝。已檢查封裝清單、圖示與普通版內容，使用模擬 VS Code API 和 jsdom 從安裝檔載入工具清單，逐項點選並驗證設計器、離線速查、文件檢索與 Access 助手。生成的 Java 以 JDK 21 的 `--release 8` 編譯並執行無頭 Swing 事件測試。

雲端無圖形桌面，未實測 Windows 原生活動列、不同主題外觀或滑鼠互動。此次使用合成詞向量與驅動程式測試檔，未連接真實 Access 資料庫。

[繁體中文使用說明](https://github.com/BlackWhiteTW/java-swing-designer/blob/main/README.md) · [English](https://github.com/BlackWhiteTW/java-swing-designer/blob/main/README.en.md)
