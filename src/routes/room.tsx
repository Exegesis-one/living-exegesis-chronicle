import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import type { AmnesiacState } from "@/lib/amnesiac";
import { loadLocalBook } from "@/lib/book-storage";
import { RoomView } from "@/components/exegesis/RoomView";

export const Route = createFileRoute("/room")({
  head: () => ({
    meta: [
      { title: "Exegesis — Wake in a Room" },
      { name: "description", content: "Wake inside a real house of your generated world and learn it only through what you see and what its people tell you." },
      { property: "og:title", content: "Exegesis — Wake in a Room" },
      { property: "og:description", content: "No map, no labels: a room, its people, and their accounts of the things around you." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  const [state, setState] = useState<AmnesiacState | null | undefined>(undefined);
  useEffect(() => { void loadLocalBook().then(setState).catch(() => setState(null)); }, []);
  if (state === undefined) return <p className="p-8 label">Opening your eyes…</p>;
  if (!state) return <main className="p-8 space-y-3"><p>No world exists yet.</p><Link to="/amnesiac" className="underline">Begin a book first</Link></main>;
  return <main><RoomView state={state} /></main>;
}
