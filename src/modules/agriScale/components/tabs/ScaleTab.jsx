import { sumLoadsBushels } from "../../../../core/agriscale.js";
import { FALLBACK_GRAIN, UNITS } from "../../constants.js";
import { AS } from "../../theme.js";
import { fmtWt } from "../../utils.js";

// Extracted from AgriScaleModule (index.jsx). Every prop is a value or setter
// from AgriScaleModule, passed under the same name.
export function ScaleTab({ activeBin, activeBinId, activeField, activeFieldId, activeUnit, bins, canRecord, deleteLoad, fieldInsUnits, grain, grainIdx, netLbs, onKey, rawLbs, recordLoad, safeGrains, safeTrucks, setABId, setAFId, setActiveUnit, setEL, setGrainIdx, setTare, setTruckColor, setUnit, sortedBins, sortedFields, tare, truckColor, unit }) {
return (<>
{/* Destination bin — compact card with an inline fill bar instead of the full silo
graphic (still available on the BINS tab); stays on whatever bin was last picked. */}
{(()=>{
const g=safeGrains.find(x=>x&&x.name===activeBin?.grainName)||FALLBACK_GRAIN;
const pct=activeBin&&activeBin.capacityBu>0?Math.min(100,activeBin.storedLbs/(g.bushel_lbs||60)/activeBin.capacityBu*100):0;
return(
<div style={{background:AS.card,border:`1px solid ${AS.border}`,borderRadius:"12px",padding:"10px 12px",marginBottom:"8px"}}>
<div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:"7px"}}>
<span style={{fontSize:"11px",color:AS.textFaint,fontFamily:"'Barlow',sans-serif"}}>Destination bin</span>
{activeBin&&<span style={{fontSize:"11px",color:AS.teal,fontWeight:600,fontFamily:"'Barlow',sans-serif"}}>{pct.toFixed(0)}% full</span>}
</div>
<select
value={activeBinId!=null?String(activeBinId):""}
onChange={e=>{ const picked=sortedBins.find(b=>String(b.id)===e.target.value); if(picked) setABId(picked.id); }}
style={{width:"100%",padding:"11px 12px",fontSize:"15px",fontWeight:500,fontFamily:"'Barlow',sans-serif",background:AS.cardAlt,border:"none",borderRadius:"8px",color:AS.text,outline:"none",marginBottom:"7px"}}
>
{sortedBins.map(b=>{
const bg=safeGrains.find(x=>x&&x.name===b.grainName)||FALLBACK_GRAIN;
const bpct=b.capacityBu>0?Math.min(100,b.storedLbs/(bg.bushel_lbs||60)/b.capacityBu*100):0;
return(<option key={b.id} value={String(b.id)}>{b.name}{b.location?` — ${b.location}`:""} ({bpct.toFixed(0)}%)</option>);
})}
</select>
<div style={{height:"6px",borderRadius:"4px",background:AS.tealBg,overflow:"hidden"}}>
<div style={{width:`${pct}%`,height:"100%",background:pct>=95?AS.danger:pct>=80?AS.amber:AS.teal,transition:"width .2s"}}/>
</div>
</div>
);
})()}

