import { useState } from "react";
import { genId } from "../../../../core/helpers.js";
import { Fg, Fi, Fr, Mo } from "../ui.jsx";
import { today } from "../../utils.js";
import { SERVICE_TYPES } from "../../voiceService.js";

export function RecordMo({initial,prefill:spoken,vehicleId,partsToOrder,vendors,onSave,onClose}){
  // prefill: from Home/Todos (initial.prefill) or from 🎤 Speak (spoken)
  const prefill={...(initial?.prefill||{}),...(spoken||{})};
  const[f,setF]=useState({date:initial?.date||prefill.date||today(),type:initial?.type||prefill.type||"Oil Change",notes:initial?.notes||prefill.notes||"",cost:initial?.cost||prefill.cost||"",hours:initial?.hours||prefill.hours||"",tech:initial?.tech||prefill.tech||"",parts:initial?.parts||(prefill.parts||[]).map(p=>({id:genId(),...p}))});
  const s=(k,v)=>setF(p=>({...p,[k]:v}));
  const addP=()=>setF(p=>({...p,parts:[...p.parts,{id:genId(),desc:"",vendor:"",num:"",qty:"1",unitCost:""}]}));
  const updP=(i,k,v)=>setF(p=>({...p,parts:p.parts.map((pp,ii)=>ii===i?{...pp,[k]:v}:pp)}));
  const remP=i=>setF(p=>({...p,parts:p.parts.filter((_,ii)=>ii!==i)}));
  const partsTotal=f.parts.reduce((sum,p)=>sum+(parseFloat(p.qty)||1)*(parseFloat(p.unitCost)||0),0);
  return(<Mo title={initial?"Edit Record":"Log Service"} onClose={onClose} onSave={()=>{if(!f.date||!f.type)return alert("Date and type required.");onSave(f);}} saveLabel={initial?"Save Changes":"Log Service"} large>
    <Fr><Fg label="Date *"><Fi type="date" value={f.date} onChange={e=>s("date",e.target.value)}/></Fg><Fg label="Service Type *"><Fi list="svc-types" value={f.type} onChange={e=>s("type",e.target.value)}/><datalist id="svc-types">{SERVICE_TYPES.map(t=><option key={t} value={t}/>)}</datalist></Fg><Fg label="Cost ($)"><Fi type="number" step="0.01" value={f.cost} onChange={e=>s("cost",e.target.value)}/></Fg><Fg label="Hrs/Miles at Service"><Fi type="number" value={f.hours} onChange={e=>s("hours",e.target.value)}/></Fg></Fr>
    <Fg label="Performed By" full><Fi value={f.tech} onChange={e=>s("tech",e.target.value)} placeholder="Self, Dealer, Shop…"/></Fg>
    <Fg label="Notes" full><textarea className="form-textarea" value={f.notes} onChange={e=>s("notes",e.target.value)} placeholder="Work done, observations…"/></Fg>
    <div>
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:"6px"}}><label className="form-lbl">Parts Used</label><button className="btn btn-ghost btn-xs" onClick={addP}>+ Add Part</button></div>
      {f.parts.map((p,i)=>{
        const lineTotal=(parseFloat(p.qty)||1)*(parseFloat(p.unitCost)||0);
        return(<div key={p.id||i} className="wo-part-row">
          <div className="wo-part-row-top">
            <Fi placeholder="Description" value={p.desc} onChange={e=>updP(i,"desc",e.target.value)} style={{flex:1}}/>
            <button className="btn btn-danger btn-xs" onClick={()=>remP(i)}>✕</button>
          </div>
          <div className="wo-part-row-bottom">
            <Fi list="vend-list-record" placeholder="Vendor" value={p.vendor} onChange={e=>updP(i,"vendor",e.target.value)}/>
            <Fi placeholder="Vendor Part #" value={p.num} onChange={e=>updP(i,"num",e.target.value)}/>
            <Fi type="number" min="1" placeholder="Qty" value={p.qty} onChange={e=>updP(i,"qty",e.target.value)}/>
            <Fi type="number" step="0.01" placeholder="Unit $" value={p.unitCost} onChange={e=>updP(i,"unitCost",e.target.value)}/>
            <span className="wo-part-line-total">{p.unitCost?`$${lineTotal.toFixed(2)}`:""}</span>
          </div>
        </div>);
      })}
      {vendors&&<datalist id="vend-list-record">{[...vendors].sort((a,b)=>a.name.localeCompare(b.name)).map(v=><option key={v.id} value={v.name}/>)}</datalist>}
      {partsTotal>0&&<div className="wo-part-total">Parts total <b>${partsTotal.toFixed(2)}</b></div>}
    </div>
  </Mo>);
}
