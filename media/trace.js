'use strict';
// Pure, deliberately small interpreter. No Java, files, SQL, regular expressions or dynamic code.
(function (root) {
  function* trace(steps, state, inputs) {
    const vars = new Map(),
      controls = new Map(inputs);
    const globals = new Set(state.map((s) => s.name));
    let budget = 2048;
    const unsupported = (op) => {
      throw Error('此模擬器不執行 ' + op + '，請改用測試副本編譯');
    };
    function parse(t, v) {
      if (t === 'String' || t === 'char') return v;
      if (t === 'boolean') return v === 'true';
      if (t === 'int' && /^[+-]?\d+$/.test(v.trim()) && Number(v) === (Number(v) | 0)) return Number(v);
      unsupported(t);
    }
    for (const s of state) vars.set(s.name, parse(s.type, s.initial));
    function value(e) {
      if (--budget < 0) throw Error('超過 2048 次運算');
      const { op, value: v, args } = e;
      if (op.startsWith('lit')) return parse(op.slice(3), v);
      if (op.startsWith('var')) return vars.get(v);
      if (op === 'text') return controls.get(v) || '';
      const a = args[0] && value(args[0]);
      if (op === 'pick') return value(args[a ? 1 : 2]);
      if (op === 'and') return a && value(args[1]);
      if (op === 'or') return a || value(args[1]);
      const b = args[1] && value(args[1]);
      switch (op) {
        case 'parseint':
          return parse('int', a);
        case 'strint':
        case 'strboolean':
        case 'strchar':
          return String(a);
        case 'join':
          if (a.length + b.length > 4096) throw Error('文字超過 4096 字');
          return a + b;
        case 'len':
          return a.length;
        case 'trim':
          return a.replace(/^[\x00- ]+|[\x00- ]+$/g, '');
        case 'has':
          return a.includes(b);
        case 'addint':
          return (a + b) | 0;
        case 'subtractint':
          return (a - b) | 0;
        case 'multiplyint':
          return Math.imul(a, b);
        case 'divideint':
        case 'remainderint':
          if (!b) throw Error('除數為零');
          return (op === 'divideint' ? a / b : a % b) | 0;
        case 'eq':
        case 'eqint':
          return a === b;
        case 'ltint':
          return a < b;
        case 'leint':
          return a <= b;
        case 'gtint':
          return a > b;
        case 'geint':
          return a >= b;
        case 'not':
          return !a;
        default:
          unsupported(op);
      }
    }
    let n = 0;
    function* run(list, prefix) {
      const original = new Set(vars.keys());
      for (const [i, b] of list.entries()) {
        if (++n > 256) throw Error('停止於 256 步上限');
        const path = prefix + (i + 1);
        const a = b.expr && value(b.expr);
        let inner;
        switch (b.op) {
          case 'int':
            vars.set(b.name, b.initial);
            break;
          case 'read':
            vars.set(b.name, controls.get(b.source) || '');
            break;
          case 'let':
          case 'assign':
            vars.set(b.name || b.variable, a);
            break;
          case 'add':
            vars.set(b.name, (vars.get(b.name) + (b.mode === 'one' ? 1 : Number(vars.get(b.char)))) | 0);
            break;
          case 'output':
          case 'show':
            controls.set(b.target || b.text, b.expr ? a : String(vars.get(b.value)));
            break;
          case 'each':
          case 'loop':
          case 'count':
            break;
          case 'branch':
            inner = a ? b.body : b.otherwise;
            break;
          case 'range':
            if (vars.get(b.char) >= b.from && vars.get(b.char) <= b.to) inner = b.body;
            break;
          default:
            unsupported(b.op);
        }
        yield {
          step: path,
          op: b.op,
          global: Object.fromEntries([...vars].filter(([k]) => globals.has(k))),
          local: Object.fromEntries([...vars].filter(([k]) => !globals.has(k))),
          view: Object.fromEntries(controls),
        };
        if (inner) yield* run(inner, path + (inner === b.otherwise ? 'b.' : '.'));
        if (b.op === 'each' || b.op === 'count' || b.op === 'loop') {
          const text = vars.get(b.text);
          for (let j = 0; b.op === 'each' ? j < text.length : b.op === 'loop' ? value(b.expr) : j < a; j++) {
            if (j >= 256) throw Error('迴圈超過 256 次');
            if (b.name) vars.set(b.name, b.op === 'each' ? text[j] : j);
            yield* run(b.body, path + '.');
          }
          if (b.name) vars.delete(b.name);
        }
      }
      for (const key of vars.keys()) if (!original.has(key)) vars.delete(key);
    }
    yield* run(steps, '');
  }
  if (typeof module !== 'undefined') module.exports = trace;
  else root.SwingTrace = trace;
})(globalThis);
