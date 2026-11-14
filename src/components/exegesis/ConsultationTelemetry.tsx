import { Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { consultationRunReport } from '@/lib/consultation-metrics';
import type { NativeCivilization } from '@/lib/native-civilization';
import { useMemo } from 'react';

export function ConsultationTelemetry({ world, open, onOpenChange, nameOf }: { world: NativeCivilization; open: boolean; onOpenChange: (v: boolean) => void; nameOf: (id: string) => string }) {
  const report = useMemo(() => open ? consultationRunReport(world) : null, [world, open]);
  const download = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' }));
    const a = document.createElement('a'); a.href = url; a.download = `exegesis-${world.descent.seed}-${world.ticks}-consultation.json`; a.click(); URL.revokeObjectURL(url);
  };
  return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent className="max-h-[85dvh] max-w-3xl overflow-auto">
    <DialogTitle>Consultation · World {world.descent.seed}</DialogTitle>
    <DialogDescription>{world.routingMode === 'index' ? 'History-aware' : 'Brownian'} · Tick {world.ticks} · {report?.final.contacts ?? 0} contacts</DialogDescription>
    {report && <><dl className="grid grid-cols-2 gap-3 text-sm">
      <div><dt className="text-muted-foreground">Routing Gini</dt><dd>{report.final.routingGini.toFixed(3)}</dd></div>
      <div><dt className="text-muted-foreground">Apprenticeship density</dt><dd>{report.final.apprenticeshipDensity.toFixed(3)}</dd></div>
      <div><dt className="text-muted-foreground">Authority / competence proxy</dt><dd>{report.final.authorityCompetenceDivergenceProxy?.toFixed(3) ?? 'Insufficient evidence'}</dd></div>
      <div><dt className="text-muted-foreground">Post-death retention proxy</dt><dd>{report.institutionalizationRatioProxy?.toFixed(3) ?? 'No eligible death window'}</dd></div>
    </dl><div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="border-b"><th className="p-2 text-left">Resident</th><th className="p-2">Incoming</th><th className="p-2">In-degree</th><th className="p-2">Betweenness</th><th className="p-2">Yield rate</th></tr></thead><tbody>{report.final.inDegreeDistribution.map(p => <tr key={p.id} className="border-b"><td className="p-2 break-words">{nameOf(p.id)}</td><td className="p-2 text-center">{p.traffic}</td><td className="p-2 text-center">{p.inDegree}</td><td className="p-2 text-center">{p.betweenness.toFixed(3)}</td><td className="p-2 text-center">{p.competence?.toFixed(2) ?? '—'}</td></tr>)}</tbody></table></div>
      <details className="text-sm"><summary>Measurement boundaries</summary><dl>{Object.entries(report.metricDefinitions).map(([key, text]) => <div key={key} className="mt-2"><dt className="font-semibold capitalize">{key}</dt><dd className="text-muted-foreground">{text}</dd></div>)}</dl></details>
      <Button variant="outline" onClick={download}><Download size={16} /> Export run</Button></>}
  </DialogContent></Dialog>;
}