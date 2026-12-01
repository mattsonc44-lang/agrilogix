import { useState } from "react";
import { ActivityCard } from "./ActivityCard.jsx";
import { AddActivityModal } from "./AddActivityModal.jsx";
import { FieldMap } from "./FieldMap.jsx";
import { ACTIVITY_META, getCropList } from "../constants.js";
import { S, T, mkBtn } from "../theme.js";

// ── Field Detail ──────────────────────────────────────────────────────

export function FieldDetailView({field,activities,onBack,onAddActivity,onDeleteActivity,onEditActivity,onUpdateField,onDeleteField,onReport,perms}){
const[tab,setTab] =useState("activities");
const[editName,setEditName]=useState(false);
const[nameVal,setNameVal] =useState(field.name);
const[acresVal,setAcresVal]=useState(field.acres||"");
const[filter,setFilter] =useState("all");
const[confirmDelete,setConfirmDelete]=useState(false);
const[editBoundary,setEditBoundary]=useState(false);
const[editingActivity,setEditingActivity]=useState(null);

const all = activities.filter(a=>a.fieldId===field.id);
const shown = all.filter(a=>filter==="all"||a.type===filter).sort((a,b)=>new Date(b.date)-new Date(a.date));
const stats = Object.entries(ACTIVITY_META).map(([k,m])=>({...m,key:k,n:all.filter(a=>a.type===k).length})).filter(x=>x.n>0);

const tabBtn=(id,label)=>({
...mkBtn("ghost"),padding:"7px 16px",fontSize:"13px",
background:tab===id?T.gold:"transparent",
color:tab===id?"#FFFFFF":T.muted,
border:`1px solid ${tab===id?T.gold:T.border}`,
borderRadius:"6px",
});

return(
<div>
{/* Header */}
<div style={{display:"flex",alignItems:"center",gap:"10px",marginBottom:"14px",flexWrap:"wrap"}}>
<button style={{...mkBtn("ghost"),padding:"6px 12px"}} onClick={onBack}>← Fields</button>
{!editName
?<><h2 style={{fontFamily:"'Playfair Display',serif",fontSize:"22px",margin:0,flex:1}}>{field.name}</h2>{field.acres&&<span style={{color:T.muted,fontSize:"14px"}}>{field.acres} ac</span>}<button style={{...mkBtn("ghost"),padding:"5px 10px",fontSize:"12px"}} onClick={()=>setEditName(true)}>✏️ Edit</button></>
:<div style={{display:"flex",gap:"8px",flex:1,alignItems:"center",flexWrap:"wrap"}}><input style={{...S.input,flex:"2 1 160px"}} value={nameVal} onChange={e=>setNameVal(e.target.value)}/><input style={{...S.input,flex:"1 1 80px",width:"auto"}} type="number" placeholder="Acres" value={acresVal} onChange={e=>setAcresVal(e.target.value)}/><button style={{...mkBtn("primary"),padding:"6px 12px",fontSize:"12px"}} onClick={()=>{onUpdateField(field.id,{name:nameVal,acres:acresVal});setEditName(false);}}>Save</button><button style={{...mkBtn("ghost"),padding:"6px 12px",fontSize:"12px"}} onClick={()=>setEditName(false)}>Cancel</button></div>
}
<button style={{...mkBtn("ghost"),padding:"6px 12px",fontSize:"13px"}} onClick={onReport}>📊 Report</button>
<button style={mkBtn("primary")} onClick={onAddActivity}>+ Log Activity</button>
<button style={{...mkBtn("danger"),padding:"6px 12px",fontSize:"12px"}} onClick={()=>setConfirmDelete(true)}>🗑 Delete</button>
</div>

{/* Delete confirmation */}
{confirmDelete&&(
<div style={{...S.card,background:"#FDF0EE",border:`1px solid #E0A0A0`,marginBottom:"16px",display:"flex",alignItems:"center",gap:"12px",flexWrap:"wrap"}}>
<span style={{flex:1,fontSize:"13px",color:"#841A18"}}>Delete <strong>{field.name}</strong> and all its activity logs? This cannot be undone.</span>
<button style={{...mkBtn("danger"),padding:"6px 14px",fontSize:"12px"}} onClick={()=>onDeleteField(field.id)}>Yes, Delete</button>
<button style={{...mkBtn("ghost"),padding:"6px 12px",fontSize:"12px"}} onClick={()=>setConfirmDelete(false)}>Cancel</button>
</div>
)}

{/* Activity summary badges */}
{stats.length>0&&<div style={{display:"flex",gap:"8px",flexWrap:"wrap",marginBottom:"14px"}}>{stats.map(s=><div key={s.key} style={{padding:"5px 12px",borderRadius:"20px",background:T.card,border:`1px solid ${s.color}40`,fontSize:"12px",display:"flex",gap:"5px",alignItems:"center"}}><span>{s.icon}</span><span style={{color:s.color,fontWeight:700}}>{s.n}×</span><span style={{color:T.muted}}>{s.label}</span></div>)}</div>}

{/* Tab bar */}
<div style={{display:"flex",gap:"6px",marginBottom:"16px",flexWrap:"wrap"}}>
<button style={tabBtn("activities","📋 Activities")} onClick={()=>setTab("activities")}>📋 Activities</button>
<button style={tabBtn("map","📍 Map")} onClick={()=>setTab("map")}>📍 Map</button>
</div>

{/* ── MAP TAB ── */}
{tab==="map"&&(
<div style={S.card}>
<div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:"12px"}}>
<span style={{fontWeight:700,color:T.gold,fontSize:"13px"}}>📍 Field Boundary</span>
<div style={{display:"flex",gap:"8px",alignItems:"center"}}>
{field.boundary?.length>=3&&<span style={{fontSize:"12px",color:T.muted}}>{field.boundary.length} points</span>}
<button style={{
...mkBtn(editBoundary?"primary":"ghost"),
padding:"5px 12px",fontSize:"12px",
}} onClick={()=>setEditBoundary(e=>!e)}>
{editBoundary?"✓ Done Editing":"✏️ Edit Boundary"}
</button>
</div>
</div>
{!field.boundary?.length&&!editBoundary&&(
<p style={{margin:"0 0 10px",fontSize:"12px",color:T.muted}}>No boundary drawn yet. Click "Edit Boundary" to draw one.</p>
)}
<FieldMap
key={`${field.id}-map-${editBoundary}`}
boundary={field.boundary||[]}
onBoundaryChange={editBoundary?(pts)=>onUpdateField(field.id,{boundary:pts}):undefined}
readOnly={!editBoundary}
height={380}
/>
{field.legalDesc&&<p style={{margin:"8px 0 0",fontSize:"12px",color:T.muted}}>Legal: {field.legalDesc}</p>}
</div>
)}