{/* Display unit + commodity + field + insurance unit + truck */}
<div style={{display:"flex",flexDirection:"column",gap:"8px",marginBottom:"8px"}}>
{/* Unit toggle */}
<div style={{display:"flex",gap:"5px",background:AS.cardAlt,borderRadius:"10px",padding:"4px"}}>
{UNITS.map(u=>(
<button key={u} onClick={()=>setUnit(u)} style={{cursor:"pointer",flex:1,padding:"10px 0",fontSize:"14px",fontWeight:500,fontFamily:"'Barlow',sans-serif",borderRadius:"7px",background:unit===u?AS.card:"transparent",border:"none",color:unit===u?AS.text:AS.textSoft,boxShadow:unit===u?`0 0 0 1px ${AS.border}`:"none"}}>
{u}
</button>
))}
</div>
{/* Commodity */}
<div style={{background:AS.amberBg,borderRadius:"12px",padding:"10px 12px"}}>
<div style={{fontSize:"11px",color:AS.amberText,opacity:0.75,marginBottom:"7px",fontFamily:"'Barlow',sans-serif"}}>Commodity · {grain.bushel_lbs} lbs/bu</div>
<div style={{display:"flex",gap:"6px",flexWrap:"wrap"}}>
{safeGrains.map((g,i)=>(
<button key={i} onClick={()=>setGrainIdx(i)} style={{cursor:"pointer",padding:"9px 16px",fontSize:"13px",fontWeight:500,fontFamily:"'Barlow',sans-serif",borderRadius:"20px",border:"none",background:grainIdx===i?(g.color||AS.amber):"rgba(255,255,255,.55)",color:grainIdx===i?"#fff":AS.amberText}}>
{g.name}
</button>
))}
</div>
</div>
{/* Field */}
<div style={{background:AS.greenBg,borderRadius:"12px",padding:"10px 12px"}}>
<div style={{fontSize:"11px",color:AS.greenText,opacity:0.75,marginBottom:"7px",fontFamily:"'Barlow',sans-serif"}}>Field</div>
<select
value={activeFieldId!=null?String(activeFieldId):""}
onChange={e=>{ const picked=sortedFields.find(f=>String(f.id)===e.target.value); if(picked) setAFId(picked.id); }}
style={{width:"100%",padding:"11px 12px",fontSize:"15px",fontWeight:500,fontFamily:"'Barlow',sans-serif",background:"rgba(255,255,255,.55)",border:"none",borderRadius:"8px",color:AS.greenText,outline:"none"}}
>
{sortedFields.map(f=>(
<option key={f.id} value={String(f.id)}>{f.name} ({(f.loads||[]).length})</option>
))}
</select>
{/* Live off-field bushels + avg bu/ac — same math the REPORT tab's per-field
cards use (sumLoadsBushels), just surfaced right where the loads are being
logged so whoever's running the scale can see it climb load by load without
switching tabs. Recomputes automatically since activeField comes straight
from state, which recordLoad() updates on every "Log load." */}
{activeField && (activeField.loads||[]).length > 0 && (()=>{
const fieldTotalBu = sumLoadsBushels(activeField.loads);
const fieldAcres = parseFloat(activeField.acres) || 0;
return (
<div style={{display:"flex",gap:"10px",marginTop:"9px",paddingTop:"9px",borderTop:"1px solid rgba(255,255,255,.6)"}}>
<div style={{flex:1}}>
<div style={{fontSize:"9px",letterSpacing:"0.08em",color:AS.greenText,opacity:0.65,fontFamily:"'Barlow',sans-serif"}}>OFF FIELD</div>
<div style={{fontSize:"16px",fontWeight:700,fontFamily:"'IBM Plex Mono',monospace",color:AS.greenText}}>{fieldTotalBu.toFixed(0)} bu</div>
</div>
<div style={{flex:1}}>
<div style={{fontSize:"9px",letterSpacing:"0.08em",color:AS.greenText,opacity:0.65,fontFamily:"'Barlow',sans-serif"}}>AVG</div>
<div style={{fontSize:"16px",fontWeight:700,fontFamily:"'IBM Plex Mono',monospace",color:AS.greenText}}>{fieldAcres>0?(fieldTotalBu/fieldAcres).toFixed(1)+" bu/ac":"—"}</div>
</div>
</div>
);
})()}
</div>
{/* Insurance Unit — pulled from the active field's Insurance Unit(s) set in AgriPlan; defaults to None. */}
<div style={{background:AS.blueBg,borderRadius:"12px",padding:"10px 12px"}}>
<div style={{fontSize:"11px",color:AS.blueText,opacity:0.75,marginBottom:"7px",fontFamily:"'Barlow',sans-serif"}}>Insurance unit</div>
<select
value={activeUnit||""}
onChange={e=>setActiveUnit(e.target.value)}
style={{width:"100%",padding:"11px 12px",fontSize:"15px",fontWeight:500,fontFamily:"'Barlow',sans-serif",background:"rgba(255,255,255,.55)",border:"none",borderRadius:"8px",color:AS.blueText,outline:"none"}}
>
<option value="">None</option>
{fieldInsUnits.map(u=>(<option key={u} value={u}>{u}</option>))}
</select>
</div>
{/* Truck */}
<div style={{background:AS.card,border:`1px solid ${AS.border}`,borderRadius:"12px",padding:"10px 12px"}}>
<div style={{fontSize:"11px",color:AS.textFaint,marginBottom:"7px",fontFamily:"'Barlow',sans-serif"}}>Truck</div>
<div style={{display:"flex",gap:"6px",flexWrap:"wrap"}}>
{safeTrucks.map(t=>(
<button key={t.id} onClick={()=>setTruckColor(t.id)} style={{cursor:"pointer",padding:"9px 16px",fontSize:"13px",fontWeight:500,fontFamily:"'Barlow',sans-serif",borderRadius:"20px",background:t.hex,color:t.text,border:"none",boxShadow:truckColor===t.id?`0 0 0 2px ${AS.text}`:"none"}}>
{t.name}
</button>
))}
</div>
</div>
</div>

