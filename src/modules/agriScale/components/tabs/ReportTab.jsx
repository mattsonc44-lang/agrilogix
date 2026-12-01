

// Extracted from AgriScaleModule (index.jsx). Every prop is a value or setter
// from AgriScaleModule, passed under the same name.
export function ReportTab({ binSummary, btnBase, guaranteeProgress, openFLExport, perms, safeFields, setShowReport, sortedFields, totalLoads, unitBreakdown }) {
return (<>
<div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:"12px",gap:"6px"}}>
<div style={{fontFamily:"'Orbitron',monospace",fontSize:"13px",color:"#4a5568",letterSpacing:"0.12em"}}>HARVEST REPORT</div>
<button onClick={openFLExport} style={{...btnBase,padding:"5px 10px",fontSize:"9px",letterSpacing:"0.1em",background:"#e8f0e4",color:"#4a7535",border:"1px solid #b0c8a0",boxShadow:"0 2px 0 #90a880"}}>↑ EXPORT HARVEST</button>
<button onClick={()=>setShowReport(true)} style={{...btnBase,padding:"5px 10px",fontSize:"9px",letterSpacing:"0.1em",background:"#f0ede4",color:"#7a5a3a",border:"1px solid #c8b090",boxShadow:"0 2px 0 #a89070"}}>🖨 PRINT REPORT</button>
</div>
<div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"8px",marginBottom:"12px"}}>
{[
["TOTAL LOADS",totalLoads],
["TOTAL FIELDS",safeFields.length],
["TOTAL BUSHELS",safeFields.reduce((s,f)=>s+(f.loads||[]).reduce((ss,l)=>ss+(l.net/(l.grainBushelLbs||60)),0),0).toFixed(0)],
["TOTAL TONS",(safeFields.reduce((s,f)=>s+(f.loads||[]).reduce((ss,l)=>ss+l.net,0),0)/2000).toFixed(1)],
].map(([l,v])=>(
<div key={l} style={{background:"#f5f3ef",border:"1px solid #ddd8d0",borderRadius:"4px",padding:"10px",textAlign:"center"}}>
<div style={{fontFamily:"'IBM Plex Mono',monospace",fontSize:"24px",color:"#4a7535"}}>{v}</div>
<div style={{fontSize:"8px",color:"#6a7280",letterSpacing:"0.15em",marginTop:"2px"}}>{l}</div>
</div>
))}
</div>

{/* Guarantee progress by Insurance Unit — bushels logged vs. guaranteed yield */}
{perms.canViewInsurance && guaranteeProgress.length>0 && (<>
<div style={{fontFamily:"'Orbitron',monospace",fontSize:"11px",color:"#4a5568",letterSpacing:"0.1em",marginBottom:"8px",marginTop:"4px"}}>GUARANTEE PROGRESS</div>
<div style={{background:"#fdf3df",border:"1px solid #e0c078",borderRadius:"4px",padding:"9px 11px",marginBottom:"10px",fontSize:"9px",color:"#7a5008",lineHeight:1.6,letterSpacing:"0.02em"}}>
⚠ Not a claim determination. This compares bushels logged here to the Guaranteed Yield entered on each field — it doesn't know your policy's full terms, unit structure at the insurer, or adjuster-verified yields. Contact your crop insurance agent with coverage questions.
</div>
{guaranteeProgress.map(u=>{
const pct = u.pct;
const barPct = Math.max(0,Math.min(pct,100));
const barColor = pct>=100 ? "#4a7535" : pct>=60 ? "#c47d0a" : "#b0623a";
const statusColor = pct>=100 ? "#4a7535" : "#a06010";
const statusLabel = pct>=100 ? "Guarantee bushels logged" : "Below guarantee pace so far";
return (
<div key={u.unit} style={{background:"#f5f3ef",border:"1px solid #ddd8d0",borderRadius:"4px",padding:"10px",marginBottom:"8px"}}>
<div style={{display:"flex",justifyContent:"space-between",alignItems:"baseline",marginBottom:"6px",flexWrap:"wrap",gap:"4px"}}>
<div style={{fontFamily:"'Orbitron',monospace",fontSize:"12px",color:"#4a5568",letterSpacing:"0.08em"}}>{u.unit}</div>
<div style={{fontSize:"9px",fontWeight:700,color:statusColor,letterSpacing:"0.04em"}}>{statusLabel}</div>
</div>
<div style={{background:"#e8e4dc",borderRadius:"3px",height:"7px",overflow:"hidden",marginBottom:"5px"}}>
<div style={{background:barColor,height:"100%",width:`${barPct}%`}}/>
</div>
<div style={{fontSize:"9px",color:"#6a7280",fontFamily:"'IBM Plex Mono',monospace"}}>
{u.harvestedBu.toFixed(0)} of {u.guaranteeBu.toFixed(0)} guarantee bu logged ({pct.toFixed(0)}%)
</div>
</div>
);
})}
</>)}

