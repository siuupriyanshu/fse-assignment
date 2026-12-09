# NoteSpace

A personal note management web app with a minimal interface, built with plain HTML, CSS and JavaScript. No frameworks, no libraries and no build step.

## Running it

Open `index.html` in a browser. No server or installation is needed.

Notes are saved in the browser's localStorage, so they are still there after a refresh. Three sample notes are added on the first visit.

## Features

| Feature | Description |
|---|---|
| Create notes | Create a note with a title and content |
| Edit notes | Click a card to open it in the editor |
| Delete notes | Delete from the card or the editor, after an in-page confirmation |
| Search | Filter notes by title or content while typing |
| Categories | Personal, Study and Work |
| Pin notes | Pinned notes stay at the top of every view |
| Favorites | Mark notes as favorites and list them in their own view |
| Archive | Move notes out of the dashboard, and bring them back from the Archive view |
| Color labels | Six soft colors for note cards |
| Word counter | Live word and character count in the editor |

The dashboard has a collapsible “Take a note” composer and a responsive card grid; selecting a card opens it in the editor. The desktop sidebar collapses to an icon rail and expands on hover or keyboard focus; on small screens it becomes a compact menu that opens on tap. Cards stack in one column under 768px, and the editor fills the screen.

## Project structure

```
├── index.html            Page structure: sidebar, dashboard, editor, dialogs
├── css/
│   ├── style.css         Base styles and components, with design tokens as CSS variables
│   └── responsive.css    Media queries only
├── js/
│   ├── notes.js          Data: the notes array, note functions, localStorage
│   ├── ui.js             Display: rendering cards, the editor, the word counter
│   └── script.js         Startup and event listeners
└── assets/
    └── icons/            SVG icons
```

The scripts are loaded with plain `<script>` tags in the order `notes.js`, `ui.js`, `script.js`. ES modules are not used, because they do not work when a page is opened directly from disk.

## How it works

All notes live in one array. Each note is a plain object:

```js
{
    id: 1,
    title: "JavaScript DOM",
    content: "Learn event bubbling...",
    category: "Study",
    color: "yellow",
    pinned: false,
    favorite: false,
    archived: false,
    createdAt: new Date()
}
```

Every user action follows the same three steps:

1. An event handler in `script.js` changes the data by calling a function in `notes.js`.
2. The notes are saved to localStorage.
3. `renderNotes()` in `ui.js` redraws the dashboard from the notes array.

Because the page is always redrawn from the data, the screen and the data cannot get out of step.

### Main functions

| Function | File | Responsibility |
|---|---|---|
| `createNote()` | `notes.js` | Create a new note |
| `deleteNote()` | `notes.js` | Delete a note |
| `searchNotes()` | `notes.js` | Keep notes whose title or content matches the search |
| `filterNotes()` | `notes.js` | Keep notes that belong in the selected view or category |
| `togglePin()` | `notes.js` | Pin or unpin a note |
| `toggleFavorite()` | `notes.js` | Add or remove a favorite |
| `archiveNote()` | `notes.js` | Archive a note, or bring it back |
| `renderNotes()` | `ui.js` | Draw the dashboard from the notes array |
| `editNote()` | `ui.js` | Open an existing note in the editor |
| `updateWordCount()` | `ui.js` | Update the word and character count |

### Event delegation

Note cards are created and removed all the time, so they do not each get their own listener. One `click` listener on the card grid handles every card and every card button: it uses `closest()` to find which card was clicked, and the button's `data-action` attribute to find which action was asked for. The sidebar navigation and the delete dialog work the same way.

### Safety

Note text is always placed on the page with `textContent`, never as HTML. Anything typed or pasted into a note, including HTML tags or scripts, is shown as plain text and cannot run.

Data loaded from localStorage is checked and repaired before use, and storage errors show a short message instead of breaking the app.

## Scope

This is a standalone frontend project. It does not include user accounts, cloud sync, collaboration, a backend or rich-text editing.

## Possible improvements

- Custom categories that the user can add, rename and delete
- Undo for delete and archive
- Export and import of notes as a JSON file
