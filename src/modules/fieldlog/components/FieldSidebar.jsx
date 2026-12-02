import { useState } from "react";
import { S, T } from "../theme.js";

// ── Persistent left-hand field list (mirrors AgriPlan/ServiceLog sidebars) ──
export function FieldSidebar({fields,activeFieldId,onSelect,onAdd}){
const [q,setQ]=useState("");
const sorted=[...fields]
.filter(f=>f.name.toLowerCase().includes(q.toLowerCase()))
.sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true,sensitivity:"base"}));
return(
<div className="no-print" style={{width:"220px",flexShrink:0,background:T.panel,border:`1px solid ${T.border}`,borderRadius:"10px",display:"flex",flexDirection:"column",position:"sticky",top:"78px",maxHeight:"calc(100vh - 100px)",overflow:"hidden"}}>
<div style={{padding:"12px 14px 8px"}}>
<div style={{fontSize:"10px",fontWeight:700,letterSpacing:"1.2px",textTransform:"uppercase",color:T.muted}}>Fields</div>
<div style={{fontSize:"11px",color:T.faint,marginTop:"1px"}}>{fields.length} total</div>
</div>
{fields.length>4&&(
<div style={{padding:"0 10px 8px"}}>
<input style={{...S.input,fontSize:"12px",padding:"5px 8px"}} type="search" placeholder="Search…" value={q} onChange={e=>setQ(e.target.value)}/>
</div>
)}
<div style={{borderTop:`1px solid ${T.border}`,overflowY:"auto",flex:1,padding:"6px 0"}}>
{sorted.length===0&&<div style={{padding:"14px",fontSize:"12px",color:T.faint,textAlign:"center"}}>No fields found</div>}
{sorted.map(f=>{
const active=f.id===activeFieldId;
return(
<div key={f.id} onClick={()=>onSelect(f)}
style={{padding:"7px 14px",cursor:"pointer",borderLeft:`3px solid ${active?T.gold:"transparent"}`,background:active?`${T.gold}14`:"transparent",transition:"background .12s"}}
onMouseEnter={e=>{if(!active)e.currentTarget.style.background=T.cardHov;}}
onMouseLeave={e=>{if(!active)e.currentTarget.style.background="transparent";}}>
<div style={{fontSize:"13px",fontWeight:active?700:500,color:active?T.gold:T.text,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{f.name}</div>
{f.acres&&<div style={{fontSize:"10px",color:T.faint,marginTop:"1px"}}>{f.acres} ac</div>}
</div>
);
})}
</div>
<button onClick={onAdd} style={{margin:"8px 10px 10px",padding:"7px",border:`1px dashed ${T.borderHi}`,borderRadius:"6px",background:"none",color:T.muted,fontSize:"12px",fontWeight:600,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",gap:"5px"}}>
＋ Add Field
</button>
</div>
);
}
