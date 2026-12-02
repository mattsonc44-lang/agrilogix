import { useState } from "react";
import { fmtWeather } from "../../../core/weather.js";
import { calcTankMixTotals } from "../../../core/fieldlog.js";
import { ACTIVITY_META } from "../constants.js";
import { openReportPrint } from "../reports.js";
import { S, T, mkBtn } from "../theme.js";
import { fmtDate } from "../utils.js";

// ── Reports View ──────────────────────────────────────────────────────
export function ReportsView({fields,activities,onBack,filterFieldId=null,perms,operatorName}){
const canCost=perms?perms.canViewCosts:true;
const[type,setType] =useState("all");
const[fieldFilter,setFField]=useState(filterFieldId||"all");
const[sortBy,setSortBy] =useState("field");
const[yearFilter,setYearFilter]=useState("all");
const[dateFrom,setDateFrom] =useState("");
const[dateTo,setDateTo] =useState("");
// Spraying "Total Applied" defaults to gallons for liquid products (more
// useful than raw oz/qt/pt); toggle to see the exact logged unit. Dry-weight
// products (oz/lbs/g) have no gallons equivalent and always show as-is.
const[showGal,setShowGal] =useState(true);

const isFieldReport = !!filterFieldId;
const filterField = isFieldReport ? fields.find(f=>f.id===filterFieldId) : null;
const fieldName=(id)=>fields.find(f=>f.id===id)?.name||"Unknown Field";
const activeFieldId = isFieldReport ? filterFieldId : (fieldFilter==="all"?null:fieldFilter);

// Derive available years from activity dates
const availableYears = [...new Set(activities.map(a=>a.date?.slice(0,4)).filter(Boolean))].sort((a,b)=>b-a);

// Filter and sort
const results=activities
.filter(a=>!activeFieldId||a.fieldId===activeFieldId)
.filter(a=>type==="all"||a.type===type)
.filter(a=>yearFilter==="all"||a.date?.startsWith(yearFilter))
.filter(a=>!dateFrom||a.date>=dateFrom)
.filter(a=>!dateTo ||a.date<=dateTo+"T23:59")
.sort((a,b)=>sortBy==="field"
? fieldName(a.fieldId).localeCompare(fieldName(b.fieldId),undefined,{numeric:true,sensitivity:"base"}) || new Date(b.date)-new Date(a.date)
: new Date(b.date)-new Date(a.date));

const meta = type==="all"
? {label:"All Activities",icon:"📋",color:T.gold}
: (ACTIVITY_META[type]||ACTIVITY_META.other);

// When grouping by field, group results then sort activities within each field by date
const groupedByField = [...new Set(results.map(a=>a.fieldId))].map(fid=>({
fid, name:fieldName(fid),
acts:results.filter(a=>a.fieldId===fid),
})).sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true,sensitivity:"base"}));

// Opens a dedicated print-ready window instead of printing the live app in
// place — same proven pattern as AgriPlan's/ServiceLog's print buttons.
const print=()=>openReportPrint({fields,results,groupedByField,sortBy,isFieldReport,filterField,meta,operatorName,canCost,showGal});

