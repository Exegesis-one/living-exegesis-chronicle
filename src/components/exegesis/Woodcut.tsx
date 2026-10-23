import { hash, rng } from "@/lib/library";

/** Procedural 4-ink woodblock vignette, seeded by name and shaped by place type. */
export function Woodcut({ name, type, className }: { name: string; type: string; className?: string }) {
  const r = rng(hash(name));
  const t = type.toLowerCase();
  const sunX = 20 + r() * 60;
  const sunR = 8 + r() * 10;
  const night = r() > 0.5;
  const id = `wc${hash(name)}`;
  const peaks = Array.from({ length: 5 }, (_, i) => `${i * 25},${60 - r() * 25}`).join(" ");

  let shape: React.ReactNode;
  if (/city/.test(t)) {
    shape = <g>
      <path d="M0 65 L12 56 L34 58 L45 49 L60 51 L72 42 L100 46 L100 75 L0 75 Z" fill="var(--indigo)" />
      {Array.from({ length: 12 }, (_, i) => {
        const x = 5 + i * 7.5, y = 53 - Math.floor(i / 3) * 4;
        return <g key={i} fill="var(--ink)"><rect x={x} y={y} width={6} height={10} /><path d={`M${x - 1} ${y + 1} L${x + 3} ${y - 4} L${x + 7} ${y + 1} Z`} /><rect x={x + 2} y={y + 4} width={1.5} height={2} fill="var(--vermilion)" /></g>;
      })}
      <path d="M8 66 L34 63 L34 60 L61 57 L61 54 L85 51" fill="none" stroke="var(--paper)" strokeWidth={0.7} />
    </g>;
  } else if (/temple|shrine|pagoda|ministry|castle|palace|mansion|tower/.test(t)) {
    const w = 30 + r() * 15;
    shape = (
      <g fill="var(--ink)">
        <rect x={50 - w / 2 + 4} y={52} width={w - 8} height={22} />
        <path d={`M${50 - w / 2 - 6} 54 Q50 ${40 - r() * 6} ${50 + w / 2 + 6} 54 Z`} />
        <rect x={50 - w / 3 + 3} y={36} width={(w * 2) / 3 - 6} height={10} />
        <path d={`M${50 - w / 3 - 4} 38 Q50 ${26 - r() * 5} ${50 + w / 3 + 4} 38 Z`} />
        <rect x={47} y={62} width={6} height={12} fill="var(--vermilion)" />
      </g>
    );
  } else if (/cave|vein|tunnel|grotto|mine|crypt/.test(t)) {
    shape = (
      <g>
        <path d="M0 75 L0 30 Q50 5 100 30 L100 75 Z" fill="var(--ink)" />
        <path d="M30 75 Q32 40 50 38 Q68 40 70 75 Z" fill="var(--indigo)" />
        <circle cx={50} cy={60} r={2} fill="var(--vermilion)" />
      </g>
    );
  } else if (/statue|monument|idol/.test(t)) {
    shape = (
      <g fill="var(--ink)">
        <rect x={38} y={66} width={24} height={9} />
        <path d="M42 66 Q40 46 50 40 Q60 46 58 66 Z" />
        <circle cx={50} cy={34} r={7} />
        <circle cx={50} cy={34} r={11} fill="none" stroke="var(--vermilion)" strokeWidth={1} />
      </g>
    );
  } else if (/library|archive|garden|market|guild|house|inn|tea/.test(t)) {
    shape = (
      <g fill="var(--ink)">
        {Array.from({ length: 4 }, (_, i) => (
          <g key={i}>
            <rect x={10 + i * 21} y={56 - (i % 2) * 6} width={17} height={20} />
            <path d={`M${7 + i * 21} ${58 - (i % 2) * 6} L${18.5 + i * 21} ${48 - (i % 2) * 6} L${30 + i * 21} ${58 - (i % 2) * 6} Z`} />
          </g>
        ))}
        <rect x={20} y={62} width={4} height={5} fill="var(--vermilion)" />
      </g>
    );
  } else {
    shape = (
      <g>
        <polygon points={`0,75 ${peaks} 100,75`} fill="var(--indigo)" />
        <path d="M0 75 L15 40 L30 75 Z M55 75 L72 30 L90 75 Z" fill="var(--ink)" />
      </g>
    );
  }

  return (
    <svg viewBox="0 0 100 75" className={className} preserveAspectRatio="xMidYMid slice" role="img" aria-label={name}>
      <defs>
        <filter id={`${id}g`}><feTurbulence baseFrequency="0.9" numOctaves="2" /><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.12 0" /><feComposite in2="SourceGraphic" operator="in" /></filter>
      </defs>
      <rect width="100" height="75" fill={night ? "var(--indigo)" : "var(--paper)"} />
      <circle cx={sunX} cy={20} r={sunR} fill="var(--vermilion)" />
      <rect y={44} width="100" height="6" fill="var(--paper)" opacity={0.55} className="fog-drift" />
      {shape}
      <rect y={66} width="100" height="9" fill="var(--ink)" opacity={0.9} />
      <path d={`M0 70 Q25 ${67 + r() * 3} 50 70 T100 70`} stroke="var(--paper)" strokeWidth={0.4} fill="none" opacity={0.6} />
      <rect y={56} width="100" height="4" fill="var(--paper)" opacity={0.35} className="fog-drift" />
      <rect width="100" height="75" filter={`url(#${id}g)`} fill="var(--ink)" />
    </svg>
  );
}
