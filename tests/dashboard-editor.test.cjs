const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
const source = html.slice(html.indexOf('function updateSelected()'), html.indexOf('function beginEditor('));

function harness({editing = false, selectedName = null, name = '', dirty = false, draftStorageError = false} = {}) {
 const elements = Object.fromEntries(
  ['selectedTitle','selectedStatus','editProgram','deselectTraining','dashboard','programEditor','editorTitle','name','importStatus']
   .map(id => [id, {}])
 );
 elements.name.value = name;
 const details = {open:false};
 const context = vm.createContext({
  editing, selectedName, draftStorageError, baseline:'saved', snapshot:() => dirty ? 'changed' : 'saved',
  $: id => elements[id],
  document: {querySelector: () => details}
 });
 vm.runInContext(source, context);
 return {elements, details, context};
}

test('dashboard distinguishes no selection, saved sessions and unsaved drafts', () => {
 const empty = harness();
 vm.runInContext('updateSelected()', empty.context);
 assert.equal(empty.elements.selectedTitle.textContent, 'Aucune séance sélectionnée');
 assert.equal(empty.elements.editProgram.disabled, true);
 assert.equal(empty.elements.selectedStatus.hidden, true);
 const saved = harness({editing:true, selectedName:'Test', name:'Test'});
 vm.runInContext('updateSelected()', saved.context);
 assert.equal(saved.elements.selectedStatus.textContent, 'Enregistrée');
 const draft = harness({editing:true, selectedName:'Test', name:'Test modifié', dirty:true});
 vm.runInContext('updateSelected()', draft.context);
 assert.equal(draft.elements.selectedTitle.textContent, 'Test modifié');
 assert.equal(draft.elements.selectedStatus.textContent, 'Non enregistrée');
});

test('editor and dashboard alternate without clearing the current session', () => {
 const h = harness({editing:true, selectedName:'Test', name:'Test', dirty:true});
 vm.runInContext('setEditor(true)', h.context);
 assert.equal(h.elements.dashboard.hidden, true);
 assert.equal(h.elements.programEditor.hidden, false);
 assert.equal(h.details.open, true);
 vm.runInContext('setEditor(false)', h.context);
 assert.equal(h.elements.dashboard.hidden, false);
 assert.equal(h.elements.programEditor.hidden, true);
 assert.equal(h.elements.selectedTitle.textContent, 'Test');
 assert.equal(h.elements.selectedStatus.textContent, 'Non enregistrée');
});

test('a draft storage error remains visible after returning to the dashboard', () => {
 const h = harness({editing:true, name:'Test', dirty:true, draftStorageError:true});
 vm.runInContext('setEditor(false)', h.context);
 assert.match(h.elements.importStatus.textContent, /Impossible de sauvegarder le brouillon/);
});
