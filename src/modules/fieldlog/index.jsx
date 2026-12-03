import { useState, useEffect, useRef, useCallback } from "react";
import { dbRead, dbWrite, dbSafeWrite, dbListen } from "../../core/firebase.js";
import { obj2arr } from "../../core/helpers.js";
import { getPerms } from "../../core/permissions.js";
import { calcTankMixTotals } from "../../core/fieldlog.js";
import { FIREBASE_URL } from "../../core/config.js";
import { AddActivityModal } from "./components/AddActivityModal.jsx";
import { AddFieldView } from "./components/AddFieldView.jsx";
import { CropRotationView } from "./components/CropRotationView.jsx";
import { FieldDetailView } from "./components/FieldDetailView.jsx";
import { FieldSidebar } from "./components/FieldSidebar.jsx";
import { HomeView } from "./components/HomeView.jsx";
import { ImportFieldsModal } from "./components/ImportFieldsModal.jsx";
import { PendingLoadsModal } from "./components/PendingLoadsModal.jsx";
import { ProductsModal } from "./components/ProductsModal.jsx";
import { ReportsView } from "./components/ReportsView.jsx";
import { SettingsModal } from "./components/SettingsModal.jsx";
import { BUILTIN_CHEM_DATA, PRODUCTS_VERSION, getCropList, setSharedCropList } from "./constants.js";
import { S, T, mkBtn } from "./theme.js";
import { chemAmountInInvUnit, genId, nowLocal } from "./utils.js";

