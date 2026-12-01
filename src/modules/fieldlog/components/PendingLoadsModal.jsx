import { useState } from "react";
import { S, T, mkBtn } from "../theme.js";

// ╔═══════════════════════════════════════════════════════════╗
// ║ ROOT APP — Firebase sync wired in here ║
// ╚═══════════════════════════════════════════════════════════╝
// ── Pending AgriScale Loads Modal ────────────────────────────────────
export function PendingLoadsModal({loads,fields,onImport,onClose}){
const[assigns,setAssigns]=useState(()=>{
const m={};
loads.forEach(g=>{
const mf=fields.find(f=>{const n=(g._agriFieldName||"").toLowerCase().trim(),fn=f.name.toLowerCase().trim();return fn===n||n.includes(fn)||fn.includes(n);});
m[g._agriFieldName]=mf?.id||"";
});
return m;
});
const[sel,setSel]=useState(()=>Object.fromEntries(loads.map(g=>[g._agriFieldName,true])));

const doImport=()=>{
const items=loads.filter(g=>sel[g._agriFieldName]&&assigns[g._agriFieldName]).map(g=>({group:g,fieldId:assigns[g._agriFieldName]}));
onImport(items);
onClose();
};

const importCount=loads.filter(g=>sel[g._agriFieldName]&&assigns[g._agriFieldName]).length;

return(
<div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.6)",zIndex:250,display:"flex",justifyContent:"center",padding:"20px 12px",overflowY:"auto"}}>
<div style={{background:"#FDFAF4",border:`1px solid ${T.borderHi}`,borderRadius:"12px",width:"100%",maxWidth:"560px",padding:"22px",alignSelf:"flex-start",marginTop:"10px"}}>
<div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:"16px"}}>
<h2 style={{fontFamily:"'Playfair Display',serif",fontSize:"20px",color:T.gold,margin:0}}>⚖️ AgriScale Harvest Import</h2>
<button style={{...mkBtn("ghost"),padding:"5px 10px"}} onClick={onClose}>✕</button>
</div>
<p style={{margin:"0 0 14px",fontSize:"13px",color:T.muted}}>
{loads.length} field{loads.length!==1?"s":""} with new harvest data. Assign each to a FieldLog field to import totals.
</p>

{loads.map(g=>(
<div key={g._agriFieldName} style={{background:sel[g._agriFieldName]?T.card:"#F5F0E8",border:`1px solid ${sel[g._agriFieldName]?T.borderHi:T.border}`,borderRadius:"8px",padding:"12px",marginBottom:"8px"}}>
<div style={{display:"flex",gap:"10px",alignItems:"center"}}>
<input type="checkbox" checked={!!sel[g._agriFieldName]} onChange={e=>setSel(s=>({...s,[g._agriFieldName]:e.target.checked}))}
style={{width:"16px",height:"16px",accentColor:T.gold,flexShrink:0}}/>
<div style={{flex:1}}>
{/* Totals summary */}
<div style={{display:"flex",gap:"12px",alignItems:"baseline",marginBottom:"8px",flexWrap:"wrap"}}>
<span style={{fontWeight:700,fontSize:"14px"}}>{g._agriFieldName}</span>
<span style={{color:T.gold,fontWeight:700,fontSize:"16px"}}>{Math.round(g.totalBu).toLocaleString()} bu</span>
<span style={{color:T.muted,fontSize:"12px"}}>{g.crop?g.crop.charAt(0)+g.crop.slice(1).toLowerCase():""}</span>
<span style={{color:T.muted,fontSize:"12px"}}>{g.loadCount} load{g.loadCount!==1?"s":""}</span>
{g.date&&<span style={{color:T.muted,fontSize:"12px"}}>{g.date}</span>}
</div>
{/* Field assignment */}
<div style={{display:"flex",gap:"8px",alignItems:"center"}}>
<span style={{fontSize:"11px",color:T.muted,whiteSpace:"nowrap"}}>Import to:</span>
<select style={{...S.input,flex:1,padding:"5px 8px",fontSize:"12px",
border:`1px solid ${assigns[g._agriFieldName]?T.green:T.danger}40`,
background:assigns[g._agriFieldName]?"#F0F8F0":"#FDF0EE"}}
value={assigns[g._agriFieldName]||""}
onChange={e=>setAssigns(a=>({...a,[g._agriFieldName]:e.target.value}))}>
<option value="">⚠️ Select FieldLog field…</option>
{[...fields].sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true,sensitivity:"base"})).map(f=><option key={f.id} value={f.id}>{f.name}{f.acres?` (${f.acres}ac)`:""}</option>)}
</select>
</div>
</div>
</div>
</div>
))}

<div style={{display:"flex",gap:"8px",justifyContent:"flex-end",marginTop:"12px"}}>
<button style={mkBtn("ghost")} onClick={onClose}>Dismiss</button>
<button style={mkBtn("primary")} onClick={doImport} disabled={importCount===0}>
Import {importCount} Field{importCount!==1?"s":""}
</button>
</div>
</div>
</div>
);
}
