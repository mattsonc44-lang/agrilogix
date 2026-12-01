import { useState } from "react";
import { CROP_COLORS } from "../constants.js";
import { S, T, mkBtn } from "../theme.js";

export function CropRotationView({fields,activities,onBack}){
const [selectedField,setSelectedField]=useState(null);

// Get all years with seeding activity
const seedingActs = activities.filter(a=>a.type==="seeding");
const allYears = [...new Set(seedingActs.map(a=>a.date?.slice(0,4)).filter(Boolean))].sort((a,b)=>b-a);
// Also include current year
const currentYear = String(new Date().getFullYear());
if(!allYears.includes(currentYear)) allYears.unshift(currentYear);

// Build rotation grid: field → year → crops[]
const getFieldYearCrops = (fieldId, year) => {
const acts = seedingActs.filter(a=>a.fieldId===fieldId && a.date?.startsWith(year));
const crops = [];
acts.forEach(a=>{
const d = a.data||{};
if(d.crops) d.crops.forEach(c=>c.crop&&crops.push(c.crop));
else if(d.crop) crops.push(d.crop);
});
return [...new Set(crops)];
};

const sortedFields = [...fields].sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true,sensitivity:"base"}));

// Detail panel for selected field
const detailField = selectedField ? fields.find(f=>f.id===selectedField) : null;
const detailRotation = detailField ? allYears.map(y=>({
year:y,
crops:getFieldYearCrops(detailField.id,y),
acts:seedingActs.filter(a=>a.fieldId===detailField.id&&a.date?.startsWith(y)),
})).filter(r=>r.crops.length>0) : [];

