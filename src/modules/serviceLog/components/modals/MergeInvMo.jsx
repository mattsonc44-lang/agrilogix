import { useState, useEffect } from "react";
import { Fg, Fi, Fr, Fs, Mo } from "../ui.jsx";

// Combine 2+ duplicate Parts Inventory items (e.g. "Air Filter" logged
// separately for several Mattson Bros vehicles) into one. Quantities add
// together; part #/vendor combos from every selected item are unioned
// (deduped) rather than one side winning — nothing gets dropped.
export function MergeInvMo({items,vehicles=[],onSave,onClose}){
  const[keepId,setKeepId]=useState(items[0]?.id||"");
  const[name,setName]=useState(items[0]?.name||"");
  const[qty,setQty]=useState(String(items.reduce((s,i)=>s+(parseInt(i.qty)||0),0)));
  const[minQty,setMinQty]=useState(items[0]?.minQty||"");
  const[location,setLocation]=useState(items.find(i=>i.location)?.location||"");
  const[notes,setNotes]=useState([...new Set(items.map(i=>i.notes).filter(Boolean))].join("\n"));
  useEffect(()=>{const it=items.find(i=>i.id===keepId);if(it)setName(it.name);},[keepId]);
  const combinedPNs=(()=>{const out=[];const seen=new Set();items.forEach(it=>(it.partNumbers||[]).forEach(pn=>{if(!pn.num)return;const key=(pn.vendor||"").trim().toLowerCase()+"__"+(pn.num||"").trim().toLowerCase();if(!seen.has(key)){seen.add(key);out.push(pn);}}));return out;})();
  const combinedFits=[...new Set(items.flatMap(it=>it.fitsVehicleIds||[]))];
  if(items.length<2) return null;
  return(<Mo title={`Merge ${items.length} Items`} onClose={onClose} onSave={()=>{if(!name.trim())return alert("Name required.");onSave({keepId,name,qty,minQty,location,notes,partNumbers:combinedPNs,fitsVehicleIds:combinedFits});}} saveLabel="Merge" large>
    <p style={{fontSize:"13px",color:"var(--text-dim)",margin:"0 0 10px"}}>Merging <strong>{items.map(i=>i.name).join(", ")}</strong> into one item. Quantities add together; part #s, vendors, and fits-vehicles from all of them are kept.</p>
    <Fg label="Keep name from" full><Fs value={keepId} onChange={e=>setKeepId(e.target.value)}>{items.map(i=><option key={i.id} value={i.id}>{i.name}{i.qty!==""?` (qty ${i.qty})`:""}</option>)}</Fs></Fg>
    <Fg label="Final Name *" full><Fi value={name} onChange={e=>setName(e.target.value)}/></Fg>
    <Fr><Fg label="Combined Qty"><Fi type="number" value={qty} onChange={e=>setQty(e.target.value)}/></Fg><Fg label="Min Qty"><Fi type="number" value={minQty} onChange={e=>setMinQty(e.target.value)}/></Fg><Fg label="Storage Location"><Fi value={location} onChange={e=>setLocation(e.target.value)}/></Fg></Fr>
    <div>
      <label className="form-lbl">Combined Part #s / Vendors ({combinedPNs.length})</label>
      {combinedPNs.length===0&&<div style={{fontSize:"12px",color:"var(--text-dim)"}}>None</div>}
      {combinedPNs.map((n,i)=><div key={n.id||i} style={{fontSize:"12px",color:"var(--text-dim)",padding:"2px 0"}}>{n.vendor&&<span style={{fontWeight:600}}>{n.vendor}: </span>}<span style={{fontFamily:"'Share Tech Mono',monospace",color:"var(--amber-dim)"}}>{n.num}</span>{n.unitCost&&` · $${n.unitCost}`}</div>)}
    </div>
    <div>
      <label className="form-lbl">Combined Fits Vehicles ({combinedFits.length})</label>
      {combinedFits.length===0&&<div style={{fontSize:"12px",color:"var(--text-dim)"}}>None</div>}
      {combinedFits.length>0&&<div style={{fontSize:"12px",color:"var(--text-dim)"}}>{combinedFits.map(id=>vehicles.find(v=>v.id===id)?.name).filter(Boolean).join(", ")}</div>}
    </div>
    <Fg label="Notes" full><textarea className="form-textarea" style={{minHeight:"55px"}} value={notes} onChange={e=>setNotes(e.target.value)}/></Fg>
  </Mo>);
}