export default function FieldLogModule({ tenantId, token, userProfile, persist: persistToAgriFieldix, farmId, initialAction }){
  // Owner/manager/operator tiering — same shared model as AgriPlan/AgriScale/
  // ServiceLog, see core/permissions.js. Standalone (no tenantId) mode predates
  // accounts entirely, so it stays full-access. The only real $ figures logged
  // in FieldLog are the harvest sale price and its calculated revenue.
  const perms = tenantId ? getPerms(userProfile) : getPerms({ role: "owner" });
const BASE = (!farmId || farmId === "default")
? `tenants/${tenantId}/fieldlog`
: `tenants/${tenantId}/farms/${farmId}/fieldlog`;

// Remembers which screen/field was open so a mobile lock/unlock (which can
// fully reload the page) comes back to where the person actually was
// instead of resetting to the field list. Scoped per tenant+farm.
const FL_UI_KEY = `fl_ui_${tenantId}_${farmId||"default"}`;
const loadFlUiState = () => { try { return JSON.parse(localStorage.getItem(FL_UI_KEY)) || {}; } catch(_) { return {}; } };

const[view,setView] =useState(()=>{
  const v=loadFlUiState().view;
  // Only restore views that don't need a specific field/report id already
  // in hand at mount — those get restored once fields finish loading (see
  // the restore effect below); everything else is safe to jump to directly.
  return (v&&v!=="fieldDetail"&&v!=="reports")?v:"home";
});
const[fields,setFields] =useState([]);
const[tenantCrops,setTenantCrops]=useState([]); // loaded from AgriPlan crop list
setSharedCropList(tenantCrops);
const[showSettings,setShowSettings]=useState(false);
const[showProducts,setShowProducts]=useState(false);
const[products,setProducts]=useState({seeds:[],chemicals:[],fertilizers:[],tankMixPresets:[]});

const lowStockChems = (products.chemicals||[]).filter(c=>c.onHand!==""&&c.onHand!=null&&c.reorderPoint!==""&&c.reorderPoint!=null&&Number(c.onHand)<=Number(c.reorderPoint));
const lowStockChemCount = lowStockChems.length;
const saveProducts = async (newProds) => {
const stamped = {...newProds, _v: PRODUCTS_VERSION};
setProducts(stamped);
skipSSE.current = true;
try { await dbWrite(`${BASE}/products`, stamped, token); } catch(e) { console.warn("Products save failed",e); }
finally { setTimeout(() => { skipSSE.current = false; }, 5000); }
};
const[settings,setSettings]=useState({
agriScaleEnabled:false, agriScaleUrl:"", agriScaleMode:"manual",
agriScaleMatch:"name", showAcres:true, showLegal:true,
farmName:"", operatorName:"", location:"",
});
const[activities,setActs]=useState([]);
const[loading,setLoading]=useState(true);
const[sync,setSync] =useState("idle");
const[activeField,setAF] =useState(null);
const[reportFieldId,setRFId] =useState(null); const[showAdd,setShowAdd] =useState(false);
const[addPrefill,setAddPrefill]=useState(null); // from Home's 🎤 Speak an activity
const[showImport,setShowImport]=useState(false);
const[showPending,setShowPending]=useState(false);
const skipSSE=useRef(false);

const syncDot = {
idle: {bg:"#D8CEBC", label:""},
saving: {bg:"#C07010", label:"Saving…"},
saved: {bg:"#2A5E2A", label:"Saved"},
error: {bg:"#841A18", label:"Save error — will retry"},
offline: {bg:"#E08030", label:"Offline — cached data"},
}[sync] || {bg:"#D8CEBC", label:""};

// ── Load on mount ─────────────────────────────────────────
// Load AgriPlan crop list so FieldLog uses the same crops
useEffect(()=>{
if(!tenantId||!token) return;
fetch(`${FIREBASE_URL}/tenants/${tenantId}/agriPlan/crops.json?auth=${token}`)
.then(r=>r.json()).then(d=>{ if(Array.isArray(d)&&d.length>0) setTenantCrops(d); }).catch(()=>{});
},[tenantId,token]);

useEffect(()=>{
if(!tenantId) return;
dbRead(BASE, token).then(data=>{
if(data){
const f = obj2arr(data.fields||{});
const a = obj2arr(data.activities||{});
const p = data.products || {seeds:[],chemicals:[],fertilizers:[],tankMixPresets:[]};
const s = data.settings || {};
setFields(f); setActs(a);
if(data.settings) setSettings(prev=>({...prev,...s}));
if(data.products) setProducts(prev=>({...prev,...p}));
// Save to local cache for offline use
try{ localStorage.setItem(`fl_cache_${tenantId}_${farmId||"default"}`, JSON.stringify({fields:f,activities:a,products:p,settings:s,_at:Date.now()})); }catch(e){}
}
}).catch(()=>{
// Offline — load from local cache
try{
const raw = localStorage.getItem(`fl_cache_${tenantId}_${farmId||"default"}`);
const cached = raw ? JSON.parse(raw) : null;
if(cached){
const f = Array.isArray(cached.fields) ? cached.fields : obj2arr(cached.fields||{});
const a = Array.isArray(cached.activities) ? cached.activities : obj2arr(cached.activities||{});
setFields(f); setActs(a);
if(cached.products) setProducts(p=>({...p,...cached.products}));
if(cached.settings) setSettings(s=>({...s,...cached.settings}));
setSync("offline");
} else { setSync("error"); }
}catch(e){ setSync("error"); }
}).finally(()=>setLoading(false));
},[tenantId,token]);

// ── Quick Log deep-link (Home's "⚡ Quick Log") — once fields are loaded,
// jump straight to the requested field and open Add Activity for it.
const quickActionDone=useRef(false);
useEffect(()=>{
if(loading||quickActionDone.current) return;
if(initialAction?.type==="addActivity"&&initialAction.fieldId){
const f=fields.find(ff=>ff.id===initialAction.fieldId);
if(f){ setAF(f); setView("fieldDetail"); setAddPrefill(initialAction.prefill||null); setShowAdd(true); }
quickActionDone.current=true;
}
},[loading,fields,initialAction]);

// ── Restore last-viewed field after a reload (e.g. phone lock screen
// evicting the tab) — same idea as the Quick Log deep-link above, just
// restoring from localStorage instead of a Home-dashboard action. Skips if
// a real deep-link is already handling this load.
const uiRestoreDone=useRef(false);
useEffect(()=>{
if(loading||uiRestoreDone.current) return;
uiRestoreDone.current=true;
if(initialAction?.fieldId) return;
const stored=loadFlUiState();
if(stored.activeFieldId){
const f=fields.find(ff=>ff.id===stored.activeFieldId);
if(f){ setAF(f); if(stored.view==="fieldDetail"||stored.view==="reports") setView(stored.view); if(stored.view==="reports"&&stored.reportFieldId) setRFId(stored.reportFieldId); }
}
},[loading,fields,initialAction]);

// Persist the above whenever it changes.
useEffect(()=>{
try { localStorage.setItem(FL_UI_KEY, JSON.stringify({view, activeFieldId:activeField?.id||null, reportFieldId})); } catch(_){}
},[FL_UI_KEY, view, activeField, reportFieldId]);

// ── Real-time listener ────────────────────────────────────
useEffect(()=>{
if(loading||!tenantId) return;
return dbListen(BASE, token, ({data})=>{
if(skipSSE.current||!data) return;
// Only update fields/acts if present — partial snapshots (e.g. products-only write) omit them
const f2 = data.fields ? obj2arr(data.fields) : null;
const a2 = data.activities ? obj2arr(data.activities) : null;
if(f2 !== null) setFields(f2);
if(a2 !== null) setActs(a2);
if(data.settings) setSettings(s=>({...s,...data.settings}));
if(data.products) setProducts(p=>({...p,...data.products}));
if(f2 !== null && a2 !== null) flSaveCache(f2, a2, data.products||{}, data.settings||{});
});
},[loading,tenantId,token]);

// ── Retry queued saves on reconnect ──────────────────────────
useEffect(()=>{
const retry=async()=>{
const q=flLoadQ();
if(!tenantId) return;
setSync("saving");
try{
if(q) await Promise.all([
dbSafeWrite(`${BASE}/fields`, q.data.fields||{}, token),
dbSafeWrite(`${BASE}/activities`, q.data.activities||{}, token),
]);
// Re-fetch fresh data from Firebase after reconnecting
const fresh = await dbRead(BASE, token);
if(fresh){
const f3=obj2arr(fresh.fields||{});
const a3=obj2arr(fresh.activities||{});
setFields(f3); setActs(a3);
if(fresh.settings) setSettings(s=>({...s,...fresh.settings}));
if(fresh.products) setProducts(p=>({...p,...fresh.products}));
flSaveCache(f3,a3,fresh.products||{},fresh.settings||{});
}
flClearQ();
setSync("saved");
}catch{
setSync("error");
}finally{
setTimeout(()=>setSync("idle"),1500);
}
};
window.addEventListener("online",retry);
// Do NOT call retry() on mount
return ()=>window.removeEventListener("online",retry);
},[tenantId,token]);
const FL_QUEUE_KEY = `fl_queue_${tenantId}_${farmId||"default"}`;
const FL_CACHE_KEY = `fl_cache_${tenantId}_${farmId||"default"}`;

const flSaveCache = (fields, acts, prods, sett) => {
try {
localStorage.setItem(FL_CACHE_KEY, JSON.stringify({
fields, activities: acts, products: prods, settings: sett,
_cachedAt: Date.now(),
}));
} catch(e) {}
};
const flLoadCache = () => {
try { const r = localStorage.getItem(FL_CACHE_KEY); return r ? JSON.parse(r) : null; }
catch(e) { return null; }
};
const flSaveQ = d=>{ try{ localStorage.setItem(FL_QUEUE_KEY,JSON.stringify({data:d,savedAt:Date.now()})); }catch(e){} };
const flClearQ = ()=>{ try{ localStorage.removeItem(FL_QUEUE_KEY); }catch(e){} };
const flLoadQ = ()=>{ try{ const r=localStorage.getItem(FL_QUEUE_KEY); return r?JSON.parse(r):null; }catch(e){ return null; } };

const persist=useCallback(async(newFields,newActs)=>{
// Safety guard: never write if we'd be wiping fields/activities that exist in current state
if(fields.length > 0 && newFields.length === 0) { console.warn("FieldLog save blocked: would wipe fields"); return; }
if(activities.length > 0 && newActs.length === 0) { console.warn("FieldLog save blocked: would wipe activities"); return; }
setSync("saving");
skipSSE.current=true;
const fieldsObj = Object.fromEntries(newFields.map(f=>[f.id,f]));
const actsObj = Object.fromEntries(newActs.map(a=>[a.id,a]));
const payload={ fields: fieldsObj, activities: actsObj };
flSaveQ(payload);
try{
// Write to their own sub-paths — never PUT to BASE itself, since that would
// replace the whole node and silently wipe sibling data (products, settings).
await Promise.all([
dbSafeWrite(`${BASE}/fields`, fieldsObj, token),
dbSafeWrite(`${BASE}/activities`, actsObj, token),
]);
flClearQ();
flSaveCache(newFields, newActs, products, settings);
setSync("saved");
}catch{
setSync("error");
}finally{
setTimeout(()=>{ skipSSE.current=false; setSync("idle"); },1500);
}
},[token, BASE, fields, activities]);

// ── Chemical restriction writer ──────────────────────────────────────────────
// Called after any spraying activity is saved — writes plantback data to a shared
// Firebase path that AgriPlan can read when planning crops
const writeChemRestrictions = useCallback(async (activity) => {
if(!tenantId || !token) return;
const field = fields.find(f => f.id === activity.fieldId);
if(!field) return;
// Firebase-safe key from field name
const safeKey = field.name.replace(/[.#$[\]\/]/g, '_').replace(/\s+/g, '_');
const chems = {};
for(const chem of (activity.data?.tankMix || [])){
const chemName = chem.chemical === "Other" ? chem.chemicalName : chem.chemical;
if(!chemName) continue;
// Check built-in data first, then user products library
const builtinPB = BUILTIN_CHEM_DATA[chemName]?.plantback;
const userProduct = (products.chemicals||[]).find(p=>p.name===chemName);
const userPB = userProduct?.plantback?.length
? Object.fromEntries(userProduct.plantback.filter(r=>r.crop&&r.days).map(r=>[r.crop,Number(r.days)]))
: null;
const plantback = builtinPB || userPB;
if(plantback && Object.keys(plantback).length > 0){
chems[chemName] = { date: activity.date, plantback };
}
}
if(Object.keys(chems).length === 0) return;
try{
// Merge with existing — keep most recent application date per chemical
const path = `tenants/${tenantId}/fieldRestrictions/${safeKey}`;
const existing = await dbRead(path, token).catch(()=>null);
const merged = { fieldName: field.name, chemicals: {...(existing?.chemicals||{})} };
for(const [chemName, data] of Object.entries(chems)){
const exDate = merged.chemicals[chemName]?.date;
if(!exDate || new Date(data.date) >= new Date(exDate)){
merged.chemicals[chemName] = data;
}
}
await dbWrite(path, merged, token);
}catch(e){ console.warn("Chem restriction write failed:", e); }
}, [tenantId, token, fields, products]);

// ── Chemical inventory usage writer ───────────────────────────────────────────
// Called only when a spraying activity is first created (not on edit, to avoid
// double-decrementing an already-applied amount) — subtracts the actual
// amount applied from each chemical's on-hand stock in the Products Library.
// Only touches chemicals that have on-hand tracking turned on (onHand set);
// chemicals with no inventory numbers entered are left alone.
const applyChemInventoryUsage = useCallback((activity) => {
const d = activity.data||{};
if(!(d.tankMix||[]).length) return;
const sprayField = fields.find(f => f.id === activity.fieldId);
const sprayAcres = parseFloat(sprayField?.acres)||0;
const { items: tmTotals } = calcTankMixTotals(d.tankMix, sprayAcres, d.waterVol, d.spotSpray ? d.actualGal : undefined);
let changed = false;
const updatedChems = (products.chemicals||[]).map(c=>({...c}));
d.tankMix.forEach((chem, i) => {
const chemName = chem.chemical === "Other" ? chem.chemicalName : chem.chemical;
if(!chemName) return;
const product = updatedChems.find(c=>c.name===chemName);
if(!product || product.onHand===""||product.onHand==null) return;
const amt = chemAmountInInvUnit(tmTotals[i], product.invUnit||"gal");
if(amt==null || amt<=0) return;
product.onHand = Math.max(0, Number(product.onHand)-amt);
changed = true;
});
if(changed) saveProducts({...products, chemicals: updatedChems});
}, [fields, products]);

// ── Soil test mirror writer ───────────────────────────────────────────────────
// Called after any soilTest activity is saved — writes the latest reading to a
// shared Firebase path that AgriPlan can read for fertility warnings when planning crops
const writeSoilTestMirror = useCallback(async (activity) => {
if(!tenantId || !token) return;
const field = fields.find(f => f.id === activity.fieldId);
if(!field) return;
const d = activity.data || {};
if(!d.ph && !d.phosphorus && !d.potassium && !d.organicMatter) return;
const safeKey = field.name.replace(/[.#$[\]\/]/g, '_').replace(/\s+/g, '_');
try{
const path = `tenants/${tenantId}/fieldSoilTests/${safeKey}`;
const existing = await dbRead(path, token).catch(()=>null);
// Only overwrite if this test is same-or-newer than what's already mirrored
if(existing?.date && new Date(activity.date) < new Date(existing.date)) return;
const merged = {
fieldName: field.name, date: activity.date,
ph: d.ph||null, phosphorus: d.phosphorus||null, potassium: d.potassium||null,
organicMatter: d.organicMatter||null, lab: d.lab||null,
};
await dbWrite(path, merged, token);
}catch(e){ console.warn("Soil test mirror write failed:", e); }
}, [tenantId, token, fields]);

// ── Mutations ─────────────────────────────────────────────
const addField=(f)=>{
const nf=[...fields,f]; setFields(nf); persist(nf,activities); setView("home");
// ── Sync to AgriPlan (current year) ─────────────────────────────────────
if(tenantId&&token){(async()=>{
const DB=FIREBASE_URL;
const yr=new Date().getFullYear().toString();
const apPath=`tenants/${tenantId}/agriPlan/fields/${yr}`;
try{
const data=await fetch(`${DB}/${apPath}.json?auth=${token}`).then(r=>r.json());
const existing=data?Object.values(data):[];
const norm2 = s => (s||"").trim().toLowerCase();
if(existing.some(x=>norm2(x.common)===norm2(f.name))) return;
const apId=`f${Date.now()}${Math.floor(Math.random()*9999)}`;
const apField={
id:apId,common:f.name,farm:"",entity:"",
legal:f.legalDesc||"",fieldNum:"",
acres:+(f.acres)||0,crop:"",
eligibleCrops:[],
income:{bushelGuarantee:0,priceGuarantee:0,bushelProjection:0,currentPrice:0},
expenseOverrides:{}
};
const idx=data?Object.keys(data).length:0;
await fetch(`${DB}/${apPath}/${idx}.json?auth=${token}`,{
method:"PUT",headers:{"Content-Type":"application/json"},
body:JSON.stringify(apField)
});
console.log(`[SYNC] "${f.name}" → AgriPlan ${yr}`);
}catch(e){console.warn("AgriField→AgriPlan sync failed:",e.message);}
})();}
};
const importFields=(imported)=>{
const nf=[...fields,...imported]; setFields(nf); persist(nf,activities);
};
const updateField=(id,u)=>{
const nf=fields.map(f=>f.id===id?{...f,...u}:f); setFields(nf); persist(nf,activities);
};
const addActivity=(a)=>{
const na=[...activities,a]; setActs(na); persist(fields,na);
if(a.type==="spraying"){ writeChemRestrictions(a); applyChemInventoryUsage(a); }
if(a.type==="soilTest") writeSoilTestMirror(a);
};
const editActivity=(a)=>{
const na=activities.map(x=>x.id===a.id?a:x); setActs(na); persist(fields,na);
if(a.type==="spraying") writeChemRestrictions(a);
if(a.type==="soilTest") writeSoilTestMirror(a);
};
const delActivity=(id)=>{
const na=activities.filter(a=>a.id!==id); setActs(na); persist(fields,na);
};
const deleteField=(id)=>{
const nf=fields.filter(f=>f.id!==id);
const na=activities.filter(a=>a.fieldId!==id);
setFields(nf); setActs(na); persist(nf,na); setView("home");
};

// ── AgriScale integration ────────────────────────────────────────
const [pendingLoads,setPendingLoads]=useState([]);
const [agriBins,setAgriBins] =useState({});
const seenLoadIds = useRef(new Set());
const agriSSERef = useRef(null);

const parseAgriDate=(dateStr,timeStr)=>{
try{
const yr=new Date().getFullYear();
const d=new Date(`${dateStr}, ${yr} ${timeStr||"12:00 PM"}`);
if(isNaN(d.getTime())) return nowLocal();
return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}T${String(d.getHours()).padStart(2,"0")}:${String(d.getMinutes()).padStart(2,"0")}`;
}catch{ return nowLocal(); }
};
const loadToBu=(load)=>load.grainBushelLbs>0?Math.round(load.net/load.grainBushelLbs):load.net;
const loadToAct=(load,fieldId,binName)=>({
id:genId(),fieldId,type:"harvest",
date:parseAgriDate(load.date,load.timeOnly||load.time),
data:{
crop:load.grainName?load.grainName.charAt(0)+load.grainName.slice(1).toLowerCase():"",
totalBushels:String(loadToBu(load)),
deliveredTo:binName||`Farm Storage — Bin ${load.binId}`,
equipment:"Grain Cart",
},
notes:`AgriScale Load #${load.id}${load.operator?` · ${load.operator}`:""}${load.truckColor?` · ${load.truckColor} truck`:""}`,
});
const groupToAct=(g,fieldId)=>({
id:genId(),fieldId,type:"harvest",
date:parseAgriDate(g.date,""),
data:{
crop:g.crop?g.crop.charAt(0)+g.crop.slice(1).toLowerCase():"",
totalBushels:String(Math.round(g.totalBu)),
deliveredTo:"Farm Storage",
equipment:"Grain Cart",
},
notes:`AgriScale import · ${g.loadCount} load${g.loadCount!==1?"s":""} · ${Math.round(g.totalBu).toLocaleString()} bu total`,
});
const matchField=(agriName)=>{
const n=(agriName||"").toLowerCase().trim();
return fields.find(f=>{const fn=f.name.toLowerCase().trim();return fn===n||n.includes(fn)||fn.includes(n);});
};

const processAgriData=useCallback((data)=>{
if(!data) return;
const binMap={};
Object.values(data.bins||{}).forEach(b=>{ if(b.id) binMap[b.id]=b.name; });
setAgriBins(binMap);

// Find new load IDs across all fields
const newByField={}; // agriFieldName → { name, acres, crop, totalBu, loadCount, loadIds, date }
Object.values(data.fields||{}).forEach(af=>{
Object.values(af.loads||{}).forEach(load=>{
if(!seenLoadIds.current.has(load.id)){
if(seenLoadIds.current.size>0){
const key=af.name;
if(!newByField[key]) newByField[key]={
_agriFieldName:af.name, _agriFieldAcres:af.acres,
crop:load.grainName||"", totalBu:0, loadCount:0, loadIds:[], date:load.date,
};
newByField[key].totalBu += loadToBu(load);
newByField[key].loadCount += 1;
newByField[key].loadIds.push(load.id);
// Keep latest date
newByField[key].date = load.date;
}
seenLoadIds.current.add(load.id);
}
});
});

const newGroups=Object.values(newByField);
if(!newGroups.length) return;

if(settings.agriScaleMode==="auto"){
const toAdd=[];
newGroups.forEach(g=>{
const mf=matchField(g._agriFieldName);
if(mf) toAdd.push(groupToAct(g,mf.id));
else setPendingLoads(p=>[...p,g]);
});
if(toAdd.length){ const na=[...activities,...toAdd]; setActs(na); persist(fields,na); }
} else {
setPendingLoads(p=>[...p,...newGroups]);
}
// eslint-disable-next-line react-hooks/exhaustive-deps
},[fields,activities,settings.agriScaleMode]);

useEffect(()=>{
if(agriSSERef.current){agriSSERef.current.close();agriSSERef.current=null;}
if(!settings.agriScaleEnabled||!settings.agriScaleUrl) return;
try{
const es=new EventSource(`${settings.agriScaleUrl}/state.json`);
agriSSERef.current=es;
es.addEventListener("put",(e)=>{ try{const{data}=JSON.parse(e.data);processAgriData(data);}catch(_){} });
es.onerror=()=>{};
}catch(_){}
return()=>{if(agriSSERef.current){agriSSERef.current.close();agriSSERef.current=null;}};
// eslint-disable-next-line react-hooks/exhaustive-deps
},[settings.agriScaleEnabled,settings.agriScaleUrl,settings.agriScaleMode]);

// One-time bulk import of ALL current AgriScale data
const [bulkLoading,setBulkLoading]=useState(false);
const bulkImportAgriScale=async()=>{
if(!settings.agriScaleUrl) return;
setBulkLoading(true);
try{
const resp=await fetch(`${settings.agriScaleUrl}/state.json`);
const data=await resp.json();
if(!data) throw new Error("No data");
const binMap={};
Object.values(data.bins||{}).forEach(b=>{ if(b.id) binMap[b.id]=b.name; });
setAgriBins(binMap);
// Aggregate all loads by field regardless of seenLoadIds
const byField={};
Object.values(data.fields||{}).forEach(af=>{
const loads=Object.values(af.loads||{});
if(!loads.length) return;
const key=af.name;
byField[key]={
_agriFieldName:af.name, _agriFieldAcres:af.acres,
crop:loads[0]?.grainName||"",
totalBu:loads.reduce((s,l)=>s+loadToBu(l),0),
loadCount:loads.length,
loadIds:loads.map(l=>l.id),
date:loads[loads.length-1]?.date||"",
};
// Mark all as seen
loads.forEach(l=>seenLoadIds.current.add(l.id));
});
const groups=Object.values(byField).filter(g=>g.totalBu>0);
if(!groups.length){ setBulkLoading(false); return; }
setPendingLoads(groups);
setShowPending(true);
}catch(e){ alert("Could not read AgriScale data: "+e.message); }
finally{ setBulkLoading(false); }
};

const curField=activeField?fields.find(f=>f.id===activeField.id)||activeField:null;

if(loading) return(
<div style={{...S.app,display:"flex",alignItems:"center",justifyContent:"center",flexDirection:"column",gap:"16px"}}>
<div style={{fontSize:"40px"}}>🌾</div>
<p style={{color:T.muted,fontSize:"14px"}}>Loading from Firebase…</p>
</div>
);

return(
<div className="fl-app-shell" style={S.app}>
{/* Header */}
<div className="no-print" style={{...S.header,position:"sticky",top:0,height:"56px",boxSizing:"border-box"}}>
<div style={{position:"absolute",top:0,left:0,right:0,height:"4px",background:`linear-gradient(90deg, ${T.logoGreenSoft}, ${T.logoGold})`}}/>
<div style={{width:"36px",height:"36px",background:T.gold,borderRadius:"8px",display:"flex",alignItems:"center",justifyContent:"center",fontSize:"20px",flexShrink:0}}>🌾</div>
<div>
<h1 style={{fontFamily:"'Playfair Display',serif",fontSize:"20px",color:T.gold,margin:0}}>FieldLog</h1>
<p style={{margin:0,fontSize:"10px",color:T.faint,letterSpacing:"1.2px",textTransform:"uppercase"}}>Farm Activity Tracker</p>
</div>
{/* Sync indicator + settings */}
<div style={{marginLeft:"auto",display:"flex",alignItems:"center",gap:"8px"}}>
{syncDot.label&&<span style={{fontSize:"11px",color:sync==="error"?T.danger:sync==="saved"?T.green:sync==="offline"?"#E08030":T.muted}}>{syncDot.label}</span>}
<div style={{width:"8px",height:"8px",borderRadius:"50%",background:syncDot.bg,flexShrink:0}}/>
{sync==="error"&&<span style={{fontSize:"10px",color:"#841A18",background:"#FDF0EE",border:"1px solid #E0A0A0",borderRadius:"4px",padding:"2px 6px"}}>Save error</span>}
<button style={{...mkBtn("ghost"),padding:"5px 9px",fontSize:"13px",lineHeight:1,position:"relative"}} onClick={()=>setShowProducts(true)} title={lowStockChemCount>0?`Products Library — ${lowStockChemCount} chemical${lowStockChemCount!==1?"s":""} low on stock`:"Products Library"}>
📦
{lowStockChemCount>0&&<span style={{position:"absolute",top:"-3px",right:"-3px",background:"#C02020",color:"#fff",borderRadius:"9px",fontSize:"9px",fontWeight:700,padding:"1px 4px",minWidth:"14px",textAlign:"center",lineHeight:1.4}}>{lowStockChemCount}</span>}
</button>
<button style={{...mkBtn("ghost"),padding:"5px 9px",fontSize:"16px",lineHeight:1}} onClick={()=>setShowSettings(true)} title="Settings">⚙️</button>
</div>
{view!=="home"&&<button style={{...mkBtn("ghost"),padding:"5px 12px",fontSize:"12px"}} onClick={()=>setView("home")}>Home</button>}
</div>

{sync==="offline"&&(
<div className="no-print" style={{background:"#FFF3E0",borderBottom:"2px solid #E08030",padding:"10px 20px",display:"flex",alignItems:"center",gap:"10px",fontSize:"12px",color:"#7A4010"}}>
<span style={{fontSize:"16px"}}>📵</span>
<div><strong>Offline mode</strong> — showing cached data. Any new activities will sync automatically when connection returns.</div>
</div>
)}
<div className="fl-main-row" style={{display:"flex",alignItems:"flex-start",gap:"20px",padding:"20px"}}>
<FieldSidebar fields={fields} activeFieldId={curField?.id} onSelect={f=>{setAF(f);setView("fieldDetail");}} onAdd={()=>setView("addField")}/>
<div style={{...S.content,flex:1,padding:0,margin:0,maxWidth:"1100px",position:"relative",overflow:"hidden"}}>
<div className="no-print" aria-hidden="true" style={{position:"absolute",right:"-80px",bottom:"-80px",width:"360px",height:"360px",backgroundImage:"url(/icons/icon-512.png)",backgroundSize:"contain",backgroundRepeat:"no-repeat",opacity:0.05,pointerEvents:"none"}}/>
{view==="home" &&<HomeView fields={fields} activities={activities} onSelect={f=>{setAF(f);setView("fieldDetail");}} onAdd={()=>setView("addField")} onImport={()=>setShowImport(true)} onReport={()=>{setRFId(null);setView("reports");}} onRotation={()=>setView("rotation")} pendingCount={pendingLoads.length} onPendingLoads={()=>setShowPending(true)} onUpdateField={updateField} lowStockChems={lowStockChems.map(c=>c.name||"Unnamed")} onOpenProducts={()=>setShowProducts(true)}/>}
{view==="reports" &&<ReportsView fields={fields} activities={activities} onBack={()=>setView(reportFieldId?"fieldDetail":"home")} filterFieldId={reportFieldId} perms={perms} operatorName={settings.operatorName}/>}
{view==="rotation" &&<CropRotationView fields={fields} activities={activities} onBack={()=>setView("home")}/>}
{view==="addField" &&<AddFieldView onBack={()=>setView("home")} onSave={addField}/>}
{view==="fieldDetail" &&curField&&<FieldDetailView field={curField} activities={activities} onBack={()=>setView("home")} onAddActivity={()=>setShowAdd(true)} onDeleteActivity={delActivity} onEditActivity={editActivity} onUpdateField={updateField} onDeleteField={deleteField} onReport={()=>{setRFId(curField.id);setView("reports");}} perms={perms}/>}
</div>
</div>

{showAdd&&curField&&<AddActivityModal
field={curField}
products={products}
fieldActivities={activities.filter(a=>a.fieldId===curField.id)}
tenantId={tenantId}
token={token}
cropList={getCropList()}
onAddChemical={chem=>saveProducts({...products,chemicals:[...(products.chemicals||[]),{id:genId(),...chem}]})}
onAddProduct={(cat,item)=>{
const {_id,...clean}=item;
saveProducts({...products,[cat]:[...(products[cat]||[]),{id:genId(),...clean}]});
}}
prefill={addPrefill}
onClose={()=>{setShowAdd(false);setAddPrefill(null);}}
onSave={addActivity}
perms={perms}
/>}
{showImport&&<ImportFieldsModal onClose={()=>setShowImport(false)} onImport={importFields} token={token}/>}
{showSettings&&<SettingsModal settings={settings} onSave={setSettings} onClose={()=>setShowSettings(false)} onBulkImport={bulkImportAgriScale} bulkLoading={bulkLoading}/>}
{showProducts&&<ProductsModal products={products} onSave={saveProducts} onClose={()=>setShowProducts(false)} token={token}/>}
{showPending&&<PendingLoadsModal
loads={pendingLoads} fields={fields}
onClose={()=>setShowPending(false)}
onImport={(items)=>{
const toAdd=items.map(({group:g,fieldId})=>groupToAct(g,fieldId));
const na=[...activities,...toAdd]; setActs(na); persist(fields,na);
setPendingLoads(p=>p.filter(g=>!items.find(i=>i.group._agriFieldName===g._agriFieldName)));
}}
/>}
</div>
);
}