const renderDetail=(a)=>{
const d=a.data||{};
if(a.type==="spraying") {
// Field acres + calcTankMixTotals (core/fieldlog.js) turn the per-acre
// rates logged in the moment into the actual total amount applied — the
// number an audit or insurance claim actually wants, not just the rate.
const sprayField = fields.find(f=>f.id===a.fieldId);
const sprayAcres = parseFloat(sprayField?.acres)||0;
// Spot-spray systems (WeedIt/GreenSeeker/See & Spray) only trigger on
// sensed green, so d.actualGal — the real number off the system's
// display — stands in for the acres*rate estimate calcTankMixTotals
// would otherwise compute.
const {totalWaterGal, items:tmTotals} = calcTankMixTotals(d.tankMix, sprayAcres, d.waterVol, d.spotSpray ? d.actualGal : undefined);
return(
<div>
<div style={{display:"flex",gap:"20px",flexWrap:"wrap",marginBottom:"8px",fontSize:"13px"}}>
{sprayAcres>0&&<span><span style={{color:T.muted}}>Acres:</span> {sprayAcres}</span>}
{d.spotSpray
? <span><span style={{color:T.muted}}>🎯 Spot-sprayed:</span> {totalWaterGal!=null?`${Math.round(totalWaterGal).toLocaleString()} gal actual`:"actual gallons not recorded"}</span>
: d.waterVol&&<span><span style={{color:T.muted}}>Water:</span> {d.waterVol} gal/ac{totalWaterGal!=null?` (${Math.round(totalWaterGal).toLocaleString()} gal total)`:""}</span>}
{d.equipment&&<span><span style={{color:T.muted}}>Equipment:</span> {d.equipment}</span>}
{d.purpose&&<span><span style={{color:T.muted}}>Purpose:</span> {d.purpose}</span>}
</div>
{(d.tankMix||[]).length>0&&(
<table style={{width:"100%",borderCollapse:"collapse",fontSize:"13px"}}>
<thead>
<tr style={{background:T.panel}}>
<th style={{textAlign:"left",padding:"5px 8px",color:T.muted,fontWeight:600,fontSize:"11px",textTransform:"uppercase",letterSpacing:"0.7px"}}>Chemical</th>
<th style={{textAlign:"right",padding:"5px 8px",color:T.muted,fontWeight:600,fontSize:"11px",textTransform:"uppercase",letterSpacing:"0.7px"}}>Rate</th>
<th style={{textAlign:"right",padding:"5px 8px",color:T.muted,fontWeight:600,fontSize:"11px",textTransform:"uppercase",letterSpacing:"0.7px"}}>Total Applied</th>
</tr>
</thead>
<tbody>
{d.tankMix.map((c,i)=>{
const tot = tmTotals[i];
return(
<tr key={i} style={{borderBottom:`1px solid ${T.border}`}}>
<td style={{padding:"5px 8px"}}>{c.chemical==="Other"?(c.chemicalName||"—"):c.chemical}</td>
<td style={{padding:"5px 8px",textAlign:"right",fontWeight:600,color:T.gold}}>{c.oz} {c.unit}</td>
{/* The global toggle only converts unambiguous liquid units (fl oz/pt/qt/L/mL).
    Plain "oz" (totalGalAmbiguous) stays in its logged unit here, since a
    printed record shouldn't guess whether a dry-weight WDG product was
    meant as fluid ounces. */}
<td style={{padding:"5px 8px",textAlign:"right",fontWeight:600}}>{tot?.total!=null?(showGal&&tot.totalGal!=null&&!tot.totalGalAmbiguous?`${Number(tot.totalGal.toFixed(2))} gal`:`${Number(tot.total.toFixed(2))} ${tot.totalUnit}`):"—"}</td>
</tr>
);
})}
</tbody>
</table>
)}
</div>
);
}
if(a.type==="seeding"){
const crops = d.crops || (d.crop ? [{crop:d.crop,seedRate:d.seedRate,totalSeed:d.totalSeed}] : []);
const ferts = d.ferts || (d.fertBlend ? [{blend:d.fertBlend,custom:d.fertCustom,rate:d.fertRate,total:d.totalFert,placement:"Seed-placed"}] : []);
const inoculants= d.inoculants|| (d.inoculantProduct ? [{product:d.inoculantProduct,rate:d.inoculantRate}] : []);
return(
<div style={{fontSize:"13px"}}>
{crops.length>0&&(
<table style={{width:"100%",borderCollapse:"collapse",marginBottom:"8px"}}>
<thead><tr style={{background:T.panel}}>
<th style={{textAlign:"left",padding:"4px 8px",color:T.muted,fontWeight:600,fontSize:"11px",textTransform:"uppercase"}}>Crop</th>
<th style={{textAlign:"right",padding:"4px 8px",color:T.muted,fontWeight:600,fontSize:"11px",textTransform:"uppercase"}}>Rate (lbs/ac)</th>
<th style={{textAlign:"right",padding:"4px 8px",color:T.muted,fontWeight:600,fontSize:"11px",textTransform:"uppercase"}}>Total (lbs)</th>
</tr></thead>
<tbody>{crops.map((c,i)=><tr key={i} style={{borderBottom:`1px solid ${T.border}`}}>
<td style={{padding:"4px 8px",fontWeight:600}}>{c.crop||"—"}</td>
<td style={{padding:"4px 8px",textAlign:"right"}}>{c.seedRate||"—"}</td>
<td style={{padding:"4px 8px",textAlign:"right"}}>{c.totalSeed?Number(c.totalSeed).toLocaleString():"—"}</td>
</tr>)}</tbody>
</table>
)}
{ferts.length>0&&(
<table style={{width:"100%",borderCollapse:"collapse",marginBottom:"8px"}}>
<thead><tr style={{background:T.panel}}>
<th style={{textAlign:"left",padding:"4px 8px",color:T.muted,fontWeight:600,fontSize:"11px",textTransform:"uppercase"}}>Fertilizer</th>
<th style={{textAlign:"left",padding:"4px 8px",color:T.muted,fontWeight:600,fontSize:"11px",textTransform:"uppercase"}}>Placement</th>
<th style={{textAlign:"right",padding:"4px 8px",color:T.muted,fontWeight:600,fontSize:"11px",textTransform:"uppercase"}}>Rate (lbs/ac)</th>
<th style={{textAlign:"right",padding:"4px 8px",color:T.muted,fontWeight:600,fontSize:"11px",textTransform:"uppercase"}}>Total (lbs)</th>
</tr></thead>
<tbody>{ferts.map((f,i)=><tr key={i} style={{borderBottom:`1px solid ${T.border}`}}>
<td style={{padding:"4px 8px",fontWeight:600}}>{f.blend==="Custom Blend"?f.custom:f.blend||"—"}</td>
<td style={{padding:"4px 8px",color:T.muted}}>{f.placement||"—"}</td>
<td style={{padding:"4px 8px",textAlign:"right"}}>{f.rate||"—"}</td>
<td style={{padding:"4px 8px",textAlign:"right"}}>{f.total?Number(f.total).toLocaleString():"—"}</td>
</tr>)}</tbody>
</table>
)}
{inoculants.length>0&&<div style={{marginBottom:"6px"}}><span style={{color:"#2A6A28",fontWeight:600}}>🧪 Inoculants: </span>{inoculants.map(n=>`${n.product}${n.rate?` @ ${n.rate}`:""}`).join(" · ")}</div>}
{(d.equipment||d.depth)&&<div style={{color:T.muted}}>{d.equipment&&`Equipment: ${d.equipment}`}{d.equipment&&d.depth&&" · "}{d.depth&&`Depth: ${d.depth}"`}</div>}
</div>
);
}
if(a.type==="harvest"){
const d=a.data||{};
return(
<div style={{display:"flex",gap:"16px",flexWrap:"wrap",fontSize:"13px"}}>
{d.crop&&<span><span style={{color:T.muted}}>Crop:</span> {d.crop}</span>}
{d.yieldPerAc&&<span><span style={{color:T.muted}}>Yield:</span> {d.yieldPerAc} bu/ac</span>}
{d.totalBushels&&<span><span style={{color:T.muted}}>Total:</span> {Number(d.totalBushels).toLocaleString()} bu</span>}
{d.moisture&&<span><span style={{color:T.muted}}>Moisture:</span> {d.moisture}%</span>}
{d.grade&&<span><span style={{color:T.muted}}>Grade:</span> {d.grade}</span>}
{d.deliveredTo&&<span><span style={{color:T.muted}}>Delivered:</span> {d.deliveredTo==="Other"?d.deliveredToCustom:d.deliveredTo}</span>}
{canCost&&d.price&&d.totalBushels&&<span style={{fontWeight:700,color:T.blue}}>Revenue: ${(parseFloat(d.price)*parseFloat(d.totalBushels)).toLocaleString("en-US",{maximumFractionDigits:0})}</span>}
</div>
);
}
return d.details?<p style={{margin:0,fontSize:"13px"}}>{d.details}</p>:null;
};
const renderScoutDetail=(d)=>(
<div style={{fontSize:"13px"}}>
<div style={{display:"flex",gap:"12px",flexWrap:"wrap",marginBottom:"8px"}}>
{d.growthStage&&<span><span style={{color:T.muted}}>Stage:</span> {d.growthStage}</span>}
{d.cropHealth&&<span><span style={{color:T.muted}}>Health:</span> {d.cropHealth}</span>}
{d.standDensity&&<span><span style={{color:T.muted}}>Stand:</span> {d.standDensity}</span>}
{d.yieldPotential&&<span><span style={{color:T.muted}}>Yield Est:</span> {d.yieldPotential}</span>}
</div>
{(d.weedPressure||(d.weeds||[]).length>0)&&<div style={{marginBottom:"6px"}}><strong style={{color:"#8A6010"}}>🌿 Weeds:</strong> {d.weedPressure||""}{d.weedThreshold&&` — ${d.weedThreshold}`}{(d.weeds||[]).length>0&&" · "+d.weeds.map(w=>`${w.species==="Other"?(w.speciesName||"?"):w.species} (${w.pressure})`).join(", ")}</div>}
{(d.diseases||[]).length>0&&<div style={{marginBottom:"6px"}}><strong style={{color:"#8A2010"}}>🦠 Disease: </strong>{d.diseases.map(x=>`${x.disease==="Other"?(x.diseaseName||"?"):x.disease} — ${x.severity}${x.affectedArea?` (${x.affectedArea})`:""}`).join(", ")}</div>}
{(d.insects||[]).length>0&&<div style={{marginBottom:"6px"}}><strong style={{color:"#5A2080"}}>🐛 Insects: </strong>{d.insects.map(x=>`${x.insect==="Other"?(x.insectName||"?"):x.insect} — ${x.pressure}${x.count?` (${x.count})`:""}`).join(", ")}</div>}
{(d.organicMatter||d.soilMoisture||d.soilPH)&&<div style={{marginBottom:"6px"}}><strong style={{color:"#2A5020"}}>🌍 Soil: </strong>{[d.organicMatter&&`OM: ${d.organicMatter}`,d.soilMoisture&&`Moisture: ${d.soilMoisture}`,d.soilPH&&`pH: ${d.soilPH}`,d.soilNotes].filter(Boolean).join(" · ")}</div>}
{d.recommendedAction&&<div style={{fontWeight:600,color:d.recommendedAction.includes("Apply")||d.recommendedAction.includes("action required")?"#8A2010":"#2A5020"}}>→ {d.recommendedAction}</div>}
</div>
);

