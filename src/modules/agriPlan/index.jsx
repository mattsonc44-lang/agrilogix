import { useState, useMemo, useEffect, useRef, useCallback } from "react";
import { initAgriPlan, fbSaveFields, fbLoadYears, fbLoadHistRevenue, fbWatchFields, fbWatchFieldHistory, fbWatchContracts, fbLoadRotationRules } from "./firebase.js";
import { getPerms, REDACTED } from "../../core/permissions.js";
import { FIREBASE_URL } from "../../core/config.js";
import { calc, calcActual } from "./calc.js";
import { SCard } from "./components/SCard.jsx";
import { AddFieldForm } from "./components/field/AddFieldForm.jsx";
import { FieldDetail } from "./components/field/FieldDetail.jsx";
import { CropPricesModal } from "./components/modals/CropPricesModal.jsx";
import { ExpenseDefaultsModal } from "./components/modals/ExpenseDefaultsModal.jsx";
import { ImportAPHModal } from "./components/modals/ImportAPHModal.jsx";
import { ImportWorkbookModal } from "./components/modals/ImportWorkbookModal.jsx";
import { ManageCropsModal } from "./components/modals/ManageCropsModal.jsx";
import { NewYearModal } from "./components/modals/NewYearModal.jsx";
import { RotationRulesEditor } from "./components/modals/RotationRulesEditor.jsx";
import { FarmExpensesView } from "./components/views/FarmExpensesView.jsx";
import { FarmHarvestView } from "./components/views/FarmHarvestView.jsx";
import { FieldsTable } from "./components/views/FieldsTable.jsx";
import { HistoryView } from "./components/views/HistoryView.jsx";
import { RotationPlanView } from "./components/views/RotationPlanView.jsx";
import { ALL_CROPS, DATA_VERSION } from "./constants.js";
import { CROP_EXP_DEFAULTS, DEFAULT_RATES, isFlatAcreTenant, usesFlatAcreData } from "./farmData/flatAcre.js";
import { ps } from "./planState.js";
import { exportCSV, openPrint } from "./print.js";
import { isFieldCropFlagged, setRotationConfig } from "./rotation.js";
import { clearTenantQueue, loadFields, loadTenantFieldsCache, loadTenantQueue, loadYears, lsKey, saveFields, saveHistRevCache, saveTenantFieldsCache, saveYears } from "./storage.js";
import { apBase, f$, f2, flBase } from "./utils.js";

