import { createFileRoute } from "@tanstack/react-router";
import { CottageExperiment } from "@/components/exegesis/CottageExperiment";

export const Route = createFileRoute("/cottage")({
  head: () => ({
    meta: [
      { title: "Exegesis — The Cottage Experiment" },
      { name: "description", content: "Wake in one cottage on one morning and work out, from evidence alone, what everyone is worried about." },
      { property: "og:title", content: "Exegesis — The Cottage Experiment" },
      { property: "og:description", content: "One room, three people, one hidden chain of causes. No exposition." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <main><CottageExperiment /></main>,
});
