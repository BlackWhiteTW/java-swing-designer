'use strict';
(function (root) {
  const combo = 'JComboBox',
    checks = ['JCheckBox', 'JRadioButton'],
    texts = ['JLabel', 'JTextField', 'JTextArea'];
  const events = {
    selected: 'Item · 只選取 SELECTED',
    deselected: 'Item · 只取消 DESELECTED',
    both: 'Item · 兩者',
    action: 'Action · 按下／Enter／確認',
    document: '文字改變（含貼上）',
    keyReleased: '按鍵放開',
    keyTyped: '鍵入字元（文字尚未更新）',
  };
  const kinds = {
    text: '顯示來源文字／選取值',
    index: '顯示選取索引',
    options: '替換下拉選項',
    table: '文字清單 → 表格',
    query: '命名查詢 → 多個元件',
    enabled: '設定啟用',
    visible: '設定顯示',
    clear: '清空內容或選取',
    group: '重設整組單選',
    java: '用 Java 編寫',
  };
  function triggers(t) {
    if (t === combo || checks.includes(t))
      return [t === combo ? 'selected' : 'both', t === combo ? 'both' : 'selected', 'deselected', 'action'];
    if (['JTextArea', 'JTextField'].includes(t))
      return ['document', ...(t === 'JTextField' ? ['action'] : []), 'keyReleased', 'keyTyped'];
    return t === 'JButton' ? ['action'] : [];
  }
  function accepts(kind, t) {
    switch (kind) {
      case 'index':
      case 'text':
        return texts.includes(t);
      case 'query':
        return [...texts, combo, 'JTable'].includes(t);
      case 'options':
        return t === combo;
      case 'table':
        return t === 'JTable';
      case 'clear':
        return [...texts, combo, 'JList', 'JTable'].includes(t);
      case 'group':
        return t === 'JRadioButton';
      default:
        return ['enabled', 'visible'].includes(kind);
    }
  }
  const readable = (t) => [...texts, ...checks, combo, 'JButton'].includes(t);
  function rename(d, from, to) {
    const swap = (x) => (x === from ? to : x);
    for (const l of d.links || []) {
      for (const s of l.sources) s.id = swap(s.id);
      l.targets = l.targets.map(swap);
      l.args = l.args.map(swap);
      l.value = swap(l.value);
    }
  }
  function validate(d, identifier) {
    if (d.links === undefined) return;
    const check = (ok, msg = '連動格式錯誤') => {
      if (!ok) throw Error(msg);
    };
    const by = (id) => d.components.find((c) => c.name === id)?.type;
    const only = (obj, keys) =>
      check(obj && typeof obj === 'object' && Object.keys(obj).every((k) => keys.includes(k)));
    const rules = d.links;
    check(Array.isArray(rules) && rules.length <= 64, '連動最多 64 組');
    const names = new Set();
    for (const r of rules) {
      only(r, ['name', 'sources', 'init', 'kind', 'targets', 'value', 'config', 'query', 'args', 'after']);
      identifier(r.name);
      check(!names.has(r.name), '連動名稱重複');
      names.add(r.name);
      check(
        typeof r.init === 'boolean' &&
          Object.hasOwn(kinds, r.kind) &&
          typeof r.kind === 'string' &&
          typeof r.config === 'string' &&
          r.config.length <= 4096 &&
          !/[\x00-\x09\x0b-\x1f]/.test(r.config),
        '請檢查操作與設定文字',
      );
      check(['after', 'query', 'value'].every((k) => typeof r[k] === 'string'));
      check(Array.isArray(r.sources) && r.sources.length > 0 && r.sources.length <= 32, '請指定來源事件');
      const seen = new Set();
      for (const s of r.sources) {
        only(s, ['id', 'event']);
        check(triggers(by(s.id)).includes(s.event), '找不到來源或事件不適用');
        check(!seen.has(s.id), '同一連動請勿重複登記來源');
        seen.add(s.id);
      }
      const k = r.kind;
      check(
        Array.isArray(r.targets) &&
          r.targets.length <= 32 &&
          new Set(r.targets).size === r.targets.length &&
          r.targets.every((t) => by(t) && accepts(k, by(t))) &&
          (k === 'java' ? r.targets.length === 0 : r.targets.length > 0),
        '請指定相容的目標，刪除元件前先移除相關連動',
      );
      if (['text', 'options', 'table'].includes(k)) check(readable(by(r.value)), '請選擇讀值元件');
      if (k === 'index') check(by(r.value) === combo, '索引需要下拉選單');
      if (['visible', 'enabled'].includes(k))
        check(
          ['true', 'false'].includes(r.config) || (r.config === 'checked' && checks.includes(by(r.value))),
          '請選擇勾選或單選元件',
        );
      if (k === 'options') {
        const lines = r.config.split('\n');
        check(
          lines.length <= 100 &&
            lines.every(
              (line) => line.trim() && line.includes('=') === lines[0].includes('=') && !/<html>/i.test(line),
            ),
          '每行一個固定選項，或每行使用 A=甲,乙 格式，最多 100 行',
        );
      }
      check(Array.isArray(r.args));
      if (k === 'query') {
        const q = d.database?.queries?.find((q) => q.id === r.query);
        check(d.database?.mode === 'both' && q, '先在專案選 both 並設定命名查詢');
        check(
          r.args.length === q.conditions.length && Array.from(r.args).every((a) => readable(by(a))),
          '請指定每個查詢參數',
        );
      }
    }
    for (const r of rules) {
      const visited = new Set(),
        locked = r.sources.filter((s) => s.event === 'document').map((s) => s.id);
      for (let p = r; p;) {
        check(!visited.has(p), '下一層連動不可循環');
        visited.add(p);
        if (!['enabled', 'visible'].includes(p.kind))
          check(!p.targets.some((t) => locked.includes(t)), '文字改變時不可回寫原文件');
        if (!p.after) break;
        p = rules.find((x) => x.name === p.after);
        check(p, '找不到下一層連動');
      }
    }
  }
  const type = (c) => c.type + ([combo, 'JList'].includes(c.type) ? '<String>' : '');
  function code(d, quote) {
    const rows = [],
      lines = (...a) => rows.push(...a);
    const by = (id) => d.components.find((c) => c.name === id).type;
    const read = (id) =>
      by(id) === combo ? 'java.util.Objects.toString(' + id + '.getSelectedItem(), "")' : id + '.getText()';
    const hasJava = d.links.some((r) => r.kind === 'java');
    lines('    public static final class _Links {', '        private boolean _busy;');
    if (hasJava)
      lines(
        '        private final ' +
          d.className +
          'Controller _controller = new ' +
          d.className +
          'Controller();',
      );
    for (const c of d.components) lines('        public final ' + type(c) + ' ' + c.name + ';');
    lines('        public _Links(' + d.components.map((c) => type(c) + ' ' + c.name).join(', ') + ') {');
    for (const c of d.components) lines('            this.' + c.name + ' = ' + c.name + ';');
    for (const r of d.links)
      for (const { id, event } of r.sources) {
        const call = 'refresh_' + r.name + '(_event);',
          pad = '            ';
        if (d.teachingComments !== false) lines(pad + '// ' + id + ' · ' + events[event] + ' → ' + r.name);
        if (event === 'action') lines(pad + id + '.addActionListener(_event -> { ' + call + ' });');
        else if (event === 'document')
          lines(
            pad + id + '.getDocument().addDocumentListener(new javax.swing.event.DocumentListener() {',
            ...['insertUpdate', 'removeUpdate', 'changedUpdate'].map(
              (m) =>
                pad + '    public void ' + m + '(javax.swing.event.DocumentEvent _event) { ' + call + ' }',
            ),
            pad + '});',
          );
        else if (event.startsWith('key'))
          lines(
            pad + id + '.addKeyListener(new java.awt.event.KeyAdapter() {',
            pad + '    @Override public void ' + event + '(java.awt.event.KeyEvent _event) { ' + call + ' }',
            pad + '});',
          );
        else {
          lines(pad + id + '.addItemListener(_event -> {');
          if (event !== 'both')
            lines(
              pad +
                '    if (_event.getStateChange() != java.awt.event.ItemEvent.' +
                event.toUpperCase() +
                ') return;',
            );
          if (by(id) === combo && event === 'selected')
            lines(
              pad +
                '    if (' +
                id +
                '.getSelectedIndex() < 0 || ' +
                id +
                '.getSelectedItem() == null) return;',
            );
          lines(pad + '    ' + call, pad + '});');
        }
      }
    for (const r of d.links) if (r.init) lines('            refresh_' + r.name + '(null);');
    lines('        }');
    for (const r of d.links) {
      const name = r.name,
        k = r.kind;
      if (d.teachingComments !== false)
        lines(
          '        // ' + name + ' · ' + kinds[k] + '。更新模型期間略過自動回呼，下一層由此方法明確呼叫。',
        );
      lines(
        '        public void refresh_' + name + '(Object _event) {',
        '            if (_busy) return;',
        '            _busy = true;',
        '            try {',
        '                _apply_' + name + '(_event);',
        '            } catch (Exception _error) {',
        '                _error.printStackTrace();',
        '                if (!java.awt.GraphicsEnvironment.isHeadless()) javax.swing.JOptionPane.showMessageDialog(null, _error.toString());',
        '            } finally { _busy = false; }',
        '        }',
        '        private void _apply_' + name + '(Object _event) throws Exception {',
      );
      const emit = (...a) => a.forEach((s) => lines('            ' + s));
      if (k === 'java') emit('_controller.handle(' + quote(name) + ', this, _event);');
      if (k === 'options') {
        const groups = r.config.split('\n'),
          items = (a) => 'new String[]{' + a.map(quote).join(', ') + '}';
        if (groups[0].includes('=')) {
          emit('String _key = ' + read(r.value) + ';', 'String[] _options = new String[0];');
          for (const line of groups) {
            const i = line.indexOf('='),
              v = line.slice(i + 1);
            emit(
              'if (' +
                quote(line.slice(0, i)) +
                '.equals(_key)) _options = ' +
                items(v ? v.split(',') : []) +
                ';',
            );
          }
        } else emit('String[] _options = ' + items(groups) + ';');
      }
      if (k === 'query') {
        const q = d.database.queries.find((q) => q.id === r.query);
        const args = q.conditions.map(({ type }, i) => {
          const s = read(r.args[i]);
          if (type === 'String') return s;
          if (type === 'BigDecimal') return 'new java.math.BigDecimal(' + s + '.trim())';
          return (
            'java.lang.' +
            { int: 'Integer', long: 'Long', double: 'Double', boolean: 'Boolean' }[type] +
            '.valueOf(' +
            s +
            '.trim())'
          );
        });
        emit('java.util.List<Object[]> _rows = _query_' + q.id + '(' + args.join(', ') + ');');
      }
      for (const t of r.targets) {
        const ct = by(t);
        emit('{');
        if (ct === 'JLabel' && ['text', 'query'].includes(k))
          emit(t + '.putClientProperty("html.disable", Boolean.TRUE);');
        if (k === 'text') emit(t + '.setText(' + read(r.value) + ');');
        if (k === 'index')
          emit(
            t +
              '.setText(' +
              r.value +
              '.getSelectedIndex() < 0 ? "" : java.lang.String.valueOf(' +
              r.value +
              '.getSelectedIndex()));',
          );
        if (k === 'group')
          emit('((javax.swing.DefaultButtonModel) ' + t + '.getModel()).getGroup().clearSelection();');
        if (k === 'clear')
          emit(
            t +
              ({
                JTable:
                  '.setModel(new javax.swing.table.DefaultTableModel(new Object[]{' +
                  d.components
                    .find((c) => c.name === t)
                    .items?.map(quote)
                    .join(', ') +
                  '}, 0));',
                JComboBox: '.setSelectedIndex(-1);',
                JList: '.clearSelection();',
              }[ct] || '.setText("");'),
          );
        if (k === 'options') emit(t + '.setModel(new DefaultComboBoxModel<>(_options));');
        if (k === 'enabled' || k === 'visible')
          emit(
            t +
              '.' +
              (k === 'enabled' ? 'setEnabled' : 'setVisible') +
              '(' +
              (r.config === 'checked' ? r.value + '.isSelected()' : r.config) +
              ');',
          );
        if (k === 'visible' && ['JList', 'JTable', 'JTextArea'].includes(ct))
          emit(
            'java.awt.Container _scroll = SwingUtilities.getAncestorOfClass(JScrollPane.class, ' + t + ');',
            'if (_scroll != null) _scroll.setVisible(' + t + '.isVisible());',
          );
        if (k === 'table' || (k === 'query' && ct === 'JTable')) {
          const cols =
            k === 'query'
              ? d.database.queries.find((q) => q.id === r.query).columns.split(',')
              : d.components.find((c) => c.name === t).items;
          emit(
            'javax.swing.table.DefaultTableModel _model = new javax.swing.table.DefaultTableModel(new Object[]{' +
              cols.map(quote).join(', ') +
              '}, 0);',
            k === 'query'
              ? 'for (Object[] _row : _rows) _model.addRow(_row);'
              : 'for (String _line : ' +
                  read(r.value) +
                  '.split("\\\\R")) if (!_line.isEmpty()) _model.addRow(_line.split(",", -1));',
            t + '.setModel(_model);',
          );
        } else if (k === 'query') {
          if (ct === combo)
            emit(
              'DefaultComboBoxModel<String> _model = new DefaultComboBoxModel<>();',
              'for (Object[] _row : _rows) _model.addElement(java.util.Objects.toString(_row[0], ""));',
              t + '.setModel(_model);',
            );
          else if (ct === 'JTextArea')
            emit(
              t + '.setText("");',
              'for (Object[] _row : _rows) ' +
                t +
                '.append(java.util.Objects.toString(_row[0], "") + "\\n");',
            );
          else emit(t + '.setText(_rows.isEmpty() ? "" : java.util.Objects.toString(_rows.get(0)[0], ""));');
        }
        emit('}');
      }
      if (r.after) emit('_apply_' + r.after + '(null);');
      lines('        }');
    }
    lines('    }');
    return rows.join('\n');
  }
  const api = { events, kinds, triggers, accepts, readable, rename, validate, code };
  if (typeof module !== 'undefined') module.exports = api;
  else root.SwingLinks = api;
})(globalThis);
