import { useCallback, useEffect, useState } from "react";
import type { Folder, Note, NoteColor, Theme } from "./notes-types";

const NOTES_KEY = "lovable.notes.v1";
const FOLDERS_KEY = "lovable.folders.v1";
const THEME_KEY = "lovable.theme.v1";
const ACTIVE_KEY = "lovable.activeNote.v1";

function uid() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

function readLS<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeLS<T>(key: string, value: T) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* ignore */
  }
}

function seed(): { notes: Note[]; folders: Folder[] } {
  const f1: Folder = { id: uid(), name: "Personal", parentId: null };
  const f2: Folder = { id: uid(), name: "Work", parentId: null };
  const f3: Folder = { id: uid(), name: "Projects", parentId: f2.id };
  const now = Date.now();
  const notes: Note[] = [
    {
      id: uid(),
      title: "Welcome to Prism Notes",
      content: `# Welcome to Prism Notes ✨

A premium markdown editor with a **3D animated sidebar**.

## Features
- Split-pane markdown editor with live preview
- Monaco editor with syntax highlighting
- 3D floating note cards in the sidebar
- Fuzzy search, tags, folders, color labels
- Auto-save every 30 seconds
- Export to PDF or ZIP
- Dark / Light / Sepia themes

## Try it
1. Click a 3D card in the sidebar to switch notes
2. Press \`Ctrl+S\` to save
3. Press \`Ctrl+P\` to toggle preview

\`\`\`js
const hello = "world";
console.log(hello);
\`\`\`

> Tip: drag notes in the list to reorder them.
`,
      color: "violet",
      tags: ["welcome", "guide"],
      folderId: f1.id,
      createdAt: now,
      updatedAt: now,
      order: 0,
    },
    {
      id: uid(),
      title: "Roadmap",
      content: `# Roadmap\n\n- [x] 3D sidebar\n- [x] Live preview\n- [ ] Sync across devices\n`,
      color: "blue",
      tags: ["planning"],
      folderId: f2.id,
      createdAt: now,
      updatedAt: now,
      order: 1,
    },
    {
      id: uid(),
      title: "Ideas",
      content: `# Ideas\n\n| Idea | Priority |\n| --- | --- |\n| Voice notes | High |\n| Graph view | Medium |\n`,
      color: "amber",
      tags: ["brainstorm"],
      folderId: f3.id,
      createdAt: now,
      updatedAt: now,
      order: 2,
    },
  ];
  return { notes, folders: [f1, f2, f3] };
}

export function useNotesStore() {
  const [hydrated, setHydrated] = useState(false);
  const [notes, setNotes] = useState<Note[]>([]);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [theme, setThemeState] = useState<Theme>("dark");

  useEffect(() => {
    let n = readLS<Note[]>(NOTES_KEY, []);
    let f = readLS<Folder[]>(FOLDERS_KEY, []);
    if (n.length === 0) {
      const s = seed();
      n = s.notes;
      f = s.folders;
      writeLS(NOTES_KEY, n);
      writeLS(FOLDERS_KEY, f);
    }
    setNotes(n);
    setFolders(f);
    const t = readLS<Theme>(THEME_KEY, "dark");
    setThemeState(t);
    const a = readLS<string | null>(ACTIVE_KEY, n[0]?.id ?? null);
    setActiveId(a ?? n[0]?.id ?? null);
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) writeLS(NOTES_KEY, notes);
  }, [notes, hydrated]);
  useEffect(() => {
    if (hydrated) writeLS(FOLDERS_KEY, folders);
  }, [folders, hydrated]);
  useEffect(() => {
    if (hydrated && activeId) writeLS(ACTIVE_KEY, activeId);
  }, [activeId, hydrated]);

  useEffect(() => {
    if (typeof document === "undefined") return;
    const root = document.documentElement;
    root.classList.remove("dark", "sepia");
    if (theme === "dark") root.classList.add("dark");
    if (theme === "sepia") root.classList.add("sepia");
    if (hydrated) writeLS(THEME_KEY, theme);
  }, [theme, hydrated]);

  const setTheme = (t: Theme) => setThemeState(t);

  const createNote = useCallback((folderId: string | null = null) => {
    const now = Date.now();
    const id = uid();
    const newNote: Note = {
      id,
      title: "Untitled",
      content: "# Untitled\n\nStart writing...",
      color: "slate",
      tags: [],
      folderId,
      createdAt: now,
      updatedAt: now,
      order: 0,
    };
    setNotes((prev) => [newNote, ...prev.map((n) => ({ ...n, order: n.order + 1 }))]);
    setActiveId(id);
    return id;
  }, []);

  const updateNote = useCallback((id: string, patch: Partial<Note>) => {
    setNotes((prev) =>
      prev.map((n) => (n.id === id ? { ...n, ...patch, updatedAt: Date.now() } : n)),
    );
  }, []);

  const deleteNote = useCallback(
    (id: string) => {
      setNotes((prev) => prev.filter((n) => n.id !== id));
      setActiveId((cur) => {
        if (cur !== id) return cur;
        const remaining = notes.filter((n) => n.id !== id);
        return remaining[0]?.id ?? null;
      });
    },
    [notes],
  );

  const reorderNotes = useCallback((ordered: Note[]) => {
    setNotes(ordered.map((n, i) => ({ ...n, order: i })));
  }, []);

  const setColor = useCallback(
    (id: string, color: NoteColor) => updateNote(id, { color }),
    [updateNote],
  );

  const addFolder = useCallback((name: string, parentId: string | null = null) => {
    const f: Folder = { id: uid(), name, parentId };
    setFolders((prev) => [...prev, f]);
    return f.id;
  }, []);

  const renameFolder = useCallback(
    (id: string, name: string) => setFolders((prev) => prev.map((f) => (f.id === id ? { ...f, name } : f))),
    [],
  );

  const deleteFolder = useCallback((id: string) => {
    setFolders((prev) => prev.filter((f) => f.id !== id));
    setNotes((prev) => prev.map((n) => (n.folderId === id ? { ...n, folderId: null } : n)));
  }, []);

  return {
    hydrated,
    notes,
    folders,
    activeId,
    setActiveId,
    theme,
    setTheme,
    createNote,
    updateNote,
    deleteNote,
    reorderNotes,
    setColor,
    addFolder,
    renameFolder,
    deleteFolder,
  };
}
