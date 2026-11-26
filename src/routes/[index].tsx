import { createFileRoute, redirect } from "@tanstack/react-router";

// A literal /index address (some previews open it) goes to the game, like "/".
export const Route = createFileRoute("/index")({
  head: () => ({
    meta: [
      { title: "EXEGESIS — Opening the Book" },
      { name: "description", content: "Opening the living manuscript of EXEGESIS." },
      { property: "og:title", content: "EXEGESIS — Opening the Book" },
      { property: "og:description", content: "Opening the living manuscript of EXEGESIS." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  beforeLoad: () => { throw redirect({ to: "/amnesiac" }); },
});