return(
<div>
{/* Header */}
<div style={{display:"flex",alignItems:"center",gap:"10px",marginBottom:"20px",flexWrap:"wrap"}} className="no-print">
<button style={{...mkBtn("ghost"),padding:"6px 12px"}} onClick={onBack}>{isFieldReport?"← Field":"← Home"}</button>
<h2 style={{fontFamily:"'Playfair Display',serif",fontSize:"22px",margin:0,flex:1}}>
{isFieldReport ? `${filterField?.name||"Field"} — Report` : "Reports"}
</h2>
{results.some(a=>a.type==="spraying")&&(
<button style={{...mkBtn("ghost"),padding:"7px 14px",fontSize:"13px"}} onClick={()=>setShowGal(g=>!g)}>{showGal?"Totals: gal":"Totals: exact units"}</button>
)}
<button style={{...mkBtn("ghost"),padding:"7px 14px",fontSize:"13px"}} onClick={print}>🖨 Print</button>
</div>

{/* Filters */}
<div style={{...S.card,marginBottom:"16px"}} className="no-print">

{/* Row 1: Field selector (only on main reports, not field-specific) */}
{!isFieldReport&&(
<div style={{...S.row}}>
<label style={S.label}>Field</label>
<div style={{display:"flex",gap:"6px",flexWrap:"wrap"}}>
<button style={{
...mkBtn("ghost"),padding:"6px 14px",fontSize:"12px",
background:fieldFilter==="all"?T.gold:"transparent",
color:fieldFilter==="all"?"#FFFFFF":T.muted,
border:`1px solid ${fieldFilter==="all"?T.gold:T.border}`,
}} onClick={()=>setFField("all")}>🌾 All Fields</button>
{[...fields].sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true,sensitivity:"base"})).map(f=>(
<button key={f.id} style={{
...mkBtn("ghost"),padding:"6px 14px",fontSize:"12px",
background:fieldFilter===f.id?"#2A5A8A":"transparent",
color:fieldFilter===f.id?"#FFFFFF":T.muted,
border:`1px solid ${fieldFilter===f.id?"#2A5A8A":T.border}`,
}} onClick={()=>setFField(f.id)}>{f.name}{f.acres?` (${f.acres}ac)`:""}</button>
))}
</div>
</div>
)}

