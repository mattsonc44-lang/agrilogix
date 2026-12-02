import { useState } from "react";
import { FieldMap } from "./FieldMap.jsx";
import { S, T, mkBtn } from "../theme.js";
import { genId } from "../utils.js";

// ── Add Field View ────────────────────────────────────────────────────
export function AddFieldView({onBack,onSave}){
const[name,setName] =useState("");
const[acres,setAcres] =useState("");
const[legal,setLegal] =useState("");
const[boundary,setBdry]=useState([]);
const[err,setErr] =useState("");

return(
<div>
<div style={{display:"flex",alignItems:"center",gap:"10px",marginBottom:"20px"}}>
<button style={{...mkBtn("ghost"),padding:"6px 12px"}} onClick={onBack}>← Back</button>
<h2 style={{fontFamily:"'Playfair Display',serif",fontSize:"22px",margin:0}}>Add New Field</h2>
</div>

{/* Field details */}
<div style={S.card}>
<h3 style={S.sh}>Field Details</h3>
<div style={S.g2}>
<div style={S.row}>
<label style={S.label}>Field Name *</label>
<input style={S.input} type="text" placeholder="e.g. Home Quarter, North Flat"
value={name} onChange={e=>{setName(e.target.value);setErr("");}}/>
</div>
<div style={S.row}>
<label style={S.label}>Acres</label>
<input style={S.input} type="number" step="0.1" placeholder="e.g. 160"
value={acres} onChange={e=>setAcres(e.target.value)}/>
</div>
</div>
<div style={S.row}>
<label style={S.label}>Legal Description</label>
<input style={S.input} type="text" placeholder="e.g. NW-12-34N-15E"
value={legal} onChange={e=>setLegal(e.target.value)}/>
</div>
</div>

{/* Map — click to place boundary points */}
<div style={S.card}>
<h3 style={S.sh}>Draw Field Boundary</h3>
<p style={{margin:"0 0 12px",fontSize:"13px",color:T.muted}}>
Navigate to your field on the satellite map, then <strong>click each corner</strong> of the field boundary. Connect at least 3 points to form a polygon.
</p>
<FieldMap
boundary={boundary}
onBoundaryChange={setBdry}
height={420}
/>
{boundary.length>=3&&(
<p style={{margin:"8px 0 0",fontSize:"12px",color:T.green}}>
✓ {boundary.length} points — boundary ready
</p>
)}
</div>

{err&&<p style={{color:"#E05050",fontSize:"13px",margin:"0 0 10px"}}>{err}</p>}

<div style={{display:"flex",gap:"8px",justifyContent:"flex-end",marginBottom:"20px"}}>
<button style={mkBtn("ghost")} onClick={onBack}>Cancel</button>
<button style={mkBtn("primary")} onClick={()=>{
if(!name.trim()){setErr("Field name is required.");return;}
onSave({id:genId(),name:name.trim(),acres,legalDesc:legal,boundary});
}}>
Create Field
</button>
</div>
</div>
);
}
