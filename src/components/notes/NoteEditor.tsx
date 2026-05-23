import Editor, { type OnMount } from "@monaco-editor/react";
import { useEffect, useRef, useState } from "react";
import type { Note, Theme } from "@/lib/notes-types";
import { EditorToolbar } from "./EditorToolbar";
import { MarkdownPreview } from "./MarkdownPreview";

interface Props {
  note: Note;
  theme: Theme;
  showPreview: boolean;
  onChange: (content: string) => void;
  onTitleChange: (title: string) => void;
}

export function NoteEditor({ note, theme, showPreview, onChange, onTitleChange }: Props) {
  const editorRef = useRef<Parameters<OnMount>[0] | null>(null);
  const [localContent, setLocalContent] = useState(note.content);

  useEffect(() => {
    setLocalContent(note.content);
    if (editorRef.current && editorRef.current.getValue() !== note.content) {
      editorRef.current.setValue(note.content);
    }
  }, [note.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleInsert = (snippet: string) => {
    const ed = editorRef.current;
    if (!ed) return;
    const sel = ed.getSelection();
    if (!sel) return;
    ed.executeEdits("toolbar", [
      { range: sel, text: snippet, forceMoveMarkers: true },
    ]);
    ed.focus();
  };

  const monacoTheme = theme === "light" ? "vs" : theme === "sepia" ? "vs" : "vs-dark";

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2 border-b border-border bg-card/60 px-4 py-2 backdrop-blur">
        <input
          value={note.title}
          onChange={(e) => onTitleChange(e.target.value)}
          className="flex-1 bg-transparent text-lg font-semibold outline-none placeholder:text-muted-foreground"
          placeholder="Untitled"
        />
      </div>
      <EditorToolbar onInsert={handleInsert} />
      <div className="flex flex-1 overflow-hidden">
        <div className={showPreview ? "w-1/2 border-r border-border" : "w-full"}>
          <Editor
            height="100%"
            defaultLanguage="markdown"
            value={localContent}
            theme={monacoTheme}
            onMount={(ed) => {
              editorRef.current = ed;
            }}
            onChange={(v) => {
              const val = v ?? "";
              setLocalContent(val);
              onChange(val);
            }}
            options={{
              fontSize: 14,
              minimap: { enabled: false },
              wordWrap: "on",
              lineNumbers: "off",
              padding: { top: 16, bottom: 16 },
              scrollBeyondLastLine: false,
              fontFamily:
                "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace",
            }}
          />
        </div>
        {showPreview && (
          <div className="w-1/2 bg-background">
            <MarkdownPreview source={localContent} />
          </div>
        )}
      </div>
    </div>
  );
}
