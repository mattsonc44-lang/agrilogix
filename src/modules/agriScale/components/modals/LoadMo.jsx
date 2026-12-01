import { useState } from "react";
import { MoBtn } from "./MoBtn.jsx";
import { btnBase_static, cardStyle, hdrStyle, inStyle, lblStyle, moStyle, seStyle } from "../../theme.js";

// LoadMo — edit / delete a load, or switch into split mode to divide it
// between two bins. Mirrors the split flow from the old standalone
// grain-cart app (component_final.jsx), adapted to this module's data
// shape (load.net in lbs, load.grainBushelLbs, load.binId).
export function LoadMo({load,fieldId,fields=[],bins,grains,insuranceUnits=[],onSave,onDelete,onSplit,onClose}){
const[f,setF]=useState({grainName:load.grainName,grainBushelLbs:load.grainBushelLbs,net:load.net,binId:load.binId,operator:load.operator||"",insuranceUnit:load.insuranceUnit&&load.insuranceUnit!=="none"?load.insuranceUnit:""});
const[splitMode,setSplitMode]=useState(false);
const[splitAmt,setSplitAmt]=useState("");
const[splitBinId,setSplitBinId]=useState((bins.find(b=>b.id!==load.binId)||bins[0])?.id);
const origInsUnit = load.insuranceUnit&&load.insuranceUnit!=="none"?load.insuranceUnit:"";
const[splitFieldAId,setSplitFieldAId]=useState(fieldId);
const[splitFieldBId,setSplitFieldBId]=useState(fieldId);
const[splitInsA,setSplitInsA]=useState(origInsUnit);
const[splitInsB,setSplitInsB]=useState(origInsUnit);
const s=(k,v)=>setF(p=>({...p,[k]:v}));
const safeGrains=(Array.isArray(grains)?grains:[]).filter(Boolean);
const safeFieldsList=(Array.isArray(fields)?fields:[]).filter(Boolean);
const unitsForField = fid => (safeFieldsList.find(x=>x.id===fid)?.insuranceUnits||[]).map(u=>typeof u==="string"?u:(u?.name||"")).filter(Boolean);

const parsedNet = Math.max(0, parseInt(f.net)||0);
const bushelLbs = parseInt(f.grainBushelLbs)||60;

if(splitMode){
const totalBu = parsedNet / bushelLbs;
const splitABu = Math.max(0, Math.min(totalBu, parseFloat(splitAmt)||0));
const splitBBu = totalBu - splitABu;
const splitALbs = Math.round(splitABu*bushelLbs);
const splitBLbs = parsedNet - splitALbs;
const label = load.splitLabel || "";
const identicalDestination = f.binId===splitBinId && splitFieldAId===splitFieldBId && splitInsA===splitInsB;
const canApply = splitABu>0 && splitBBu>1e-3 && !identicalDestination;
const binName = id => (bins.find(b=>b.id===id)||{}).name || "?";
const unitsA = unitsForField(splitFieldAId);
const unitsB = unitsForField(splitFieldBId);

return(<div style={moStyle} onClick={onClose}><div style={cardStyle} onClick={e=>e.stopPropagation()}>
<div style={hdrStyle}>SPLIT LOAD{label?` #${label}`:""}</div>
<div style={{background:"#ede9e4",border:"1px solid #c0b8ac",borderRadius:"6px",padding:"12px",marginBottom:"14px"}}>
<div style={{fontSize:"9px",color:"#6a7280",letterSpacing:"0.15em",marginBottom:"4px"}}>TOTAL LOAD</div>
<div style={{fontFamily:"'IBM Plex Mono',monospace",fontSize:"22px",color:"#4a5568"}}>{totalBu.toFixed(1)} <span style={{fontSize:"12px",color:"#5a6878"}}>BU</span></div>
<div style={{fontSize:"9px",color:"#6a7280",marginTop:"2px"}}>{parsedNet.toLocaleString()} lbs · {bushelLbs} lbs/bu</div>
</div>

<div style={lblStyle}>FIRST BIN — BUSHELS</div>
<input style={inStyle} type="number" value={splitAmt} onChange={e=>setSplitAmt(e.target.value)} placeholder={`Max ${totalBu.toFixed(1)} bu`}/>
{splitABu>0&&(
<div style={{marginBottom:"10px",marginTop:"-4px"}}>
<div style={{display:"flex",height:"6px",borderRadius:"3px",overflow:"hidden"}}>
<div style={{width:`${(splitABu/totalBu)*100}%`,background:"#4a5568"}}/>
<div style={{flex:1,background:"#c47d0a"}}/>
</div>
<div style={{display:"flex",justifyContent:"space-between",marginTop:"5px",fontSize:"9px"}}>
<span style={{color:"#4a5568",fontWeight:700}}>A: {splitABu.toFixed(1)} bu ({splitALbs.toLocaleString()} lbs)</span>
<span style={{color:"#c47d0a",fontWeight:700}}>B: {splitBBu.toFixed(1)} bu ({splitBLbs.toLocaleString()} lbs)</span>
</div>
</div>
)}

<div style={lblStyle}>BIN A</div>
<div style={{display:"flex",gap:"5px",flexWrap:"wrap",marginBottom:"10px"}}>
{bins.map(b=>(
<button key={b.id} onClick={()=>s("binId",b.id)} style={{...btnBase_static,padding:"5px 10px",fontSize:"10px",background:f.binId===b.id?"#e8e2d8":"transparent",border:f.binId===b.id?"1px solid #4a5568":"1px solid #ccc4b8",color:f.binId===b.id?"#4a5568":"#6a7280"}}>{b.name}</button>
))}
</div>
{safeFieldsList.length>0&&(<>
<div style={lblStyle}>FIELD A</div>
<select style={seStyle} value={splitFieldAId!=null?String(splitFieldAId):""} onChange={e=>{const picked=safeFieldsList.find(fl=>String(fl.id)===e.target.value);if(picked){setSplitFieldAId(picked.id);setSplitInsA("");}}}>
{safeFieldsList.map(fl=><option key={fl.id} value={String(fl.id)}>{fl.name}</option>)}
</select>
</>)}
{unitsA.length>0&&(<>
<div style={lblStyle}>FIELD A — INSURANCE UNIT</div>
<select style={seStyle} value={splitInsA} onChange={e=>setSplitInsA(e.target.value)}>
<option value="">None</option>
{unitsA.map(u=><option key={u} value={u}>{u}</option>)}
</select>
</>)}

<div style={{...lblStyle,marginTop:"12px"}}>BIN B — REMAINDER</div>
<div style={{display:"flex",gap:"5px",flexWrap:"wrap",marginBottom:"10px"}}>
{bins.map(b=>(
<button key={b.id} onClick={()=>setSplitBinId(b.id)} style={{...btnBase_static,padding:"5px 10px",fontSize:"10px",background:splitBinId===b.id?"#e8e2d8":"transparent",border:splitBinId===b.id?"1px solid #c47d0a":"1px solid #ccc4b8",color:splitBinId===b.id?"#c47d0a":"#6a7280"}}>{b.name}</button>
))}
</div>
{safeFieldsList.length>0&&(<>
<div style={lblStyle}>FIELD B</div>
<select style={seStyle} value={splitFieldBId!=null?String(splitFieldBId):""} onChange={e=>{const picked=safeFieldsList.find(fl=>String(fl.id)===e.target.value);if(picked){setSplitFieldBId(picked.id);setSplitInsB("");}}}>
{safeFieldsList.map(fl=><option key={fl.id} value={String(fl.id)}>{fl.name}</option>)}
</select>
</>)}
{unitsB.length>0&&(<>
<div style={lblStyle}>FIELD B — INSURANCE UNIT</div>
<select style={seStyle} value={splitInsB} onChange={e=>setSplitInsB(e.target.value)}>
<option value="">None</option>
{unitsB.map(u=><option key={u} value={u}>{u}</option>)}
</select>
</>)}
{identicalDestination&&<div style={{fontSize:"9px",color:"#b04030",textAlign:"center",margin:"10px 0"}}>A AND B MUST DIFFER BY BIN, FIELD, OR INSURANCE UNIT</div>}

<div style={{display:"flex",gap:"8px",marginTop:"12px"}}>
<MoBtn onClick={()=>setSplitMode(false)}>← BACK</MoBtn>
<MoBtn variant="primary" disabled={!canApply} onClick={()=>onSplit({load,splitA:splitALbs,splitB:splitBLbs,binAId:f.binId,binBId:splitBinId,fieldAId:splitFieldAId,fieldBId:splitFieldBId,insuranceUnitA:splitInsA,insuranceUnitB:splitInsB,labelBase:load.splitLabel||undefined})}>APPLY SPLIT</MoBtn>
</div>
</div></div>);
}

return(<div style={moStyle} onClick={onClose}><div style={cardStyle} onClick={e=>e.stopPropagation()}>
<div style={hdrStyle}>EDIT LOAD{load.splitLabel?` #${load.splitLabel}`:""}</div>
<div style={lblStyle}>GRAIN</div>
{safeGrains.length
? <select style={seStyle} value={f.grainName} onChange={e=>{const g=safeGrains.find(x=>x.name===e.target.value);s("grainName",e.target.value);if(g)s("grainBushelLbs",g.bushel_lbs);}}>{safeGrains.map(g=><option key={g.name} value={g.name}>{g.name}</option>)}</select>
: <input style={inStyle} value={f.grainName} onChange={e=>s("grainName",e.target.value)}/>
}
<div style={lblStyle}>LBS/BU</div><input style={inStyle} type="number" value={f.grainBushelLbs} onChange={e=>s("grainBushelLbs",e.target.value)}/>
<div style={lblStyle}>NET WEIGHT (LBS)</div><input style={inStyle} type="number" value={f.net} onChange={e=>s("net",e.target.value)}/>
{parsedNet>0&&bushelLbs>0&&<div style={{marginTop:"-6px",marginBottom:"10px",fontSize:"14px",fontWeight:600,color:"#c47d0a"}}>{(parsedNet/bushelLbs).toFixed(1)} <span style={{fontSize:"10px",color:"#6a7280"}}>bu</span></div>}
<div style={lblStyle}>BIN</div><select style={seStyle} value={f.binId} onChange={e=>s("binId",Number(e.target.value))}>{bins.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select>
<div style={lblStyle}>OPERATOR</div><input style={inStyle} value={f.operator} onChange={e=>s("operator",e.target.value)}/>
<div style={lblStyle}>INSURANCE UNIT</div>
<select style={seStyle} value={f.insuranceUnit} onChange={e=>s("insuranceUnit",e.target.value)}>
<option value="">None</option>
{insuranceUnits.map(u=><option key={u} value={u}>{u}</option>)}
</select>
<div style={{display:"flex",gap:"8px",marginBottom:"8px"}}>
<MoBtn onClick={onClose}>CANCEL</MoBtn>
<MoBtn variant="primary" onClick={()=>onSave({...load,...f,net:Number(f.net),grainBushelLbs:Number(f.grainBushelLbs),insuranceUnit:f.insuranceUnit||"none"})}>SAVE</MoBtn>
</div>
<div style={{display:"flex",gap:"8px"}}>
<MoBtn onClick={()=>setSplitMode(true)}>⇄ SPLIT LOAD</MoBtn>
<MoBtn variant="danger" onClick={()=>{if(confirm("Delete this load?"))onDelete(load);}}>✕ DELETE</MoBtn>
</div>
</div></div>);
}
