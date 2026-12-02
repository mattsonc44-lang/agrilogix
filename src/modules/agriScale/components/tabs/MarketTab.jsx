import { contractDeliveryStatus } from "../../../../core/agriscale.js";
import { ContractForm } from "../ContractForm.jsx";

// Extracted from AgriScaleModule (index.jsx). Every prop is a value or setter
// from AgriScaleModule, passed under the same name.
export function MarketTab({ addOrUpdateContract, addingContract, btnBase, contracts, deleteContract, editingContractId, marketingSummary, perms, safeGrains, setAddingContract, setEditingContractId }) {
return (<>
<div style={{fontFamily:"'Orbitron',monospace",fontSize:"13px",color:"#4a5568",letterSpacing:"0.12em",marginBottom:"12px"}}>GRAIN MARKETING</div>
{marketingSummary.length===0 && (
<div style={{fontSize:"10px",color:"#b0a870",textAlign:"center",padding:"14px 0",marginBottom:"12px"}}>No harvested bushels or contracts logged yet</div>
)}
{marketingSummary.map(m=>{
const over = m.uncommittedBu < 0;
return (
<div key={m.crop} style={{background:"#f5f3ef",border:"1px solid #ddd8d0",borderRadius:"4px",padding:"10px",marginBottom:"8px"}}>
<div style={{fontFamily:"'Orbitron',monospace",fontSize:"12px",color:"#4a5568",letterSpacing:"0.08em",marginBottom:"6px"}}>{m.crop}</div>
<div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:"6px",textAlign:"center"}}>
<div>
<div style={{fontFamily:"'IBM Plex Mono',monospace",fontSize:"15px",color:"#4a7535"}}>{m.harvestedBu.toFixed(0)}</div>
<div style={{fontSize:"8px",color:"#6a7280",letterSpacing:"0.1em"}}>HARVESTED</div>
</div>
<div>
<div style={{fontFamily:"'IBM Plex Mono',monospace",fontSize:"15px",color:"#1E5078"}}>{m.contractedBu.toFixed(0)}</div>
<div style={{fontSize:"8px",color:"#6a7280",letterSpacing:"0.1em"}}>CONTRACTED</div>
</div>
<div>
<div style={{fontFamily:"'IBM Plex Mono',monospace",fontSize:"15px",color:over?"#c47d0a":"#4a5568"}}>{Math.abs(m.uncommittedBu).toFixed(0)}</div>
<div style={{fontSize:"8px",color:"#6a7280",letterSpacing:"0.1em"}}>{over?"FORWARD SOLD":"UNCOMMITTED"}</div>
</div>
</div>
</div>
);
})}

<div style={{fontFamily:"'Orbitron',monospace",fontSize:"13px",color:"#4a5568",letterSpacing:"0.12em",marginBottom:"10px",marginTop:"20px"}}>CONTRACTS</div>
{contracts.length===0 && !addingContract && (
<div style={{fontSize:"10px",color:"#b0a870",textAlign:"center",padding:"14px 0",marginBottom:"8px"}}>No contracts logged yet</div>
)}
{[...contracts].sort((a,b)=>(a.crop||"").localeCompare(b.crop||"")).map(c=>{
const ds = contractDeliveryStatus(c.delivery);
const deliveryLabel = /^\d{4}-\d{2}-\d{2}$/.test(c.delivery)
? new Date(c.delivery+"T00:00:00").toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric"})
: c.delivery;
return editingContractId===c.id ? (
<ContractForm key={c.id} initial={c} grains={safeGrains} canViewCosts={perms.canViewCosts}
onSave={ct=>{addOrUpdateContract(ct);setEditingContractId(null);}} onCancel={()=>setEditingContractId(null)}/>
) : (
<div key={c.id} style={{background:"#f5f3ef",border:`1px solid ${ds.status==="overdue"?"#e0c0c0":ds.status==="soon"?"#e0cf9a":"#ddd8d0"}`,borderRadius:"4px",padding:"10px 12px",marginBottom:"6px"}}>
<div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",gap:"8px"}}>
<div style={{minWidth:0}}>
<div style={{display:"flex",alignItems:"center",gap:"6px",flexWrap:"wrap"}}>
<div style={{fontWeight:700,fontSize:"11px",color:"#4a5568"}}>{c.crop} — {parseFloat(c.bushels||0).toLocaleString()} bu</div>
{ds.status==="overdue"&&<span style={{fontSize:"8px",fontWeight:700,letterSpacing:"0.06em",padding:"2px 6px",borderRadius:"3px",background:"#fdeaea",color:"#c03030",border:"1px solid #e0c0c0"}}>⚠ {Math.abs(ds.daysUntil)}D OVERDUE</span>}
{ds.status==="soon"&&<span style={{fontSize:"8px",fontWeight:700,letterSpacing:"0.06em",padding:"2px 6px",borderRadius:"3px",background:"#fff6e0",color:"#8a5a00",border:"1px solid #e0cf9a"}}>⏰ {ds.daysUntil===0?"DUE TODAY":`${ds.daysUntil}D LEFT`}</span>}
</div>
<div style={{fontSize:"9px",color:"#6a7280",marginTop:"2px"}}>
{c.buyer||"—"}{deliveryLabel?` · ${deliveryLabel}`:""}{perms.canViewCosts&&c.price?` · $${parseFloat(c.price).toFixed(2)}/bu`:""}
</div>
{c.notes&&<div style={{fontSize:"9px",color:"#8a8478",marginTop:"2px",fontStyle:"italic"}}>{c.notes}</div>}
</div>
<div style={{display:"flex",gap:"4px",flexShrink:0}}>
<button onClick={()=>setEditingContractId(c.id)} style={{...btnBase,padding:"3px 8px",fontSize:"9px",background:"#ede9e4",color:"#4a5568",boxShadow:"0 1px 0 #c8ccc0",letterSpacing:"0.08em"}}>EDIT</button>
<button onClick={()=>{if(confirm("Delete this contract?"))deleteContract(c.id);}} style={{...btnBase,padding:"3px 8px",fontSize:"9px",background:"#fff0f0",color:"#c03030",border:"1px solid #e0c0c0"}}>✕</button>
</div>
</div>
</div>
);
})}
{addingContract ? (
<ContractForm grains={safeGrains} canViewCosts={perms.canViewCosts}
onSave={ct=>{addOrUpdateContract(ct);setAddingContract(false);}} onCancel={()=>setAddingContract(false)}/>
) : (
<button onClick={()=>setAddingContract(true)} style={{...btnBase,cursor:"pointer",width:"100%",padding:"8px",fontSize:"10px",letterSpacing:"0.1em",background:"#f5f3ef",color:"#4a5568",boxShadow:"0 2px 0 #c8ccc0"}}>+ ADD CONTRACT</button>
)}
</>);
}
