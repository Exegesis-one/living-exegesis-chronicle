import { useEffect, useRef, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { ArrowLeft, Eye, EyeOff, RotateCcw, Waves } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { DIFFUSION_MS, diffuseMarks, markPath, MARK_BUDGETS, WEIR_REGIMES, weirMarks, type MarkBudget, type PlateMark, type WeirRegime } from '@/lib/weir-plate';

const LABELS = { survey: 'Survey', memory: 'Memory', scholar: 'Scholar' };
const NUMERALS = ['I', 'II', 'III'];

export function WeirLaboratory() {
  const [regime, setRegime] = useState<WeirRegime>('survey');
  const [budget, setBudget] = useState<MarkBudget>(6);
  const [blind, setBlind] = useState(false);
  const [replay, setReplay] = useState(0);
  const [marks, setMarks] = useState(() => weirMarks('survey', 6));
  const [blur, setBlur] = useState(0);
  const [moving, setMoving] = useState(false);
  const current = useRef<PlateMark[]>(marks);
  const first = useRef(true);

  useEffect(() => {
    const target = weirMarks(regime, budget);
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;
    const settle = () => {
      cancelAnimationFrame(frame);
      current.current = target; setMarks(target); setBlur(0); setMoving(false);
    };
    if (first.current || motion.matches) { first.current = false; settle(); return; }
    const from = current.current;
    let start: number | undefined;
    setMoving(true);
    const tick = (time: number) => {
      start ??= time;
      const p = Math.min(1, (time - start) / DIFFUSION_MS);
      const next = diffuseMarks(from, target, p);
      current.current = next; setMarks(next);
      setBlur(Math.sin(p * Math.PI) * 3.6);
      if (p < 1) frame = requestAnimationFrame(tick); else settle();
    };
    const preference = () => { if (motion.matches) settle(); };
    motion.addEventListener('change', preference);
    frame = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(frame); motion.removeEventListener('change', preference); };
  }, [regime, budget, replay]);

  const reset = () => { setRegime('survey'); setBudget(6); setReplay(value => value + 1); };
  return <main className={`weir-page${blind ? ' weir-blind' : ''}`}>
    <header className="weir-header">
      <Button asChild variant="link" className="weir-brand"><Link to="/amnesiac"><ArrowLeft aria-hidden="true" />EXEGESIS</Link></Button>
      {!blind && <span className="weir-small">PLATE STUDY / 001</span>}
      <div className="weir-blind-control"><label htmlFor="weir-blind"><span>{blind ? <EyeOff /> : <Eye />}</span><span>Blind mode</span></label><Switch id="weir-blind" checked={blind} onCheckedChange={setBlind} /></div>
    </header>
    <div className="weir-title">
      <div>{!blind && <><p className="weir-small">EASTERN WEIR</p><h1>One place. Three readings.</h1></>}</div>
      {!blind && <span className="weir-plate-number">№ 001</span>}
    </div>
    <div className="weir-controls">
      <div role="group" aria-label="Interpretation" className="weir-segment">
        {WEIR_REGIMES.map((value, index) => <Button key={value} variant="ghost" aria-pressed={regime === value} onClick={() => setRegime(value)} className="weir-state">{blind ? NUMERALS[index] : LABELS[value]}</Button>)}
      </div>
      <div className="weir-budget"><span className="weir-small">MARKS</span><div role="group" aria-label="Mark count" className="weir-segment">{MARK_BUDGETS.map(value => <Button key={value} variant="ghost" aria-pressed={budget === value} onClick={() => setBudget(value)}>{value}</Button>)}</div></div>
      <div className="weir-tools">
        <Button variant="ghost" size="icon" aria-label="Replay diffusion" title="Replay diffusion" onClick={() => setReplay(value => value + 1)}><Waves /></Button>
        <Button variant="ghost" size="icon" aria-label="Reset plate" title="Reset plate" onClick={reset}><RotateCcw /></Button>
      </div>
    </div>
    <figure className="weir-figure" data-moving={moving}>
      <svg viewBox="0 0 900 560" className="weir-canvas" role="img" aria-label="Primitive ink plate" data-mark-count={marks.length}>
        <defs><filter id="weir-diffusion" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation={blur} /></filter></defs>
        <g filter="url(#weir-diffusion)">{marks.map(mark => <path key={mark.id} data-mark={mark.id} d={markPath(mark)} className={`weir-mark weir-${mark.ink}`} fill={mark.closed ? 'currentColor' : 'none'} stroke={mark.closed ? 'none' : 'currentColor'} strokeWidth={mark.width} opacity={mark.opacity} strokeLinecap="round" strokeLinejoin="round" />)}</g>
      </svg>
      <figcaption className="weir-caption">
        <span>{blind ? NUMERALS[WEIR_REGIMES.indexOf(regime)] : LABELS[regime]}</span>
        <span className="weir-caption-rule" />
        <span>{budget} marks</span>
      </figcaption>
    </figure>
    <footer className="weir-footer">{!blind && <><span className="weir-small">EXEGESIS / EASTERN WEIR</span><span className="weir-question">What is this image doing?</span><span className="weir-small">I — III</span></>}</footer>
  </main>;
}