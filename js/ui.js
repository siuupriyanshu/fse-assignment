/*
 * ui.js
 * The display layer: everything that draws on the page. It renders the
 * note cards and runs the note editor (open, close, word counter).
 * Depends on: notes.js (notes, CATEGORIES, sortNotes).
 */

// Page elements, looked up once. The scripts load at the end of <body>,
// so every element already exists when this runs.
const els = {
  app: document.querySelector('#app'),
  viewHeading: document.querySelector('#view-heading'),
  noteCount: document.querySelector('#note-count'),
  createBtn: document.querySelector('#create-note-btn'),
  noteGrid: document.querySelector('#note-grid'),
  emptyMessage: document.querySelector('#empty-message'),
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

// ---------- Dashboard ----------

// Remove every child element from an element.
function clearChildren(element) {
  while (element.firstChild) {
    element.firstChild.remove();
  }
}

// Format a date like "Dec 07".
function formatDate(date) {
  return date.toLocaleDateString('en-US', { month: 'short', day: '2-digit' });
}

// Text under the heading: "No notes", "1 note", "4 notes".
function formatCount(count) {
  if (count === 0) {
    return 'No notes';
  }
  return count === 1 ? '1 note' : count + ' notes';
}

// Build the card for one note. All text is set with textContent, so
// anything typed into a note is shown as plain text and can never run
// as HTML or script.
function createNoteCard(note) {
  const card = document.createElement('li');
  card.className = 'note-card color-' + note.color;
  card.dataset.id = note.id;

  // The title and preview sit inside a real <button>, so a card can be
  // opened with the keyboard as well as the mouse.
  const body = document.createElement('button');
  body.type = 'button';
  body.className = 'note-card-body';
  body.dataset.action = 'open';

  const title = document.createElement('span');
  title.className = 'note-card-title';
  title.textContent = note.title;
  body.appendChild(title);

  if (note.content.trim() !== '') {
    const preview = document.createElement('span');
    preview.className = 'note-card-preview';
    preview.textContent = note.content.trim().slice(0, 240);
    body.appendChild(preview);
  }

  const footer = document.createElement('div');
  footer.className = 'note-card-footer';

  const meta = document.createElement('span');
  meta.className = 'note-card-meta';
  meta.textContent = note.category + ' · ' + formatDate(note.createdAt);
  footer.appendChild(meta);

  card.appendChild(body);
  card.appendChild(footer);
  return card;
}

// Redraw the dashboard from the notes array: heading count, cards and
// the empty message. Called after every change to the notes.
function renderNotes() {
  const visible = sortNotes(notes);

  els.noteCount.textContent = formatCount(visible.length);

  clearChildren(els.noteGrid);
  visible.forEach(function (note) {
    els.noteGrid.appendChild(createNoteCard(note));
  });

  els.emptyMessage.classList.toggle('hidden', visible.length > 0);
}

// Move keyboard focus to a note's card, or to the Create Note button if
// that card is not on screen.
function focusCard(id) {
  const body = els.noteGrid.querySelector('.note-card[data-id="' + id + '"] .note-card-body');
  if (body) {
    body.focus();
  } else {
    els.createBtn.focus();
  }
}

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
  els.categorySelect.value = note ? note.category : CATEGORIES[0];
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

// Collect what the user entered in the editor as one object.
function readEditor() {
  return {
    title: els.titleInput.value,
    content: els.contentInput.value,
    category: els.categorySelect.value,
    color: els.editorForm.querySelector('input[name="color"]:checked').value,
    pinned: els.pinnedInput.checked,
    favorite: els.favoriteInput.checked
  };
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
