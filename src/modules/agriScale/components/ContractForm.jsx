import { useState } from "react";
import { genId } from "../../../core/helpers.js";

// ── Grain marketing contract form — shared for both "+ Add Contract" and
// editing an existing one (pass `initial` to pre-fill). Price is only shown
// to roles with canViewCosts — bushels/buyer/delivery aren't $ figures, but
// price and any $ value derived from it are gated the same way AgriPlan and
// ServiceLog already gate their own cost data.
export function ContractForm({ initial, grains, canViewCosts, onSave, onCancel }) {
const [buyer, setBuyer] = useState(initial?.buyer || "");
const [crop, setCrop] = useState(initial?.crop || grains[0]?.name || "");
const [bushels, setBushels] = useState(initial?.bushels || "");
const [price, setPrice] = useState(initial?.price || "");
const [delivery, setDelivery] = useState(initial?.delivery || "");
const [notes, setNotes] = useState(initial?.notes || "");
const inputStyle = {width:"100%",boxSizing:"border-box",padding:"6px 8px",fontSize:"12px",fontFamily:"'IBM Plex Mono',monospace",border:"1px solid #ccc4b8",borderRadius:"4px",background:"#fff",color:"#2a2a26"};
const labelStyle = {fontSize:"8px",color:"#6a7280",letterSpacing:"0.1em",marginBottom:"2px"};
const submit = () => {
if(!crop || !(parseFloat(bushels)>0)) return;
onSave({ id: initial?.id || genId(), farmId: initial?.farmId, buyer: buyer.trim(), crop, bushels, price, delivery: delivery.trim(), notes: notes.trim() });
};
return (
<div style={{background:"#fbf9f5",border:"1px solid #ddd8d0",borderRadius:"4px",padding:"10px",marginBottom:"8px"}}>
<div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"6px",marginBottom:"8px"}}>
<div><div style={labelStyle}>BUYER / ELEVATOR</div><input value={buyer} onChange={e=>setBuyer(e.target.value)} placeholder="e.g. CHS Big Sandy" style={inputStyle}/></div>
<div><div style={labelStyle}>CROP</div>
<select value={crop} onChange={e=>setCrop(e.target.value)} style={inputStyle}>
{grains.map(g=><option key={g.name} value={g.name}>{g.name}</option>)}
</select>
</div>
<div><div style={labelStyle}>BUSHELS</div><input type="number" value={bushels} onChange={e=>setBushels(e.target.value)} placeholder="e.g. 5000" style={inputStyle}/></div>
{canViewCosts && <div><div style={labelStyle}>PRICE ($/bu)</div><input type="number" step="0.01" value={price} onChange={e=>setPrice(e.target.value)} placeholder="e.g. 6.25" style={inputStyle}/></div>}
<div><div style={labelStyle}>DELIVERY BY</div><input type="date" value={/^\d{4}-\d{2}-\d{2}$/.test(delivery)?delivery:""} onChange={e=>setDelivery(e.target.value)} style={inputStyle}/>
{delivery && !/^\d{4}-\d{2}-\d{2}$/.test(delivery) && <div style={{fontSize:"9px",color:"#8a8478",marginTop:"2px"}}>Existing value "{delivery}" — pick a date above to enable delivery reminders</div>}
</div>
<div style={{gridColumn:canViewCosts?"auto":"1 / -1"}}><div style={labelStyle}>NOTES</div><input value={notes} onChange={e=>setNotes(e.target.value)} placeholder="Contract #, terms, etc." style={inputStyle}/></div>
</div>
<div style={{display:"flex",gap:"6px"}}>
<button onClick={submit} disabled={!crop||!(parseFloat(bushels)>0)} style={{cursor:"pointer",flex:1,padding:"7px",fontSize:"10px",fontWeight:700,letterSpacing:"0.08em",borderRadius:"4px",border:"none",background:(!crop||!(parseFloat(bushels)>0))?"#ccc4b8":"#4a7535",color:"#fff"}}>SAVE</button>
<button onClick={onCancel} style={{cursor:"pointer",padding:"7px 14px",fontSize:"10px",fontWeight:700,letterSpacing:"0.08em",borderRadius:"4px",border:"1px solid #ccc4b8",background:"#fff",color:"#6a7280"}}>CANCEL</button>
</div>
</div>
);
}
