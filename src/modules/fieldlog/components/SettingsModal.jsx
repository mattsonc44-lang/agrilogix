import { useState } from "react";
import { S, T, mkBtn } from "../theme.js";

export function SettingsModal({settings,onSave,onClose,onBulkImport,bulkLoading}){
const[s,setS]=useState(settings);
const upd=(k,v)=>setS(p=>({...p,[k]:v}));

const toggle=(k)=>setS(p=>({...p,[k]:!p[k]}));

const save=()=>{ onSave(s); onClose(); };

const sectionHead={fontFamily:"'Playfair Display',serif",fontSize:"15px",color:T.gold,margin:"0 0 12px"};
const row={display:"flex",alignItems:"center",justifyContent:"space-between",padding:"10px 0",borderBottom:`1px solid ${T.border}`};
const desc={fontSize:"12px",color:T.muted,marginTop:"2px"};

// Toggle switch style
const Switch=({on,onChange})=>(
<div onClick={onChange} style={{
width:"44px",height:"24px",borderRadius:"12px",cursor:"pointer",
background:on?T.green:"#C8C0B8",
position:"relative",transition:"background .2s",flexShrink:0,
}}>
<div style={{
position:"absolute",top:"3px",
left:on?"23px":"3px",
width:"18px",height:"18px",borderRadius:"50%",
background:"#FFFFFF",transition:"left .2s",
boxShadow:"0 1px 3px rgba(0,0,0,0.2)",
}}/>
</div>
);

return(
<div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.5)",zIndex:300,display:"flex",alignItems:"flex-start",justifyContent:"center",padding:"20px 12px",overflowY:"auto"}}>
<div style={{background:"#FDFAF4",border:`1px solid ${T.borderHi}`,borderRadius:"12px",width:"100%",maxWidth:"540px",padding:"24px",marginTop:"10px"}}>

{/* Header */}
<div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:"22px"}}>
<h2 style={{fontFamily:"'Playfair Display',serif",fontSize:"20px",color:T.gold,margin:0}}>⚙️ Settings</h2>
<button style={{...mkBtn("ghost"),padding:"5px 10px"}} onClick={onClose}>✕</button>
</div>

{/* ── AgriScale Integration ── */}
<div style={{marginBottom:"22px"}}>
<h3 style={sectionHead}>⚖️ AgriScale Integration</h3>

<div style={row}>
<div>
<div style={{fontWeight:600,fontSize:"13px"}}>Enable AgriScale Connection</div>
<div style={desc}>Connect to the Agri Logix Solutions grain cart app to sync harvest data</div>
</div>
<Switch on={!!s.agriScaleEnabled} onChange={()=>toggle("agriScaleEnabled")}/>
</div>

