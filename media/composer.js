'use strict';
(function (root) {
  const { logic, validate } = SwingModel;
  const names = {
    read: '讀取文字 · getText()',
    int: '宣告整數',
    each: '逐字元走訪',
    range: '判斷字元範圍',
    add: '整數累加',
    show: '顯示結果 · setText()',
  };
  for (const [id, s] of Object.entries(logic.blocks.statements)) names[id] = s[1];
  function el(parent, tag, text, cls) {
    const out = document.createElement(tag);
    if (text !== undefined) out.textContent = text;
    if (cls) out.className = cls;
    parent.append(out);
    return out;
  }
  function button(parent, text, action, role) {
    const b = el(parent, 'button', text);
    b.type = 'button';
    b.dataset.action = role;
    b.onclick = action;
    return b;
  }
  function options(input, choices, value) {
    input.replaceChildren();
    if (!choices.some(([v]) => v === value)) {
      const missing = el(input, 'option', value ? '失效 · ' + value : '請選擇');
      missing.value = value;
      missing.disabled = true;
    }
    for (const [v, label] of choices) el(input, 'option', label).value = v;
    input.value = value;
  }
  function close() {
    document.getElementById('composer')?.remove();
  }
  function open(design, owner, apply, save, linkEvent) {
    close();
    const allowed = logic.available(owner);
    let event =
      allowed.find((key) => owner.logic?.[key]) ||
      allowed.find((key) => owner[logic.events[key].flag]) ||
      (owner.type === 'JTextField' ? 'keyReleased' : allowed[0]);
    let draft = structuredClone(owner.logic || { version: 1 });
    draft.methods = structuredClone(design.methods || []);
    const past = [],
      future = [];
    const dialog = el(document.body, 'dialog');
    dialog.id = 'composer';
    dialog.setAttribute('aria-label', '事件與程式邏輯組裝器');
    const heading = el(dialog, 'div', undefined, 'logic-bar');
    el(heading, 'strong', '事件組裝器');
    el(heading, 'span', owner.type + ' · ' + owner.name, 'logic-owner');

    if(linkEvent&&SwingLinks.triggers(owner.type).length)button(heading,'連動／用 Java 編寫',()=>{
      if(past.length){message.textContent='請先套用或取消積木草稿，再從元件屬性開啟連動';return}
      close();linkEvent();
    },'links');
    el(heading, 'b', '① 觸發');
    const choose = el(heading, 'select');
    choose.id = 'logic-event';
    choose.setAttribute('aria-label', '選擇事件');
    choose.onchange = () => {
      event = choose.value;
      render();
    };
    const undo = button(heading, '復原', () => restore(past, future), 'undo');
    const redo = button(heading, '重做', () => restore(future, past), 'redo');
    const grid = el(dialog, 'div', undefined, 'logic-grid');
    const editor = el(grid, 'div', undefined, 'logic-editor');
    const preview = el(grid, 'div', undefined, 'logic-preview');
    el(preview, 'h2', 'Java 事件預覽');
    const copy = button(
      preview,
      '複製事件 Java',
      () => {
        SwingPreview.copy(code.textContent);
        message.textContent = '正在複製事件方法…';
      },
      'copy-event'
    );
    const code = el(preview, 'pre');
    code.id = 'logic-code';
    code.tabIndex = 0;
    const foot = el(dialog, 'div', undefined, 'logic-bar');
    const message = el(foot, 'span', undefined, 'logic-status');
    message.id = 'logic-status';
    message.setAttribute('role', 'status');
    button(foot, '取消', close, 'cancel');
    const commit = button(foot, '套用步驟', () => finish(false), 'apply');
    commit.className = 'primary';
    const textControls = design.components
      .filter((c) => logic.textTypes.includes(c.type))
      .map((c) => [c.name, c.name + ' · ' + c.type]);
    const snapshot = () => ({ draft: structuredClone(draft), event });
    function mutate(fn, rebuild = true) {
      past.push(snapshot());
      if (past.length > 60) past.shift();
      future.length = 0;
      fn();
      if (rebuild) render();
      else refresh();
    }
    function restore(from, to) {
      if (!from.length) return;
      to.push(snapshot());
      ({ draft, event } = from.pop());
      render();
    }
    function updated() {
      const next = structuredClone(owner);
      delete next.closing;
      const used = allowed.filter((key) => draft[key]?.length);
      if (used.length) {
        next.logic = { version: 1 };
        for (const key of used) {
          next[logic.events[key].flag] = true;
          next.logic[key] = structuredClone(draft[key]);
        }
      } else delete next.logic;
      return next;
    }
    const testing = el(preview, 'details');
    el(testing, 'summary', '逐步測試 · 純文字與 int 子集');
    const inputs = textControls.map(([name]) => {
      const field = el(el(testing, 'label', name), 'input');
      field.maxLength = 1024;
      field.value = design.components.find((c) => c.name === name).text || '';
      field.oninput = () => {
        session = null;
      };
      return [name, field];
    });
    let session;
    const nextStep = button(
      testing,
      '下一步',
      () => {
        try {
          session ??= SwingTrace(
            draft[event],
            design.state || [],
            inputs.map(([k, v]) => [k, v.value])
          );
          const result = session.next();
          watch.textContent = result.done ? '已完成' : JSON.stringify(result.value, null, 2);
          if (result.done) session = null;
        } catch (e) {
          session = null;
          watch.textContent = e.message;
        }
      },
      'step'
    );
    button(
      testing,
      '停止／重設',
      () => {
        session = null;
        watch.textContent = '';
      },
      'stop-test'
    );
    const watch = el(testing, 'pre');
    watch.id = 'watch';

    function refresh() {
      session = null;
      watch.textContent = '';
      editor.querySelectorAll('.issue').forEach((x) => x.classList.remove('issue'));
      undo.disabled = !past.length;
      redo.disabled = !future.length;
      options(
        choose,
        allowed.map((key) => [key, logic.events[key].title + (draft[key]?.length ? ' ✓' : '')]),
        event
      );
      const next = updated();
      code.textContent = '';
      try {
        if (draft[event]?.length) {
          code.textContent = logic.compile(
            { ...design, methods: draft.methods },
            owner,
            event,
            draft[event]
          ).method;
        } else {
          code.textContent = owner[logic.events[event].flag]
            ? '尚無步驟，保留原事件 TODO。'
            : '未設定此事件。';
        }
        validate({
          ...design,
          methods: draft.methods,
          components: design.components.map((c) => (c === owner ? next : c)),
        });
        message.textContent = '套用會啟用有步驟的事件。按 Ctrl+S 套用並儲存。';
        message.classList.remove('error');
        commit.disabled = false;
      } catch (e) {
        const pos = e.message.match(/步驟 ([0-9b.]+)/)?.[1];
        if (pos) editor.querySelector('[data-pos="' + pos + '"]')?.classList.add('issue');
        if (!code.textContent) {
          const steps = draft[event] || [];
          const n = Number(pos?.split('.')[0]) - 1;
          if (n > 0)
            try {
              code.textContent = logic.compile(
                { ...design, methods: draft.methods },
                owner,
                event,
                steps.slice(0, n)
              ).method;
            } catch {}
          code.textContent += '\n// 尚未完成 · ' + steps.map((s) => names[s.op]).join(' → ');
        }
        message.textContent = e.message;
        message.classList.add('error');
        commit.disabled = true;
      }
      nextStep.disabled = copy.disabled = commit.disabled || !draft[event]?.length;
    }
    function finish(persist) {
      refresh();
      if (commit.disabled) return;
      const next = updated();
      close();
      apply(next, draft.methods);
      if (persist) save();
    }
    function fresh(base) {
      const used = new Set([
        design.className,
        ...(design.state || []).map((s) => s.name),
        ...design.components.map((c) => c.name),
      ]);
      logic.walk(draft[event] || [], (b) => {
        if (b.name) used.add(b.name);
      });
      let v = base,
        i = 2;
      while (used.has(v)) v = base + i++;
      return v;
    }
    const B = logic.blocks;
    const toolbox = el(grid, 'section', undefined, 'toolbox');
    grid.prepend(toolbox);
    const search = el(toolbox, 'input');
    search.placeholder = '搜尋積木或 API';
    search.setAttribute('aria-label', '搜尋積木或 API');
    let insert, dragged, slotCopy;
    const palette = el(toolbox, 'div');
    function tools() {
      palette.replaceChildren();
      const q = search.value.trim().toLowerCase();
      const tips = {
        output: 'setText 顯示 更新 文字',
        append: 'JTextArea append',
        enable: 'setEnabled',
        select: 'setSelected 勾選',
        query: 'Access JDBC SELECT 查詢',
        row: 'DefaultTableModel addRow JTable',
        clearRows: 'JTable setRowCount',
        branch: 'if else',
        loop: 'while',
        count: 'for',
        eachLine: 'for each List',
        stop: 'break',
        skip: 'continue',
        let: 'String int double BigDecimal 變數',
        assign: '設定狀態',
        push: 'List add',
        shuffle: 'Collections shuffle 亂數 隨機',
        sort: 'Collections sort',
      };

      let last;
      for (const [id, title] of Object.entries(names)) {
        const group = B.statements[id]?.[0] || '基本';
        const fields = B.statements[id]?.[2].split(' ') || [];
        if (
          fields.some((k) => B.controls[k] && !design.components.some((c) => B.controls[k].includes(c.type)))
        )
          continue;
        if (!(title + group + id + (tips[id] || '')).toLowerCase().includes(q)) continue;
        if (group !== last) el(palette, 'h2', (last = group));
        const btn = button(palette, title, () => insert?.(id), 'tool');
        btn.dataset.kind = id;
        btn.title = tips[id] || title;
        btn.draggable = true;
        btn.ondragstart = (e) => {
          dragged = { kind: id };
          e.dataTransfer.setData('text/plain', id);
        };
        btn.ondragend = () => (dragged = null);
      }
    }
    search.oninput = tools;
    tools();
    function dropZone(el, steps, i, add) {
      el.ondragover = (e) => {
        if (dragged) {
          e.preventDefault();
          e.stopPropagation();
          el.classList.add('landing');
        }
      };
      el.ondragleave = () => el.classList.remove('landing');
      el.ondrop = (e) => {
        e.preventDefault();
        e.stopPropagation();
        el.classList.remove('landing');
        const src = dragged;
        dragged = null;
        if (!src || src.expr) return;
        if (src.kind) return add(src.kind, i, true);
        if (src.card.contains(el)) return;
        mutate(() => {
          const [b] = src.steps.splice(src.i, 1);
          steps.splice(i - (src.steps === steps && src.i < i ? 1 : 0), 0, b);
        });
      };
    }
    const choices = (arr) => arr.map((v) => [v, v]);
    const controls = (field) =>
      design.components
        .filter((c) => field === 'any' || B.controls[field]?.includes(c.type))
        .map((c) => [c.name, c.name + ' · ' + c.type]);
    function slot(parent, e, t, scope, depth = 0, pure = false) {
      if (!e) {
        el(parent, 'small', '方法參數已異動，請重新選擇運算式');
        return;
      }
      const wrap = el(parent, 'div', undefined, 'slot');
      wrap.dataset.type = t;
      const sel = el(el(wrap, 'label', t + '　'), 'select');
      sel.dataset.slot = t;
      const opts = Object.entries(B.operations(draft))
        .filter(
          ([id, o]) =>
            o.type === t &&
            (!pure ||
              (!B.controls[o.field] && !['key', 'random', 'load'].includes(id) && !id.startsWith('call:'))) &&
            (depth < 11 || !o.args.length) &&
            (o.field !== 'variable' || [...scope.values()].includes(t)) &&
            (!B.controls[o.field] || controls(o.field).length) &&
            (id !== 'key' || event.startsWith('key'))
        )
        .map(([k, o]) => [k, o.label + ' → ' + t]);
      options(sel, opts, e.op);
      const vars = () => [...scope].filter(([, v]) => v === t).map(([v]) => [v, v]);
      sel.onchange = () =>
        mutate(() => {
          const o = B.operations(draft)[sel.value];
          Object.assign(e, {
            op: sel.value,
            args: o.args.map(B.blank),
            value:
              o.field === 'literal'
                ? B.blank(t).value
                : o.field === 'variable'
                  ? vars()[0]?.[0] || ''
                  : B.controls[o.field]
                    ? controls(o.field)[0]?.[0] || ''
                    : o.field === 'file'
                      ? 'data.txt'
                      : '',
          });
        });
      const grip = el(wrap, 'span', '⠿ 拖曳複製', 'grip');
      grip.draggable = true;
      grip.title = '拖至相同型別的運算式插槽';
      grip.ondragstart = (ev) => {
        dragged = { expr: e, type: t };
        ev.dataTransfer.setData('text/plain', t);
      };
      grip.ondragend = () => (dragged = null);
      wrap.ondragover = (ev) => {
        if (!dragged?.expr) return;
        ev.stopPropagation();
        if (dragged.type === t) ev.preventDefault();
      };
      function paste(src) {
        if (!src || src.type !== t) {
          message.textContent = '請先複製 ' + t + ' 運算式';
          return;
        }
        const copy = structuredClone(src.expr);
        const height = (e) => 1 + Math.max(0, ...e.args.map(height));
        if (depth + height(copy) > 12 || JSON.stringify(copy).length > 16000) {
          message.textContent = '運算式過大或太深';
          return;
        }
        mutate(() => Object.assign(e, copy));
      }
      button(
        wrap,
        '複製',
        () => {
          slotCopy = { type: t, expr: structuredClone(e) };
          message.textContent = '已複製 ' + t + ' 到組裝器內';
        },
        'copy-slot'
      );
      button(wrap, '貼上', () => paste(slotCopy), 'paste-slot');
      wrap.ondrop = (ev) => {
        if (!dragged?.expr) return;
        ev.stopPropagation();
        ev.preventDefault();
        paste(dragged);
        dragged = null;
      };
      const o = B.operations(draft)[e.op];
      if (!o) return;
      if (o.field && !(o.field === 'literal' && ['List', 'Set', 'Array'].includes(t))) {
        const free = ['literal', 'file'].includes(o.field);
        const param = el(wrap, free ? (e.op === 'litString' ? 'textarea' : 'input') : 'select');
        param.dataset.arg = o.field;
        if (free) {
          param.value = e.value;
          param.placeholder = o.field === 'file' ? 'data.txt' : '常值';
          param.oninput = () =>
            mutate(() => {
              e.value = param.value;
            }, false);
        } else {
          options(param, o.field === 'variable' ? vars() : controls(o.field), e.value);
          param.onchange = () =>
            mutate(() => {
              e.value = param.value;
            });
        }
      }
      o.args.forEach((type, i) => slot(wrap, e.args[i], type, scope, depth + 1, pure));
    }

    function extract(card, scope, step) {
      const box = el(card, 'details');
      el(box, 'summary', '將此運算式另存為可重用方法');
      el(box, 'small', '引用一個已宣告變數作參數。不可讀取元件、檔案或呼叫其他方法。');
      const param = el(box, 'select');
      options(param, choices([...scope.keys()]), [...scope.keys()][0] || '');
      const name = el(box, 'input');
      name.placeholder = '方法名稱';
      button(
        box,
        '建立方法',
        () => {
          const m = {
            name: name.value,
            param: param.value,
            input: scope.get(param.value),
            type: step.type,
            expr: structuredClone(step.expr),
          };
          const methods = [...draft.methods, m];
          try {
            B.methods({ methods }, SwingModel.identifier);
            mutate(() => {
              draft.methods = methods;
              step.expr = {
                op: 'call:' + m.name,
                value: '',
                args: [{ op: 'var' + m.input, value: m.param, args: [] }],
              };
            });
          } catch (e) {
            message.textContent = e.message;
          }
        },
        'extract'
      );
    }

    let openedMethod = -1;
    function suggestions() {
      const details = el(editor, 'details');
      details.className = 'api-hints';
      el(details, 'summary', '依元件、事件與變數查 API');
      const search = el(details, 'input');
      search.placeholder = '例如 setText、檔案讀取、字串轉整數';
      const available = new Set([owner.type, ...(design.state || []).map((x) => x.type)]);
      for (const step of draft[event] || []) {
        const t = step.type || { int: 'int', read: 'String' }[step.op];
        if (t) available.add(t);
      }
      const types = el(details, 'select');
      const eventType = {
        keyTyped: 'KeyEvent',
        keyReleased: 'KeyEvent',
        action: 'ActionEvent',
        item: 'ItemEvent',
        document: 'Document',
        closing: 'JFrame',
      }[event];
      available.add(eventType);
      options(
        types,
        [
          ['', '全部'],
          ...[...available].map((x) => [
            {
              List: 'ArrayList',
              Array: 'Arrays',
              Set: 'LinkedHashSet',
              int: 'Integer',
              double: 'Double',
              long: 'Long',
              Ints: 'ArrayList',
            }[x] || x,
            x,
          ]),
        ],
        owner.type
      );
      const result = el(details, 'div');
      function show() {
        result.replaceChildren();
        const matches = SwingKnowledge.find(search.value).filter(
          (e) => !types.value || e.type === types.value
        );
        if (!matches.length) el(result, 'p', '沒有相符項目，可切換「全部」。');
        for (const e of matches.slice(0, 12)) {
          const box = el(result, 'details');
          el(box, 'summary', e.title + ' · ' + e.desc);
          el(box, 'pre', SwingKnowledge.help(e) + '\n' + e.tip + '\n\n' + e.code);
          button(box, '複製範例', () => SwingPreview.copy(e.code), 'api-copy');
          const op = {
            getText: 'read',
            setText: 'output',
            setEnabled: 'enable',
            append: 'append',
            setForeground: 'color',
            setBackground: 'bg',
            setSelected: 'select',
            setSelectedIndex: 'chooseIndex',
            setCaretPosition: 'caret',
            setModel: 'replaceOptions',
            addRow: 'row',
            clearSelection: 'clearChoice',
            consume: 'consume',
          }[e.name];
          if (
            op &&
            (e.type === owner.type || (op === 'consume' && eventType === 'KeyEvent')) &&
            !(event === 'document' && ['append', 'output'].includes(op)) &&
            !(
              owner.type === 'JComboBox' &&
              ['item', 'action'].includes(event) &&
              ['chooseIndex', 'replaceOptions'].includes(op)
            ) &&
            (!B.statements[op] ||
              B.statements[op][2]
                .split(' ')
                .every((k) => !B.controls[k] || B.controls[k].includes(owner.type))) &&
            (op !== 'read' || logic.textTypes.includes(owner.type))
          )
            button(box, '附加「' + names[op] + '」', () => insert?.(op, owner.name), 'hint-insert');
        }
      }
      search.oninput = () => {
        if (search.value) types.value = '';
        show();
      };
      types.onchange = show;
      show();
    }

    function methodEditor() {
      const area = el(editor, 'details');
      area.className = 'method-editor';
      area.open = openedMethod >= 0;
      el(area, 'summary', '自訂方法 · 參數 → 計算步驟 → 回傳');
      const label = (p, t) => el(p, 'label', t);
      button(
        area,
        '新增方法',
        () =>
          mutate(() => {
            let id = 1;
            while (draft.methods.some((m) => m.name === 'method' + id)) id++;
            openedMethod = draft.methods.length;
            draft.methods.push({
              name: 'method' + id,
              params: [{ name: 'arg1', type: 'int' }],
              locals: [],
              type: 'int',
              expr: B.blank('int'),
            });
          }),
        'new-method'
      );
      draft.methods.forEach((m, i) => {
        if (!m.params) return;
        button(
          area,
          m.name,
          () => {
            openedMethod = i;
            render();
          },
          'edit-method'
        );
      });
      const m = draft.methods[openedMethod];
      if (!m?.params) return;
      const row = el(area, 'div', undefined, 'logic-params');
      const name = el(label(row, '方法名稱'), 'input');
      name.value = m.name;
      name.disabled = true;
      name.title = '更名請到專案設定，同步更新所有事件';
      const scope = new Map();
      function typeField(parent, p) {
        const field = el(label(parent, '型別'), 'select');
        options(field, choices(B.types), p.type);
        field.onchange = () =>
          mutate(() => {
            p.type = field.value;
            if (p.expr) p.expr = B.blank(p.type);
          });
      }
      function section(arr, local) {
        arr.forEach((p, j) => {
          const group = el(area, 'fieldset', undefined, local ? 'local-def' : 'parameter-def');
          const input = el(label(group, local ? '區域變數' : '參數'), 'input');
          input.value = p.name;
          input.onchange = () =>
            mutate(() => {
              function rename(e) {
                if (B.ops[e.op]?.field === 'variable' && e.value === p.name) e.value = input.value;
                e.args.forEach(rename);
              }
              for (const s of [...m.locals, m]) rename(s.expr);
              p.name = input.value;
            });
          typeField(group, p);
          if (local) slot(group, p.expr, p.type, new Map(scope), 0, true);
          button(group, '移除', () => mutate(() => arr.splice(j, 1)), 'drop-def');
          scope.set(p.name, p.type);
        });
        button(
          area,
          local ? '＋ 計算步驟' : '＋ 參數',
          () =>
            mutate(() => {
              const prefix = local ? 'part' : 'arg';
              let id = arr.length + 1;
              while (scope.has(prefix + id)) id++;
              arr.push({ name: prefix + id, type: 'int', ...(local ? { expr: B.blank('int') } : {}) });
            }),
          local ? 'new-local' : 'new-arg'
        );
      }
      section(m.params, false);
      section(m.locals, true);
      const result = el(area, 'fieldset', undefined, 'return-def');
      el(result, 'strong', '回傳');
      typeField(result, m);
      slot(result, m.expr, m.type, scope, 0, true);
      button(
        area,
        '完成方法',
        () => {
          openedMethod = -1;
          render();
        },
        'close-method'
      );
    }

    function bindQuery(step, scope, card, form, pos) {
      const queries = design.database?.queries || [];
      const sel = el(el(form, 'label', '命名查詢'), 'select');
      sel.dataset.field = 'queryId';
      options(sel, choices(queries.map((q) => q.id)), step.queryId);
      sel.onchange = () =>
        mutate(() => {
          step.queryId = sel.value;
          step.args = queries.find((q) => q.id === sel.value).conditions.map((c) => B.blank(c.type));
          for (const t of step.targets) t.column = 0;
        });
      const q = queries.find((q) => q.id === step.queryId);
      if (!q) return;
      button(
        form,
        '重設參數',
        () =>
          mutate(() => {
            step.args = q.conditions.map((c) => B.blank(c.type));
          }),
        'reset-args'
      );
      q.conditions.forEach((c, i) => {
        el(card, 'small', (i ? c.logic + ' ' : '') + c.column + ' ' + c.operator + ' ?');
        slot(card, step.args[i], c.type, scope);
      });
      const cols = q.columns.split(',').map((s, i) => [String(i), s.trim()]);
      step.targets.forEach((target, i) => {
        const row = el(card, 'div', undefined, 'logic-params result-binding');
        const control = el(el(row, 'label', '目的元件'), 'select');
        options(control, controls('results'), target.name);
        control.onchange = () =>
          mutate(() => {
            target.name = control.value;
          });
        const col = el(el(row, 'label', '顯示欄（表格取全部）'), 'select');
        options(col, cols, String(target.column));
        col.onchange = () =>
          mutate(() => {
            target.column = Number(col.value);
          });
        button(row, '移除目標', () => mutate(() => step.targets.splice(i, 1)), 'remove-target');
      });
      button(
        card,
        '＋ 結果目標',
        () =>
          mutate(() =>
            step.targets.push({
              name: controls('results').find(([n]) => !step.targets.some((t) => t.name === n))?.[0] || '',
              column: 0,
            })
          ),
        'target'
      );
      el(card, 'small', '逐筆處理（選填）· ' + step.name + ' 為本列 String[]，用陣列索引讀取');
      list(card, step.body, new Map(scope).set(step.name, 'Array'), pos, true);
    }

    function advanced(step, scope, card, form, pos, inLoop) {
      if (step.op === 'named') return bindQuery(step, scope, card, form, pos);
      const [, , params, arg, nest] = B.statements[step.op];
      const type = () => (arg === 'value' ? step.type || scope.get(step.variable) || 'String' : arg);
      for (const field of params.split(' ').filter(Boolean)) {
        const title =
          {
            hex: '顏色',
            ints: '整數清單',
            match: 'case 文字',
            variable: '變數',
            name: '名稱',
            type: '型別',
            list: '清單',
            file: '相對檔名',
          }[field] || '元件';
        const free = field === 'hex' || field === 'name' || field === 'file' || field === 'match';
        const input = el(el(form, 'label', title), free ? 'input' : 'select');
        input.dataset.field = field;
        if (field === 'hex') input.type = 'color';
        if (free) input.value = step[field];
        else
          options(
            input,
            field === 'type'
              ? choices(B.types)
              : field === 'ints'
                ? choices([...scope].filter(([, t]) => t === 'Ints').map(([n]) => n))
                : field === 'variable' || field === 'list'
                  ? choices([...scope].filter(([, v]) => field !== 'list' || v === 'List').map(([k]) => k))
                  : controls(field),
            step[field]
          );
        input.onchange = () =>
          mutate(() => {
            const old = type(),
              before = step[field];
            step[field] = input.value;
            if (field === 'name') renameLocal(before, input.value);
            if (old !== type()) step.expr = B.blank(type());
          });
      }
      if (step.op === 'query') el(card, 'small', '專案查詢參數 · LIKE 可加入 %。沒有條件欄時忽略此值。');
      if (arg) slot(card, step.expr, type(), scope);
      if (step.op === 'let') {
        if (scope.size) extract(card, new Map(scope), step);
        scope.set(step.name, step.type);
      }
      if (nest) {
        const inner = new Map(scope);
        if (step.name) inner.set(step.name, step.op === 'count' ? 'int' : 'String');
        el(card, 'small', nest === 'else' ? '成立' : '重複以下步驟');
        list(card, step.body, inner, pos, inLoop || nest === 'body');
        if (step.op === 'switchText') {
          (step.cases || []).forEach((c, i) => {
            const label = el(el(card, 'label', 'case ' + (i + 2)), 'input');
            label.value = c.match;
            label.oninput = () =>
              mutate(() => {
                c.match = label.value;
              }, false);
            button(card, '刪除此 case', () => mutate(() => step.cases.splice(i, 1)), 'drop-case');
            list(card, c.body, new Map(scope), pos + 'c' + (i + 1), inLoop);
          });
          button(
            card,
            '＋ case',
            () =>
              mutate(() => {
                (step.cases ??= []).push({ match: '', body: [] });
              }),
            'new-case'
          );
        }
        if (nest === 'else') {
          el(card, 'small', '否則（可留空）');
          list(card, step.otherwise, new Map(scope), pos + 'b', inLoop);
        }
      }
    }
    function renameLocal(from, to) {
      if (!from || !to) return;
      const visit = (e) => {
        if (B.operations(draft)[e.op].field === 'variable' && e.value === from) e.value = to;
        e.args.forEach(visit);
      };
      logic.walk(draft[event], (s) => {
        for (const key of [
          'ints',
          'variable',
          'list',
          ...({ show: ['value'], range: ['char'], each: ['text'], add: ['name', 'char'] }[s.op] || []),
        ])
          if (s[key] === from) s[key] = to;
        if (s.expr) visit(s.expr);
        if (s.args) s.args.forEach(visit);
      });
    }

    function list(parent, steps, scope, prefix, inLoop) {
      const area = el(parent, 'div', undefined, 'logic-list');
      const permitted = (kind) => {
        if (!Object.hasOwn(names, kind)) return false;
        if ((['skip', 'stop'].includes(kind) && !inLoop) || (kind === 'each' && inLoop)) return false;
        if (
          prefix &&
          prefix.split('.').length >= 4 &&
          (['each', 'range'].includes(kind) || B.statements[kind]?.[4])
        )
          return false;
        if (kind === 'named' && (!design.database?.queries?.length || design.database.mode !== 'both'))
          return false;
        if (kind === 'query' && design.database?.mode !== 'both') return false;
        return true;
      };
      area.dataset.path = prefix || 'root';
      const vars = (...types) =>
        [...scope].filter(([, t]) => types.includes(t)).map(([n, t]) => [n, n + ' · ' + t]);
      const first = (...types) => vars(...types)[0]?.[0] || '';
      function add(kind, at = steps.length, auto = false, preferred) {
        if (!permitted(kind)) {
          message.textContent = '請先啟用資料庫模式或選擇符合條件的巢狀位置';
          return;
        }
        const shape = B.statements[kind];
        mutate(() => {
          const init = {
            read: {
              source: !auto
                ? ''
                : logic.textTypes.includes(owner.type)
                  ? owner.name
                  : textControls[0]?.[0] || '',
              name: fresh('text'),
            },
            int: { name: fresh('total'), initial: 0 },
            each: { text: first('String'), name: fresh('ch'), body: [] },
            range: { char: first('char'), from: '', to: '', body: [] },
            add: { name: first('int'), mode: 'one' },
            show: { value: '', target: '' },
          };
          const b = { op: kind, ...init[kind] };
          if (shape) {
            const [, , params, arg, nest] = shape;
            for (const k of params.split(' ').filter(Boolean))
              b[k] =
                {
                  hex: '#006699',
                  ints: first('Ints'),
                  match: '',
                  file: 'data.txt',
                  type: 'String',
                  name: fresh('value'),
                  variable: [...scope.keys()][0] || '',
                  list: first('List'),
                }[k] ??
                controls(k)[0]?.[0] ??
                '';
            if (arg) b.expr = B.blank(arg === 'value' ? b.type || scope.get(b.variable) || 'String' : arg);
            if (nest) b.body = [];
            if (nest === 'else') b.otherwise = [];
          }
          if (kind === 'named') {
            const q = design.database.queries[0];
            Object.assign(b, {
              queryId: q.id,
              args: q.conditions.map((c) => B.blank(c.type)),
              name: fresh('recordRow'),
              targets: [],
            });
          }
          if (preferred)
            for (const key of ['any', 'choice', 'check', 'area', 'text', 'table', 'source'])
              if (Object.hasOwn(b, key)) b[key] = preferred;
          steps.splice(at, 0, b);
        });
      }
      if (!prefix) insert = (k, preferred) => add(k, steps.length, true, preferred);
      steps.forEach((step, i) => {
        const pos = prefix ? prefix + '.' + (i + 1) : String(i + 1);
        const card = el(area, 'div', undefined, 'logic-step');
        card.dataset.op = step.op;
        card.dataset.pos = pos;
        dropZone(card, steps, i, add);
        const row = el(card, 'div', undefined, 'logic-row');
        const handle = el(row, 'b', pos + '　' + names[step.op]);
        handle.draggable = true;
        handle.title = '拖至另一積木之前或區塊底端';
        handle.ondragstart = (e) => {
          dragged = { steps, i, card };
          e.dataTransfer.setData('text/plain', pos);
        };
        handle.ondragend = () => (dragged = null);
        function move(delta) {
          mutate(() => {
            [steps[i], steps[i + delta]] = [steps[i + delta], steps[i]];
          });
        }
        button(row, '上移', () => move(-1), 'up').disabled = i === 0;
        button(row, '下移', () => move(1), 'down').disabled = i === steps.length - 1;
        button(row, '刪除', () => mutate(() => steps.splice(i, 1)), 'delete');
        const form = el(card, 'div', undefined, 'logic-params');
        function select(title, key, choices) {
          const label = el(form, 'label', title);
          const input = el(label, 'select');
          input.dataset.field = key;
          options(input, choices, step[key]);
          input.onchange = () =>
            mutate(() => {
              step[key] = input.value;
              if (key === 'mode') {
                if (step.mode === 'digit') step.char = first('char');
                else delete step.char;
              }
            });
        }
        function edit(title, key, kind = 'text') {
          const label = el(form, 'label', title);
          const input = el(label, 'input');
          input.dataset.field = key;
          const oldName = step[key];
          input.type = kind;
          input.value = step[key] ?? '';
          if (kind === 'text') input.maxLength = key === 'name' ? 64 : 1;
          input.oninput = () =>
            mutate(() => {
              step[key] = kind === 'number' ? (input.value === '' ? null : input.valueAsNumber) : input.value;
            }, false);
          // Preserve focus while typing. Refresh dependent dropdowns after committing a name.
          if (key === 'name')
            input.onchange = () => {
              renameLocal(oldName, input.value);
              const scroll = editor.scrollTop;
              render();
              editor.scrollTop = scroll;
            };
        }
        if (Object.hasOwn(B.statements, step.op)) advanced(step, scope, card, form, pos, inLoop);
        else
          switch (step.op) {
            case 'read':
              select('來源 · getText()', 'source', textControls);
              edit('String 名稱', 'name');
              scope.set(step.name, 'String');
              break;
            case 'int':
              edit('int 名稱', 'name');
              edit('初始值', 'initial', 'number');
              scope.set(step.name, 'int');
              break;
            case 'each':
              select('字串', 'text', vars('String'));
              edit('char 名稱', 'name');
              el(card, 'small', '每個字元執行下列步驟');
              list(card, step.body, new Map(scope).set(step.name, 'char'), pos, true);
              break;
            case 'range':
              select('字元', 'char', vars('char'));
              edit('起點（含）', 'from');
              edit('終點（含）', 'to');
              el(card, 'small', '條件成立時執行');
              list(card, step.body, new Map(scope), pos, inLoop);
              break;
            case 'add':
              select('整數', 'name', vars('int'));
              select('累加方式', 'mode', [
                ['one', '每次加 1'],
                ['digit', '加上數字字元的值'],
              ]);
              if (step.mode === 'digit') select('數字字元', 'char', vars('char'));
              break;
            case 'show':
              select('顯示變數', 'value', vars('String', 'int'));
              select('目的 · setText()', 'target', textControls);
              break;
          }
      });
      const tools = el(area, 'div', undefined, 'logic-row logic-insert');
      const op = el(tools, 'select');
      op.setAttribute('aria-label', (prefix || '事件') + ' 新增步驟種類');
      options(
        op,
        Object.entries(names).filter(([kind]) => permitted(kind)),
        'read'
      );
      button(tools, '＋ 新增步驟', () => add(op.value), 'add');
      dropZone(tools, steps, steps.length, add);
      button(
        tools,
        '工具箱插入此處',
        () => {
          insert = (k, preferred) => add(k, steps.length, true, preferred);
          message.textContent = '工具箱將加入 ' + (prefix || '事件') + ' 末端（一次）';
          search.focus();
        },
        'insert-here'
      );
    }
    // Append ordinary typed blocks. Never replace the user's existing program.
    function connect(steps) {
      const box = el(editor, 'details', undefined, 'logic-connect');
      box.open = !steps.length;
      el(box, 'summary', '快速連接文字 · 讀取 → 更新');
      const fields = el(box, 'div', undefined, 'logic-params');
      const preferred =
        textControls.find(([n]) => n === owner.name) ||
        textControls.find(([n]) => design.components.find((c) => c.name === n).type !== 'JLabel') ||
        textControls[0];
      const source = el(el(fields, 'label', '② 讀取 · getText() → String'), 'select');
      source.id = 'link-source';
      options(source, textControls, preferred[0]);
      const target = el(el(fields, 'label', '③ 更新 · setText(String)'), 'select');
      target.id = 'link-target';
      const targets = textControls.filter(([n]) => event !== 'document' || n !== owner.name);
      const label = targets.find(([n]) => design.components.some((c) => c.name === n && c.type === 'JLabel'));
      options(target, targets, label?.[0] || targets.find(([n]) => n !== preferred[0])?.[0] || '');
      const connect = button(
        box,
        steps.length ? '附加讀取與更新' : '加入讀取與更新',
        () =>
          mutate(() => {
            const name = fresh('text');
            steps.push(
              { op: 'read', source: source.value, name },
              { op: 'show', target: target.value, value: name }
            );
          }),
        'connect'
      );
      const update = () => {
        connect.disabled = !target.value || !source.value || source.value === target.value || count > 46;
      };
      let count = 0;
      logic.walk(steps, () => count++);
      source.onchange = target.onchange = update;
      update();
      el(box, 'small', '選兩個不同的元件，再加入步驟。需要運算可在下方新增並移動步驟。');
    }
    function render() {
      editor.replaceChildren();
      const steps = (draft[event] ??= []);
      const help = {
        closing: '視窗關閉時觸發。只需選擇一個元件綁定。',
        keyTyped: '輸入字元，文字尚未更新。可使用按鍵字元運算式。',
        keyReleased: '放開按鍵時執行。要連滑鼠貼上也更新，請選 DocumentListener。',
        document: '文字變更時執行，不能直接或間接改寫觸發元件。',
        action:
          owner.type === 'JTextField' || owner.type === 'JPasswordField'
            ? '按 Enter 時執行。'
            : '觸發動作時執行。',
        item: owner.itemFilter==='selected'?'只在選取時執行。':owner.itemFilter==='deselected'?'只在取消時執行。':'選取或取消選取時執行。切換可能觸發兩次，可在屬性面板更改 Item 篩選。',
      };
      el(editor, 'p', help[event]);
      suggestions();
      methodEditor();
      if (textControls.length) connect(steps);
      const reuse = design.components.flatMap((c) =>
        Object.entries(c.logic || {})
          .filter(([, s]) => Array.isArray(s))
          .map(([k, s]) => [c.name + ' · ' + k, s])
      );
      if (reuse.length) {
        const select = el(editor, 'select');
        options(select, choices(reuse.map((x) => x[0])), reuse[0][0]);
        button(
          editor,
          '附加已存事件副本',
          () => mutate(() => steps.push(...structuredClone(reuse[select.selectedIndex][1]))),
          'reuse'
        );
      }
      el(editor, 'h2', '② 讀取／處理 → ③ 更新');
      if (!textControls.length)
        el(editor, 'p', '請先回畫布新增 JTextArea、JTextField 或 JLabel，再選擇讀取或顯示元件。');
      list(editor, steps, new Map((design.state || []).map((s) => [s.name, s.type])), '', false);
      let count = 0;
      logic.walk(steps, () => count++);
      if (count >= 48) {
        editor.querySelectorAll('[data-action="add"]').forEach((b) => {
          b.disabled = true;
        });
        el(editor, 'p', '已達本事件 48 步上限，請先刪除不需要的步驟。');
      }
      refresh();
    }
    dialog.oncancel = (e) => {
      e.preventDefault();
      close();
    };
    dialog.onkeydown = (e) => {
      e.stopPropagation();
      const key = e.key.toLowerCase();
      if (key === 'escape') {
        e.preventDefault();
        close();
        return;
      }
      if (!(e.ctrlKey || e.metaKey)) return;
      if (key === 's') {
        e.preventDefault();
        finish(true);
      }
      if (key === 'z' || key === 'y') {
        e.preventDefault();
        (key === 'y' || e.shiftKey ? redo : undo).click();
      }
    };
    render();
    if (dialog.showModal) dialog.showModal();
    else dialog.setAttribute('open', '');
  }
  root.SwingComposer = { open, close };
})(globalThis);
