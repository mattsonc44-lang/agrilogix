import { useState, useEffect, useRef } from "react";
import { evaluateReminder } from "../../../../core/maintenance.js";
import { NO_CUSTOMER, PRI_COLOR } from "../../constants.js";
import { fmtDate, sumCost } from "../../utils.js";

// ── Fleet View ────────────────────────────────────────────────────
export function FleetView({D,selVeh,selCust,selCustId,setSelVeh,setSelCust,vRecords,selRecIds,setSelRecs,setModal,setEdit,deleteVehicle,deleteRecord,toggleTodo,deleteTodo,markReminderDone,custName,ICONS,printServiceHistory,perms,highlightRecId}){
  const canCost=perms?perms.canViewCosts:true;
  const [partsMenu, setPartsMenu] = useState(false);

  // Deep-link from Search: scroll the matching service record into view once
  // its vehicle's record list is on screen.
  const recRefs=useRef({});
  useEffect(()=>{
    if(!highlightRecId) return;
    const el=recRefs.current[highlightRecId];
    if(el) el.scrollIntoView({behavior:"smooth",block:"center"});
  },[highlightRecId,selVeh?.id]);

  const partsSearchLinks = (v) => {
    if (!v?.model && !v?.make) return [];
    const q = [v.year, v.make, v.model].filter(Boolean).join(" ");
    const qEnc = encodeURIComponent(q + " parts");
    const modelEnc = encodeURIComponent(v.model || q);
    const makeL = (v.make||"").toLowerCase();
    const links = [
      { label:"Google", icon:"🔍", url:`https://www.google.com/search?q=${qEnc}` },
      { label:"Messick's", icon:"🚜", url:`https://www.messicks.com/search?term=${modelEnc}` },
      { label:"TractorJoe", icon:"🌾", url:`https://www.tractorjoe.com/search?searchterm=${modelEnc}` },
      { label:"Amazon", icon:"📦", url:`https://www.amazon.com/s?k=${qEnc}` },
    ];
    if (makeL.includes("john deere")||makeL.includes("deere"))
      links.splice(1,0,{ label:"John Deere Parts", icon:"🟡", url:`https://www.deere.com/en/parts-and-service/find-parts/parts-catalog/?modelNumber=${modelEnc}` });
    else if (makeL.includes("case")||makeL.includes("cnh"))
      links.splice(1,0,{ label:"Case IH Parts", icon:"🔴", url:`https://www.caseih.com/northamerica/en-us/parts-and-service/parts.html?search=${modelEnc}` });
    else if (makeL.includes("new holland"))
      links.splice(1,0,{ label:"New Holland Parts", icon:"🔵", url:`https://www.newholland.com/naen/en-us/parts-and-service.html?search=${modelEnc}` });
    else if (makeL.includes("kubota"))
      links.splice(1,0,{ label:"Kubota Parts", icon:"🟠", url:`https://www.kubotausa.com/parts-and-service?search=${modelEnc}` });
    else if (makeL.includes("cat")||makeL.includes("caterpillar"))
      links.splice(1,0,{ label:"Cat Parts", icon:"🟡", url:`https://parts.cat.com/en/catcorp?searchterm=${modelEnc}` });
    else if (makeL.includes("agco")||makeL.includes("massey"))
      links.splice(1,0,{ label:"AGCO Parts", icon:"⚙️", url:`https://www.agcoparts.com/parts/catalog?q=${modelEnc}` });
    return links;
  };
  if(!selCustId&&!selVeh) return (
    <div>
      <div className="overview-title">Fleet Overview</div>
      <div className="overview-sub">Select a customer from the sidebar or add new equipment.</div>
      <div className="summary-bar">
        <div className="summary-stat"><div className="summary-stat-val">{D.customers.length}</div><div className="summary-stat-lbl">Customers</div></div>
        <div className="summary-stat"><div className="summary-stat-val">{D.vehicles.length}</div><div className="summary-stat-lbl">Equipment</div></div>
        <div className="summary-stat"><div className="summary-stat-val">{D.records.length}</div><div className="summary-stat-lbl">Records</div></div>
        {canCost&&<div className="summary-stat"><div className="summary-stat-val">${sumCost(D.records).toLocaleString()}</div><div className="summary-stat-lbl">Total Spent</div></div>}
      </div>
      <div className="fleet-grid">
        {[...D.customers].sort((a,b)=>a.name.localeCompare(b.name)).map(c=>{const cvs=D.vehicles.filter(v=>v.customerId===c.id);const cr=D.records.filter(r=>cvs.some(v=>v.id===r.vehicleId));return(<div key={c.id} className="vehicle-card" onClick={()=>{setSelCust(c.id);setSelVeh(null);}}>
          <div className="vc-type">🏢 Customer</div><div className="vc-name">{c.name}</div>
          {c.notes&&<div className="vc-sub">{c.notes}</div>}
          <div className="vc-meta"><div><div className="vc-stat-lbl">Equipment</div><div className="vc-stat-val">{cvs.length}</div></div><div><div className="vc-stat-lbl">Records</div><div className="vc-stat-val">{cr.length}</div></div>{canCost&&<div><div className="vc-stat-lbl">Total Cost</div><div className="vc-stat-val">${sumCost(cr).toLocaleString()}</div></div>}</div>
        </div>);})}
        {(()=>{
          const uvs=D.vehicles.filter(v=>!v.customerId);
          if(uvs.length===0) return null;
          const ur=D.records.filter(r=>uvs.some(v=>v.id===r.vehicleId));
          return(<div className="vehicle-card" onClick={()=>{setSelCust(NO_CUSTOMER);setSelVeh(null);}}>
            <div className="vc-type">🔧 Unassigned</div><div className="vc-name">No Customer</div>
            <div className="vc-meta"><div><div className="vc-stat-lbl">Equipment</div><div className="vc-stat-val">{uvs.length}</div></div><div><div className="vc-stat-lbl">Records</div><div className="vc-stat-val">{ur.length}</div></div>{canCost&&<div><div className="vc-stat-lbl">Total Cost</div><div className="vc-stat-val">${sumCost(ur).toLocaleString()}</div></div>}</div>
          </div>);
        })()}
      </div>
    </div>
  );

  if((selCust||selCustId===NO_CUSTOMER)&&!selVeh){
    const cvs=selCust?[...D.vehicles.filter(v=>v.customerId===selCust.id)].sort((a,b)=>a.name.localeCompare(b.name)):[...D.vehicles.filter(v=>!v.customerId)].sort((a,b)=>a.name.localeCompare(b.name));
    return(<div>
      <div style={{display:"flex",alignItems:"flex-start",justifyContent:"space-between",marginBottom:"12px",flexWrap:"wrap",gap:"8px"}}>
        <div><div className="overview-title">{selCust?selCust.name:"No Customer"}</div><div className="overview-sub">{cvs.length} equipment</div></div>
        <div style={{display:"flex",gap:"6px"}}>
          {selCust&&<button className="btn btn-ghost btn-sm" onClick={()=>{setEdit(selCust);setModal("customer");}}>Edit Customer</button>}
          <button className="btn btn-primary btn-sm" onClick={()=>{setEdit(null);setModal("vehicle");}}>+ Add Equipment</button>
        </div>
      </div>
      {selCust&&(selCust.phone||selCust.email||selCust.businessName)&&(
        <div style={{background:"var(--panel)",border:"1px solid var(--border)",borderRadius:"6px",padding:"10px 14px",marginBottom:"16px",display:"flex",gap:"16px",flexWrap:"wrap"}}>
          {selCust.businessName&&<span style={{fontSize:"12px"}}><strong>Business:</strong> {selCust.businessName}</span>}
          {selCust.phone&&<span style={{fontSize:"12px"}}><a href={`tel:${selCust.phone}`} style={{color:"var(--amber-dim)",textDecoration:"none"}}>📞 {selCust.phone}</a></span>}
          {selCust.email&&<span style={{fontSize:"12px"}}><a href={`mailto:${selCust.email}`} style={{color:"var(--amber-dim)",textDecoration:"none"}}>✉️ {selCust.email}</a></span>}
        </div>
      )}
      <div className="fleet-grid">
        {cvs.length===0&&<div className="empty" style={{gridColumn:"1/-1"}}><div className="empty-icon">🔧</div><div className="empty-title">No Equipment</div></div>}
        {cvs.map(v=>{const recs=D.records.filter(r=>r.vehicleId===v.id);const dueCount=(v.maintReminders||[]).filter(r=>evaluateReminder(r,v.hours).due).length;return(<div key={v.id} className="vehicle-card" onClick={()=>setSelVeh(v.id)}>
          <div className="vc-type">{ICONS[v.type]} {v.type}</div><div className="vc-name">{v.name}</div>
          <div className="vc-sub">{[v.year,v.make,v.model].filter(Boolean).join(" · ")}</div>
          <div className="vc-meta"><div><div className="vc-stat-lbl">Records</div><div className="vc-stat-val">{recs.length}</div></div>{canCost&&<div><div className="vc-stat-lbl">Cost</div><div className="vc-stat-val">${sumCost(recs).toLocaleString()}</div></div>}{v.hours&&<div><div className="vc-stat-lbl">Hrs/Mi</div><div className="vc-stat-val">{Number(v.hours).toLocaleString()}</div></div>}</div>
          {dueCount>0&&<div className="vc-last" style={{color:"#dc2626",fontWeight:600}}>🔧 {dueCount} maintenance item{dueCount>1?"s":""} due</div>}
          {recs[0]&&<div className="vc-last">Last: {recs[0].type} — {recs[0].date}</div>}
        </div>);})}
      </div>
    </div>);
  }

  if(selVeh){
    const openTodos=(selVeh.todos||[]).filter(t=>!t.done);
    const doneTodos=(selVeh.todos||[]).filter(t=>t.done);
    return(<div onClick={()=>setPartsMenu(false)}>
      <div className="vic">
        <div className="vic-top">
          <div className="vic-identity">
            <div className="vic-icon">{ICONS[selVeh.type]||"🔧"}</div>
            <div style={{flex:1,minWidth:0}}>
              <div className="vic-vname">{selVeh.name}</div>
              <span className="vic-badge">{selVeh.type}</span>
              {custName(selVeh.customerId)&&<span style={{fontFamily:"'Share Tech Mono',monospace",fontSize:"10px",color:"var(--text-dim)",marginLeft:"8px"}}>@ {custName(selVeh.customerId)}</span>}
            </div>
          </div>
          <div className="vic-actions">
            {(selVeh.make||selVeh.model)&&(
              <div style={{position:"relative"}}>
                <button className="btn btn-ghost btn-sm" onClick={e=>{e.stopPropagation();setPartsMenu(p=>!p);}}>🔍 Parts</button>
                {partsMenu&&(
                  <div style={{position:"absolute",top:"100%",right:0,zIndex:50,background:"var(--panel)",border:"1px solid var(--border)",borderRadius:"6px",boxShadow:"0 4px 16px rgba(0,0,0,0.12)",minWidth:"200px",marginTop:"4px"}} onClick={e=>e.stopPropagation()}>
                    <div style={{padding:"8px 12px",fontSize:"10px",fontFamily:"'Share Tech Mono',monospace",letterSpacing:"1px",color:"var(--text-dim)",borderBottom:"1px solid var(--border)"}}>FIND PARTS FOR {[selVeh.year,selVeh.make,selVeh.model].filter(Boolean).join(" ").toUpperCase()}</div>
                    {partsSearchLinks(selVeh).map(l=>(
                      <a key={l.label} href={l.url} target="_blank" rel="noreferrer" onClick={()=>setPartsMenu(false)}
                        style={{display:"flex",alignItems:"center",gap:"10px",padding:"9px 14px",fontSize:"13px",color:"var(--text)",textDecoration:"none",borderBottom:"1px solid var(--border)",transition:"background .1s"}}
                        onMouseEnter={e=>e.currentTarget.style.background="var(--bg3)"}
                        onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
                        <span style={{fontSize:"16px"}}>{l.icon}</span>
                        <span>{l.label}</span>
                        <span style={{marginLeft:"auto",fontSize:"10px",color:"var(--text-dim)"}}>↗</span>
                      </a>
                    ))}
                  </div>
                )}
              </div>
            )}
            <button className="btn btn-ghost btn-sm" onClick={()=>{setEdit(selVeh);setModal("vehicle");}}>Edit</button>
            <button className="btn btn-ghost btn-sm" onClick={()=>printServiceHistory(selVeh.id)}>🖨 Print</button>
            <button className="btn btn-danger btn-sm" onClick={()=>deleteVehicle(selVeh.id)}>Delete</button>
          </div>
        </div>

        {/* Full vehicle info grid */}
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(140px,1fr))",gap:"8px 16px",padding:"12px 0",borderTop:"1px solid var(--border)",marginTop:"8px"}}>
          {selVeh.year&&<div><div className="vic-spec-lbl">Year</div><div className="vic-spec-val">{selVeh.year}</div></div>}
          {selVeh.make&&<div><div className="vic-spec-lbl">Make</div><div className="vic-spec-val">{selVeh.make}</div></div>}
          {selVeh.model&&<div><div className="vic-spec-lbl">Model</div><div className="vic-spec-val">{selVeh.model}</div></div>}
          {selVeh.engine&&<div><div className="vic-spec-lbl">Engine</div><div className="vic-spec-val">{selVeh.engine}</div></div>}
          {selVeh.hp&&<div><div className="vic-spec-lbl">HP</div><div className="vic-spec-val">{selVeh.hp}</div></div>}
          {selVeh.hours&&<div><div className="vic-spec-lbl">Hrs / Miles</div><div className="vic-spec-val">{Number(selVeh.hours).toLocaleString()}</div></div>}
          {selVeh.vin&&<div style={{gridColumn:"span 2"}}><div className="vic-spec-lbl">VIN / Serial</div><div className="vic-spec-val" style={{fontFamily:"'Share Tech Mono',monospace",letterSpacing:"0.08em",color:"var(--amber)"}}>{selVeh.vin}</div></div>}
          <div><div className="vic-spec-lbl">Records</div><div className="vic-spec-val">{vRecords.length}</div></div>
          {canCost&&<div><div className="vic-spec-lbl">Total Cost</div><div className="vic-spec-val" style={{color:"var(--green)"}}>${sumCost(vRecords).toLocaleString()}</div></div>}
        </div>

        {selVeh.notes&&<div className="vic-notes">📝 {selVeh.notes}</div>}
      </div>

      {/* Maintenance Reminders — optional, set up per-vehicle in Edit Equipment */}
      {(selVeh.maintReminders||[]).length>0&&(()=>{
        const reminders=(selVeh.maintReminders||[]).map(r=>({r,ev:evaluateReminder(r,selVeh.hours)}));
        const dueCount=reminders.filter(x=>x.ev.due).length;
        return(<>
          <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:"8px"}}>
            <span style={{fontFamily:"'Rajdhani',sans-serif",fontSize:"15px",fontWeight:700,color:"var(--text-bright)"}}>
              🔧 Maintenance Reminders {dueCount>0&&<span style={{fontFamily:"'Share Tech Mono',monospace",fontSize:"11px",padding:"2px 7px",borderRadius:"10px",background:"rgba(220,38,38,.1)",color:"#dc2626",marginLeft:"6px"}}>{dueCount} due</span>}
            </span>
            <button className="btn btn-ghost btn-sm" onClick={()=>{setEdit(selVeh);setModal("vehicle");}}>Edit</button>
          </div>
          {reminders.map(({r,ev})=>(
            <div key={r.id} className="todo-item" style={{borderLeftColor:ev.due?"#dc2626":"#16a34a"}}>
              <div style={{flex:1}}>
                <div style={{fontSize:"14px",fontWeight:600,color:"var(--text-bright)"}}>{r.label||"Reminder"}</div>
                <div style={{fontSize:"11px",color:"var(--text-dim)",marginTop:"2px"}}>
                  {[r.intervalHours?`every ${r.intervalHours} hrs`:null,r.intervalMonths?`every ${r.intervalMonths} mo`:null].filter(Boolean).join(" or ")}
                  {ev.due
                    ?(ev.dueByHours?` — ${ev.hoursOver.toFixed(0)} hrs over`:` — time's up`)
                    :(r.intervalHours?` — ${Math.max(0,r.intervalHours-ev.hoursSince).toFixed(0)} hrs left`:"")}
                </div>
              </div>
              <span style={{fontFamily:"'Share Tech Mono',monospace",fontSize:"10px",letterSpacing:"1px",padding:"1px 6px",borderRadius:"3px",background:ev.due?"rgba(220,38,38,.12)":"rgba(22,163,74,.12)",color:ev.due?"#dc2626":"#16a34a",flexShrink:0}}>{ev.due?"DUE":"OK"}</span>
              <button className="btn btn-ghost btn-sm" style={{padding:"2px 7px",fontSize:"11px"}} onClick={()=>markReminderDone(selVeh.id,r.id)}>✓ Done</button>
            </div>
          ))}
        </>);
      })()}

      {/* Todos */}
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:"8px"}}>
        <span style={{fontFamily:"'Rajdhani',sans-serif",fontSize:"15px",fontWeight:700,color:"var(--text-bright)"}}>
          ☑️ To-Do {openTodos.length>0&&<span style={{fontFamily:"'Share Tech Mono',monospace",fontSize:"11px",padding:"2px 7px",borderRadius:"10px",background:"rgba(220,38,38,.1)",color:"#dc2626",marginLeft:"6px"}}>{openTodos.length} open</span>}
        </span>
        <button className="btn btn-ghost btn-sm" onClick={()=>{setEdit({vehicleId:selVeh.id});setModal("todo");}}>+ Add</button>
      </div>
      {[...openTodos,...doneTodos].map(t=>(
        <div key={t.id} className={`todo-item ${t.done?"done":""} pri-${t.priority||"medium"}`}>
          <input type="checkbox" checked={t.done} onChange={()=>toggleTodo(selVeh.id,t.id)} style={{width:"16px",height:"16px",cursor:"pointer",accentColor:"#16a34a",marginTop:"2px",flexShrink:0}}/>
          <div style={{flex:1}}><div style={{fontSize:"14px",fontWeight:600,textDecoration:t.done?"line-through":"none",color:t.done?"var(--text-dim)":"var(--text-bright)"}}>{t.text}</div>{t.dueDate&&<div style={{fontSize:"11px",color:"var(--text-dim)",marginTop:"2px"}}>Due: {t.dueDate}</div>}</div>
          <span style={{fontFamily:"'Share Tech Mono',monospace",fontSize:"10px",letterSpacing:"1px",padding:"1px 6px",borderRadius:"3px",background:`${PRI_COLOR[t.priority||"medium"]}18`,color:PRI_COLOR[t.priority||"medium"],flexShrink:0}}>{t.priority||"medium"}</span>
          <button className="btn btn-ghost btn-sm" style={{padding:"2px 7px",fontSize:"11px"}} onClick={()=>{setEdit({...t,vehicleId:selVeh.id});setModal("todo");}}>Edit</button>
          <button className="btn btn-danger btn-xs" onClick={()=>deleteTodo(selVeh.id,t.id)}>✕</button>
        </div>
      ))}
      {(selVeh.todos||[]).length===0&&<p style={{fontSize:"12px",color:"var(--text-dim)",marginBottom:"12px"}}>No to-do items. Click "+ Add" to create one.</p>}

      {/* Invoice bar */}
      {selRecIds.size>0&&(
        <div className="invoice-bar">
          <span className="invoice-bar-msg">📋 {selRecIds.size} record{selRecIds.size>1?"s":""} selected for invoice</span>
          <div style={{display:"flex",gap:"6px"}}><button className="btn btn-ghost btn-sm" onClick={()=>setSelRecs(new Set())}>Clear</button><button className="btn btn-primary btn-sm" onClick={()=>setModal("invoice")}>Create Invoice</button></div>
        </div>
      )}

      {/* Records */}
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:"8px",marginTop:"14px"}}>
        <span style={{fontFamily:"'Rajdhani',sans-serif",fontSize:"15px",fontWeight:700,color:"var(--text-bright)"}}>🔧 Service Records</span>
      </div>
      {vRecords.length===0?<div className="empty"><div className="empty-icon">🔧</div><div className="empty-title">No Service Records</div><div style={{fontSize:"13px"}}>Hit "+ Log Service" to add the first entry.</div></div>:(
        <div className="service-list">{vRecords.map(r=>{
          const d=fmtDate(r.date);
          const parts=(r.parts||[]);
          const inv=r.invoiced?D.invoices.find(i=>i.id===r.invoiceId):null;
          const checked=selRecIds.has(r.id);
          const jumped=highlightRecId===r.id;
          return(<div key={r.id} ref={el=>{recRefs.current[r.id]=el;}} className="sr" style={{background:jumped?"rgba(217,119,6,.14)":checked?"rgba(217,119,6,.04)":"",borderLeftColor:jumped?"var(--amber)":"",boxShadow:jumped?"0 0 0 2px rgba(217,119,6,.35)":"",transition:"background .6s, box-shadow .6s"}}>
            <div><div className="sr-day">{d.day}</div><div className="sr-mon">{d.mon}</div><div className="sr-yr">{d.yr}</div></div>
            <div>
              <div style={{display:"flex",alignItems:"center",gap:"6px",marginBottom:"3px"}}>
                <input type="checkbox" checked={checked} onChange={()=>setSelRecs(s=>{const n=new Set(s);checked?n.delete(r.id):n.add(r.id);return n;})} style={{accentColor:"var(--amber)",cursor:"pointer"}}/>
                <div className="sr-type">{r.type}</div>
                {inv&&<span className="sr-inv-tag">INV {inv.num}</span>}
              </div>
              {r.notes&&<div className="sr-notes">{r.notes}</div>}
              <div className="sr-tags">{r.tech&&<span className="sr-tag">👤 {r.tech}</span>}{r.hours&&<span className="sr-tag">⏱ {Number(r.hours).toLocaleString()}</span>}</div>
              {parts.length>0&&(()=>{
                const partsTotal=parts.reduce((sum,p)=>sum+(parseFloat(p.qty)||1)*(parseFloat(p.unitCost)||0),0);
                return(<div className="sr-parts">
                  {parts.map((p,i)=>{
                    const lineTotal=(parseFloat(p.qty)||1)*(parseFloat(p.unitCost)||0);
                    const sub=[[p.vendor,p.num].filter(Boolean).join(" "),`Qty ${p.qty||1}${p.unitCost?` × $${Number(p.unitCost).toFixed(2)}`:""}`].filter(Boolean).join(" · ");
                    return(<div key={p.id||i} className="sr-part-row">
                      <div className="sr-part-main"><span className="sr-part-desc">{p.desc||"Part"}</span>{p.unitCost&&canCost&&<span className="sr-part-amt">${lineTotal.toFixed(2)}</span>}</div>
                      <div className="sr-part-sub">{sub}</div>
                    </div>);
                  })}
                  {partsTotal>0&&canCost&&<div className="sr-parts-total">Parts total <b>${partsTotal.toFixed(2)}</b></div>}
                </div>);
              })()}
            </div>
            <div className="sr-right">
              {canCost&&<div className="sr-cost">{r.cost?`$${Number(r.cost).toLocaleString()}`:"—"}</div>}
              <button className="btn btn-ghost btn-sm" onClick={()=>{setEdit(r);setModal("record");}}>Edit</button>
              <button className="btn btn-danger btn-sm" onClick={()=>deleteRecord(r.id)}>✕</button>
            </div>
          </div>);
        })}</div>
      )}
    </div>);
  }
  return null;
}
