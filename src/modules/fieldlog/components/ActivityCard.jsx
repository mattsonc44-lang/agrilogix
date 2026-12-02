import { useState } from "react";
import { fmtWeather } from "../../../core/weather.js";
import { ACTIVITY_META } from "../constants.js";
import { S, T, mkBtn } from "../theme.js";
import { fmtDate } from "../utils.js";

// ── Activity Card ─────────────────────────────────────────────────────
export function ActivityCard({activity,onDelete,onEdit,perms}){
const canCost=perms?perms.canViewCosts:true;
const[open,setOpen]=useState(false);
const meta=ACTIVITY_META[activity.type]||ACTIVITY_META.other;
const d=activity.data||{};
const summary=()=>{
if(activity.type==="seeding"){
const crops=(d.crops||[]).map(c=>c.crop).filter(Boolean);
const ferts=(d.ferts||[]).map(f=>f.blend==="Custom Blend"?f.custom:f.blend).filter(Boolean);
const inocs=(d.inoculants||[]).map(n=>n.product).filter(Boolean);
// Legacy fallback
if(!crops.length&&d.crop) crops.push(d.crop);
if(!ferts.length&&d.fertBlend) ferts.push(d.fertBlend==="Custom Blend"?d.fertCustom:d.fertBlend);
return[crops.length&&`Crop: ${crops.join(" + ")}`, ferts.length&&`Fert: ${ferts.join(", ")}`, inocs.length&&`Inoc: ${inocs.join(", ")}`].filter(Boolean).join(" · ");
}
if(activity.type==="spraying") return(d.tankMix||[]).map(c=>`${c.chemical==="Other"?(c.chemicalName||"?"):c.chemical} ${c.oz}${c.unit}`).join(", ")||"No chemicals";
if(activity.type==="scouting"){
const parts=[];
if(d.growthStage) parts.push(d.growthStage);
if(d.cropHealth) parts.push(`Health: ${d.cropHealth.split(" — ")[0]}`);
if(d.weedPressure)parts.push(`Weeds: ${d.weedPressure}`);
if(d.recommendedAction&&d.recommendedAction!=="No action required — monitor") parts.push(d.recommendedAction.split("—")[0].trim());
return parts.join(" · ")||"Scouting observation";
}
if(activity.type==="harvest"){
return [d.crop&&`Crop: ${d.crop}`, d.yieldPerAc&&`${d.yieldPerAc} bu/ac`, d.moisture&&`${d.moisture}% moisture`, d.grade&&d.grade, d.deliveredTo&&`→ ${d.deliveredTo}`].filter(Boolean).join(" · ");
}
if(activity.type==="soilTest"){
return [d.ph&&`pH ${d.ph}`, d.phosphorus&&`P ${d.phosphorus}ppm`, d.potassium&&`K ${d.potassium}ppm`, d.organicMatter&&`OM ${d.organicMatter}%`, d.lab&&d.lab].filter(Boolean).join(" · ")||"Soil test";
}
return d.details||"";
};
const detail=()=>{
if(activity.type==="seeding"){
// Support both new multi-item and legacy single-item format
const crops = d.crops || (d.crop ? [{crop:d.crop,seedRate:d.seedRate,totalSeed:d.totalSeed}] : []);
const ferts = d.ferts || (d.fertBlend ? [{blend:d.fertBlend,custom:d.fertCustom,rate:d.fertRate,total:d.totalFert,placement:"Seed-placed"}] : []);
const inoculants= d.inoculants|| (d.inoculantProduct ? [{product:d.inoculantProduct,rate:d.inoculantRate}] : []);
return(
<div style={{marginTop:"10px",fontSize:"13px"}}>
{crops.length>0&&<>
<p style={{margin:"0 0 5px",fontSize:"11px",color:T.muted,textTransform:"uppercase",letterSpacing:"0.8px"}}>Crops</p>
{crops.map((c,i)=>(
<div key={i} style={{display:"flex",gap:"16px",padding:"5px 10px",background:T.panel,borderRadius:"4px",marginBottom:"4px",flexWrap:"wrap"}}>
<span style={{fontWeight:600,minWidth:"120px"}}>{c.crop||"—"}</span>
{c.seedRate&&<span><span style={{color:T.muted}}>Rate:</span> {c.seedRate} lbs/ac</span>}
{c.totalSeed&&<span><span style={{color:T.muted}}>Total:</span> {Number(c.totalSeed).toLocaleString()} lbs</span>}
</div>
))}
</>}
{ferts.length>0&&<>
<p style={{margin:"8px 0 5px",fontSize:"11px",color:T.muted,textTransform:"uppercase",letterSpacing:"0.8px"}}>Fertilizers</p>
{ferts.map((f,i)=>(
<div key={i} style={{display:"flex",gap:"16px",padding:"5px 10px",background:T.panel,borderRadius:"4px",marginBottom:"4px",flexWrap:"wrap"}}>
<span style={{fontWeight:600,minWidth:"120px"}}>{f.blend==="Custom Blend"?f.custom:f.blend||"—"}</span>
{f.placement&&<span style={{color:T.muted,fontSize:"12px"}}>{f.placement}</span>}
{f.rate&&<span><span style={{color:T.muted}}>Rate:</span> {f.rate} lbs/ac</span>}
{f.total&&<span><span style={{color:T.muted}}>Total:</span> {Number(f.total).toLocaleString()} lbs</span>}
</div>
))}
</>}
{inoculants.length>0&&<>
<p style={{margin:"8px 0 5px",fontSize:"11px",color:"#2A6A28",textTransform:"uppercase",letterSpacing:"0.8px"}}>🧪 Inoculants</p>
{inoculants.map((n,i)=>(
<div key={i} style={{display:"flex",gap:"16px",padding:"5px 10px",background:"#F0F8EE",border:`1px solid #C0DCC0`,borderRadius:"4px",marginBottom:"4px",flexWrap:"wrap"}}>
<span style={{fontWeight:600}}>{n.product||"—"}</span>
{n.rate&&<span style={{color:T.muted}}>{n.rate}</span>}
</div>
))}
</>}
{(d.equipment||d.depth)&&<div style={{marginTop:"6px",display:"flex",gap:"16px",flexWrap:"wrap"}}>
{d.equipment&&<span><span style={{color:T.muted}}>Equipment:</span> {d.equipment}</span>}
{d.depth&&<span><span style={{color:T.muted}}>Depth:</span> {d.depth}"</span>}
</div>}
</div>
);
}
if(activity.type==="spraying") return(
<div style={{marginTop:"10px",fontSize:"13px"}}>
{d.waterVol&&<div style={{marginBottom:"5px"}}><span style={{color:T.muted}}>Water vol:</span> {d.waterVol} gal/ac</div>}
{d.equipment&&<div style={{marginBottom:"5px"}}><span style={{color:T.muted}}>Equipment:</span> {d.equipment}</div>}
{d.purpose&&<div style={{marginBottom:"8px"}}><span style={{color:T.muted}}>Purpose:</span> {d.purpose}</div>}
{(d.tankMix||[]).length>0&&<><p style={{margin:"0 0 4px",fontSize:"11px",color:T.muted,textTransform:"uppercase",letterSpacing:"0.8px"}}>Tank Mix</p>
{d.tankMix.map((c,i)=><div key={c.id||i} style={{display:"flex",gap:"12px",padding:"5px 10px",background:T.panel,borderRadius:"4px",marginBottom:"4px"}}><span style={{flex:1}}>{c.chemical==="Other"?(c.chemicalName||"—"):c.chemical}</span><span style={{color:T.gold,fontWeight:700}}>{c.oz} {c.unit}</span></div>)}</>}
</div>
);
if(activity.type==="harvest") return(
<div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"5px 16px",marginTop:"10px",fontSize:"13px"}}>
{d.crop&&<span><span style={{color:T.muted}}>Crop:</span> {d.crop}</span>}
{d.yieldPerAc&&<span><span style={{color:T.muted}}>Yield:</span> {d.yieldPerAc} bu/ac</span>}
{d.totalBushels&&<span><span style={{color:T.muted}}>Total:</span> {Number(d.totalBushels).toLocaleString()} bu</span>}
{d.moisture&&<span><span style={{color:T.muted}}>Moisture:</span> {d.moisture}%</span>}
{d.testWeight&&<span><span style={{color:T.muted}}>Test wt:</span> {d.testWeight} lbs/bu</span>}
{d.dockage&&<span><span style={{color:T.muted}}>Dockage:</span> {d.dockage}%</span>}
{d.grade&&<span><span style={{color:T.muted}}>Grade:</span> {d.grade}</span>}
{d.deliveredTo&&<span><span style={{color:T.muted}}>Delivered:</span> {d.deliveredTo==="Other"?d.deliveredToCustom:d.deliveredTo}</span>}
{canCost&&d.price&&<span><span style={{color:T.muted}}>Price:</span> ${d.price}/bu</span>}
{d.equipment&&<span><span style={{color:T.muted}}>Equipment:</span> {d.equipment}</span>}
{canCost&&d.price&&d.totalBushels&&<span style={{gridColumn:"span 2",fontWeight:700,color:T.blue}}>Revenue: ${(parseFloat(d.price)*parseFloat(d.totalBushels)).toLocaleString("en-US",{maximumFractionDigits:0})}</span>}
</div>
);
if(activity.type==="soilTest") return(
<div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"5px 16px",marginTop:"10px",fontSize:"13px"}}>
{d.ph&&<span><span style={{color:T.muted}}>pH:</span> {d.ph}</span>}
{d.organicMatter&&<span><span style={{color:T.muted}}>Organic Matter:</span> {d.organicMatter}%</span>}
{d.phosphorus&&<span><span style={{color:T.muted}}>Phosphorus (P):</span> {d.phosphorus} ppm</span>}
{d.potassium&&<span><span style={{color:T.muted}}>Potassium (K):</span> {d.potassium} ppm</span>}
{d.lab&&<span><span style={{color:T.muted}}>Lab:</span> {d.lab}</span>}
{d.sampleDepth&&<span><span style={{color:T.muted}}>Depth:</span> {d.sampleDepth} in</span>}
</div>
);
return d.details?<p style={{marginTop:"8px",fontSize:"13px"}}>{d.details}</p>:null;
};
const scoutDetail=()=>{
if(activity.type!=="scouting") return null;
const d=activity.data||{};
const badge=(label,val,col)=>val?<span style={{display:"inline-flex",alignItems:"center",gap:"4px",padding:"3px 8px",borderRadius:"12px",fontSize:"12px",background:col+"18",border:`1px solid ${col}40`,color:col,fontWeight:600}}><span style={{color:T.muted,fontWeight:400}}>{label}:</span> {val}</span>:null;
return(
<div style={{marginTop:"10px",fontSize:"13px"}}>
{/* Crop status row */}
<div style={{display:"flex",gap:"6px",flexWrap:"wrap",marginBottom:"8px"}}>
{badge("Stage", d.growthStage, "#2A7A3A")}
{badge("Health", d.cropHealth?.split(" — ")[0], "#2A7A3A")}
{badge("Stand", d.standDensity?.split(" (")[0], "#2A7A3A")}
{badge("Yield Est",d.yieldPotential, "#2A7A3A")}
</div>
{/* Weeds */}
{(d.weedPressure||(d.weeds||[]).length>0)&&(
<div style={{background:"#FDF8F0",border:`1px solid #E8D080`,borderRadius:"6px",padding:"8px 10px",marginBottom:"6px"}}>
<span style={{fontSize:"11px",fontWeight:700,color:"#8A6010",textTransform:"uppercase",letterSpacing:"0.7px"}}>🌿 Weeds</span>
{d.weedPressure&&<span style={{marginLeft:"8px",fontSize:"12px",color:T.muted}}>Overall: <strong style={{color:"#8A6010"}}>{d.weedPressure}</strong></span>}
{d.weedThreshold&&<span style={{marginLeft:"8px",fontSize:"12px",color:T.muted}}> · {d.weedThreshold}</span>}
{(d.weeds||[]).length>0&&<div style={{marginTop:"5px",display:"flex",gap:"5px",flexWrap:"wrap"}}>{d.weeds.map((w,i)=><span key={i} style={{fontSize:"11px",padding:"2px 7px",borderRadius:"10px",background:"#F8ECC0",border:"1px solid #D0A830"}}>{w.species==="Other"?(w.speciesName||"?"):w.species} — {w.pressure}{w.location&&` (${w.location})`}</span>)}</div>}
</div>
)}
{/* Disease */}
{(d.diseases||[]).length>0&&(
<div style={{background:"#FDF0F0",border:`1px solid #E8B0A0`,borderRadius:"6px",padding:"8px 10px",marginBottom:"6px"}}>
<span style={{fontSize:"11px",fontWeight:700,color:"#8A2010",textTransform:"uppercase",letterSpacing:"0.7px"}}>🦠 Disease</span>
<div style={{marginTop:"5px",display:"flex",gap:"5px",flexWrap:"wrap"}}>{d.diseases.map((x,i)=><span key={i} style={{fontSize:"11px",padding:"2px 7px",borderRadius:"10px",background:"#FCDDD8",border:"1px solid #E09080"}}>{x.disease==="Other"?(x.diseaseName||"?"):x.disease} — {x.severity}{x.affectedArea&&` (${x.affectedArea})`}</span>)}</div>
</div>
)}
{/* Insects */}
{(d.insects||[]).length>0&&(
<div style={{background:"#F5F0FC",border:`1px solid #C8A8E0`,borderRadius:"6px",padding:"8px 10px",marginBottom:"6px"}}>
<span style={{fontSize:"11px",fontWeight:700,color:"#5A2080",textTransform:"uppercase",letterSpacing:"0.7px"}}>🐛 Insects</span>
<div style={{marginTop:"5px",display:"flex",gap:"5px",flexWrap:"wrap"}}>{d.insects.map((x,i)=><span key={i} style={{fontSize:"11px",padding:"2px 7px",borderRadius:"10px",background:"#EAD8F8",border:"1px solid #B090D0"}}>{x.insect==="Other"?(x.insectName||"?"):x.insect} — {x.pressure}{x.count&&` (${x.count})`}</span>)}</div>
</div>
)}
{/* Soil */}
{(d.organicMatter||d.soilMoisture||d.soilCompaction||d.soilPH||d.soilNotes)&&(
<div style={{background:"#F0F5F0",border:`1px solid #A0C8A0`,borderRadius:"6px",padding:"8px 10px",marginBottom:"6px"}}>
<span style={{fontSize:"11px",fontWeight:700,color:"#2A5020",textTransform:"uppercase",letterSpacing:"0.7px"}}>🌍 Soil</span>
<div style={{marginTop:"4px",display:"flex",gap:"12px",flexWrap:"wrap",fontSize:"12px"}}>
{d.organicMatter&&<span><span style={{color:T.muted}}>OM:</span> {d.organicMatter}</span>}
{d.soilMoisture&&<span><span style={{color:T.muted}}>Moisture:</span> {d.soilMoisture.split(" /")[0]}</span>}
{d.soilCompaction&&<span><span style={{color:T.muted}}>Compaction:</span> {d.soilCompaction}</span>}
{d.soilPH&&<span><span style={{color:T.muted}}>pH:</span> {d.soilPH}</span>}
{d.soilNotes&&<span style={{color:T.muted,fontStyle:"italic"}}>{d.soilNotes}</span>}
</div>
</div>
)}
{/* Recommended action */}
{d.recommendedAction&&(
<div style={{marginTop:"4px",padding:"6px 10px",borderRadius:"6px",background:d.recommendedAction.includes("action required")||d.recommendedAction.includes("Apply")?"#FDF0F0":"#F0F5F0",border:`1px solid ${d.recommendedAction.includes("action required")||d.recommendedAction.includes("Apply")?"#E0A090":"#A0C8A0"}`}}>
<span style={{fontSize:"12px",fontWeight:600,color:d.recommendedAction.includes("action required")||d.recommendedAction.includes("Apply")?"#8A2010":"#2A5020"}}>→ {d.recommendedAction}</span>
</div>
)}
</div>
);
};
return(
<div style={{...S.card,borderLeft:`3px solid ${meta.color}`,padding:"11px 14px",cursor:"pointer"}} onClick={()=>setOpen(o=>!o)}>
<div style={{display:"flex",alignItems:"center",gap:"10px"}}>
<span style={{fontSize:"17px"}}>{meta.icon}</span>
<div style={{flex:1,minWidth:0}}>
<div style={{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}}>
<span style={{fontWeight:700,color:meta.color,fontSize:"13px"}}>{meta.label}</span>
<span style={{color:T.faint,fontSize:"11px"}}>•</span>
<span style={{color:T.muted,fontSize:"12px"}}>{fmtDate(activity.date)}</span>
</div>
{!open&&summary()&&<p style={{margin:"2px 0 0",fontSize:"12px",color:"#B8A890",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",maxWidth:"430px"}}>{summary()}</p>}
</div>
<div style={{display:"flex",alignItems:"center",gap:"8px",flexShrink:0}}>
<span style={{color:T.faint,fontSize:"11px"}}>{open?"▲":"▼"}</span>
<button style={{...mkBtn("ghost"),padding:"3px 7px",fontSize:"11px"}} onClick={e=>{e.stopPropagation();onEdit(activity);}}>Edit</button>
<button style={{...mkBtn("ghost"),padding:"3px 7px",fontSize:"11px",color:T.danger,borderColor:"#4A1010"}} onClick={e=>{e.stopPropagation();onDelete(activity.id)}}>✕</button>
</div>
</div>
{open&&<div style={{borderTop:`1px solid ${T.border}`,marginTop:"10px",paddingTop:"4px"}}>{activity.type==="scouting"?scoutDetail():detail()}{fmtWeather(activity.data?.weather)&&<p style={{margin:"8px 0 0",fontSize:"12px",color:T.blue}}>🌡️ {fmtWeather(activity.data.weather)}</p>}{activity.notes&&<p style={{margin:"10px 0 0",fontSize:"12px",color:T.muted,fontStyle:"italic"}}>📝 {activity.notes}</p>}</div>}
</div>
);
}