{/* ── ACTIVITIES TAB ── */}
{tab==="activities"&&(
<>
<div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:"10px"}}>
<h3 style={{fontFamily:"'Playfair Display',serif",fontSize:"16px",margin:0,color:T.gold}}>Activity Log</h3>
<select style={{...S.input,width:"auto",padding:"5px 10px",fontSize:"12px"}} value={filter} onChange={e=>setFilter(e.target.value)}>
<option value="all">All Types</option>
{Object.entries(ACTIVITY_META).map(([k,m])=><option key={k} value={k}>{m.icon} {m.label}</option>)}
</select>
</div>
{shown.length===0&&<div style={{...S.card,textAlign:"center",padding:"36px",color:T.faint}}>{all.length===0?"No activities logged yet. Click \"+ Log Activity\" to get started.":"No activities match this filter."}</div>}
{shown.map(a=><ActivityCard key={a.id} activity={a} onDelete={onDeleteActivity} onEdit={a=>setEditingActivity(a)} perms={perms}/>)}
{editingActivity&&<AddActivityModal field={field} initial={editingActivity} cropList={getCropList()} onClose={()=>setEditingActivity(null)} onSave={a=>{onEditActivity(a);setEditingActivity(null);}} perms={perms}/>}
</>
)}
</div>
);
}