{/* Row 2: Activity type */}
<div style={{...S.row,marginBottom:"10px"}}>
<label style={S.label}>Activity Type</label>
<div style={{display:"flex",gap:"6px",flexWrap:"wrap"}}>
<button style={{
...mkBtn("ghost"),padding:"6px 12px",fontSize:"12px",
background:type==="all"?T.gold:"transparent",
color:type==="all"?"#FFFFFF":T.muted,
border:`1px solid ${type==="all"?T.gold:T.border}`,
}} onClick={()=>setType("all")}>📋 All</button>
{Object.entries(ACTIVITY_META).map(([k,m])=>(
<button key={k} style={{
...mkBtn("ghost"),padding:"6px 12px",fontSize:"12px",
background:type===k?m.color:"transparent",
color:type===k?"#FFFFFF":T.muted,
border:`1px solid ${type===k?m.color:T.border}`,
}} onClick={()=>setType(k)}>{m.icon} {m.label}</button>
))}
</div>
</div>

{/* Row 3: Year filter */}
{availableYears.length>0&&(
<div style={{...S.row,marginBottom:"10px"}}>
<label style={S.label}>Crop Year</label>
<div style={{display:"flex",gap:"6px",flexWrap:"wrap"}}>
<button style={{...mkBtn("ghost"),padding:"5px 14px",fontSize:"12px",background:yearFilter==="all"?T.gold:"transparent",color:yearFilter==="all"?"#FFFFFF":T.muted,border:`1px solid ${yearFilter==="all"?T.gold:T.border}`}} onClick={()=>setYearFilter("all")}>All Years</button>
{availableYears.map(y=>(
<button key={y} style={{...mkBtn("ghost"),padding:"5px 14px",fontSize:"12px",background:yearFilter===y?"#2A5A8A":"transparent",color:yearFilter===y?"#FFFFFF":T.muted,border:`1px solid ${yearFilter===y?"#2A5A8A":T.border}`}} onClick={()=>setYearFilter(y)}>{y}</button>
))}
</div>
</div>
)}

