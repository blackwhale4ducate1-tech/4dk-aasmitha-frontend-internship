import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

interface Props {
  open: boolean;
  onOpenChange: (o: boolean) => void;
}

const SHORTCUTS: { keys: string; action: string }[] = [
  { keys: "Ctrl/⌘ + S", action: "Save current note" },
  { keys: "Ctrl/⌘ + P", action: "Toggle preview pane" },
  { keys: "Ctrl/⌘ + N", action: "Create new note" },
  { keys: "Ctrl/⌘ + K", action: "Focus search" },
  { keys: "Ctrl/⌘ + /", action: "Show keyboard shortcuts" },
  { keys: "Ctrl/⌘ + E", action: "Export current note as PDF" },
];

export function ShortcutsDialog({ open, onOpenChange }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Keyboard shortcuts</DialogTitle>
        </DialogHeader>
        <div className="divide-y divide-border">
          {SHORTCUTS.map((s) => (
            <div key={s.keys} className="flex items-center justify-between py-2 text-sm">
              <span className="text-muted-foreground">{s.action}</span>
              <kbd className="rounded border border-border bg-muted px-2 py-1 font-mono text-xs">
                {s.keys}
              </kbd>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
