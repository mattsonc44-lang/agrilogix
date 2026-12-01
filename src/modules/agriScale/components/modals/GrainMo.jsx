import { useState } from "react";
import { MoBtn } from "./MoBtn.jsx";
import { cardStyle, hdrStyle, inStyle, lblStyle, moStyle } from "../../theme.js";

export function GrainMo({grain,onSave,onClose}){
const[f,setF]=useState({name:grain?.name||"",bushel_lbs:grain?.bushel_lbs||60});
return(<div style={moStyle} onClick={onClose}><div style={cardStyle} onClick={e=>e.stopPropagation()}>
<div style={hdrStyle}>{grain?"EDIT":"ADD"} COMMODITY</div>
<div style={lblStyle}>NAME</div><input style={inStyle} value={f.name} onChange={e=>setF(p=>({...p,name:e.target.value}))} placeholder="e.g. WHEAT"/>
<div style={lblStyle}>LBS / BUSHEL</div><input style={inStyle} type="number" value={f.bushel_lbs} onChange={e=>setF(p=>({...p,bushel_lbs:e.target.value}))}/>
<div style={{display:"flex",gap:"8px"}}><MoBtn onClick={onClose}>CANCEL</MoBtn><MoBtn variant="primary" onClick={()=>{if(!f.name.trim())return alert("Name required");onSave(f);}}>SAVE</MoBtn></div>
</div></div>);
}
