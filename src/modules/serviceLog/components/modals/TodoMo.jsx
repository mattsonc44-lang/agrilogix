import { useState } from "react";
import { Fg, Fi, Fr, Fs, Mo } from "../ui.jsx";

export function TodoMo({vehicleId,initial,prefill,onSave,onClose}){
  const[f,setF]=useState({text:initial?.text||prefill?.text||"",priority:initial?.priority||prefill?.priority||"medium",dueDate:initial?.dueDate||prefill?.dueDate||""});
  const s=(k,v)=>setF(p=>({...p,[k]:v}));
  return(<Mo title={initial?"Edit To-Do":"Add To-Do"} onClose={onClose} onSave={()=>{if(!f.text.trim())return alert("Text required.");onSave(vehicleId,f);}} saveLabel={initial?"Save":"Add"}>
    <Fg label="Task *" full><Fi value={f.text} onChange={e=>s("text",e.target.value)} placeholder="What needs to be done?"/></Fg>
    <Fr><Fg label="Priority"><Fs value={f.priority} onChange={e=>s("priority",e.target.value)}><option value="high">High</option><option value="medium">Medium</option><option value="low">Low</option></Fs></Fg><Fg label="Due Date"><Fi type="date" value={f.dueDate} onChange={e=>s("dueDate",e.target.value)}/></Fg></Fr>
  </Mo>);
}
