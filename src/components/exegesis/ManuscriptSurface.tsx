/** One stationary skin beneath every leaf; texture is material wear, never historical evidence. */
export function ManuscriptSurface() {
  return <svg className="manuscript-surface" viewBox="0 0 1400 1000" preserveAspectRatio="none" aria-hidden="true">
    <defs>
      <filter id="vellum-grain"><feTurbulence type="fractalNoise" baseFrequency=".32 .09" numOctaves="3" seed="37" /><feColorMatrix type="saturate" values="0" /><feComponentTransfer><feFuncA type="linear" slope=".13" /></feComponentTransfer><feBlend in2="SourceGraphic" mode="multiply" /></filter>
      <filter id="vellum-mottle"><feTurbulence type="fractalNoise" baseFrequency=".006 .012" numOctaves="3" seed="19" /><feColorMatrix type="saturate" values="0" /><feComponentTransfer><feFuncA type="linear" slope=".19" /></feComponentTransfer></filter>
      <filter id="manuscript-ink-bleed" x="-5%" y="-15%" width="110%" height="130%"><feTurbulence type="fractalNoise" baseFrequency=".35 .16" numOctaves="2" seed="13" result="f" /><feDisplacementMap in="SourceGraphic" in2="f" scale=".65" /><feGaussianBlur stdDeviation=".14" /></filter>
      <linearGradient id="vellum-fold"><stop className="vellum-fold-clear" /><stop offset=".48" className="vellum-fold-dark" /><stop offset=".51" className="vellum-fold-light" /><stop offset="1" className="vellum-fold-clear" /></linearGradient>
    </defs>
    <path d="M0 0H1400V1000H0Z" className="vellum-skin" filter="url(#vellum-grain)" />
    <path d="M0 0H1400V1000H0Z" filter="url(#vellum-mottle)" className="vellum-clouding" />
    <path d="M-20 680 Q300 610 610 730 T1420 660 L1420 695 Q980 760 610 755 T-20 710Z M920 -20 Q875 360 1010 1020 L1040 1020 Q895 340 947 -20Z" fill="url(#vellum-fold)" />
    <g className="vellum-tide"><path d="M26 153C89 87 180 103 213 177S148 285 49 254 M1162 811C1227 738 1389 758 1421 850 M-9 936Q210 903 263 1011" /><path d="M33 157C88 101 177 109 204 180S143 274 52 247" /></g>
    <g className="vellum-foxing">{Array.from({length:42},(_,i)=><path key={i} d={`M${(i*173)%1400} ${(i*317)%1000} l${2+i%4} -2 l2 ${3+i%3} l-4 2Z`} />)}</g>
  </svg>;
}