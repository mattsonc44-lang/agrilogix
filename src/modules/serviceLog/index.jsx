import { useState, useEffect, useRef } from "react";
import { dbRead, dbSafeWrite, dbListen } from "../../core/firebase.js";
import { obj2arr, genId } from "../../core/helpers.js";
import { getPerms } from "../../core/permissions.js";
import { AddToServiceMo } from "./components/modals/AddToServiceMo.jsx";
import { CustomerMo } from "./components/modals/CustomerMo.jsx";
import { ImportMaintenanceModal } from "./components/modals/ImportMaintenanceModal.jsx";
import { InvItemMo } from "./components/modals/InvItemMo.jsx";
import { InvoiceMo } from "./components/modals/InvoiceMo.jsx";
import { MergeInvMo } from "./components/modals/MergeInvMo.jsx";
import { PartMo } from "./components/modals/PartMo.jsx";
import { ReceiveMo } from "./components/modals/ReceiveMo.jsx";
import { RecordMo } from "./components/modals/RecordMo.jsx";
import { StockPromptMo } from "./components/modals/StockPromptMo.jsx";
import { TodoMo } from "./components/modals/TodoMo.jsx";
import { SpeakServiceMo } from "./components/modals/SpeakServiceMo.jsx";
import { VehicleMo } from "./components/modals/VehicleMo.jsx";
import { VendorMo } from "./components/modals/VendorMo.jsx";
import { AdminView } from "./components/views/AdminView.jsx";
import { CostView } from "./components/views/CostView.jsx";
import { FleetView } from "./components/views/FleetView.jsx";
import { HistoryView } from "./components/views/HistoryView.jsx";
import { InvoicesView } from "./components/views/InvoicesView.jsx";
import { OrderView } from "./components/views/OrderView.jsx";
import { PartsView } from "./components/views/PartsView.jsx";
import { ReportView } from "./components/views/ReportView.jsx";
import { SearchView } from "./components/views/SearchView.jsx";
import { TodosView } from "./components/views/TodosView.jsx";
import { VendorsView } from "./components/views/VendorsView.jsx";
import { ICONS, NO_CUSTOMER } from "./constants.js";
import { SL_CSS } from "./theme.js";
import { findInvItemByPairs, nextInvNum, resolveInvLink, sumCost, today } from "./utils.js";

// ── Main ──────────────────────────────────────────────────────────
// The maintenance-history import loads Mattson Bros' own equipment workbook
// (public/mattsonMaintenanceData.json), so only their account sees it.
export const isMattsonBrosOrg = (orgName) => /mattson\s*bro/i.test(orgName || "");

