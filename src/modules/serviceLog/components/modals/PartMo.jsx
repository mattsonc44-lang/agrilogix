import { useState } from "react";
import { genId } from "../../../../core/helpers.js";
import { Fg, Fi, Fr, Fs, Mo } from "../ui.jsx";
import { findInvItemByPairs } from "../../utils.js";

export function PartMo({initial,vehicles,vendors,partsInventory,onSave,onClose}){
  const inv=partsInventory||[];
  const linkedItem=initial?.invPartId?inv.find(i=>i.id===initial.invPartId):null;
  const[f,setF]=useState({itemName:linkedItem?.name||"",desc:initial?.desc||"",num:initial?.num||"",vendor:initial?.vendor||"",qty:initial?.qty||"1",unitCost:initial?.unitCost||"",vehicleId:initial?.vehicleId||"",notes:initial?.notes||"",extraPartNumbers:[],createIfNew:false});
  const s=(k,v)=>setF(p=>({...p,[k]:v}));
  const invItems=[...inv].sort((a,b)=>a.name.localeCompare(b.name));
  // Purely a display suggestion (e.g. offering the "Saved Vendor #s"
  // quick-pick) — matching text here never links anything on its own.
  // Only a shared vendor + vendor-part# links automatically; the checkbox
  // below is the only way a typed name causes a link/create.
  const selectedItem=inv.find(i=>(i.name||"").trim().toLowerCase()===f.itemName.trim().toLowerCase());
  const addExtra=()=>setF(p=>({...p,extraPartNumbers:[...p.extraPartNumbers,{id:genId(),vendor:"",num:"",unitCost:""}]}));
  const updExtra=(i,k,v)=>setF(p=>({...p,extraPartNumbers:p.extraPartNumbers.map((n,ii)=>ii===i?{...n,[k]:v}:n)}));
  const remExtra=i=>setF(p=>({...p,extraPartNumbers:p.extraPartNumbers.filter((_,ii)=>ii!==i)}));
  // Typing a vendor/part# that's already linked to something recognizes it
  // immediately and fills in "Your Part #" — no need to remember or retype
  // a name to find the existing link.
  const sVendorNum=(k,v)=>setF(p=>{
    const next={...p,[k]:v};
    if(!p.itemName.trim()){
      const match=findInvItemByPairs([{vendor:next.vendor,num:next.num}],inv);
      if(match){next.itemName=match.name;if(!next.desc.trim())next.desc=match.name;}
    }
    return next;
  });
  return(<Mo title={initial?"Edit Part":"Add Part to Order"} onClose={onClose} onSave={()=>{if(!f.desc.trim())return alert("Description required.");onSave(f);}} saveLabel={initial?"Save":"Add Part"}>
    <Fg label="Your Part # (optional)" full>
      <Fi list="inv-item-list-partmo" value={f.itemName} onChange={e=>{const val=e.target.value;s("itemName",val);const item=inv.find(i=>(i.name||"").trim().toLowerCase()===val.trim().toLowerCase());if(item&&!f.desc.trim())s("desc",item.name);}} placeholder="Leave blank for a one-off order…"/>
      <datalist id="inv-item-list-partmo">{invItems.map(i=><option key={i.id} value={i.name}/>)}</datalist>
      {f.itemName.trim()&&(
        <label style={{display:"flex",alignItems:"center",gap:"6px",fontSize:"11px",color:"var(--text-dim)",marginTop:"5px",cursor:"pointer"}}>
          <input type="checkbox" checked={f.createIfNew} onChange={e=>s("createIfNew",e.target.checked)} style={{accentColor:"var(--amber)",width:"13px",height:"13px"}}/>
          {selectedItem?<>🔗 Also link to existing "{f.itemName.trim()}" catalog item</>:<>📦 Also save "{f.itemName.trim()}" as a new stocked item</>}
        </label>
      )}
    </Fg>
    {selectedItem&&(selectedItem.partNumbers||[]).length>0&&(
      <Fg label="Saved Vendor #s" full><Fs value="" onChange={e=>{const x=selectedItem.partNumbers.find(n=>n.id===e.target.value);if(x){s("vendor",x.vendor||"");s("num",x.num||"");}}}><option value="">Pick saved #…</option>{selectedItem.partNumbers.map(x=><option key={x.id} value={x.id}>{x.vendor?`${x.vendor} — `:""}{x.num}</option>)}</Fs></Fg>
    )}
    <Fg label="Description *" full><Fi value={f.desc} onChange={e=>s("desc",e.target.value)} placeholder="e.g. Oil Filter, Air Filter…"/></Fg>
    <Fr><Fg label="Vendor"><Fi list="vend-list-po" value={f.vendor} onChange={e=>sVendorNum("vendor",e.target.value)}/><datalist id="vend-list-po">{[...vendors].sort((a,b)=>a.name.localeCompare(b.name)).map(v=><option key={v.id} value={v.name}/>)}</datalist></Fg><Fg label="Vendor Part #"><Fi value={f.num} onChange={e=>sVendorNum("num",e.target.value)}/></Fg><Fg label="Quantity"><Fi type="number" min="1" value={f.qty} onChange={e=>s("qty",e.target.value)}/></Fg><Fg label="Unit Cost ($)"><Fi type="number" step="0.01" value={f.unitCost} onChange={e=>s("unitCost",e.target.value)}/></Fg></Fr>
    {f.itemName.trim()&&(
      <div>
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:"6px"}}><label className="form-lbl">Other Vendors for This Part</label><button className="btn btn-ghost btn-xs" onClick={addExtra}>+ Add</button></div>
        <div style={{fontSize:"11px",color:"var(--text-dim)",margin:"-2px 0 6px"}}>Log more vendor/part # combos for "{f.itemName}" — e.g. Napa vs. Carquest for the same part — so searching either one finds it.</div>
        {f.extraPartNumbers.map((n,i)=>(<div key={n.id||i} style={{display:"grid",gridTemplateColumns:"1fr 1fr 80px auto",gap:"5px",marginBottom:"5px",alignItems:"center"}}><Fi list="vend-list-po" placeholder="Vendor" value={n.vendor} onChange={e=>updExtra(i,"vendor",e.target.value)}/><Fi placeholder="Vendor Part #" value={n.num} onChange={e=>updExtra(i,"num",e.target.value)}/><Fi type="number" placeholder="Cost" value={n.unitCost} onChange={e=>updExtra(i,"unitCost",e.target.value)}/><button className="btn btn-danger btn-xs" onClick={()=>remExtra(i)}>✕</button></div>))}
      </div>
    )}
    <Fg label="For Vehicle" full><Fs value={f.vehicleId} onChange={e=>s("vehicleId",e.target.value)}><option value="">— For Stock —</option><option value="__stock__">📦 For Stock</option>{[...vehicles].sort((a,b)=>a.name.localeCompare(b.name)).map(v=><option key={v.id} value={v.id}>{v.name}</option>)}</Fs></Fg>
    <Fg label="Notes" full><textarea className="form-textarea" style={{minHeight:"55px"}} value={f.notes} onChange={e=>s("notes",e.target.value)}/></Fg>
  </Mo>);
}
