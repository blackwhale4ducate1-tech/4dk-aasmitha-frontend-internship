import { createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense, useEffect, useState } from "react";
import { Toaster } from "sonner";

export const Route = createFileRoute("/")({
  component: Index,
});

const NotesApp = lazy(() =>
  import("@/components/notes/NotesApp").then((m) => ({ default: m.NotesApp })),
);

function Index() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-muted-foreground">
        Loading Prism Notes…
      </div>
    );
  }
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background text-muted-foreground">
          Loading Prism Notes…
        </div>
      }
    >
      <NotesApp />
      <Toaster position="bottom-right" richColors />
    </Suspense>
  );
}
