import { createFileRoute } from '@tanstack/react-router';
import { StratigraphyFolio } from '@/components/exegesis/StratigraphyFolio';

export const Route = createFileRoute('/folio')({
  head: () => ({ meta: [
    { title: 'Comparative Stratigraphy Folio — EXEGESIS' },
    { name: 'description', content: 'Read surviving forms against living explanations, weigh evidence, inscribe a reading and decide what to do with it.' },
    { property: 'og:title', content: 'Comparative Stratigraphy Folio — EXEGESIS' },
    { property: 'og:description', content: 'Where persistence outlasted explanation: a four-step reading desk for surviving forms.' },
    { property: 'og:type', content: 'website' },
    { name: 'twitter:card', content: 'summary' },
  ] }),
  component: StratigraphyFolio,
});
