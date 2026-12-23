'use strict';
function projectSettings(d, apply) {
  const draft = structuredClone(d);
  const states = (draft.state ??= []);
  const db = draft.database || {
    mode: 'ui',
    file: 'sample.accdb',
    table: 'Items',
    columns: 'Name',
    filter: '',
    operator: '=',
    order: '',
    distinct: false,
  };
  const panel = node('dialog', document.body);
  panel.id = 'settings';
  panel.onkeydown = (e) => e.stopPropagation();
  panel.onclose = () => panel.remove();
  function input(parent, obj, key, label, list) {
    const box = node('label', parent, label),
      el = node(list ? 'select' : 'input', box);
    if (list) for (const opt of list) node('option', el, opt).value = opt;
    if (typeof obj[key] === 'boolean') {
      el.type = 'checkbox';
      el.checked = obj[key];
    } else el.value = obj[key];
    el.dataset.key = key;
    el.onchange = () => {
      if (key === 'name' && obj.name && el.value)
        SwingBlocks.renameSymbol(draft, obj.name, el.value, !!obj.param || !!obj.params);
      obj[key] = el.type === 'checkbox' ? el.checked : el.value;
      update();
    };
    return el;
  }
  node('h2', panel, '專案模式 · ui 介面／both 介面與資料庫／only 獨立查詢');
  input(panel, db, 'mode', '產生 Java 時使用', ['ui', 'both', 'only']);
  const config = node('section', panel);
  node(
    'p',
    config,
    '僅 SELECT。請使用測試副本與相對檔名。新增命名查詢後，從「連動／用 Java 編寫」選「命名查詢」，或在事件中加入「執行命名查詢」並設定參數和結果目標。獨立程式可用 @查詢名 加上各參數。'
  );
  for (const [k, title] of Object.entries({
    file: '檔名',
    table: '資料表',
    columns: '欄名（逗號分隔）',
    filter: '條件欄（留空表示全部）',
    operator: '運算子',
    order: '遞增排序欄（選填）',
    distinct: '去重 DISTINCT',
  }))
    input(config, db, k, title, k === 'operator' ? ['=', 'LIKE', '>', '<', '>=', '<='] : null);
  const browse = node('button', config, '讀取測試副本的表格與欄位');
  const catalog = node('div', config);
  browse.onclick = () => {
    if (!/\.(accdb|mdb)$/i.test(db.file)) {
      msg.textContent = '請先輸入副檔名';
      return;
    }
    catalog.textContent = '請選擇 JDK、驅動與獨立測試副本。資料不會寫入設計。';
    host.postMessage({ kind: 'schema', format: db.file.toLowerCase().endsWith('.mdb') ? 'mdb' : 'accdb' });
  };
  panel.showSchema = (data) => {
    catalog.replaceChildren();
    if (!data) {
      catalog.textContent = '未讀取結構，請確認檔案與工作輸出。';
      return;
    }
    const tables = new Map();
    for (const line of data.trim().split('\n')) {
      const [name, col, type] = line.split('\t');
      if (!name || !col) continue;
      if (!tables.has(name)) tables.set(name, []);
      tables.get(name).push({ col, type });
    }
    node('p', catalog, '選取資料表後，勾選要顯示的欄位。');
    for (const [name, cols] of tables) {
      const list = node('details', catalog);
      node('summary', list, name);
      node('button', list, '使用 ' + name).onclick = () => {
        const selected = [...list.querySelectorAll('input:checked')].map((x) => x.value);
        db.table = name;
        db.columns = selected.length ? selected.join(',') : cols.map((x) => x.col).join(',');
        db.filter = db.order = '';
        for (const k of ['table', 'columns', 'filter', 'order'])
          config.querySelector('[data-key="' + k + '"]').value = db[k];
        update();
      };
      for (const { col, type } of cols) {
        const cb = node('input', node('label', list, col + ' · ' + type));
        cb.type = 'checkbox';
        cb.value = col;
      }
    }
  };

  const named = node('section', config);
  function renderQueries() {
    named.replaceChildren();
    node('h2', named, '命名查詢 · 條件自上而下合併，可輸入 表名.欄名。已綁定的查詢要改參數個數或型別時，請先新增查詢，再切換事件。');
    for (const [index, q] of (db.queries || []).entries()) {
      const row = node('fieldset', named);
      row.className = 'query-form';
      const id = input(row, q, 'id', '查詢名');
      id.onchange = () => {
        for (const c of draft.components)
          for (const list of Object.values(c.logic || {}))
            if (Array.isArray(list))
              SwingModel.logic.walk(list, (b) => {
                if (b.queryId === q.id) b.queryId = id.value;
              });
        q.id = id.value;
        update();
      };
      for (const [k, t] of Object.entries({
        table: '來源表',
        columns: '欄名，半形逗號分隔',
        order: '遞增排序欄',
        distinct: '去重',
      }))
        input(row, q, k, t);
      const refresh = () => {
        renderQueries();
        update();
      };
      node('button', row, q.join ? '取消 JOIN' : '＋ INNER JOIN').onclick = () => {
        q.join = q.join ? null : { table: 'Related', left: 'ID', right: 'ID' };
        refresh();
      };
      if (q.join)
        for (const [k, t] of Object.entries({ table: '關聯表', left: '來源鍵', right: '關聯鍵' }))
          input(row, q.join, k, t);
      for (const [i, c] of q.conditions.entries()) {
        const line = node('div', row);
        line.className = 'logic-params filter-row';
        if (i) input(line, c, 'logic', '合併', ['AND', 'OR']);
        input(line, c, 'column', '欄位 ' + (i + 1));
        input(line, c, 'operator', '比較', ['=', '<>', 'LIKE', '>', '<', '>=', '<=']);
        input(line, c, 'type', '參數型別', Object.keys(SwingBlocks.bindTypes));
        node('button', line, '移除條件').onclick = () => {
          q.conditions.splice(i, 1);
          refresh();
        };
      }
      node('button', row, '＋ 條件').onclick = () => {
        q.conditions.push({
          logic: 'AND',
          column: q.columns.split(',')[0].trim(),
          operator: '=',
          type: 'String',
        });
        refresh();
      };
      node('button', row, '移除查詢').onclick = () => {
        db.queries.splice(index, 1);
        refresh();
      };
      node('pre', row);
    }
    node('button', named, '＋ 從上方表格新增命名查詢').onclick = () => {
      const list = (db.queries ??= []);
      let i = 1;
      while (list.some((q) => q.id === 'query' + i)) i++;
      list.push({
        id: 'query' + i,
        table: db.table,
        columns: db.columns,
        order: db.order,
        distinct: db.distinct,
        join: null,
        conditions: db.filter
          ? [{ logic: 'AND', column: db.filter, operator: db.operator, type: 'String' }]
          : [],
      });
      renderQueries();
      update();
    };
  }
  renderQueries();

  const sql = node('pre', config);
  node('h2', panel, '跨事件的視窗狀態 · 每個視窗獨立');
  const rows = node('div', panel);
  function stateFields() {
    rows.replaceChildren();
    states.forEach((s, i) => {
      const row = node('div', rows);
      row.className = 'logic-params';
      input(row, s, 'name', '名稱');
      input(row, s, 'type', '型別', SwingBlocks.types);
      input(row, s, 'initial', '初始值（集合固定為空）');
      node('button', row, '移除').onclick = () => {
        states.splice(i, 1);
        stateFields();
        update();
      };
    });
  }
  node('button', panel, '＋ 狀態變數').onclick = () => {
    states.push({ name: 'value' + (states.length + 1), type: 'int', initial: '0' });
    stateFields();
    update();
  };
  for (const m of draft.methods || []) {
    const row = node('div', panel);
    row.className = 'logic-params';
    input(
      row,
      m,
      'name',
      '方法 (' + (m.params ? m.params.map((p) => p.type).join(', ') : m.input) + ') → ' + m.type
    );
    node('button', row, '移除方法').onclick = () => {
      draft.methods.splice(draft.methods.indexOf(m), 1);
      row.remove();
      update();
    };
  }
  const msg = node('p', panel);
  node('button', panel, '取消').onclick = () => panel.remove();
  const ok = node('button', panel, '套用專案');
  ok.className = 'primary';
  function update() {
    config.hidden = db.mode === 'ui';
    if (config.hidden && !d.database) delete draft.database;
    else draft.database = db;
    try {
      if (!config.hidden)
        sql.textContent = SwingBlocks.database(db)
          .split('\n')
          .find((x) => x.includes('prepareStatement'))
          .split('prepareStatement(')[1]
          .slice(1, -5);
      named.querySelectorAll('pre').forEach((pre, i) => {
        pre.textContent = SwingBlocks.namedSql(db.queries[i]);
      });
      SwingModel.validate(draft);
      msg.textContent = config.hidden && d.database ? '保留查詢設定，純介面模式停用查詢步驟。' : '';
      ok.disabled = false;
    } catch (e) {
      sql.textContent = '';
      msg.textContent = e.message;
      ok.disabled = true;
    }
  }
  ok.onclick = () => {
    update();
    if (ok.disabled) return;
    if (!states.length) delete draft.state;
    apply(draft);
    panel.remove();
  };
  stateFields();
  update();
  if (panel.showModal) panel.showModal();
  else panel.open = true;
}
const multi = new Set();
function toggleGroup(c) {
  if (!c) return;
  if (selected) multi.add(selected);
  if (multi.has(c.name) && c.name !== selected) multi.delete(c.name);
  else multi.add(c.name);
  if (!selected) selected = c.name;
  render();
}
function groupTools(box, c) {
  const items = design.components.filter((x) => multi.has(x.name));
  if (!c || !items.includes(c) || items.length < 2) return;
  node('h2', box, items.length + ' 個元件 · 以 ' + c.name + ' 為準');
  for (const [title, keys] of Object.entries({
    靠左: ['x'],
    靠上: ['y'],
    同尺寸: ['w', 'h'],
    套用外觀: ['fontFamily', 'fontSize', 'foreground', 'background', 'bold', 'italic', 'enabled'],
    水平等距: ['x', 'w'],
    垂直等距: ['y', 'h'],
  })) {
    const b = node('button', box, title);
    b.disabled = items.some((x) => x.parent) && title !== '套用外觀';
    b.onclick = () =>
      change(() => {
        if (title.endsWith('等距')) {
          const [p, size] = keys;
          items.sort((a, b) => a[p] - b[p]);
          const space =
            (items.at(-1)[p] + items.at(-1)[size] - items[0][p] - items.reduce((n, x) => n + x[size], 0)) /
            (items.length - 1);
          let at = items[0][p];
          for (const x of items) {
            x[p] = Math.round(at);
            at += x[size] + space;
          }
        } else
          for (const x of items)
            for (const k of keys) {
              if (x.type === 'JPanel' && !['x', 'y', 'w', 'h', 'enabled', 'background'].includes(k)) continue;
              if (c[k] === undefined) delete x[k];
              else x[k] = c[k];
            }
      });
  }
}
