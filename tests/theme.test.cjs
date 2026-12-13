const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
const initialTheme = html.slice(html.indexOf('<script>') + 8, html.indexOf('</script>'));
const settingsStart = html.indexOf("$('theme').value=");
const themeSettings = html.slice(settingsStart, html.indexOf("if(!('speechSynthesis'", settingsStart));

function harness(saved, {readFails = false, writeFails = false} = {}) {
 const dataset = {theme:'dark'}, storage = new Map(saved == null ? [] : [['theme', saved]]);
 const elements = {
  theme:{value:'', addEventListener(event, callback) {this[event] = callback;}},
  themeStatus:{textContent:''}
 };
 const context = vm.createContext({
  document:{documentElement:{dataset}},
  localStorage:{
   getItem(key) {if (readFails) throw Error('unavailable'); return storage.get(key) ?? null;},
   setItem(key, value) {if (writeFails) throw Error('unavailable'); storage.set(key, value);}
  },
  $:id => elements[id]
 });
 vm.runInContext(initialTheme, context);
 vm.runInContext(themeSettings, context);
 return {dataset, storage, elements, change(value) {elements.theme.value = value; elements.theme.change();}};
}

test('defaults to dark and restores each valid preference', () => {
 for (const [saved, expected] of [[null,'dark'],['invalid','dark'],['dark','dark'],['light','light'],['auto','auto']]) {
  const h = harness(saved);
  assert.equal(h.dataset.theme, expected);
  assert.equal(h.elements.theme.value, expected);
 }
});

test('applies and persists theme changes', () => {
 const h = harness(null);
 for (const theme of ['light','auto','dark']) {
  h.change(theme);
  assert.equal(h.dataset.theme, theme);
  assert.equal(h.storage.get('theme'), theme);
  assert.equal(harness(h.storage.get('theme')).elements.theme.value, theme);
 }
});

test('reports unavailable theme storage', () => {
 const read = harness(null, {readFails:true});
 assert.equal(read.dataset.theme, 'dark');
 assert.match(read.elements.themeStatus.textContent, /Impossible de lire/);
 const write = harness(null, {writeFails:true});
 write.change('light');
 assert.equal(write.dataset.theme, 'light');
 assert.match(write.elements.themeStatus.textContent, /Impossible d’enregistrer/);
});
