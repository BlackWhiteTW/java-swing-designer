'use strict';
const base = require('../src/extension');
const {enhanced} = require('./engine');
module.exports.activate = context => base.activate(context,enhanced);
