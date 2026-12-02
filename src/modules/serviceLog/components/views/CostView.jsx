import { sumCost } from "../../utils.js";

// ── Cost Analysis ──────────────────────────────────────────────────
export function CostView({D,custName}){
  const vehs=D.vehicles||[];
  const recs=D.records||[];
  const grand=sumCost(recs);
  const vCosts=vehs.map(v=>{const vr=recs.filter(r=>r.vehicleId===v.id);return{v,total:sumCost(vr),cnt:vr.length};}).filter(x=>x.total>0||x.cnt>0).sort((a,b)=>b.total-a.total);
  const maxV=vCosts[0]?.total||1;
  const typeCosts={};recs.forEach(r=>{const t=r.type||"Other";typeCosts[t]=(typeCosts[t]||0)+(parseFloat(r.cost)||0);});
  const topTypes=Object.entries(typeCosts).sort((a,b)=>b[1]-a[1]).slice(0,8);
  const maxT=topTypes[0]?.[1]||1;
  const yearCosts={};recs.forEach(r=>{const y=String(r.date||"").slice(0,4);if(y>="2010")yearCosts[y]=(yearCosts[y]||0)+(parseFloat(r.cost)||0);});
  const years=Object.entries(yearCosts).sort((a,b)=>a[0].localeCompare(b[0]));
  const maxY=Math.max(...years.map(y=>y[1]),1);
  return(<div>
    <div className="overview-title">Cost Analysis</div><div className="overview-sub">${grand.toLocaleString(undefined,{minimumFractionDigits:2})} total</div>
    <div className="summary-bar">
      <div className="summary-stat"><div className="summary-stat-val">${grand.toLocaleString()}</div><div className="summary-stat-lbl">Grand Total</div></div>
      <div className="summary-stat"><div className="summary-stat-val">{recs.length}</div><div className="summary-stat-lbl">Records</div></div>
      <div className="summary-stat"><div className="summary-stat-val">${recs.length?Math.round(grand/recs.length).toLocaleString():"0"}</div><div className="summary-stat-lbl">Avg/Record</div></div>
    </div>
    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"12px",marginBottom:"12px"}}>
      <div style={{background:"var(--panel)",border:"1px solid var(--border)",borderRadius:"6px",padding:"14px"}}>
        <div style={{fontFamily:"'Rajdhani',sans-serif",fontSize:"15px",fontWeight:700,marginBottom:"12px"}}>Cost by Type</div>
        {topTypes.map(([t,c])=>(<div key={t} className="bar-row"><div className="bar-lbl"><span>{t}</span><span style={{color:"var(--text-dim)"}}>${c.toLocaleString()}</span></div><div className="bar-bg"><div className="bar-fill" style={{width:`${(c/maxT)*100}%`}}/></div></div>))}
      </div>
      <div style={{background:"var(--panel)",border:"1px solid var(--border)",borderRadius:"6px",padding:"14px"}}>
        <div style={{fontFamily:"'Rajdhani',sans-serif",fontSize:"15px",fontWeight:700,marginBottom:"12px"}}>Year over Year</div>
        {years.map(([yr,c])=>(<div key={yr} className="bar-row"><div className="bar-lbl"><span>{yr}</span><span style={{color:"var(--text-dim)"}}>${c.toLocaleString()}</span></div><div className="bar-bg"><div className="bar-fill" style={{width:`${(c/maxY)*100}%`}}/></div></div>))}
      </div>
    </div>
    <div style={{background:"var(--panel)",border:"1px solid var(--border)",borderRadius:"6px",padding:"14px"}}>
      <div style={{fontFamily:"'Rajdhani',sans-serif",fontSize:"15px",fontWeight:700,marginBottom:"12px"}}>Cost by Equipment</div>
      {vCosts.slice(0,15).map(({v,total,cnt})=>(<div key={v.id} className="bar-row"><div className="bar-lbl"><span style={{fontSize:"12px"}}>{v.name}{custName(v.customerId)&&<span style={{color:"var(--text-dim)",fontSize:"11px"}}> · {custName(v.customerId)}</span>}</span><span style={{color:"var(--text-dim)"}}>${total.toLocaleString()} ({cnt})</span></div><div className="bar-bg"><div className="bar-fill" style={{width:`${(total/maxV)*100}%`}}/></div></div>))}
    </div>
  </div>);
}
