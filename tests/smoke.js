'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const core = require('../core.js');

class FakeElement {
  constructor(id = '') {
    this.id = id;
    this.innerHTML = '';
    this.textContent = '';
    this.dataset = {};
    this.files = [];
    this.value = '';
    this.classList = { add() {}, remove() {}, toggle() {} };
  }
  addEventListener() {}
  querySelectorAll() { return []; }
  querySelector() { return new FakeElement(); }
  focus() {}
  setAttribute(name, value) { this[name] = value; }
  appendChild() {}
  remove() {}
  click() {}
}

function boot(initialDb) {
  const elements = new Map();
  const listeners = {};
  const storage = new Map();
  if (initialDb !== undefined) storage.set('lovvey-scout-db-v1', JSON.stringify(initialDb));
  const document = {
    title: '',
    body: new FakeElement('body'),
    getElementById(id) {
      if (!elements.has(id)) elements.set(id, new FakeElement(id));
      return elements.get(id);
    },
    createElement() { return new FakeElement(); }
  };
  const context = {
    console,
    Date,
    Math,
    Intl,
    JSON,
    Number,
    String,
    Array,
    Object,
    Set,
    Map,
    RegExp,
    parseInt,
    setTimeout: () => 0,
    clearTimeout() {},
    setInterval: () => 0,
    clearInterval() {},
    confirm: () => true,
    prompt: () => '',
    Blob: function Blob() {},
    URL: { createObjectURL: () => '', revokeObjectURL() {} },
    document,
    navigator: {},
    location: { protocol: 'file:' },
    localStorage: {
      getItem(key) { return storage.has(key) ? storage.get(key) : null; },
      setItem(key, value) { storage.set(key, String(value)); }
    }
  };
  context.window = {
    LovveyCore: core,
    LovveyScoutConfig: { appName: 'Lovvey Scout', defaultTeamName: 'Lovvey White' },
    addEventListener(name, handler) { listeners[name] = handler; },
    scrollTo() {}
  };
  vm.createContext(context);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8'), context, { filename: 'app.js' });
  assert.strictEqual(document.title, 'Lovvey Scout');
  assert.match(document.getElementById('main').innerHTML, /Nuova partita/);
  assert.ok(listeners.beforeunload, 'beforeunload non registrato');
  listeners.beforeunload();
  return JSON.parse(storage.get('lovvey-scout-db-v1'));
}

const fresh = boot(undefined);
assert.strictEqual(fresh.version, 3);
assert.strictEqual(fresh.rosters.length, 2);
assert.deepStrictEqual(fresh.rosters.map((roster) => roster.name), ['Lovvey White', 'Prima Divisione']);
assert.strictEqual(fresh.rosters[1].players.length, 0);

const legacy = boot({
  version: 2,
  roster: [{ number: 7, name: 'Test', role: 'Banda', active: true }],
  matches: [{ id: 'match-1', opponent: 'Avversaria', status: 'Da giocare', sets: [] }],
  activeMatchId: null
});
assert.strictEqual(legacy.version, 3);
assert.strictEqual(legacy.rosters.length, 2);
assert.strictEqual(legacy.rosters[0].players[0].number, 7);
assert.strictEqual(legacy.matches[0].rosterId, 'roster-lovvey-white');
assert.strictEqual(legacy.matches[0].rosterName, 'Lovvey White');
assert.strictEqual(legacy.matches[0].rosterSnapshot[0].name, 'Test');
assert.ok(!Object.prototype.hasOwnProperty.call(legacy, 'roster'));

assert.deepStrictEqual(core.rotateClockwise({ P1: 1, P2: 2, P3: 3, P4: 4, P5: 5, P6: 6 }), { P1: 2, P2: 3, P3: 4, P4: 5, P5: 6, P6: 1 });
assert.strictEqual(core.canFinishSet(25, 23, 1), true);
assert.strictEqual(core.canFinishSet(25, 24, 1), false);
assert.strictEqual(core.canFinishSet(15, 13, 5), true);

console.log('smoke-ok');
