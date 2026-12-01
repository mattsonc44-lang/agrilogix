import { useState } from "react";
import { MoBtn } from "./MoBtn.jsx";
import { btnBase_static, cardStyle, hdrStyle, inStyle, lblStyle, moStyle } from "../../theme.js";
import { decOnly } from "../../utils.js";

export function FieldMo({field,perms,onSave,onClose}){
const[f,setF]=useState({name:field.name,acres:field.acres||"",grainPrice:field.grainPrice||"",landlord:field.landlord||"",cropShare:field.cropShare||"",insCoverageLevel:field.insCoverageLevel||"",insGuaranteedYield:field.insGuaranteedYield||"",insPriceElection:field.insPriceElection||"",insType:field.insType||"",insInsuredAcres:field.insInsuredAcres||"",insuranceUnits:field.insuranceUnits||[]});
const[newUnitText,setNewUnitText]=useState("");
const[newUnitAcres,setNewUnitAcres]=useState("");
const s=(k,v)=>setF(p=>({...p,[k]:v}));
const addUnit=()=>{const v=newUnitText.trim();if(v){s("insuranceUnits",[...(f.insuranceUnits||[]),{name:v,acres:newUnitAcres?+newUnitAcres:""}]);setNewUnitText("");setNewUnitAcres("");}};
return(<div style={moStyle} onClick={onClose}><div style={{...cardStyle,maxWidth:"380px",maxHeight:"80vh",overflowY:"auto"}} onClick={e=>e.stopPropagation()}>
<div style={hdrStyle}>EDIT FIELD</div>
<div style={lblStyle}>FIELD NAME</div><input style={inStyle} value={f.name} onChange={e=>s("name",e.target.value)}/>
<div style={lblStyle}>ACRES</div><input style={inStyle} type="number" value={f.acres} onChange={e=>s("acres",e.target.value)}/>
{perms.canViewCosts&&<><div style={lblStyle}>GRAIN PRICE ($/BU)</div><input style={inStyle} type="number" step="0.01" value={f.grainPrice} onChange={e=>s("grainPrice",e.target.value)} placeholder="e.g. 7.25"/></>}
{perms.canViewCropShare&&<><div style={lblStyle}>LANDLORD</div><input style={inStyle} value={f.landlord} onChange={e=>s("landlord",e.target.value)}/><div style={lblStyle}>CROP SHARE %</div><input style={inStyle} type="number" value={f.cropShare} onChange={e=>s("cropShare",e.target.value)}/></>}
{perms.canViewInsurance&&<><div style={lblStyle}>INSURANCE TYPE</div><input style={inStyle} value={f.insType} onChange={e=>s("insType",e.target.value)} placeholder="RP, YP, APH..."/><div style={lblStyle}>COVERAGE LEVEL %</div><input style={inStyle} type="number" value={f.insCoverageLevel} onChange={e=>s("insCoverageLevel",e.target.value)}/><div style={lblStyle}>GUARANTEED YIELD (BU/AC)</div><input style={inStyle} type="number" value={f.insGuaranteedYield} onChange={e=>s("insGuaranteedYield",e.target.value)}/><div style={lblStyle}>PRICE ELECTION ($/BU)</div><input style={inStyle} type="number" step="0.01" value={f.insPriceElection} onChange={e=>s("insPriceElection",e.target.value)}/><div style={lblStyle}>INSURED ACRES</div><input style={inStyle} type="number" value={f.insInsuredAcres} onChange={e=>s("insInsuredAcres",e.target.value)}/></>}
{perms.canViewInsurance&&<>
<div style={lblStyle}>INSURANCE UNIT(S)</div>
<div style={{marginBottom:"8px"}}>
{(f.insuranceUnits||[]).length===0 && <div style={{fontSize:"12px",color:"#8a9880",fontStyle:"italic",marginBottom:"6px"}}>None</div>}
{(f.insuranceUnits||[]).map((u,i)=>{
const uName=typeof u==="string"?u:(u?.name||"");
const uAcres=typeof u==="string"?"":(u?.acres??"");
const updUnit=(k,v)=>s("insuranceUnits",(f.insuranceUnits||[]).map((uu,ix)=>ix!==i?uu:{name:k==="name"?v:uName,acres:k==="acres"?v:uAcres}));
return(
<div key={i} style={{display:"flex",gap:"6px",alignItems:"center",marginBottom:"6px",background:"#eaf4dc",border:"1px solid #4a7535",borderRadius:"6px",padding:"6px 8px"}}>
<input value={uName} onChange={e=>updUnit("name",e.target.value)}
style={{flex:2,background:"#fff",border:"1px solid #4a8030",borderRadius:"4px",padding:"6px 8px",fontSize:"13px",fontWeight:600,color:"#1a4010",fontFamily:"'IBM Plex Mono',monospace",outline:"none"}}/>
<input type="text" inputMode="decimal" value={uAcres} onChange={e=>updUnit("acres",decOnly(e.target.value))} placeholder="Acres"
style={{flex:1,background:"#fff",border:"1px solid #4a8030",borderRadius:"4px",padding:"6px 8px",fontSize:"13px",fontWeight:600,color:"#1a4010",fontFamily:"'IBM Plex Mono',monospace",outline:"none"}}/>
<button onClick={()=>s("insuranceUnits",(f.insuranceUnits||[]).filter((_,ix)=>ix!==i))}
style={{background:"none",border:"none",color:"#c02020",cursor:"pointer",fontSize:"18px",lineHeight:1,padding:"0 4px",fontWeight:700}}>×</button>
</div>
);
})}
</div>
<div style={{display:"flex",gap:"6px",marginBottom:"12px"}}>
<input value={newUnitText} onChange={e=>setNewUnitText(e.target.value)}
onKeyDown={e=>{if(e.key==="Enter"){e.preventDefault();addUnit();}}}
placeholder="e.g. Unit 0102" style={{...inStyle,marginBottom:0,flex:2}}/>
<input type="text" inputMode="decimal" value={newUnitAcres} onChange={e=>setNewUnitAcres(decOnly(e.target.value))}
onKeyDown={e=>{if(e.key==="Enter"){e.preventDefault();addUnit();}}}
placeholder="Acres" style={{...inStyle,marginBottom:0,flex:1}}/>
<button onClick={addUnit} style={{...btnBase_static,padding:"7px 14px",fontSize:"10px",letterSpacing:"0.1em",background:"#e8f0e4",color:"#4a7535",border:"1px solid #b0c8a0"}}>+ ADD</button>
</div>
</>}
<div style={{display:"flex",gap:"8px"}}><MoBtn onClick={onClose}>CANCEL</MoBtn><MoBtn variant="primary" onClick={()=>onSave(f)}>SAVE</MoBtn></div>
</div></div>);
}