{/* Weight display — dark "instrument" readout, accent stripe matches the active
commodity's own color so it visually ties back to the Commodity card above. */}
<div style={{background:AS.readout,borderRadius:"14px",padding:"20px 20px 16px",marginBottom:"10px",position:"relative",overflow:"hidden",border:"1px solid rgba(255,255,255,.08)",borderTop:`3px solid ${grain.color||AS.amber}`}}>
<div style={{textAlign:"center"}}>
<div style={{fontSize:"11px",color:AS.readoutMuted,letterSpacing:"0.12em",marginBottom:"6px",fontFamily:"'Barlow',sans-serif"}}>NET WEIGHT</div>
<div style={{display:"flex",alignItems:"baseline",justifyContent:"center",gap:"8px"}}>
<span style={{fontFamily:"'IBM Plex Mono',monospace",fontSize:"52px",fontWeight:700,color:AS.readoutText,lineHeight:1,fontVariantNumeric:"tabular-nums"}}>
{fmtWt(netLbs,unit,grain.bushel_lbs).value}
</span>
<span style={{fontSize:"18px",color:grain.color||AS.amber,fontWeight:600,fontFamily:"'Barlow',sans-serif"}}>{fmtWt(netLbs,unit,grain.bushel_lbs).label}</span>
</div>
</div>
<div style={{display:"flex",gap:"32px",marginTop:"16px",paddingTop:"12px",borderTop:`1px solid rgba(255,255,255,.1)`,justifyContent:"center"}}>
{[{label:"GROSS",lbs:rawLbs},{label:"TARE",lbs:tare}].map(({label,lbs})=>(
<div key={label} style={{textAlign:"center"}}>
<div style={{fontSize:"10px",color:AS.readoutMuted,letterSpacing:"0.1em",fontFamily:"'Barlow',sans-serif"}}>{label}</div>
<div style={{fontSize:"16px",color:AS.readoutText,fontFamily:"'IBM Plex Mono',monospace",fontWeight:600}}>{fmtWt(lbs,unit,grain.bushel_lbs).value} <span style={{fontSize:"11px",color:AS.readoutMuted}}>{fmtWt(lbs,unit,grain.bushel_lbs).label}</span></div>
</div>
))}
</div>
</div>

{/* Tare button */}
<button onClick={()=>setTare(rawLbs)} style={{cursor:"pointer",width:"100%",padding:"13px",fontSize:"14px",fontWeight:500,fontFamily:"'Barlow',sans-serif",background:AS.cardAlt,color:AS.textSoft,border:"none",borderRadius:"10px",marginBottom:"7px"}}>
Set tare — {fmtWt(rawLbs,unit,grain.bushel_lbs).value} {fmtWt(rawLbs,unit,grain.bushel_lbs).label}
</button>

{/* Numpad */}
<div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:"7px",marginBottom:"9px"}}>
{["7","8","9","4","5","6","1","2","3","⌫","0","CLR"].map(k=>(
<button key={k} className="as-numkey" onClick={()=>onKey(k)} style={{cursor:"pointer",padding:"15px 0",fontSize:"17px",fontWeight:500,fontFamily:"'Barlow',sans-serif",borderRadius:"10px",background:k==="CLR"?AS.dangerBg:k==="⌫"?AS.amberBg:AS.cardAlt,color:k==="CLR"?AS.danger:k==="⌫"?AS.amberText:AS.text,border:"none"}}>
{k}
</button>
))}
</div>

