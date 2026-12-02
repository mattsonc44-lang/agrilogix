// ── Parts Inventory ────────────────────────────────────────────────
export function PartsView({D,invFilters,setInvF,deleteInvItem,setEdit,setModal,invQtyAdj,perms,lowStockAlerts=[],selInvIds=new Set(),setSelInvIds=()=>{}}){
  const canCost=perms?perms.canViewCosts:true;
  const inv=D.partsInventory||[];
  const filtered=inv.filter(p=>{if(invFilters.q&&!(p.name+(p.notes||"")+(p.partNumbers||[]).map(n=>n.num+(n.vendor||"")).join("")).toLowerCase().includes(invFilters.q.toLowerCase()))return false;if(invFilters.location&&(p.location||"").toLowerCase()!==invFilters.location.toLowerCase())return false;return true;}).sort((a,b)=>a.name.localeCompare(b.name));
  const lowStock=inv.filter(p=>p.qty!==""&&p.minQty!==""&&Number(p.qty)<=Number(p.minQty));
  return(<div>
    <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"8px"}}>
      <div>
        <div className="overview-title">Parts Inventory</div>
        <div className="overview-sub">{inv.length} item{inv.length!==1?"s":""}{lowStock.length>0&&<span style={{color:"var(--red)",fontWeight:600}}> · {lowStock.length} low stock</span>}</div>
      </div>
      {selInvIds.size>0&&(
        <div style={{display:"flex",gap:"6px",alignItems:"center"}}>
          <span style={{fontSize:"13px",color:"var(--text-dim)"}}>{selInvIds.size} selected</span>
          <button className="btn btn-ghost btn-sm" onClick={()=>setSelInvIds(new Set())}>Clear</button>
          {selInvIds.size>=2&&<button className="btn btn-primary btn-sm" onClick={()=>{setEdit([...selInvIds]);setModal("mergeInv");}}>⇄ Merge Selected</button>}
        </div>
      )}
    </div>
    {lowStockAlerts.length>0&&(
      <div style={{background:"rgba(220,38,38,.08)",border:"1px solid rgba(220,38,38,.25)",borderRadius:"6px",padding:"10px 14px",marginBottom:"12px"}}>
        <div style={{fontFamily:"'Rajdhani',sans-serif",fontWeight:700,fontSize:"14px",color:"var(--red)",marginBottom:"2px"}}>🔔 {lowStockAlerts.length} item{lowStockAlerts.length!==1?"s":""} below your alert level</div>
        <div style={{fontSize:"12px",color:"var(--text-dim)"}}>{lowStockAlerts.map(p=>p.name).join(" · ")}</div>
      </div>
    )}
    <div style={{display:"flex",gap:"8px",marginBottom:"12px",flexWrap:"wrap"}}>
      <input className="form-input" style={{flex:2,minWidth:"140px",padding:"6px 8px"}} placeholder="Search items, part #, vendor…" value={invFilters.q} onChange={e=>setInvF(f=>({...f,q:e.target.value}))}/>
      <select className="form-select" style={{flex:1,minWidth:"110px",padding:"6px 8px"}} value={invFilters.location} onChange={e=>setInvF(f=>({...f,location:e.target.value}))}><option value="">All Locations</option>{[...new Set(inv.map(p=>p.location).filter(Boolean))].sort().map(l=><option key={l}>{l}</option>)}</select>
      {(invFilters.q||invFilters.location)&&<button className="btn btn-ghost btn-sm" onClick={()=>setInvF({q:"",location:""})}>Clear</button>}
    </div>
    {filtered.length===0&&<div className="empty"><div className="empty-icon">📦</div><div className="empty-title">No Items</div></div>}
    {filtered.map(p=>{const isLow=p.qty!==""&&p.minQty!==""&&Number(p.qty)<=Number(p.minQty);return(<div key={p.id} className="inv-row">
      <div style={{display:"flex",alignItems:"flex-start",justifyContent:"space-between",gap:"10px"}}>
        <input type="checkbox" checked={selInvIds.has(p.id)} onChange={()=>setSelInvIds(s=>{const n=new Set(s);s.has(p.id)?n.delete(p.id):n.add(p.id);return n;})} style={{accentColor:"var(--amber)",cursor:"pointer",width:"15px",height:"15px",marginTop:"3px"}}/>
        <div style={{flex:1}}>
          <div className="inv-name">{p.name}{isLow&&<span className="inv-low" style={{marginLeft:"8px"}}>⚠ Low</span>}{p.notifyLowStock&&<span title="Notifies when low" style={{marginLeft:"6px",fontSize:"12px"}}>🔔</span>}</div>
          <div className="inv-meta">{p.qty!==""&&<span style={{display:"flex",alignItems:"center",gap:"4px"}}>Qty: <button className="btn btn-ghost btn-xs" style={{padding:"1px 6px",lineHeight:1,fontSize:"14px"}} onClick={()=>invQtyAdj(p.id,-1)}>−</button><strong>{p.qty}</strong><button className="btn btn-ghost btn-xs" style={{padding:"1px 6px",lineHeight:1,fontSize:"14px"}} onClick={()=>invQtyAdj(p.id,1)}>+</button></span>}{p.minQty!==""&&<span>Min: {p.minQty}</span>}{p.location&&<span>📍 {p.location}</span>}</div>
          {(p.partNumbers||[]).map((n,i)=><div key={i} style={{fontSize:"11px",color:"var(--text-dim)",marginTop:"2px"}}>{n.vendor&&<span style={{fontWeight:600}}>{n.vendor}: </span>}<span style={{fontFamily:"'Share Tech Mono',monospace",color:"var(--amber-dim)"}}>{n.num}</span>{canCost&&n.unitCost&&` · $${n.unitCost}`}</div>)}
          {(p.fitsVehicleIds||[]).length>0&&<div style={{fontSize:"11px",color:"var(--text-dim)",marginTop:"4px"}}>🚜 Fits: {p.fitsVehicleIds.map(id=>D.vehicles.find(v=>v.id===id)?.name).filter(Boolean).join(", ")}</div>}
          {p.notes&&<div style={{fontSize:"12px",color:"var(--text-dim)",fontStyle:"italic",marginTop:"4px"}}>{p.notes}</div>}
        </div>
        <div style={{display:"flex",gap:"5px"}}>
          <button className="btn btn-ghost btn-sm" onClick={()=>{setEdit(p);setModal("invItem");}}>Edit</button>
          <button className="btn btn-danger btn-sm" onClick={()=>deleteInvItem(p.id)}>✕</button>
        </div>
      </div>
    </div>);})}
  </div>);
}
