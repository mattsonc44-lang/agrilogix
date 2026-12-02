import { useState } from "react";
import { Fg, Fi } from "../ui.jsx";

// ── Stock / Notify follow-up (shown right after a new inventory item is
// created — either via "+ Add Item" or "add to inventory" while receiving) ──
export function StockPromptMo({item,skipAsk,onDone}){
  const[step,setStep]=useState(skipAsk?"notify":"stock");
  const[threshold,setThreshold]=useState(item?.minQty||"");
  if(!item) return null;
  if(step==="stock"){
    return(<div className="sl"><div className="modal-overlay"><div className="modal" style={{maxWidth:"420px"}}>
      <div className="modal-hdr"><div className="modal-title">📦 Stock This Item?</div><button className="modal-close" onClick={()=>onDone(null)}>✕</button></div>
      <div className="modal-body">
        <p style={{fontSize:"13px",color:"var(--text-dim)",margin:0}}>Keep <strong>{item.name}</strong> in your on-hand parts inventory and track how many you have?</p>
      </div>
      <div className="modal-footer">
        <button className="btn btn-ghost" onClick={()=>onDone(null)}>Not right now</button>
        <button className="btn btn-primary" onClick={()=>setStep("notify")}>Yes, stock it</button>
      </div>
    </div></div></div>);
  }
  return(<div className="sl"><div className="modal-overlay"><div className="modal" style={{maxWidth:"420px"}}>
    <div className="modal-hdr"><div className="modal-title">🔔 Low-Stock Alert?</div><button className="modal-close" onClick={()=>onDone({})}>✕</button></div>
    <div className="modal-body">
      <p style={{fontSize:"13px",color:"var(--text-dim)",margin:0}}>Want to be notified when <strong>{item.name}</strong> falls below a set level?</p>
      <Fg label="Notify me when Qty falls to or below" full><Fi type="number" min="0" autoFocus value={threshold} onChange={e=>setThreshold(e.target.value)} placeholder="e.g. 2"/></Fg>
    </div>
    <div className="modal-footer">
      <button className="btn btn-ghost" onClick={()=>onDone({})}>Skip</button>
      <button className="btn btn-primary" disabled={threshold===""} onClick={()=>onDone({minQty:threshold,notifyLowStock:true})}>Enable Alert</button>
    </div>
  </div></div></div>);
}
