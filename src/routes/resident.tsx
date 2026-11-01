import { createFileRoute } from '@tanstack/react-router';
import { ResidentEncounter } from '@/components/exegesis/ResidentEncounter';
export const Route=createFileRoute('/resident')({
  validateSearch:(s:Record<string,unknown>)=>({person:typeof s['person']==='string'?s['person']:'',source:typeof s['source']==='string'?s['source']:''}),
  head:()=>({meta:[{title:'Settlement accounts — EXEGESIS'},{name:'description',content:'Investigate a living resident’s work, family and remembered history. Collect testimony and follow the people it names.'},{property:'og:title',content:'Settlement accounts — EXEGESIS'},{property:'og:description',content:'Follow grounded testimony from one life into another, with a private Notebook and cited Chronicle.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary'}]}),
  component:Page,
});
function Page(){const search=Route.useSearch();return <ResidentEncounter key={search.person} residentId={search.person} sourceId={search.source}/>;}