{/* Record button */}
<button className="as-record-btn" onClick={recordLoad} disabled={!canRecord} style={{width:"100%",padding:"15px",fontSize:"14px",fontWeight:600,fontFamily:"'Barlow',sans-serif",letterSpacing:"0.02em",background:canRecord?AS.teal:AS.borderStrong,color:canRecord?"#fff":AS.textFaint,border:"none",borderRadius:"12px",cursor:canRecord?"pointer":"not-allowed",transition:"all .15s",animation:canRecord?"as-pulse 2s infinite":"none"}}>
Log load
</button>

{/* Recent loads for active field */}
{(activeField?.loads||[]).length > 0 && (
<div style={{marginTop:"12px",background:AS.card,border:`1px solid ${AS.border}`,borderRadius:"12px",padding:"10px 12px"}}>
<div style={{fontSize:"11px",color:AS.textFaint,marginBottom:"6px",fontFamily:"'Barlow',sans-serif"}}>Recent loads — {activeField.name}</div>
<div style={{maxHeight:"320px",overflowY:"auto"}}>
{[...(activeField?.loads||[])].reverse().slice(0,10).map(l=>{
const f=fmtWt(l.net,unit,l.grainBushelLbs||60);
const bu=(l.net/(l.grainBushelLbs||60)).toFixed(1);
const tHex=l.truckColor||"#f0f0f0";
const bn=bins.find(b=>b.id===l.binId);
return(<div key={l.id} style={{borderBottom:`1px solid ${AS.border}`,padding:"9px 2px",color:AS.text,fontFamily:"'Barlow',sans-serif"}}>
<div style={{display:"flex",gap:"8px",alignItems:"center"}}>
<div style={{width:"10px",height:"10px",borderRadius:"50%",background:tHex,flexShrink:0}}/>
<span style={{flex:1,fontSize:"18px",fontWeight:600,color:AS.text}}>{bu} <span style={{fontSize:"12px",color:AS.textFaint,fontWeight:400}}>bu</span></span>
<span style={{fontSize:"13px",color:AS.textSoft}}>{f.value} {f.label}</span>
</div>
<div style={{display:"flex",gap:"7px",alignItems:"center",marginTop:"5px",fontSize:"11px",flexWrap:"wrap"}}>
<span style={{background:AS.amberBg,borderRadius:"20px",padding:"2px 9px",color:AS.amberText}}>{l.grainName||"?"}</span>
{l.insuranceUnit&&l.insuranceUnit!=="none"&&<span style={{background:AS.blueBg,borderRadius:"20px",padding:"2px 9px",color:AS.blueText}}>{l.insuranceUnit}</span>}
<span style={{color:AS.textSoft}}>{bn?.name||"?"}</span>
{l.splitLabel&&<span style={{color:AS.textFaint}}>#{l.splitLabel}</span>}
<span style={{display:"inline-flex",alignItems:"center",gap:"4px"}}>
<span style={{width:"8px",height:"8px",borderRadius:"2px",background:tHex,flexShrink:0}}/>
<span style={{color:AS.textFaint}}>{l.truckName||""}</span>
</span>
<span style={{color:AS.textFaint}}>{l.date} {l.timeOnly}</span>
<span style={{marginLeft:"auto",display:"flex",gap:"4px"}}>
<button onClick={()=>setEL({load:l,fieldId:activeField.id})} style={{cursor:"pointer",padding:"4px 9px",fontSize:"10px",fontWeight:500,fontFamily:"'Barlow',sans-serif",background:AS.cardAlt,color:AS.textSoft,border:"none",borderRadius:"20px"}}>Edit</button>
<button onClick={()=>{if(confirm("Delete this load?"))deleteLoad(l);}} style={{cursor:"pointer",padding:"4px 9px",fontSize:"10px",fontWeight:500,fontFamily:"'Barlow',sans-serif",background:AS.dangerBg,color:AS.danger,border:"none",borderRadius:"20px"}}>✕</button>
</span>
</div>
</div>);
})}
</div>
<div style={{marginTop:"7px",fontSize:"12px",fontWeight:600,color:AS.teal,fontFamily:"'Barlow',sans-serif"}}>
Total: {fmtWt((activeField?.loads||[]).reduce((s,l)=>s+l.net,0),unit,grain.bushel_lbs).value} {fmtWt((activeField?.loads||[]).reduce((s,l)=>s+l.net,0),unit,grain.bushel_lbs).label}
</div>
</div>
)}
</>);
}
