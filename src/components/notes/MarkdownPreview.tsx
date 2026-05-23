import { useMemo } from "react";
import { marked } from "marked";

marked.setOptions({ gfm: true, breaks: true });

export function MarkdownPreview({ source }: { source: string }) {
  const html = useMemo(() => marked.parse(source ?? "") as string, [source]);
  return (
    <div
      className="prose-notes h-full overflow-auto px-8 py-6"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
