import { createFileRoute } from "@tanstack/react-router";
import { Interrogation } from "@/components/exegesis/Interrogation";

export const Route = createFileRoute("/interrogate")({
  head: () => ({
    meta: [
      { title: "Exegesis — Blind Interrogation" },
      { name: "description", content: "Question three people on one morning and work out what is happening from their words alone." },
      { property: "og:title", content: "Exegesis — Blind Interrogation" },
      { property: "og:description", content: "Three witnesses, one hidden chain of causes, no explanations." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <main className="min-h-screen bg-background text-foreground"><Interrogation /></main>,
});