export default function AgriPlanModule({ tenantId, token, userProfile, persist, farmId, farmName } = {}){
  // Configure Firebase and localStorage mode for this tenant
 ps.isAgriLogixTenant = !!tenantId;
  ps.tenantIdCache = tenantId || null;
  ps.flatAcreData = usesFlatAcreData(tenantId, farmId);
  initAgriPlan(tenantId, token, farmId);
  // Standalone (no tenantId) mode is the original single-user AgriPlan with
  // no accounts at all — always full access there. Inside Agri Logix, this
  // is the same owner/manager/operator tiering AgriScale already enforces;
  // AgriPlan just never read the role it was handed until now.
  const perms = ps.isAgriLogixTenant ? getPerms(userProfile) : getPerms({ role: "owner" });
  // Remembers which field/view was open so a mobile lock/unlock (which can
  // fully reload the page) comes back to where the person actually was
  // instead of resetting to the All Fields table. Keyed by `common` (the
  // stable cross-year field id) rather than `id`, matching the convention
  // used elsewhere in this file since `id` can be regenerated on year copy.
  const AP_UI_KEY = `ap_ui_${tenantId}_${farmId||"default"}`;
  const loadApUiState = () => { try { return JSON.parse(localStorage.getItem(AP_UI_KEY)) || {}; } catch(_) { return {}; } };
  const[years,setYears]=useState(()=>tenantId?["2026"]:loadYears());
  const[activeYear,setActiveYear]=useState(()=>tenantId?"2026":(()=>{const ys=loadYears();return ys[ys.length-1];})());
  const[fields,setFields]=useState(()=>tenantId?(loadTenantFieldsCache(tenantId,"2026")||[]):loadFields(loadYears().slice(-1)[0]));
  const[selectedField,setSelectedField]=useState(null);
  const[entityFilter,setEntityFilter]=useState("all");
  const[expanded,setExpanded]=useState(()=>tenantId?new Set([]):new Set([]));
  const[addMode,setAddMode]=useState(false);
  const[searchQ,setSearchQ]=useState("");
  const[mainView,setMainView]=useState("table");
  const[showNewYear,setShowNewYear]=useState(false);

  const [dbLoaded, setDbLoaded] = useState(false);
  const [showRulesEditor, setShowRulesEditor] = useState(false);
  const [showImportAPH,   setShowImportAPH]   = useState(false);
  const [showImportWorkbook, setShowImportWorkbook] = useState(false);
  const [aphData,         setAphData]         = useState(null); // loaded from Firebase after import
  const [fieldHistory,    setFieldHistory]    = useState({}); // manual crop history per field — also where AgriScale pushes actual production (bushels/lastUpdated/source alongside crop/yield/acres)
  const [contractedByCrop, setContractedByCrop] = useState({}); // crop -> {contractedBu,pricedBu,contractedRevenue} — AgriScale's grain marketing contracts, mirrored per year (see fbWatchContracts)
  const [tenantCrops,     setTenantCrops]     = useState([]);   // per-tenant crop list
  const [showCropsMgr,   setShowCropsMgr]   = useState(false);
  const [expenseDefaults, setExpenseDefaults] = useState(ps.isAgriLogixTenant?{}:{...DEFAULT_RATES});
  const [cropExpDefaults, setCropExpDefaults] = useState(ps.isAgriLogixTenant?{}:{...CROP_EXP_DEFAULTS});
  const [showRatesEditor,  setShowRatesEditor]  = useState(false);
  const [showPricesEditor, setShowPricesEditor] = useState(false);
  const [cropPrices,       setCropPrices]       = useState({}); // {crop: {priceGuar, projPrice}}
  const [flSeedLogs,       setFlSeedLogs]       = useState({}); // {fieldName: [{date,crop,seedRate,variety}]}
  // Sync module-level vars so calc() / getRate() / CropSelect use current tenant values
  ps.expRates          = expenseDefaults;
  ps.cropRates         = cropExpDefaults;
  ps.tenantCrops        = tenantCrops.length > 0 ? tenantCrops : ALL_CROPS;
  ps.globallyIneligible = ps.isAgriLogixTenant ? new Set() : null;
  ps.aphData            = aphData;
  ps.fieldHistory       = fieldHistory;
  ps.cropPrices         = Object.keys(cropPrices).length > 0 ? cropPrices : null;
  const [fieldRestrictions,setFieldRestrictions] = useState({}); // chemical plantback data from FieldLog
  const [soilTests,setSoilTests] = useState({}); // latest soil test per field from FieldLog
  const [saveStatus, setSaveStatus] = useState('idle'); // 'idle' | 'saving' | 'saved' | 'error'
  const saveTimer = useRef(null);
  // Autosave must not run until this year's fields have actually loaded. Before
  // that, `fields` is just a placeholder ([] or this browser's possibly-stale
  // cache); saving it would overwrite the farm's real saved fields whenever the
  // live data took longer than the 800ms autosave delay. Standalone mode loads
  // synchronously from this browser, so it starts out loaded.
  const fieldsLoadedRef = useRef(!tenantId);
  const undoStack = useRef([]);
  const [canUndo, setCanUndo] = useState(false);

  useEffect(()=>{const l=document.createElement("link");l.rel="stylesheet";l.href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600;700&family=IBM+Plex+Mono:wght@400;500&family=Barlow:wght@300;400;500;600&display=swap";document.head.appendChild(l);},[]);

  // On mount: load once then subscribe to real-time updates
  useEffect(()=>{
    let unsubFields = null;
    let unsubFieldHistory = null;
    let unsubContracts = null;
    let firstLoad = true;
    fieldsLoadedRef.current = !tenantId; // new year: wait for its data before autosaving

    // Load years + hist revenue + rotation rules once
    async function loadOnce(){
      try{
        const [fbYears, fbHistRev, fbRules] = await Promise.all([
          fbLoadYears(), fbLoadHistRevenue(), fbLoadRotationRules()
        ]);
        if(fbYears&&fbYears.length>0){
          setYears(fbYears);
          localStorage.setItem("agriplan_years",JSON.stringify(fbYears));
        }
        if(fbHistRev&&Object.keys(fbHistRev).length>0){
          saveHistRevCache(fbHistRev);
        }
        if(fbRules&&Object.keys(fbRules).length>0){
          setRotationConfig(fbRules);
        }
      }catch(e){ console.warn("Firebase load failed:",e); }
    }
    loadOnce();

    // Load APH data if it exists
    if(tenantId && token) {
      fetch(`${FIREBASE_URL}/${apBase(tenantId,farmId)}/aphData.json?auth=${token}`)
        .then(r=>r.json()).then(d=>{ if(d) setAphData(d); }).catch(()=>{});
      // Load chemical plantback restrictions written by FieldLog
      fetch(`${FIREBASE_URL}/tenants/${tenantId}/fieldRestrictions.json?auth=${token}`)
        .then(r=>r.json()).then(d=>{ if(d) setFieldRestrictions(d); }).catch(()=>{});
      // Load latest soil test results written by FieldLog
      fetch(`${FIREBASE_URL}/tenants/${tenantId}/fieldSoilTests.json?auth=${token}`)
        .then(r=>r.json()).then(d=>{ if(d) setSoilTests(d); }).catch(()=>{});
      // Load seeding logs from FieldLog (Default Farm) for cross-module display
      (async () => {
        try {
          const DB = FIREBASE_URL;
          const [flFieldsData, flActsData] = await Promise.all([
            fetch(`${DB}/${flBase(tenantId,farmId)}/fields.json?auth=${token}`).then(r=>r.json()),
            fetch(`${DB}/${flBase(tenantId,farmId)}/activities.json?auth=${token}`).then(r=>r.json()),
          ]);
          // Build fieldId → name map
          const idToName = {};
          if(flFieldsData) Object.values(flFieldsData).forEach(f => { if(f?.id) idToName[f.id] = f.name; });
          // Filter seeding activities for current year, group by field name
          const yr = new Date().getFullYear();
          const logs = {};
          if(flActsData) Object.values(flActsData).forEach(a => {
            if(a?.type !== "seeding") return;
            const actYr = a.date ? new Date(a.date).getFullYear() : null;
            if(actYr !== yr) return;
            const name = idToName[a.fieldId]; if(!name) return;
            const crops = a.data?.crops?.length > 0 ? a.data.crops :
              (a.data?.crop ? [{crop: a.data.crop, seedRate: a.data.seedRate, variety: a.data.variety}] : []);
            if(!logs[name]) logs[name] = [];
            // Normalise fertilisers (new array format or legacy single-entry)
            const ferts = a.data?.ferts?.length>0 ? a.data.ferts
              : a.data?.fertBlend ? [{blend:a.data.fertBlend==="Custom Blend"?a.data.fertCustom:a.data.fertBlend,rate:a.data.fertRate,total:a.data.totalFert,placement:"Seed-placed"}]
              : [];
            // Normalise inoculants
            const inoculants = a.data?.inoculants?.length>0 ? a.data.inoculants
              : a.data?.inoculantProduct ? [{product:a.data.inoculantProduct,rate:a.data.inoculantRate}]
              : [];
            logs[name].push({
              id: a.id, date: a.date, crops, ferts, inoculants,
              equipment: a.data?.equipment, depth: a.data?.depth, notes: a.notes
            });
          });
          setFlSeedLogs(logs);
        } catch(e) { console.warn("FieldLog seed log load failed:", e.message); }
      })();
      // Load manual field history from Firebase — this is also where AgriScale
      // pushes actual harvested bushels (a `bushels`/`lastUpdated`/`source` on
      // top of the usual crop/yield/acres entry), so actuals ride along with
      // the same crop-rotation/APH-suggestion data AgriPlan already reads
      // here, rather than living in a second parallel node. Live-subscribed
      // (not fetch-once) so a harvest export from AgriScale shows up here
      // without needing to reload this tab — same reasoning as fbWatchFields.
      unsubFieldHistory = fbWatchFieldHistory(d => setFieldHistory(d));
      // Grain marketing contracts (buyer/price/bushels/delivery) live in
      // AgriScale's MARKET tab — this just watches the crop-level revenue
      // summary it mirrors over for the currently active budget year, so
      // it's visible in reports without duplicating contract data entry here.
      unsubContracts = fbWatchContracts(activeYear, d => setContractedByCrop(d));
      // Load tenant crop price elections from Firebase
      fetch(`${FIREBASE_URL}/${apBase(tenantId,farmId)}/cropPrices.json?auth=${token}`)
        .then(r=>r.json()).then(d=>{
          if(!d) return;
          if(Array.isArray(d)){
            // New array format: [{crop, priceGuar, projPrice, coverageLevel}]
            const obj={}; d.forEach(({crop,priceGuar,projPrice,coverageLevel})=>{ if(crop) obj[crop]={priceGuar,projPrice,coverageLevel}; });
            setCropPrices(obj);
          } else if(typeof d==="object"){
            // Legacy object format
            setCropPrices(d);
          }
        }).catch(()=>{});
      // Load tenant crop list from Firebase
      fetch(`${FIREBASE_URL}/${apBase(tenantId,farmId)}/crops.json?auth=${token}`)
        .then(r=>r.json()).then(d=>{ if(Array.isArray(d)&&d.length>0) setTenantCrops(d); }).catch(()=>{});
      // Load tenant-specific expense defaults (replaces hardcoded FA/VT constants)
      fetch(`${FIREBASE_URL}/${apBase(tenantId,farmId)}/expenseDefaults.json?auth=${token}`)
        .then(r=>r.json()).then(d=>{ if(d&&typeof d==="object") setExpenseDefaults(d); }).catch(()=>{});
      fetch(`${FIREBASE_URL}/${apBase(tenantId,farmId)}/cropExpDefaults.json?auth=${token}`)
        .then(r=>r.json()).then(d=>{ if(d&&typeof d==="object") setCropExpDefaults(d); }).catch(()=>{});
    }

    // Real-time listener for fields — fires immediately on connect, then on every change
    try{
      unsubFields = fbWatchFields(activeYear, (fbFields, info)=>{
        if(fbFields&&fbFields.length>0){
          // Skip our own saves (debounce: if we just saved, don't overwrite with stale data)
          // Agri Logix: always load from Firebase (fields start blank, first SSE = source of truth)
          // Standalone: skip first SSE to preserve localStorage-loaded data
          if(!firstLoad || tenantId){
            // Normalise eligibleCrops — restore script may have set it to []
            // giving all crops eligibility by default when not set
            const normalized = fbFields.filter(f=>f && typeof f==="object" && f.income && f.id!=null).map(f=>({
              ...f,
              eligibleCrops: (()=>{ const raw=f.eligibleCrops; const arr=Array.isArray(raw)?raw:raw&&typeof raw==="object"?Object.values(raw):[]; return arr.length>0?arr:(ps.tenantCrops||ALL_CROPS); })()
            }));
            setFields(normalized);
            if(tenantId) saveTenantFieldsCache(tenantId, activeYear, normalized);
          }
          firstLoad = false;
          if(!tenantId){ localStorage.setItem(lsKey(activeYear),JSON.stringify(fbFields)); localStorage.setItem('agriplan_data_version',DATA_VERSION); }
        }
        if(info?.fromServer) fieldsLoadedRef.current = true;
        setDbLoaded(true);
      });
    }catch(e){
      console.warn("Firebase watch failed:",e);
      setDbLoaded(true);
    }

     // Safety net: unblock after 8s even if SSE never fires
    const fallbackTimer = setTimeout(() => {
      fieldsLoadedRef.current = true; // offline: work from the local cache, as before
      setDbLoaded(true);
      if(tenantId){
        setFields(prev => {
          if(prev && prev.length>0) return prev; // already have something (live or cached)
          const cached = loadTenantFieldsCache(tenantId, activeYear);
          return (cached && cached.length>0) ? cached : prev;
        });
      }
    }, 8000);

    return ()=>{ if(unsubFields) unsubFields(); if(unsubFieldHistory) unsubFieldHistory(); if(unsubContracts) unsubContracts(); clearTimeout(fallbackTimer); };
  },[activeYear]);

  const isSavingRef = useRef(false);

  // Keep selectedField in sync when fields array updates (SSE, edits, etc.)
  useEffect(()=>{
    if(!selectedField) return;
    const fresh = fields.find(f=>f.id===selectedField.id);
    if(fresh && JSON.stringify(fresh)!==JSON.stringify(selectedField)) setSelectedField(fresh);
  },[fields]);

  // Restore the last-viewed field/view once fields finish loading after a
  // reload (e.g. a phone lock screen evicting the tab).
  const apUiRestoreDone = useRef(false);
  useEffect(()=>{
    if(apUiRestoreDone.current || fields.length===0) return;
    apUiRestoreDone.current = true;
    const stored = loadApUiState();
    if(stored.fieldCommon){
      const f = fields.find(x=>x.common===stored.fieldCommon);
      if(f){ setSelectedField(f); setMainView("detail"); return; }
    }
    if(stored.mainView && ["history","expenses","harvest","rotationPlan"].includes(stored.mainView)){
      setMainView(stored.mainView);
    }
  },[fields]);

  // Persist the above whenever it changes.
  useEffect(()=>{
    try { localStorage.setItem(AP_UI_KEY, JSON.stringify({fieldCommon:selectedField?.common||null, mainView})); } catch(_){}
  },[AP_UI_KEY, selectedField, mainView]);

  useEffect(()=>{
    if(fields!==null&&fields!==undefined&&fieldsLoadedRef.current){
      if(saveTimer.current) clearTimeout(saveTimer.current);
      setSaveStatus('saving');
      saveTimer.current = setTimeout(()=>{
        isSavingRef.current = true;
        saveFields(activeYear, fields, (status)=>{
          setSaveStatus(status);
          if(status==='saved'){
            setTimeout(()=>{ setSaveStatus('idle'); isSavingRef.current=false; }, 2000);
          } else {
            isSavingRef.current = false;
          }
        });
      }, 800);
    }
  },[fields,activeYear]);

  const switchYear=useCallback(yr=>{if(fieldsLoadedRef.current) saveFields(activeYear,fields);setActiveYear(yr);setFields(tenantId?(loadTenantFieldsCache(tenantId,yr)||[]):loadFields(yr));setSelectedField(null);setMainView("table");setSearchQ("");},[activeYear,fields,tenantId]);
  
   // Retry any queued offline save the moment the browser comes back online —
  // same behavior AgriScale already has.
  useEffect(()=>{
    if(!tenantId) return;
    const retry = () => {
      const q = loadTenantQueue(tenantId, activeYear);
      if(!q) return;
      setSaveStatus('pushing');
      fbSaveFields(activeYear, q.fields)
        .then(()=>{ clearTenantQueue(tenantId, activeYear); setSaveStatus('saved'); setTimeout(()=>setSaveStatus('idle'),2000); })
        .catch(()=>setSaveStatus('queued'));
    };
    window.addEventListener('online', retry);
    return ()=>window.removeEventListener('online', retry);
  },[tenantId,activeYear]);
 
  const createYear=useCallback((newYr,mode,copyFromYr)=>{
    const src=mode==="copy"?(tenantId?[...fields]:loadFields(copyFromYr)):[];
    // Always blank the crop when creating a new year — user selects crops fresh
    const newFields=src.map(f=>({...f,id:`f${Date.now()}${Math.floor(Math.random()*9999)}`,crop:"",expenseOverrides:{}}));
    saveFields(newYr,newFields);
    const updatedYears=[...years,newYr].sort();
    saveYears(updatedYears);
    setYears(updatedYears);
    setShowNewYear(false);
    saveFields(activeYear,fields);
    setActiveYear(newYr);
    setFields(newFields);
    setSelectedField(null);
    setMainView("table");
  },[years,activeYear,fields]);

  // Bulk version of FieldHistoryTab's single-field handlePlant — applies a
  // crop plan to several fields for next year in one pass instead of one
  // read-modify-write cycle per field (which would race against itself if
  // called in a loop). Field identity is common+fieldNum, not id — createYear
  // regenerates every field's id when it copies a year forward, so id can't
  // be used to match across years the way it can within one year.
  const applyRotationPlan=useCallback((planByField)=>{
    if(!planByField||planByField.length===0) return;
    const ny=String(+activeYear+1);
    const doApply=()=>{
      try{
        const raw=localStorage.getItem('agriplan_fields_'+ny);
        if(!raw) return;
        const savedFields=JSON.parse(raw);
        const updated=savedFields.map(f=>{
          const p=planByField.find(x=>x.common===f.common&&x.fieldNum===f.fieldNum)
            || planByField.find(x=>x.common===f.common&&Math.abs(x.acres-f.acres)<1);
          return p?{...f,crop:p.crop}:f;
        });
        localStorage.setItem('agriplan_fields_'+ny,JSON.stringify(updated));
        fbSaveFields(ny,updated).catch(()=>{});
      }catch(e){ console.warn('applyRotationPlan error:',e); }
      switchYear(ny);
    };
    if(!years.includes(ny)){
      createYear(ny,'copy',activeYear);
      setTimeout(doApply,600);
    }else{
      doApply();
    }
  },[activeYear,years,switchYear,createYear]);

  const deleteYear=useCallback((yr)=>{
    if(years.length<=1){alert("Cannot delete the only year.");return;}
    // Remove from years list
    const updatedYears=years.filter(y=>y!==yr);
    saveYears(updatedYears);
    setYears(updatedYears);
    // Clear localStorage for this year (standalone only)
    if(!ps.isAgriLogixTenant){ try{ localStorage.removeItem(lsKey(yr)); }catch{} }
    // Switch to most recent remaining year
    const switchTo=updatedYears[updatedYears.length-1];
    setActiveYear(switchTo);
    setFields(loadFields(switchTo));
    setSelectedField(null);
    setMainView("table");
  },[years]);
  const filtered=useMemo(()=>{let fs=fields;if(entityFilter!=="all")fs=fs.filter(f=>f.entity===entityFilter);if(searchQ){const q=searchQ.toLowerCase();fs=fs.filter(f=>f.common?.toLowerCase().includes(q)||f.farm?.toLowerCase().includes(q)||f.crop?.toLowerCase().includes(q)||f.legal?.toLowerCase().includes(q));}return fs;},[fields,entityFilter,searchQ]);
  const totals=useMemo(()=>filtered.reduce((a,f)=>{const c=calc(f);return{acres:a.acres+f.acres,revenue:a.revenue+c.revenue,guarantee:a.guarantee+c.guarantee,expenses:a.expenses+c.expenses,net:a.net+c.net};},{acres:0,revenue:0,guarantee:0,expenses:0,net:0}),[filtered]);
  // Grain marketing contracts (AgriScale) aren't tied to specific fields, so
  // unlike `totals` above this isn't filtered by entity/search — it's always
  // the farm's whole contracted position, same scope AgriScale's MARKET tab
  // itself shows it in.
  const contractedTotals=useMemo(()=>{
    const vals=Object.values(contractedByCrop||{});
    return {
      bu: vals.reduce((s,v)=>s+(parseFloat(v?.contractedBu)||0),0),
      revenue: vals.reduce((s,v)=>s+(parseFloat(v?.contractedRevenue)||0),0),
    };
  },[contractedByCrop]);
  const farmGroups=useMemo(()=>{const g={};filtered.forEach(f=>{const k=`${f.entity}::${f.farm}`;if(!g[k])g[k]={entity:f.entity,farm:f.farm,fields:[]};g[k].fields.push(f);});const cmp=(a,b)=>(a||"").localeCompare(b||"",undefined,{numeric:true,sensitivity:"base"});const groups=Object.values(g);groups.forEach(grp=>grp.fields.sort((a,b)=>cmp(a.common,b.common)));groups.sort((a,b)=>cmp(a.farm,b.farm)||cmp(a.entity,b.entity));return groups;},[filtered]);
  // Farm-wide budget-overrun check (all fields, not just the currently
  // filtered/searched subset FieldsTable's own copy of this same math uses)
  // — mirrored to Firebase so Home's needs-attention feed can show it without
  // duplicating AgriPlan's expense-rate engine (calc/getRate/_expRates/
  // _cropRates, all of which are only fully set up here). calc/calcActual
  // read straight off each field object, so this works regardless of which
  // role is currently looking at AgriPlan — the mirror stays fresh even if
  // no owner/manager has this tab open; only the DISPLAY on Home is gated by
  // canViewCosts, same as every other $ figure in this app.
  const overBudgetAll=useMemo(()=>{
    return fields.map(f=>{const c=calc(f);const a=calcActual(f);return a&&a.total>c.expenses?{common:f.common,variance:a.total-c.expenses}:null;})
      .filter(Boolean).sort((x,y)=>y.variance-x.variance);
  },[fields]);
  useEffect(()=>{
    if(!tenantId||!token) return;
    const payload={
      count:overBudgetAll.length,
      totalOver:overBudgetAll.reduce((s,o)=>s+o.variance,0),
      top:overBudgetAll.slice(0,5),
      lastUpdated:new Date().toISOString(),
    };
    fetch(`${FIREBASE_URL}/${apBase(tenantId,farmId)}/budgetAlerts/${activeYear}.json?auth=${token}`,{
      method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload),
    }).catch(()=>{});
  },[overBudgetAll,tenantId,token,farmId,activeYear]);
  const pushUndo = useCallback((prev)=>{
    undoStack.current=[...undoStack.current.slice(-19),prev]; // keep last 20
    setCanUndo(true);
  },[]);
  const handleUndo = useCallback(()=>{
    if(undoStack.current.length===0) return;
    const prev=undoStack.current.pop();
    setFields(prev);
    if(undoStack.current.length===0) setCanUndo(false);
  },[]);
  const updateField=useCallback((id,upd)=>setFields(p=>{pushUndo(p);return p.map(f=>f.id===id?{...f,...upd}:f);}),[pushUndo]);
  const updateIncome=useCallback((id,k,v)=>setFields(p=>{pushUndo(p);return p.map(f=>f.id===id?{...f,income:{...f.income,[k]:+v}}:f);}),[pushUndo]);
  const updateExpense=useCallback((id,k,v)=>setFields(p=>{pushUndo(p);return p.map(f=>f.id===id?{...f,expenseOverrides:{...(f.expenseOverrides||{}),[k]:+v}}:f);}),[pushUndo]);
  const resetExpense=useCallback((id,k)=>setFields(p=>p.map(f=>{if(f.id!==id)return f;const ov={...(f.expenseOverrides||{})};delete ov[k];return{...f,expenseOverrides:ov};})),[]);
  // Actual $ spent per category, for the active year's field record — distinct
  // from expenseOverrides (which change the PROJECTED $/ac rate). This is real
  // money actually spent, entered as a total dollar figure per category so it
  // reads the way a grower actually tracks spend ("I spent $12k on seed here"),
  // not a rate they'd have to back-calculate.
  const updateActualExpense=useCallback((id,k,v)=>setFields(p=>{pushUndo(p);return p.map(f=>f.id===id?{...f,actualExpenses:{...(f.actualExpenses||{}),[k]:v===""?undefined:+v}}:f);}),[pushUndo]);
  // Replaces the whole actualExpenses map at once — used by the "enter one
  // total, split it across categories" quick-entry tool in the Expenses tab,
  // so growers don't have to hand-type 18 category amounts to get a real
  // actual-vs-projected picture.
  // Farm-wide actual-expense entry (FarmExpensesView's "Actual" mode) — same
  // mechanism as applying a projected budget total (top Expenses screen):
  // enter one total $ for the whole entity, divide by that entity's acres to
  // get a $/ac rate, then scale that rate back out to real $ per field by
  // that field's own acres. Writes to actualExpenses (real $) instead of
  // expenseOverrides (a projected rate).
  const applyActualExpenses=useCallback((entity,rates)=>{
    setFields(p=>{
      pushUndo(p);
      return p.map(f=>{
        if(f.entity!==entity) return f;
        const upd={...(f.actualExpenses||{})};
        Object.entries(rates).forEach(([k,rate])=>{ upd[k]=Math.round(rate*f.acres*100)/100; });
        return{...f,actualExpenses:upd};
      });
    });
  },[pushUndo]);
  // Manual actual-bushels entry (per field) — writes into the same
  // fieldHistory[common][year] record AgriScale pushes into (marked
  // source:"manual" so the UI can label it), so every downstream reader
  // (reports, Home, calcFieldActuals) just works regardless of where the
  // number came from.
  const saveActualBushels=useCallback((common,year,bushelsStr)=>{
    const bu=parseFloat(bushelsStr);
    const acres=fields.find(f=>f.common===common)?.acres||0;
    const yearData={...(fieldHistory[common]?.[year]||{})};
    if(!bu||bu<=0){ delete yearData.bushels; delete yearData.yieldPerAc; delete yearData.source; delete yearData.lastUpdated; }
    else{ yearData.bushels=bu; yearData.yieldPerAc=acres>0?+(bu/acres).toFixed(2):undefined; yearData.source="manual"; yearData.lastUpdated=new Date().toISOString(); }
    const updated={...fieldHistory,[common]:{...(fieldHistory[common]||{}),[year]:yearData}};
    setFieldHistory(updated);
    if(tenantId&&token) fetch(`${FIREBASE_URL}/${apBase(tenantId,farmId)}/fieldHistory.json?auth=${token}`,{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify(updated)}).catch(()=>{});
  },[fieldHistory,fields,tenantId,token,farmId]);
  // Farm-wide bulk harvest entry (FarmHarvestView) — same total-÷-acres
  // mechanism as farm-wide expenses: enter total bushels for one crop across
  // an entity, split across every field growing that crop, proportional to
  // acres.
  const applyHarvest=useCallback((updates)=>{ // {common: bushels}
    const now=new Date().toISOString();
    const merged={...fieldHistory};
    Object.entries(updates).forEach(([common,bu])=>{
      const acres=fields.find(f=>f.common===common)?.acres||0;
      merged[common]={...(merged[common]||{}),[activeYear]:{...(merged[common]?.[activeYear]||{}),bushels:bu,yieldPerAc:acres>0?+(bu/acres).toFixed(2):undefined,source:"manual",lastUpdated:now}};
    });
    setFieldHistory(merged);
    if(tenantId&&token) fetch(`${FIREBASE_URL}/${apBase(tenantId,farmId)}/fieldHistory.json?auth=${token}`,{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify(merged)}).catch(()=>{});
  },[fieldHistory,fields,activeYear,tenantId,token,farmId]);
  // Removes a single crop's entire imported APH history (all years) from one field — for
  // cleaning up a crop that got attributed to the wrong field during an APH import (e.g. a
  // duplicate same-named field that shared the wrong field's aphData bucket before that was
  // fixed). Deletes only that one field+crop sub-path, not the whole aphData tree.
  const deleteAphCrop=useCallback((fieldCommon,crop)=>{
    if(!tenantId||!token) return;
    const url=`${FIREBASE_URL}/${apBase(tenantId,farmId)}/aphData/${encodeURIComponent(fieldCommon)}/${encodeURIComponent(crop)}.json?auth=${token}`;
    fetch(url,{method:"DELETE"})
      .then(()=>{
        setAphData(prev=>{
          if(!prev?.[fieldCommon]?.[crop]) return prev;
          const next={...prev,[fieldCommon]:{...prev[fieldCommon]}};
          delete next[fieldCommon][crop];
          if(Object.keys(next[fieldCommon]).length===0) delete next[fieldCommon];
          return next;
        });
      })
      .catch(e=>console.error(`Failed to remove ${crop} from ${fieldCommon}'s APH history:`,e.message));
  },[tenantId,token,farmId]);
  const deleteField=useCallback(id=>{
    setFields(p=>{
      const remaining=p.filter(f=>f.id!==id);
      // Save immediately — auto-save misses this if remaining is empty
      saveFields(activeYear, remaining, (s)=>setSaveStatus(s));
      // Also remove from FieldLog Default Farm if it was synced there
      const deleted=p.find(f=>f.id===id);
      if(deleted&&tenantId&&token){(async()=>{
        try{
          const DB=FIREBASE_URL;
          const data=await fetch(`${DB}/${flBase(tenantId,farmId)}/fields.json?auth=${token}`).then(r=>r.json());
          if(!data) return;
          const match=Object.entries(data).find(([,f])=>f.name===deleted.common);
          if(match){
            await fetch(`${DB}/${flBase(tenantId,farmId)}/fields/${match[0]}.json?auth=${token}`,{method:"DELETE"});
            console.log(`[SYNC] Deleted "${deleted.common}" from AgriField`);
          }
        }catch(e){console.warn("Delete sync to AgriField failed:",e.message);}
      })();}
      return remaining;
    });
    setSelectedField(null);setMainView("table");
  },[activeYear,tenantId,token]);
  const addField=useCallback(nf=>{
    const field={...nf,id:`f${Date.now()}${Math.floor(Math.random()*9999)}`};
    setFields(p=>[...p,field]);setAddMode(false);setSelectedField(field);setMainView("detail");
    // field.id is assigned synchronously above (before the async FieldLog sync below fires),
    // so callers — e.g. ImportAPHModal creating fields straight from a parsed APH PDF — can
    // use the returned field's id immediately without waiting on the state update.
    // ── Sync to FieldLog — update existing (keep boundary) or add to Default Farm ──
    if(tenantId&&token){(async()=>{
      const DB=FIREBASE_URL;
      const norm=s=>(s||"").trim().toLowerCase();
      try{
        // Get all farm paths (Default + named farms)
        const farmsData=await fetch(`${DB}/tenants/${tenantId}/farms.json?auth=${token}&shallow=true`).then(r=>r.json()).catch(()=>null);
        const farmPaths=[`tenants/${tenantId}/fieldlog`];
        if(farmsData&&typeof farmsData==="object") Object.keys(farmsData).forEach(id=>farmPaths.push(`tenants/${tenantId}/farms/${id}/fieldlog`));
        // Search all farms for existing field by name
        let matchPath=null, matchKey=null, matchField=null;
        for(const p of farmPaths){
          const d=await fetch(`${DB}/${p}/fields.json?auth=${token}`).then(r=>r.json()).catch(()=>null);
          if(!d) continue;
          const entry=Object.entries(d).find(([,f])=>norm(f?.name)===norm(field.common));
          if(entry){ matchPath=p; matchKey=entry[0]; matchField=entry[1]; break; }
        }
        if(matchField){
          // Field exists — update info but KEEP boundary, lat/lng, and all other FieldLog data
          const updated={
            ...matchField,                              // preserve everything (boundary, activities, etc.)
            acres: String(field.acres||matchField.acres||""),
            legalDesc: field.legal||matchField.legalDesc||"",
            notes: field.farm ? `Farm: ${field.farm}` : (matchField.notes||""),
          };
          await fetch(`${DB}/${matchPath}/fields/${matchKey}.json?auth=${token}`,{
            method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify(updated)
          });
          console.log(`[SYNC] Updated "${field.common}" in AgriField — boundary preserved`);
        } else {
          // Not found anywhere — add to Default Farm
          const flId=`fl${Date.now()}${Math.floor(Math.random()*9999)}`;
          await fetch(`${DB}/${flBase(tenantId,farmId)}/fields/${flId}.json?auth=${token}`,{
            method:"PUT",headers:{"Content-Type":"application/json"},
            body:JSON.stringify({id:flId,name:field.common,acres:String(field.acres||""),legalDesc:field.legal||"",notes:field.farm?`Farm: ${field.farm}`:"",boundary:[]})
          });
          console.log(`[SYNC] "${field.common}" → AgriField Default Farm (new)`);
        }
      }catch(e){console.warn("AgriPlan→AgriField sync failed:",e.message);}
    })();}
    return field;
  },[tenantId,token]);
  const selectField=f=>{setSelectedField(typeof f==="object"?f:fields.find(x=>x.id===f)||null);setMainView("detail");setAddMode(false);};

  return(<div style={{display:"flex",flexDirection:"column",height:"100vh",background:"#f1f5eb",color:"#1a3010",fontFamily:"'Barlow',sans-serif",overflow:"hidden"}}>
    <div style={{height:"4px",flexShrink:0,background:"linear-gradient(90deg, #4FA95C, #C9A227)"}}/>
    {showRulesEditor&&<RotationRulesEditor onClose={()=>setShowRulesEditor(false)}/>}
    {!dbLoaded&&<div style={{position:"fixed",inset:0,background:"rgba(241,245,235,0.92)",zIndex:9999,display:"flex",alignItems:"center",justifyContent:"center",flexDirection:"column",gap:12}}>
      <div style={{fontSize:28}}>🌾</div>
      <div style={{fontFamily:"'Playfair Display',serif",fontSize:18,color:"#2a5a18"}}>Loading AgriPlan...</div>
      <div style={{fontSize:12,color:"#7a9260"}}>Syncing with database</div>
    </div>}
    {showNewYear&&<NewYearModal existingYears={years} onConfirm={createYear} onClose={()=>setShowNewYear(false)}/> }
    {showPricesEditor&&<CropPricesModal
      tenantId={tenantId} token={token} farmId={farmId}
      tenantCrops={tenantCrops} cropPrices={cropPrices}
      onSave={p=>setCropPrices(p)}
      onClose={()=>setShowPricesEditor(false)}/>}
    {showCropsMgr&&<ManageCropsModal
      tenantId={tenantId} token={token} farmId={farmId} tenantCrops={tenantCrops}
      onSave={crops=>setTenantCrops(crops)}
      onClose={()=>setShowCropsMgr(false)}/>}
    {showRatesEditor&&<ExpenseDefaultsModal
      tenantId={tenantId} token={token} farmId={farmId}
      expenseDefaults={expenseDefaults} cropExpDefaults={cropExpDefaults}
      onSave={(base,crops)=>{ setExpenseDefaults(base); setCropExpDefaults(crops); }}
      onClose={()=>setShowRatesEditor(false)}/>}
    {showImportAPH&&<ImportAPHModal tenantId={tenantId} token={token} farmId={farmId} fields={fields} onCreateField={addField} onUpdateField={updateField} onClose={()=>setShowImportAPH(false)} onImported={(data)=>{setAphData(data);setShowImportAPH(false);}}/>}
    {showImportWorkbook&&isFlatAcreTenant(tenantId)&&<ImportWorkbookModal tenantId={tenantId} token={token} onClose={()=>setShowImportWorkbook(false)}/>}
    {/* Header */}
    <div style={{background:"#1e3a18",borderBottom:"1px solid #2a5020",padding:"0 20px",display:"flex",alignItems:"center",gap:16,height:56,boxSizing:"border-box",flexShrink:0}}>
      <span style={{fontFamily:"'Playfair Display',serif",fontSize:19,color:"#c8e8a0",letterSpacing:0.5}}>🌾 AgriPlan</span>
      <span style={{fontSize:10,color:"#7aaa60",borderLeft:"1px solid #3a6020",paddingLeft:12,textTransform:"uppercase",letterSpacing:1.5}}>Farm Income &amp; Expense Planner</span>
      {/* Year switcher */}
      <div style={{display:"flex",alignItems:"center",background:"rgba(255,255,255,0.08)",borderRadius:6,padding:"2px 4px",gap:2}}>
        {years.map(yr=>(
          <div key={yr} style={{display:"flex",alignItems:"center",borderRadius:4,background:yr===activeYear?"#4a9030":"transparent",transition:"background 0.15s"}}>
            <button onClick={()=>switchYear(yr)}
              style={{padding:"3px 10px",border:"none",cursor:"pointer",fontSize:12,fontWeight:yr===activeYear?700:400,
                background:"transparent",color:yr===activeYear?"#e8fce0":"#8ac870",
                fontFamily:"'IBM Plex Mono',monospace",borderRadius:4}}>
              {yr}
            </button>
            {years.length>1&&(
              <button onClick={()=>{if(window.confirm(`Delete the ${yr} plan? This cannot be undone.`)) deleteYear(yr);}}
                title={`Delete ${yr} plan`}
                style={{padding:"1px 4px",border:"none",background:"transparent",cursor:"pointer",
                  color:yr===activeYear?"rgba(255,255,255,0.4)":"rgba(255,255,255,0.2)",fontSize:10,lineHeight:1,
                  borderRadius:3}}
                onMouseEnter={e=>e.currentTarget.style.color="#ff9090"}
                onMouseLeave={e=>e.currentTarget.style.color=yr===activeYear?"rgba(255,255,255,0.4)":"rgba(255,255,255,0.2)"}>
                ✕
              </button>
            )}
          </div>
        ))}
        <button onClick={()=>setShowNewYear(true)}
          title="Start a new plan year"
          style={{padding:"3px 8px",borderRadius:4,border:"1px dashed rgba(255,255,255,0.3)",cursor:"pointer",fontSize:13,
            background:"transparent",color:"#7aaa60",marginLeft:2,lineHeight:1}}>
          +
        </button>
      </div>
      <div style={{marginLeft:"auto",display:"flex",gap:8,alignItems:"center"}}>
        {canUndo&&<button onClick={handleUndo} title="Undo last change" style={{background:"rgba(255,255,255,0.1)",border:"1px solid rgba(255,255,255,0.2)",borderRadius:4,padding:"4px 10px",color:"#a8d880",fontSize:10,cursor:"pointer",fontFamily:"'Barlow',sans-serif"}}>↩ Undo</button>}
        {saveStatus==='saving'&&<span style={{fontSize:10,color:"#90c870",opacity:0.8}}>⟳ Saving...</span>}
        <button onClick={()=>setShowRulesEditor(true)} style={{background:"rgba(255,255,255,0.1)",border:"1px solid rgba(255,255,255,0.2)",borderRadius:4,padding:"4px 10px",color:"#a8d880",fontSize:10,cursor:"pointer",fontFamily:"'Barlow',sans-serif"}} title="Edit rotation rules">⚙ Rotation Rules</button>
        <button onClick={()=>{setMainView("rotationPlan");setSelectedField(null);setAddMode(false);}} style={{background:mainView==="rotationPlan"?"#2a5a18":"rgba(255,255,255,0.08)",border:"1px solid #3a6028",borderRadius:4,padding:"5px 12px",color:"#a8d880",fontSize:11,cursor:"pointer",fontFamily:"'Barlow',sans-serif"}} title="Plan next year's crop across every field">🌱 Plan Next Year</button>
        {saveStatus==='saved'&&<span style={{fontSize:10,color:"#90e870"}}>✓ Saved</span>}
        {saveStatus==='queued'&&<span style={{fontSize:11,color:"#ffb060",background:"rgba(255,150,50,0.15)",padding:"3px 10px",borderRadius:4,border:"1px solid #ffb060"}} title="Saved on this device — will sync automatically when signal returns">⚠ Offline — saved locally</span>}
        {saveStatus==='error'&&<span style={{fontSize:11,color:"#ff6050",background:"rgba(255,80,50,0.15)",padding:"3px 10px",borderRadius:4,border:"1px solid #ff6050",cursor:"pointer"}} title="Click to retry" onClick={()=>saveFields(activeYear,fields,(s)=>setSaveStatus(s))}>⚠ Save failed — tap to retry</span>}
        <button onClick={()=>{setMainView("table");setSelectedField(null);setAddMode(false);}} style={{background:mainView==="table"&&!addMode?"#2a5a18":"rgba(255,255,255,0.08)",border:"1px solid #3a6028",borderRadius:4,padding:"5px 12px",color:"#a8d880",fontSize:11,cursor:"pointer",fontFamily:"'Barlow',sans-serif"}}>All Fields</button>
        {(!tenantId||aphData||Object.keys(fieldHistory||{}).length>0)&&<button onClick={()=>{setMainView("history");setSelectedField(null);setAddMode(false);}} style={{background:mainView==="history"?"#2a5a18":"rgba(255,255,255,0.08)",border:"1px solid #3a6028",borderRadius:4,padding:"5px 12px",color:"#a8d880",fontSize:11,cursor:"pointer",fontFamily:"'Barlow',sans-serif"}}>📅 History</button>}
        {perms.canViewCosts&&<button onClick={()=>{setMainView("expenses");setSelectedField(null);setAddMode(false);}} style={{background:mainView==="expenses"?"#2a5a18":"rgba(255,255,255,0.08)",border:"1px solid #3a6028",borderRadius:4,padding:"5px 12px",color:"#a8d880",fontSize:11,cursor:"pointer",fontFamily:"'Barlow',sans-serif"}}>💰 Expenses</button>}
        {perms.canViewCosts&&<button onClick={()=>{setMainView("harvest");setSelectedField(null);setAddMode(false);}} style={{background:mainView==="harvest"?"#2a5a18":"rgba(255,255,255,0.08)",border:"1px solid #3a6028",borderRadius:4,padding:"5px 12px",color:"#a8d880",fontSize:11,cursor:"pointer",fontFamily:"'Barlow',sans-serif"}}>🌾 Harvest</button>}
        <button onClick={()=>{setAddMode(true);setMainView("add");setSelectedField(null);}} style={{background:"#4a9030",border:"none",borderRadius:4,padding:"5px 14px",color:"#e8fce0",fontSize:11,cursor:"pointer",fontFamily:"'Barlow',sans-serif"}}>+ Add Field</button>
        {tenantId&&<button onClick={()=>setShowImportAPH(true)} style={{background:"rgba(255,255,255,0.08)",border:"1px solid #3a6028",borderRadius:4,padding:"5px 12px",color:"#a8d880",fontSize:11,cursor:"pointer",fontFamily:"'Barlow',sans-serif"}}>📥 Import APH</button>}
        {isFlatAcreTenant(tenantId)&&<button onClick={()=>setShowImportWorkbook(true)} style={{background:"rgba(255,255,255,0.08)",border:"1px solid #3a6028",borderRadius:4,padding:"5px 12px",color:"#a8d880",fontSize:11,cursor:"pointer",fontFamily:"'Barlow',sans-serif"}}>📥 Import Workbook</button>}
        {tenantId&&perms.canViewCosts&&<button onClick={()=>setShowRatesEditor(true)} style={{background:"rgba(255,255,255,0.08)",border:"1px solid #3a6028",borderRadius:4,padding:"5px 12px",color:"#a8d880",fontSize:11,cursor:"pointer",fontFamily:"'Barlow',sans-serif"}}>⚙️ Rates</button>}
        {tenantId&&<button onClick={()=>setShowCropsMgr(true)} style={{background:"rgba(255,255,255,0.08)",border:"1px solid #3a6028",borderRadius:4,padding:"5px 12px",color:"#a8d880",fontSize:11,cursor:"pointer",fontFamily:"'Barlow',sans-serif"}}>🌾 Crops</button>}
        {tenantId&&perms.canViewCosts&&<button onClick={()=>setShowPricesEditor(true)} style={{background:"rgba(255,255,255,0.08)",border:"1px solid #3a6028",borderRadius:4,padding:"5px 12px",color:"#a8d880",fontSize:11,cursor:"pointer",fontFamily:"'Barlow',sans-serif"}}>💲 Prices</button>}
        {perms.canReport&&<button onClick={()=>exportCSV(filtered,tenantId,farmName,fieldHistory,activeYear,contractedByCrop)} style={{background:"rgba(255,255,255,0.1)",border:"1px solid #4a7a40",borderRadius:4,padding:"5px 12px",color:"#90d898",fontSize:11,cursor:"pointer",fontFamily:"'Barlow',sans-serif"}}>↓ CSV</button>}
        {perms.canReport&&<button onClick={()=>openPrint(fields,"all",tenantId,farmName,fieldHistory,activeYear,contractedByCrop)} title="Prints every field, regardless of the current search/entity filter" style={{background:"rgba(255,255,255,0.1)",border:"1px solid #4a6a7a",borderRadius:4,padding:"5px 12px",color:"#90b8d8",fontSize:11,cursor:"pointer",fontFamily:"'Barlow',sans-serif"}}>🖨 Print All Fields</button>}
      </div>
    </div>

    <div style={{display:"flex",flex:1,overflow:"hidden"}}>
      {/* Sidebar */}
      <div style={{width:235,background:"#e6eed8",borderRight:"1px solid #c8d4b8",overflowY:"auto",flexShrink:0,display:"flex",flexDirection:"column"}}>
        <div style={{display:"flex",gap:4,padding:"8px 10px",borderBottom:"1px solid #c8d4b8"}}>
          {[["all","All"],...([...new Set(fields.map(f=>f.entity))].filter(Boolean).map(e=>[e,e.length>8?e.slice(0,7)+"…":e]))].map(([v,l])=>(<button key={v} onClick={()=>setEntityFilter(v)} style={{flex:1,fontSize:10,padding:"4px 0",borderRadius:3,border:"none",cursor:"pointer",background:entityFilter===v?"#2a7a18":"#eef4e6",color:entityFilter===v?"#ffffff":"#6a8a50",fontWeight:entityFilter===v?700:400,fontFamily:"'Barlow',sans-serif"}}>{l}</button>))}
        </div>
        <div style={{padding:"6px 10px",borderBottom:"1px solid #c8d4b8"}}>
          <input placeholder="🔍 search..." value={searchQ} onChange={e=>setSearchQ(e.target.value)} style={{background:"#ffffff",border:"1px solid #1e3020",borderRadius:4,padding:"4px 8px",color:"#1a7010",fontFamily:"'Barlow',sans-serif",fontSize:11,width:"100%",outline:"none"}}/>
        </div>
        <div style={{overflowY:"auto",flex:1}}>
          {farmGroups.map(g=>{
            const k=`${g.entity}::${g.farm}`;const open=expanded.has(k);
            const acres=g.fields.reduce((s,f)=>s+f.acres,0);const hasOv=g.fields.some(f=>Object.keys(f.expenseOverrides||{}).length>0);
            return(<div key={k}>
              <div onClick={()=>setExpanded(p=>{const n=new Set(p);n.has(k)?n.delete(k):n.add(k);return n;})} style={{display:"flex",alignItems:"center",gap:6,padding:"6px 10px",cursor:"pointer",fontSize:10,color:"#1a4010",fontWeight:700,textTransform:"uppercase",letterSpacing:0.8,background:"#e4f0d0",borderBottom:"1px solid #c8d4b8"}}>
                <span style={{fontSize:8}}>{open?"▾":"▸"}</span>
                <span style={{flex:1}}>{g.farm}</span>
                {hasOv&&<span title="One or more fields have custom expense overrides" style={{color:"#8a6010",fontSize:9}}>★</span>}
                <span style={{color:"#2a5020",fontSize:9,fontWeight:600}}>{acres.toFixed(0)}ac</span>
              </div>
              {open&&g.fields.map(f=>{const act=selectedField&&f.id===selectedField.id;const inelig=isFieldCropFlagged(f,fieldHistory);const hasOv=Object.keys(f.expenseOverrides||{}).length>0;
                return(<div key={f.id} onClick={()=>selectField(f)} style={{display:"flex",alignItems:"center",gap:5,padding:"5px 10px 5px 18px",cursor:"pointer",fontSize:11,background:act?"#d4ecc0":"transparent",color:act?"#1a7010":"#527a38",borderLeft:`2px solid ${act?"#3a9020":"transparent"}`}}>
                  <span style={{width:6,height:6,borderRadius:"50%",background:inelig?"#c02020":"#3a9020",flexShrink:0}}/>
                  <span style={{flex:1,lineHeight:1.3,wordBreak:"break-word"}}>{f.common}{f.fieldNum&&String(f.fieldNum).trim()?<span style={{fontSize:9,color:"#7a9a60",marginLeft:4}}>#{f.fieldNum}</span>:null}</span>
                  {hasOv&&<span title="This field has custom expense overrides — see Expenses tab to review or reset" style={{color:"#8a6010",fontSize:9}}>★</span>}
                  <span style={{fontSize:9,color:"#7a9260",flexShrink:0}}>{f.acres.toFixed(0)}ac</span>
                </div>);
              })}
            </div>);
          })}
        </div>
        {/* Crop breakdown */}
        <div style={{borderTop:"1px solid #c8d4b8",padding:"8px 10px"}}>
          <div style={{fontSize:9,color:"#3a7028",textTransform:"uppercase",letterSpacing:0.8,marginBottom:5}}>Crop Acres (filtered)</div>
          {(()=>{const cm={};filtered.forEach(f=>{cm[f.crop]=(cm[f.crop]||0)+f.acres;});return Object.entries(cm).sort((a,b)=>b[1]-a[1]).slice(0,7).map(([c,ac])=>(<div key={c} style={{display:"flex",justifyContent:"space-between",fontSize:10,color:"#527a38",padding:"1px 0"}}><span>{c}</span><span style={{color:"#7a9260"}}>{ac.toFixed(0)}</span></div>));})()}
        </div>
      </div>

      {/* Main content */}
      <div style={{flex:1,overflowY:"auto",padding:20,background:"#f1f5eb",position:"relative"}}>
        <div aria-hidden="true" style={{position:"absolute",right:"-70px",bottom:"-70px",width:"320px",height:"320px",backgroundImage:"url(/icons/icon-512.png)",backgroundSize:"contain",backgroundRepeat:"no-repeat",opacity:0.045,pointerEvents:"none"}}/>
        {/* Summary strip */}
        <div style={{display:"grid",gridTemplateColumns:`repeat(${contractedTotals.bu>0?6:5},1fr)`,gap:10,marginBottom:20}}>
          <SCard label="Acres" val={totals.acres.toFixed(0)+" ac"} color="#2a7010" sub={`${filtered.length} field units`}/>
          {perms.canViewCosts
            ? <SCard label="Projected Revenue" val={f$(totals.revenue)} color="#1a7010" sub={`$${f2(totals.revenue/(totals.acres||1))}/ac avg`}/>
            : <SCard label="Projected Revenue" val={REDACTED} color="#1a7010" sub="restricted"/>}
          {perms.canViewInsurance
            ? <SCard label="Ins. Guarantee" val={f$(totals.guarantee)} color="#7a6010" sub={`$${f2(totals.guarantee/(totals.acres||1))}/ac avg`}/>
            : <SCard label="Ins. Guarantee" val={REDACTED} color="#7a6010" sub="restricted"/>}
          {perms.canViewCosts
            ? <SCard label="Total Expenses" val={f$(totals.expenses)} color="#c05010" sub={`$${f2(totals.expenses/(totals.acres||1))}/ac avg`}/>
            : <SCard label="Total Expenses" val={REDACTED} color="#c05010" sub="restricted"/>}
          {perms.canViewCosts
            ? <SCard label="Net Income" val={f$(totals.net,true)} color={totals.net>=0?"#1a7010":"#c02020"} sub="revenue − expenses"/>
            : <SCard label="Net Income" val={REDACTED} color="#6a8a50" sub="restricted"/>}
          {contractedTotals.bu>0&&(perms.canViewCosts
            ? <SCard label="Contracted Revenue" val={f$(contractedTotals.revenue)} color="#1e5078" sub={`${contractedTotals.bu.toLocaleString(undefined,{maximumFractionDigits:0})} bu forward-sold`}/>
            : <SCard label="Contracted Revenue" val={REDACTED} color="#1e5078" sub="restricted"/>)}
        </div>
        {addMode?(<AddFieldForm onSave={addField} onCancel={()=>{setAddMode(false);setMainView("table");}}/>)
          :mainView==="history"&&(!tenantId||aphData||Object.keys(fieldHistory||{}).length>0)?(<HistoryView fields={filtered} allFields={fields} onSelectField={id=>{selectField(id);}} aphData={aphData} fieldHistory={fieldHistory} onDeleteAphCrop={deleteAphCrop} tenantId={tenantId} />)
          :mainView==="expenses"&&perms.canViewCosts?(<FarmExpensesView fields={fields} activeYear={activeYear} onApplyExpenses={(entity,rates)=>{pushUndo(fields);setFields(p=>p.map(f=>f.entity===entity?{...f,expenseOverrides:{...(f.expenseOverrides||{}),...rates}}:f));}} onApplyActualExpenses={applyActualExpenses} />)
          :mainView==="harvest"&&perms.canViewCosts?(<FarmHarvestView fields={fields} activeYear={activeYear} fieldHistory={fieldHistory} onApplyHarvest={applyHarvest} />)
          :mainView==="rotationPlan"?(<RotationPlanView fields={fields} fieldHistory={fieldHistory} activeYear={activeYear} fieldRestrictions={fieldRestrictions} soilTests={soilTests} tenantId={tenantId} onApplyPlan={applyRotationPlan} perms={perms} />)
          :mainView==="detail"&&selectedField?(<FieldDetail field={selectedField} onUpdateIncome={updateIncome} onUpdateExpense={updateExpense} onResetExpense={resetExpense} onUpdateActualExpense={updateActualExpense} onSaveActualBushels={saveActualBushels} onUpdate={updateField} onDelete={deleteField} activeYear={activeYear} allFields={fields} years={years} createYear={createYear} switchYear={switchYear} fieldRestrictions={fieldRestrictions} tenantId={tenantId} token={token} fieldHistory={fieldHistory} flSeedLogs={flSeedLogs} perms={perms} onSaveFieldHistory={(common,hist)=>{
            const updated={...fieldHistory,[common]:hist};
            setFieldHistory(updated);
            if(tenantId&&token) fetch(`${FIREBASE_URL}/${apBase(tenantId,farmId)}/fieldHistory.json?auth=${token}`,{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify(updated)}).catch(()=>{});
          }}/>)
          :(<FieldsTable fields={filtered} onSelect={selectField} onExportCSV={()=>exportCSV(filtered,tenantId,farmName,fieldHistory,activeYear,contractedByCrop)} onPrint={()=>openPrint(fields,"all",tenantId,farmName,fieldHistory,activeYear,contractedByCrop)} seedLogs={flSeedLogs} fieldHistory={fieldHistory} activeYear={activeYear} perms={perms}/>)}
      </div>
    </div>
  </div>);
}
