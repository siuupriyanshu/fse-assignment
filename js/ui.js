/*
 * ui.js
 * The display layer: everything that draws on the page. For now this is
 * the note editor (open, close, word counter).
 * Depends on: nothing yet.
 */

// Page elements, looked up once. The scripts load at the end of <body>,
// so every element already exists when this runs.
const els = {
  app: document.querySelector('#app'),
  createBtn: document.querySelector('#create-note-btn'),
  editorOverlay: document.querySelector('#editor-overlay'),
  editorForm: document.querySelector('#editor-form'),
  editorHeading: document.querySelector('#editor-heading'),
  titleInput: document.querySelector('#note-title'),
  contentInput: document.querySelector('#note-content'),
  wordCount: document.querySelector('#word-count'),
  categorySelect: document.querySelector('#note-category'),
  pinnedInput: document.querySelector('#note-pinned'),
  favoriteInput: document.querySelector('#note-favorite'),
  editorDelete: document.querySelector('#editor-delete'),
  editorCancel: document.querySelector('#editor-cancel')
};

// ---------- UI state ----------

// Id of the note open in the editor, or null when writing a new note.
let editingId = null;

// ---------- Note editor ----------

// Is the editor on screen right now?
function isEditorOpen() {
  return !els.editorOverlay.classList.contains('hidden');
}

// Tick the color swatch (radio button) that matches a color name.
function setEditorColor(color) {
  const radio = els.editorForm.querySelector('input[name="color"][value="' + color + '"]');
  if (radio) {
    radio.checked = true;
  }
}

// Open the editor. Pass a note to edit it, or null to start a new note.
function openEditor(note) {
  editingId = note ? note.id : null;

  els.editorHeading.textContent = note ? 'Edit note' : 'New note';
  els.titleInput.value = note ? note.title : '';
  els.contentInput.value = note ? note.content : '';
  els.categorySelect.value = note ? note.category : 'Personal';
  setEditorColor(note ? note.color : 'none');
  els.pinnedInput.checked = note ? note.pinned : false;
  els.favoriteInput.checked = note ? note.favorite : false;

  // Only an existing note can be deleted.
  els.editorDelete.classList.toggle('hidden', !note);

  updateWordCount();
  els.editorOverlay.classList.remove('hidden');
  els.app.inert = true; // the page behind the modal can't be clicked or tabbed to
  els.titleInput.focus();
}

// Hide the editor without saving anything.
function closeEditor() {
  editingId = null;
  els.editorOverlay.classList.add('hidden');
  els.app.inert = false;
}

// Count the words in a piece of text. Words are separated by any amount
// of spaces or line breaks.
function countWords(text) {
  const trimmed = text.trim();
  return trimmed === '' ? 0 : trimmed.split(/\s+/).length;
}

// Show the number of words and characters typed in the editor.
function updateWordCount() {
  const text = els.contentInput.value;
  const words = countWords(text);
  const characters = text.length;

  els.wordCount.textContent =
    words + (words === 1 ? ' word' : ' words') + ' · ' +
    characters + (characters === 1 ? ' character' : ' characters');
}
