import { S } from "../../theme.js";

export function SoilTestForm({v,set}){
const ph = parseFloat(v.ph);
const p = parseFloat(v.phosphorus);
const k = parseFloat(v.potassium);
const om = parseFloat(v.organicMatter);

const phNote = !isNaN(ph) ? (ph<5.5?{t:"Strongly acidic",c:"#B03A2A"}:ph<6.0?{t:"Acidic",c:"#B87A1A"}:ph<=7.2?{t:"Optimal range",c:"#2A7010"}:ph<=7.8?{t:"Slightly alkaline",c:"#B87A1A"}:{t:"Alkaline",c:"#B03A2A"}) : null;
const pNote = !isNaN(p) ? (p<15?{t:"Low",c:"#B03A2A"}:p<25?{t:"Medium",c:"#B87A1A"}:{t:"High",c:"#2A7010"}) : null;
const kNote = !isNaN(k) ? (k<125?{t:"Low",c:"#B03A2A"}:k<175?{t:"Medium",c:"#B87A1A"}:{t:"High",c:"#2A7010"}) : null;

return(
<div>
<div style={{background:"#F8F6EC",border:`1px solid #E0CFA0`,borderRadius:"8px",padding:"14px",marginBottom:"14px"}}>
<p style={{margin:"0 0 12px",fontSize:"11px",color:"#7A6020",textTransform:"uppercase",letterSpacing:"0.9px",fontWeight:700}}>🧪 Soil Test Results</p>
<div style={S.g2}>
<div style={S.row}>
<label style={S.label}>pH</label>
<input style={S.input} type="number" step="0.1" placeholder="e.g. 6.4" value={v.ph||""} onChange={e=>set({...v,ph:e.target.value})}/>
{phNote && <div style={{fontSize:"12px",color:phNote.c,marginTop:"4px",fontWeight:600}}>{phNote.t}</div>}
</div>
<div style={S.row}>
<label style={S.label}>Organic Matter (%)</label>
<input style={S.input} type="number" step="0.1" placeholder="e.g. 3.2" value={v.organicMatter||""} onChange={e=>set({...v,organicMatter:e.target.value})}/>
</div>
</div>
<div style={S.g2}>
<div style={S.row}>
<label style={S.label}>Phosphorus (P, ppm)</label>
<input style={S.input} type="number" step="0.1" placeholder="e.g. 18" value={v.phosphorus||""} onChange={e=>set({...v,phosphorus:e.target.value})}/>
{pNote && <div style={{fontSize:"12px",color:pNote.c,marginTop:"4px",fontWeight:600}}>{pNote.t}</div>}
</div>
<div style={S.row}>
<label style={S.label}>Potassium (K, ppm)</label>
<input style={S.input} type="number" step="0.1" placeholder="e.g. 150" value={v.potassium||""} onChange={e=>set({...v,potassium:e.target.value})}/>
{kNote && <div style={{fontSize:"12px",color:kNote.c,marginTop:"4px",fontWeight:600}}>{kNote.t}</div>}
</div>
</div>
<div style={S.g2}>
<div style={S.row}>
<label style={S.label}>Testing Lab</label>
<input style={S.input} type="text" placeholder="e.g. AgVise Labs" value={v.lab||""} onChange={e=>set({...v,lab:e.target.value})}/>
</div>
<div style={S.row}>
<label style={S.label}>Sample Depth (in)</label>
<input style={S.input} type="number" step="1" placeholder="e.g. 6" value={v.sampleDepth||""} onChange={e=>set({...v,sampleDepth:e.target.value})}/>
</div>
</div>
</div>
</div>
);
}
