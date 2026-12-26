# Swing Designer 1.6.2

[繁體中文](README.md) · English · [Changelog in Chinese](CHANGELOG.md)

Design Swing forms, look up local documents and prepare Access connections in desktop VS Code. The extension runs offline without telemetry, remote services, generative AI or automatic problem solving.

## Choose one edition

> Source version 1.6.2 is a candidate. Installer names below refer to locally built packages; the public Release remains 1.6.0.

| Edition | Installer | Features |
|---|---|---|
| Standard | `java-swing-designer-standard-1.6.2.vsix` | All three tools and keyword search. No AI inference module, weights or activation switch. |
| Enhanced | `java-swing-designer-enhanced-1.6.2.vsix` | All Standard features plus optional local word embeddings. Supply your own model. |

Standard uses `BlackWhiteTW.java-swing-designer-standard`; Enhanced uses `BlackWhiteTW.java-swing-designer-enhanced`. They have separate Marketplace listings but share commands and editor IDs; install or enable only one. Migration from the old ID is manual. To switch, uninstall the current edition, close every VS Code window, reopen VS Code and install the other VSIX. Check the edition in the Extensions view. Use Standard for ordinary note lookup and confirm local AI rules with your instructor before an exam.

Enhanced starts with keyword search. For study, open 本機文件檢索, select 啟用本機 AI 語意搜尋, confirm and pick a previously obtained [fastText text vector file](https://fasttext.cc/docs/en/crawl-vectors.html) such as cc.zh.300.vec.gz. Use a licensed UTF-8 .vec or .vec.gz with a count and dimension header followed by one token and space-separated vector per line. Binary .bin models are unsupported. Limits are 50,000 rows, 2–512 dimensions and 240 MiB of decompressed input. No model download occurs. Disabling the feature, clearing the index or closing the panel releases the model.

The CPU engine averages normalized word embeddings, matches known Chinese words longest first, splits some camelCase identifiers and combines cosine similarity with keywords. It cannot reliably interpret complex contexts or negation. With a missing or invalid model, an unknown query or no document vectors, the panel reports its fallback to keyword search. Similarity is not an accuracy estimate.

## Quick start

> Install or enable only one edition; disable or uninstall the previous edition before switching.

1. In desktop VS Code 1.85 or newer, press Ctrl+Shift+X → … → Install from VSIX… and select the installer. Reload if prompted.
2. Click Java Swing Designer in the Activity Bar. Design and lookup require neither Node nor a Java extension. Compiling generated code requires JDK 8 or newer.
3. Use a local window for file search and Access. Avoid network drives, synced private files and untrusted sources.

### Start from the sidebar

1. Click the window icon for **Java Swing Designer** in the VS Code Activity Bar on the left. If hidden, right-click the Activity Bar and check Java Swing Designer.
2. Click 建立 Swing 設計 to create a design or 開啟 .swing.json to open one. Java 速查 opens the offline reference, 本機文件檢索 searches local files and Access / JDBC 連線助手 opens the connection assistant. The last row shows your edition and version.
3. 事件與程式邏輯 is a hint. Select a supported component in the designer, then click 組裝事件邏輯 or 編輯事件步驟 on the right. The existing Ctrl+Shift+P commands remain available.

## 1. Swing designer

- Use New for a new MainForm.swing.json or Open for existing v1 designs. If JSON appears on first open, select 在設計器開啟. To edit the JSON, use Reopen Editor With… → Text Editor.
- Click or drag a toolbox control onto the canvas. Select the title or JFrame in the tree to edit class, title, dimensions and closing event. Move root controls by dragging, resize from the lower right or toggle 10 px snapping.
- Edit names, geometry, text, initial values, enabled state and applicable editability. Tab or click away to apply. Choose a Java logical font or enter a local name, 6–96 point size, bold and italic. Pick colors or enter #RRGGBB. Panels only expose background. Font availability and Swing look and feel may affect the result.
- Ctrl+D duplicates a control or empty panel. Arrow keys move by one pixel, Shift+arrows by ten. Delete removes a control, including any children of a deleted panel. Ctrl+Z / Ctrl+Y undo and redo.
- Available controls are JLabel, JTextField, JPasswordField, JTextArea, JButton, JCheckBox, JRadioButton, JComboBox, JList, JTable and JPanel. Equal radio group names enforce exclusivity. Enter one item or column per line. Passwords have no initial value. Empty tables, lists and text areas get scroll panes.
- Root controls are absolutely positioned. Nest panels up to 12 levels using the container property. GridLayout divides space equally, FlowLayout wraps, BorderLayout allows one control per region and BoxLayout supports both axes. Preview sizes are approximate. Ctrl-click to apply the first selection’s style. Root controls support left/top alignment, equal size and horizontal/vertical distribution.
- Applicable controls provide ActionListener including Enter, ItemListener, KeyAdapter keyReleased / keyTyped, DocumentListener and a frame WindowAdapter. Key events require focus. Default button, alignment and text wrapping are available. Unconfigured handlers retain their TODO stubs.
- Save and export Java. Files are created beside the design and require diff review and confirmation to replace existing source. Finish layout before writing handlers. For subsequent exports use a new class name and merge changes manually.

```sh
javac -encoding UTF-8 MainForm.java
java MainForm
```

### Link components

1. Create a design from the Activity Bar. Add two combo boxes and a label. Set the parent choices to A and B on separate lines. Double-click the child and select 連動／用 Java 編寫, also available in Properties.
2. Keep Item SELECTED. Choose 顯示來源文字／選取值, check the label and apply. Remember the name, e.g. link1.
3. On the parent, choose 替換下拉選項. Read the parent, enter A=red,blue and B=green,yellow on separate lines and check the child. For a fixed list enter one item per line without equals signs. Choose link1 as the next method and enable initialization only for the parent. Preview Java and apply. Reopen the dialog and select an existing rule to edit or remove it.
4. For Access, use both in Project and define a named query with a relative filename, columns and conditions. Select 命名查詢, choose each parameter source and check result targets. Include % in LIKE values as needed. Tables use every column, combo boxes and text areas use column one of each row, labels and fields use the first cell. Empty results clear the targets. Add a button or Enter as a shared trigger. Use a database copy.
5. For group reset, select any radio button in that group. Use both Item transitions on a checkbox to toggle enabled or visible. Document changes include paste. Avoid writing to the notifying document.

Combo links default to SELECTED and skip null and index -1. Action may repeat for the same choice. Old Item handlers still receive both transitions unless explicitly filtered in Properties. While a new link runs, other new links ignore automatic callbacks. Choose a next method for cascading updates. Legacy listeners run separately. Avoid duplicate bindings. Queries run on the Swing event thread. Use SwingWorker for slow operations.

### Continue in Java

Choose 用 Java 編寫 and 套用並跳到 Java 函式, then export the form. In MainFormController.java, branch on the rule name in handle using action. Use ui.fieldName for components. The event argument is null for initialization and explicit cascades. Share the same handler across triggers. Given your own List<String> values, use `ui.combo.setModel(new DefaultComboBoxModel<>(values.toArray(new String[0])));` with the actual field name.

The controller is created only if missing. Update references and branches yourself when changing names, fields or rules. Copy your controller when moving folders. A new folder receives a new template. The generated form still uses whole-file diff and confirmed replacement with backup. Isolated execution is disabled for handwritten controllers. Compile both files in a trusted directory. On Windows with Access use the following commands.

```cmd
javac -encoding UTF-8 -cp ".;driver\*" MainForm.java MainFormController.java
java -Djava.io.tmpdir=. -cp ".;driver\*" MainForm
```

### Look up a task

Open Java 速查 beside a Java editor for 51 built-in task cards. No files, index or model are required to browse. Try “read file lines sort”, “descending price”, “jdbc rows list” or `ArrayList.remove`. Follow related tasks, API terms or category buttons. Recent items and favorites last only until the panel closes.

Copy the entire Java 8 example class, imports or class members separately. Example classes compile without a main method. To insert members, place a single cursor inside a visible Java class outside existing methods, confirm the preview and add imports separately. File and Access examples need your own test data and any relevant drivers when executed.

### Connect a text field to a label

1. Add a JTextField and a JLabel. Select the field to see its type, editable Java variable name (such as `textField1`) and common methods. Click a method to copy a snippet using the actual variable name.
2. Double-click the field and choose **KeyAdapter · keyReleased**, the default for new text fields. For mouse paste and other document changes, choose **DocumentListener** instead.
3. Under 快速連接文字, read the field with `getText()` and update the label with `setText(String)`. Click 加入讀取與更新, check the preview and click 套用步驟. Existing steps can be edited or expanded with another pair.
4. Save, export, compile and run the Java file. Typing `abc` updates the label to `abc`. Clearing the field clears the label. The design canvas does not execute events.

### Navigate between controls and Java

- Switch between Design (設計), Split (並排) and Code (程式碼). Wide windows start in Split. Narrower views can use 查看對應 Java. Split stacks the panes when space is limited.
- Select a control on the canvas or in the tree to highlight its declaration and initialization, settings and related events. Jump by line range and copy the section or the entire source. Click a mapped line or variable to select the corresponding control, or use the up/down keys and Enter in the preview.
- The read-only preview shares its generator with export. Commit properties with Tab or click elsewhere. Dragging updates the preview on release. No reverse import from handwritten Java or automatic overwrites.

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

An event supports 48 steps and five levels including the root. The legacy character loop cannot be placed inside another loop. Java UTF-16 char and int overflow rules apply. Keyboard events require focus and may miss mouse paste operations. Variables are available only after declaration within their scope. Avoid clashes with controls, classes and other variables. Resolve numbered errors before applying. The outer file schema remains v1. Use 1.4.0 or later for programs containing document or item steps.

### 1.5.0 walkthrough

1. Create a blank form from the sidebar, add a JTextField and JLabel and double-click the field. Select keyReleased, keyTyped, Action, Document, Item or window closing where supported. keyTyped exposes the current character. Use keyReleased or Document for updated text. Bind closing to one supported component.
2. Find 設定文字 in the toolbox. Click it or drop it on an insertion row. Select the label, choose 去空白 in the String slot, then 讀取文字 and the text field in its child slot. Check setText and trim in the preview and apply. No Java input is required.
3. Drag a heading before another step or into a nested row. Use Tab, arrows and Enter to select steps, move up/down or choose 工具箱插入此處. Drag expressions between matching types or use the internal 複製 and 貼上 buttons across scroll regions. Incomplete steps show a position and any valid prefix. Fix errors before applying.
4. Add per-window state under 專案. Local declarations are block scoped. Types include String, char, boolean, int, long, double, BigInteger, BigDecimal, String[], List and Set of strings, and integer lists (Ints). Combine conditions, multi-case string switch with default, counted loops, foreach, while, string and regex operations, math, random values, formatting, sorting, deduplication and shuffling. Collections start empty. Numeric conversions can pass through text. Avoid endless loops.
5. Expand 自訂方法 in the composer. Define 1–8 typed parameters, up to 16 ordered local calculations and a return expression. Reference parameters or earlier results and call the method from a matching slot. You can also extract a one-parameter expression from a declaration. Methods are pure calculations without arbitrary statements, controls, I/O, random values or calls to other methods. Rename or remove them under 專案. Attach a saved event copy to reuse a flow. References and scope are checked again.
6. Open 逐步測試 and supply input text. Step through local variables, window state and controls. The interpreter handles a subset of text, boolean, int and loops, capped at 256 steps and 2,048 operations. Stop resets it. Java, file operations, database access and regex do not execute here. Compile to test other operations.

### Project modes, testing and export

- Under 專案, ui generates only the form, both adds database access and only emits a standalone JDBC program. Switching preserves applied configuration and steps. ui skips queries and only skips the form. Use a relative database filename. Select trusted drivers and test copies per run. Local absolute paths and passwords are not stored.
- In both or only, enter the filename, click 讀取測試副本的表格與欄位 and choose a trusted JDK root, the five-JAR directory listed below and a standalone test copy. Confirm the choices and select columns from the displayed metadata. The base query retains its optional text parameter. Click 從上方表格新增命名查詢 to create up to 16 named queries with up to 12 parameters each. Separate columns with commas and optionally qualify them with table names. One equality INNER JOIN, DISTINCT and a single ascending sort column are available. Conditions fold from top to bottom. A OR B AND C means (A OR B) AND C. PreparedStatement binds String, int, long, double, boolean or BigDecimal. LIKE takes a String with your own % wildcards. Updates and linked tables are unsupported.
- In both, add 執行命名查詢 to an event, pick a query, fill its typed slots and add one or more 結果目標. JTable takes the entire result. JComboBox and JList show a selected column. JLabel, JTextField and JTextArea show that column of the first row. Empty results clear the bound controls. Nested steps can process each row as String[]. To change the number or types of bound parameters, define another query, switch the event and refill its slots.
- In only, choose a query in 編譯執行 and supply test values or append arguments such as `"@query1" "A%" 2` to the class name in condition order. With no named query, the base query uses the first argument as text. On Windows compile a JDBC form with `javac -encoding UTF-8 -cp ".;driver\*" MainForm.java` and run `java -Djava.io.tmpdir=. -cp ".;driver\*" MainForm`. Other systems use a colon as the classpath separator.
- In a trusted local workspace choose 編譯執行, select JDK 11+ and confirm. The task uses --release 8 and -proc:none. Compiler diagnostics include mapped controls, events and steps when available. A fresh temporary directory holds test copies up to 64 MiB each. Terminate the task in VS Code and remove the displayed directory after testing. Use trusted designs, JDKs, drivers and synthetic inputs. Actual Java execution has no sandbox or automatic timeout. File and database access is synchronous and can delay the UI.
- UTF-8 blocks use .txt or .csv filenames in the working directory. Write truncates the file, append preserves existing content. Manually launched exports use the real working directory. Use copies. For existing Java files, review the diff, cancel, save to another directory or explicitly confirm replacement. Originals move to an adjacent .backup-* directory. This replaces the complete file without merging handwritten changes. Review again after external modifications.


## 2. Offline knowledge base

Search adds BM25 ranking, prefixes, CamelCase, dotted names, CJK bigrams and trigrams, manual aliases, highlights and copying. Filter by filename, extension, presence of Chinese or English, topic, control or event. Text filters use literal passage content. Refresh reuses unchanged passages.

In **Java 速查**, select 函式／類別與語法 for 312 Java 8 overloads and constructors plus 19 language and database topics. Try 文字改變, 四捨五入 or `ArrayList.remove`. Compare parameters, return values, invocation type, declared exceptions, imports and tips. Entries name the declaring class. Generic return types follow the example. Copy API examples and adapt imports, exception handling and resource cleanup to the calling context.

Select a control and open Java 8 API or expand 依元件、事件與變數查 API in the composer. Typing searches all types. Filter again by type if needed. Use 附加 where a corresponding block exists, such as setText on a button. Fill the slots and review the preview.

通用範例 includes 40 examples, 38 Java, one SQL and one CMD. Filter by category, name or keywords. Copy code or insert at one empty cursor in a visible local .java file or untitled Java document. SQL and CMD are copy-only. Use a blank Main.java for complete programs. Supply surrounding declarations for snippets. Test file and database modifications on copies.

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

Set TEST_DRIVER to a directory with five trusted test JARs to run 41 synthetic blank-form scenarios, schema lookup and standalone JDBC. With Python Playwright installed and CHROMIUM pointing to a local executable, run python3 scripts/chromium.py <installed directory>. Native Windows, JDK 8 and entry-level hardware have not been tested. Synthetic cases check key behaviors only. Back up older designs. New links require 1.6.0.