{s.agriScaleEnabled&&<>
<div style={{...S.row,paddingTop:"10px"}}>
<label style={S.label}>AgriScale Firebase URL</label>
<input style={S.input} type="text"
placeholder="https://agri-logix-solutions-grain-cart-default-rtdb.firebaseio.com"
value={s.agriScaleUrl||""}
onChange={e=>upd("agriScaleUrl",e.target.value)}/>
<p style={{margin:"4px 0 0",fontSize:"11px",color:T.muted}}>⚠️ Ensure Firebase rules on this project are not expired</p>
</div>

<div style={{...S.row,paddingTop:"6px"}}>
<label style={S.label}>Harvest Sync Mode</label>
<div style={{display:"flex",gap:"0",borderRadius:"7px",overflow:"hidden",border:`1px solid ${T.border}`}}>
{[["auto","⚡ Auto — create record on each load"],["manual","✋ Manual — review & approve loads"]].map(([val,label])=>(
<button key={val} style={{
flex:1,padding:"8px 12px",fontSize:"12px",fontWeight:600,
fontFamily:"'Barlow',sans-serif",cursor:"pointer",border:"none",
background:s.agriScaleMode===val?T.gold:"#F0EAE0",
color:s.agriScaleMode===val?"#FFFFFF":T.muted,
transition:"all .15s",
}} onClick={()=>upd("agriScaleMode",val)}>{label}</button>
))}
</div>
</div>

<div style={{background:"#F0F8F5",border:`1px solid #A0C8B0`,borderRadius:"7px",padding:"10px 12px",marginTop:"8px",fontSize:"12px",color:"#2A5040"}}>
{s.agriScaleMode==="auto"
? "🟢 Auto — every completed load in AgriScale will immediately create a Harvest activity in the matching field. Field names must match between apps."
: "🟡 Manual — a pending loads badge will appear on the home screen. You review and approve which loads to import and which field to assign them to."}
</div>

<div style={{...S.row,marginTop:"10px"}}>
<div>
<div style={{fontWeight:600,fontSize:"13px"}}>Default Field Matching</div>
<div style={desc}>How to match AgriScale loads to FieldLog fields</div>
</div>
<select style={{...S.input,width:"auto",fontSize:"12px",padding:"5px 10px"}} value={s.agriScaleMatch||"name"} onChange={e=>upd("agriScaleMatch",e.target.value)}>
<option value="name">Match by field name</option>
<option value="manual">Always assign manually</option>
</select>
</div>

{/* One-time bulk import */}
<div style={{marginTop:"14px",padding:"12px",background:"#F0F8F5",border:`1px solid #A0C8B0`,borderRadius:"8px"}}>
<div style={{fontWeight:600,fontSize:"13px",marginBottom:"4px",color:"#2A5040"}}>Import Current AgriScale Data</div>
<div style={{...desc,marginBottom:"10px"}}>Pull all existing field totals right now — useful for loading historical harvest data or catching up after connecting.</div>
<button style={{...mkBtn("primary"),background:"#2A6A48",fontSize:"12px",padding:"7px 16px"}}
onClick={()=>{ save(); onBulkImport(); }}
disabled={bulkLoading||!s.agriScaleUrl}>
{bulkLoading?"⏳ Loading…":"⬇ Import All Current Data"}
</button>
</div>
</>}
</div>

{/* ── Display ── */}
<div style={{marginBottom:"22px"}}>
<h3 style={sectionHead}>🖥 Display</h3>
<div style={row}>
<div>
<div style={{fontWeight:600,fontSize:"13px"}}>Show Acreage on Field Cards</div>
<div style={desc}>Display acres next to each field name on the home screen</div>
</div>
<Switch on={s.showAcres!==false} onChange={()=>toggle("showAcres")}/>
</div>
<div style={row}>
<div>
<div style={{fontWeight:600,fontSize:"13px"}}>Show Legal Description on Field Cards</div>
<div style={desc}>Display legal description on home screen cards</div>
</div>
<Switch on={s.showLegal!==false} onChange={()=>toggle("showLegal")}/>
</div>
</div>

{/* ── Farm Info ── */}
<div style={{marginBottom:"22px"}}>
<h3 style={sectionHead}>🌾 Farm Info</h3>
<div style={S.g2}>
<div style={S.row}>
<label style={S.label}>Farm / Operation Name</label>
<input style={S.input} type="text" placeholder="e.g. Agri Logix Solutions" value={s.farmName||""} onChange={e=>upd("farmName",e.target.value)}/>
</div>
<div style={S.row}>
<label style={S.label}>Operator Name</label>
<input style={S.input} type="text" placeholder="Your name" value={s.operatorName||""} onChange={e=>upd("operatorName",e.target.value)}/>
</div>
</div>
<div style={S.row}>
<label style={S.label}>Location (County / Province)</label>
<input style={S.input} type="text" placeholder="e.g. Liberty County, MT" value={s.location||""} onChange={e=>upd("location",e.target.value)}/>
</div>
</div>

<div style={{display:"flex",gap:"8px",justifyContent:"flex-end"}}>
<button style={mkBtn("ghost")} onClick={onClose}>Cancel</button>
<button style={mkBtn("primary")} onClick={save}>Save Settings</button>
</div>
</div>
</div>
);
}
