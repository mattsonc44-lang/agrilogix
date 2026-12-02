// ── Search ─────────────────────────────────────────────────────────
export function SearchView({D,gsQuery,setGsQ,setSelVeh,setSelCust,setTab,setHighlightRecId}){
  const q=gsQuery.toLowerCase().trim();
  const results=[];
  if(q.length>=2){
    D.records.filter(r=>(r.notes+r.type+(r.parts||[]).map(p=>p.desc+p.num+(p.vendor||"")).join("")).toLowerCase().includes(q)).slice(0,20).forEach(r=>{const v=D.vehicles.find(v=>v.id===r.vehicleId);results.push({type:"record",label:`${v?.name||"?"} — ${r.type} (${r.date})`,sub:r.notes?.slice(0,80),vid:r.vehicleId,custId:v?.customerId,recId:r.id});});
    D.vehicles.filter(v=>(v.name+v.make+v.model+v.vin+(v.notes||"")).toLowerCase().includes(q)).slice(0,10).forEach(v=>results.push({type:"vehicle",label:v.name,sub:`${v.type}${v.year?" · "+v.year:""}`,vid:v.id,custId:v.customerId}));
    D.partsInventory.filter(p=>(p.name+(p.partNumbers||[]).map(n=>n.num+(n.vendor||"")).join("")).toLowerCase().includes(q)).slice(0,10).forEach(p=>results.push({type:"part",label:p.name,sub:`Qty: ${p.qty||"?"}${p.location?" · "+p.location:""}`}));
  }
  const typeStyle={record:{bg:"rgba(220,38,38,.1)",color:"#dc2626"},vehicle:{bg:"rgba(37,99,235,.1)",color:"#2563eb"},part:{bg:"rgba(22,163,74,.1)",color:"#16a34a"}};
  return(<div>
    <div className="overview-title" style={{marginBottom:"12px"}}>🔍 Search</div>
    <input className="form-input" style={{fontSize:"16px",padding:"12px 14px",marginBottom:"14px"}} placeholder="Search records, vehicles, parts…" value={gsQuery} onChange={e=>setGsQ(e.target.value)} autoFocus/>
    {q.length>=2&&<div className="overview-sub" style={{marginBottom:"10px"}}>{results.length} result{results.length!==1?"s":""} for "{q}"</div>}
    {results.map((r,i)=>(
      <div key={i} style={{background:"var(--panel)",border:"1px solid var(--border)",borderRadius:"6px",padding:"10px 14px",marginBottom:"6px",cursor:r.vid?"pointer":"default"}} onClick={()=>{if(r.vid){setSelVeh(r.vid);if(r.custId)setSelCust(r.custId);setHighlightRecId(r.recId||null);setTab("fleet");}}}>
        <span style={{...typeStyle[r.type],fontFamily:"'Share Tech Mono',monospace",fontSize:"9px",letterSpacing:"1.5px",textTransform:"uppercase",padding:"2px 7px",borderRadius:"10px",display:"inline-block",marginBottom:"5px"}}>{r.type}</span>
        <div style={{fontWeight:600,fontSize:"14px",color:"var(--text-bright)"}}>{r.label}</div>
        {r.sub&&<div style={{fontSize:"12px",color:"var(--text-dim)",marginTop:"2px"}}>{r.sub}</div>}
      </div>
    ))}
  </div>);
}
