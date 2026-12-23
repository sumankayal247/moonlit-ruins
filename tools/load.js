// Loads the game's pure logic files in node (no browser), for balance and world checks.
const fs = require('fs'), path = require('path'), vm = require('vm');
module.exports = (files, extra = '') => { const root = path.join(__dirname, '..'); const noop = new Proxy(function () { }, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : noop, apply: () => noop, construct: () => noop });
  const ctx = vm.createContext({ console, Math, THREE: noop, node: () => ({ add() { }, remove() { } }), world: noop, document: noop, window: {}, performance }); const src = files.map(f => fs.readFileSync(path.join(root, 'js', f + '.js'), 'utf8').replace(/^'use strict';/, '')).join('\n') + '\n' + extra; return vm.runInContext(src, ctx); };
