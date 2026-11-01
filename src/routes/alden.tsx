import { createFileRoute } from '@tanstack/react-router';
import { AldenEncounter } from '@/components/exegesis/AldenEncounter';

export const Route=createFileRoute('/alden')({
  head:()=>({meta:[
    {title:'Alden — EXEGESIS Encounter Study'},
    {name:'description',content:'An isolated, offline conversation experiment: follow Alden’s attention through work, obligations and memory.'},
    {property:'og:title',content:'Alden — EXEGESIS Encounter Study'},
    {property:'og:description',content:'Explore a quarry worker’s shifting attention in a small activation-topology encounter.'},
    {property:'og:type',content:'website'},
    {name:'twitter:card',content:'summary'},
  ]}),
  component:AldenEncounter,
});