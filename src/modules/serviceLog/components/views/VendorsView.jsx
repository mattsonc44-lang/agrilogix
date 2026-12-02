// ── Vendors ────────────────────────────────────────────────────────
export function VendorsView({D,deleteVendor,setEdit,setModal}){
  return(<div>
    <div className="overview-title">Vendors</div><div className="overview-sub">{D.vendors.length} vendor{D.vendors.length!==1?"s":""}</div>
    {D.vendors.length===0&&<div className="empty"><div className="empty-icon">🏪</div><div className="empty-title">No Vendors Yet</div></div>}
    {D.vendors.map(v=>(
      <div key={v.id} className="vendor-card">
        <div style={{display:"flex",alignItems:"flex-start",justifyContent:"space-between",flexWrap:"wrap",gap:"8px"}}>
          <div>
            <div style={{fontFamily:"'Rajdhani',sans-serif",fontSize:"17px",fontWeight:700,color:"var(--text-bright)"}}>{v.name}</div>
            {v.contact&&<div style={{fontSize:"13px",color:"var(--text-dim)"}}>👤 {v.contact}</div>}
            {v.phone&&<div style={{fontSize:"13px"}}><a href={`tel:${v.phone}`} style={{color:"var(--amber-dim)",textDecoration:"none"}}>📞 {v.phone}</a></div>}
            {v.email&&<div style={{fontSize:"13px"}}><a href={`mailto:${v.email}`} style={{color:"var(--amber-dim)",textDecoration:"none"}}>✉️ {v.email}</a></div>}
            {v.notes&&<div style={{fontSize:"12px",color:"var(--text-dim)",fontStyle:"italic",marginTop:"5px"}}>{v.notes}</div>}
          </div>
          <div style={{display:"flex",gap:"6px"}}>
            <button className="btn btn-ghost btn-sm" onClick={()=>{setEdit(v);setModal("vendor");}}>Edit</button>
            <button className="btn btn-danger btn-sm" onClick={()=>deleteVendor(v.id)}>Delete</button>
          </div>
        </div>
        {D.partsToOrder.filter(p=>p.vendor===v.name&&!p.received).length>0&&(
          <div style={{marginTop:"8px",fontSize:"12px",fontFamily:"'Share Tech Mono',monospace",color:"var(--amber-dim)"}}>{D.partsToOrder.filter(p=>p.vendor===v.name&&!p.received).length} parts pending</div>
        )}
      </div>
    ))}
  </div>);
}
