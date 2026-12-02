import { sumCost } from "../../utils.js";

// ── Report View ───────────────────────────────────────────────────
export function ReportView({D,reportFil,setRepFil,custName,vehName,perms}){
  const canCost=perms?perms.canViewCosts:true;
  const recs=D.records||[];
  const vehs=D.vehicles||[];
  let filtered=recs;
  if(reportFil.dateFrom) filtered=filtered.filter(r=>r.date>=reportFil.dateFrom);
  if(reportFil.dateTo)   filtered=filtered.filter(r=>r.date<=reportFil.dateTo);
  if(reportFil.type)     filtered=filtered.filter(r=>r.type===reportFil.type);
  if(reportFil.custId){
    const cv=vehs.filter(v=>v.customerId===reportFil.custId).map(v=>v.id);
    filtered=filtered.filter(r=>cv.includes(r.vehicleId));
  }
  const totalCost=sumCost(filtered);
  const types=[...new Set(recs.map(r=>r.type).filter(Boolean))].sort();
  const recent30=recs.filter(r=>new Date(r.date)>=new Date(Date.now()-30*86400000)).length;
  const s=(k,v)=>setRepFil(p=>({...p,[k]:v}));
  return(<div>
    <div className="overview-title">Service Report</div>
    <div className="overview-sub">{recs.length} total records across {vehs.length} equipment</div>
    <div style={{display:"flex",flexWrap:"wrap",gap:"8px",marginBottom:"14px",padding:"10px 12px",background:"var(--panel)",border:"1px solid var(--border)",borderRadius:"6px",alignItems:"flex-end"}}>
      <div className="form-group" style={{flex:1,minWidth:"120px"}}><label className="form-lbl">From</label><input type="date" className="form-input" style={{padding:"5px 8px"}} value={reportFil.dateFrom} onChange={e=>s("dateFrom",e.target.value)}/></div>
      <div className="form-group" style={{flex:1,minWidth:"120px"}}><label className="form-lbl">To</label><input type="date" className="form-input" style={{padding:"5px 8px"}} value={reportFil.dateTo} onChange={e=>s("dateTo",e.target.value)}/></div>
      <div className="form-group" style={{flex:1,minWidth:"130px"}}><label className="form-lbl">Type</label><select className="form-select" style={{padding:"5px 8px"}} value={reportFil.type} onChange={e=>s("type",e.target.value)}><option value="">All Types</option>{types.map(t=><option key={t}>{t}</option>)}</select></div>
      <div className="form-group" style={{flex:1,minWidth:"130px"}}><label className="form-lbl">Customer</label><select className="form-select" style={{padding:"5px 8px"}} value={reportFil.custId} onChange={e=>s("custId",e.target.value)}><option value="">All Customers</option>{[...D.customers].sort((a,b)=>a.name.localeCompare(b.name)).map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
      {(reportFil.dateFrom||reportFil.dateTo||reportFil.type||reportFil.custId)&&<button className="btn btn-ghost btn-sm" onClick={()=>setRepFil({dateFrom:"",dateTo:"",type:"",custId:""})}>Clear</button>}
    </div>
    <div className="summary-bar">
      <div className="summary-stat"><div className="summary-stat-val">{filtered.length}</div><div className="summary-stat-lbl">Records</div></div>
      <div className="summary-stat"><div className="summary-stat-val">{recent30}</div><div className="summary-stat-lbl">Last 30 Days</div></div>
      {canCost&&<div className="summary-stat"><div className="summary-stat-val">${totalCost.toLocaleString()}</div><div className="summary-stat-lbl">Total Cost</div></div>}
    </div>
    <div style={{background:"var(--panel)",border:"1px solid var(--border)",borderRadius:"6px",overflow:"hidden"}}>
      <table className="report-table">
        <thead><tr><th>Date</th><th>Vehicle</th><th>Type</th><th>Notes</th>{canCost&&<th style={{textAlign:"right"}}>Cost</th>}</tr></thead>
        <tbody>{filtered.sort((a,b)=>String(b.date||"").localeCompare(String(a.date||""))).map(r=>{const v=vehs.find(vv=>vv.id===r.vehicleId);return(<tr key={r.id}><td className="td-date">{r.date}</td><td className="td-vehicle">{v?.name||"?"}</td><td className="td-type">{r.type}</td><td className="td-notes">{r.notes?.slice(0,80)}</td>{canCost&&<td className="td-cost">{r.cost?`$${Number(r.cost).toLocaleString()}`:"—"}</td>}</tr>);})}
        {filtered.length===0&&<tr><td colSpan={canCost?5:4} style={{textAlign:"center",padding:"30px",color:"var(--text-dim)"}}>No records match the filters</td></tr>}</tbody>
      </table>
    </div>
  </div>);
}