{/* Row 4: Date range + Group by */}
<div style={{display:"flex",gap:"10px",flexWrap:"wrap",alignItems:"flex-end"}}>
<div style={{display:"flex",gap:"8px",alignItems:"flex-end",flexWrap:"wrap",flex:1}}>
<div>
<label style={S.label}>From</label>
<input style={{...S.input,width:"140px"}} type="date" value={dateFrom} onChange={e=>setDateFrom(e.target.value)}/>
</div>
<div>
<label style={S.label}>To</label>
<input style={{...S.input,width:"140px"}} type="date" value={dateTo} onChange={e=>setDateTo(e.target.value)}/>
</div>
{(dateFrom||dateTo)&&<button style={{...mkBtn("ghost"),padding:"6px 10px",fontSize:"12px"}} onClick={()=>{setDateFrom("");setDateTo("");}}>Clear</button>}
</div>
{!isFieldReport&&(
<div>
<label style={S.label}>Group By</label>
<div style={{display:"flex",gap:"4px"}}>
<button style={{...mkBtn("ghost"),padding:"5px 12px",fontSize:"12px",background:sortBy==="field"?T.gold:"transparent",color:sortBy==="field"?"#FFFFFF":T.muted,border:`1px solid ${sortBy==="field"?T.gold:T.border}`}} onClick={()=>setSortBy("field")}>Field</button>
<button style={{...mkBtn("ghost"),padding:"5px 12px",fontSize:"12px",background:sortBy==="date"?T.gold:"transparent",color:sortBy==="date"?"#FFFFFF":T.muted,border:`1px solid ${sortBy==="date"?T.gold:T.border}`}} onClick={()=>setSortBy("date")}>Date</button>
</div>
</div>
)}
</div>
</div>

{/* Print header (only shows when printing) */}
<div style={{display:"none"}} className="print-header">
<h1 style={{fontFamily:"'Playfair Display',serif",marginBottom:"4px"}}>{meta.icon} {meta.label} Report{isFieldReport?` — ${filterField?.name}`:""}</h1>
<p style={{color:T.muted,fontSize:"13px",marginBottom:"16px"}}>Generated {new Date().toLocaleDateString("en-US",{year:"numeric",month:"long",day:"numeric"})} · {results.length} record{results.length!==1?"s":""}{operatorName?` · Applied by ${operatorName}`:""}</p>
</div>

{/* Summary bar */}
<div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:"12px"}}>
<div style={{display:"flex",alignItems:"center",gap:"10px"}}>
<span style={{fontFamily:"'Playfair Display',serif",fontSize:"18px",color:meta.color}}>{meta.icon} {meta.label}</span>
<span style={{background:meta.color,color:"#fff",borderRadius:"12px",padding:"2px 10px",fontSize:"12px",fontWeight:700}}>{results.length} record{results.length!==1?"s":""}</span>
</div>
{results.length>0&&!isFieldReport&&sortBy==="field"&&<span style={{fontSize:"12px",color:T.muted}}>{[...new Set(results.map(a=>a.fieldId))].length} field{[...new Set(results.map(a=>a.fieldId))].length!==1?"s":""}</span>}
</div>

