import { useRef } from "react";
import { buildBinSummary } from "../../../core/agriscale.js";
import { buildUnitBreakdown } from "../breakdowns.js";
import { FALLBACK_GRAIN } from "../constants.js";

// ── Main module ───────────────────────────────────────────────────
// (buildBinSummary — how full each bin is, its actual crop, and which fields
// fed it — now lives in core/agriscale.js, shared and unit-tested there.)
export function PrintReport({ fields, bins, grains, onClose }) {
const reportRef = useRef(null);
const allLoads = [];
(fields||[]).forEach(field => (field.loads||[]).forEach(load => allLoads.push({...load, fieldName: field.name})));
allLoads.sort((a,b)=>(a.ts||0)-(b.ts||0));
const grainFor = (name) => (grains||[]).find(g=>g.name===name) || FALLBACK_GRAIN;
const buOf = (load) => load.net / ((grainFor(load.grainName).bushel_lbs)||60);
const grandTotalLbs = allLoads.reduce((s,l)=>s+l.net,0);
const grandTotalBu = allLoads.reduce((s,l)=>s+buOf(l),0);
// Rows with no insurance unit are dropped here — "Summary by Field" above
// already covers plain field totals, so a unit-less row would just repeat it.
const unitBreakdown = buildUnitBreakdown(fields);
const binSummaryRows = buildBinSummary(fields, bins, grains);
const reportDate = new Date().toLocaleDateString("en-US",{weekday:"long",year:"numeric",month:"long",day:"numeric"});
const printTime = new Date().toLocaleTimeString("en-US",{hour:"2-digit",minute:"2-digit"});

const handlePrint = () => {
const content = reportRef.current.innerHTML;
const win = window.open("", "_blank");
let html = "<!DOCTYPE html><html><head><title>AgriScale Load Report</title><style>";
html += "* { box-sizing: border-box; margin:0; padding:0; }";
html += "body { font-family: 'IBM Plex Sans', sans-serif; background:#fff; color:#111; padding:32px 40px; font-size:11pt; }";
html += ".report-wrap { max-width: 760px; margin:0 auto; }";
html += "table { width:100%; border-collapse:collapse; font-size:10pt; margin-bottom:16px; }";
html += "th { font-family:'IBM Plex Mono',monospace; font-size:8pt; letter-spacing:0.12em; text-transform:uppercase; padding:6px 10px; text-align:left; color:#444; border-bottom:2px solid #111; }";
html += "td { padding:7px 10px; border-bottom:1px solid #eee; }";
html += "tr:nth-child(even) td { background:#f9f9f9; }";
html += "@media print { body{padding:16px 20px;} }";
html += "</style></head><body><div class=\"report-wrap\">" + content + "</div></body></html>";
win.document.write(html);
win.document.close();
win.focus();
setTimeout(()=>win.print(), 400);
};

const th = {fontFamily:"'IBM Plex Mono',monospace",fontSize:"9px",letterSpacing:"0.12em",color:"#666",padding:"6px 10px",borderBottom:"2px solid #111",textAlign:"left"};
const td = {padding:"7px 10px",borderBottom:"1px solid #eee",fontSize:"11px"};

return (
<div style={{position:"fixed",inset:0,background:"rgba(30,50,20,0.65)",zIndex:400,overflowY:"auto",padding:"20px"}}>
<div style={{maxWidth:"800px",margin:"0 auto"}}>
<div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:"14px"}}>
<span style={{color:"#e8f0e0",fontFamily:"'IBM Plex Mono',monospace",fontSize:"12px",letterSpacing:"0.15em"}}>PRINT PREVIEW</span>
<div style={{display:"flex",gap:"8px"}}>
<button onClick={handlePrint} style={{background:"#e8e2d8",border:"1px solid #4a5568",color:"#4a5568",fontFamily:"'IBM Plex Mono',monospace",fontSize:"11px",padding:"8px 20px",borderRadius:"4px",cursor:"pointer"}}>🖨 PRINT / SAVE PDF</button>
<button onClick={onClose} style={{background:"#fff0f0",border:"1px solid #e0c0c0",color:"#c05040",fontFamily:"'IBM Plex Mono',monospace",fontSize:"11px",padding:"8px 16px",borderRadius:"4px",cursor:"pointer"}}>✕ CLOSE</button>
</div>
</div>
<div ref={reportRef} style={{background:"#fff",color:"#111",fontFamily:"'IBM Plex Sans',sans-serif",padding:"28px 32px",borderRadius:"6px",border:"1px solid #ddd"}}>
<div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-end",borderBottom:"3px solid #111",paddingBottom:"14px",marginBottom:"20px"}}>
<div style={{fontFamily:"'IBM Plex Mono',monospace",fontSize:"20px",fontWeight:700,letterSpacing:"0.05em"}}>AGRI<span style={{color:"#888"}}>SCALE</span></div>
<div style={{textAlign:"right",fontSize:"11px",color:"#666",lineHeight:1.7}}>
<div style={{fontWeight:700}}>{reportDate}</div>
<div>Printed: {printTime}</div>
</div>
</div>

