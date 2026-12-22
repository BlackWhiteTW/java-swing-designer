# Swing Designer 1.4.0

[繁體中文](README.md) · English · [Changelog in Chinese](CHANGELOG.md)

Design Swing forms, look up local documents and prepare Access connections in desktop VS Code. The extension runs offline without telemetry, remote services, generative AI or automatic problem solving.

## Choose one edition

| Edition | Installer | Features |
|---|---|---|
| Standard | `java-swing-designer-standard-1.4.0.vsix` | All three tools and keyword search. No AI inference module, weights or activation switch. |
| Enhanced | `java-swing-designer-enhanced-1.4.0.vsix` | All Standard features plus optional local word embeddings. Supply your own model. |

Both use the same extension ID, `local-swing.java-swing-designer`. To switch, uninstall the current edition, close every VS Code window, reopen VS Code and install the other VSIX. Check the edition in the Extensions view. Use Standard for ordinary note lookup and confirm local AI rules with your instructor before an exam.

Enhanced starts with keyword search. For study, open 本機文件檢索, select 啟用本機 AI 語意搜尋, confirm and pick a previously obtained [fastText text vector file](https://fasttext.cc/docs/en/crawl-vectors.html) such as cc.zh.300.vec.gz. Use a licensed UTF-8 .vec or .vec.gz with a count and dimension header followed by one token and space-separated vector per line. Binary .bin models are unsupported. Limits are 50,000 rows, 2–512 dimensions and 240 MiB of decompressed input. No model download occurs. Disabling the feature, clearing the index or closing the panel releases the model.

The CPU engine averages normalized word embeddings, matches known Chinese words longest first, splits some camelCase identifiers and combines cosine similarity with keywords. It cannot reliably interpret complex contexts or negation. With a missing or invalid model, an unknown query or no document vectors, the panel reports its fallback to keyword search. Similarity is not an accuracy estimate.

## Quick start

1. In desktop VS Code 1.85 or newer, press Ctrl+Shift+X → … → Install from VSIX… and select the installer. Reload if prompted.
2. Click Java Swing Designer in the Activity Bar. Design and lookup require neither Node nor a Java extension. Compiling generated code requires JDK 8 or newer.
3. Use a local window for file search and Access. Avoid network drives, synced private files and untrusted sources.

### Start from the sidebar

1. Click the window icon for **Java Swing Designer** in the VS Code Activity Bar on the left. If hidden, right-click the Activity Bar and check Java Swing Designer.
2. Click 建立 Swing 設計 to create a design or 開啟 .swing.json to open one. Java 離線速查 opens the offline reference, 本機文件檢索 searches local files and Access / JDBC 連線助手 opens the connection assistant. The last row shows your edition and version.
3. 事件與程式邏輯 is a hint. Select a supported component in the designer, then click 組裝事件邏輯 or 編輯事件步驟 on the right. The existing Ctrl+Shift+P commands remain available.

## 1. Swing designer

- Use New for a new MainForm.swing.json or Open for existing v1 designs. If JSON appears on first open, select 在設計器開啟. To edit the JSON, use Reopen Editor With… → Text Editor.
- Click or drag a toolbox control onto the canvas. Select the title or JFrame in the tree to edit class, title, dimensions and closing event. Move root controls by dragging, resize from the lower right or toggle 10 px snapping.
- Edit names, geometry, text, initial values, enabled state and applicable editability. Tab or click away to apply. Choose a Java logical font or enter a local name, 6–96 point size, bold and italic. Pick colors or enter #RRGGBB. Panels only expose background. Font availability and Swing look and feel may affect the result.
- Ctrl+D duplicates a control or empty panel. Arrow keys move by one pixel, Shift+arrows by ten. Delete removes a control, including any children of a deleted panel. Ctrl+Z / Ctrl+Y undo and redo.
- Available controls are JLabel, JTextField, JPasswordField, JTextArea, JButton, JCheckBox, JRadioButton, JComboBox, JList, JTable and JPanel. Equal radio group names enforce exclusivity. Enter one item or column per line. Passwords have no initial value. Empty tables, lists and text areas get scroll panes.
- Root controls are absolutely positioned. Assign one level of JPanel using the container property. GridLayout divides space evenly. Left-aligned FlowLayout wraps controls using their specified sizes. Children follow insertion order. BorderLayout and BoxLayout are examples only. No multi-selection alignment or distribution, JTabbedPane or reverse Java import.
- Applicable controls provide ActionListener including Enter, ItemListener, KeyAdapter keyReleased / keyTyped, DocumentListener and a frame WindowAdapter. Key events require focus. Default button, alignment and text wrapping are available. Unconfigured handlers retain their TODO stubs.
- Save and export Java. Files are created beside the design and never overwrite existing source. Finish layout before writing handlers. For subsequent exports use a new class name and merge changes manually.

```sh
javac -encoding UTF-8 MainForm.java
java MainForm
```

### Connect a text field to a label

1. Add a JTextField and a JLabel. Select the field to see its type, editable Java variable name (such as `textField1`) and common methods. Click a method to copy a snippet using the actual variable name.
2. Double-click the field and choose **KeyAdapter · keyReleased**, the default for new text fields. For mouse paste and other document changes, choose **DocumentListener** instead.
3. Under 快速連接文字, read the field with `getText()` and update the label with `setText(String)`. Click 加入讀取與更新, check the preview and click 套用步驟. Existing steps can be edited or expanded with another pair.
4. Save, export, compile and run the Java file. Typing `abc` updates the label to `abc`. Clearing the field clears the label. The design canvas does not execute events.

### Navigate between controls and Java

- Switch between Design (設計), Split (並排) and Code (程式碼). Wide windows start in Split. Narrower views can use 查看對應 Java. Split stacks the panes when space is limited.
- Select a control on the canvas or in the tree to highlight its declaration and initialization, settings and related events. Jump by line range and copy the section or the entire source. Click a mapped line or variable to select the corresponding control, or use the up/down keys and Enter in the preview.
- The read-only preview shares its generator with export. Commit properties with Tab or click elsewhere. Dragging updates the preview on release. No reverse import from handwritten Java or overwriting existing files.

### Java teaching comments

**Java 教學註解** on the toolbar is enabled by default, including for older designs. The Java preview, event methods, copied code and exported file use the same setting. Turn it off to omit the extra Traditional Chinese `//` explanations while keeping TODOs and program behavior. Undo and redo work, and saving remembers your choice for this design.

The notes identify the main method, constructor, control roles, layout, listener registration and composed steps. For example, `keyTyped` signals character input before the text is necessarily updated. `keyReleased` signals a released key even if it produced no character. Use DocumentListener to track changes such as mouse paste. Captions, titles and list items are never inserted into teaching comments.

### Compose event logic

1. Double-click a supported control, press Enter with the selected control on the focused canvas or click 組裝事件邏輯 in Properties. The label changes to 編輯事件步驟 once a program exists.
2. Choose keyReleased, ActionListener (Enter or button clicks), DocumentListener (text changes) or ItemListener (selection changes) where available. Combo box changes may fire twice. Direct and indirect writes back to a triggering document are rejected. JLabel and JPanel have no composer entry.
3. Pick a step and click 新增步驟. Loops and conditions have separate insertion rows, with a colored line marking the nested body. Move steps up or down, delete, undo or redo. The preview shows exactly the binding method exported for the selected event.
4. Click 套用步驟 to enable configured events and return to the canvas, then save. Ctrl+S applies and saves from the editor. Cancel or Escape discards the draft. Canvas undo restores the entire previous program.
5. Removing all steps and applying leaves the checked TODO stub. You can then uncheck the event. Renaming controls updates references. Reassign references before deleting a referenced control.

| Step | Inputs and rules |
|---|---|
| Read text | Choose a JTextField, JTextArea or JLabel and a new String variable name. |
| Declare an integer | Name an int and supply its initial value. It resets on every event. |
| Iterate characters | Pick a declared String and name the char inside the loop. |
| Check a character range | Choose an in-scope char and supply inclusive single-character bounds. |
| Accumulate | Choose an int. Increment by one or add a digit's value inside a range restricted to 0 through 9 for that character. |
| Display | Explicitly select an in-scope String or int and a destination text control. Place it after the loop to show the final result. |

For example, to count uppercase letters, read text, declare a counter, iterate characters, increment by one inside an A–Z range, then display the counter outside the loop. Assemble each step yourself.

An event supports 48 steps and five levels including the root. Nested loops are unavailable. Java UTF-16 char and int overflow rules apply. Keyboard events require focus and may miss mouse paste operations. Variables are available only after declaration within their scope. Avoid clashes with controls, classes and other variables. Resolve numbered errors before applying. The outer file schema remains v1. Use 1.4.0 or later for programs containing document or item steps.

## 2. Offline knowledge base

**Java 離線速查** includes 40 examples, 38 Java, one SQL and one CMD. Filter by category, name or keywords. Copy code or insert at one empty cursor in a visible local .java file or untitled Java document. SQL and CMD are copy-only. Use a blank Main.java for complete programs. Supply surrounding declarations for snippets. Test file and database modifications on copies.

**本機文件檢索** indexes only explicitly selected files or a folder and its descendants. Choose saved UTF-8 .java, .md or .txt files. Each selection replaces the index. Search for a phrase such as 如何讀取文字檔 or BufferedReader. Keyword lookup uses Chinese bigrams, common Java aliases and fuzzy alphanumeric spelling. Click a filename and line range to open a source passage. Up to 20 results are shown. Refresh after saving changes.

The index stays in memory until cleared or closed. Symlinks, hidden files and common build subdirectories are skipped. Limits are 256 KiB per file, 300 files, 3 MiB total, 3,000 passages, 6,000 entries visited and 12 levels. Check the original text before relying on a match.

## 3. Access / JDBC assistant

1. Run Access / JDBC 連線助手. Select a trusted driver folder containing only the following five files. Filename and ZIP signature checks cannot establish authenticity or internal versions.

   - `ucanaccess-3.0.3.1.jar`
   - `jackcess-2.1.3.jar`
   - `hsqldb.jar`
   - `commons-lang-2.6.jar`
   - `commons-logging-1.1.1.jar`

2. Choose your local .mdb or .accdb, review the template and create AccessInfo.java. Existing files are protected. Chinese names and spaces are supported. Avoid semicolons and linked tables. No drivers or databases are supplied.
3. Review the relative or absolute paths and run the generated commands manually in PowerShell or your local shell.

```powershell
javac -encoding UTF-8 -cp ".;driver\*" AccessInfo.java
java "-Djava.io.tmpdir=." -cp ".;driver\*" AccessInfo "資料 範例.accdb"
```

The helper uses read-only Jackcess access and JDBC DatabaseMetaData to print table names, column names and types. The driver may create an in-memory mirror. Back up your trusted, standalone, unencrypted database first. The extension never launches JARs or runs SQL. Check the classpath for missing classes and the file format, permissions and driver compatibility for SQLExceptions.

## Practice topic coverage

| Exercises | Included topics |
|---|---|
| 1–3 | Scanner, DecimalFormat, Math, strings, loops, arrays, sorting, bases, GCD, RLE, matrices |
| 4 | Recursion, DFS, backtracking, DP, greedy selection, BigInteger combinations |
| 5–6 | Constructors, overloading, overriding, abstract classes, interfaces, inheritance, polymorphism |
| 7 | Files / Paths, buffered I/O, exceptions, Thread, synchronized |
| 8–9 | Layouts, events, JOptionPane, form input, empty defaults, reset, exit, colors, line wrapping |
| 10 | JDBC, LIKE, PreparedStatement, ResultSetMetaData, DefaultTableModel, JTable, selection and keyboard events |

Coverage describes the tools and generic examples. Your instructor determines exam content, permitted tools and grading.

## Development and verification

Use Node.js 18+ and JDK 17+. Run `npm test`, then `npm ci --ignore-scripts` and `npm run test:webview` for jsdom tests. Run `npm run build:editions`, then `vsce package --no-dependencies --skip-license` with distinct `--out` paths in dist/standard and dist/enhanced.

Tests cover Java 8 compilation, legacy forms, appearance and events, offline lookup, model fallback and the Access assistant. Run `node scripts/webview.cjs <installed extension directory>` to test installed files. The composer tests execute compiled Swing listeners headlessly. The jsdom and VS Code API doubles test sidebar registration and all five actions. They cannot verify Activity Bar rendering across themes, native drag-and-drop, clipboard behavior or Swing appearance. Set `SWING_SMOKE=1` with a desktop for additional Swing checks. See [architecture notes in Chinese](ARCHITECTURE.md).