{/* Breakdown by Insurance Unit, then Field */}
<div style={{fontFamily:"'Orbitron',monospace",fontSize:"11px",color:"#4a5568",letterSpacing:"0.1em",marginBottom:"8px",marginTop:"4px"}}>BREAKDOWN BY INSURANCE UNIT</div>
{unitBreakdown.length===0 && (
<div style={{fontSize:"10px",color:"#b0a870",textAlign:"center",padding:"14px 0",marginBottom:"8px"}}>No loads with an insurance unit recorded</div>
)}
{unitBreakdown.map(u=>(
<div key={u.unit} style={{background:"#f5f3ef",border:"1px solid #ddd8d0",borderRadius:"4px",padding:"10px",marginBottom:"10px"}}>
<div style={{display:"flex",justifyContent:"space-between",alignItems:"baseline",marginBottom:"6px",paddingBottom:"5px",borderBottom:"1px solid #ddd8d0"}}>
<div style={{fontFamily:"'Orbitron',monospace",fontSize:"12px",color:"#4a5568",letterSpacing:"0.08em"}}>{u.unit}</div>
<div style={{fontSize:"9px",color:"#6a7280"}}>
{u.totAcres!=null?`${u.totAcres} ac · `:""}{u.totBu.toFixed(0)} bu{u.unitYieldPerAc!=null?` · ${u.unitYieldPerAc.toFixed(1)} bu/ac`:""}
</div>
</div>
{u.fields.map((f,i)=>(
<div key={i} style={{display:"flex",justifyContent:"space-between",alignItems:"center",fontSize:"9px",color:"#4a5568",padding:"4px 0",borderBottom:i<u.fields.length-1?"1px solid #e8e4dc":"none",gap:"8px"}}>
<div style={{flex:1,minWidth:0}}>
<span style={{fontWeight:700}}>{f.fieldName}</span> <span style={{color:"#6a7280"}}>· {f.crop} · {f.loads} load{f.loads!==1?"s":""}</span>
</div>
<div style={{display:"flex",gap:"10px",flexShrink:0,fontFamily:"'IBM Plex Mono',monospace"}}>
<span style={{color:"#c47d0a"}}>{f.totBu.toFixed(0)} bu</span>
<span>{f.unitAcres!=null?`${f.unitAcres} ac`:"—"}</span>
<span>{(f.unitAcres>0)?(f.totBu/f.unitAcres).toFixed(1)+" bu/ac":"—"}</span>
{perms.canViewCosts&&<span style={{color:"#4a7535"}}>{f.grainPrice?`$${(f.totBu*parseFloat(f.grainPrice||0)).toFixed(0)}`:"—"}</span>}
</div>
</div>
))}
<div style={{marginTop:"6px",paddingTop:"5px",borderTop:"1px dashed #ccc4b8"}}>
{u.crops.map(c=>(
<div key={c.crop} style={{fontSize:"9px",color:"#4a5568",padding:"1px 0"}}>
Total <strong>{c.crop}</strong> for {u.unit} = <span style={{fontFamily:"'IBM Plex Mono',monospace",color:"#c47d0a",fontWeight:700}}>{c.totBu.toFixed(0)} bu</span>
</div>
))}
</div>
</div>
))}

{sortedFields.map(f=>{
const totalBu=(f.loads||[]).reduce((s,l)=>s+(l.net/(l.grainBushelLbs||60)),0);
if(!(f.loads||[]).length) return null;
return(<div key={f.id} style={{background:"#f5f3ef",border:"1px solid #ddd8d0",borderRadius:"4px",padding:"10px",marginBottom:"8px"}}>
<div style={{fontFamily:"'Orbitron',monospace",fontSize:"11px",color:"#4a7535",letterSpacing:"0.08em",marginBottom:"6px"}}>{f.name}</div>
<div style={{fontSize:"9px",color:"#4a5568",letterSpacing:"0.08em",lineHeight:1.8}}>
<div>LOADS: {(f.loads||[]).length}</div>
<div>BUSHELS: {totalBu.toFixed(0)} BU</div>
<div>TONS: {((f.loads||[]).reduce((s,l)=>s+l.net,0)/2000).toFixed(1)}</div>
{f.acres>0&&<div>YIELD: {(totalBu/f.acres).toFixed(1)} BU/AC</div>}
{f.grainPrice&&perms.canViewCosts&&<div style={{color:"#4a7535"}}>REVENUE: ${(totalBu*parseFloat(f.grainPrice||0)).toFixed(0)}</div>}
</div>
</div>);
})}

{/* Breakdown by Bin */}
<div style={{fontFamily:"'Orbitron',monospace",fontSize:"11px",color:"#4a5568",letterSpacing:"0.1em",marginBottom:"8px",marginTop:"16px"}}>BIN SUMMARY</div>
{binSummary.map(b=>(
<div key={b.id} style={{background:"#f5f3ef",border:"1px solid #ddd8d0",borderRadius:"4px",padding:"10px",marginBottom:"8px"}}>
<div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:"4px"}}>
<div style={{fontFamily:"'Orbitron',monospace",fontSize:"11px",color:"#4a7535",letterSpacing:"0.08em"}}>{b.name}</div>
<div style={{fontSize:"11px",fontWeight:700,color:b.pctFull>=95?"#dc2626":b.pctFull>=80?"#c47d0a":"#4a5568"}}>{b.pctFull.toFixed(1)}% FULL</div>
</div>
<div style={{fontSize:"9px",color:"#4a5568",letterSpacing:"0.08em",lineHeight:1.8}}>
<div>CROP: {b.crop}</div>
<div>LOADS: {b.loads} · TOTAL: {b.totBu.toFixed(0)} BU</div>
<div>FIELDS: {b.fields.length?b.fields.map(f=>`${f.name} (${f.bu.toFixed(0)} bu)`).join(", "):"—"}</div>
</div>
</div>
))}
</>);
}
