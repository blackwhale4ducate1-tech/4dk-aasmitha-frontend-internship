import { Bold, Code, Heading1, Image as ImageIcon, Italic, Quote, Table } from "lucide-react";
import { Button } from "@/components/ui/button";

interface Props {
  onInsert: (snippet: string, options?: { wrap?: boolean }) => void;
}

const actions = [
  { icon: Heading1, label: "Heading", snippet: "# ", line: true },
  { icon: Bold, label: "Bold", snippet: "**text**", wrap: true },
  { icon: Italic, label: "Italic", snippet: "*text*", wrap: true },
  { icon: Quote, label: "Quote", snippet: "> ", line: true },
  { icon: Code, label: "Code block", snippet: "\n```\ncode\n```\n" },
  {
    icon: Table,
    label: "Table",
    snippet:
      "\n| Column A | Column B |\n| --- | --- |\n| cell | cell |\n",
  },
  { icon: ImageIcon, label: "Image", snippet: "![alt](https://)" },
];

export function EditorToolbar({ onInsert }: Props) {
  return (
    <div className="flex items-center gap-1 border-b border-border bg-card/50 px-2 py-1.5 backdrop-blur">
      {actions.map((a) => (
        <Button
          key={a.label}
          variant="ghost"
          size="sm"
          title={a.label}
          className="h-8 w-8 p-0"
          onClick={() => onInsert(a.snippet)}
        >
          <a.icon className="h-4 w-4" />
        </Button>
      ))}
    </div>
  );
}
