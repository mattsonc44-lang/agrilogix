import { useState } from "react";
import { MoBtn } from "./MoBtn.jsx";
import { cardStyle, hdrStyle, inStyle, lblStyle, moStyle } from "../../theme.js";

export function TruckMo({truck,onSave,onClose}){
const[f,setF]=useState({name:truck?.name||"",hex:truck?.hex||"#cccccc",text:truck?.text||"#333"});
const s=(k,v)=>setF(p=>({...p,[k]:v}));
const isLight=(hex)=>{ try{const r=parseInt(hex.slice(1,3),16),g=parseInt(hex.slice(3,5),16),b=parseInt(hex.slice(5,7),16);return(r*299+g*587+b*114)/1000>128;}catch{return true;} };
return(<div style={moStyle} onClick={onClose}><div style={cardStyle} onClick={e=>e.stopPropagation()}>
<div style={hdrStyle}>{truck?"EDIT":"ADD"} TRUCK</div>
<div style={lblStyle}>TRUCK NAME</div><input style={inStyle} value={f.name} onChange={e=>s("name",e.target.value)} placeholder="e.g. KENWORTH, RED TRUCK"/>
<div style={lblStyle}>COLOR</div>
<div style={{display:"flex",gap:"8px",alignItems:"center",marginBottom:"10px"}}>
<input type="color" value={f.hex} onChange={e=>{const hex=e.target.value;s("hex",hex);s("text",isLight(hex)?"#333":"#fff");}} style={{width:"48px",height:"36px",border:"1px solid #b0a08a",borderRadius:"4px",cursor:"pointer",padding:"2px"}}/>
<div style={{flex:1,padding:"8px 12px",background:f.hex,borderRadius:"4px",border:"1px solid #b0a08a",fontFamily:"'IBM Plex Mono',monospace",fontSize:"12px",color:f.text,letterSpacing:"0.08em",textAlign:"center"}}>{f.name||"PREVIEW"}</div>
</div>
<div style={lblStyle}>TEXT COLOR</div>
<div style={{display:"flex",gap:"6px",marginBottom:"12px"}}>
{["#333333","#ffffff"].map(c=>(
<button key={c} onClick={()=>s("text",c)} style={{flex:1,padding:"7px",fontFamily:"'IBM Plex Mono',monospace",fontSize:"9px",letterSpacing:"0.1em",background:f.hex,color:c,border:f.text===c?"2px solid #4a5568":"1px solid #b0a08a",borderRadius:"4px",cursor:"pointer"}}>
{c==="#333333"?"DARK TEXT":"LIGHT TEXT"}
</button>
))}
</div>
<div style={{display:"flex",gap:"8px"}}><MoBtn onClick={onClose}>CANCEL</MoBtn><MoBtn variant="primary" onClick={()=>{if(!f.name.trim())return alert("Name required");onSave(f);}}>SAVE</MoBtn></div>
</div></div>);
}
