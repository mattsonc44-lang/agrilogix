import { FALLBACK_GRAIN } from "../constants.js";

// ── BinGauge SVG (matches original exactly) ───────────────────────
export function BinGauge({ bin, grains, small }) {
const grain = (grains||[]).filter(Boolean).find(g=>g.name===bin.grainName) || FALLBACK_GRAIN;
const storedBu = bin.storedLbs / (grain.bushel_lbs||60);
const pct = bin.capacityBu > 0 ? Math.min(100, storedBu / bin.capacityBu * 100) : 0;
const remaining = Math.max(0, bin.capacityBu - storedBu);
const fillColor = pct >= 95 ? "#e74c3c" : pct >= 80 ? "#c47d0a" : "#4a5568";
const fillGlow = fillColor;

const binH = small ? 100 : 160;
const binW = small ? 60 : 90;
const roofH = small ? 18 : 28;
const neckW = small ? 18 : 28;
const fillH = pct / 100 * binH;
const fillY = roofH + binH - fillH;
const svgW = binW + 20;
const svgH = roofH + binH + (small ? 10 : 20);

const bodyPts = `${10+neckW/2},${roofH} ${10+binW-neckW/2},${roofH} ${10+binW},${roofH+binH} ${10},${roofH+binH}`;
const roofPts = `${10+binW/2},4 ${10+neckW/2},${roofH} ${10+binW-neckW/2},${roofH}`;

return (
<div style={{background:"#ede9e4",border:"2px solid #b0c8a0",borderRadius:"8px",padding:small?"10px 12px 8px":"16px 20px 12px",boxShadow:"inset 0 2px 8px rgba(0,0,0,.05)"}}>
<div style={{display:"flex",gap:small?"10px":"16px",alignItems:"center"}}>
<div style={{flexShrink:0}}>
<svg width={svgW} height={svgH} viewBox={`0 0 ${svgW} ${svgH}`}>
<defs>
<linearGradient id={`fg-${bin.id}`} x1="0" y1="0" x2="1" y2="0">
<stop offset="0%" stopColor={fillColor} stopOpacity="0.5"/>
<stop offset="50%" stopColor={fillColor} stopOpacity="0.8"/>
<stop offset="100%" stopColor={fillColor} stopOpacity="0.5"/>
</linearGradient>
<clipPath id={`bc-${bin.id}`}>
<polygon points={bodyPts}/>
</clipPath>
</defs>
{/* Body outline */}
<polygon points={bodyPts} fill="none" stroke="#6a7280" strokeWidth="2"/>
{/* Roof */}
<polygon points={roofPts} fill="#e0eed8" stroke="#6a7280" strokeWidth="1.5"/>
{/* Fill */}
{pct > 0 && <rect x={0} y={fillY} width={binW+20} height={fillH+binH} fill={`url(#fg-${bin.id})`} clipPath={`url(#bc-${bin.id})`}/>}
{/* Glow outline */}
<polygon points={bodyPts} fill="none" stroke={fillColor} strokeWidth="1.5" style={{filter:pct>0?`drop-shadow(0 0 4px ${fillGlow})`:"none"}}/>
{/* Pct label */}
{pct > 12 && <text x={10+binW/2} y={fillY+fillH/2+5} textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize={small?"10":"13"} fontWeight="bold" fill="#fff" >{pct.toFixed(1)}%</text>}
{/* Tick marks */}
{[25,50,75].map(t=>{
const ty=roofH+binH-t/100*binH;
const x0=10+(binW-neckW)*(1-t/100)*0.5+neckW/2-2;
return <line key={t} x1={x0} y1={ty} x2={x0-6} y2={ty} stroke="#c0b8ac" strokeWidth="1"/>;
})}
</svg>
</div>
<div style={{flex:1}}>
<div style={{fontFamily:"'Orbitron',monospace",fontSize:small?"11px":"13px",color:"#4a5568",letterSpacing:"0.08em",marginBottom:"4px"}}>{bin.name}</div>
{bin.location&&<div style={{fontSize:small?"9px":"10px",color:"#8a9880",letterSpacing:"0.06em",marginBottom:"2px"}}>📍 {bin.location}</div>}
<div style={{fontSize:small?"9px":"10px",color:"#6a7280",letterSpacing:"0.06em",lineHeight:1.7}}>
<div><span style={{color:fillColor,fontWeight:"bold"}}>{pct.toFixed(1)}%</span> FULL</div>
<div>{storedBu.toFixed(0)} / {bin.capacityBu.toLocaleString()} BU</div>
<div>{remaining.toFixed(0)} BU REMAINING</div>
<div>{(bin.storedLbs/2000).toFixed(1)} TONS</div>
</div>
</div>
</div>
</div>
);
}
