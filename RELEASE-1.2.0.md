# Swing Designer 1.2.0｜普通版與強化版

這一版提供三項離線工具，涵蓋 Swing 視覺設計、Java 知識庫及 Access / JDBC 連線助手。

## 下載與安裝

- **一般查閱與課堂練習**　選 `java-swing-designer-standard-1.2.0.vsix`。普通版不含 AI 推論模組、權重或啟用選項。
- **一般學習搭配本機語意檢索**　選 `java-swing-designer-enhanced-1.2.0.vsix`。預設使用關鍵字，需自行選取本機 .vec 或 .vec.gz 詞向量才啟用語意排序。請先向教授確認考試是否允許本機 AI。

兩版擇一安裝。在桌面版 VS Code 1.85 以上按 Ctrl+Shift+X →「…」→ Install from VSIX…。兩版識別碼相同，切換時請先解除安裝、關閉所有視窗，再重開並安裝另一版。按 Ctrl+Shift+P 搜尋 Swing Designer 即可開始。

## 這一版可以做什麼

- 拖曳 11 種元件，設定大小、位置、字型、顏色、初始狀態、文字對齊及事件。可選 GridLayout 或 FlowLayout，Ctrl+D 複製，方向鍵微調。可開啟舊 v1 設計檔，匯出 Java 不覆寫既有檔案。
- 查閱 40 則通用範例，或選取自己的 UTF-8 Java、Markdown、文字檔。檢索結果顯示來源和行號，按一下即可回到原文。索引只存在記憶體中。
- 選擇 driver 目錄與本機 .mdb 或 .accdb，核對五份 JAR 的檔名及 ZIP 開頭。建立 AccessInfo.java 後手動執行指令，可列出資料表與欄位。JAR、資料庫及模型均須另備。

## 驗證與限制

12 組核心測試通過。兩版各自透過 VS Code CLI 安裝，對已安裝程式各執行 8 組模擬入口測試。設計器輸出及 38 則 Java 範例已做 Java 8 相容編譯，片段補入必要宣告。公開版驅動搭配合成 MDB 與 ACCDB 完成連線測試，前後檔案雜湊一致。強化版測試使用真實中文 fastText 樣本。

雲端無法顯示桌面，原生拖放、系統剪貼簿和 Windows Swing 外觀仍待實機確認。未測試個人資料庫或教師提供的 JAR。視覺化版面不含 BorderLayout、BoxLayout、多選對齊或 JTabbedPane。未提供自動執行程式、產生答案或上傳文件功能。

[繁體中文使用說明](https://github.com/BlackWhiteTW/java-swing-designer/blob/main/README.md) · [English](https://github.com/BlackWhiteTW/java-swing-designer/blob/main/README.en.md)
