'use strict';
const fs = require('node:fs/promises');
const path = require('node:path');
const {generate} = require('./generator');

async function exportNew(folder, design) {
  const source = generate(design);
  const filename = path.join(folder, design.className + '.java');
  await fs.writeFile(filename, source, {encoding:'utf8', flag:'wx'});
  return filename;
}
module.exports = {exportNew};
