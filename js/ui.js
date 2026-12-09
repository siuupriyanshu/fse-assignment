/*
 * ui.js
 * The display layer: everything that draws on the page. It renders the
 * note cards and runs the note editor (open, close, word counter) and
 * the delete confirmation, and shows status messages.
 * Depends on: notes.js (notes, CATEGORIES, findNote, getVisibleNotes).
 */

// Page elements, looked up once. The scripts load at the end of <body>,
// so every element already exists when this runs.
const els = {
  app: document.querySelector('#app'),
  sidebar: document.querySelector('.sidebar'),
  mobileNavToggle: document.querySelector('#mobile-nav-toggle'),
  searchInput: document.querySelector('#search-input'),
  navigation: document.querySelector('#navigation'),
  createBtn: document.querySelector('#create-note-btn'),
  quickComposer: document.querySelector('#quick-composer'),
  quickForm: document.querySelector('#quick-note-form'),
  quickTitle: document.querySelector('#quick-note-title'),
  quickContent: document.querySelector('#quick-note-content'),
  quickClose: document.querySelector('#composer-close'),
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
  editorCancel: document.querySelector('#editor-cancel'),
  confirmOverlay: document.querySelector('#confirm-overlay'),
  confirmMessage: document.querySelector('#confirm-message'),
  status: document.querySelector('#status')
};

// ---------- UI state ----------

// Which sidebar item is selected: "all", "favorites", "archive" or a
// category name.
let currentView = 'all';

// The text typed in the search box.
let searchText = '';

// Id of the note open in the editor, or null when writing a new note.
let editingId = null;

// Id of the note waiting for "Delete?" to be answered, or null.
let pendingDeleteId = null;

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

// The one-line message shown when the current view has no cards.
function getEmptyMessage() {
  if (searchText.trim() !== '') {
    return 'No notes match "' + searchText.trim() + '".';
  }
  if (currentView === 'all') {
    return 'No notes yet. Create your first one.';
  }
  if (currentView === 'favorites') {
    return 'No favorites yet.';
  }
  if (currentView === 'archive') {
    return 'Nothing archived.';
  }
  return 'No notes in ' + currentView + ' yet.';
}

// Highlight the selected sidebar item and keep the search box in step
// with the search text.
function renderSidebar() {
  els.navigation.querySelectorAll('.nav-item').forEach(function (item) {
    const isActive = item.dataset.view === currentView;
    item.classList.toggle('active', isActive);
    if (isActive) {
      item.setAttribute('aria-current', 'page');
    } else {
      item.removeAttribute('aria-current');
    }
  });

  if (els.searchInput.value !== searchText) {
    els.searchInput.value = searchText;
  }
}

function setMobileNavOpen(isOpen) {
  const wasOpen = els.sidebar.classList.contains('mobile-open');
  els.sidebar.classList.toggle('mobile-open', isOpen);
  els.mobileNavToggle.setAttribute('aria-expanded', String(isOpen));
  els.mobileNavToggle.setAttribute(
    'aria-label',
    isOpen ? 'Close navigation' : 'Open navigation');

  if (wasOpen && !isOpen) {
    els.mobileNavToggle.focus();
  }
}

function isMobileNavOpen() {
  return els.sidebar.classList.contains('mobile-open');
}

// Build one small icon button for a card. `action` is stored in
// data-action so the single click listener on the grid knows what was
// clicked. The label is used for screen readers and as the tooltip.
// `isOn` marks a switched-on toggle (pinned, favorite), which stays
// visible even when the card is not hovered.
function createActionButton(action, icon, label, isOn) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'icon-btn';
  button.dataset.action = action;
  button.title = label;
  button.setAttribute('aria-label', label);
  if (isOn) {
    button.classList.add('is-on');
  }

  const image = document.createElement('img');
  image.src = 'assets/icons/' + icon + '.svg';
  image.alt = ''; // decorative: the button's label already says what it does
  button.appendChild(image);
  return button;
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
    preview.textContent = note.content.trim();
    body.appendChild(preview);
  }

  const footer = document.createElement('div');
  footer.className = 'note-card-footer';

  const meta = document.createElement('span');
  meta.className = 'note-card-meta';
  meta.textContent = note.category + ' · ' + formatDate(note.createdAt);
  footer.appendChild(meta);

  const actions = document.createElement('div');
  actions.className = 'note-card-actions';
  actions.appendChild(createActionButton(
    'pin',
    note.pinned ? 'pin-filled' : 'pin',
    note.pinned ? 'Unpin' : 'Pin to top',
    note.pinned));
  actions.appendChild(createActionButton(
    'favorite',
    note.favorite ? 'star-filled' : 'star',
    note.favorite ? 'Remove from favorites' : 'Add to favorites',
    note.favorite));
  actions.appendChild(createActionButton(
    'archive',
    note.archived ? 'unarchive' : 'archive',
    note.archived ? 'Unarchive' : 'Archive',
    false));
  actions.appendChild(createActionButton('delete', 'trash', 'Delete', false));
  footer.appendChild(actions);

  card.appendChild(body);
  card.appendChild(footer);
  return card;
}

