import { genId } from "../../../../core/helpers.js";
import { findInvItemByPairs, pStatus } from "../../utils.js";

// ── Order Parts View (TABLE layout matching standalone) ────────────
export function OrderView({D,filteredPO,poFilters,setPOF,poNew,setPoNew,quickAddPart,toggleOrdered,toggleReceived,deletePart,archiveReceived,consolidateDupes,selPoIds,setSelPoIds,setEdit,setModal,vehName,perms}){
  const canCost=perms?perms.canViewCosts:true;
  const needed=D.partsToOrder.filter(p=>!p.ordered&&!p.received).length;
  const ordered=D.partsToOrder.filter(p=>p.ordered&&!p.received).length;
  const received=D.partsToOrder.filter(p=>p.received).length;
  const allVendors=[...new Set(D.partsToOrder.map(p=>p.vendor).filter(Boolean))].sort();
  const allNums=[...new Set(D.partsToOrder.map(p=>p.num).filter(Boolean))].sort();
  const usedVehs=D.vehicles.filter(v=>D.partsToOrder.some(p=>p.vehicleId===v.id)).sort((a,b)=>a.name.localeCompare(b.name));
  const invItems=[...(D.partsInventory||[])].sort((a,b)=>a.name.localeCompare(b.name));
  const invName=id=>D.partsInventory.find(i=>i.id===id)?.name||"";
  const f=(k,v)=>setPOF(p=>({...p,[k]:v}));
  const pn=(k,v)=>setPoNew(p=>({...p,[k]:v}));
  // Typing a vendor/part# that's already linked to something (e.g. this
  // Napa # is known to equal an O'Reilly #) recognizes it immediately and
  // fills in "Your Part #" so it's obvious before saving — no need to
  // remember or retype a name to find the existing link.
  const pnVendorNum=(k,v)=>setPoNew(p=>{
    const next={...p,[k]:v};
    if(!p.itemName.trim()){
      const match=findInvItemByPairs([{vendor:next.vendor,num:next.num}],D.partsInventory);
      if(match){next.itemName=match.name;if(!next.desc.trim())next.desc=match.name;}
    }
    return next;
  });
  // Purely a display suggestion (e.g. offering the "Saved Vendor #s"
  // quick-pick) — matching text here never links anything on its own.
  // Only a shared vendor + vendor-part# links automatically; the checkbox
  // below is the only way a typed name causes a link/create.
  const selectedInvItem=D.partsInventory.find(i=>(i.name||"").trim().toLowerCase()===poNew.itemName.trim().toLowerCase());
  const addPoExtra=()=>setPoNew(p=>({...p,extraPartNumbers:[...(p.extraPartNumbers||[]),{id:genId(),vendor:"",num:"",unitCost:""}]}));
  const updPoExtra=(i,k,v)=>setPoNew(p=>({...p,extraPartNumbers:p.extraPartNumbers.map((n,ii)=>ii===i?{...n,[k]:v}:n)}));
  const remPoExtra=i=>setPoNew(p=>({...p,extraPartNumbers:p.extraPartNumbers.filter((_,ii)=>ii!==i)}));

  const allSelected=filteredPO.length>0&&filteredPO.every(p=>selPoIds.has(p.id));
  const toggleAll=()=>{if(allSelected){const n=new Set(selPoIds);filteredPO.forEach(p=>n.delete(p.id));setSelPoIds(n);}else{const n=new Set(selPoIds);filteredPO.forEach(p=>n.add(p.id));setSelPoIds(n);}};

  return(<div>
    {/* Header */}
    <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:"12px",flexWrap:"wrap",gap:"8px"}}>
      <div><div className="overview-title">Order Parts</div><div className="overview-sub">{needed} needed · {ordered} on order · {received} received</div></div>
      <div style={{display:"flex",gap:"6px",flexWrap:"wrap",alignItems:"center"}}>
        {selPoIds.size>0&&<><span style={{fontSize:"13px",color:"var(--text-dim)"}}>{selPoIds.size} selected</span><button className="btn btn-ghost btn-sm" onClick={()=>setSelPoIds(new Set())}>Clear</button><button className="btn btn-ghost btn-sm" style={{color:"#2563eb",borderColor:"rgba(37,99,235,.3)"}} onClick={()=>{setEdit([...selPoIds]);setModal("addToService");}}>→ Add to Service</button></>}
        <button className="btn btn-ghost btn-sm" onClick={toggleAll}>Select All</button>
        <button className="btn btn-ghost btn-sm" onClick={consolidateDupes}>Consolidate Dupes</button>
        <button className="btn btn-ghost btn-sm" onClick={archiveReceived}>Archive Received</button>
        <button className="btn btn-primary btn-sm" onClick={()=>{setEdit(null);setModal("part");}}>+ Add Part</button>
      </div>
    </div>

    {/* Summary stats */}
    <div className="po-summary">
      <div className="po-stat needed"><div className="po-stat-val">{needed}</div><div className="po-stat-lbl">Needed</div></div>
      <div className="po-stat ordered"><div className="po-stat-val">{ordered}</div><div className="po-stat-lbl">On Order</div></div>
      <div className="po-stat received"><div className="po-stat-val">{received}</div><div className="po-stat-lbl">Received</div></div>
    </div>

    {/* Quick-add bar */}
    <div className="po-add-bar">
      <div className="form-group" style={{flex:2,minWidth:"140px"}}>
        <label className="form-lbl">Your Part # <span style={{fontWeight:400,color:"var(--text-dim)"}}>(optional)</span></label>
        <input className="form-input" style={{padding:"6px 8px"}} list="inv-item-list-po" placeholder="Leave blank for a one-off order…" value={poNew.itemName} onChange={e=>{const val=e.target.value;pn("itemName",val);const item=D.partsInventory.find(i=>(i.name||"").trim().toLowerCase()===val.trim().toLowerCase());if(item&&!poNew.desc.trim())pn("desc",item.name);}}/>
        <datalist id="inv-item-list-po">{invItems.map(i=><option key={i.id} value={i.name}/>)}</datalist>
        {poNew.itemName.trim()&&(
          <label style={{display:"flex",alignItems:"center",gap:"6px",fontSize:"11px",color:"var(--text-dim)",marginTop:"4px",cursor:"pointer"}}>
            <input type="checkbox" checked={poNew.createIfNew} onChange={e=>pn("createIfNew",e.target.checked)} style={{accentColor:"var(--amber)",width:"13px",height:"13px"}}/>
            {selectedInvItem?<>🔗 Also link to existing "{poNew.itemName.trim()}" catalog item</>:<>📦 Also save "{poNew.itemName.trim()}" as a new stocked item</>}
          </label>
        )}
      </div>
      {selectedInvItem&&(selectedInvItem.partNumbers||[]).length>0&&(
        <div className="form-group" style={{flex:1,minWidth:"140px"}}><label className="form-lbl">Saved Vendor #s</label><select className="form-select" style={{padding:"6px 8px"}} value="" onChange={e=>{const x=selectedInvItem.partNumbers.find(n=>n.id===e.target.value);if(x){pn("vendor",x.vendor||"");pn("num",x.num||"");}}}><option value="">Pick saved #…</option>{selectedInvItem.partNumbers.map(x=><option key={x.id} value={x.id}>{x.vendor?`${x.vendor} — `:""}{x.num}</option>)}</select></div>
      )}
      <div className="form-group" style={{flex:3,minWidth:"140px"}}><label className="form-lbl">Description</label><input className="form-input" style={{padding:"6px 8px"}} placeholder="Part description..." value={poNew.desc} onChange={e=>pn("desc",e.target.value)} onKeyDown={e=>e.key==="Enter"&&quickAddPart()}/></div>
      <div className="form-group" style={{flex:1,minWidth:"90px"}}><label className="form-lbl">Vendor</label><input className="form-input" style={{padding:"6px 8px"}} list="vendor-list-po" placeholder="Vendor" value={poNew.vendor} onChange={e=>pnVendorNum("vendor",e.target.value)}/><datalist id="vendor-list-po">{[...D.vendors].sort((a,b)=>a.name.localeCompare(b.name)).map(v=><option key={v.id} value={v.name}/>)}</datalist></div>
      <div className="form-group" style={{flex:1,minWidth:"90px"}}><label className="form-lbl">Vendor Part #</label><input className="form-input" style={{padding:"6px 8px"}} placeholder="Vendor Part #" value={poNew.num} onChange={e=>pnVendorNum("num",e.target.value)}/></div>
      <div className="form-group" style={{minWidth:"55px"}}><label className="form-lbl">Qty</label><input type="number" className="form-input" style={{padding:"6px 8px"}} min="1" value={poNew.qty} onChange={e=>pn("qty",e.target.value)}/></div>
      <div className="form-group" style={{flex:1,minWidth:"100px"}}><label className="form-lbl">Vehicle</label><select className="form-select" style={{padding:"6px 8px"}} value={poNew.vehicleId} onChange={e=>pn("vehicleId",e.target.value)}><option value="">For Stock</option><option value="__stock__">📦 For Stock</option>{[...D.vehicles].sort((a,b)=>a.name.localeCompare(b.name)).map(v=><option key={v.id} value={v.id}>{v.name}</option>)}</select></div>
      <button className="btn btn-primary" style={{alignSelf:"flex-end",padding:"6px 14px"}} onClick={quickAddPart}>+ Add</button>
    </div>
    {poNew.itemName.trim()&&(
      <div style={{marginTop:"-6px",marginBottom:"12px"}}>
        {poNew.extraPartNumbers.map((n,i)=>(<div key={n.id||i} style={{display:"flex",gap:"6px",marginBottom:"5px",flexWrap:"wrap"}}>
          <input className="form-input" style={{flex:1,minWidth:"110px",padding:"6px 8px"}} list="vendor-list-po" placeholder="Additional vendor" value={n.vendor} onChange={e=>updPoExtra(i,"vendor",e.target.value)}/>
          <input className="form-input" style={{flex:1,minWidth:"110px",padding:"6px 8px"}} placeholder="Additional vendor part #" value={n.num} onChange={e=>updPoExtra(i,"num",e.target.value)}/>
          <button className="btn btn-danger btn-xs" onClick={()=>remPoExtra(i)}>✕</button>
        </div>))}
        <button className="btn btn-ghost btn-xs" onClick={addPoExtra}>+ Add another vendor / part # (ties them together)</button>
      </div>
    )}

    {/* Filters */}
    <div className="po-filters">
      <div className="form-group" style={{flex:2,minWidth:"140px"}}><label className="form-lbl">Keyword</label><input className="form-input" style={{padding:"5px 8px"}} placeholder="Search parts..." value={poFilters.q} onChange={e=>f("q",e.target.value)}/></div>
      <div className="form-group" style={{flex:1,minWidth:"110px"}}><label className="form-lbl">Your Part #</label><select className="form-select" style={{padding:"5px 8px"}} value={poFilters.invPartId} onChange={e=>f("invPartId",e.target.value)}><option value="">All Items</option>{invItems.map(i=><option key={i.id} value={i.id}>{i.name}</option>)}</select></div>
      <div className="form-group" style={{flex:1,minWidth:"100px"}}><label className="form-lbl">Vendor</label><select className="form-select" style={{padding:"5px 8px"}} value={poFilters.vendor} onChange={e=>f("vendor",e.target.value)}><option value="">All Vendors</option>{allVendors.map(v=><option key={v}>{v}</option>)}</select></div>
      <div className="form-group" style={{flex:1,minWidth:"100px"}}><label className="form-lbl">Vendor Part #</label><select className="form-select" style={{padding:"5px 8px"}} value={poFilters.num} onChange={e=>f("num",e.target.value)}><option value="">All Vendor Part #s</option>{allNums.map(n=><option key={n}>{n}</option>)}</select></div>
      <div className="form-group" style={{flex:1,minWidth:"110px"}}><label className="form-lbl">Vehicle</label><select className="form-select" style={{padding:"5px 8px"}} value={poFilters.vehicle} onChange={e=>f("vehicle",e.target.value)}><option value="">All Vehicles</option>{usedVehs.map(v=><option key={v.id} value={v.id}>{v.name}</option>)}</select></div>
      <div className="form-group" style={{flex:1,minWidth:"100px"}}><label className="form-lbl">Status</label><select className="form-select" style={{padding:"5px 8px"}} value={poFilters.status} onChange={e=>f("status",e.target.value)}><option value="">All Status</option><option value="needed">Needed</option><option value="ordered">Ordered</option><option value="received">Received</option></select></div>
      {(poFilters.q||poFilters.vendor||poFilters.num||poFilters.invPartId||poFilters.vehicle||poFilters.status)&&<button className="btn btn-ghost btn-sm" style={{alignSelf:"flex-end"}} onClick={()=>setPOF({q:"",vendor:"",num:"",vehicle:"",status:"",invPartId:""})}>✕ Clear</button>}
    </div>

    {filteredPO.length===0&&<div className="empty"><div className="empty-icon">🔩</div><div className="empty-title">No Parts</div></div>}

    {/* Table */}
    {filteredPO.length>0&&(
      <div className="po-table-wrap">
        <table className="po-table">
          <thead><tr>
            <th style={{width:24}}></th>
            <th style={{width:32}}><input type="checkbox" checked={allSelected} onChange={toggleAll} style={{accentColor:"var(--amber)",cursor:"pointer"}}/></th>
            <th>Your Part #</th><th>Description</th><th>Vendor</th><th>Vendor Part #</th><th>Qty</th>{canCost&&<th>Unit Cost</th>}<th>Vehicle</th><th>Status</th><th></th>
          </tr></thead>
          <tbody>{filteredPO.map(p=>{
            const status=pStatus(p);
            const vn=p.vehicleId==="__stock__"?"📦 For Stock":vehName(p.vehicleId);
            const linkedItem=p.invPartId?D.partsInventory.find(i=>i.id===p.invPartId):null;
            return(<tr key={p.id} className={`po-row-${status}`}>
              <td><span className={`po-status-dot ${status}`}/></td>
              <td><input type="checkbox" checked={selPoIds.has(p.id)} onChange={()=>setSelPoIds(s=>{const n=new Set(s);s.has(p.id)?n.delete(p.id):n.add(p.id);return n;})} style={{accentColor:"var(--amber)",cursor:"pointer",width:"15px",height:"15px"}}/></td>
              <td className="po-partnum">{linkedItem?linkedItem.name:"—"}</td>
              <td style={{fontWeight:600}}>{p.desc||""}</td>
              <td>{p.vendor||""}</td>
              <td className="po-partnum">
                {p.num||""}
                {linkedItem&&(linkedItem.partNumbers||[]).length>0&&(
                  <div style={{fontSize:"10px",color:"var(--text-dim)",fontFamily:"'Barlow',sans-serif",marginTop:"2px",fontWeight:400}}>
                    {linkedItem.partNumbers.map((n,i)=>(<span key={n.id||i}>{i>0&&" · "}{n.vendor&&<span style={{fontWeight:600}}>{n.vendor}: </span>}{n.num}</span>))}
                  </div>
                )}
              </td>
              <td>{p.qty||"1"}</td>
              {canCost&&<td>{p.unitCost?`$${Number(p.unitCost).toFixed(2)}`:""}</td>}
              <td style={{fontSize:"12px"}}>{vn}</td>
              <td>
                <div style={{display:"flex",gap:"5px",alignItems:"center",whiteSpace:"nowrap"}}>
                  <input type="checkbox" checked={p.ordered||p.received} disabled={p.received} onChange={()=>toggleOrdered(p.id)} style={{accentColor:"var(--amber)",cursor:"pointer"}}/><span style={{fontSize:"11px"}}>Ord</span>
                  <input type="checkbox" checked={p.received} onChange={()=>toggleReceived(p.id)} style={{accentColor:"var(--green)",cursor:"pointer"}}/><span style={{fontSize:"11px"}}>Recv</span>
                </div>
              </td>
              <td><div style={{display:"flex",gap:"4px",flexWrap:"nowrap"}}>
                <button className="btn btn-ghost btn-xs" style={{color:"#2563eb",borderColor:"rgba(37,99,235,.3)"}} title="Search price online" onClick={()=>{const q=encodeURIComponent([p.num,p.desc].filter(Boolean).join(' ')+'  price');window.open(`https://www.google.com/search?q=${q}`,'_blank');}} >💲</button>
                <button className="btn btn-ghost btn-xs" onClick={()=>{setEdit(p);setModal("part");}}>Edit</button>
                <button className="btn btn-danger btn-xs" onClick={()=>deletePart(p.id)}>✕</button>
              </div></td>
            </tr>);
          })}</tbody>
        </table>
      </div>
    )}
  </div>);
}
