import { useState } from "react";
import { genId } from "../../../../core/helpers.js";
import { Fg, Fi, Fr, Fs, Mo } from "../ui.jsx";

export function InvItemMo({initial,vehicles,onSave,onClose}){
  const[f,setF]=useState({name:initial?.name||"",qty:initial?.qty||"",minQty:initial?.minQty||"",notifyLowStock:initial?.notifyLowStock||false,location:initial?.location||"",notes:initial?.notes||"",partNumbers:initial?.partNumbers||[],fitsVehicleIds:initial?.fitsVehicleIds||[]});
  const s=(k,v)=>setF(p=>({...p,[k]:v}));
  const addPN=()=>setF(p=>({...p,partNumbers:[...p.partNumbers,{id:genId(),num:"",vendor:"",unitCost:""}]}));
  const updPN=(i,k,v)=>setF(p=>({...p,partNumbers:p.partNumbers.map((n,ii)=>ii===i?{...n,[k]:v}:n)}));
  const remPN=i=>setF(p=>({...p,partNumbers:p.partNumbers.filter((_,ii)=>ii!==i)}));
  const addFit=id=>{if(!id)return;setF(p=>p.fitsVehicleIds.includes(id)?p:{...p,fitsVehicleIds:[...p.fitsVehicleIds,id]});};
  const remFit=id=>setF(p=>({...p,fitsVehicleIds:p.fitsVehicleIds.filter(x=>x!==id)}));
  return(<Mo title={initial?"Edit Inventory Item":"Add Inventory Item"} onClose={onClose} onSave={()=>{if(!f.name.trim())return alert("Name required.");onSave(f);}} saveLabel={initial?"Save":"Add"} large>
    <Fg label="Part Name *" full><Fi value={f.name} onChange={e=>s("name",e.target.value)} placeholder="e.g. Oil Filter 15W-40"/></Fg>
    <Fr><Fg label="Qty on Hand"><Fi type="number" value={f.qty} onChange={e=>s("qty",e.target.value)}/></Fg><Fg label="Min Qty"><Fi type="number" value={f.minQty} onChange={e=>s("minQty",e.target.value)}/></Fg><Fg label="Storage Location"><Fi value={f.location} onChange={e=>s("location",e.target.value)} placeholder="Shop Shelf A"/></Fg></Fr>
    {initial&&(
      <label style={{display:"flex",alignItems:"center",gap:"8px",fontSize:"13px",cursor:"pointer"}}>
        <input type="checkbox" checked={f.notifyLowStock} onChange={e=>s("notifyLowStock",e.target.checked)} style={{accentColor:"var(--amber)",width:"15px",height:"15px"}}/>
        🔔 Notify me when Qty falls to or below Min Qty
      </label>
    )}
    <div><div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:"6px"}}><label className="form-lbl">Part Numbers / Vendors</label><button className="btn btn-ghost btn-xs" onClick={addPN}>+ Add</button></div>
    {f.partNumbers.length>0&&(
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 80px auto",gap:"5px",marginBottom:"3px"}}>
        <label className="form-lbl" style={{margin:0}}>Vendor</label>
        <label className="form-lbl" style={{margin:0}}>Vendor Part #</label>
        <label className="form-lbl" style={{margin:0}}>Cost</label>
        <span/>
      </div>
    )}
    {f.partNumbers.map((n,i)=>(<div key={n.id||i} style={{display:"grid",gridTemplateColumns:"1fr 1fr 80px auto",gap:"5px",marginBottom:"5px",alignItems:"center"}}><Fi placeholder="Vendor" value={n.vendor} onChange={e=>updPN(i,"vendor",e.target.value)}/><Fi placeholder="Vendor Part #" value={n.num} onChange={e=>updPN(i,"num",e.target.value)}/><Fi type="number" placeholder="Cost" value={n.unitCost} onChange={e=>updPN(i,"unitCost",e.target.value)}/><button className="btn btn-danger btn-xs" onClick={()=>remPN(i)}>✕</button></div>))}</div>
    <div>
      <label className="form-lbl">Fits Vehicles / Equipment</label>
      <div style={{fontSize:"11px",color:"var(--text-dim)",margin:"-2px 0 6px"}}>Same part, multiple machines — e.g. one air filter that fits both the R75 and the R62.</div>
      <Fs value="" onChange={e=>{addFit(e.target.value);}}>
        <option value="">+ Add a vehicle this part fits…</option>
        {[...vehicles].sort((a,b)=>a.name.localeCompare(b.name)).filter(v=>!f.fitsVehicleIds.includes(v.id)).map(v=><option key={v.id} value={v.id}>{v.name}</option>)}
      </Fs>
      {f.fitsVehicleIds.length>0&&(
        <div style={{display:"flex",flexWrap:"wrap",gap:"6px",marginTop:"8px"}}>
          {f.fitsVehicleIds.map(id=>{const v=vehicles.find(x=>x.id===id);return(<span key={id} style={{display:"inline-flex",alignItems:"center",gap:"5px",background:"rgba(217,119,6,.12)",border:"1px solid rgba(217,119,6,.3)",borderRadius:"12px",padding:"3px 8px 3px 10px",fontSize:"12px"}}>{v?.name||"Unknown"}<button type="button" onClick={()=>remFit(id)} style={{background:"none",border:"none",color:"var(--text-dim)",cursor:"pointer",fontSize:"13px",lineHeight:1,padding:0}}>✕</button></span>);})}
        </div>
      )}
    </div>
    <Fg label="Notes" full><textarea className="form-textarea" style={{minHeight:"55px"}} value={f.notes} onChange={e=>s("notes",e.target.value)}/></Fg>
  </Mo>);
}
