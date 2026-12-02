import { useState } from "react";
import { Fg, Fi, Fr, Fs, Mo } from "../ui.jsx";
import { sumCost, today } from "../../utils.js";

export function InvoiceMo({records,customers,settings,selCustId,vehicles,nextNum,onSave,onClose}){
  const[f,setF]=useState({date:today(),custId:selCustId||"",businessName:settings?.businessName||"",laborCost:"",laborDesc:""});
  const s=(k,v)=>setF(p=>({...p,[k]:v}));
  const recTotal=sumCost(records);
  const total=recTotal+(parseFloat(f.laborCost)||0);
  return(<Mo title={`Create Invoice ${nextNum}`} onClose={onClose} onSave={()=>{if(!f.custId)return alert("Select a customer.");onSave(f);}} saveLabel="Create Invoice" large>
    <Fr><Fg label="Business Name"><Fi value={f.businessName} onChange={e=>s("businessName",e.target.value)} placeholder="Your business name"/></Fg><Fg label="Invoice Date"><Fi type="date" value={f.date} onChange={e=>s("date",e.target.value)}/></Fg></Fr>
    <Fg label="Customer *" full><Fs value={f.custId} onChange={e=>s("custId",e.target.value)}><option value="">— Select customer —</option>{[...customers].sort((a,b)=>a.name.localeCompare(b.name)).map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</Fs></Fg>
    <div style={{background:"var(--bg3)",border:"1px solid var(--border)",borderRadius:"4px",padding:"10px 12px",fontSize:"13px"}}>
      <div style={{fontWeight:700,marginBottom:"6px"}}>Service Records ({records.length})</div>
      {records.map(r=>{const v=vehicles.find(vv=>vv.id===r.vehicleId);return(<div key={r.id} style={{display:"flex",justifyContent:"space-between",padding:"4px 0",borderBottom:"1px solid var(--border)"}}><div><span style={{fontWeight:600}}>{r.type}</span><span style={{color:"var(--text-dim)",fontSize:"12px"}}> · {v?.name||""} · {r.date}</span></div><span style={{fontFamily:"'Share Tech Mono',monospace",color:"var(--green)"}}>${parseFloat(r.cost||0).toLocaleString()}</span></div>);})}
    </div>
    <Fr><Fg label="Labour Cost ($)"><Fi type="number" step="0.01" value={f.laborCost} onChange={e=>s("laborCost",e.target.value)} placeholder="0.00"/></Fg><Fg label="Labour Description"><Fi value={f.laborDesc} onChange={e=>s("laborDesc",e.target.value)} placeholder="e.g. Shop labour"/></Fg></Fr>
    <div style={{textAlign:"right",fontFamily:"'Share Tech Mono',monospace",fontSize:"17px",fontWeight:700}}>Total: ${total.toLocaleString(undefined,{minimumFractionDigits:2})}</div>
  </Mo>);
}
