import { useState } from "react";
import { genId } from "../../../../core/helpers.js";
import { Fg, Fi, Fr, Fs, Mo } from "../ui.jsx";
import { today } from "../../utils.js";

export function VehicleMo({initial,customers,onSave,onClose}){
  const[f,setF]=useState({name:initial?.name||"",type:initial?.type||"Tractor",customerId:initial?.customerId||"",year:initial?.year||"",make:initial?.make||"",model:initial?.model||"",vin:initial?.vin||"",engine:initial?.engine||"",hp:initial?.hp||"",hours:initial?.hours||"",notes:initial?.notes||"",maintReminders:initial?.maintReminders||[]});
  const s=(k,v)=>setF(p=>({...p,[k]:v}));
  const addReminder=()=>setF(p=>({...p,maintReminders:[...p.maintReminders,{id:genId(),label:"",intervalHours:"",intervalMonths:"",baselineHours:p.hours||"0",baselineDate:today()}]}));
  const updReminder=(i,k,v)=>setF(p=>({...p,maintReminders:p.maintReminders.map((r,ii)=>ii===i?{...r,[k]:v}:r)}));
  const remReminder=i=>setF(p=>({...p,maintReminders:p.maintReminders.filter((_,ii)=>ii!==i)}));
  return(<Mo title={initial?"Edit Equipment":"Add Equipment"} onClose={onClose} onSave={()=>{if(!f.name.trim())return alert("Name required.");onSave(f);}} saveLabel={initial?"Save Changes":"Add Equipment"} large>
    <Fr><Fg label="Name *" full><Fi value={f.name} onChange={e=>s("name",e.target.value)} placeholder="e.g. JD 9620R"/></Fg></Fr>
    <Fr><Fg label="Type"><Fs value={f.type} onChange={e=>s("type",e.target.value)}>{["Truck","Tractor","Combine","Grain Cart","Semi","Trailer","Sprayer","Pickup","ATV/UTV","Generator","Other"].map(t=><option key={t}>{t}</option>)}</Fs></Fg><Fg label="Customer"><Fs value={f.customerId} onChange={e=>s("customerId",e.target.value)}><option value="">— No customer —</option>{[...customers].sort((a,b)=>a.name.localeCompare(b.name)).map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</Fs></Fg></Fr>
    <Fr><Fg label="Year"><Fi value={f.year} onChange={e=>s("year",e.target.value)} placeholder="2021"/></Fg><Fg label="Make"><Fi value={f.make} onChange={e=>s("make",e.target.value)} placeholder="John Deere"/></Fg><Fg label="Model"><Fi value={f.model} onChange={e=>s("model",e.target.value)}/></Fg><Fg label="VIN/Serial"><Fi value={f.vin} onChange={e=>s("vin",e.target.value)}/></Fg><Fg label="Engine"><Fi value={f.engine} onChange={e=>s("engine",e.target.value)} placeholder="C15 475"/></Fg><Fg label="HP"><Fi type="number" value={f.hp} onChange={e=>s("hp",e.target.value)}/></Fg><Fg label="Current Hrs/Miles"><Fi type="number" value={f.hours} onChange={e=>s("hours",e.target.value)}/></Fg></Fr>
    <div><div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:"6px"}}><label className="form-lbl">Maintenance Reminders (optional)</label><button className="btn btn-ghost btn-xs" onClick={addReminder}>+ Add Reminder</button></div>
    {f.maintReminders.length>0&&<div className="reminder-entry" style={{fontSize:"10px",color:"var(--text-dim)",letterSpacing:"0.5px",textTransform:"uppercase",marginBottom:"3px"}}><span>Reminder</span><span>Every (hrs)</span><span>Or every (mo)</span><span></span></div>}
    {f.maintReminders.map((r,i)=>(<div key={r.id||i} className="reminder-entry"><Fi placeholder="e.g. Oil Change" value={r.label} onChange={e=>updReminder(i,"label",e.target.value)}/><Fi type="number" placeholder="250" value={r.intervalHours} onChange={e=>updReminder(i,"intervalHours",e.target.value)}/><Fi type="number" placeholder="6" value={r.intervalMonths} onChange={e=>updReminder(i,"intervalMonths",e.target.value)}/><button className="btn btn-danger btn-xs" onClick={()=>remReminder(i)}>✕</button></div>))}
    {f.maintReminders.length>0&&<div style={{fontSize:"11px",color:"var(--text-dim)",marginTop:"2px"}}>Starts counting from {initial?"the current":"the"} hours reading and today's date — use "✓ Done" on the vehicle page to reset after you actually do the work.</div>}
    </div>
    <Fg label="Notes" full><textarea className="form-textarea" value={f.notes} onChange={e=>s("notes",e.target.value)}/></Fg>
  </Mo>);
}