export default function ServiceLogModule({ tenantId, orgName, token, persist, userProfile, initialTab, initialAction }) {
  // Owner/manager/operator tiering — same shared model as AgriPlan/AgriScale,
  // see core/permissions.js. Standalone (no tenantId) mode predates accounts
  // entirely, so it stays full-access.
  const perms = tenantId ? getPerms(userProfile) : getPerms({ role: "owner" });
  const BASE = `tenants/${tenantId}/serviceLog`;

  const [D, setD] = useState({vehicles:[],records:[],customers:[],invoices:[],partsToOrder:[],partsInventory:[],vendors:[],orderHistory:[],settings:{features:{invoicing:true,partsInventory:true,orderParts:true}}});
  const [loading, setLoading] = useState(true);
  const [sync, setSync] = useState("idle");

  const [tab,      setTab]      = useState(initialTab || "fleet");
  const [selCustId,setSelCust]  = useState(null);
  const [selVehId, setSelVeh]   = useState(null);
  const [sbSearch, setSbSearch] = useState("");
  const [modal,    setModal]    = useState(null);
  const [editTarget,setEdit]    = useState(null);
  const [spoken,   setSpoken]   = useState(null); // 🎤 Speak → prefill for Log Service / Add To-Do
  useEffect(()=>{ if(modal!=="record"&&modal!=="todo"&&modal!=="speak") setSpoken(null); },[modal]);
  const [selRecIds,setSelRecs]  = useState(new Set());
  const [selPoIds, setSelPoIds] = useState(new Set());
  const [selInvIds,setSelInvIds]= useState(new Set());
  const [gsQuery,  setGsQ]      = useState("");
  const [highlightRecId, setHighlightRecId] = useState(null);
  const [poFilters,setPOF]      = useState({q:"",vendor:"",num:"",vehicle:"",status:"",invPartId:""});
  const [invFilters,setInvF]    = useState({q:"",vendor:"",location:""});
  const [poNew,    setPoNew]    = useState({itemName:"",desc:"",num:"",vendor:"",qty:"1",vehicleId:"",extraPartNumbers:[],createIfNew:false});
  const [reportFil,setRepFil]   = useState({dateFrom:"",dateTo:"",type:"",custId:""});
  // Guided "stock it? notify me?" follow-up shown right after a brand-new
  // Parts Inventory item is created (see saveInvItem / confirmReceive).
  const [stockPromptItem,setStockPromptItem] = useState(null);
  const [stockPromptSkipAsk,setStockPromptSkipAsk] = useState(false);

  // Search results jump to a specific service record (see SearchView) — flash
  // the highlight briefly, then clear it so it doesn't linger forever.
  useEffect(()=>{
    if(!highlightRecId) return;
    const t=setTimeout(()=>setHighlightRecId(null),4000);
    return ()=>clearTimeout(t);
  },[highlightRecId]);

  useEffect(()=>{
    if(!tenantId) return;
    dbRead(BASE,token).then(d=>{
      if(d){ const m=migrate(d); setD(m); slSaveCache(d); }
    }).catch(()=>{
      const cached=slLoadCache();
      if(cached){ setD(migrate(cached)); setSync("offline"); }
    }).finally(()=>setLoading(false));
  },[tenantId,token]);

  const skipRef = useRef(false);

  // Quick Log deep-link (Home's "⚡ Quick Log") — once vehicles are loaded,
  // jump straight to the requested vehicle and open the requested form.
  const quickActionDone=useRef(false);
  useEffect(()=>{
    if(loading||quickActionDone.current) return;
    // Home's 🎤 Speak a service — open the voice screen straight away.
    if(initialAction?.type==="speak"){
      if(D.vehicles.length){ setTab("fleet"); setEdit(null); setSpoken(null); setModal("speak"); }
      quickActionDone.current=true;
      return;
    }
    if((initialAction?.type==="logService"||initialAction?.type==="addTodo")&&initialAction.vehicleId){
      const v=D.vehicles.find(vv=>vv.id===initialAction.vehicleId);
      if(v){
        setSelVeh(v.id);
        setSelCust(v.customerId||null);
        setTab("fleet");
        setModal(initialAction.type==="logService"?"record":"todo");
      }
      quickActionDone.current=true;
    }
  },[loading,D.vehicles,initialAction]);

  useEffect(()=>{
    if(!tenantId) return;
    return dbListen(BASE,token,({path,data:d})=>{
      // Skip if we just saved (prevent our own write from overwriting optimistic state)
      if(skipRef.current) return;
      // Only process full-path updates, not partial sub-path updates
      if(path && path !== "/") return;
      if(d){ setD(migrate(d)); slSaveCache(d); }
    });
  },[tenantId,token]);

  // ── Retry queued saves ONLY on reconnect (never on mount — prevents stale overwrite) ──
  useEffect(()=>{
    const retry=async()=>{
      const q=slLoadQ();
      if(!q||!tenantId) return;
      // Safety: fetch current Firebase data first, only push if queue is newer
      try{
        const current = await dbRead(BASE,token).catch(()=>null);
        // If queue has more records/vehicles than current, it's genuinely newer
        const qVehicles = Object.keys(q.data.vehicles||{}).length;
        const fVehicles = Object.keys(current?.vehicles||{}).length;
        const qRecords  = Object.keys(q.data.records||{}).length;
        const fRecords  = Object.keys(current?.records||{}).length;
        // Only push queue if it has at least as much data as Firebase
        if(qVehicles < fVehicles || qRecords < fRecords){
          slClearQ(); // Queue is stale — discard it
          return;
        }
        setSync("saving");
        await dbSafeWrite(BASE,q.data,token);
        slClearQ(); setSync("saved");
      }catch(e){ setSync("queued"); }
      setTimeout(()=>setSync("idle"),2000);
    };
    window.addEventListener("online",retry);
    // Do NOT call retry() on mount — only on reconnect after going offline
    return ()=>window.removeEventListener("online",retry);
  },[tenantId,token]);

  const migrate=d=>({
    vehicles:  obj2arr(d.vehicles||{}).filter(Boolean),
    records:   obj2arr(d.records||{}).filter(Boolean),
    customers: (Array.isArray(d.customers)?d.customers:obj2arr(d.customers||{})).filter(Boolean),
    invoices:  obj2arr(d.invoices||{}).filter(Boolean),
    partsToOrder:    obj2arr(d.partsToOrder||{}).filter(Boolean),
    partsInventory:  obj2arr(d.partsInventory||{}).filter(Boolean),
    vendors:         obj2arr(d.vendors||{}).filter(Boolean),
    orderHistory:    obj2arr(d.orderHistory||{}).filter(Boolean),
    settings:{features:{invoicing:true,partsInventory:true,orderParts:true},...(d.settings||{})},
  });

  const SL_QUEUE_KEY = `sl_queue_${tenantId}`;
  const slSaveQ  = d=>{ try{ localStorage.setItem(SL_QUEUE_KEY,JSON.stringify({data:d,savedAt:Date.now()})); }catch(e){} };
  const slClearQ = ()=>{ try{ localStorage.removeItem(SL_QUEUE_KEY); }catch(e){} };

  const SL_CACHE_KEY = `sl_cache_${tenantId}`;
  const slSaveCache  = d=>{ try{ localStorage.setItem(SL_CACHE_KEY,JSON.stringify({...d,_at:Date.now()})); }catch(e){} };
  const slLoadCache  = ()=>{ try{ const r=localStorage.getItem(SL_CACHE_KEY); return r?JSON.parse(r):null; }catch(e){ return null; } };
  const slLoadQ  = ()=>{ try{ const r=localStorage.getItem(SL_QUEUE_KEY); return r?JSON.parse(r):null; }catch(e){ return null; } };

  const save=(updates)=>{
    const next={...D,...updates};
    // Safety guard: never write if we'd be wiping vehicles/records that exist in current D
    if(D.vehicles.length > 0 && (next.vehicles||[]).length === 0) { console.warn("ServiceLog save blocked: would wipe vehicles"); return; }
    if(D.records.length > 0 && (next.records||[]).length === 0) { console.warn("ServiceLog save blocked: would wipe records"); return; }
    setD(next);
    setSync("saving");
    skipRef.current = true;
    const payload={
      vehicles:  Object.fromEntries((next.vehicles||[]).map(v=>[v.id,v])),
      records:   Object.fromEntries((next.records||[]).map(r=>[r.id,r])),
      customers: next.customers||[],
      invoices:  Object.fromEntries((next.invoices||[]).map(i=>[i.id,i])),
      partsToOrder:   (next.partsToOrder||[]),
      partsInventory: Object.fromEntries((next.partsInventory||[]).map(p=>[p.id,p])),
      vendors:        Object.fromEntries((next.vendors||[]).map(v=>[v.id,v])),
      orderHistory:   Object.fromEntries((next.orderHistory||[]).map(h=>[h.id,h])),
      settings:       next.settings,
    };
    slSaveQ(payload);
    slSaveCache(payload);
    dbSafeWrite(BASE, payload, token)
      .then(()=>{ slClearQ(); setSync("saved"); })
      .catch(e=>{
        console.error("ServiceLog save error:", e.message);
        if(e.message.startsWith("BLOCKED")) {
          alert("⚠️ Save blocked: " + e.message + "\n\nYour data has NOT been modified in the database. Please refresh the page.");
          setSync("error");
        } else {
          setSync("queued");
        }
      })
      .finally(()=>setTimeout(()=>{ skipRef.current=false; setSync("idle"); },2000));
  };

  // ── Mutations ──────────────────────────────────────────────────
  const saveVehicle=f=>{let nv;if(editTarget){nv=D.vehicles.map(v=>v.id===editTarget.id?{...editTarget,...f}:v);}else{const x={id:genId(),todos:[],...f};nv=[...D.vehicles,x];setSelVeh(x.id);}save({vehicles:nv});setModal(null);setEdit(null);};
  const deleteVehicle=id=>{if(!confirm("Delete vehicle and all records?"))return;save({vehicles:D.vehicles.filter(v=>v.id!==id),records:D.records.filter(r=>r.vehicleId!==id)});if(selVehId===id)setSelVeh(null);};
  // Resets a reminder's baseline to the vehicle's current hours/today — the
  // one-click "I just did this" action. Reminders are entirely self-set-up
  // (label + interval) in the Edit Equipment modal; this is the only other
  // touchpoint, kept intentionally simple rather than trying to auto-detect
  // a matching service record by name.
  const markReminderDone=(vid,rid)=>{
    const v=D.vehicles.find(v=>v.id===vid); if(!v) return;
    const nv=D.vehicles.map(v=>v.id===vid?{...v,maintReminders:(v.maintReminders||[]).map(r=>r.id===rid?{...r,baselineHours:v.hours||"0",baselineDate:today()}:r)}:v);
    save({vehicles:nv});
  };
  const saveRecord=f=>{let nv=D.vehicles;if(f.hours){const h=parseFloat(f.hours),v=D.vehicles.find(v=>v.id===selVehId);if(v&&h>(parseFloat(v.hours)||0))nv=D.vehicles.map(v=>v.id===selVehId?{...v,hours:String(h)}:v);}let nr;if(editTarget){nr=D.records.map(r=>r.id===editTarget.id?{...editTarget,...f}:r);}else{nr=[...D.records,{id:genId(),vehicleId:selVehId,...f}];}save({vehicles:nv,records:nr});setModal(null);setEdit(null);setSelRecs(new Set());};
  const deleteRecord=id=>{save({records:D.records.filter(r=>r.id!==id)});setSelRecs(s=>{const n=new Set(s);n.delete(id);return n;});};
  const saveCustomer=f=>{let nc;if(editTarget){nc=D.customers.map(c=>c.id===editTarget.id?{...editTarget,...f}:c);}else{const x={id:genId(),...f};nc=[...D.customers,x];setSelCust(x.id);}save({customers:nc});setModal(null);setEdit(null);};
  const deleteCustomer=id=>{if(!confirm("Delete customer?"))return;save({customers:D.customers.filter(c=>c.id!==id),vehicles:D.vehicles.map(v=>v.customerId===id?{...v,customerId:""}:v)});if(selCustId===id)setSelCust(null);};
  const toggleTodo=(vid,tid)=>save({vehicles:D.vehicles.map(v=>v.id===vid?{...v,todos:(v.todos||[]).map(t=>t.id===tid?{...t,done:!t.done}:t)}:v)});
  const saveTodo=(vid,f)=>{
    const todos=(D.vehicles.find(v=>v.id===vid)?.todos)||[];
    let newTodos;
    if(editTarget?.id&&!editTarget?.vehicleId){
      // editing existing todo
      newTodos=todos.map(t=>t.id===editTarget.id?{...t,...f}:t);
    } else {
      newTodos=[...todos,{id:genId(),done:false,...f}];
    }
    save({vehicles:D.vehicles.map(v=>v.id===vid?{...v,todos:newTodos}:v)});
    setModal(null);setEdit(null);
  };
  const deleteTodo=(vid,tid)=>save({vehicles:D.vehicles.map(v=>v.id===vid?{...v,todos:(v.todos||[]).filter(t=>t.id!==tid)}:v)});
  // Ordering a part never creates or attaches to a Parts Inventory item
  // just by itself. Recognizing that a typed vendor/part# was already used
  // before (e.g. Amazon 2502-575) only ever fills in "Your Part #" as a
  // suggestion — it never silently re-attaches this order to that item's
  // whole group. Attaching to anything that ALREADY EXISTS — whether found
  // by number or by name — always requires the person to explicitly check
  // the box. The one thing that still links without a checkbox is entering
  // two+ brand-new part numbers together on this same order (e.g. typing
  // both Napa NAPA-123 and O'Reilly OREILLY-321 for the first time) —
  // that's a fresh, deliberate declaration, not a silent reuse.
  const resolvePartLink=(name,desc,pairs,createIfNew,partsInventory)=>{
    const byNumber=findInvItemByPairs(pairs,partsInventory);
    const byName=name?partsInventory.find(i=>(i.name||"").trim().toLowerCase()===name.toLowerCase()):null;
    const preExisting=byNumber||byName;
    if(preExisting){
      return createIfNew?resolveInvLink(preExisting,name||desc,pairs,partsInventory):{invPartId:null,partsInventory};
    }
    if(pairs.length>=2||(name&&createIfNew)){
      return resolveInvLink(null,name||desc||pairs[0]?.num,pairs,partsInventory);
    }
    return {invPartId:null,partsInventory};
  };
  const savePart=f=>{
    const {itemName,extraPartNumbers,createIfNew,...rest}=f;
    const name=(itemName||"").trim();
    const pairs=[{vendor:rest.vendor,num:rest.num,unitCost:rest.unitCost},...(extraPartNumbers||[])].filter(p=>(p.num||"").trim());
    const link=resolvePartLink(name,rest.desc,pairs,createIfNew,D.partsInventory);
    const entry={...rest,invPartId:link.invPartId};
    let np;if(editTarget){np=D.partsToOrder.map(p=>p.id===editTarget.id?{...editTarget,...entry}:p);}else{np=[...D.partsToOrder,{id:genId(),ordered:false,received:false,...entry}];}
    const payload={partsToOrder:np};if(link.partsInventory!==D.partsInventory)payload.partsInventory=link.partsInventory;
    save(payload);setModal(null);setEdit(null);
  };
  const quickAddPart=()=>{
    if(!poNew.desc.trim())return;
    const {itemName,extraPartNumbers,createIfNew,...rest}=poNew;
    const name=(itemName||"").trim();
    const pairs=[{vendor:rest.vendor,num:rest.num,unitCost:""},...(extraPartNumbers||[])].filter(p=>(p.num||"").trim());
    const link=resolvePartLink(name,rest.desc,pairs,createIfNew,D.partsInventory);
    const np=[{id:genId(),ordered:false,received:false,addedAt:Date.now(),...rest,invPartId:link.invPartId},...D.partsToOrder];
    const payload={partsToOrder:np};if(link.partsInventory!==D.partsInventory)payload.partsInventory=link.partsInventory;
    save(payload);setPoNew({itemName:"",desc:"",num:"",vendor:"",qty:"1",vehicleId:"",extraPartNumbers:[],createIfNew:false});
  };
  const toggleOrdered=id=>{const np=D.partsToOrder.map(p=>p.id===id?{...p,ordered:!p.ordered||p.received,orderedDate:!p.ordered?today():p.orderedDate}:p);save({partsToOrder:np});};
  const toggleReceived=id=>{const p=D.partsToOrder.find(pp=>pp.id===id);if(!p)return;if(p.received){save({partsToOrder:D.partsToOrder.map(pp=>pp.id===id?{...pp,received:false}:pp)});return;}setEdit(p);setModal("receive");};
  const confirmReceive=(partId,f)=>{
    const p=D.partsToOrder.find(pp=>pp.id===partId); if(!p) return;
    const updatedPart={...p,received:true,ordered:true,unitCost:f.unitCost||p.unitCost,receivedLocation:f.location};
    const np=D.partsToOrder.map(pp=>pp.id===partId?updatedPart:pp);
    const nh=[...D.orderHistory,{id:genId(),desc:p.desc,num:p.num,vendor:p.vendor,qty:f.qty||p.qty||"1",unitCost:f.unitCost||p.unitCost,vehicleId:p.vehicleId,receivedDate:today(),location:f.location}];
    // Update parts inventory if linked, or offer to add
    let ni=D.partsInventory;
    if(p.invPartId){
      ni=ni.map(inv=>inv.id===p.invPartId?{...inv,qty:String((parseInt(inv.qty)||0)+(parseInt(f.qty)||1)),location:f.location||inv.location}:inv);
      save({partsToOrder:np,orderHistory:nh,partsInventory:ni});
      setModal(null); setEdit(null);
    } else if(f.addToInventory){
      const newInv={id:genId(),name:p.desc||"",qty:String(parseInt(f.qty)||1),minQty:"",notifyLowStock:false,location:f.location||"",notes:"",partNumbers:p.num?[{id:genId(),num:p.num,vendor:p.vendor||"",unitCost:f.unitCost||""}]:[]};
      ni=[...ni,newInv];
      save({partsToOrder:np,orderHistory:nh,partsInventory:ni});
      setEdit(null);
      setStockPromptItem(newInv);
      setStockPromptSkipAsk(true); // they already checked "Add to Parts Inventory" — skip straight to the notify question
      setModal("stockPrompt");
    } else {
      save({partsToOrder:np,orderHistory:nh});
      setModal(null); setEdit(null);
    }
  };
  const deletePart=id=>{save({partsToOrder:D.partsToOrder.filter(p=>p.id!==id)});};
  const archiveReceived=()=>{const rec=D.partsToOrder.filter(p=>p.received);if(!rec.length)return;const nh=[...D.orderHistory,...rec.map(p=>({id:genId(),desc:p.desc,num:p.num,vendor:p.vendor,qty:p.qty,unitCost:p.unitCost,vehicleId:p.vehicleId,receivedDate:today()}))];save({partsToOrder:D.partsToOrder.filter(p=>!p.received),orderHistory:nh});};
  const consolidateDupes=()=>{const map={};D.partsToOrder.forEach(p=>{const k=(p.desc||"").toLowerCase().trim()+"__"+(p.num||"").toLowerCase().trim();if(!map[k])map[k]=[];map[k].push(p);});const np=[];Object.values(map).forEach(group=>{if(group.length===1){np.push(group[0]);}else{const base={...group[0],qty:String(group.reduce((s,p)=>s+(parseInt(p.qty)||1),0))};np.push(base);}});save({partsToOrder:np});};

  const addPartsToService=(vehicleId,date,type,notes,tech,hours,partsArr)=>{
    let nv=D.vehicles;
    if(hours){const h=parseFloat(hours);const veh=D.vehicles.find(v=>v.id===vehicleId);if(veh&&h>(parseFloat(veh.hours)||0))nv=D.vehicles.map(v=>v.id===vehicleId?{...v,hours:String(h)}:v);}
    const totalCost=partsArr.reduce((s,p)=>s+(parseFloat(p.unitCost)||0)*(parseInt(p.qty)||1),0);
    const newRec={id:genId(),vehicleId,date,type:type||"Repair",notes,tech,hours,cost:String(totalCost.toFixed(2)),parts:partsArr.map(p=>({desc:p.desc||"",num:p.num||"",qty:p.qty||"1"}))};
    // Decrement inventory for parts linked via invPartId
    let ni=D.partsInventory;
    partsArr.forEach(p=>{if(p.invPartId){ni=ni.map(ip=>ip.id===p.invPartId?{...ip,qty:String(Math.max(0,(parseInt(ip.qty)||0)-(parseInt(p.qty)||1)))}:ip);}});
    // Auto-archive: move used parts from partsToOrder into orderHistory
    const usedIds=new Set(partsArr.map(p=>p.id).filter(Boolean));
    const usedOrderParts=D.partsToOrder.filter(p=>usedIds.has(p.id));
    const remainingOrders=D.partsToOrder.filter(p=>!usedIds.has(p.id));
    const newHistory=[...D.orderHistory,...usedOrderParts.map(p=>({
      id:genId(),desc:p.desc||"",num:p.num||"",vendor:p.vendor||"",
      qty:p.qty||"1",unitCost:p.unitCost||"",vehicleId:p.vehicleId,
      receivedDate:date,usedOnService:true,
    }))];
    save({vehicles:nv,records:[...D.records,newRec],partsInventory:ni,partsToOrder:remainingOrders,orderHistory:newHistory});
    setModal(null);setEdit(null);
  };

  const invQtyAdj=(id,delta)=>{const ni=D.partsInventory.map(p=>p.id===id?{...p,qty:String(Math.max(0,(parseInt(p.qty)||0)+delta))}:p);save({partsInventory:ni});};

  const printServiceHistory=(vid)=>{
    const v=D.vehicles.find(vv=>vv.id===vid); if(!v) return;
    const recs=D.records.filter(r=>r.vehicleId===vid).sort((a,b)=>String(b.date||"").localeCompare(String(a.date||"")));
    const cust=D.customers.find(c=>c.id===v.customerId);
    const biz=D.settings?.businessName||"";
    const total=recs.reduce((s,r)=>s+(parseFloat(r.cost)||0),0);
    const w=window.open("","_blank");
    w.document.write(`<!DOCTYPE html><html><head><title>Service History — ${v.name}</title><style>body{font-family:Arial,sans-serif;padding:24px;max-width:800px;margin:0 auto;}h1{font-size:22px;margin-bottom:4px;}h2{font-size:14px;font-weight:normal;color:#666;margin:0 0 20px;}table{width:100%;border-collapse:collapse;margin-top:16px;}th{background:#f0f0f0;text-align:left;padding:8px 10px;font-size:12px;border-bottom:2px solid #ccc;}td{padding:8px 10px;border-bottom:1px solid #e0e0e0;font-size:13px;vertical-align:top;}.cost{text-align:right;color:#2a5e2a;font-weight:bold;}.total{font-weight:bold;background:#f8f8f8;}@media print{button{display:none;}}</style></head><body>`);
    w.document.write(`<button onclick="window.print()" style="float:right;padding:6px 14px;background:#c07010;color:#fff;border:none;border-radius:4px;cursor:pointer;font-size:13px;">🖨 Print</button>`);
    w.document.write(`<h1>${v.name}</h1><h2>${[v.year,v.make,v.model].filter(Boolean).join(" ")}${cust?" · "+cust.name:""}${biz?" — "+biz:""}</h2>`);
    w.document.write(`<div style="display:flex;gap:24px;margin-bottom:16px;font-size:13px;"><span><b>Records:</b> ${recs.length}</span>${perms.canViewCosts?`<span><b>Total Cost:</b> $${total.toLocaleString()}</span>`:""}${v.hours?`<span><b>Hours/Miles:</b> ${Number(v.hours).toLocaleString()}</span>`:""}</div>`);
    w.document.write(`<table><thead><tr><th>Date</th><th>Service Type</th><th>Notes</th><th>Technician</th>${perms.canViewCosts?`<th class="cost">Cost</th>`:""}</tr></thead><tbody>`);
    recs.forEach(r=>{w.document.write(`<tr><td>${r.date}</td><td>${r.type||""}</td><td>${r.notes||""}</td><td>${r.tech||""}</td>${perms.canViewCosts?`<td class="cost">${r.cost?"$"+Number(r.cost).toLocaleString():""}</td>`:""}</tr>`);});
    if(perms.canViewCosts) w.document.write(`<tr class="total"><td colspan="4">Total</td><td class="cost">$${total.toLocaleString()}</td></tr>`);
    w.document.write(`</tbody></table></body></html>`);
    w.document.close();
  };
  const saveInvItem=f=>{
    if(editTarget){
      save({partsInventory:D.partsInventory.map(p=>p.id===editTarget.id?{...editTarget,...f}:p)});
      setModal(null);setEdit(null);
    } else {
      const newItem={id:genId(),partNumbers:[],notifyLowStock:false,...f};
      save({partsInventory:[...D.partsInventory,newItem]});
      setEdit(null);
      setStockPromptItem(newItem);
      setStockPromptSkipAsk(false);
      setModal("stockPrompt");
    }
  };
  const deleteInvItem=id=>save({partsInventory:D.partsInventory.filter(p=>p.id!==id)});
  // Combine 2+ Parts Inventory items (e.g. duplicate "Air Filter" entries)
  // into one. Keeps the chosen item's id so any Order Parts entries already
  // linked via invPartId stay valid; other merged-away ids get re-pointed
  // at the survivor rather than silently orphaned.
  const mergeInvItems=(ids,f)=>{
    const removedIds=ids.filter(id=>id!==f.keepId);
    const ni=D.partsInventory
      .filter(i=>!removedIds.includes(i.id))
      .map(i=>i.id===f.keepId?{...i,name:f.name,qty:f.qty,minQty:f.minQty,location:f.location,notes:f.notes,partNumbers:f.partNumbers,fitsVehicleIds:f.fitsVehicleIds}:i);
    const np=D.partsToOrder.map(p=>removedIds.includes(p.invPartId)?{...p,invPartId:f.keepId}:p);
    save({partsInventory:ni,partsToOrder:np});
    setModal(null);setEdit(null);setSelInvIds(new Set());
  };
  // Follow-up after a new inventory item is created: "stock it?" then, if yes,
  // "notify me when it's low?" — applies whatever the user chose to the item.
  const finishStockPrompt=(patch)=>{
    if(stockPromptItem&&patch&&Object.keys(patch).length) save({partsInventory:D.partsInventory.map(p=>p.id===stockPromptItem.id?{...p,...patch}:p)});
    setModal(null);setStockPromptItem(null);setStockPromptSkipAsk(false);
  };
  const saveVendor=f=>{let nv;if(editTarget){nv=D.vendors.map(v=>v.id===editTarget.id?{...editTarget,...f}:v);}else{nv=[...D.vendors,{id:genId(),...f}];}save({vendors:nv});setModal(null);setEdit(null);};
  const deleteVendor=id=>{if(!confirm("Delete vendor?"))return;save({vendors:D.vendors.filter(v=>v.id!==id)});};
  const createInvoice=f=>{const recs=D.records.filter(r=>selRecIds.has(r.id));const inv={id:genId(),num:nextInvNum(D.invoices),date:f.date,custId:f.custId,businessName:f.businessName,records:recs.map(r=>r.id),laborCost:f.laborCost||"",laborDesc:f.laborDesc||"",status:"draft"};const nr=D.records.map(r=>selRecIds.has(r.id)?{...r,invoiced:true,invoiceId:inv.id}:r);save({invoices:[...D.invoices,inv],records:nr});setModal(null);setSelRecs(new Set());};
  const updateInvStatus=(id,status)=>save({invoices:D.invoices.map(i=>i.id===id?{...i,status}:i)});
  const deleteInvoice=id=>{if(!confirm("Delete invoice?"))return;const inv=D.invoices.find(i=>i.id===id);if(!inv)return;save({invoices:D.invoices.filter(i=>i.id!==id),records:D.records.map(r=>inv.records.includes(r.id)?{...r,invoiced:false,invoiceId:""}:r)});};
  const toggleFeature=k=>save({settings:{...D.settings,features:{...D.settings.features,[k]:!D.settings.features?.[k]}}});

  // ── Derived ────────────────────────────────────────────────────
  const selVeh  = D.vehicles.find(v=>v.id===selVehId)||null;
  const selCust = D.customers.find(c=>c.id===selCustId)||null;
  const vRecords= selVeh?D.records.filter(r=>r.vehicleId===selVeh.id).sort((a,b)=>String(b.date||"").localeCompare(String(a.date||""))):[];
  const fVehicles=[...D.vehicles].filter(v=>!sbSearch||(v.name+v.make+v.model).toLowerCase().includes(sbSearch.toLowerCase())).sort((a,b)=>a.name.localeCompare(b.name));
  const neededCnt= D.partsToOrder.filter(p=>!p.ordered&&!p.received).length;
  const orderedCnt=D.partsToOrder.filter(p=>p.ordered&&!p.received).length;
  const openTodos=(D.vehicles||[]).reduce((s,v)=>s+(v.todos||[]).filter(t=>!t.done).length,0);
  const lowStockAlerts=D.partsInventory.filter(p=>p.notifyLowStock&&p.qty!==""&&p.minQty!==""&&Number(p.qty)<=Number(p.minQty));
  const custName=id=>D.customers.find(c=>c.id===id)?.name||"";
  const vehName=id=>id==="__stock__"?"📦 For Stock":(D.vehicles.find(v=>v.id===id)?.name||"");
  const featOn=k=>D.settings.features?.[k]!==false;
  const filteredPO=[...D.partsToOrder].filter(p=>{
    // Keyword search also reaches into the Parts Inventory side: the linked
    // item's name and its full list of saved vendor/part# combos — every
    // vendor/part# entered for that item from either the Parts screen or
    // the Order Parts screen's "Other Vendors" rows, not just this order
    // line's own single vendor/part#. Falls back to a name match on
    // description for older order lines that predate the invPartId link.
    const linkedItem=p.invPartId
      ? D.partsInventory.find(i=>i.id===p.invPartId)
      : D.partsInventory.find(i=>(i.name||"").trim().toLowerCase()===(p.desc||"").trim().toLowerCase());
    const extraHaystack=linkedItem?(linkedItem.name+" "+(linkedItem.partNumbers||[]).map(n=>(n.vendor||"")+" "+(n.num||"")).join(" ")):"";
    if(poFilters.q&&!(p.desc+p.num+(p.vendor||"")+" "+extraHaystack).toLowerCase().includes(poFilters.q.toLowerCase()))return false;
    if(poFilters.vendor&&(p.vendor||"").toLowerCase()!==poFilters.vendor.toLowerCase())return false;
    if(poFilters.num&&(p.num||"").toLowerCase()!==poFilters.num.toLowerCase())return false;
    if(poFilters.invPartId&&p.invPartId!==poFilters.invPartId)return false;
    if(poFilters.vehicle&&p.vehicleId!==poFilters.vehicle)return false;
    if(poFilters.status==="needed"&&(p.ordered||p.received))return false;
    if(poFilters.status==="ordered"&&(!p.ordered||p.received))return false;
    if(poFilters.status==="received"&&!p.received)return false;
    return true;
  });

  const tabs=[
    {id:"fleet",label:"🚜 Fleet"},
    {id:"report",label:"📋 Report"},
    ...(perms.canViewCosts?[{id:"costs",label:"💰 Cost Analysis"}]:[]),
    ...(perms.canViewCosts&&featOn("invoicing")?[{id:"invoices",label:"🧾 Invoices"}]:[]),
    ...(featOn("orderParts")?[{id:"order",label:"🔩 Order Parts",badge:neededCnt>0?neededCnt:null,badgeClass:""}]:[]),
    ...(featOn("partsInventory")?[{id:"parts",label:"📦 Parts",badge:lowStockAlerts.length>0?lowStockAlerts.length:null,badgeClass:"red"}]:[]),
    {id:"vendors",label:"🏪 Vendors"},
    {id:"orderhistory",label:"✅ Order History"},
    {id:"todos",label:"☑️ To-Do",badge:openTodos>0?openTodos:null},
    {id:"search",label:"🔍 Search"},
    ...(perms.canEditComm?[{id:"admin",label:"⚙️ Admin"}]:[]),
  ];

  if(loading) return <div style={{padding:"60px",textAlign:"center",color:"#6b7280",fontFamily:"'Share Tech Mono',monospace"}}>LOADING SERVICE LOG...</div>;

  return (
    <>
      <style>{SL_CSS}</style>
      <div className="sl">
        <div className="accent-bar"/>
        {/* Topbar */}
        <div className="topbar">
          <div className="topbar-brand">
            <div className="topbar-eyebrow">⚙ Fleet</div>
            <div className="topbar-title">SERVICE<span>LOG</span></div>
          </div>
          <div className="topbar-stats">
            <div><div className="ts-val">{D.vehicles.length}</div><div className="ts-lbl">Equipment</div></div>
            <div><div className="ts-val">{D.records.length}</div><div className="ts-lbl">Records</div></div>
            {perms.canViewCosts&&<div><div className="ts-val">${sumCost(D.records).toLocaleString()}</div><div className="ts-lbl">Total Spent</div></div>}
          </div>
          <div style={{display:"flex",gap:"6px",flexWrap:"wrap",alignItems:"center"}}>
            {sync==="queued"&&<span style={{fontFamily:"'Share Tech Mono',monospace",fontSize:"9px",letterSpacing:"1px",background:"#fff0f0",color:"#dc2626",border:"1px solid #e0c0c0",borderRadius:"3px",padding:"2px 6px"}}>⚠ QUEUED</span>}
            {sync==="saving"&&<span style={{fontFamily:"'Share Tech Mono',monospace",fontSize:"9px",letterSpacing:"1px",color:"#6b7280"}}>SAVING...</span>}
            {D.vehicles.length>0&&<button className="btn btn-ghost btn-sm" onClick={()=>{setEdit(null);setSpoken(null);setModal("speak");}}>🎤 Speak</button>}
            {tab==="fleet"&&selVeh&&<button className="btn btn-primary btn-sm" onClick={()=>{setEdit(null);setModal("record");}}>+ Log Service</button>}
            {tab==="fleet"&&!selVeh&&<button className="btn btn-primary btn-sm" onClick={()=>{setEdit(null);setModal("vehicle");}}>+ Add Equipment</button>}
            {tab==="vendors"&&<button className="btn btn-primary btn-sm" onClick={()=>{setEdit(null);setModal("vendor");}}>+ Add Vendor</button>}
            {tab==="parts"&&<button className="btn btn-primary btn-sm" onClick={()=>{setEdit(null);setModal("invItem");}}>+ Add Item</button>}
            {(!tenantId||isMattsonBrosOrg(orgName))&&<button className="btn btn-ghost btn-sm" onClick={()=>setModal("importMaintenance")}>📥 Import Maintenance History</button>}
          </div>
        </div>

        {/* Tab bar */}
        <div className="tab-bar">
          {tabs.map(t=>(
            <button key={t.id} className={`tab-btn ${tab===t.id?"active":""}`} onClick={()=>setTab(t.id)}>
              {t.label}
              {t.badge&&<span className={`tab-badge ${t.badgeClass||""}`}>{t.badge}</span>}
            </button>
          ))}
        </div>

        <div className="layout">
          {/* Sidebar — fleet only */}
          {tab==="fleet"&&(
            <div className="sidebar">
              <div className="sidebar-hdr"><span className="sidebar-lbl">Customers</span><span style={{fontSize:11,color:"var(--text-dim)"}}>{D.customers.length}</span></div>
              <div className="sidebar-search"><input placeholder="Search equipment…" value={sbSearch} onChange={e=>setSbSearch(e.target.value)}/></div>
              <div className="sidebar-list">
                {[...D.customers].sort((a,b)=>a.name.localeCompare(b.name)).map(c=>{
                  const cvs=[...fVehicles.filter(v=>v.customerId===c.id)].sort((a,b)=>a.name.localeCompare(b.name));
                  const isOpen=selCustId===c.id||cvs.some(v=>v.id===selVehId);
                  return(<div key={c.id}>
                    <div className={`si ${selCustId===c.id&&!selVehId?"active":""}`} onClick={()=>{setSelCust(c.id);setSelVeh(null);}}>
                      <span className="si-icon">🏢</span>
                      <div className="si-info"><div className="si-name">{c.name}</div><div className="si-sub">{cvs.length} equipment</div></div>
                      <span className="si-count">{cvs.length}</span>
                    </div>
                    {isOpen&&cvs.map(v=>(
                      <div key={v.id} className={`si ${selVehId===v.id?"active":""}`} style={{paddingLeft:"26px"}} onClick={()=>{setSelVeh(v.id);setSelCust(c.id);}}>
                        <span className="si-icon" style={{fontSize:"12px"}}>{ICONS[v.type]||"🔧"}</span>
                        <div className="si-info"><div className="si-name" style={{fontSize:"12px"}}>{v.name}</div><div className="si-sub">{D.records.filter(r=>r.vehicleId===v.id).length} records</div></div>
                      </div>
                    ))}
                  </div>);
                })}
                {(()=>{
                  // Equipment saved with "— No customer —" (the default) has
                  // no customerId, so it needs its own bucket here — otherwise
                  // it's saved fine but never shows up anywhere to open.
                  const uvs=[...fVehicles.filter(v=>!v.customerId)].sort((a,b)=>a.name.localeCompare(b.name));
                  if(uvs.length===0) return null;
                  const isOpen=selCustId===NO_CUSTOMER||uvs.some(v=>v.id===selVehId);
                  return(<div>
                    <div className={`si ${selCustId===NO_CUSTOMER&&!selVehId?"active":""}`} onClick={()=>{setSelCust(NO_CUSTOMER);setSelVeh(null);}}>
                      <span className="si-icon">🔧</span>
                      <div className="si-info"><div className="si-name">No Customer</div><div className="si-sub">{uvs.length} equipment</div></div>
                      <span className="si-count">{uvs.length}</span>
                    </div>
                    {isOpen&&uvs.map(v=>(
                      <div key={v.id} className={`si ${selVehId===v.id?"active":""}`} style={{paddingLeft:"26px"}} onClick={()=>{setSelVeh(v.id);setSelCust(NO_CUSTOMER);}}>
                        <span className="si-icon" style={{fontSize:"12px"}}>{ICONS[v.type]||"🔧"}</span>
                        <div className="si-info"><div className="si-name" style={{fontSize:"12px"}}>{v.name}</div><div className="si-sub">{D.records.filter(r=>r.vehicleId===v.id).length} records</div></div>
                      </div>
                    ))}
                  </div>);
                })()}
              </div>
              <button className="sidebar-add" onClick={()=>{setEdit(null);setModal("customer");}}>＋ Add Customer</button>
            </div>
          )}

          <div className="main">
            <div className="main-content">
              <div aria-hidden="true" className="main-watermark"/>

              {/* ── FLEET ── */}
              {tab==="fleet"&&<FleetView D={D} selVeh={selVeh} selCust={selCust} selCustId={selCustId} setSelVeh={setSelVeh} setSelCust={setSelCust} vRecords={vRecords} selRecIds={selRecIds} setSelRecs={setSelRecs} setModal={setModal} setEdit={setEdit} deleteVehicle={deleteVehicle} deleteRecord={deleteRecord} toggleTodo={toggleTodo} deleteTodo={deleteTodo} markReminderDone={markReminderDone} custName={custName} ICONS={ICONS} printServiceHistory={printServiceHistory} perms={perms} highlightRecId={highlightRecId}/>}
              {tab==="report"&&<ReportView D={D} reportFil={reportFil} setRepFil={setRepFil} custName={custName} vehName={vehName} perms={perms}/>}
              {tab==="costs"&&perms.canViewCosts&&<CostView D={D} custName={custName}/>}
              {tab==="invoices"&&perms.canViewCosts&&<InvoicesView D={D} updateInvStatus={updateInvStatus} deleteInvoice={deleteInvoice} custName={custName}/>}
              {tab==="order"&&<OrderView D={D} filteredPO={filteredPO} poFilters={poFilters} setPOF={setPOF} poNew={poNew} setPoNew={setPoNew} quickAddPart={quickAddPart} toggleOrdered={toggleOrdered} toggleReceived={toggleReceived} deletePart={deletePart} archiveReceived={archiveReceived} consolidateDupes={consolidateDupes} selPoIds={selPoIds} setSelPoIds={setSelPoIds} setEdit={setEdit} setModal={setModal} vehName={vehName} perms={perms}/>}
              {tab==="parts"&&<PartsView D={D} invFilters={invFilters} setInvF={setInvF} deleteInvItem={deleteInvItem} setEdit={setEdit} setModal={setModal} invQtyAdj={invQtyAdj} perms={perms} lowStockAlerts={lowStockAlerts} selInvIds={selInvIds} setSelInvIds={setSelInvIds}/>}
              {tab==="vendors"&&<VendorsView D={D} deleteVendor={deleteVendor} setEdit={setEdit} setModal={setModal}/>}
              {tab==="orderhistory"&&<HistoryView D={D} vehName={vehName} perms={perms}/>}
              {tab==="todos"&&<TodosView D={D} toggleTodo={toggleTodo} deleteTodo={deleteTodo} setEdit={setEdit} setModal={setModal} setTab={setTab} setSelVeh={setSelVeh} setSelCust={setSelCust}/>}
              {tab==="search"&&<SearchView D={D} gsQuery={gsQuery} setGsQ={setGsQ} setSelVeh={setSelVeh} setSelCust={setSelCust} setTab={setTab} setHighlightRecId={setHighlightRecId}/>}
              {tab==="admin"&&perms.canEditComm&&<AdminView D={D} toggleFeature={toggleFeature}/>}

            </div>
          </div>
        </div>
      </div>

      {/* Modals */}
      {modal==="vehicle"  &&<VehicleMo   initial={editTarget} customers={D.customers} onSave={saveVehicle}  onClose={()=>{setModal(null);setEdit(null);}}/>}
      {modal==="importMaintenance" && <ImportMaintenanceModal vehicles={D.vehicles} records={D.records} onImport={(newRecords)=>{save({records:[...D.records,...newRecords]});}} onRepair={(fixedRecords)=>{const byId=new Map(fixedRecords.map(r=>[r.id,r]));save({records:D.records.map(r=>byId.get(r.id)||r)});}} onClose={()=>setModal(null)}/>}
      {modal==="speak"    &&<SpeakServiceMo vehicles={D.vehicles} token={token} onClose={()=>setModal(null)} onContinue={r=>{
        const v=D.vehicles.find(vv=>vv.id===r.vehicleId); if(!v) return;
        setSelVeh(v.id); setSelCust(v.customerId||null); setTab("fleet"); setEdit(null);
        setSpoken(r.kind==="todo"?r.todo:r.record); setModal(r.kind==="todo"?"todo":"record");
      }}/>}
      {modal==="record"   &&<RecordMo    initial={editTarget} prefill={editTarget?null:spoken} vehicleId={selVehId} partsToOrder={D.partsToOrder} vendors={D.vendors} onSave={saveRecord}   onClose={()=>{setModal(null);setEdit(null);}}/>}
      {modal==="customer" &&<CustomerMo  initial={editTarget} onSave={saveCustomer} onClose={()=>{setModal(null);setEdit(null);}}/>}
      {modal==="todo"     &&<TodoMo      vehicleId={editTarget?.vehicleId||selVehId} initial={editTarget} prefill={editTarget?null:spoken} onSave={saveTodo} onClose={()=>{setModal(null);setEdit(null);}}/>}
      {modal==="part"     &&<PartMo      initial={editTarget} vehicles={D.vehicles} vendors={D.vendors} partsInventory={D.partsInventory} onSave={savePart} onClose={()=>{setModal(null);setEdit(null);}}/>}
      {modal==="invItem"  &&<InvItemMo   initial={editTarget} vehicles={D.vehicles} onSave={saveInvItem} onClose={()=>{setModal(null);setEdit(null);}}/>}
      {modal==="mergeInv" &&<MergeInvMo  items={(editTarget||[]).map(id=>D.partsInventory.find(i=>i.id===id)).filter(Boolean)} vehicles={D.vehicles} onSave={f=>mergeInvItems(editTarget,f)} onClose={()=>{setModal(null);setEdit(null);}}/>}
      {modal==="vendor"   &&<VendorMo    initial={editTarget} onSave={saveVendor}  onClose={()=>{setModal(null);setEdit(null);}}/>}
      {modal==="addToService"&&<AddToServiceMo parts={(editTarget||[]).map(id=>D.partsToOrder.find(p=>p.id===id)).filter(Boolean)} vehicles={D.vehicles} onSave={addPartsToService} onClose={()=>{setModal(null);setEdit(null);}}/>}
      {modal==="receive"  &&<ReceiveMo   part={editTarget} partsInventory={D.partsInventory} onSave={confirmReceive} onClose={()=>{setModal(null);setEdit(null);}}/>}
      {modal==="stockPrompt"&&<StockPromptMo item={stockPromptItem} skipAsk={stockPromptSkipAsk} onDone={finishStockPrompt}/>}
      {modal==="invoice"  &&<InvoiceMo   records={D.records.filter(r=>selRecIds.has(r.id))} customers={D.customers} settings={D.settings} selCustId={selCustId} vehicles={D.vehicles} nextNum={nextInvNum(D.invoices)} onSave={createInvoice} onClose={()=>setModal(null)}/>}
    </>
  );
}
