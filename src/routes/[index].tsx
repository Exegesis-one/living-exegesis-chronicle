import { createFileRoute, redirect } from "@tanstack/react-router";

// A literal /index address (some previews open it) goes to the game, like "/".
export const Route = createFileRoute("/index")({
  head: () => ({
    meta: [
      { title: "EXEGESIS — Entering the Living World" },
      { name: "description", content: "Entering the full-screen walkable world of EXEGESIS." },
      { property: "og:title", content: "EXEGESIS — Entering the Living World" },
      { property: "og:description", content: "Entering the full-screen walkable world of EXEGESIS." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  beforeLoad: () => { throw redirect({ to: "/play" }); },
});