return(
<div>
<div style={{display:"flex",alignItems:"center",gap:"10px",marginBottom:"20px"}}>
<button style={{...mkBtn("ghost"),padding:"6px 12px"}} onClick={onBack}>← Home</button>
<h2 style={{fontFamily:"'Playfair Display',serif",fontSize:"22px",margin:0,flex:1}}>Crop Rotation</h2>
<span style={{fontSize:"13px",color:T.muted}}>{sortedFields.length} fields · {allYears.length} years</span>
</div>

{seedingActs.length===0&&(
<div style={{...S.card,textAlign:"center",padding:"48px",color:T.faint}}>
<div style={{fontSize:"40px",marginBottom:"12px"}}>🌱</div>
No seeding records yet. Log seeding activities to see your crop rotation.
</div>
)}

{/* Grid */}
{sortedFields.length>0&&(
<div style={{...S.card,overflowX:"auto",marginBottom:"16px"}}>
<table style={{width:"100%",borderCollapse:"collapse",minWidth:"400px"}}>
<thead>
<tr>
<th style={{textAlign:"left",padding:"8px 12px",fontSize:"12px",color:T.muted,fontWeight:700,textTransform:"uppercase",letterSpacing:"0.7px",borderBottom:`2px solid ${T.border}`,minWidth:"140px"}}>Field</th>
{allYears.map(y=>(
<th key={y} style={{textAlign:"center",padding:"8px 10px",fontSize:"12px",color:T.muted,fontWeight:700,textTransform:"uppercase",letterSpacing:"0.7px",borderBottom:`2px solid ${T.border}`,minWidth:"100px"}}>{y}</th>
))}
</tr>
</thead>
<tbody>
{sortedFields.map((f,fi)=>(
<tr key={f.id} style={{background:fi%2===0?T.card:"#F8F4EE",cursor:"pointer",transition:"background .1s"}}
onClick={()=>setSelectedField(selectedField===f.id?null:f.id)}
onMouseEnter={e=>e.currentTarget.style.background="#F0E8D8"}
onMouseLeave={e=>e.currentTarget.style.background=fi%2===0?T.card:"#F8F4EE"}>
<td style={{padding:"10px 12px",borderBottom:`1px solid ${T.border}`}}>
<div style={{fontWeight:700,fontSize:"13px"}}>{f.name}</div>
{f.acres&&<div style={{fontSize:"11px",color:T.muted}}>{f.acres} ac</div>}
</td>
{allYears.map(y=>{
const crops=getFieldYearCrops(f.id,y);
return(
<td key={y} style={{padding:"6px 8px",textAlign:"center",borderBottom:`1px solid ${T.border}`}}>
{crops.length>0
? <div style={{display:"flex",gap:"3px",justifyContent:"center",flexWrap:"wrap"}}>
{crops.map((c,i)=>(
<span key={i} style={{
display:"inline-block",padding:"3px 8px",borderRadius:"10px",
fontSize:"11px",fontWeight:600,
background:(CROP_COLORS[c]||CROP_COLORS.Other)+"25",
border:`1px solid ${(CROP_COLORS[c]||CROP_COLORS.Other)}60`,
color:CROP_COLORS[c]||CROP_COLORS.Other,
}}>{c}</span>
))}
</div>
: <span style={{color:T.faint,fontSize:"12px"}}>—</span>
}
</td>
);
})}
</tr>
))}
</tbody>
</table>
</div>
)}

{/* Crop legend */}
{seedingActs.length>0&&(
<div style={{...S.card,marginBottom:"16px"}}>
<p style={{margin:"0 0 8px",fontSize:"11px",color:T.muted,textTransform:"uppercase",letterSpacing:"0.8px",fontWeight:700}}>Crop Legend</p>
<div style={{display:"flex",gap:"6px",flexWrap:"wrap"}}>
{[...new Set(seedingActs.flatMap(a=>{ const d=a.data||{}; return d.crops?d.crops.map(c=>c.crop).filter(Boolean):[d.crop].filter(Boolean); }))].map(c=>(
<span key={c} style={{padding:"3px 10px",borderRadius:"10px",fontSize:"12px",fontWeight:600,background:(CROP_COLORS[c]||CROP_COLORS.Other)+"25",border:`1px solid ${(CROP_COLORS[c]||CROP_COLORS.Other)}60`,color:CROP_COLORS[c]||CROP_COLORS.Other}}>{c}</span>
))}
</div>
</div>
)}

{/* Detail panel for selected field */}
{detailField&&(
<div style={S.card}>
<h3 style={{fontFamily:"'Playfair Display',serif",fontSize:"16px",color:T.gold,margin:"0 0 14px"}}>
🌾 {detailField.name} — Rotation History
</h3>
{detailRotation.length===0
?<p style={{color:T.faint,fontSize:"13px"}}>No seeding records for this field.</p>
:<div style={{display:"flex",flexDirection:"column",gap:"10px"}}>
{detailRotation.map(({year,crops,acts})=>(
<div key={year} style={{display:"flex",gap:"12px",alignItems:"flex-start",padding:"10px 12px",background:"#F8F4EE",borderRadius:"8px",border:`1px solid ${T.border}`}}>
<span style={{fontWeight:700,fontSize:"18px",color:T.muted,minWidth:"44px"}}>{year}</span>
<div style={{flex:1}}>
<div style={{display:"flex",gap:"6px",flexWrap:"wrap",marginBottom:"5px"}}>
{crops.map((c,i)=><span key={i} style={{padding:"3px 10px",borderRadius:"10px",fontSize:"12px",fontWeight:600,background:(CROP_COLORS[c]||CROP_COLORS.Other)+"25",border:`1px solid ${(CROP_COLORS[c]||CROP_COLORS.Other)}60`,color:CROP_COLORS[c]||CROP_COLORS.Other}}>{c}</span>)}
</div>
{acts.map((a,i)=>{
const d=a.data||{};
const ferts=(d.ferts||[]).map(f=>f.blend==="Custom Blend"?f.custom:f.blend).filter(Boolean);
const legacyFert=d.fertBlend&&d.fertBlend!=="Custom Blend"?d.fertBlend:d.fertCustom;
return(
<div key={i} style={{fontSize:"12px",color:T.muted}}>
{new Date(a.date).toLocaleDateString("en-US",{month:"short",day:"numeric"})}
{(ferts.length>0||legacyFert)&&<span style={{marginLeft:"8px"}}>Fert: {ferts.length>0?ferts.join(", "):legacyFert}</span>}
{a.notes&&<span style={{marginLeft:"8px",fontStyle:"italic"}}>"{a.notes}"</span>}
</div>
);
})}
</div>
</div>
))}
</div>
}
</div>
)}
</div>
);
}
