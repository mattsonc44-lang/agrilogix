import { PRI_COLOR } from "../../constants.js";

// ── Todos ──────────────────────────────────────────────────────────
export function TodosView({D,toggleTodo,deleteTodo,setEdit,setModal,setTab,setSelVeh,setSelCust}){
  const items=D.vehicles.flatMap(v=>(v.todos||[]).map(t=>({t,v})));
  const open=items.filter(i=>!i.t.done).sort((a,b)=>({high:0,medium:1,low:2}[a.t.priority||"medium"]||1)-({high:0,medium:1,low:2}[b.t.priority||"medium"]||1)||a.v.name.localeCompare(b.v.name));
  const done=items.filter(i=>i.t.done);

  const logServiceFromTodo=(v,t)=>{
    setSelVeh(v.id);
    setSelCust(v.customerId||null);
    setEdit({prefill:{notes:t.text,type:""}});
    setTab("fleet");
    setTimeout(()=>setModal("record"),50);
  };

  return(<div>
    <div className="overview-title">To-Do</div><div className="overview-sub">{open.length} open · {done.length} done</div>
    {items.length===0&&<div className="empty"><div className="empty-icon">☑️</div><div className="empty-title">No To-Do Items</div><div style={{fontSize:"13px"}}>Add to-do items on vehicles in the Fleet tab.</div></div>}
    {[...open,...done].map(({t,v})=>(
      <div key={t.id} className={`todo-item ${t.done?"done":""} pri-${t.priority||"medium"}`}>
        <input type="checkbox" checked={t.done} onChange={()=>toggleTodo(v.id,t.id)} style={{width:"16px",height:"16px",cursor:"pointer",accentColor:"#16a34a",marginTop:"2px",flexShrink:0}}/>
        <div style={{flex:1}}>
          <div style={{fontSize:"14px",fontWeight:600,textDecoration:t.done?"line-through":"none",color:t.done?"var(--text-dim)":"var(--text-bright)"}}>{t.text}</div>
          <div style={{fontSize:"12px",color:"var(--text-dim)",marginTop:"2px"}}>{v.name}{t.dueDate&&` · Due: ${t.dueDate}`}</div>
        </div>
        <span style={{fontFamily:"'Share Tech Mono',monospace",fontSize:"10px",letterSpacing:"1px",padding:"1px 6px",borderRadius:"3px",background:`${PRI_COLOR[t.priority||"medium"]}18`,color:PRI_COLOR[t.priority||"medium"],flexShrink:0}}>{t.priority||"medium"}</span>
        {!t.done&&<button className="btn btn-ghost btn-xs" style={{color:"#2563eb",borderColor:"rgba(37,99,235,.3)",whiteSpace:"nowrap"}} onClick={()=>logServiceFromTodo(v,t)}>→ Log Service</button>}
        <button className="btn btn-danger btn-xs" onClick={()=>deleteTodo(v.id,t.id)}>✕</button>
      </div>
    ))}
  </div>);
}
