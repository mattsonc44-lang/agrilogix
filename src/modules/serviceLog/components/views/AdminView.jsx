// ── Admin ──────────────────────────────────────────────────────────
export function AdminView({D,toggleFeature}){
  const feats=[["invoicing","Invoicing","Show the Invoices tab for creating customer invoices."],["partsInventory","Parts Inventory","Show the Parts tab for tracking on-hand stock."],["orderParts","Order Parts","Show the Order Parts tab for tracking parts to order."]];
  return(<div>
    <div className="overview-title" style={{marginBottom:"16px"}}>⚙ Admin</div>
    <div className="admin-sec">
      <div className="admin-sec-hdr"><div className="admin-sec-title">Features</div></div>
      <div className="admin-sec-body">
        {feats.map(([key,label,hint])=>(
          <div key={key} className="toggle-row">
            <div><div className="toggle-name">{label}</div><div className="toggle-hint">{hint}</div></div>
            <button className={`toggle-sw ${D.settings.features?.[key]!==false?"on":""}`} onClick={()=>toggleFeature(key)}><div className="toggle-knob"/></button>
          </div>
        ))}
      </div>
    </div>
    <div className="admin-sec">
      <div className="admin-sec-hdr"><div className="admin-sec-title">Stats</div></div>
      <div className="admin-sec-body" style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:"8px"}}>
        {[["Customers",D.customers.length],["Equipment",D.vehicles.length],["Records",D.records.length],["Invoices",D.invoices.length],["Parts to Order",D.partsToOrder.length],["Parts Inventory",D.partsInventory.length]].map(([l,v])=>(
          <div key={l} style={{textAlign:"center",padding:"10px",background:"var(--bg)",borderRadius:"4px",border:"1px solid var(--border)"}}>
            <div style={{fontFamily:"'Rajdhani',sans-serif",fontSize:"20px",fontWeight:700,color:"var(--amber)"}}>{v}</div>
            <div style={{fontFamily:"'Share Tech Mono',monospace",fontSize:"10px",color:"var(--text-dim)",textTransform:"uppercase",letterSpacing:"1px"}}>{l}</div>
          </div>
        ))}
      </div>
    </div>
  </div>);
}
