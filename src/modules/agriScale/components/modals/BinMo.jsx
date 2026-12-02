import { useState } from "react";
import { MoBtn } from "./MoBtn.jsx";
import { cardStyle, hdrStyle, inStyle, lblStyle, moStyle, seStyle } from "../../theme.js";

export function BinMo({bin,grains,onSave,onDelete,onClose,canDelete}){
const[f,setF]=useState({name:bin.name,capacityBu:bin.capacityBu,storedLbs:bin.storedLbs,grainName:bin.grainName,location:bin.location||"",shared:bin.farmId==="shared"||!bin.farmId});
const safeGrains=(Array.isArray(grains)?grains:[]).filter(Boolean);
return(<div style={moStyle} onClick={onClose}><div style={cardStyle} onClick={e=>e.stopPropagation()}>
<div style={hdrStyle}>EDIT {bin.name}</div>
<div style={lblStyle}>BIN NAME</div><input style={inStyle} value={f.name} onChange={e=>setF(p=>({...p,name:e.target.value}))}/>
<div style={lblStyle}>LOCATION</div><input style={inStyle} value={f.location} onChange={e=>setF(p=>({...p,location:e.target.value}))} placeholder="e.g. Home Yard, North Farm"/>
<div style={lblStyle}>CAPACITY (BU)</div><input style={inStyle} type="number" value={f.capacityBu} onChange={e=>setF(p=>({...p,capacityBu:e.target.value}))}/>
<div style={lblStyle}>STORED (LBS)</div><input style={inStyle} type="number" value={f.storedLbs} onChange={e=>setF(p=>({...p,storedLbs:e.target.value}))}/>
<div style={lblStyle}>GRAIN TYPE</div><select style={seStyle} value={f.grainName} onChange={e=>setF(p=>({...p,grainName:e.target.value}))}>{safeGrains.map(g=><option key={g.name} value={g.name}>{g.name}</option>)}</select>
<label style={{display:"flex",alignItems:"center",gap:"8px",cursor:"pointer",margin:"8px 0",fontSize:"11px",color:"#b0c8a0",letterSpacing:"0.08em",textTransform:"uppercase"}}>
<input type="checkbox" checked={f.shared} onChange={e=>setF(p=>({...p,shared:e.target.checked}))} style={{accentColor:"#4a7535",width:"14px",height:"14px"}}/>
Shared across all farms
</label>
<div style={{display:"flex",gap:"8px"}}>
{canDelete&&<MoBtn variant="danger" onClick={onDelete}>DELETE</MoBtn>}
<MoBtn onClick={onClose}>CANCEL</MoBtn>
<MoBtn variant="primary" onClick={()=>onSave({...f,farmId:f.shared?"shared":bin.farmId})}>SAVE</MoBtn>
</div>
</div></div>);
}
