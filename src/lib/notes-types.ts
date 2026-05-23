export type NoteColor = "slate" | "red" | "amber" | "green" | "blue" | "violet";

export const NOTE_COLORS: { id: NoteColor; hex: string; label: string }[] = [
  { id: "slate", hex: "#64748b", label: "Slate" },
  { id: "red", hex: "#ef4444", label: "Red" },
  { id: "amber", hex: "#f59e0b", label: "Amber" },
  { id: "green", hex: "#10b981", label: "Green" },
  { id: "blue", hex: "#3b82f6", label: "Blue" },
  { id: "violet", hex: "#8b5cf6", label: "Violet" },
];

export interface Folder {
  id: string;
  name: string;
  parentId: string | null;
}

export interface Note {
  id: string;
  title: string;
  content: string;
  color: NoteColor;
  tags: string[];
  folderId: string | null;
  createdAt: number;
  updatedAt: number;
  order: number;
}

export type Theme = "light" | "dark" | "sepia";
