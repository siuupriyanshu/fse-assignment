/*
 * notes.js
 * The data layer: the notes array and every function that reads or
 * changes it. Nothing in this file touches the page.
 * Depends on: nothing.
 */

// The fixed lists a note's category and color are chosen from.
const CATEGORIES = ['Personal', 'Study', 'Work'];
const COLORS = ['none', 'yellow', 'green', 'blue', 'pink', 'purple'];

// Every note in the app. Each one looks like:
// { id, title, content, category, color, pinned, favorite, archived, createdAt }
let notes = [];

// ---------- Helpers ----------

// Find a note by its id. Returns null if there is no such note.
function findNote(id) {
  return notes.find(function (note) {
    return note.id === id;
  }) || null;
}

// The next free id: one more than the highest id in use.
function getNextId() {
  let highest = 0;
  notes.forEach(function (note) {
    if (note.id > highest) {
      highest = note.id;
    }
  });
  return highest + 1;
}

// Trim a title and use "Untitled" when it is empty.
function cleanTitle(title) {
  const trimmed = String(title || '').trim();
  return trimmed === '' ? 'Untitled' : trimmed;
}

// Return the category if it is a known one, otherwise the first category.
function pickCategory(category) {
  return CATEGORIES.includes(category) ? category : CATEGORIES[0];
}

// Return the color if it is a known one, otherwise "none".
function pickColor(color) {
  return COLORS.includes(color) ? color : 'none';
}

// ---------- Changing notes ----------

// Create a new note from the editor's values and add it to the list.
// details = { title, content, category, color, pinned, favorite }
function createNote(details) {
  const note = {
    id: getNextId(),
    title: cleanTitle(details.title),
    content: details.content || '',
    category: pickCategory(details.category),
    color: pickColor(details.color),
    pinned: Boolean(details.pinned),
    favorite: Boolean(details.favorite),
    archived: false,
    createdAt: new Date()
  };
  notes.push(note);
  return note;
}

// Replace an existing note's values with the editor's values.
function updateNote(id, details) {
  const note = findNote(id);
  if (!note) {
    return null;
  }
  note.title = cleanTitle(details.title);
  note.content = details.content || '';
  note.category = pickCategory(details.category);
  note.color = pickColor(details.color);
  note.pinned = Boolean(details.pinned);
  note.favorite = Boolean(details.favorite);
  return note;
}

// Pin a note to the top of the dashboard, or unpin it.
function togglePin(id) {
  const note = findNote(id);
  if (note) {
    note.pinned = !note.pinned;
  }
}

// Add a note to the favorites, or remove it.
function toggleFavorite(id) {
  const note = findNote(id);
  if (note) {
    note.favorite = !note.favorite;
  }
}

// Move a note to the archive, or bring it back if it is already there.
// Archived notes are kept, but hidden from every view except Archive.
function archiveNote(id) {
  const note = findNote(id);
  if (note) {
    note.archived = !note.archived;
  }
}

// Remove a note for good.
function deleteNote(id) {
  notes = notes.filter(function (note) {
    return note.id !== id;
  });
}

// ---------- Reading notes ----------

// Keep only the notes whose title or content contains the search text,
// ignoring upper and lower case. An empty search keeps everything.
function searchNotes(list, query) {
  const text = query.trim().toLowerCase();
  if (text === '') {
    return list;
  }
  return list.filter(function (note) {
    return note.title.toLowerCase().includes(text) ||
      note.content.toLowerCase().includes(text);
  });
}

// Keep only the notes that belong in a sidebar view. `view` is "all",
// "favorites", "archive" or a category name such as "Study".
// Archived notes appear only in the Archive view.
function filterNotes(list, view) {
  return list.filter(function (note) {
    if (view === 'archive') {
      return note.archived;
    }
    if (note.archived) {
      return false;
    }
    if (view === 'all') {
      return true;
    }
    if (view === 'favorites') {
      return note.favorite;
    }
    return note.category === view;
  });
}

// Put notes in display order: pinned notes first, then newest first.
// slice() copies the list first, so the original array keeps its order.
function sortNotes(list) {
  return list.slice().sort(function (a, b) {
    if (a.pinned !== b.pinned) {
      return a.pinned ? -1 : 1;
    }
    return (b.createdAt - a.createdAt) || (b.id - a.id);
  });
}

// The notes to show on the dashboard: filter by view, then search inside
// that view, then sort.
function getVisibleNotes(view, query) {
  return sortNotes(searchNotes(filterNotes(notes, view), query));
}
