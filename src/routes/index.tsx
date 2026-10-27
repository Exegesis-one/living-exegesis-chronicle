import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "EXEGESIS — A World Built by Reading" },
      { name: "description", content: "An offline literary RPG where public-domain books are read into a living world of people, places and disputes." },
      { property: "og:title", content: "EXEGESIS — A World Built by Reading" },
      { property: "og:description", content: "Read, interpret and record a living world grown from public-domain books." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  beforeLoad: () => { throw redirect({ to: "/amnesiac" }); },
});
