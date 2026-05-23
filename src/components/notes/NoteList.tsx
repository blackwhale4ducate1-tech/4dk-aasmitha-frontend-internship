import {
  DndContext,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, Trash2 } from "lucide-react";
import { NOTE_COLORS, type Note } from "@/lib/notes-types";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface Props {
  notes: Note[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onReorder: (ordered: Note[]) => void;
  onDelete: (id: string) => void;
  onSetColor: (id: string, color: Note["color"]) => void;
}

function NoteRow({
  note,
  active,
  onSelect,
  onDelete,
  onSetColor,
}: {
  note: Note;
  active: boolean;
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;
  onSetColor: (id: string, color: Note["color"]) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: note.id });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };
  const color = NOTE_COLORS.find((c) => c.id === note.color)?.hex ?? "#64748b";

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`group flex items-center gap-2 rounded-md border px-2 py-2 transition-colors ${
        active
          ? "border-primary/50 bg-primary/10"
          : "border-transparent hover:bg-accent/40"
      }`}
    >
      <button
        {...attributes}
        {...listeners}
        className="cursor-grab text-muted-foreground opacity-0 group-hover:opacity-100"
      >
        <GripVertical className="h-4 w-4" />
      </button>
      <span
        className="h-2 w-2 shrink-0 rounded-full"
        style={{ backgroundColor: color }}
      />
      <button
        onClick={() => onSelect(note.id)}
        className="flex-1 truncate text-left text-sm"
      >
        <div className="truncate font-medium">{note.title || "Untitled"}</div>
        {note.tags.length > 0 && (
          <div className="truncate text-[10px] text-muted-foreground">
            {note.tags.map((t) => `#${t}`).join(" ")}
          </div>
        )}
      </button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="sm"
            className="h-7 w-7 p-0 opacity-0 group-hover:opacity-100"
          >
            <span
              className="h-3 w-3 rounded-full ring-1 ring-border"
              style={{ backgroundColor: color }}
            />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-32">
          {NOTE_COLORS.map((c) => (
            <DropdownMenuItem key={c.id} onClick={() => onSetColor(note.id, c.id)}>
              <span
                className="mr-2 h-3 w-3 rounded-full"
                style={{ backgroundColor: c.hex }}
              />
              {c.label}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      <Button
        variant="ghost"
        size="sm"
        className="h-7 w-7 p-0 opacity-0 group-hover:opacity-100"
        onClick={() => onDelete(note.id)}
      >
        <Trash2 className="h-3.5 w-3.5" />
      </Button>
    </div>
  );
}

export function NoteList({
  notes,
  activeId,
  onSelect,
  onReorder,
  onDelete,
  onSetColor,
}: Props) {
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));
  const ids = notes.map((n) => n.id);

  const handleEnd = (e: DragEndEvent) => {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const oldIndex = ids.indexOf(active.id as string);
    const newIndex = ids.indexOf(over.id as string);
    if (oldIndex < 0 || newIndex < 0) return;
    onReorder(arrayMove(notes, oldIndex, newIndex));
  };

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleEnd}>
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        <div className="flex flex-col gap-1">
          {notes.map((n) => (
            <NoteRow
              key={n.id}
              note={n}
              active={n.id === activeId}
              onSelect={onSelect}
              onDelete={onDelete}
              onSetColor={onSetColor}
            />
          ))}
        </div>
      </SortableContext>
    </DndContext>
  );
}