{/* Results */}
{results.length===0&&(
<div style={{...S.card,textAlign:"center",padding:"40px",color:T.faint}}>
No {meta.label.toLowerCase()} records found{(dateFrom||dateTo)?" in this date range":""}.
</div>
)}

{/* Field-grouped view */}
{(!isFieldReport&&sortBy==="field")
? groupedByField.map(({fid,name:fName,acts:fResults})=>(
<div key={fid} style={{marginBottom:"24px"}}>
<h3 style={{fontFamily:"'Playfair Display',serif",fontSize:"16px",color:T.text,margin:"0 0 10px",paddingBottom:"8px",borderBottom:`2px solid ${T.borderHi}`,display:"flex",alignItems:"center",gap:"10px"}}>
<span>🌾 {fName}</span>
<span style={{fontSize:"12px",color:T.muted,fontWeight:400}}>{fResults.length} record{fResults.length!==1?"s":""}</span>
{/* mini type breakdown */}
<span style={{marginLeft:"auto",display:"flex",gap:"4px",flexWrap:"wrap"}}>
{Object.entries(ACTIVITY_META).filter(([k])=>fResults.some(a=>a.type===k)).map(([k,m])=>(
<span key={k} style={{fontSize:"10px",padding:"1px 6px",borderRadius:"8px",background:m.color+"20",border:`1px solid ${m.color}40`,color:m.color}}>{m.icon} {fResults.filter(a=>a.type===k).length}</span>
))}
</span>
</h3>
{fResults.map(a=>{const am=ACTIVITY_META[a.type]||ACTIVITY_META.other; return(
<div key={a.id} style={{...S.card,borderLeft:`3px solid ${am.color}`,padding:"12px 14px",marginBottom:"8px"}} className="print-card">
<div style={{display:"flex",alignItems:"center",gap:"8px",marginBottom:"8px",flexWrap:"wrap"}}>
<span style={{fontSize:"15px"}}>{am.icon}</span>
<span style={{fontWeight:700,fontSize:"13px",color:am.color}}>{am.label}</span>
<span style={{color:T.faint}}>·</span>
<span style={{fontSize:"12px",color:T.muted}}>{fmtDate(a.date)}</span>
</div>
{a.type==="scouting"?renderScoutDetail(a.data||{}):renderDetail(a)}
{fmtWeather(a.data?.weather)&&<p style={{margin:"8px 0 0",fontSize:"12px",color:T.blue}}>🌡️ {fmtWeather(a.data.weather)}</p>}
{a.notes&&<p style={{margin:"8px 0 0",fontSize:"12px",color:T.muted,fontStyle:"italic"}}>📝 {a.notes}</p>}
</div>
);})}
</div>
))
: // Date-sorted list
results.map(a=>{
const am = type==="all" ? (ACTIVITY_META[a.type]||ACTIVITY_META.other) : meta;
return(
<div key={a.id} style={{...S.card,borderLeft:`3px solid ${am.color}`,padding:"12px 14px",marginBottom:"8px"}} className="print-card">
<div style={{display:"flex",alignItems:"center",gap:"10px",marginBottom:"8px",flexWrap:"wrap"}}>
{!activeFieldId&&<span style={{fontWeight:700,fontSize:"14px",color:T.text}}>🌾 {fieldName(a.fieldId)}</span>}
{!activeFieldId&&<span style={{color:T.faint}}>·</span>}
<span style={{fontSize:"15px"}}>{am.icon}</span>
<span style={{fontWeight:700,fontSize:"13px",color:am.color}}>{am.label}</span>
<span style={{color:T.faint}}>·</span>
<span style={{fontSize:"12px",color:T.muted}}>{fmtDate(a.date)}</span>
</div>
{a.type==="scouting"?renderScoutDetail(a.data||{}):renderDetail(a)}
{fmtWeather(a.data?.weather)&&<p style={{margin:"8px 0 0",fontSize:"12px",color:T.blue}}>🌡️ {fmtWeather(a.data.weather)}</p>}
{a.notes&&<p style={{margin:"8px 0 0",fontSize:"12px",color:T.muted,fontStyle:"italic"}}>📝 {a.notes}</p>}
</div>
);})
}
</div>
);
}
