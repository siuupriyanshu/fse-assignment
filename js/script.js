/*
 * script.js
 * Starts the app and connects user actions to the code: every event
 * listener is registered here.
 * Depends on: notes.js (initNotes, saveNotes, createNote, updateNote,
 *             deleteNote, togglePin, toggleFavorite, archiveNote,
 *             getVisibleNotes),
 *             ui.js (els, renderNotes, the editor and confirm functions).
 *
 * Every handler follows the same pattern: change the data, save it, then
 * call renderNotes() to redraw the dashboard from the notes array.
 */

// Save the notes and redraw. Used after every change to a note, so
// nothing is lost when the page is refreshed.
function saveAndRender() {
  if (!saveNotes()) {
    showStatus('Could not save. Your browser storage is full or blocked.');
  }
  renderNotes();
}

// "Take a note" prompt: expand the inline composer.
function handleCreateClick() {
  openQuickComposer();
}

function handleMobileNavToggle() {
  setMobileNavOpen(!isMobileNavOpen());
}

function handleOutsideSidebarClick(event) {
  if (isMobileNavOpen() && !els.sidebar.contains(event.target)) {
    setMobileNavOpen(false);
  }
}

// Saving or closing the composer saves any non-empty draft as a new note.
function finishQuickNote() {
  const title = els.quickTitle.value;
  const content = els.quickContent.value;
  let note = null;

  if (title.trim() !== '' || content.trim() !== '') {
    const category = CATEGORIES.includes(currentView) ? currentView : CATEGORIES[0];
    note = createNote({
      title: title,
      content: content,
      category: category,
      color: 'none'
    });
    showNote(note);
  }

  closeQuickComposer();
  if (note) {
    saveAndRender();
    focusCard(note.id);
  } else {
    els.createBtn.focus();
  }
}

function handleQuickNoteSubmit(event) {
  event.preventDefault();
  finishQuickNote();
}

// One click listener for the whole sidebar navigation (event delegation):
// each button's data-view says which view to show.
function handleNavClick(event) {
  const item = event.target.closest('.nav-item');
  if (!item) {
    return;
  }
  currentView = item.dataset.view;
  renderNotes();
  setMobileNavOpen(false);
}

// The dashboard is filtered while the user types in the search box.
function handleSearchInput() {
  searchText = els.searchInput.value;
  renderNotes();
}

// After saving, make sure the saved note is on screen. If the current
// view or search would hide it, go back to All Notes with no search.
function showNote(note) {
  if (!getVisibleNotes(currentView, searchText).includes(note)) {
    currentView = 'all';
    searchText = '';
  }
}

// One click listener for the whole card grid (event delegation). Cards
// are created and destroyed all the time, so instead of giving each one
// its own listener, the grid catches the click and closest() works out
// which card and which button it landed on.
function handleGridClick(event) {
  const card = event.target.closest('.note-card');
  if (!card) {
    return;
  }
  const id = Number(card.dataset.id);
  const button = event.target.closest('[data-action]');
  const action = button ? button.dataset.action : 'open';

  if (action === 'pin') {
    togglePin(id);
  } else if (action === 'favorite') {
    toggleFavorite(id);
  } else if (action === 'archive') {
    archiveNote(id);
  } else if (action === 'delete') {
    openConfirm(id);
    return;
  } else {
    editNote(id); // a click anywhere else on the card opens it
    return;
  }

  // A toggle changed the note: save, redraw, then put focus back on the
  // same button (the redraw replaced it with a new element).
  saveAndRender();
  focusCard(id, action);
}

// Close the editor without saving and return focus to the note card or
// the collapsed composer prompt.
function cancelEditor() {
  const id = editingId;
  closeEditor();
  focusCard(id);
}

// Save button (or Enter in the title): the form's submit event.
// Creates or updates the note, closes the editor and redraws the dashboard.
function handleEditorSubmit(event) {
  event.preventDefault(); // stop the browser from reloading the page

  let note;
  if (editingId === null) {
    note = createNote(readEditor());
  } else {
    note = updateNote(editingId, readEditor());
  }
  showNote(note);
  closeEditor();
  saveAndRender();
  focusCard(note.id);
}

// Pressing the mouse on the dark backdrop closes the editor. mousedown is
// used instead of click so that selecting text and releasing the mouse
// outside the modal does not close it by accident.
function handleEditorBackdrop(event) {
  if (event.target === els.editorOverlay) {
    cancelEditor();
  }
}

// Delete button inside the editor: ask first.
function handleEditorDelete() {
  openConfirm(editingId);
}

// Answer "Cancel" in the delete dialog: close it and return focus.
function cancelConfirm() {
  const id = pendingDeleteId;
  closeConfirm();
  if (isEditorOpen()) {
    els.editorDelete.focus();
  } else {
    focusCard(id, 'delete');
  }
}

// Buttons in the delete dialog.
function handleConfirmClick(event) {
  const button = event.target.closest('[data-action]');
  if (!button) {
    return;
  }

  if (button.dataset.action === 'confirm-delete') {
    deleteNote(pendingDeleteId);
    closeConfirm();
    closeEditor(); // in case the deleted note was open in the editor
    saveAndRender();
    els.createBtn.focus();
  } else {
    cancelConfirm();
  }
}

// Pressing the mouse on the delete dialog's backdrop cancels it.
function handleConfirmBackdrop(event) {
  if (event.target === els.confirmOverlay) {
    cancelConfirm();
  }
}

// Typing in the content box updates the word counter.
function handleContentInput() {
  updateWordCount();
}

// Escape closes whatever is on top: the delete dialog first, then the editor.
function handleKeydown(event) {
  if (event.key !== 'Escape') {
    return;
  }
  if (isConfirmOpen()) {
    cancelConfirm();
  } else if (isEditorOpen()) {
    cancelEditor();
  } else if (isQuickComposerOpen()) {
    finishQuickNote();
  } else if (isMobileNavOpen()) {
    setMobileNavOpen(false);
  }
}

// Attach every listener once, at startup.
function registerEventListeners() {
  els.createBtn.addEventListener('click', handleCreateClick);
  els.mobileNavToggle.addEventListener('click', handleMobileNavToggle);
  els.quickForm.addEventListener('submit', handleQuickNoteSubmit);
  els.quickClose.addEventListener('click', finishQuickNote);
  els.navigation.addEventListener('click', handleNavClick);
  els.searchInput.addEventListener('input', handleSearchInput);
  els.noteGrid.addEventListener('click', handleGridClick);
  els.editorForm.addEventListener('submit', handleEditorSubmit);
  els.editorDelete.addEventListener('click', handleEditorDelete);
  els.confirmOverlay.addEventListener('click', handleConfirmClick);
  els.confirmOverlay.addEventListener('mousedown', handleConfirmBackdrop);
  els.editorCancel.addEventListener('click', cancelEditor);
  els.editorOverlay.addEventListener('mousedown', handleEditorBackdrop);
  els.contentInput.addEventListener('input', handleContentInput);
  document.addEventListener('keydown', handleKeydown);
  document.addEventListener('click', handleOutsideSidebarClick, true);
}

// Entry point: load the notes, connect the events, draw the page.
function startApp() {
  initNotes();
  registerEventListeners();
  renderNotes();
}

startApp();
