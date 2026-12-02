import { useState } from "react";
import { Fg, Fi } from "../ui.jsx";

// ── Receive Part Modal ────────────────────────────────────────────
export function ReceiveMo({part,partsInventory,onSave,onClose}){
  const existingLocs=[...new Set((partsInventory||[]).map(p=>p.location).filter(Boolean))].sort();
  const[f,setF]=useState({unitCost:part?.unitCost||"",qty:part?.qty||"1",location:part?.receivedLocation||"",addToInventory:!part?.invPartId});
  const s=(k,v)=>setF(p=>({...p,[k]:v}));
  return(<div className="sl"><div className="modal-overlay" onClick={onClose}><div className="modal" onClick={e=>e.stopPropagation()}>
    <div className="modal-hdr"><div className="modal-title">Receive Part</div><button className="modal-close" onClick={onClose}>✕</button></div>
    <div className="modal-body">
      {/* Part summary */}
      <div style={{padding:"10px 12px",background:"var(--bg3)",borderRadius:"4px",marginBottom:"4px"}}>
        {part?.desc&&<div style={{fontFamily:"'Rajdhani',sans-serif",fontWeight:700,fontSize:"16px"}}>{part.desc}</div>}
        {part?.num&&<div style={{fontFamily:"'Share Tech Mono',monospace",fontSize:"12px",color:"var(--amber-dim)"}}>{part.num}</div>}
        {part?.vendor&&<div style={{fontSize:"13px",color:"var(--text-dim)"}}>{part.vendor}</div>}
      </div>
      <div className="form-row">
        <Fg label="Unit Cost ($)"><Fi type="number" step="0.01" placeholder="$0.00" value={f.unitCost} onChange={e=>s("unitCost",e.target.value)}/></Fg>
        <Fg label="Qty Received"><Fi type="number" min="1" value={f.qty} onChange={e=>s("qty",e.target.value)}/></Fg>
      </div>
      <Fg label="Storage Location" full>
        <Fi list="recv-loc-list" placeholder="Select or type location…" value={f.location} onChange={e=>s("location",e.target.value)}/>
        <datalist id="recv-loc-list">{existingLocs.map(l=><option key={l} value={l}/>)}</datalist>
      </Fg>
      {!part?.invPartId&&(
        <label style={{display:"flex",alignItems:"center",gap:"8px",fontSize:"13px",cursor:"pointer",marginTop:"4px"}}>
          <input type="checkbox" checked={f.addToInventory} onChange={e=>s("addToInventory",e.target.checked)} style={{accentColor:"var(--amber)",width:"15px",height:"15px"}}/>
          Add to Parts Inventory
        </label>
      )}
    </div>
    <div className="modal-footer">
      <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
      <button className="btn btn-primary" onClick={()=>onSave(part.id,f)}>✓ Receive</button>
    </div>
  </div></div></div>);
}
