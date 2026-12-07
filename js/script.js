/*
 * script.js
 * Starts the app and connects user actions to the code: every event
 * listener is registered here.
 * Depends on: notes.js (createNote), ui.js (els, renderNotes, openEditor,
 *             closeEditor, readEditor, updateWordCount).
 */

// "Create Note" button: open an empty editor.
function handleCreateClick() {
  openEditor(null);
}

// Close the editor without saving and put keyboard focus back on the page.
function cancelEditor() {
  closeEditor();
  els.createBtn.focus();
}

// Save button (or Enter in the title): the form's submit event.
// Creates the note, closes the editor and redraws the dashboard.
function handleEditorSubmit(event) {
  event.preventDefault(); // stop the browser from reloading the page

  const note = createNote(readEditor());
  closeEditor();
  renderNotes();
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

// Typing in the content box updates the word counter.
function handleContentInput() {
  updateWordCount();
}

// Escape closes the editor.
function handleKeydown(event) {
  if (event.key === 'Escape' && isEditorOpen()) {
    cancelEditor();
  }
}

// Attach every listener once, at startup.
function registerEventListeners() {
  els.createBtn.addEventListener('click', handleCreateClick);
  els.editorForm.addEventListener('submit', handleEditorSubmit);
  els.editorCancel.addEventListener('click', cancelEditor);
  els.editorOverlay.addEventListener('mousedown', handleEditorBackdrop);
  els.contentInput.addEventListener('input', handleContentInput);
  document.addEventListener('keydown', handleKeydown);
}

// Entry point.
function startApp() {
  registerEventListeners();
  renderNotes();
}

startApp();