// Redraw the page from the notes array and the UI state: sidebar
// highlight, heading, count, cards and the empty message. Called after
// every change.
function renderNotes() {
  const visible = getVisibleNotes(currentView, searchText);

  renderSidebar();

  clearChildren(els.noteGrid);
  visible.forEach(function (note) {
    els.noteGrid.appendChild(createNoteCard(note));
  });

  els.emptyMessage.textContent = getEmptyMessage();
  els.emptyMessage.classList.toggle('hidden', visible.length > 0);
}

// Show the inline composer used to create a note.
function openQuickComposer() {
  els.quickComposer.classList.add('is-open');
  els.quickForm.classList.remove('hidden');
  els.createBtn.classList.add('hidden');
  els.createBtn.setAttribute('aria-expanded', 'true');
  els.quickTitle.focus();
}

// Collapse the composer and clear its draft after it has been saved or discarded.
function closeQuickComposer() {
  els.quickComposer.classList.remove('is-open');
  els.quickForm.classList.add('hidden');
  els.createBtn.classList.remove('hidden');
  els.createBtn.setAttribute('aria-expanded', 'false');
  els.quickTitle.value = '';
  els.quickContent.value = '';
}

function isQuickComposerOpen() {
  return els.quickComposer.classList.contains('is-open');
}

// Move keyboard focus to one button on a note's card ("open" is the card
// itself), or to the composer prompt if that card is not on screen.
// Used after a redraw, because redrawing replaces the focused element.
function focusCard(id, action) {
  const button = els.noteGrid.querySelector(
    '.note-card[data-id="' + id + '"] [data-action="' + (action || 'open') + '"]');
  if (button) {
    button.focus();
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
  // A new note starts in the category being viewed, if there is one.
  const startCategory = CATEGORIES.includes(currentView) ? currentView : CATEGORIES[0];
  els.categorySelect.value = note ? note.category : startCategory;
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

// Open an existing note in the editor.
function editNote(id) {
  const note = findNote(id);
  if (note) {
    openEditor(note);
  }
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

// ---------- Delete confirmation ----------

// Is the "Delete?" dialog on screen right now?
function isConfirmOpen() {
  return !els.confirmOverlay.classList.contains('hidden');
}

// Ask the user to confirm deleting a note.
function openConfirm(id) {
  const note = findNote(id);
  if (!note) {
    return;
  }
  pendingDeleteId = id;
  els.confirmMessage.textContent = 'Delete "' + note.title + '"? This cannot be undone.';
  els.confirmOverlay.classList.remove('hidden');
  els.app.inert = true;
  els.editorOverlay.inert = true; // the editor may be open underneath
  els.confirmOverlay.querySelector('[data-action="cancel"]').focus();
}

// Hide the "Delete?" dialog.
function closeConfirm() {
  pendingDeleteId = null;
  els.confirmOverlay.classList.add('hidden');
  els.editorOverlay.inert = false;
  els.app.inert = isEditorOpen();
}

// ---------- Word counter ----------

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

// ---------- Status message ----------

// Timer that hides the status message again.
let statusTimer = null;

// Show a short message at the bottom of the screen for a few seconds.
function showStatus(message) {
  els.status.textContent = message;
  els.status.classList.remove('hidden');

  clearTimeout(statusTimer);
  statusTimer = setTimeout(function () {
    els.status.classList.add('hidden');
  }, 4000);
}
