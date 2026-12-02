import { useState } from "react";
import { Fg, Fi, Fs } from "../ui.jsx";
import { today } from "../../utils.js";

// ── Add Parts to Service Modal ────────────────────────────────────
export function AddToServiceMo({parts,vehicles,onSave,onClose}){
  const[f,setF]=useState({vehicleId:parts.find(p=>p.vehicleId&&p.vehicleId!=="__stock__")?.vehicleId||"",date:today(),type:"Repair",notes:"",tech:"",hours:""});
  const[qtys,setQtys]=useState(Object.fromEntries(parts.map(p=>[p.id,p.qty||"1"])));
  const s=(k,v)=>setF(p=>({...p,[k]:v}));
  const totalCost=parts.reduce((sum,p)=>{const q=parseInt(qtys[p.id])||1;return sum+(parseFloat(p.unitCost)||0)*q;},0);
  return(<div className="sl"><div className="modal-overlay" onClick={onClose}><div className="modal" style={{maxWidth:"620px"}} onClick={e=>e.stopPropagation()}>
    <div className="modal-hdr"><div className="modal-title">Add Parts to Service Record</div><button className="modal-close" onClick={onClose}>✕</button></div>
    <div className="modal-body">
      {/* Parts list */}
      <div style={{background:"var(--bg3)",border:"1px solid var(--border)",borderRadius:"4px",padding:"10px 12px",marginBottom:"4px"}}>
        <div style={{fontWeight:700,fontSize:"12px",color:"var(--text-dim)",letterSpacing:"1px",textTransform:"uppercase",marginBottom:"8px"}}>Parts</div>
        {parts.map(p=>(
          <div key={p.id} style={{display:"flex",alignItems:"center",gap:"10px",padding:"5px 0",borderBottom:"1px solid var(--border)"}}>
            <div style={{flex:1}}>
              <span style={{fontWeight:600,fontSize:"13px"}}>{p.desc||""}</span>
              {p.num&&<span style={{fontFamily:"'Share Tech Mono',monospace",fontSize:"11px",color:"var(--amber-dim)",marginLeft:"8px"}}>{p.num}</span>}
              {p.vendor&&<span style={{fontSize:"11px",color:"var(--text-dim)",marginLeft:"6px"}}>{p.vendor}</span>}
            </div>
            <div style={{display:"flex",alignItems:"center",gap:"4px"}}>
              <span style={{fontSize:"11px",color:"var(--text-dim)"}}>Qty:</span>
              <input type="number" min="1" value={qtys[p.id]||"1"} onChange={e=>setQtys(q=>({...q,[p.id]:e.target.value}))} style={{width:"55px",padding:"3px 6px",border:"1px solid var(--border2)",borderRadius:"4px",fontSize:"12px",fontFamily:"'Barlow',sans-serif"}}/>
            </div>
            {p.unitCost&&<span style={{fontFamily:"'Share Tech Mono',monospace",fontSize:"12px",color:"var(--green)"}}>
              ${((parseFloat(p.unitCost)||0)*(parseInt(qtys[p.id])||1)).toFixed(2)}
            </span>}
          </div>
        ))}
        {totalCost>0&&<div style={{textAlign:"right",fontWeight:700,fontSize:"13px",color:"var(--green)",marginTop:"6px"}}>Total: ${totalCost.toFixed(2)}</div>}
      </div>
      <Fg label="Vehicle *" full><Fs value={f.vehicleId} onChange={e=>s("vehicleId",e.target.value)}><option value="">— Select vehicle —</option>{[...vehicles].sort((a,b)=>a.name.localeCompare(b.name)).map(v=><option key={v.id} value={v.id}>{v.name}</option>)}</Fs></Fg>
      <div className="form-row">
        <Fg label="Date"><Fi type="date" value={f.date} onChange={e=>s("date",e.target.value)}/></Fg>
        <Fg label="Service Type"><Fi list="svc-types-ats" value={f.type} onChange={e=>s("type",e.target.value)}/><datalist id="svc-types-ats">{["Oil Change","Filter Replacement","Tire Service","Brake Service","Hydraulic Service","Belt/Chain Replacement","Coolant Service","Fuel System","Battery/Electrical","Inspection","Repair","Other"].map(t=><option key={t} value={t}/>)}</datalist></Fg>
        <Fg label="Technician"><Fi value={f.tech} onChange={e=>s("tech",e.target.value)} placeholder="Self, Dealer…"/></Fg>
        <Fg label="Hrs/Miles"><Fi type="number" value={f.hours} onChange={e=>s("hours",e.target.value)}/></Fg>
      </div>
      <Fg label="Notes" full><textarea className="form-textarea" value={f.notes} onChange={e=>s("notes",e.target.value)} placeholder="Work done, observations…"/></Fg>
    </div>
    <div className="modal-footer">
      <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
      <button className="btn btn-primary" onClick={()=>{if(!f.vehicleId)return alert("Select a vehicle.");const partsArr=parts.map(p=>({...p,qty:qtys[p.id]||p.qty||"1"}));onSave(f.vehicleId,f.date,f.type,f.notes,f.tech,f.hours,partsArr);}}>Create Service Record</button>
    </div>
  </div></div></div>);
}
