// ── Price Search Modal ────────────────────────────────────────────
function PriceSearchMo({part,partsInventory,orderHistory,onApply,onClose}){
  const q=((part?.desc||"")+" "+(part?.num||"")).toLowerCase().trim();
  // Search inventory part numbers
  const invMatches=[];
  (partsInventory||[]).forEach(inv=>{
    (inv.partNumbers||[]).forEach(pn=>{
      if(!pn.unitCost) return;
      const match=(pn.num&&(part?.num||"").toLowerCase()&&pn.num.toLowerCase().includes((part?.num||"").toLowerCase()))||(inv.name&&q&&inv.name.toLowerCase().includes(q.split(" ")[0]));
      if(match) invMatches.push({source:"Inventory",name:inv.name,num:pn.num,vendor:pn.vendor,cost:pn.unitCost});
    });
  });
  // Search order history
  const histMatches=[];
  const seen=new Set();
  [...(orderHistory||[])].sort((a,b)=>(b.receivedDate||"").localeCompare(a.receivedDate||"")).forEach(h=>{
    const numMatch=part?.num&&h.num&&h.num.toLowerCase()===part.num.toLowerCase();
    const descMatch=part?.desc&&h.desc&&h.desc.toLowerCase().includes(part.desc.toLowerCase().split(" ")[0]);
    if((numMatch||descMatch)&&h.unitCost){
      const key=`${h.num}__${h.vendor}__${h.unitCost}`;
      if(!seen.has(key)){seen.add(key);histMatches.push({source:"Order History",name:h.desc,num:h.num,vendor:h.vendor,cost:h.unitCost,date:h.receivedDate});}
    }
  });
  const results=[...invMatches,...histMatches].slice(0,10);
  return(<div className="sl"><div className="modal-overlay" onClick={onClose}><div className="modal" onClick={e=>e.stopPropagation()}>
    <div className="modal-hdr"><div className="modal-title">💲 Price Lookup</div><button className="modal-close" onClick={onClose}>✕</button></div>
    <div className="modal-body">
      <div style={{fontSize:"13px",color:"var(--text-dim)",marginBottom:"10px"}}>
        Searching for: <strong>{part?.desc||""}{part?.num?" #"+part.num:""}</strong>
      </div>
      {results.length===0&&(
        <div style={{textAlign:"center",padding:"24px",color:"var(--text-dim)"}}>
          <div style={{fontSize:"28px",marginBottom:"8px"}}>🔍</div>
          <div>No price history found for this part.</div>
          <div style={{fontSize:"12px",marginTop:"4px"}}>Prices are tracked from received orders and inventory.</div>
        </div>
      )}
      {results.map((r,i)=>(
        <div key={i} style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"10px 12px",border:"1px solid var(--border)",borderRadius:"6px",marginBottom:"6px",gap:"10px"}}>
          <div style={{flex:1}}>
            <div style={{fontWeight:600,fontSize:"13px"}}>{r.name||r.num||"Part"}</div>
            <div style={{fontSize:"11px",color:"var(--text-dim)",marginTop:"2px"}}>
              {r.source}{r.vendor&&` · ${r.vendor}`}{r.num&&` · #${r.num}`}{r.date&&` · ${r.date}`}
            </div>
          </div>
          <div style={{display:"flex",alignItems:"center",gap:"8px"}}>
            <span style={{fontFamily:"'Share Tech Mono',monospace",fontSize:"15px",fontWeight:700,color:"var(--green)"}}>${r.cost}</span>
            <button className="btn btn-primary btn-sm" onClick={()=>onApply(r.cost)}>Apply</button>
          </div>
        </div>
      ))}
    </div>
    <div className="modal-footer"><button className="btn btn-ghost" onClick={onClose}>Close</button></div>
  </div></div></div>);
}
