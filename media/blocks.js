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
  const types = [...strings, ...numbers, 'Array', 'List', 'Set'];
  const java = (t) =>
    ({
      BigInteger: 'java.math.BigInteger',
      BigDecimal: 'java.math.BigDecimal',
      List: 'java.util.List<String>',
      Set: 'java.util.Set<String>',
      Array: 'String[]',
    })[t] || t;
  const controls = {
    text: ['JTextArea', 'JTextField', 'JLabel', 'JButton', 'JCheckBox', 'JRadioButton'],
    choice: ['JComboBox', 'JList'],
    check: ['JCheckBox', 'JRadioButton'],
    area: ['JTextArea'],
    table: ['JTable'],
    results: ['JLabel', 'JTable', 'JComboBox', 'JList'],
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
  const statements = {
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
    const [, label, params, arg, nest] = statements[b.op],
      fields = params ? params.split(' ') : [];
    schema(b, [
      'op',
      ...fields,
      ...(arg ? ['expr'] : []),
      ...(nest ? ['body'] : []),
      ...(nest === 'else' ? ['otherwise'] : []),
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
      else if (k !== 'name') ctx.ref(v, k);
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
      case 'switchText':
        write('switch (' + a + ') {');
        write('case ' + quote(b.match) + ': {');
        child(b.body);
        write('    break;');
        write('}');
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

  function database(db) {
    schema(db, ['mode', 'file', 'table', 'columns', 'filter', 'operator', 'order', 'distinct']);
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
    for (const field of ['text', 'choice', 'check', 'area', 'table', 'results', 'any'])
      if (Object.hasOwn(statements, b.op) && b[field] === from) b[field] = to;
    function visit(e) {
      if (controls[ops[e.op]?.field] && e.value === from) e.value = to;
      e.args.forEach(visit);
    }
    if (b.expr) visit(b.expr);
  }
  function operations(d) {
    const result = Object.assign(Object.create(null), ops);
    for (const m of d.methods || [])
      result['call:' + m.name] = {
        label: '自訂 · ' + m.name,
        type: m.type,
        args: [m.input],
        make: ([a]) => '_fn_' + m.name + '(' + a + ')',
      };
    return result;
  }
  function methods(d, identifier) {
    if (d.methods === undefined) return [];
    const used = new Set();
    assert(Array.isArray(d.methods) && d.methods.length <= 24, '自訂方法上限 24');
    return d.methods.map((m) => {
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
            'variable',
            'list',
            ...({ show: ['value'], each: ['text'], add: ['name', 'char'], range: ['char'] }[b.op] || []),
          ])
            if (b[k] === before) b[k] = after;
        if (b.expr) visit(b.expr);
        if (b.body) walk(b.body);
        if (b.otherwise) walk(b.otherwise);
      }
    }
  }

  const api = {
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
