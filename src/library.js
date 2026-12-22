'use strict';
const fs = require('node:fs/promises');
const path = require('node:path');
const limits = { files: 300, bytes: 3 * 1024 * 1024, file: 256 * 1024, chunks: 3000, entries: 6000 };
const ignored = new Set(['node_modules', 'vendor', 'dist', 'target', 'build', 'out', 'bin']);
function local(uri) {
  return (
    uri?.scheme === 'file' && !uri.authority && path.isAbsolute(uri.fsPath) && !/^[\\/]{2}/.test(uri.fsPath)
  );
}
function supported(name) {
  return /\.(java|txt|md)$/i.test(name) && !name.startsWith('.');
}

function passages(content) {
  const blocks = [];
  let lines = [],
    size = 0,
    start;
  function flush() {
    if (lines.length) blocks.push({ line: start, end: start + lines.length - 1, text: lines.join('\n') });
    lines = [];
    size = 0;
  }
  const source = content.split(/\r\n?|\n/);
  for (let i = 0; i < source.length && blocks.length <= limits.chunks; i++) {
    const line = source[i];
    if (!line.trim()) {
      flush();
      continue;
    }
    if (size + line.length > 640 || lines.length >= 12 || /^#{1,6}\s/.test(line)) flush();
    if (line.length > 640) {
      for (let j = 0; j < line.length; j += 640)
        blocks.push({ line: i + 1, end: i + 1, text: line.slice(j, j + 640) });
      continue;
    }
    if (!lines.length) start = i + 1;
    lines.push(line);
    size += line.length + 1;
  }
  flush();
  return blocks;
}

// Only caller-selected local files or descendants. Never follow symlinks.
async function scan(roots, signal, previous = []) {
  const cached = new Map();
  for (const c of previous) {
    if (!cached.has(c.file)) cached.set(c.file, []);
    cached.get(c.file).push(c);
  }
  const chunks = [],
    seen = new Set();
  const stats = { files: 0, bytes: 0, skipped: 0, entries: 0, limited: false };
  async function visit(file, base, depth) {
    signal?.throwIfAborted();
    if (stats.limited) return;
    if (++stats.entries > limits.entries || stats.files >= limits.files || chunks.length >= limits.chunks) {
      stats.limited = true;
      return;
    }
    try {
      const name = path.basename(file);
      const stat = await fs.lstat(file);
      if (stat.isSymbolicLink() || depth > 12) {
        stats.skipped++;
        return;
      }
      const real = await fs.realpath(file);
      if (
        base &&
        (path.isAbsolute(path.relative(base, real)) || path.relative(base, real).split(path.sep)[0] === '..')
      ) {
        stats.skipped++;
        return;
      }
      if (seen.has(real)) return;
      seen.add(real);
      if (stat.isDirectory()) {
        if (depth && (name.startsWith('.') || ignored.has(name.toLowerCase()))) return;
        const dir = await fs.opendir(real);
        for await (const item of dir) {
          if (stats.limited) break;
          await visit(path.join(real, item.name), base || real, depth + 1);
        }
        return;
      }
      if (!stat.isFile() || !supported(name) || stat.size > limits.file) {
        stats.skipped++;
        return;
      }
      if (stat.size + stats.bytes > limits.bytes) {
        stats.limited = true;
        return;
      }
      const old = cached.get(real);
      if (
        old &&
        old[0].label === (base ? path.relative(base, real) : name) &&
        old[0].mtime === stat.mtimeMs &&
        old[0].ctime === stat.ctimeMs &&
        old[0].size === stat.size &&
        chunks.length + old.length <= limits.chunks
      ) {
        stats.files++;
        stats.bytes += stat.size;
        stats.reused = (stats.reused || 0) + 1;
        chunks.push(...old);
        return;
      }
      const handle = await fs.open(real, 'r');
      let content;
      try {
        const buffer = Buffer.alloc(stat.size + 1);
        const { bytesRead } = await handle.read(buffer, 0, buffer.length, 0);
        if (bytesRead !== stat.size) {
          stats.skipped++;
          return;
        }
        content = new TextDecoder('utf-8', { fatal: true }).decode(buffer.subarray(0, bytesRead));
      } finally {
        await handle.close();
      }
      if (!content.trim() || content.includes('\0')) {
        stats.skipped++;
        return;
      }
      const label = base ? path.relative(base, real) : name;
      stats.bytes += stat.size;
      stats.files++;
      for (const part of passages(content)) {
        if (chunks.length >= limits.chunks) {
          stats.limited = true;
          break;
        }
        chunks.push({
          ...part,
          file: real,
          label,
          ctime: stat.ctimeMs,
          mtime: stat.mtimeMs,
          size: stat.size,
          body: normalize(part.text),
          filename: normalize(label),
        });
      }
    } catch (error) {
      if (signal?.aborted) throw error;
      stats.skipped++;
    }
  }
  for (const root of roots) {
    if (!local(root)) {
      stats.skipped++;
      continue;
    }
    await visit(root.fsPath, null, 0);
  }
  return { chunks, stats };
}
async function unchanged(chunk) {
  try {
    const s = await fs.lstat(chunk.file);
    return (
      s.isFile() &&
      s.ctimeMs === chunk.ctime &&
      s.mtimeMs === chunk.mtime &&
      s.size === chunk.size &&
      (await fs.realpath(chunk.file)) === chunk.file
    );
  } catch {
    return false;
  }
}
function normalize(text) {
  return text.normalize('NFKC').toLowerCase();
}
function clean(text) {
  return normalize(text).replace(
    /請問|請幫我|幫我|我想知道|怎麼樣|怎麼|如何|哪裡|什麼|可以|有沒有|要用|一下|[的嗎呢]/gu,
    ' '
  );
}
const aliases = [
  [/文字.*(?:變更|改變|改動)|輸入時|即時/, ['documentlistener', 'keyreleased', 'insertupdate']],
  [/數值格式|數字格式|轉整數/, ['numberformatexception', 'parseint', 'decimalformat']],
  [/空指標|空參考/, ['nullpointerexception']],
  [/索引越界/, ['indexoutofboundsexception', 'arrayindexoutofboundsexception']],
  [/表格|資料表格/, ['jtable', 'tablemodel']],
  [/按鈕/, ['jbutton']],
  [/事件|點擊/, ['actionlistener', 'actionperformed']],
  [/讀檔|讀取.*(?:文字|檔案)/, ['bufferedreader', 'readline', 'readalllines', 'readstring']],
  [/寫檔|寫入.*檔案/, ['bufferedwriter', 'filewriter']],
  [/資料庫/, ['jdbc', 'resultset', 'preparedstatement']],
  [/排序/, ['sort(']],
  [/視窗/, ['jframe']],
];
function terms(query) {
  const q = clean(query),
    words = new Set(),
    fuzzy = [];
  for (const part of q.match(/\p{Script=Han}+|[a-z0-9_]+/gu) || []) {
    if (/^\p{Script=Han}/u.test(part) && part.length > 2) {
      for (let i = 0; i < part.length - 1; i++) words.add(part.slice(i, i + 2));
    } else {
      words.add(part);
      if (/^[a-z][a-z0-9_]{4,40}$/.test(part)) fuzzy.push(part);
    }
  }
  const alternatives = aliases.filter(([pattern]) => pattern.test(q)).flatMap(([, names]) => names);
  return { q: normalize(query.trim()), words: [...words], fuzzy, alternatives };
}
function near(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  if (a.length !== b.length)
    return a.length > b.length ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
  return (
    a.slice(i + 1) === b.slice(i + 1) ||
    (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2))
  );
}
const features = new WeakMap();
function tokens(text) {
  const words = normalize(text).match(/[a-z0-9_]+|\p{Script=Han}+/gu) || [];
  const result = [];
  for (const w of words) {
    if (!/^\p{Script=Han}/u.test(w) || w.length <= 2) result.push(w);
    else for (const n of [2, 3]) for (let i = 0; i + n <= w.length; i++) result.push(w.slice(i, i + n));
  }
  for (const w of text.match(/[A-Za-z][a-z0-9]*[A-Z][A-Za-z0-9]+/g) || [])
    result.push(...w.split(/(?=[A-Z])/).map(normalize));
  return result;
}
function analyze(part) {
  if (features.has(part)) return features.get(part);
  const counts = new Map();
  const words = tokens(part.text || part.body);
  for (const word of words) counts.set(word, 1 + (counts.get(word) || 0));
  const data = { counts, length: words.length || 1 };
  features.set(part, data);
  return data;
}
function lexical(chunks, query) {
  const { q, words, fuzzy, alternatives } = terms(query);
  if (!q || !chunks.length) return [];
  const keys = [...new Set([...words, ...tokens(query).filter((x) => x.length >= 2), ...alternatives])].slice(
    0,
    32
  );
  const freq = keys.map(() => 0);
  const records = chunks.map(analyze);
  let total = 0;
  for (const { counts, length } of records) {
    total += length;
    keys.forEach((k, i) => {
      if (counts.has(k)) freq[i]++;
    });
  }
  const hits = [],
    avg = total / chunks.length;
  chunks.forEach((part, i) => {
    const { counts, length } = records[i];
    let score = (part.body.includes(q) ? 12 : 0) + (part.filename.includes(q) ? 6 : 0);
    const k = 1.2 * (0.25 + (0.75 * length) / avg);
    for (let j = 0; j < keys.length; j++) {
      const word = keys[j],
        tf = counts.get(word);
      if (tf)
        score += (Math.log(1 + (chunks.length - freq[j] + 0.5) / (freq[j] + 0.5)) * tf * 2.2) / (tf + k);
      else if (part.body.includes(word))
        score +=
          part.body.startsWith(word) || part.body.includes(' ' + word) || part.body.includes('.' + word)
            ? 1.1
            : 0.65;
      else if (fuzzy.includes(word) && j < 6) {
        for (const token of counts.keys())
          if (near(word, token)) {
            score += 0.5;
            break;
          }
      }
      if (part.filename.includes(word)) score += 1.25;
    }
    if (score) hits.push({ part, score });
  });
  return hits.sort((a, b) => b.score - a.score);
}
function filter(chunks, facets = {}) {
  return chunks.filter(
    (p) =>
      ['label', 'body'].every((field) => {
        const keys = field === 'label' ? ['source', 'extension'] : ['topic', 'component', 'event'];
        return keys.every(
          (key) =>
            !facets[key] ||
            (typeof facets[key] === 'string' &&
              normalize(p[field]).includes(normalize(facets[key].slice(0, 80))))
        );
      }) &&
      (!facets.language || (facets.language === 'zh' ? /\p{Script=Han}/u : /[a-z]/i).test(p.text))
  );
}

const keyword = '關鍵字／模糊搜尋';
function basic() {
  return {
    label: keyword,
    async search(chunks, query) {
      return { mode: keyword, hits: lexical(chunks, query) };
    },
  };
}
module.exports = { filter, terms, local, scan, passages, unchanged, clean, lexical, basic, keyword, limits };