<div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:"12px",marginBottom:"20px"}}>
{[
["TOTAL LOADS", String(allLoads.length)],
["TOTAL WEIGHT", grandTotalLbs.toLocaleString()+" lbs"],
["TOTAL BUSHELS", grandTotalBu.toLocaleString("en-US",{maximumFractionDigits:0})+" bu"],
["FIELDS ACTIVE", (fields||[]).filter(f=>(f.loads||[]).length>0).length+" of "+(fields||[]).length],
].map(([label,val])=>(
<div key={label} style={{border:"1px solid #ddd",borderRadius:"4px",padding:"10px 14px"}}>
<div style={{fontFamily:"'IBM Plex Mono',monospace",fontSize:"8px",letterSpacing:"0.18em",color:"#888",marginBottom:"4px"}}>{label}</div>
<div style={{fontFamily:"'IBM Plex Mono',monospace",fontSize:"18px",fontWeight:700}}>{val}</div>
</div>
))}
</div>

<div style={{fontFamily:"'IBM Plex Mono',monospace",fontSize:"9px",letterSpacing:"0.2em",color:"#888",marginTop:"20px",marginBottom:"8px",paddingTop:"12px",borderTop:"1px solid #ddd"}}>ALL LOADS — DETAILED</div>
<table>
<thead><tr>
{["#","DATE","TIME","OPERATOR","FIELD","PRODUCT","BIN","TRUCK","NET WEIGHT","BUSHELS"].map((h,i)=>(
<th key={h} style={{...th,textAlign:i>=8?"right":"left"}}>{h}</th>
))}
</tr></thead>
<tbody>
{allLoads.map((load,i)=>{
const binForLoad = (bins||[]).find(b=>b.id===load.binId);
return (
<tr key={load.id} style={{background:i%2===1?"#f9f9f9":"#fff"}}>
<td style={{...td,fontFamily:"'IBM Plex Mono',monospace",color:"#aaa",fontSize:"10px"}}>#{load.splitLabel||i+1}</td>
<td style={{...td,fontFamily:"'IBM Plex Mono',monospace",fontSize:"10px"}}>{load.date}</td>
<td style={{...td,fontFamily:"'IBM Plex Mono',monospace",fontSize:"10px"}}>{load.timeOnly}</td>
<td style={td}>{load.operator ? <span style={{background:"#e8f4e0",borderRadius:"3px",padding:"1px 7px",fontFamily:"'IBM Plex Mono',monospace",fontSize:"10px",color:"#3a6a28"}}>{load.operator}</span> : <span style={{color:"#bbb",fontSize:"10px"}}>—</span>}</td>
<td style={td}><span style={{background:"#f0f0f0",borderRadius:"3px",padding:"1px 7px",fontFamily:"'IBM Plex Mono',monospace",fontSize:"10px"}}>{load.fieldName}</span></td>
<td style={{...td,fontFamily:"'IBM Plex Mono',monospace",fontSize:"10px"}}>{load.grainName}</td>
<td style={td}><span style={{background:"#e8f0e8",borderRadius:"3px",padding:"1px 7px",fontFamily:"'IBM Plex Mono',monospace",fontSize:"10px"}}>{binForLoad?binForLoad.name:"—"}</span></td>
<td style={td}>
{load.truckColor ? (
<span style={{display:"inline-flex",alignItems:"center",gap:"5px",fontFamily:"'IBM Plex Mono',monospace",fontSize:"10px"}}>
<span style={{display:"inline-block",width:"10px",height:"10px",borderRadius:"2px",background:load.truckColor,border:"1px solid rgba(0,0,0,.2)",flexShrink:0}}/>
{load.truckName||""}
</span>
) : <span style={{color:"#aaa",fontSize:"10px"}}>—</span>}
</td>
<td style={{...td,textAlign:"right",fontFamily:"'IBM Plex Mono',monospace",fontWeight:600}}>{load.net.toLocaleString()} lbs</td>
<td style={{...td,textAlign:"right",fontFamily:"'IBM Plex Mono',monospace",fontWeight:600,color:"#c47d0a"}}>{buOf(load).toFixed(1)} bu</td>
</tr>
);
})}
{allLoads.length===0 && <tr><td colSpan={10} style={{...td,textAlign:"center",color:"#bbb"}}>No loads recorded</td></tr>}
{allLoads.length>0 && (
<tr>
<td colSpan={8} style={{...td,fontFamily:"'IBM Plex Mono',monospace",fontWeight:700,fontSize:"10px",borderTop:"2px solid #111"}}>GRAND TOTAL ({allLoads.length} loads)</td>
<td style={{...td,textAlign:"right",fontFamily:"'IBM Plex Mono',monospace",fontWeight:700,borderTop:"2px solid #111"}}>{grandTotalLbs.toLocaleString()} lbs</td>
<td style={{...td,textAlign:"right",fontFamily:"'IBM Plex Mono',monospace",fontWeight:700,borderTop:"2px solid #111",color:"#c47d0a"}}>{grandTotalBu.toLocaleString("en-US",{maximumFractionDigits:0})} bu</td>
</tr>
)}
</tbody>
</table>

