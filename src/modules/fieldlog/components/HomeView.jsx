import { useState } from "react";
import { FieldMapThumb } from "./FieldMapThumb.jsx";
import { InlineNotes } from "./InlineNotes.jsx";
import { ACTIVITY_META } from "../constants.js";
import { S, T, mkBtn } from "../theme.js";

// ── Redesigned HomeView — card grid ───────────────────────────────────────────
export function HomeView({fields,activities,onSelect,onAdd,onImport,onReport,onRotation,pendingCount,onPendingLoads,onUpdateField,lowStockChems=[],onOpenProducts}){
const [q, setQ] = useState("");
const filtered = [...fields]
.filter(f => f.name.toLowerCase().includes(q.toLowerCase()) || (f.legalDesc||"").toLowerCase().includes(q.toLowerCase()))
.sort((a,b) => a.name.localeCompare(b.name,undefined,{numeric:true,sensitivity:"base"}));

const totalLogs = activities.length;

return (
<div>
{/* ── Header bar ── */}
<div style={{ background:"linear-gradient(135deg,#E8DDD0,#DDD3C0)", border:`1px solid ${T.borderHi}`,
borderRadius:12, padding:"18px 22px", marginBottom:20, display:"flex", alignItems:"center", gap:12, flexWrap:"wrap" }}>
<div style={{ fontSize:36 }}>🌾</div>
<div style={{ flex:1 }}>
<h2 style={{ fontFamily:"'Playfair Display',serif", fontSize:22, margin:"0 0 2px", color:T.gold }}>FieldLog</h2>
<p style={{ margin:0, fontSize:12, color:T.muted }}>{fields.length} field{fields.length!==1?"s":""} · {totalLogs} activit{totalLogs!==1?"ies":"y"} logged</p>
</div>
{pendingCount>0&&(
<button style={{...mkBtn("ghost"),padding:"8px 13px",fontSize:13,borderColor:"#C07010",color:"#8C5408",position:"relative"}} onClick={onPendingLoads}>
⚖️ Loads
<span style={{position:"absolute",top:-6,right:-6,background:T.danger,color:"#fff",borderRadius:10,fontSize:10,fontWeight:700,padding:"1px 5px",minWidth:18,textAlign:"center"}}>{pendingCount}</span>
</button>
)}
<button style={{...mkBtn("ghost"),padding:"8px 14px",fontSize:13}} onClick={onRotation}>🔄 Rotation</button>
<button style={{...mkBtn("ghost"),padding:"8px 14px",fontSize:13}} onClick={onReport}>📊 Reports</button>
<button style={{...mkBtn("ghost"),padding:"8px 14px",fontSize:13}} onClick={onImport}>⬆ Import</button>
<button style={{...mkBtn("primary"),padding:"8px 18px",fontSize:13}} onClick={onAdd}>+ Add Field</button>
</div>

{/* ── Low stock chemicals ── */}
{lowStockChems.length>0&&(
<div onClick={onOpenProducts} style={{ background:"#FDF0EE",border:"1px solid #E0A0A0",borderRadius:10,padding:"12px 16px",marginBottom:16,display:"flex",alignItems:"center",gap:12,cursor:"pointer" }}>
<span style={{fontSize:20}}>⚠️</span>
<div style={{flex:1}}>
<div style={{fontSize:13,fontWeight:700,color:"#8A3020"}}>{lowStockChems.length} chemical{lowStockChems.length!==1?"s":""} at or below reorder point</div>
<div style={{fontSize:11,color:"#8A5030"}}>{lowStockChems.join(" · ")}</div>
</div>
<span style={{fontSize:11,color:"#8A3020",fontWeight:600,whiteSpace:"nowrap"}}>📦 Restock →</span>
</div>
)}

{/* ── Search ── */}
{fields.length > 4 && (
<div style={{ marginBottom:16 }}>
<input style={S.input} type="search" placeholder="Search fields…" value={q} onChange={e=>setQ(e.target.value)}/>
</div>
)}

{/* ── Empty state ── */}
{fields.length===0 && (
<div style={{...S.card, textAlign:"center", padding:"52px 24px"}}>
<div style={{ fontSize:48, marginBottom:12 }}>🗺️</div>
<p style={{ color:T.muted, marginBottom:18 }}>No fields yet. Add your first field to get started.</p>
<button style={mkBtn("primary")} onClick={onAdd}>+ Add Field</button>
</div>
)}

{/* ── Card grid ── */}
<div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(300px,1fr))", gap:16 }}>
{filtered.map(f => {
const fa = activities.filter(a => a.fieldId===f.id);
const last = [...fa].sort((a,b)=>new Date(b.date)-new Date(a.date))[0];
const lm = last ? (ACTIVITY_META[last.type]||ACTIVITY_META.other) : null;
const counts = Object.entries(ACTIVITY_META)
.map(([k,m]) => ({ k, m, n: fa.filter(a=>a.type===k).length }))
.filter(x => x.n > 0);

return (
<div key={f.id}
style={{ background:T.card, border:`1px solid ${T.border}`, borderRadius:12,
overflow:"hidden", cursor:"pointer", transition:"box-shadow .15s, border-color .15s",
display:"flex", flexDirection:"column" }}
onClick={() => onSelect(f)}
onMouseEnter={e=>{ e.currentTarget.style.boxShadow="0 4px 16px rgba(0,0,0,0.1)"; e.currentTarget.style.borderColor=T.borderHi; }}
onMouseLeave={e=>{ e.currentTarget.style.boxShadow="none"; e.currentTarget.style.borderColor=T.border; }}>

{/* ── Satellite map ── */}
<div style={{ position:"relative", flexShrink:0 }}>
<FieldMapThumb boundary={f.boundary} lat={f.lat} lng={f.lng}/>
{/* Acres badge */}
{f.acres && (
<div style={{ position:"absolute", top:10, right:10,
background:"rgba(20,10,0,0.62)", backdropFilter:"blur(3px)",
color:"#F4EFE6", fontSize:11, fontWeight:700,
padding:"3px 10px", borderRadius:20, letterSpacing:0.4 }}>
{f.acres} ac
</div>
)}
{/* Last activity badge */}
{last && (
<div style={{ position:"absolute", bottom:10, left:10,
background:"rgba(20,10,0,0.62)", backdropFilter:"blur(3px)",
color:"#F4EFE6", fontSize:10, padding:"3px 9px", borderRadius:20 }}>
{lm.icon} {new Date(last.date).toLocaleDateString("en-US",{month:"short",day:"numeric"})}
</div>
)}
</div>

{/* ── Card body ── */}
<div style={{ padding:"14px 16px", flex:1, display:"flex", flexDirection:"column", gap:8 }}>

{/* Name + legal */}
<div>
<div style={{ fontWeight:700, fontSize:16, color:T.text, lineHeight:1.2 }}>{f.name}</div>
{f.legalDesc && <div style={{ fontSize:11, color:T.faint, marginTop:2 }}>{f.legalDesc}</div>}
</div>

{/* Notes — inline editable */}
<div onClick={e=>e.stopPropagation()} style={{ flex:1 }}>
<div style={{ fontSize:10, color:T.faint, textTransform:"uppercase", letterSpacing:0.8, marginBottom:3 }}>Notes</div>
<InlineNotes
value={f.notes}
onSave={notes => onUpdateField && onUpdateField(f.id, {...f, notes})}
/>
</div>

{/* Activity counts */}
<div style={{ borderTop:`1px solid ${T.border}`, paddingTop:10, marginTop:2 }}>
{counts.length > 0 ? (
<div style={{ display:"flex", flexWrap:"wrap", gap:5 }}>
{counts.map(({k,m,n}) => (
<span key={k} style={{ fontSize:11, padding:"3px 9px", borderRadius:12,
background:`${m.color}12`, border:`1px solid ${m.color}35`,
color:m.color, fontWeight:600, display:"flex", alignItems:"center", gap:4 }}>
{m.icon} <span style={{ fontSize:10, opacity:0.8 }}>{m.label}</span> · {n}
</span>
))}
</div>
) : (
<span style={{ fontSize:11, color:T.faint }}>No activities logged yet</span>
)}
</div>

</div>
</div>
);
})}
</div>
</div>
);
}
