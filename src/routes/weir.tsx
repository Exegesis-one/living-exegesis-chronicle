import { createFileRoute } from '@tanstack/react-router';
import { WeirLaboratory } from '@/components/exegesis/WeirLaboratory';

export const Route = createFileRoute('/weir')({
  head: () => ({ meta: [
    { title: 'Eastern Weir — EXEGESIS Visual Grammar Study' },
    { name: 'description', content: 'An isolated procedural ink experiment: one weir, three readings, and a six-mark visual horizon.' },
    { property: 'og:title', content: 'Eastern Weir — EXEGESIS Visual Grammar Study' },
    { property: 'og:description', content: 'Explore Survey, Memory and Scholar interpretations through dissolving and reassembling primitive marks.' },
    { property: 'og:type', content: 'website' },
    { name: 'twitter:card', content: 'summary' },
  ] }),
  component: WeirLaboratory,
});