<div style={{fontFamily:"'IBM Plex Mono',monospace",fontSize:"9px",letterSpacing:"0.2em",color:"#888",marginTop:"20px",marginBottom:"8px",paddingTop:"12px",borderTop:"1px solid #ddd"}}>SUMMARY BY FIELD</div>
<table>
<thead><tr>
{["FIELD","ACRES","LOADS","TOTAL WEIGHT","TOTAL BU","YIELD / ACRE"].map((h,i)=>(
<th key={h} style={{...th,textAlign:i>=3?"right":"left"}}>{h}</th>
))}
</tr></thead>
<tbody>
{[...(fields||[])].sort((a,b)=>(a.name||"").localeCompare(b.name||"", undefined, {numeric:true, sensitivity:"base"})).map(field=>{
const loads=(field.loads||[]).filter(Boolean);
if(!loads.length) return null;
const totLbs=loads.reduce((s,l)=>s+l.net,0);
const totBu=loads.reduce((s,l)=>s+buOf(l),0);
const acres=parseFloat(field.acres)||0;
return (
<tr key={field.id}>
<td style={td}>{field.name}</td>
<td style={{...td,textAlign:"right",fontFamily:"'IBM Plex Mono',monospace"}}>{acres||"—"}</td>
<td style={{...td,textAlign:"right",fontFamily:"'IBM Plex Mono',monospace"}}>{loads.length}</td>
<td style={{...td,textAlign:"right",fontFamily:"'IBM Plex Mono',monospace"}}>{totLbs.toLocaleString()} lbs</td>
<td style={{...td,textAlign:"right",fontFamily:"'IBM Plex Mono',monospace",color:"#c47d0a"}}>{totBu.toFixed(0)} bu</td>
<td style={{...td,textAlign:"right",fontFamily:"'IBM Plex Mono',monospace"}}>{acres>0?(totBu/acres).toFixed(1)+" bu/ac":"—"}</td>
</tr>
);
})}
</tbody>
</table>

