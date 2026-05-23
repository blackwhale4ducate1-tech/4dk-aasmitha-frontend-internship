import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Fuse from "fuse.js";
import {
  Download,
  FileDown,
  Keyboard,
  Moon,
  Plus,
  Search,
  Sun,
  Eye,
  EyeOff,
  Sparkles,
  Folder as FolderIcon,
  FolderPlus,
} from "lucide-react";
import { toast } from "sonner";
import { useNotesStore } from "@/lib/notes-store";
import type { Note, Theme } from "@/lib/notes-types";
import { ThreeSidebar } from "./ThreeSidebar";
import { NoteEditor } from "./NoteEditor";
import { NoteList } from "./NoteList";
import { ShortcutsDialog } from "./ShortcutsDialog";
import { MarkdownPreview } from "./MarkdownPreview";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const AUTO_SAVE_MS = 30_000;

function wordCount(s: string) {
  return s.trim() ? s.trim().split(/\s+/).length : 0;
}

export function NotesApp() {
  const store = useNotesStore();
  const {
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
  } = store;

  const [search, setSearch] = useState("");
  const [tagFilter, setTagFilter] = useState<string>("__all__");
  const [folderFilter, setFolderFilter] = useState<string>("__all__");
  const [showPreview, setShowPreview] = useState(true);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [lastSaved, setLastSaved] = useState<number | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const activeNote = useMemo(
    () => notes.find((n) => n.id === activeId) ?? null,
    [notes, activeId],
  );

  const allTags = useMemo(() => {
    const s = new Set<string>();
    notes.forEach((n) => n.tags.forEach((t) => s.add(t)));
    return [...s];
  }, [notes]);

  const filteredNotes = useMemo(() => {
    let arr = [...notes].sort((a, b) => a.order - b.order);
    if (tagFilter !== "__all__") arr = arr.filter((n) => n.tags.includes(tagFilter));
    if (folderFilter !== "__all__")
      arr = arr.filter((n) => (folderFilter === "__none__" ? !n.folderId : n.folderId === folderFilter));
    if (search.trim()) {
      const fuse = new Fuse(arr, {
        keys: ["title", "content", "tags"],
        threshold: 0.4,
      });
      arr = fuse.search(search).map((r) => r.item);
    }
    return arr;
  }, [notes, search, tagFilter, folderFilter]);

  // auto-save heartbeat
  useEffect(() => {
    if (!hydrated) return;
    const id = setInterval(() => {
      setLastSaved(Date.now());
    }, AUTO_SAVE_MS);
    return () => clearInterval(id);
  }, [hydrated]);

  // mark saved on any update (debounced via updatedAt)
  useEffect(() => {
    if (!activeNote) return;
    setLastSaved(activeNote.updatedAt);
  }, [activeNote?.updatedAt]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleExportPDF = useCallback(async () => {
    if (!activeNote) return;
    const [{ default: jsPDF }, { default: html2canvas }] = await Promise.all([
      import("jspdf"),
      import("html2canvas"),
    ]);
    const node = document.getElementById("preview-export-target");
    if (!node) {
      toast.error("Preview unavailable for export");
      return;
    }
    toast.message("Exporting PDF…");
    const canvas = await html2canvas(node, {
      backgroundColor: theme === "dark" ? "#0a0a14" : "#ffffff",
      scale: 2,
    });
    const img = canvas.toDataURL("image/png");
    const pdf = new jsPDF({ unit: "px", format: [canvas.width, canvas.height] });
    pdf.addImage(img, "PNG", 0, 0, canvas.width, canvas.height);
    pdf.save(`${activeNote.title || "note"}.pdf`);
    toast.success("PDF exported");
  }, [activeNote, theme]);

  const handleExportZip = useCallback(async () => {
    const { default: JSZip } = await import("jszip");
    const zip = new JSZip();
    notes.forEach((n) => {
      const safe = n.title.replace(/[^a-z0-9-_ ]/gi, "_") || "untitled";
      zip.file(`${safe}-${n.id.slice(0, 6)}.md`, n.content);
    });
    const blob = await zip.generateAsync({ type: "blob" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "prism-notes.zip";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("All notes exported");
  }, [notes]);

  // keyboard shortcuts
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      if (!mod) return;
      if (e.key === "s") {
        e.preventDefault();
        setLastSaved(Date.now());
        toast.success("Saved");
      } else if (e.key === "p") {
        e.preventDefault();
        setShowPreview((v) => !v);
      } else if (e.key === "n") {
        e.preventDefault();
        createNote();
      } else if (e.key === "k") {
        e.preventDefault();
        searchRef.current?.focus();
      } else if (e.key === "/") {
        e.preventDefault();
        setShortcutsOpen(true);
      } else if (e.key === "e") {
        e.preventDefault();
        handleExportPDF();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [createNote, handleExportPDF]);

  if (!hydrated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-muted-foreground">
        Loading…
      </div>
    );
  }

  const lastSavedLabel = lastSaved
    ? `Saved ${new Date(lastSaved).toLocaleTimeString()}`
    : "Not yet saved";

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-background text-foreground">
      {/* Sidebar */}
      <aside className="relative flex w-[340px] shrink-0 flex-col border-r border-border bg-sidebar/80">
        {/* 3D layer */}
        <div className="pointer-events-none absolute inset-0 opacity-60">
          <ThreeSidebar
            notes={notes}
            activeId={activeId}
            onSelect={(id) => setActiveId(id)}
          />
        </div>
        {/* Foreground UI */}
        <div className="relative z-10 flex h-full flex-col bg-gradient-to-b from-sidebar/30 via-sidebar/70 to-sidebar/95 backdrop-blur-sm">
          <div className="flex items-center justify-between px-4 py-3">
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-primary" />
              <h1 className="font-semibold tracking-tight">Prism Notes</h1>
            </div>
            <Button
              size="sm"
              variant="ghost"
              className="h-8 w-8 p-0"
              onClick={() => createNote(folderFilter !== "__all__" && folderFilter !== "__none__" ? folderFilter : null)}
              title="New note (Ctrl+N)"
            >
              <Plus className="h-4 w-4" />
            </Button>
          </div>
          <div className="space-y-2 px-3">
            <div className="relative">
              <Search className="absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                ref={searchRef}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search notes…"
                className="h-8 pl-7 text-sm"
              />
            </div>
            <div className="flex gap-2">
              <Select value={tagFilter} onValueChange={setTagFilter}>
                <SelectTrigger className="h-8 flex-1 text-xs">
                  <SelectValue placeholder="Tag" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__all__">All tags</SelectItem>
                  {allTags.map((t) => (
                    <SelectItem key={t} value={t}>
                      #{t}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={folderFilter} onValueChange={setFolderFilter}>
                <SelectTrigger className="h-8 flex-1 text-xs">
                  <SelectValue placeholder="Folder" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__all__">All folders</SelectItem>
                  <SelectItem value="__none__">No folder</SelectItem>
                  {folders.map((f) => {
                    const parent = folders.find((p) => p.id === f.parentId);
                    return (
                      <SelectItem key={f.id} value={f.id}>
                        {parent ? `${parent.name} / ${f.name}` : f.name}
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
              <Button
                size="sm"
                variant="ghost"
                className="h-8 w-8 p-0"
                title="New folder"
                onClick={() => {
                  const name = window.prompt("Folder name");
                  if (name) addFolder(name.trim());
                }}
              >
                <FolderPlus className="h-4 w-4" />
              </Button>
            </div>
          </div>
          <div className="mt-3 flex-1 overflow-y-auto px-2 pb-3">
            <NoteList
              notes={filteredNotes}
              activeId={activeId}
              onSelect={(id) => setActiveId(id)}
              onReorder={(ordered) => {
                // merge ordered subset back into full list ordering
                const inSet = new Set(ordered.map((n) => n.id));
                const others = notes.filter((n) => !inSet.has(n.id));
                reorderNotes([...ordered, ...others]);
              }}
              onDelete={deleteNote}
              onSetColor={setColor}
            />
            {filteredNotes.length === 0 && (
              <div className="px-4 py-8 text-center text-xs text-muted-foreground">
                No notes match.
              </div>
            )}
          </div>
          <div className="border-t border-border/60 px-3 py-2">
            <FolderTree folders={folders} />
          </div>
        </div>
      </aside>

      {/* Main */}
      <main className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between gap-2 border-b border-border bg-card/40 px-4 py-2 backdrop-blur">
          <div className="text-xs text-muted-foreground">{lastSavedLabel}</div>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              className="h-8"
              onClick={() => setShowPreview((v) => !v)}
              title="Toggle preview (Ctrl+P)"
            >
              {showPreview ? (
                <EyeOff className="mr-1 h-4 w-4" />
              ) : (
                <Eye className="mr-1 h-4 w-4" />
              )}
              Preview
            </Button>
            <Button variant="ghost" size="sm" className="h-8" onClick={handleExportPDF}>
              <FileDown className="mr-1 h-4 w-4" /> PDF
            </Button>
            <Button variant="ghost" size="sm" className="h-8" onClick={handleExportZip}>
              <Download className="mr-1 h-4 w-4" /> ZIP
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm" className="h-8 w-8 p-0" title="Theme">
                  {theme === "dark" ? (
                    <Moon className="h-4 w-4" />
                  ) : (
                    <Sun className="h-4 w-4" />
                  )}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {(["light", "dark", "sepia"] as Theme[]).map((t) => (
                  <DropdownMenuItem
                    key={t}
                    onClick={() => setTheme(t)}
                    className={theme === t ? "bg-accent" : ""}
                  >
                    {t.charAt(0).toUpperCase() + t.slice(1)}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
            <Button
              variant="ghost"
              size="sm"
              className="h-8 w-8 p-0"
              title="Shortcuts (Ctrl+/)"
              onClick={() => setShortcutsOpen(true)}
            >
              <Keyboard className="h-4 w-4" />
            </Button>
          </div>
        </header>

        {activeNote ? (
          <div className="relative flex flex-1 flex-col overflow-hidden">
            <NoteEditor
              note={activeNote}
              theme={theme}
              showPreview={showPreview}
              onChange={(c) => updateNote(activeNote.id, { content: c })}
              onTitleChange={(t) => updateNote(activeNote.id, { title: t })}
            />
            <NoteMeta note={activeNote} onTagsChange={(tags) => updateNote(activeNote.id, { tags })} />
            {/* Off-screen export target */}
            <div
              id="preview-export-target"
              className="pointer-events-none fixed left-[-10000px] top-0 w-[800px] bg-background p-8"
            >
              <h1 className="mb-4 text-2xl font-bold">{activeNote.title}</h1>
              <MarkdownPreview source={activeNote.content} />
            </div>
          </div>
        ) : (
          <div className="flex flex-1 items-center justify-center text-muted-foreground">
            No note selected. Press <kbd className="mx-1 rounded border px-1">Ctrl+N</kbd> to create one.
          </div>
        )}
      </main>

      <ShortcutsDialog open={shortcutsOpen} onOpenChange={setShortcutsOpen} />
    </div>
  );
}

function NoteMeta({
  note,
  onTagsChange,
}: {
  note: Note;
  onTagsChange: (tags: string[]) => void;
}) {
  const [tagInput, setTagInput] = useState(note.tags.join(", "));
  useEffect(() => {
    setTagInput(note.tags.join(", "));
  }, [note.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const wc = wordCount(note.content);
  const reading = Math.max(1, Math.round(wc / 200));
  return (
    <div className="flex flex-wrap items-center gap-3 border-t border-border bg-card/40 px-4 py-2 text-xs text-muted-foreground backdrop-blur">
      <span>{wc} words</span>
      <span>~{reading} min read</span>
      <span className="text-border">|</span>
      <span>Tags:</span>
      <input
        value={tagInput}
        onChange={(e) => setTagInput(e.target.value)}
        onBlur={() =>
          onTagsChange(
            tagInput
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean),
          )
        }
        placeholder="comma, separated"
        className="flex-1 min-w-[120px] bg-transparent text-xs outline-none"
      />
    </div>
  );
}

function FolderTree({ folders }: { folders: { id: string; name: string; parentId: string | null }[] }) {
  const roots = folders.filter((f) => !f.parentId);
  return (
    <div className="space-y-1 text-xs text-muted-foreground">
      <div className="px-1 text-[10px] uppercase tracking-wider">Folders</div>
      {roots.map((r) => (
        <div key={r.id}>
          <div className="flex items-center gap-1 px-1 py-0.5">
            <FolderIcon className="h-3 w-3" /> {r.name}
          </div>
          {folders
            .filter((c) => c.parentId === r.id)
            .map((c) => (
              <div key={c.id} className="flex items-center gap-1 pl-5 py-0.5">
                <FolderIcon className="h-3 w-3" /> {c.name}
              </div>
            ))}
        </div>
      ))}
    </div>
  );
}
