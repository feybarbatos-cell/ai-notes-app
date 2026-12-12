import { useEffect, useState } from "react";
import { api } from "./api";

export default function App() {
  const [notes, setNotes] = useState([]);
  const [selected, setSelected] = useState(null); // note being viewed
  const [editing, setEditing] = useState(null); // null | "new" | note object
  const [error, setError] = useState("");
  const [aiLoading, setAiLoading] = useState("");

  async function loadNotes() {
    try {
      setNotes(await api.list());
      setError("");
    } catch (e) {
      setError("Cannot reach the backend: " + e.message);
    }
  }

  useEffect(() => {
    loadNotes();
  }, []);

  async function handleSave(data) {
    try {
      if (editing === "new") {
        const created = await api.create(data);
        setSelected(created);
      } else {
        const updated = await api.update(editing.id, data);
        setSelected(updated);
      }
      setEditing(null);
      setError("");
      loadNotes();
    } catch (e) {
      setError(e.message);
    }
  }

  async function handleDelete(note) {
    if (!window.confirm(`Delete "${note.title}"? This cannot be undone.`)) return;
    try {
      await api.remove(note.id);
      setSelected(null);
      loadNotes();
    } catch (e) {
      setError(e.message);
    }
  }

  async function runAi(kind) {
    setAiLoading(kind);
    setError("");
    try {
      const updated = await api[kind](selected.id);
      setSelected(updated);
      loadNotes();
    } catch (e) {
      setError(e.message);
    } finally {
      setAiLoading("");
    }
  }

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="sidebar-head">
          <h1>AI Notes</h1>
          <button
            className="primary"
            onClick={() => {
              setSelected(null);
              setEditing("new");
            }}
          >
            + New
          </button>
        </div>
        {notes.length === 0 && <p className="muted">No notes yet.</p>}
        <ul className="note-list">
          {notes.map((n) => (
            <li
              key={n.id}
              className={selected && selected.id === n.id ? "active" : ""}
              onClick={() => {
                setEditing(null);
                setSelected(n);
              }}
            >
              <strong>{n.title}</strong>
              <span className="muted">
                {new Date(n.created_at + "Z").toLocaleDateString()}
              </span>
            </li>
          ))}
        </ul>
      </aside>

      <main className="main">
        {error && <div className="error">{error}</div>}

        {editing && (
          <NoteForm
            key={editing === "new" ? "new" : editing.id}
            initial={editing === "new" ? { title: "", content: "" } : editing}
            onSave={handleSave}
            onCancel={() => setEditing(null)}
          />
        )}

        {!editing && selected && (
          <NoteView
            note={selected}
            aiLoading={aiLoading}
            onEdit={() => setEditing(selected)}
            onDelete={() => handleDelete(selected)}
            onSummarize={() => runAi("summarize")}
            onTags={() => runAi("tags")}
          />
        )}

        {!editing && !selected && (
          <p className="muted">Select a note or create a new one.</p>
        )}
      </main>
    </div>
  );
}

function NoteForm({ initial, onSave, onCancel }) {
  const [title, setTitle] = useState(initial.title);
  const [content, setContent] = useState(initial.content);

  function submit(e) {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    onSave({ title: title.trim(), content: content.trim() });
  }

  return (
    <div className="card">
      <h2>{initial.id ? "Edit note" : "New note"}</h2>
      <input
        placeholder="Title"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />
      <textarea
        rows={10}
        placeholder="Write your note..."
        value={content}
        onChange={(e) => setContent(e.target.value)}
      />
      <div className="row">
        <button className="primary" onClick={submit}>
          Save
        </button>
        <button onClick={onCancel}>Cancel</button>
      </div>
    </div>
  );
}

function NoteView({ note, aiLoading, onEdit, onDelete, onSummarize, onTags }) {
  return (
    <div className="card">
      <h2>{note.title}</h2>
      <p className="content">{note.content}</p>

      <div className="row">
        <button onClick={onEdit}>Edit</button>
        <button className="danger" onClick={onDelete}>
          Delete
        </button>
      </div>

      <hr />

      <div className="row">
        <button onClick={onSummarize} disabled={!!aiLoading}>
          {aiLoading === "summarize" ? "Summarizing..." : "Summarize"}
        </button>
        <button onClick={onTags} disabled={!!aiLoading}>
          {aiLoading === "tags" ? "Generating..." : "Generate tags"}
        </button>
      </div>

      {aiLoading && (
        <p className="muted">AI is working, this can take a few seconds...</p>
      )}

      {note.summary && (
        <div className="ai-box">
          <strong>Summary</strong>
          <p>{note.summary}</p>
        </div>
      )}

      {note.tags && (
        <div className="ai-box">
          <strong>Tags</strong>
          <p>
            {note.tags.split(",").map((t) => (
              <span className="tag" key={t}>
                {t.trim()}
              </span>
            ))}
          </p>
        </div>
      )}
    </div>
  );
}