<div style={{fontFamily:"'IBM Plex Mono',monospace",fontSize:"9px",letterSpacing:"0.2em",color:"#888",marginTop:"20px",marginBottom:"8px",paddingTop:"12px",borderTop:"1px solid #ddd"}}>SUMMARY BY INSURANCE UNIT</div>
{unitBreakdown.length===0 && <p style={{fontSize:"11px",color:"#bbb",textAlign:"center",padding:"14px 0"}}>No loads with an insurance unit recorded</p>}
{unitBreakdown.map(u=>(
<div key={u.unit} style={{marginBottom:"18px"}}>
<div style={{display:"flex",justifyContent:"space-between",alignItems:"baseline",marginBottom:"6px",paddingBottom:"4px",borderBottom:"1px solid #ccc"}}>
<div style={{fontFamily:"'IBM Plex Mono',monospace",fontWeight:700,fontSize:"13px"}}>{u.unit}</div>
<div style={{fontSize:"11px",color:"#666"}}>
{u.totAcres!=null?`${u.totAcres} ac · `:""}{u.totBu.toFixed(0)} bu{u.unitYieldPerAc!=null?` · ${u.unitYieldPerAc.toFixed(1)} bu/ac`:""}
</div>
</div>
<table>
<thead><tr>
{["FIELD","CROP","LOADS","TOTAL BU","ACRES","BU/AC"].map((h,i)=>(
<th key={h} style={{...th,textAlign:i>=2?"right":"left"}}>{h}</th>
))}
</tr></thead>
<tbody>
{u.fields.map((f,i)=>(
<tr key={i}>
<td style={td}>{f.fieldName}</td>
<td style={td}>{f.crop}</td>
<td style={{...td,textAlign:"right",fontFamily:"'IBM Plex Mono',monospace"}}>{f.loads}</td>
<td style={{...td,textAlign:"right",fontFamily:"'IBM Plex Mono',monospace",color:"#c47d0a"}}>{f.totBu.toFixed(0)} bu</td>
<td style={{...td,textAlign:"right",fontFamily:"'IBM Plex Mono',monospace"}}>{f.unitAcres!=null?f.unitAcres:"—"}</td>
<td style={{...td,textAlign:"right",fontFamily:"'IBM Plex Mono',monospace"}}>{(f.unitAcres>0)?(f.totBu/f.unitAcres).toFixed(1)+" bu/ac":"—"}</td>
</tr>
))}
</tbody>
</table>
<div style={{marginTop:"8px",paddingTop:"6px",borderTop:"1px dashed #ccc"}}>
{u.crops.map(c=>(
<div key={c.crop} style={{fontSize:"11px",color:"#444",padding:"2px 0"}}>
Total <strong>{c.crop}</strong> for {u.unit} = <span style={{fontFamily:"'IBM Plex Mono',monospace",color:"#c47d0a",fontWeight:700}}>{c.totBu.toFixed(0)} bu</span>
</div>
))}
</div>
</div>
))}

<div style={{fontFamily:"'IBM Plex Mono',monospace",fontSize:"9px",letterSpacing:"0.2em",color:"#888",marginTop:"20px",marginBottom:"8px",paddingTop:"12px",borderTop:"1px solid #ddd"}}>SUMMARY BY BIN</div>
<table>
<thead><tr>
{["BIN","CROP","% FULL","LOADS","TOTAL BU","FIELDS"].map((h,i)=>(
<th key={h} style={{...th,textAlign:i>=2&&i<=4?"right":"left"}}>{h}</th>
))}
</tr></thead>
<tbody>
{binSummaryRows.map((b)=>(
<tr key={b.id}>
<td style={td}>{b.name}</td>
<td style={td}>{b.crop}</td>
<td style={{...td,textAlign:"right",fontFamily:"'IBM Plex Mono',monospace"}}>{b.pctFull.toFixed(1)}%</td>
<td style={{...td,textAlign:"right",fontFamily:"'IBM Plex Mono',monospace"}}>{b.loads}</td>
<td style={{...td,textAlign:"right",fontFamily:"'IBM Plex Mono',monospace",color:"#c47d0a"}}>{b.totBu.toFixed(0)} bu</td>
<td style={td}>{b.fields.length ? b.fields.map(f=>`${f.name} (${f.bu.toFixed(0)} bu)`).join(", ") : "—"}</td>
</tr>
))}
{binSummaryRows.length===0 && <tr><td colSpan={6} style={{...td,textAlign:"center",color:"#bbb"}}>No bins</td></tr>}
</tbody>
</table>
</div>
</div>
</div>
);
}
