import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import axios from "axios";

const API_URL = "http://localhost:3001";
const api = axios.create({ baseURL: API_URL });
const NotesContext = createContext(null);

function getMessage(error) {
  if (!error.response) {
    return "Cannot reach JSON Server. Start it with: npx json-server --watch db.json --port 3001";
  }
  return error.response.data?.message || "The request failed. Please try again.";
}

export function NotesProvider({ children }) {
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchNotes = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get("/notes");
      setNotes(response.data);
    } catch (err) {
      const message = getMessage(err);
      setError(message);
      throw new Error(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchNotes().catch(() => {});
  }, [fetchNotes]);

  const createNote = useCallback(async (note) => {
    setLoading(true);
    setError(null);
    const now = new Date().toISOString();
    try {
      const response = await api.post("/notes", {
        ...note,
        createdAt: now,
        updatedAt: now,
      });
      setNotes((current) => [response.data, ...current]);
      return response.data;
    } catch (err) {
      const message = getMessage(err);
      setError(message);
      throw new Error(message);
    } finally {
      setLoading(false);
    }
  }, []);

  const updateNote = useCallback(async (id, updates) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.patch(`/notes/${id}`, {
        ...updates,
        updatedAt: new Date().toISOString(),
      });
      setNotes((current) => current.map((note) => note.id === id ? response.data : note));
      return response.data;
    } catch (err) {
      const message = getMessage(err);
      setError(message);
      throw new Error(message);
    } finally {
      setLoading(false);
    }
  }, []);

  const deleteNote = useCallback(async (id) => {
    setLoading(true);
    setError(null);
    try {
      await api.delete(`/notes/${id}`);
      setNotes((current) => current.filter((note) => note.id !== id));
    } catch (err) {
      const message = getMessage(err);
      setError(message);
      throw new Error(message);
    } finally {
      setLoading(false);
    }
  }, []);

  const toggleArchive = useCallback(async (id) => {
    const note = notes.find((item) => item.id === id);
    if (!note) throw new Error("Note not found.");
    return updateNote(id, { archived: !note.archived });
  }, [notes, updateNote]);

  const searchNotes = useCallback((query) => {
    const value = query.trim().toLowerCase();
    if (!value) return notes;
    return notes.filter((note) =>
      note.title.toLowerCase().includes(value)
      || note.content.toLowerCase().includes(value)
      || (note.tags || []).some((tag) => tag.toLowerCase().includes(value)),
    );
  }, [notes]);

  const value = useMemo(() => ({
    notes, loading, error, createNote, updateNote, deleteNote,
    toggleArchive, searchNotes, fetchNotes,
  }), [notes, loading, error, createNote, updateNote, deleteNote, toggleArchive, searchNotes, fetchNotes]);

  return <NotesContext.Provider value={value}>{children}</NotesContext.Provider>;
}

export function useNotes() {
  const context = useContext(NotesContext);
  if (!context) throw new Error("useNotes must be used inside NotesProvider");
  return context;
}
