import { useEffect, useRef, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { ArrowLeft, Eye, EyeOff, RotateCcw, Waves } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { DIFFUSION_MS, diffuseMarks, markPath, MARK_BUDGETS, WEIR_REGIMES, weirMarks, type MarkBudget, type PlateMark, type WeirRegime } from '@/lib/weir-plate';

const LABELS = { survey: 'Survey', memory: 'Memory', scholar: 'Scholar' };
const NUMERALS = ['I', 'II', 'III'];

/** Static fibers belong to the page, not to a previous interpretation. */
function ParchmentSubstrate() {
  return <svg className="weir-parchment" viewBox="0 0 900 1000" preserveAspectRatio="none" aria-hidden="true" focusable="false">
    <defs>
      <filter id="weir-vellum-grain" x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency=".52 .12" numOctaves="3" seed="17" result="grain" />
        <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  .3 .3 .3 0 0" result="fiber-mask" />
        <feFlood className="weir-fiber-pigment" result="pigment" />
        <feComposite in="pigment" in2="fiber-mask" operator="in" />
      </filter>
      <filter id="weir-vellum-cloud" x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency=".012 .019" numOctaves="3" seed="41" result="cloud" />
        <feColorMatrix in="cloud" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1.3 -.35" result="cloud-mask" />
        <feFlood className="weir-age-pigment" result="pigment" />
        <feComposite in="pigment" in2="cloud-mask" operator="in" />
      </filter>
      <pattern id="weir-ruling" width="900" height="34" patternUnits="userSpaceOnUse"><path d="M0 33.5 H900" className="weir-ruling-line" /></pattern>
      <radialGradient id="weir-edge-age" cx="49%" cy="47%" r="70%">
        <stop offset="45%" className="weir-age-clear" /><stop offset="82%" className="weir-age-soft" /><stop offset="100%" className="weir-age-edge" />
      </radialGradient>
    </defs>
    <rect width="900" height="1000" className="weir-vellum-base" />
    <rect width="900" height="1000" filter="url(#weir-vellum-cloud)" className="weir-vellum-mottle" />
    <rect width="900" height="1000" filter="url(#weir-vellum-grain)" className="weir-vellum-fibers" />
    <rect width="900" height="1000" fill="url(#weir-ruling)" />
    <rect width="900" height="1000" fill="url(#weir-edge-age)" />
  </svg>;
}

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
    <ParchmentSubstrate />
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
        <defs>
          <filter id="weir-ink-core" filterUnits="userSpaceOnUse" x="0" y="0" width="900" height="560">
            <feTurbulence type="fractalNoise" baseFrequency=".17 .46" numOctaves="2" seed="17" result="fibers" />
            <feDisplacementMap in="SourceGraphic" in2="fibers" scale="1.15" xChannelSelector="R" yChannelSelector="G" />
          </filter>
          <filter id="weir-ink-feather" filterUnits="userSpaceOnUse" x="0" y="0" width="900" height="560">
            <feTurbulence type="fractalNoise" baseFrequency=".17 .46" numOctaves="2" seed="17" result="fibers" />
            <feMorphology in="SourceGraphic" operator="dilate" radius=".65" result="wet" />
            <feDisplacementMap in="wet" in2="fibers" scale={2.6 + blur * .55} xChannelSelector="R" yChannelSelector="G" />
            <feGaussianBlur stdDeviation={.65 + blur * .3} />
          </filter>
          <filter id="weir-ink-pool" filterUnits="userSpaceOnUse" x="0" y="0" width="900" height="560">
            <feMorphology operator="dilate" radius="1.1" /><feGaussianBlur stdDeviation={1.6 + blur * .4} />
          </filter>
          <filter id="weir-diffusion" filterUnits="userSpaceOnUse" x="0" y="0" width="900" height="560"><feGaussianBlur stdDeviation={blur} /></filter>
          {marks.map(mark => <path key={mark.id} id={`weir-stroke-${mark.id}`} d={markPath(mark)} />)}
        </defs>
        {marks.map(mark => <g key={mark.id} data-mark={mark.id} className={`weir-mark weir-${mark.ink}`} fill={mark.closed ? 'currentColor' : 'none'} stroke={mark.closed ? 'none' : 'currentColor'} strokeWidth={mark.width} opacity={mark.opacity} strokeLinecap="round" strokeLinejoin="round">
          <use href={`#weir-stroke-${mark.id}`} className="weir-ink-pool" filter="url(#weir-ink-pool)" />
          <use href={`#weir-stroke-${mark.id}`} className="weir-ink-feather" filter="url(#weir-ink-feather)" />
          <g filter="url(#weir-diffusion)"><use href={`#weir-stroke-${mark.id}`} filter="url(#weir-ink-core)" /></g>
        </g>)}
      </svg>
      <figcaption className="weir-caption">
        <span>{blind ? NUMERALS[WEIR_REGIMES.indexOf(regime)] : LABELS[regime]}</span>
        <span className="weir-caption-rule" />
        <span>{budget} marks</span>
      </figcaption>
    </figure>
    <footer className="weir-footer">{!blind && <><span className="weir-small">EXEGESIS / EASTERN WEIR</span><span className="weir-question">What happened here?</span><span className="weir-small">I — III</span></>}</footer>
  </main>;
}