// ── Invoices View ──────────────────────────────────────────────────
export function InvoicesView({D,updateInvStatus,deleteInvoice,custName}){
  const invs=[...D.invoices].sort((a,b)=>String(b.date||"").localeCompare(String(a.date||"")));
  return(<div>
    <div className="overview-title">Invoices</div><div className="overview-sub">{invs.length} invoice{invs.length!==1?"s":""}</div>
    {invs.length===0&&<div className="empty"><div className="empty-icon">🧾</div><div className="empty-title">No Invoices Yet</div><div style={{fontSize:"13px"}}>Select service records in the Fleet tab and click Create Invoice.</div></div>}
    <div className="inv-list">{invs.map(inv=>{const cust=D.customers.find(c=>c.id===inv.custId);const recTotal=D.records.filter(r=>inv.records.includes(r.id)).reduce((s,r)=>s+(parseFloat(r.cost)||0),0);const total=recTotal+(parseFloat(inv.laborCost)||0);return(<div key={inv.id} className="inv-card">
      <div style={{display:"flex",alignItems:"flex-start",justifyContent:"space-between",gap:"12px",flexWrap:"wrap"}}>
        <div><div style={{display:"flex",gap:"8px",alignItems:"center",marginBottom:"3px"}}><span className="inv-num">{inv.num}</span><span className={`inv-status-badge ${inv.status||"draft"}`}>{inv.status||"draft"}</span></div><div className="inv-customer">{cust?.name||"Unknown"}</div><div style={{fontSize:"12px",color:"var(--text-dim)",marginTop:"2px"}}>{inv.date} · {inv.records.length} record{inv.records.length!==1?"s":""}</div></div>
        <div style={{textAlign:"right"}}>
          <div style={{fontFamily:"'Share Tech Mono',monospace",fontSize:"18px",fontWeight:700,color:"var(--text-bright)",marginBottom:"6px"}}>${total.toLocaleString(undefined,{minimumFractionDigits:2})}</div>
          <div style={{display:"flex",gap:"5px",flexWrap:"wrap",justifyContent:"flex-end"}}>
            {["draft","sent","paid"].map(s=>(<button key={s} className={`btn btn-sm ${inv.status===s?"btn-primary":"btn-ghost"}`} onClick={()=>updateInvStatus(inv.id,s)}>{s.charAt(0).toUpperCase()+s.slice(1)}</button>))}
            <button className="btn btn-danger btn-sm" onClick={()=>deleteInvoice(inv.id)}>✕</button>
          </div>
        </div>
      </div>
    </div>);})}
  </div></div>);
}
