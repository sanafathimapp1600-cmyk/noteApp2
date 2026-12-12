import { useMemo, useState } from "react";
import "./App.css";
import { useNotes } from "./NotesContext";

function App() {
  const {
    notes, loading, error: serverError, createNote, updateNote,
    deleteNote, toggleArchive, searchNotes, fetchNotes,
  } = useNotes();

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [tags, setTags] = useState("");
  const [color, setColor] = useState("yellow");
  const [error, setError] = useState("");
  const [editId, setEditId] = useState(null);
  const [search, setSearch] = useState("");
  const [showArchived, setShowArchived] = useState(false);
  const [toast, setToast] = useState("");

  const filteredNotes = useMemo(
    () => searchNotes(search).filter((note) => note.archived === showArchived),
    [searchNotes, search, showArchived],
  );

  function showToast(message) {
    setToast(message);
    window.setTimeout(() => setToast(""), 2500);
  }

  function clearForm() {
    setTitle("");
    setContent("");
    setTags("");
    setColor("yellow");
    setEditId(null);
    setError("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const cleanTitle = title.trim();
    const cleanContent = content.trim();

    if (!cleanContent) {
      setError("Content is required");
      return;
    }
    if (cleanTitle.length > 100) {
      setError("Title must be 100 characters or fewer");
      return;
    }

    const cleanTags = [...new Set(tags.split(",").map((tag) => tag.trim()).filter(Boolean))];
    const duplicate = notes.some((note) =>
      note.title.trim() === cleanTitle
      && note.content.trim() === cleanContent
      && note.id !== editId,
    );
    if (duplicate) {
      setError("This note already exists");
      return;
    }

    try {
      if (editId !== null) {
        await updateNote(editId, { title: cleanTitle, content: cleanContent, color, tags: cleanTags });
        showToast("Note updated");
      } else {
        await createNote({
          title: cleanTitle,
          content: cleanContent,
          color,
          tags: cleanTags,
          archived: false,
          stock: 0,
        });
        showToast("Note added");
      }
      clearForm();
    } catch (err) {
      setError(err.message);
      showToast(err.message);
    }
  }

  function handleEdit(note) {
    setTitle(note.title);
    setContent(note.content);
    setTags((note.tags || []).join(", "));
    setColor(note.color || "yellow");
    setEditId(note.id);
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleDelete(id) {
    if (!window.confirm("Are you sure you want to delete this note?")) return;
    try {
      await deleteNote(id);
      showToast("Note deleted");
    } catch (err) {
      showToast(err.message);
    }
  }

  async function handleArchive(note) {
    try {
      await toggleArchive(note.id);
      showToast(note.archived ? "Note restored" : "Note archived");
    } catch (err) {
      showToast(err.message);
    }
  }

  return (
    <div className="app">
      <h1>My Notes</h1>

      <form onSubmit={handleSubmit} className="note-form">
        <input
          type="text"
          placeholder="Enter note title (optional)"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          maxLength={100}
        />
        <textarea
          placeholder="Write your note..."
          value={content}
          onChange={(event) => setContent(event.target.value)}
        />
        <input
          type="text"
          placeholder="..."
          value={tags}
          onChange={(event) => setTags(event.target.value)}
        />
        <label>
          Note color{" "}
          <select value={color} onChange={(event) => setColor(event.target.value)}>
            <option value="yellow">Yellow</option>
            <option value="pink">Pink</option>
            <option value="blue">Blue</option>
            <option value="green">Green</option>
            <option value="purple">Purple</option>
          </select>
        </label>

        {(error || serverError) && <p className="error">{error || serverError}</p>}

        <button type="submit" disabled={loading}>
          {loading ? "Saving…" : editId !== null ? "Update Note" : "Add Note"}
        </button>
        {editId !== null && (
          <button type="button" onClick={clearForm}>Cancel</button>
        )}
      </form>

      <input
        type="text"
        placeholder="Search notes..."
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        className="search"
      />
      <button type="button" onClick={() => setShowArchived((value) => !value)}>
        {showArchived ? "Show active notes" : "Show archived notes"}
      </button>

      {loading && notes.length === 0 ? (
        <p>Loading notes…</p>
      ) : serverError ? (
        <p className="error">
          {serverError}{" "}
          <button type="button" onClick={() => fetchNotes().catch(() => {})}>Retry</button>
        </p>
      ) : (
        <div className="notes-container">
          {filteredNotes.length === 0 ? (
            <p>No notes found</p>
          ) : (
            filteredNotes.map((note) => (
              <div className={`note-card ${note.color || ""}`} key={note.id}>
                <h3>{note.title || "Untitled"}</h3>
                <p>{note.content}</p>
                {note.tags?.length > 0 && <p>Tags: {note.tags.join(", ")}</p>}
                <small>Created: {new Date(note.createdAt).toLocaleString()}</small>
                {note.updatedAt && note.updatedAt !== note.createdAt && (
                  <small>Updated: {new Date(note.updatedAt).toLocaleString()}</small>
                )}
                <div className="note-buttons">
                  <button type="button" onClick={() => handleEdit(note)}>Edit</button>
                  <button type="button" onClick={() => handleArchive(note)}>
                    {note.archived ? "Restore" : "Archive"}
                  </button>
                  <button type="button" onClick={() => handleDelete(note.id)}>Delete</button>
                </div>
              </div>
            ))
          )}
        </div>
      )}
      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}

export default App;
