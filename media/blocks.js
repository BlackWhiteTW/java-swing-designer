'use strict';
// Fixed Java templates only. Expression slots always carry an explicit result type.
(function (root) {
  const assert = (ok, msg) => {
    if (!ok) throw Error(msg);
  };
  const schema = (item, keys) =>
    assert(
      item &&
        Object.getPrototypeOf(item) !== null &&
        typeof item === 'object' &&
        !Array.isArray(item) &&
        Object.keys(item).length === keys.length &&
        keys.every((k) => Object.hasOwn(item, k)),
      '積木欄位不完整或多餘'
    );
  const quote = (s) => {
    assert(typeof s === 'string' && s.length <= 4096 && !/[\ud800-\udfff]/u.test(s), '文字過長或編碼不完整');
    return JSON.stringify(s);
  };
  const numbers = ['int', 'long', 'double', 'BigInteger', 'BigDecimal'];
  const strings = ['String', 'char', 'boolean'];
  const types = [...strings, ...numbers, 'Array', 'List', 'Set', 'Ints'];
  const java = (t) =>
    ({
      BigInteger: 'java.math.BigInteger',
      BigDecimal: 'java.math.BigDecimal',
      List: 'java.util.List<String>',
      Ints: 'java.util.List<java.lang.Integer>',
      Set: 'java.util.Set<String>',
      Array: 'String[]',
    })[t] || t;
  const controls = {
    text: ['JTextArea', 'JTextField', 'JLabel', 'JButton', 'JCheckBox', 'JRadioButton'],
    choice: ['JComboBox', 'JList'],
    check: ['JCheckBox', 'JRadioButton'],
    area: ['JTextArea'],
    table: ['JTable'],
    results: ['JTextField', 'JTextArea', 'JLabel', 'JTable', 'JComboBox', 'JList'],
  };
  const ops = Object.create(null);
  function op(id, label, type, args, make, field) {
    ops[id] = { label, type, args, make, field };
  }
  function literal(t, v) {
    assert(typeof v === 'string' && v.length <= 4096, '請填入初始值');
    if (t === 'String') return quote(v);
    if (t === 'boolean') {
      assert(['true', 'false'].includes(v), '請填 true 或 false');
      return v;
    }
    if (t === 'char') {
      assert(v.length === 1, '請填單一字元');
      return quote(v) + '.charAt(0)';
    }
    if (t === 'Ints') return 'new java.util.ArrayList<java.lang.Integer>()';
    if (t === 'Array') return 'new String[0]';
    if (t === 'Set' || t === 'List')
      return 'new java.util.' + (t === 'Set' ? 'LinkedHashSet' : 'ArrayList') + '<String>()';
    assert(
      (['double', 'BigDecimal'].includes(t) ? /^-?\d+(\.\d+)?$/ : /^-?\d+$/).test(v) && v.length <= 512,
      '請填有效的 ' + t
    );
    if (t.startsWith('Big')) return 'new ' + java(t) + '(' + quote(v) + ')';
    if (t === 'double') assert(Number.isFinite(Number(v)), '超過 double 範圍');
    else assert(BigInt.asIntN(t === 'int' ? 32 : 64, BigInt(v)) === BigInt(v), '超出 ' + t + ' 範圍');
    return (
      java(t === 'int' ? 'Integer' : t === 'long' ? 'Long' : 'Double').replace(/^/, 'java.lang.') +
      '.parse' +
      (t === 'int' ? 'Int' : t === 'long' ? 'Long' : 'Double') +
      '(' +
      quote(v) +
      ')'
    );
  }
  for (const t of types) {
    op('lit' + t, '常值／空集合 ' + t, t, [], (a, v) => literal(t, v), 'literal');
    op('var' + t, '變數 ' + t, t, [], (a, v) => v, 'variable');
    if (t !== 'String')
      op('str' + t, '轉文字 ' + t, 'String', [t], ([x]) =>
        t === 'Array' ? 'java.util.Arrays.toString(' + x + ')' : 'String.valueOf(' + x + ')'
      );
  }
  for (const t of numbers) {
    op('parse' + t, '解析 ' + t, t, ['String'], ([x]) =>
      t.startsWith('Big')
        ? 'new ' + java(t) + '(' + x + '.trim())'
        : 'java.lang.' +
          { int: 'Integer.parseInt', long: 'Long.parseLong', double: 'Double.parseDouble' }[t] +
          '(' +
          x +
          '.trim())'
    );
    for (const [fn, sym] of Object.entries({
      add: '+',
      subtract: '-',
      multiply: '*',
      divide: '/',
      remainder: '%',
    }))
      op(fn + t, t + ' ' + sym, t, [t, t], ([a, b]) =>
        t.startsWith('Big')
          ? a +
            '.' +
            fn +
            '(' +
            b +
            (t === 'BigDecimal' && fn === 'divide' ? ', java.math.MathContext.DECIMAL128' : '') +
            ')'
          : '(' + a + ' ' + sym + ' ' + b + ')'
      );
    for (const [fn, sym] of Object.entries({ lt: '<', gt: '>', eq: '==', le: '<=', ge: '>=' }))
      op(
        fn + t,
        t + ' ' + sym,
        'boolean',
        [t, t],
        ([a, b]) =>
          '(' +
          (t.startsWith('Big') ? a + '.compareTo(' + b + ') ' + sym + ' 0' : a + ' ' + sym + ' ' + b) +
          ')'
      );
  }
  op('text', '讀取文字 getText', 'String', [], (_, v) => v + '.getText()', 'text');
  op('selected', '已勾選 isSelected', 'boolean', [], (_, v) => v + '.isSelected()', 'check');
  op(
    'option',
    '所選文字',
    'String',
    [],
    (_, v, c) =>
      'java.util.Objects.toString(' +
      v +
      (c.type === 'JList' ? '.getSelectedValue()' : '.getSelectedItem()') +
      ', "")',
    'choice'
  );
  op('index', '選取索引', 'int', [], (_, v) => v + '.getSelectedIndex()', 'choice');
  op('key', '按鍵字元', 'char', [], () => '_event.getKeyChar()');
  function define(id, label, type, args, pattern) {
    op(id, label, type, args.split(' ').filter(Boolean), (a) => pattern.replace(/@(\d)/g, (_, i) => a[i]));
  }
  for (const row of [
    ['join', '連接', 'String', 'String String', '(@0 + @1)'],
    ['trim', '去空白', 'String', 'String', '@0.trim()'],
    ['len', '文字長度', 'int', 'String', '@0.length()'],
    ['substr', '取子字串', 'String', 'String int int', '@0.substring(@1, @2)'],
    ['replace', '取代', 'String', 'String String String', '@0.replace(@1, @2)'],
    ['regex', '正規表示式取代', 'String', 'String String String', '@0.replaceAll(@1, @2)'],
    ['match', '正規表示式符合', 'boolean', 'String String', '@0.matches(@1)'],
    ['split', '分欄 regex', 'Array', 'String String', '@0.split(@1, -1)'],
    ['charAt', '字元', 'char', 'String int', '@0.charAt(@1)'],
    ['eq', '文字相等', 'boolean', 'String String', '@0.equals(@1)'],
    ['has', '包含', 'boolean', 'String String', '@0.contains(@1)'],
    ['and', '且', 'boolean', 'boolean boolean', '(@0 && @1)'],
    ['or', '或', 'boolean', 'boolean boolean', '(@0 || @1)'],
    ['not', '非', 'boolean', 'boolean', '(!@0)'],
    ['pick', '條件選擇', 'String', 'boolean String String', '(@0 ? @1 : @2)'],
    ['random', '亂數 [0,上限)', 'int', 'int', 'java.util.concurrent.ThreadLocalRandom.current().nextInt(@0)'],
    ['round', '四捨五入', 'long', 'double', 'java.lang.Math.round(@0)'],
    ['pow', '次方', 'double', 'double double', 'java.lang.Math.pow(@0, @1)'],
    ['sqrt', '平方根', 'double', 'double', 'java.lang.Math.sqrt(@0)'],
    [
      'format',
      'DecimalFormat',
      'String',
      'String double',
      'new java.text.DecimalFormat(@0, java.text.DecimalFormatSymbols.getInstance(java.util.Locale.ROOT)).format(@1)',
    ],
    ['scale', '小數位數', 'BigDecimal', 'BigDecimal int', '@0.setScale(@1, java.math.RoundingMode.HALF_UP)'],
    ['arrayAt', '陣列索引', 'String', 'Array int', '(@0)[@1]'],
    ['at', '清單索引', 'String', 'List int', '@0.get(@1)'],
    ['list', '陣列轉清單', 'List', 'Array', 'new java.util.ArrayList<String>(java.util.Arrays.asList(@0))'],
    ['unique', '去重', 'Set', 'List', 'new java.util.LinkedHashSet<String>(@0)'],
    ['entries', '集合轉清單', 'List', 'Set', 'new java.util.ArrayList<String>(@0)'],
    ['size', '清單長度', 'int', 'List', '@0.size()'],
    ['lines', '合併清單', 'String', 'String List', 'String.join(@0, @1)'],
  ])
    define(...row);
  function file(v, db = false) {
    assert(
      typeof v === 'string' &&
        /^[\p{L}\p{N}_ -][\p{L}\p{N}_ .-]{0,95}$/u.test(v) &&
        !v.startsWith(' ') &&
        !/^(con|prn|aux|nul|com\d|lpt\d)[. ]/i.test(v) &&
        (db ? /\.(accdb|mdb)$/i : /\.(txt|csv)$/i).test(v),
      '限相對檔名 ' + (db ? '*.accdb / *.mdb' : '*.txt / *.csv')
    );
    return quote(v);
  }
  op(
    'load',
    'UTF-8 逐行讀取',
    'List',
    [],
    (_, v) =>
      'java.nio.file.Files.readAllLines(java.nio.file.Paths.get(' +
      file(v) +
      '), java.nio.charset.StandardCharsets.UTF_8)',
    'file'
  );
  define('numAt', '整數清單索引', 'int', 'Ints int', '@0.get(@1)');
  define('numSize', '整數清單長度', 'int', 'Ints', '@0.size()');
  define('arraySize', '陣列長度', 'int', 'Array', '@0.length');
  define('digit', '數字字元', 'boolean', 'char', 'java.lang.Character.isDigit(@0)');
  define('toDouble', 'int 轉 double', 'double', 'int', '((double) @0)');
  define('toInt', 'double 轉 int', 'int', 'double', '((int) @0)');
  define('doubleAbs', '絕對值', 'double', 'double', 'java.lang.Math.abs(@0)');
  define('eqBool', '布林相同', 'boolean', 'boolean boolean', '(@0 == @1)');
  define('eqChar', '字元相同', 'boolean', 'char char', '(@0 == @1)');
  define('parseBool', '解析布林', 'boolean', 'String', 'java.lang.Boolean.parseBoolean(@0)');
  const statements = {
    replaceOptions: ['介面', '重建選項模型', 'choice', 'List'],
    chooseIndex: ['介面', '選擇索引', 'choice', 'int'],
    clearChoice: ['介面', '取消選取', 'choice', ''],
    clearText: ['介面', '清空文字', 'text', ''],
    caret: ['介面', '移動游標至結尾', 'area', ''],
    color: ['介面', '文字顏色', 'any hex', ''],
    bg: ['介面', '背景顏色', 'any hex', ''],
    focus: ['介面', '取得焦點', 'any', ''],
    consume: ['介面', '消耗鍵盤事件', '', ''],
    pushInt: ['集合', '加入整數', 'ints', 'int'],
    sortInts: ['集合', '整數排序', 'ints', ''],
    let: ['變數', '宣告', 'name type', 'value'],
    assign: ['變數', '賦值', 'variable', 'value'],
    output: ['介面', '設定文字', 'text', 'String'],
    append: ['介面', '附加文字', 'area', 'String'],
    enable: ['介面', '啟用', 'any', 'boolean'],
    select: ['介面', '設定勾選', 'check', 'boolean'],
    row: ['介面', '表格新增列', 'table', 'Array'],
    clearRows: ['介面', '清空表格', 'table', ''],
    switchText: ['流程', 'switch 文字分支', 'match', 'String', 'else'],
    branch: ['流程', '如果／否則', '', 'boolean', 'else'],
    count: ['流程', '計次迴圈', 'name', 'int', 'body'],
    loop: ['流程', '當條件成立', '', 'boolean', 'body'],
    eachLine: ['流程', '逐筆清單', 'name', 'List', 'body'],
    stop: ['流程', '離開迴圈', '', ''],
    skip: ['流程', '下一輪', '', ''],
    push: ['集合', '加入清單', 'list', 'String'],
    sort: ['集合', '排序', 'list', ''],
    shuffle: ['集合', '洗牌', 'list', ''],
    pop: ['集合', '移除指定索引', 'list', 'int'],
    write: ['檔案', '寫入 UTF-8', 'file', 'String'],
    appendFile: ['檔案', '追加 UTF-8', 'file', 'String'],
    named: ['資料庫', '執行命名查詢', '', '', 'body'],
    query: ['資料庫', '執行查詢', 'results', 'String'],
  };
  const defaults = {
    int: '0',
    double: '0',
    long: '0',
    boolean: 'false',
    BigDecimal: '0',
    BigInteger: '0',
    char: 'a',
  };
  const blank = (t) => ({ op: 'lit' + t, value: defaults[t] || '', args: [] });
  function expr(e, t, ctx, depth = 0) {
    assert(depth < 12 && ++ctx.nodes <= 512, '運算式過深或超過 512 節點');
    schema(e, ['op', 'value', 'args']);
    if (ctx.pure) assert(!['load', 'random'].includes(e.op), '自訂方法不支援檔案或亂數');
    const o = (ctx.catalog || ops)[e.op];
    assert(
      typeof e.op === 'string' &&
        o &&
        o.type === t &&
        Array.isArray(e.args) &&
        e.args.length === o.args.length,
      '請選擇 ' + t + ' 運算式'
    );
    let v = e.value,
      c;
    assert(typeof v === 'string', '請選擇參數');
    if (o.field === 'variable') {
      assert(ctx.scope.get(v) === t, '請選取已宣告的 ' + t + ' 變數');
      v = ctx.resolve(v);
    } else if (controls[o.field]) c = ctx.ref(v, o.field);
    else if (e.op === 'key') assert(['keyReleased', 'keyTyped'].includes(ctx.event), '請選按鍵事件');
    else if (!o.field) assert(v === '', '運算式參數錯誤');
    return o.make(
      o.args.map((type, i) => expr(e.args[i], type, ctx, depth + 1)),
      v,
      c
    );
  }
  function statement(b, ctx) {
    if (b.op === 'named') {
      ctx.catalog = operations(ctx.design);
      return runQuery(b, ctx);
    }
    const [, label, params, arg, nest] = statements[b.op],
      fields = params ? params.split(' ') : [];
    schema(b, [
      'op',
      ...fields,
      ...(arg ? ['expr'] : []),
      ...(nest ? ['body'] : []),
      ...(nest === 'else' ? ['otherwise'] : []),
      ...(b.op === 'switchText' && Object.hasOwn(b, 'cases') ? ['cases'] : []),
    ]);
    const { scope, write, resolve, declare, child } = ctx;
    let t = arg;
    for (const k of fields) {
      const v = b[k];
      if (k === 'type') {
        assert(types.includes(v), '請選擇型別');
        t = v;
      } else if (k === 'variable' || k === 'list') {
        t = k === 'list' ? arg : scope.get(v);
        assert(scope.has(v) && (k !== 'list' || scope.get(v) === 'List'), '請選擇有效變數');
      } else if (k === 'file') file(v);
      else if (k === 'match') quote(v);
      else if (k === 'ints') assert(scope.get(v) === 'Ints', '請選擇整數清單');
      else if (k !== 'name' && k !== 'hex') ctx.ref(v, k);
    }
    ctx.catalog = operations(ctx.design);
    const a = arg ? expr(b.expr, t, ctx) : '';
    const x = resolve(b.variable),
      l = resolve(b.list);
    ctx.note(label);
    switch (b.op) {
      case 'let':
        declare(b.name, t, scope);
        return write(java(t) + ' ' + b.name + ' = ' + a + ';');
      case 'assign':
        return write(x + ' = ' + a + ';');
      case 'output':
        if (['JLabel', 'JButton', 'JRadioButton', 'JCheckBox'].includes(ctx.ref(b.text, 'text').type))
          write(b.text + '.putClientProperty("html.disable", java.lang.Boolean.TRUE);');
        return write(b.text + '.setText(' + a + ');');
      case 'append':
        return write(b.area + '.append(' + a + ');');
      case 'enable':
        return write(b.any + '.setEnabled(' + a + ');');
      case 'select':
        return write(b.check + '.setSelected(' + a + ');');
      case 'row':
      case 'clearRows':
        return write(
          '((javax.swing.table.DefaultTableModel) ' +
            b.table +
            '.getModel()).' +
            (b.op === 'row' ? 'addRow(' + a + ')' : 'setRowCount(0)') +
            ';'
        );
      case 'replaceOptions': {
        ctx.ref(b.choice, 'choice');
        return write(
          b.choice +
            '.setModel(new javax.swing.' +
            'DefaultComboBoxModel' +
            '<String>(' +
            a +
            '.toArray(new String[0])));'
        );
      }
      case 'chooseIndex':
        return write(b.choice + '.setSelectedIndex(' + a + ');');
      case 'clearChoice':
        return write(
          b.choice +
            (ctx.ref(b.choice, 'choice').type === 'JList' ? '.clearSelection();' : '.setSelectedIndex(-1);')
        );
      case 'clearText':
        return write(b.text + '.setText("");');
      case 'caret':
        return write(b.area + '.setCaretPosition(' + b.area + '.getDocument().getLength());');
      case 'color':
      case 'bg':
        assert(typeof b.hex === 'string' && /^#[0-9a-fA-F]{6}$/.test(b.hex), '色彩請填 #RRGGBB');
        if (b.op === 'bg') write(b.any + '.setOpaque(true);');
        return write(
          b.any +
            (b.op === 'bg' ? '.setBackground' : '.setForeground') +
            '(new java.awt.Color(0x' +
            b.hex.slice(1) +
            '));'
        );
      case 'pushInt':
        return write(resolve(b.ints) + '.add(' + a + ');');
      case 'sortInts':
        return write('java.util.Collections.sort(' + resolve(b.ints) + ');');
      case 'focus':
        return write(b.any + '.requestFocusInWindow();');
      case 'consume':
        assert(['keyTyped', 'keyReleased'].includes(ctx.event), '限鍵盤事件');
        return write('_event.consume();');

      case 'switchText':
        write('switch (' + a + ') {');
        write('case ' + quote(b.match) + ': {');
        child(b.body);
        write('    break;');
        write('}');
        if (b.cases !== undefined) {
          assert(Array.isArray(b.cases) && b.cases.length <= 24, '最多 24 個附加 case');
          const labels = new Set([b.match]);
          b.cases.forEach((item, i) => {
            schema(item, ['match', 'body']);
            assert(!labels.has(item.match), 'case 值重複');
            labels.add(item.match);
            write('case ' + quote(item.match) + ': {');
            child(item.body, null, 'c' + (i + 1));
            write('    break;');
            write('}');
          });
        }
        write('default: {');
        assert(Array.isArray(b.otherwise), '缺少 default 區塊');
        if (b.otherwise.length) child(b.otherwise, null, true);
        write('}');
        write('}');
        return;
      case 'branch':
        write('if (' + a + ') {');
        child(b.body);
        assert(Array.isArray(b.otherwise), '缺少否則區塊');
        if (b.otherwise.length) {
          write('} else {');
          child(b.otherwise, null, true);
        }
        return write('}');
      case 'count':
      case 'eachLine':
      case 'loop': {
        const inner = new Map(scope),
          n = b.name;
        if (b.op !== 'loop') declare(n, b.op === 'count' ? 'int' : 'String', inner);
        write(
          b.op === 'count'
            ? 'for (int ' +
                n +
                ' = 0, _limit_' +
                n +
                ' = ' +
                a +
                '; ' +
                n +
                ' < _limit_' +
                n +
                '; ' +
                n +
                '++) {'
            : b.op === 'loop'
              ? 'while (java.lang.Boolean.TRUE.equals(' + a + ')) {'
              : 'for (String ' + n + ' : ' + a + ') {'
        );
        child(b.body, inner);
        return write('}');
      }
      case 'stop':
      case 'skip':
        assert(!ctx.insideSwitch && ctx.inLoop && ctx.last, '請放在迴圈內的區塊末尾');
        return write(b.op === 'stop' ? 'break;' : 'continue;');
      case 'push':
        return write(l + '.add(' + a + ');');
      case 'pop':
        return write(l + '.remove(' + a + ');');
      case 'sort':
      case 'shuffle':
        return write('java.util.Collections.' + b.op + '(' + l + ');');
      case 'write':
      case 'appendFile':
        return write(
          'java.nio.file.Files.write(java.nio.file.Paths.get(' +
            file(b.file) +
            '), ' +
            a +
            '.getBytes(java.nio.charset.StandardCharsets.UTF_8), java.nio.file.StandardOpenOption.CREATE, java.nio.file.StandardOpenOption.' +
            (b.op === 'write' ? 'TRUNCATE_EXISTING' : 'APPEND') +
            ');'
        );
      case 'query':
        assert(ctx.design.database, '請於「專案」設定 UI + Access');
        if (ctx.design.database.mode !== 'both') {
          ctx.note('目前停用查詢，切換至 both 後啟用');
          return;
        }
        return write('_query(' + a + ', ' + b.results + ');');
    }
  }

  const bindTypes = {
    String: 'setString',
    int: 'setInt',
    long: 'setLong',
    double: 'setDouble',
    boolean: 'setBoolean',
    BigDecimal: 'setBigDecimal',
  };
  function namedSql(q) {
    schema(q, ['id', 'table', 'columns', 'order', 'distinct', 'conditions', 'join']);
    const name = (v) => {
      assert(
        typeof v === 'string' && /^[\p{L}_][\p{L}\p{N}_ ]{0,63}$/u.test(v),
        '資料表和欄名限文字、數字、空格、底線'
      );
      return '[' + v + ']';
    };
    assert(
      typeof q.id === 'string' && /^[A-Za-z][A-Za-z0-9_]{0,39}$/.test(q.id),
      '查詢名稱限英文字母開頭的識別字'
    );
    assert(
      typeof q.columns === 'string' &&
        typeof q.order === 'string' &&
        typeof q.distinct === 'boolean' &&
        Array.isArray(q.conditions) &&
        q.conditions.length <= 12,
      '每個查詢最多 12 個條件'
    );
    let from = name(q.table);
    if (q.join !== null) {
      schema(q.join, ['table', 'left', 'right']);
      assert(q.join.table !== q.table, '請選擇不同的關聯表');
      from +=
        ' INNER JOIN ' +
        name(q.join.table) +
        ' ON ' +
        name(q.table) +
        '.' +
        name(q.join.left) +
        ' = ' +
        name(q.join.table) +
        '.' +
        name(q.join.right);
    }
    function field(raw) {
      assert(typeof raw === 'string', '欄位必須是文字');
      const parts = raw.trim().split('.');
      assert(
        parts.length === 1 || (parts.length === 2 && [q.table, q.join?.table].includes(parts[0])),
        '請使用欄名或 表名.欄名'
      );
      return parts.map(name).join('.');
    }
    const cols = q.columns.split(',').map(field);
    assert(cols.length <= 64, '最多 64 欄');
    let condition = '';
    for (const c of q.conditions) {
      schema(c, ['column', 'operator', 'logic', 'type']);
      assert(
        ['AND', 'OR'].includes(c.logic) &&
          ['=', '<>', 'LIKE', '>', '<', '>=', '<='].includes(c.operator) &&
          typeof c.type === 'string' &&
          Object.hasOwn(bindTypes, c.type),
        '不支援此條件'
      );
      assert(c.operator !== 'LIKE' || c.type === 'String', 'LIKE 限 String 參數');
      const term = field(c.column) + ' ' + c.operator + ' ?';
      condition = condition ? '(' + condition + ' ' + c.logic + ' ' + term + ')' : term;
    }
    return (
      'SELECT ' +
      (q.distinct ? 'DISTINCT ' : '') +
      cols.join(', ') +
      ' FROM ' +
      from +
      (condition ? ' WHERE ' + condition : '') +
      (q.order ? ' ORDER BY ' + field(q.order) : '')
    );
  }
  function queries(db) {
    const list = db.queries === undefined ? [] : db.queries;
    assert(Array.isArray(list) && list.length <= 16, '最多 16 個命名查詢');
    const ids = new Set();
    for (const q of list) {
      namedSql(q);
      assert(!ids.has(q.id), '查詢名稱不可重複');
      ids.add(q.id);
    }
    return list;
  }
  function namedCode(db) {
    const list = queries(db);
    if (!list.length) return '';
    const src = [];
    for (const q of list) {
      const args = q.conditions.map((c, i) => java(c.type) + ' _p' + i);
      src.push(
        '    private static java.util.List<Object[]> _query_' +
          q.id +
          '(' +
          args.join(', ') +
          ') throws java.sql.SQLException {',
        '        String _file = new java.io.File(' + file(db.file, true) + ').getAbsolutePath();',
        '        if (_file.contains(";")) throw new java.sql.SQLException("路徑含分號");',
        '        java.util.List<Object[]> _data = new java.util.ArrayList<>();',
        '        try (java.sql.Connection _db = java.sql.DriverManager.getConnection("jdbc:ucanaccess://" + _file + ";jackcessOpener=" + _Opener.class.getName() + ";immediatelyReleaseResources=true")) {',
        '            _db.setReadOnly(true);',
        '            try (java.sql.PreparedStatement _q = _db.prepareStatement(' +
          quote(namedSql(q)) +
          ')) {',
        ...q.conditions.map(
          (c, i) => '                _q.' + bindTypes[c.type] + '(' + (i + 1) + ', _p' + i + ');'
        ),
        '                try (java.sql.ResultSet _rs = _q.executeQuery()) {',
        '                    while (_rs.next()) {',
        '                        Object[] _row = new Object[' + q.columns.split(',').length + '];',
        '                        for (int _i=0; _i<_row.length; _i++) _row[_i]=_rs.getObject(_i+1);',
        '                        _data.add(_row);',
        '                    }',
        '                }',
        '            }',
        '        }',
        '        return _data;',
        '    }'
      );
    }
    return src.join('\n');
  }
  function commandLine(db) {
    const list = queries(db);
    const lines = [];
    if (list.length) {
      lines.push('        if (args.length>0 && args[0].startsWith("@")) {', '            switch (args[0]) {');
      for (const q of list) {
        const args = q.conditions.map((c, i) => {
          const v = 'args[' + (i + 1) + ']';
          return c.type === 'String'
            ? v
            : c.type === 'BigDecimal'
              ? 'new java.math.BigDecimal(' + v + ')'
              : 'java.lang.' +
                {
                  int: 'Integer.parseInt',
                  long: 'Long.parseLong',
                  double: 'Double.parseDouble',
                  boolean: 'Boolean.parseBoolean',
                }[c.type] +
                '(' +
                v +
                ')';
        });
        lines.push(
          '                case "@' + q.id + '":',
          '                    if (args.length!=' +
            (args.length + 1) +
            ') throw new IllegalArgumentException("參數數量錯誤");',
          '                    for (Object[] _row : _query_' +
            q.id +
            '(' +
            args.join(', ') +
            ')) java.lang.System.out.println(java.util.Arrays.toString(_row));',
          '                    return;'
        );
      }
      lines.push(
        '                default: throw new IllegalArgumentException("未知查詢");',
        '            }',
        '        }'
      );
    }
    lines.push('        _query(args.length == 0 ? "" : args[0]);');
    return lines.join('\n');
  }
  function runQuery(b, ctx) {
    schema(b, ['op', 'queryId', 'args', 'targets', 'name', 'body']);
    const q = ctx.design.database?.queries?.find((x) => x.id === b.queryId);
    assert(q, '請選有效命名查詢');
    assert(Array.isArray(b.args) && q.conditions.length === b.args.length, '查詢參數有異動，請重新選擇查詢');
    const args = b.args.map((e, i) => expr(e, q.conditions[i].type, ctx));
    const cols = q.columns.split(',').map((x) => x.trim());
    const { write, ref } = ctx;
    assert(
      Array.isArray(b.targets) &&
        b.targets.length <= 32 &&
        Array.isArray(b.body) &&
        (b.targets.length || b.body.length),
      '請增加結果目標或逐筆處理'
    );
    const seen = new Set(),
      enabled = ctx.design.database.mode === 'both';
    ctx.note(enabled ? '執行參數化查詢 ' + q.id + '，重建結果' : '查詢已停用');
    if (enabled) {
      write('{');
      write(
        '    java.util.List<Object[]> _data' + ctx.serial + ' = _query_' + q.id + '(' + args.join(', ') + ');'
      );
    }
    const data = '_data' + ctx.serial;
    for (const target of b.targets) {
      schema(target, ['name', 'column']);
      const n = target.name,
        i = target.column,
        c = ref(n, 'results');
      assert(
        Number.isInteger(i) && i >= 0 && i < cols.length && !seen.has(n),
        '請選擇有效欄位，不要重複綁定同一元件'
      );
      seen.add(n);
      if (!enabled) continue;
      const cell = 'java.util.Objects.toString(_record[' + i + '], "")';
      if (c.type === 'JTable')
        write(
          '    ' +
            n +
            '.setModel(new javax.swing.table.DefaultTableModel(' +
            data +
            '.toArray(new Object[0][]), new String[]{' +
            cols.map(quote).join(', ') +
            '}));'
        );
      else if (c.type === 'JLabel' || c.type === 'JTextField' || c.type === 'JTextArea') {
        if (c.type === 'JLabel')
          write('    ' + n + '.putClientProperty("html.disable", java.lang.Boolean.TRUE);');
        write(
          '    ' +
            n +
            '.setText(' +
            data +
            '.isEmpty() ? "" : java.util.Objects.toString(' +
            data +
            '.get(0)[' +
            i +
            '], ""));'
        );
      } else {
        write('    {');
        write(
          '        javax.swing.DefaultComboBoxModel<String> _model = new javax.swing.DefaultComboBoxModel<>();'
        );
        write('        for (Object[] _record : ' + data + ') _model.addElement(' + cell + ');');
        write('        ' + n + '.setModel(_model);');
        write('    }');
      }
    }
    const inner = new Map(ctx.scope);
    ctx.declare(b.name, 'Array', inner);
    if (b.body.length) {
      write(enabled ? '    for (Object[] _raw' + ctx.serial + ' : ' + data + ') {' : 'if (false) {');
      write('        String[] ' + b.name + ' = new String[' + cols.length + '];');
      if (enabled)
        write(
          '        for (int _i=0; _i<' +
            b.name +
            '.length; _i++) ' +
            b.name +
            '[_i]=java.util.Objects.toString(_raw' +
            ctx.serial +
            '[_i], "");'
        );
      ctx.child(b.body, inner);
      write('    }');
    }
    if (enabled) write('}');
  }

  function database(db) {
    schema(db, [
      'mode',
      'file',
      'table',
      'columns',
      'filter',
      'operator',
      'order',
      'distinct',
      ...(Object.hasOwn(db, 'queries') ? ['queries'] : []),
    ]);
    const name = (v) => {
      assert(
        typeof v === 'string' && /^[\p{L}_][\p{L}\p{N}_ ]{0,63}$/u.test(v),
        '資料表／欄名限中英文字、數字、空格與底線'
      );
      return '[' + v + ']';
    };
    const path = file(db.file, true);
    assert(
      ['ui', 'both', 'only'].includes(db.mode) &&
        typeof db.columns === 'string' &&
        typeof db.distinct === 'boolean' &&
        ['=', 'LIKE', '>', '<', '>=', '<='].includes(db.operator) &&
        typeof db.filter === 'string' &&
        typeof db.order === 'string',
      '請檢查 Access 設定'
    );
    const cols = db.columns.split(',').map((x) => name(x.trim()));
    assert(cols.length <= 64, '最多 64 欄');
    const sql =
      'SELECT ' +
      (db.distinct ? 'DISTINCT ' : '') +
      cols.join(', ') +
      ' FROM ' +
      name(db.table) +
      (db.filter ? ' WHERE ' + name(db.filter) + ' ' + db.operator + ' ?' : '') +
      (db.order ? ' ORDER BY ' + name(db.order) : '');
    const ui = db.mode === 'both';
    return [
      '    public static final class _Opener implements net.ucanaccess.jdbc.JackcessOpenerInterface {',
      '        public com.healthmarketscience.jackcess.Database open(java.io.File _file, String _password) throws java.io.IOException {',
      '            com.healthmarketscience.jackcess.Database _data = new com.healthmarketscience.jackcess.DatabaseBuilder(_file).setReadOnly(true).open();',
      '            _data.setLinkResolver((_source, _link) -> { throw new java.io.IOException("不支援連結表"); });',
      '            return _data;',
      '        }',
      '    }',
      namedCode(db),
      '    private static void _query(String _value' +
        (ui ? ', javax.swing.JComponent _target' : '') +
        ') throws java.sql.SQLException {',
      '        if (new java.io.File(' +
        path +
        ').getAbsolutePath().contains(";")) throw new java.sql.SQLException("請移除路徑中的分號");',
      '        try (java.sql.Connection _db = java.sql.DriverManager.getConnection("jdbc:ucanaccess://" + new java.io.File(' +
        path +
        ').getAbsolutePath() + ";jackcessOpener=" + _Opener.class.getName() + ";immediatelyReleaseResources=true")) {',
      '            _db.setReadOnly(true);',
      '            try (java.sql.PreparedStatement _q = _db.prepareStatement(' + quote(sql) + ')) {',
      ...(db.filter ? ['                _q.setString(1, _value);'] : []),
      '                try (java.sql.ResultSet _rs = _q.executeQuery()) {',
      '                    java.sql.ResultSetMetaData _meta = _rs.getMetaData();',
      '                    int _n = _meta.getColumnCount();',
      ...(ui
        ? [
            '                    javax.swing.table.DefaultTableModel _rows = new javax.swing.table.DefaultTableModel();',
            '                    for (int _i=1; _i<=_n; _i++) _rows.addColumn(_meta.getColumnLabel(_i));',
            '                    javax.swing.DefaultComboBoxModel<String> _items = new javax.swing.DefaultComboBoxModel<>();',
          ]
        : []),
      '                    while (_rs.next()) {',
      '                        Object[] _row = new Object[_n];',
      '                        for (int _i=0; _i<_n; _i++) _row[_i] = _rs.getObject(_i+1);',
      ...(ui
        ? [
            '                        _rows.addRow(_row);',
            '                        _items.addElement(java.util.Objects.toString(_row[0], ""));',
          ]
        : ['                        java.lang.System.out.println(java.util.Arrays.toString(_row));']),
      '                    }',
      ...(ui
        ? [
            '                    if (_target instanceof JTable) ((JTable)_target).setModel(_rows);',
            '                    if (_target instanceof JList) ((JList<String>)_target).setModel(_items);',
            '                    if (_target instanceof JComboBox) ((JComboBox<String>)_target).setModel(_items);',
            '                    if (_target instanceof javax.swing.text.JTextComponent) ((javax.swing.text.JTextComponent)_target).setText(_items.getSize()==0 ? "" : _items.getElementAt(0));',
            '                    if (_target instanceof JLabel) {',
            '                        _target.putClientProperty("html.disable", java.lang.Boolean.TRUE);',
            '                        ((JLabel)_target).setText(_items.getSize()==0 ? "" : _items.getElementAt(0));',
            '                    }',
          ]
        : []),
      '                }',
      '            }',
      '        }',
      '    }',
    ].join('\n');
  }
  function globals(d, identifier) {
    const used = new Set([d.className, ...d.components.map((c) => c.name)]);
    assert(Array.isArray(d.state || []) && (d.state || []).length <= 40, '狀態變數上限 40');
    return (d.state || []).map((s) => {
      schema(s, ['name', 'type', 'initial']);
      identifier(s.name);
      assert(!used.has(s.name) && types.includes(s.type), '狀態名稱重複或型別錯誤');
      used.add(s.name);
      return '        ' + java(s.type) + ' ' + s.name + ' = ' + literal(s.type, s.initial) + ';';
    });
  }
  function rename(b, from, to) {
    if (b.targets) for (const t of b.targets) if (t.name === from) t.name = to;
    for (const field of ['text', 'choice', 'check', 'area', 'table', 'results', 'any'])
      if (Object.hasOwn(statements, b.op) && b[field] === from) b[field] = to;
    function visit(e) {
      if (controls[ops[e.op]?.field] && e.value === from) e.value = to;
      e.args.forEach(visit);
    }
    if (b.expr) visit(b.expr);
    if (b.args) b.args.forEach(visit);
  }
  function operations(d) {
    const result = Object.assign(Object.create(null), ops);
    for (const m of d.methods || [])
      result['call:' + m.name] = {
        label: '自訂 · ' + m.name,
        type: m.type,
        args: m.params ? m.params.map((p) => p.type) : [m.input],
        make: (args) => '_fn_' + m.name + '(' + args.join(', ') + ')',
      };
    return result;
  }
  function methods(d, identifier) {
    if (d.methods === undefined) return [];
    const used = new Set();
    assert(Array.isArray(d.methods) && d.methods.length <= 24, '自訂方法上限 24');
    return d.methods.map((m) => {
      if (m.params !== undefined) {
        schema(m, ['name', 'params', 'locals', 'type', 'expr']);
        identifier(m.name);
        assert(
          !used.has(m.name) &&
            types.includes(m.type) &&
            Array.isArray(m.params) &&
            m.params.length > 0 &&
            m.params.length <= 8 &&
            Array.isArray(m.locals) &&
            m.locals.length <= 16,
          '方法名稱重複或超出 8 參數／16 步限制'
        );
        used.add(m.name);
        const scope = new Map(),
          ctx = {
            scope,
            resolve: (n) => n,
            pure: true,
            nodes: 0,
            ref() {
              throw Error('方法限參數與區域變數');
            },
          };
        function bind(p, local) {
          schema(p, local ? ['name', 'type', 'expr'] : ['name', 'type']);
          identifier(p.name);
          assert(!scope.has(p.name) && types.includes(p.type), '方法內名稱重複或型別錯誤');
          const init = local ? ' = ' + expr(p.expr, p.type, ctx) + ';' : '';
          scope.set(p.name, p.type);
          return java(p.type) + ' ' + p.name + init;
        }
        const args = m.params.map((p) => bind(p, false));
        const steps = m.locals.map((p) => '        ' + bind(p, true));
        return [
          '    private static ' + java(m.type) + ' _fn_' + m.name + '(' + args.join(', ') + ') {',
          ...steps,
          '        return ' + expr(m.expr, m.type, ctx) + ';',
          '    }',
        ].join('\n');
      }

      schema(m, ['name', 'param', 'input', 'type', 'expr']);
      identifier(m.name);
      identifier(m.param);
      assert(
        !used.has(m.name) && types.includes(m.input) && types.includes(m.type),
        '方法名稱重複或型別錯誤'
      );
      used.add(m.name);
      const code = expr(m.expr, m.type, {
        scope: new Map([[m.param, m.input]]),
        resolve: (n) => n,
        nodes: 0,
        pure: true,
        ref: () => {
          throw Error('方法只能引用傳入的參數，不可直接引用元件');
        },
      });
      return (
        '    private static ' +
        java(m.type) +
        ' _fn_' +
        m.name +
        '(' +
        java(m.input) +
        ' ' +
        m.param +
        ') {\n        return ' +
        code +
        ';\n    }'
      );
    });
  }
  function renameSymbol(d, before, after, method = false) {
    function visit(e) {
      if (method && e.op === 'call:' + before) e.op = 'call:' + after;
      if (!method && e.op === 'var' + ops[e.op]?.type && e.value === before) e.value = after;
      e.args.forEach(visit);
    }
    for (const c of d.components)
      for (const steps of Object.values(c.logic || {})) if (Array.isArray(steps)) walk(steps);
    function walk(steps) {
      for (const b of steps) {
        if (!method)
          for (const k of [
            'ints',
            'variable',
            'list',
            ...({ show: ['value'], each: ['text'], add: ['name', 'char'], range: ['char'] }[b.op] || []),
          ])
            if (b[k] === before) b[k] = after;
        if (b.expr) visit(b.expr);
        if (b.args) b.args.forEach(visit);
        if (b.body) walk(b.body);
        if (b.otherwise) walk(b.otherwise);
        if (b.cases) for (const c of b.cases) walk(c.body);
      }
    }
  }

  const api = {
    namedSql,
    bindTypes,
    commandLine,
    methods,
    operations,
    renameSymbol,
    ops,
    statements,
    types,
    controls,
    statement,
    globals,
    blank,
    rename,
    database,
  };
  if (typeof module !== 'undefined') module.exports = api;
  else root.SwingBlocks = api;
})(globalThis);
