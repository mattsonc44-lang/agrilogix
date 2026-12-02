// ── Order History ──────────────────────────────────────────────────
export function HistoryView({D,vehName,perms}){
  const canCost=perms?perms.canViewCosts:true;
  const hist=[...D.orderHistory].sort((a,b)=>(b.receivedDate||"").localeCompare(a.receivedDate||""));
  return(<div>
    <div className="overview-title">Order History</div><div className="overview-sub">{hist.length} received item{hist.length!==1?"s":""}</div>
    {hist.length===0&&<div className="empty"><div className="empty-icon">✅</div><div className="empty-title">No Order History</div></div>}
    {hist.map(h=>(
      <div key={h.id} className="hist-row">
        <div><div style={{fontWeight:600,fontSize:"14px"}}>{h.desc||h.num||"Part"}</div><div style={{fontSize:"12px",color:"var(--text-dim)"}}>{[h.vendor,h.num?"#"+h.num:""].filter(Boolean).join(" · ")}{h.qty?` · Qty: ${h.qty}`:""}</div>{h.vehicleId&&<div style={{fontSize:"12px",color:"var(--text-dim)"}}>For: {vehName(h.vehicleId)}</div>}</div>
        <div style={{textAlign:"right"}}>{canCost&&h.unitCost&&<div style={{fontFamily:"'Share Tech Mono',monospace",fontWeight:700,color:"var(--green)",fontSize:"13px"}}>${(parseFloat(h.unitCost)*(parseFloat(h.qty)||1)).toLocaleString()}</div>}<div style={{fontSize:"12px",color:"var(--text-dim)"}}>{h.receivedDate}</div></div>
      </div>
    ))}
  </div>);
}
