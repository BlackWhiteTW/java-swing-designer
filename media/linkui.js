'use strict';
function openLinks(d, owner, apply, controller) {
  const { events, kinds, triggers, accepts, readable } = SwingLinks;
  const links = structuredClone(d.links || []);
  const dialog = node('dialog', document.body);
  dialog.id = 'links';
  dialog.onclose = () => dialog.remove();
  dialog.onkeydown = (e) => {
    e.stopPropagation();
    if (e.key === 'Escape') dialog.remove();
  };
  const by = (id) => d.components.find((c) => c.name === id);
  const choices = (pred) =>
    d.components.filter((c) => pred(c.type)).map((c) => [c.name, c.name + ' · ' + c.type]);
  const sources = choices((t) => triggers(t).length);
  function fresh() {
    let i = 1;
    while (links.some((r) => r.name === 'link' + i)) i++;
    return {
      name: 'link' + i,
      kind: 'text',
      sources: [{ id: owner.name, event: triggers(owner.type)[0] }],
      init: false,
      targets: [],
      value: owner.name,
      config: '',
      args: [],
      query: '',
      after: '',
    };
  }
  let index = -1,
    r = fresh();
  const top = node('div', dialog);
  node('strong', top, '元件連動');
  function button(box, label, fn, id) {
    const b = node('button', box, label);
    b.onclick = fn;
    if (id) b.id = id;
    return b;
  }
  function pick(box, title, list, value, update, id) {
    const field = node('label', box, title),
      s = node('select', field);
    for (const [k, v] of list) node('option', s, v).value = k;
    s.value = value;
    if (id) s.id = id;
    s.onchange = () => {
      update(s.value);
      draw();
    };
    return s;
  }
  pick(
    top,
    '新增或修改',
    [
      ['-1', '＋ 新連動'],
      ...links.map((l, i) => [
        String(i),
        l.name + ' · ' + l.sources.map((s) => s.id).join(' / ') + ' → ' + kinds[l.kind],
      ]),
    ],
    '-1',
    (v) => {
      index = Number(v);
      r = index < 0 ? fresh() : structuredClone(links[index]);
    },
    'link-edit',
  );
  button(top, '取消', () => dialog.remove(), 'link-cancel');
  const fields = node('section', dialog),
    message = node('p', dialog),
    preview = node('pre', dialog),
    bottom = node('div', dialog);
  let candidate;
  function check() {
    try {
      if (index < 0 && r.kind === 'options' && r.targets.some(t => t === r.value || r.sources.some(s => s.id === t)))
        throw Error('請取消原目標後再更換來源，來源和目標須為不同選單');
      candidate = structuredClone(links);
      if (index < 0) candidate.push(r);
      else candidate[index] = r;
      const next = { ...d, links: candidate };
      SwingModel.validate(next);
      preview.textContent = SwingLinks.code(next, SwingJava.quote);
      message.textContent = '套用後可在程式碼視圖查看完整 Java。修改前請先套用目前的連動。';
      save.disabled = false;
      open.disabled = false;
    } catch (e) {
      message.textContent = e.message;
      preview.textContent = '';
      save.disabled = true;
      open.disabled = true;
    }
  }
  function commit(data, go) {
    try {
      SwingModel.validate({ ...d, links: data });
      apply(data);
      dialog.remove();
      if (go) controller();
    } catch (e) {
      message.textContent = e.message;
    }
  }
  const save = button(bottom, '套用連動', () => commit(candidate, false), 'link-save');
  const open = button(bottom, '套用並跳到 Java 函式', () => commit(candidate, true), 'link-open');
  const del = button(
    bottom,
    '移除此連動',
    () =>
      commit(
        links.filter((_, i) => i !== index),
        false,
      ),
    'link-delete',
  );
  function draw() {
    fields.replaceChildren();
    del.hidden = index < 0;
    const name = node('input', node('label', fields, '連動名'));
    name.id = 'link-name';
    name.value = r.name;
    name.readOnly = index >= 0;
    name.oninput = () => {
      r.name = name.value;
      check();
    };
    node('h3', fields, '① 何時觸發');
    r.sources.forEach((s, i) => {
      const row = node('div', fields);
      pick(
        row,
        '來源',
        sources,
        s.id,
        (id) => {
          if (!i && r.value === s.id) r.value = id;
          s.id = id;
          s.event = triggers(by(id).type)[0];
        },
        'link-source' + i,
      );
      pick(
        row,
        '事件',
        triggers(by(s.id).type).map((k) => [k, events[k]]),
        s.event,
        (v) => (s.event = v),
        'link-event' + i,
      );
      if (r.sources.length > 1)
        button(row, '移除來源', () => {
          r.sources.splice(i, 1);
          draw();
        });
    });
    const source = by(r.sources[0].id);
    if (index < 0 && r.sources.length === 1 && source.type === 'JComboBox') {
      node('strong', fields, '選項變更快速設定');
      node('p', fields, '只在選取新項目時觸發。清除選取會保留目前結果。請再勾選下方目標。');
      for (const [kind, title] of [
        ['text', '選取值 → 標籤或文字欄'],
        ['options', '依選取值換另一個選單'],
        ['java', '自訂查詢或條件 → Java'],
      ]) {
        button(fields, title, () => {
          r.sources[0].event = 'selected';
          r.value = source.name;
          if (r.kind !== kind) {
            r.kind = kind;
            r.targets = [];
            r.query = '';
            r.args = [];
            r.config = '';
          }
          draw();
          fields.querySelector('textarea, [data-link-target]')?.focus();
        });
      }
    }
    const free = sources.find(([id]) => !r.sources.some((s) => s.id === id));
    if (free)
      button(
        fields,
        '＋ 共用這個更新方法',
        () => {
          r.sources.push({ id: free[0], event: triggers(by(free[0]).type)[0] });
          draw();
        },
        'link-add',
      );
    const init = node('input', node('label', fields, '全部元件就緒後初始化一次'));
    init.id = 'link-init';
    init.type = 'checkbox';
    init.checked = r.init;
    init.onchange = () => {
      r.init = init.checked;
      check();
    };
    node('h3', fields, '② 選操作和目標');
    pick(
      fields,
      '操作',
      Object.entries(kinds),
      r.kind,
      (v) => {
        r.kind = v;
        r.targets = [];
        r.args = [];
        r.query = '';
        r.config = ['enabled', 'visible'].includes(v) ? 'true' : '';
      },
      'link-kind',
    );
    const k = r.kind;
    open.hidden = k !== 'java';
    if (k === 'java') {
      node(
        'p',
        fields,
        d.className +
          'Controller.java → handle(action, ui, event)。依 action 分流，初始化時 event 為 null。只在檔案不存在時建立，請在此手寫。',
      );
      node('code', fields, d.components.map((c) => c.type + ' ui.' + c.name).join('　'));
    }
    if (['enabled', 'visible'].includes(k))
      pick(
        fields,
        '狀態',
        [
          ['true', '開'],
          ['false', '關'],
          ['checked', '依勾選'],
        ],
        r.config,
        (v) => (r.config = v),
        'link-flag',
      );
    if (
      ['text', 'index', 'table', 'options'].includes(k) ||
      (r.config === 'checked' && ['enabled', 'visible'].includes(k))
    ) {
      const vals = choices((t) =>
        k === 'index'
          ? t === 'JComboBox'
          : ['enabled', 'visible'].includes(k)
            ? ['JCheckBox', 'JRadioButton'].includes(t)
            : readable(t),
      );
      if (!vals.some(([id]) => id === r.value)) r.value = vals[0]?.[0] || '';
      pick(fields, '讀取', vals, r.value, (v) => (r.value = v), 'link-value');
    }
    if (k === 'options') {
      const a = node('textarea', node('label', fields, '每行一個固定選項，或指定對應（每行如 A=甲,乙）'));
      a.id = 'link-options';
      a.value = r.config;
      a.oninput = () => {
        r.config = a.value;
        const template = fields.querySelector('#link-template'); if (template) template.disabled = !!r.config;
        check();
      };
    }
    if (k === 'table')
      node('p', fields, '每行一筆，以半形逗號分欄。使用目標的欄名，超過欄數的內容會被截去。');
    if (k === 'query') {
      const qs = d.database?.queries || [];
      if (!r.query && qs.length) r.query = qs[0].id;
      pick(
        fields,
        '命名查詢',
        qs.map((q) => [q.id, q.id]),
        r.query,
        (v) => {
          r.query = v;
          r.args = [];
        },
        'link-query',
      );
      const q = qs.find((q) => q.id === r.query);
      if (q) {
        node(
          'p',
          fields,
          SwingBlocks.namedSql(q) +
            '。LIKE 請自行加入 %。表格取全部欄，選單及多行文字逐筆取第一欄，其他取首筆第一欄。',
        );
        q.conditions.forEach((c, i) => {
          pick(
            fields,
            c.column + ' · ' + c.type,
            [['', '選參數來源'], ...choices(readable)],
            r.args[i] || '',
            (v) => (r.args[i] = v),
            'link-arg' + i,
          );
        });
      }
    }
    if (k === 'options' && by(r.value)?.type === 'JComboBox') {
      node('p', fields, '每行左側須和來源選項完全相同。例：CE=橋梁,測量 或 CM=行銷,會計。整批替換舊項目，沒有對應時清空。');
      node('p', fields, '要同步標籤，先建第二個選單到標籤的連動，再於「更新完再呼叫」選它。只在第一層勾初始化。');
      const items = by(r.value).items;
      if (!r.config && items.length && items.length <= 100 &&
          items.every(item => item.trim() && !/[=\r\n]/.test(item))) {
        button(fields, '帶入來源選項，等號後填入清單', () => {
          r.config = [...new Set(items)].map(item => item + '=').join('\n');
          draw();
          fields.querySelector('textarea').focus();
        }, 'link-template');
      }
    }
    if (k === 'java' && source.type === 'JComboBox')
      node('p', fields, '按「套用並跳到 Java 函式」，在 handle 中讀取 ui.' + source.name +
        '.getSelectedItem()，先判斷 null，再處理自訂條件或參數化查詢。');
    const targets = node('div', fields);
    for (const [id, label] of choices((t) => accepts(k, t))) {
      if (index < 0 && k === 'options' && !r.targets.includes(id) && (id === r.value || r.sources.some(s => s.id === id))) continue;
      const a = node('input', node('label', targets, label));
      a.type = 'checkbox';
      a.dataset.linkTarget = id;
      a.checked = r.targets.includes(id);
      a.onchange = () => {
        r.targets = a.checked ? [...r.targets, id] : r.targets.filter((t) => t !== id);
        check();
      };
    }
    if (k !== 'java' && !targets.children.length) node('p', fields, '請先放置相容的目標元件');
    pick(
      fields,
      '更新完再呼叫',
      [['', '無'], ...links.filter((_, i) => i !== index).map((l) => [l.name, l.name])],
      r.after,
      (v) => (r.after = v),
      'link-after',
    );
    node('h3', fields, '③ Java 預覽');
    check();
  }
  draw();
  if (dialog.showModal) dialog.showModal();
  else dialog.setAttribute('open', '');
}
