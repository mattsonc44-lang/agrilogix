import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { dbRead, dbWrite, dbSafeWrite, dbListen } from "../../core/firebase.js";
import { obj2arr, genId } from "../../core/helpers.js";
import { sumLoadsBushels, sumLoadsLbs, lastLoadDateISO, buildGuaranteeProgress, buildBinSummary, detectCropMismatch, detectBinOverfill, mergeFarmFields, mergeFarmBins, buildMarketingSummary, contractDeliveryStatus } from "../../core/agriscale.js";
import { getPerms } from "../../core/permissions.js";
import { FIREBASE_URL } from "../../core/config.js";
import { buildUnitBreakdown } from "./breakdowns.js";
import { BinGauge } from "./components/BinGauge.jsx";
import { ContractForm } from "./components/ContractForm.jsx";
import { PrintReport } from "./components/PrintReport.jsx";
import { BinMo } from "./components/modals/BinMo.jsx";
import { FieldMo } from "./components/modals/FieldMo.jsx";
import { GrainMo } from "./components/modals/GrainMo.jsx";
import { LoadMo } from "./components/modals/LoadMo.jsx";
import { TruckMo } from "./components/modals/TruckMo.jsx";
import { DEFAULT_BINS, DEFAULT_FIELDS, DEFAULT_TRUCKS, FALLBACK_GRAIN, GRAIN_COLORS, UNITS } from "./constants.js";
import { AS, CSS } from "./theme.js";
import { fmtWt } from "./utils.js";
import { ScaleTab } from "./components/tabs/ScaleTab.jsx";
import { BinsTab } from "./components/tabs/BinsTab.jsx";
import { FieldsTab } from "./components/tabs/FieldsTab.jsx";
import { MarketTab } from "./components/tabs/MarketTab.jsx";
import { CommTab } from "./components/tabs/CommTab.jsx";
import { ReportTab } from "./components/tabs/ReportTab.jsx";
import { FieldLogExportModal } from "./components/modals/FieldLogExportModal.jsx";
import { FieldLogImportModal } from "./components/modals/FieldLogImportModal.jsx";
import { AgriPlanImportModal } from "./components/modals/AgriPlanImportModal.jsx";

export default function AgriScaleModule({ tenantId, token, userProfile, persist, farmId, farmName, initialTab }) {
const BASE = `tenants/${tenantId}/agriScale`;
// Fields on non-default farms use the farm path
const FIELD_BASE = (!farmId || farmId === "default")
? `${BASE}/fields`
: `tenants/${tenantId}/farms/${farmId}/agriScale/fields`;
// AgriPlan is a separate module with its own farm scoping — reads from it
// (planned crop, insurance/landlord data for imports) must follow the same
// farm as this AgriScale instance, or Via Terra would always see Flat Acre's
// AgriPlan data (and vice versa).
const AP_BASE = (!farmId || farmId === "default")
? `tenants/${tenantId}/agriPlan`
: `tenants/${tenantId}/farms/${farmId}/agriPlan`;
const perms = getPerms(userProfile);
const operatorName = (userProfile?.name || "OPERATOR").toUpperCase();

// Remembers which tab, field, and bin were on screen so a mobile lock/
// unlock (which can fully reload the page) comes back to where the person
// actually was instead of resetting to the SCALE tab and no field/bin
// picked. Scoped per tenant+farm so switching farms doesn't bleed state.
const AS_UI_KEY = `as_ui_${tenantId}_${farmId||"default"}`;
const loadUiState = () => { try { return JSON.parse(localStorage.getItem(AS_UI_KEY)) || {}; } catch(_) { return {}; } };

// Data
const [fields, setFields] = useState(DEFAULT_FIELDS);
const [bins, setBins] = useState(DEFAULT_BINS);
const [grains, setGrains] = useState([FALLBACK_GRAIN]);
const [trucks, setTrucks] = useState(DEFAULT_TRUCKS);
// Grain marketing contracts — unlike fields/bins these are written one at a
// time to their own sub-path (see addOrUpdateContract/deleteContract below),
// never via the whole-list save(), so there's no risk of one farm's save
// overwriting another farm's contracts the way fields/bins could before.
const [contracts, setContracts] = useState([]);
const [loading, setLoading] = useState(true);
const [syncStatus, setSyncStatus] = useState("init");

// Scale
const [rawInput, setRawInput] = useState("0");
const [tare, setTare] = useState(0);
const [unit, setUnit] = useState("LBS");
const [grainIdx, setGrainIdx] = useState(0);
const [activeFieldId, setAFId] = useState(()=>loadUiState().activeFieldId ?? null);
const [activeBinId, setABId] = useState(()=>loadUiState().activeBinId ?? null);
const [truckColor, setTruckColor] = useState(DEFAULT_TRUCKS[0].id);
const [activeUnit, setActiveUnit] = useState("");

// UI
const [tab, setTab] = useState(()=>initialTab || loadUiState().tab || "SCALE");
const [flImportModal, setFLImportModal] = useState(false);
const [flFields, setFLFields] = useState([]);
const [flSelected, setFLSelected] = useState(new Set());
const [flLoading, setFLLoading] = useState(false);
const [flApByName, setFlApByName] = useState({}); // field name (lowercase) -> matching AgriPlan record, for the import-name preview
// Acres shown/edited per row in the import preview — pre-filled from
// whatever's found on the source field (or its matched AgriPlan record), but
// editable right there before importing, since acres often isn't set on a
// FieldLog field at all (e.g. added without a boundary or drawn from a KML
// with no acreage in it) and there was previously no way to notice or fix
// that until you went looking for a missing yield later.
const [flAcresOv, setFLAcresOv] = useState({}); // field.id -> acres string
const [apImportModal, setAPImportModal] = useState(false);
const [apFields, setAPFields] = useState([]);
const [apSelected, setAPSelected] = useState(new Set());
const [apAcresOv, setAPAcresOv] = useState({}); // field.common -> acres string
const [apLoading, setAPLoading] = useState(false);
// Shared by both import modals: "field" = just the field/common name (old
// behavior, default so nothing changes unless you pick otherwise), "farmField"
// = prefix with the farm/tract name (e.g. "Home - North Tiber Grade").
const [importNameFormat, setImportNameFormat] = useState("field");
// Whether to tack the AgriPlan field # onto the imported name (e.g. "Home - North Tiber Grade #1,2,3").
const [includeFieldNum, setIncludeFieldNum] = useState(false);
const buildImportName = (common, farmTract, fieldNum) => {
let base = (importNameFormat === "farmField" && farmTract) ? `${farmTract} - ${common}` : common;
if (includeFieldNum && fieldNum) base += ` #${fieldNum}`;
return base;
};
const [apCrops, setApCrops] = useState(()=>{ try{ return JSON.parse(localStorage.getItem(`as_apcrops_${tenantId}`))||{}; }catch(e){ return {}; } }); // field name (lowercase) -> planned crop from AgriPlan
const [flCrops, setFlCrops] = useState(()=>{ try{ return JSON.parse(localStorage.getItem(`as_flcrops_${tenantId}_${farmId||"default"}`))||{}; }catch(e){ return {}; } }); // field name (lowercase) -> actually-seeded crop from FieldLog
const [flExportModal, setFLExportModal] = useState(false);
const [flExportData, setFLExportData] = useState([]);
const [flExportSel, setFLExportSel] = useState(new Set());
const [flExporting, setFLExporting] = useState(false);
const [sendActualsToAgriPlan, setSendActualsToAgriPlan] = useState(true);
const [logFieldId, setLogFId] = useState(null);
const [editField, setEF] = useState(null);
const [editBin, setEB] = useState(null);
const [editGrain, setEG] = useState(null);
const [addGrain, setAG] = useState(false);
const [editTruck, setET] = useState(null);
const [addTruck, setAT] = useState(false);
const [editLoad, setEL] = useState(null);
const [showReport, setShowReport] = useState(false);
const [addingContract, setAddingContract] = useState(false);
const [editingContractId, setEditingContractId] = useState(null);

const skipRef = useRef(false);
const nextId = useRef(Date.now());
// Full (ALL farms') copy of fields/bins as last synced from Firebase. The
// `fields`/`bins` state above only ever holds the CURRENT farm's filtered
// subset (for display) — save() must merge edits back into this full set
// rather than writing the filtered subset as if it were everything, or
// saving while on one farm silently wipes every OTHER farm's fields/bins
// from the shared tenant-wide node (dbWrite is a full overwrite at that
// path, not a merge). This is the root cause of fields disappearing when
// you import for one farm, switch farms, then import/save on the other.
const allFieldsRef = useRef([]);
const allBinsRef = useRef([]);

// Persist last-viewed tab/field/bin (see AS_UI_KEY above) so returning
// from a locked/backgrounded phone lands back where you were.
useEffect(()=>{
  try { localStorage.setItem(AS_UI_KEY, JSON.stringify({tab, activeFieldId, activeBinId})); } catch(_){}
},[AS_UI_KEY, tab, activeFieldId, activeBinId]);

// ── Load ──────────────────────────────────────────────────────
useEffect(()=>{
if(!tenantId) return;
dbRead(BASE,token).then(d=>{
if(d){
const fl=obj2arr(d.fields||{}).filter(Boolean);
const bl=obj2arr(d.bins||{}).filter(Boolean);
const gl=obj2arr(d.customGrains||{}).filter(Boolean);
const tl=obj2arr(d.trucks||{}).filter(Boolean);
const cl=obj2arr(d.contracts||{}).filter(Boolean);
if(fl.length){
allFieldsRef.current = fl;
const farmFields = (!farmId||farmId==="default") ? fl.filter(f=>!f.farmId||f.farmId==="default") : fl.filter(f=>f.farmId===farmId);
setFields(farmFields); setAFId(farmFields[0]?.id||null);
}
if(bl.length){ allBinsRef.current = bl; setBins(bl); setABId(bl[0].id); }
if(gl.length) setGrains(gl);
if(tl.length) setTrucks(tl.filter(Boolean)); else setTrucks(DEFAULT_TRUCKS);
setContracts((!farmId||farmId==="default") ? cl.filter(c=>!c.farmId||c.farmId==="default") : cl.filter(c=>c.farmId===farmId));
asSaveCache(d);
} else {
setAFId(DEFAULT_FIELDS[0].id);
setABId(DEFAULT_BINS[0].id);
}
setSyncStatus("live");
}).catch(()=>{
const cached = asLoadCache();
if(cached){
const fl=obj2arr(cached.fields||{}).filter(Boolean);
const bl=obj2arr(cached.bins||{}).filter(Boolean);
const gl=obj2arr(cached.customGrains||{}).filter(Boolean);
const tl=obj2arr(cached.trucks||{}).filter(Boolean);
const cl=obj2arr(cached.contracts||{}).filter(Boolean);
if(fl.length){ allFieldsRef.current = fl; const ff=(!farmId||farmId==="default")?fl.filter(f=>!f.farmId||f.farmId==="default"):fl.filter(f=>f.farmId===farmId); setFields(ff); setAFId(ff[0]?.id||null); }
if(bl.length){ allBinsRef.current = bl; setBins(bl); setABId(bl[0].id); }
if(gl.length) setGrains(gl);
if(tl.length) setTrucks(tl.filter(Boolean));
if(cl.length) setContracts((!farmId||farmId==="default") ? cl.filter(c=>!c.farmId||c.farmId==="default") : cl.filter(c=>c.farmId===farmId));
setSyncStatus("offline");
} else {
setSyncStatus("error");
}
}).finally(()=>setLoading(false));
},[tenantId,token]);

useEffect(()=>{
if(loading||!tenantId) return;
return dbListen(BASE,token,({data:d})=>{
if(skipRef.current||!d) return;
if(d.fields){
const allF = obj2arr(d.fields).filter(Boolean);
allFieldsRef.current = allF;
const farmFields = (!farmId||farmId==="default") ? allF.filter(f=>!f.farmId||f.farmId==="default") : allF.filter(f=>f.farmId===farmId);
setFields(farmFields);
}
if(d.bins){
const allB = obj2arr(d.bins).filter(Boolean);
allBinsRef.current = allB;
const farmBins = allB.filter(b => !b.farmId || b.farmId === farmId || b.farmId === "shared");
setBins(farmBins);
}
if(d.customGrains) setGrains(obj2arr(d.customGrains).filter(Boolean));
if(d.trucks) setTrucks(obj2arr(d.trucks).filter(Boolean));
if(d.contracts){
const allC = obj2arr(d.contracts).filter(Boolean);
setContracts((!farmId||farmId==="default") ? allC.filter(c=>!c.farmId||c.farmId==="default") : allC.filter(c=>c.farmId===farmId));
}
asSaveCache(d);
});
},[loading,tenantId,token]);

const QUEUE_KEY = `as_queue_${tenantId}`;
const saveToQueue = d => { try{ localStorage.setItem(QUEUE_KEY, JSON.stringify({data:d,savedAt:Date.now()})); }catch(e){} };
const clearQueue = () => { try{ localStorage.removeItem(QUEUE_KEY); }catch(e){} };
const loadQueue = () => { try{ const r=localStorage.getItem(QUEUE_KEY); return r?JSON.parse(r):null; }catch(e){ return null; } };

const AS_CACHE_KEY = `as_cache_${tenantId}`;
const asSaveCache = d => { try{ localStorage.setItem(AS_CACHE_KEY, JSON.stringify({...d,_at:Date.now()})); }catch(e){} };
const asLoadCache = () => { try{ const r=localStorage.getItem(AS_CACHE_KEY); return r?JSON.parse(r):null; }catch(e){ return null; } };

// Merge remote + local queued loads (handles offline concurrent adds)
const mergeWithRemote = (remote, localData) => {
if(!remote?.fields) return localData;
const remoteIds = new Set();
obj2arr(remote.fields||{}).filter(Boolean).forEach(f=>(f.loads||[]).forEach(l=>remoteIds.add(l.id)));
const localFields = obj2arr(localData.fields||{}).filter(Boolean);
const merged = obj2arr(remote.fields||{}).filter(Boolean).map(rf=>{
const lf = localFields.find(f=>f.id===rf.id);
const extra = lf ? (lf.loads||[]).filter(l=>!remoteIds.has(l.id)) : [];
return {...rf, loads:[...(rf.loads||[]),...extra].sort((a,b)=>(a.ts||0)-(b.ts||0))};
});
localFields.forEach(lf=>{ if(!merged.find(mf=>mf.id===lf.id)) merged.push(lf); });
const allLoads = merged.flatMap(f=>f.loads||[]);
const mergedBins = obj2arr(remote.bins||{}).filter(Boolean).map(rb=>({...rb, storedLbs:allLoads.filter(l=>l.binId===rb.id).reduce((s,l)=>s+l.net,0)}));
// A bin created while offline (no service) won't exist on the remote copy yet —
// without this, it would silently disappear from the merged result on reconnect,
// even though its loads (kept via the fields merge above) still point at it.
const localBins = obj2arr(localData.bins||{}).filter(Boolean);
localBins.forEach(lb=>{ if(!mergedBins.find(mb=>mb.id===lb.id)) mergedBins.push({...lb, storedLbs:allLoads.filter(l=>l.binId===lb.id).reduce((s,l)=>s+l.net,0)}); });
return {...localData, fields:Object.fromEntries(merged.map(f=>[f.id,f])), bins:Object.fromEntries(mergedBins.map(b=>[b.id,b]))};
};

// ── Retry queued saves when back online ───────────────────────
useEffect(()=>{
const retry = async () => {
const q = loadQueue();
if(!q||!tenantId) return;
setSyncStatus("pushing");
try {
const remote = await dbRead(BASE, token).catch(()=>null);
const merged = remote ? mergeWithRemote(remote, q.data) : q.data;
await dbSafeWrite(BASE, merged, token);
if(merged.fields){
const allF = obj2arr(merged.fields).filter(Boolean);
allFieldsRef.current = allF;
setFields((!farmId||farmId==="default") ? allF.filter(f=>!f.farmId||f.farmId==="default") : allF.filter(f=>f.farmId===farmId));
}
if(merged.bins){
const allB = obj2arr(merged.bins).filter(Boolean);
allBinsRef.current = allB;
setBins(allB.filter(b => !b.farmId || b.farmId === farmId || b.farmId === "shared"));
}
if(merged.customGrains) setGrains(obj2arr(merged.customGrains).filter(Boolean));
if(merged.trucks) setTrucks(obj2arr(merged.trucks).filter(Boolean));
clearQueue();
setSyncStatus("live");
} catch(e) {
setSyncStatus("queued");
}
};
window.addEventListener("online", retry);
// Do NOT call retry() on mount
return ()=>window.removeEventListener("online", retry);
},[tenantId,token]);

const save = useCallback(async (nf,nb,ng,nt)=>{
const nextFields = nf||fields;
const nextBins = nb||bins;
// Safety guard: never write if we'd be wiping fields/bins that exist in current state
if(fields.length > 0 && nextFields.length === 0) { console.warn("AgriScale save blocked: would wipe fields"); return; }
if(bins.length > 0 && nextBins.length === 0) { console.warn("AgriScale save blocked: would wipe bins"); return; }
// nextFields/nextBins only ever contain the CURRENT farm's subset (fields/
// bins state is always farm-filtered). dbWrite below is a full overwrite of
// the shared tenant-wide node, not a merge — so writing that subset directly
// would delete every OTHER farm's fields/bins. mergeFarmFields/mergeFarmBins
// (core/agriscale.js) pull out what belongs to other farms and merge this
// farm's edits back in.
const mergedFields = mergeFarmFields(allFieldsRef.current, nextFields, farmId);
const mergedBins = mergeFarmBins(allBinsRef.current, nextBins, farmId);
allFieldsRef.current = mergedFields;
allBinsRef.current = mergedBins;
const payload = {
fields: Object.fromEntries(mergedFields.map(f=>[f.id,f])),
bins: Object.fromEntries(mergedBins.map(b=>[b.id,b])),
customGrains:Object.fromEntries((ng||grains).map((g,i)=>[i,g])),
trucks: Object.fromEntries((nt||trucks).map((t,i)=>[i,t])),
};
// Always save locally first
saveToQueue(payload);
asSaveCache(payload); // keep the offline fallback snapshot current with local edits too
skipRef.current = true;
setSyncStatus("pushing");
try {
await dbSafeWrite(BASE, payload, token);
clearQueue();
setSyncStatus("live");
} catch(e) {
setSyncStatus("queued");
}
setTimeout(()=>{ skipRef.current=false; }, 1500);
},[fields,bins,grains,trucks,token,BASE,farmId]);

// ── Scale computed (null-safe) ────────────────────────────────
const safeArr = a => (Array.isArray(a)?a:[]).filter(Boolean);
const safeFields = safeArr(fields);
const sortedFields = [...safeFields].sort((a,b)=>(a.name||"").localeCompare(b.name||"", undefined, {numeric:true, sensitivity:"base"}));
const safeBins = safeArr(bins);
const sortedBins = [...safeBins].sort((a,b)=>(a.name||"").localeCompare(b.name||"", undefined, {numeric:true, sensitivity:"base"}));
const safeGrains = safeArr(grains);
const safeTrucks = safeArr(trucks);
const grain = safeGrains[grainIdx] || FALLBACK_GRAIN;
const rawLbs = Math.min(99999,Math.max(0,parseInt(rawInput.replace(/^0+(?=\d)/,""))||0));
const netLbs = Math.max(0,rawLbs-tare);
const canRecord = netLbs >= 100;
const activeField = safeFields.find(f=>f.id===activeFieldId) || safeFields[0];
const activeBin = safeBins.find(b=>b.id===activeBinId) || safeBins[0];
const fieldInsUnits = (activeField?.insuranceUnits||[]).map(u=>typeof u==="string"?u:(u?.name||"")).filter(Boolean);
const activeTruck = safeTrucks.find(t=>t.id===truckColor) || safeTrucks[0] || DEFAULT_TRUCKS[0];

// ── Pull this year's PLANNED crop per field from AgriPlan, keyed by field name ──
useEffect(()=>{
if(!tenantId) return;
const yr = new Date().getFullYear();
dbRead(`${AP_BASE}/fields/${yr}`, token).then(d=>{
const apArr = obj2arr(d||{}).filter(Boolean);
const map = {};
apArr.forEach(a=>{ if(a?.common && a?.crop && a.crop.trim().toLowerCase()!=="chem-fallow") map[a.common.trim().toLowerCase()] = normalizeCropName(a.crop); });
setApCrops(map);
try{ localStorage.setItem(`as_apcrops_${tenantId}`, JSON.stringify(map)); }catch(e){}
}).catch(()=>{});
},[tenantId, token]);

// ── Pull the crop actually SEEDED per field from FieldLog's most recent seeding activity ──
useEffect(()=>{
if(!tenantId) return;
const flBase = (!farmId || farmId === "default")
? `tenants/${tenantId}/fieldlog`
: `tenants/${tenantId}/farms/${farmId}/fieldlog`;
Promise.all([
dbRead(`${flBase}/fields`, token).catch(()=>null),
dbRead(`${flBase}/activities`, token).catch(()=>null),
]).then(([fieldData, actData])=>{
const flFieldsAll = obj2arr(fieldData||{}).filter(Boolean);
const flById = {};
flFieldsAll.forEach(f=>{ if(f?.id) flById[f.id]=f; });
const seedings = obj2arr(actData||{}).filter(Boolean).filter(a=>a.type==="seeding" && Array.isArray(a.data?.crops) && a.data.crops.length>0);
// keep only the most recent seeding activity per FieldLog field
const latestByField = {};
seedings.forEach(a=>{
const existing = latestByField[a.fieldId];
if(!existing || new Date(a.date) > new Date(existing.date)) latestByField[a.fieldId]=a;
});
const map = {};
Object.values(latestByField).forEach(a=>{
const f = flById[a.fieldId];
const cropNames = a.data.crops.map(c=>c?.crop).filter(Boolean);
if(f?.name && cropNames.length) map[f.name.trim().toLowerCase()] = cropNames.join(" + ");
});
setFlCrops(map);
try{ localStorage.setItem(`as_flcrops_${tenantId}_${farmId||"default"}`, JSON.stringify(map)); }catch(e){}
}).catch(()=>{});
},[tenantId, farmId, token]);

// ── Look up a crop by field name, exact match only ──
const exactCrop = (fieldName, cropMap) => {
if(!fieldName) return null;
return cropMap[fieldName.trim().toLowerCase()] || null;
};
// ── Look up a crop by field name, tolerating combined/partial names (last resort only) ──
const fuzzyCrop = (fieldName, cropMap) => {
if(!fieldName) return null;
const name = fieldName.trim().toLowerCase();
let best = null, bestLen = 0;
for(const key in cropMap){
if(key.length < 3) continue; // skip trivially short names to avoid false positives
if((name.includes(key) || key.includes(name)) && key.length > bestLen){
best = cropMap[key]; bestLen = key.length;
}
}
return best;
};

// ── Auto-select the commodity that matches what's actually seeded on the active field ──
// Priority: exact match (FieldLog seeding, then AgriPlan plan) beats ANY fuzzy match —
// a fuzzy guess from either source should never override a real exact match from the other.
useEffect(()=>{
if(!activeField || !activeField.name) return;
const crop = exactCrop(activeField.name, flCrops)
|| exactCrop(activeField.name, apCrops)
|| fuzzyCrop(activeField.name, flCrops)
|| fuzzyCrop(activeField.name, apCrops);
if(!crop) return;
// Compare on letters/numbers only — AgriPlan and FieldLog don't always agree on how
// to separate blend crops ("Austrians/Mustard" vs "Austrians Mustard" vs "Austrians + Mustard"),
// so ignore spacing/punctuation entirely rather than requiring one exact delimiter convention.
const canon = s => (s||"").toLowerCase().replace(/[^a-z0-9]+/g, "");
const idx = safeGrains.findIndex(g => canon(g.name) === canon(crop));
if(idx>=0 && idx!==grainIdx) setGrainIdx(idx);
},[activeFieldId, apCrops, flCrops]); // eslint-disable-line react-hooks/exhaustive-deps

// ── Reset the selected insurance unit when the active field changes (it's field-specific) ──
useEffect(()=>{
if(activeUnit && !fieldInsUnits.includes(activeUnit)) setActiveUnit("");
},[activeFieldId]); // eslint-disable-line react-hooks/exhaustive-deps

// ── Numpad ────────────────────────────────────────────────────
const onKey = k => {
if(k==="CLR"||k==="C") { setRawInput("0"); return; }
if(k==="⌫") { setRawInput(p=>p.length>1?p.slice(0,-1):"0"); return; }
setRawInput(p=>{ const n=p==="0"?String(k):p+k; return n.length>5?p:n; });
};

// ── Record load ───────────────────────────────────────────────
const recordLoad = () => {
if(!canRecord) return;
const mismatch = detectCropMismatch(safeFields, safeBins, activeBinId, grain.name);
if(mismatch && !confirm(`⚠ Crop mismatch: ${mismatch.binName} already has ${mismatch.existing} recorded in it. You're about to add ${grain.name}. Continue and mix grains in this bin?`)) return;
const overfill = detectBinOverfill(activeBin, grain, netLbs);
if(overfill && !confirm(`⚠ ${overfill.binName}'s capacity is ${overfill.capacityBu.toLocaleString()} BU — this load would bring it to ${overfill.wouldBeBu.toFixed(0)} BU (${overfill.overBy.toFixed(0)} BU over). Continue anyway?`)) return;
const now = new Date();
const load = {
id:nextId.current++, net:netLbs, ts:now.getTime(),
date:now.toLocaleDateString("en-US",{weekday:"short",month:"short",day:"numeric"}),
timeOnly:now.toLocaleTimeString("en-US",{hour:"2-digit",minute:"2-digit"}),
time:now.toLocaleTimeString("en-US",{hour:"2-digit",minute:"2-digit"}),
grainName:grain.name, grainBushelLbs:grain.bushel_lbs,
binId:activeBinId, truckId:truckColor, truckColor:activeTruck.hex, truckName:activeTruck.name, operator:operatorName,
insuranceUnit:activeUnit||"none",
};
const nf = safeFields.map(f=>f.id===activeFieldId?{...f,loads:[...(f.loads||[]),load]}:f);
const nb = safeBins.map(b=>b.id===activeBinId?{...b,storedLbs:b.storedLbs+netLbs}:b);
setFields(nf); setBins(nb); save(nf,nb,grains);
setRawInput("0"); setTare(0);
};

// ── Edit / delete / split a recorded load ──────────────────────
// (shared by the FIELDS-tab load rows and the LoadMo modal)
const findLoadOwner = (loadId) => safeFields.find(f=>(f.loads||[]).some(l=>l.id===loadId));

const updateLoad = (updatedLoad) => {
const owner = findLoadOwner(updatedLoad.id);
if(!owner) return;
const oldLoad = owner.loads.find(l=>l.id===updatedLoad.id);
// Same crop-mismatch guard as recording a new load — catches reassigning an
// existing load to a different bin (or correcting its grain) in a way that
// would mix crops. Excludes this load's own prior entry from the "already
// in the bin" check so fixing a typo on the bin's only load doesn't warn
// against itself.
if((updatedLoad.binId!==oldLoad.binId || updatedLoad.grainName!==oldLoad.grainName)){
const mismatch = detectCropMismatch(safeFields, safeBins, updatedLoad.binId, updatedLoad.grainName, updatedLoad.id);
if(mismatch && !confirm(`⚠ Crop mismatch: ${mismatch.binName} already has ${mismatch.existing} recorded in it. You're about to save this load as ${updatedLoad.grainName}. Continue and mix grains in this bin?`)) return;
}
// Same overfill guard as recording a new load — only relevant if the
// target bin or the load's weight actually changed; editing something
// unrelated (driver, truck, notes) shouldn't re-warn about a fill level
// that was already true before this edit.
if(updatedLoad.binId!==oldLoad.binId || updatedLoad.net!==oldLoad.net){
const targetBin = safeBins.find(b=>b.id===updatedLoad.binId);
if(targetBin){
const baseStoredLbs = updatedLoad.binId===oldLoad.binId ? Math.max(0, targetBin.storedLbs-oldLoad.net) : targetBin.storedLbs;
const targetGrain = safeGrains.find(g=>g.name===updatedLoad.grainName) || FALLBACK_GRAIN;
const overfill = detectBinOverfill({...targetBin, storedLbs:baseStoredLbs}, targetGrain, updatedLoad.net);
if(overfill && !confirm(`⚠ ${overfill.binName}'s capacity is ${overfill.capacityBu.toLocaleString()} BU — saving this load would bring it to ${overfill.wouldBeBu.toFixed(0)} BU (${overfill.overBy.toFixed(0)} BU over). Continue anyway?`)) return;
}
}
const nb = safeBins.map(b=>{
let s = b.storedLbs;
if(b.id===oldLoad.binId) s = Math.max(0, s - oldLoad.net);
if(b.id===updatedLoad.binId) s = s + updatedLoad.net;
return {...b, storedLbs:s};
});
const nf = safeFields.map(f=>f.id===owner.id?{...f,loads:f.loads.map(l=>l.id===updatedLoad.id?updatedLoad:l)}:f);
setFields(nf); setBins(nb); save(nf,nb,grains,trucks);
setEL(null);
};

const deleteLoad = (load) => {
const owner = findLoadOwner(load.id);
if(!owner) return;
const nf= safeFields.map(f=>f.id===owner.id?{...f,loads:f.loads.filter(l=>l.id!==load.id)}:f);
const nb = safeBins.map(b=>b.id===load.binId?{...b,storedLbs:Math.max(0,b.storedLbs-load.net)}:b);
setFields(nf); setBins(nb); save(nf,nb,grains,trucks);
setEL(null);
};

// ── Grain marketing contracts ── written one record at a time to its own
// sub-path (tenants/{tenantId}/agriScale/contracts/{id}) rather than through
// the whole-list save() above — so, unlike fields/bins before the farm-merge
// fix, there's no full-node overwrite involved at all and no way for one
// farm's contract edit to touch another farm's contracts.
const addOrUpdateContract = async (contract) => {
const stamped = {...contract, farmId: contract.farmId || farmId || "default"};
setContracts(cs => cs.some(c=>c.id===stamped.id) ? cs.map(c=>c.id===stamped.id?stamped:c) : [...cs, stamped]);
try { await dbWrite(`${BASE}/contracts/${stamped.id}`, stamped, token); } catch(e) { console.warn("AgriScale contract save failed", e); }
};
const deleteContract = async (id) => {
setContracts(cs => cs.filter(c=>c.id!==id));
try { await dbWrite(`${BASE}/contracts/${id}`, null, token); } catch(e) { console.warn("AgriScale contract delete failed", e); }
};

// Mirror a crop-level contract summary into AgriPlan so contracted revenue
// shows up in its Actual vs Projected reports alongside actual (realized)
// revenue — kept as its own node (not merged into fieldHistory's actual
// bushels) since a contract is a forward commitment, not yet-realized
// production. Written under the current calendar year; contracts don't
// carry their own year field, so this reflects "this marketing season's
// contracts" rather than trying to infer a year from delivery dates that
// may themselves be free text (see contractDeliveryStatus in core/agriscale.js).
const mirrorContractsToAgriPlan = useCallback(async (list) => {
if (!tenantId || !token) return;
const year = new Date().getFullYear();
const byCrop = {};
(list || []).forEach(c => {
const bu = parseFloat(c.bushels) || 0;
const price = parseFloat(c.price) || 0;
if (!c.crop || bu <= 0) return;
if (!byCrop[c.crop]) byCrop[c.crop] = { contractedBu: 0, pricedBu: 0, contractedRevenue: 0 };
byCrop[c.crop].contractedBu += bu;
if (price > 0) { byCrop[c.crop].pricedBu += bu; byCrop[c.crop].contractedRevenue += bu * price; }
});
const payload = {};
Object.entries(byCrop).forEach(([crop, v]) => {
payload[crop] = { ...v, lastUpdated: new Date().toISOString(), source: "agriscale" };
});
try {
await fetch(`${FIREBASE_URL}/${AP_BASE}/contracts/${year}.json?auth=${token}`, {
method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
});
} catch (e) { console.warn("Contract mirror to AgriPlan failed", e); }
}, [tenantId, token, AP_BASE]);

// Re-mirror whenever contracts change (add/edit/delete) — gated on !loading
// so the initial empty state before contracts finish loading doesn't briefly
// overwrite AgriPlan's copy with nothing.
useEffect(() => {
if (loading) return;
mirrorContractsToAgriPlan(contracts);
}, [contracts, loading, mirrorContractsToAgriPlan]);

const splitLoad = ({ load, splitA, splitB, binAId, binBId, fieldAId, fieldBId, insuranceUnitA, insuranceUnitB, labelBase }) => {
const owner = findLoadOwner(load.id);
if(!owner) return;
const targetAId = fieldAId || owner.id;
const targetBId = fieldBId || owner.id;
const base = labelBase || owner.loads.findIndex(l=>l.id===load.id) + 1;
const loadA = { ...load, net:splitA, binId:binAId, splitLabel:`${base}a`, insuranceUnit:insuranceUnitA||"none" };
const loadB = { ...load, id:nextId.current++, net:splitB, binId:binBId, splitLabel:`${base}b`, insuranceUnit:insuranceUnitB||"none" };
const bothStayOnOwner = targetAId===owner.id && targetBId===owner.id;
const nb = safeBins.map(b=>{
let s = b.storedLbs;
if(b.id===load.binId) s = Math.max(0, s - load.net);
if(b.id===binAId) s = s + splitA;
if(b.id===binBId) s = s + splitB;
return {...b, storedLbs:s};
});
// Default case (no field reassignment): keep the original in-place ordering —
// loadA replaces the original entry, loadB is inserted right after it.
// If either half was moved to a different field, we can't preserve a single
// shared position — pull the original out of its owner field and append
// each half to the end of its destination field's load list instead.
const nf = safeFields.map(f=>{
if(bothStayOnOwner){
if(f.id!==owner.id) return f;
const newLoads = f.loads.map(l=>l.id===load.id?loadA:l);
const idx = newLoads.findIndex(l=>l.id===loadA.id);
newLoads.splice(idx+1, 0, loadB);
return {...f, loads:newLoads};
}
if(f.id!==owner.id && f.id!==targetAId && f.id!==targetBId) return f;
let loads = f.id===owner.id ? f.loads.filter(l=>l.id!==load.id) : (f.loads||[]);
if(f.id===targetAId) loads = [...loads, loadA];
if(f.id===targetBId) loads = [...loads, loadB];
return {...f, loads};
});
setFields(nf); setBins(nb); save(nf,nb,grains,trucks);
setEL(null);
};

const totalLoads = safeFields.reduce((s,f)=>s+(f.loads||[]).length,0);
// Rows with no insurance unit are dropped here — "Summary by Field" above
// already covers plain field totals, so a unit-less row would just repeat it.
const unitBreakdown = useMemo(()=>buildUnitBreakdown(safeFields), [safeFields]);
const guaranteeProgress = useMemo(()=>buildGuaranteeProgress(safeFields), [safeFields]);
const binSummary = useMemo(()=>buildBinSummary(safeFields, safeBins, safeGrains), [safeFields, safeBins, safeGrains]);
const marketingSummary = useMemo(()=>buildMarketingSummary(safeFields, contracts), [safeFields, contracts]);
const syncLabel = {live:"● LIVE",pushing:"SAVING...",queued:"⚠ QUEUED",error:"ERROR",init:"INIT"}[syncStatus]||"";
const syncColor = {live:"#4a5568",pushing:"#C07010",queued:"#dc2626",error:"#c03030",init:"#aaa"}[syncStatus]||"#aaa";
const btnBase = {cursor:"pointer",fontFamily:"'IBM Plex Mono',monospace",borderRadius:"4px",fontWeight:"bold",transition:"all 0.15s",border:"1px solid #ccc4b8"};

// ── Import fields from FieldLog ──────────────────────────────────
const openFLImport = async () => {
setFLLoading(true); setFLImportModal(true); setFLSelected(new Set());
try {
const flBase = (!farmId || farmId === "default")
? `tenants/${tenantId}/fieldlog`
: `tenants/${tenantId}/farms/${farmId}/fieldlog`;
const yr = new Date().getFullYear();
const [fieldData, actData, apData] = await Promise.all([
dbRead(`${flBase}/fields`, token).catch(() => null),
dbRead(`${flBase}/activities`, token).catch(() => null),
dbRead(`${AP_BASE}/fields/${yr}`, token).catch(() => null),
]);
const flFields = obj2arr(fieldData || {}).filter(Boolean);
const activities = obj2arr(actData || {}).filter(Boolean);
// Farm/tract lookup by field name, for the Farm+Field naming preview below.
const norm = s => (s||"").trim().toLowerCase();
const apByName = {};
obj2arr(apData || {}).filter(Boolean).forEach(a => { if (a?.common) apByName[norm(a.common)] = a; });
setFlApByName(apByName);
// Only fields that have at least one seeding activity
const seededIds = new Set(
activities.filter(a => a.type === "seeding").map(a => a.fieldId)
);
const seededFields = flFields.filter(f => seededIds.has(f.id));
// Exclude fields already in AgriScale by name
const existingNames = new Set(fields.map(f => f.name.trim().toLowerCase()));
const newOnly = seededFields.filter(f => !existingNames.has((f.name||"").trim().toLowerCase()));
setFLFields(newOnly);
setFLSelected(new Set(newOnly.map(f => f.id)));
setFLAcresOv(Object.fromEntries(newOnly.map(f => [f.id, String(f.acres || apByName[norm(f.name)]?.acres || "")])));
} catch(e) { setFLFields([]); }
finally { setFLLoading(false); }
};

// ── Make sure every crop coming in from an import exists as a commodity ──
// ── Normalize a crop name so blends read the same everywhere, regardless of source ──
// AgriPlan stores blends like "Austrians/Mustard"; FieldLog shows them as "Austrians + Mustard".
// Canonical form used throughout AgriScale is " + ", so both sources resolve to one commodity.
const normalizeCropName = (crop) => (crop||"").replace(/\s*\/\s*/g, " + ").trim();

const ensureGrainsForCrops = (cropNames, currentGrains) => {
const canon = s => (s||"").toLowerCase().replace(/[^a-z0-9]+/g, "");
let ng = [...currentGrains];
cropNames.forEach(crop => {
if(!crop) return;
const label = crop.trim().toUpperCase();
if(!label || label.toLowerCase()==="chem-fallow") return;
const exists = ng.some(g=>canon(g.name)===canon(label));
if(!exists){
const color = GRAIN_COLORS[ng.length % GRAIN_COLORS.length];
ng.push({ name: label, bushel_lbs: 60, color });
}
});
return ng;
};

const importFLFields = async () => {
const toImport = flFields.filter(f => flSelected.has(f.id));
if(!toImport.length) { setFLImportModal(false); return; }

// Pull AgriPlan fields for this tenant to get insurance/landlord/share data
let apFields = [];
let cropPrices = {};
try {
const yr = new Date().getFullYear();
const [apData, cpData] = await Promise.all([
dbRead(`${AP_BASE}/fields/${yr}`, token).catch(()=>null),
dbRead(`${AP_BASE}/cropPrices`, token).catch(()=>null),
]);
apFields = obj2arr(apData||{}).filter(Boolean);
// cropPrices may be array or object
const cpArr = Array.isArray(cpData) ? cpData : obj2arr(cpData||{});
cpArr.forEach(p=>{ if(p?.crop) cropPrices[p.crop]={priceGuar:p.priceGuar||0,projPrice:p.projPrice||0}; });
} catch(e) { console.warn("AgriScale: could not load AgriPlan data", e.message); }

const norm = s => (s||"").trim().toLowerCase();

const newFields = toImport.map(f => {
// Match to AgriPlan field by name
const ap = apFields.find(a => norm(a.common) === norm(f.name));
// Get price election for the planned crop
const cp = ap?.crop ? cropPrices[ap.crop] : null;
// Farm/tract for the naming choice: prefer the matched AgriPlan record's
// farm field, fall back to the "Farm: X" convention FieldLog notes use.
const farmTract = ap?.farm || (f.notes||"").match(/^Farm:\s*(.+)$/)?.[1] || "";

return {
id: genId(),
name: buildImportName(f.name, farmTract, ap?.fieldNum),
acres: parseFloat(flAcresOv[f.id]) || 0,
farmId: farmId || "default",
loads: [], costs: {},
grainPrice: cp?.projPrice ? String(cp.projPrice) : "",
// Pull from AgriPlan if available
landlord: ap?.landlord || "",
cropShare: ap?.sharePercent!=null ? String(ap.sharePercent) : "",
insType: ap?.insuranceType || "",
insCoverageLevel: ap?.coverageLevel!=null ? String(ap.coverageLevel) : "",
insGuaranteedYield:ap?.aphYield!=null ? String(ap.aphYield) : "",
insPriceElection: cp?.priceGuar ? String(cp.priceGuar) : "",
insInsuredAcres: ap?.insuredAcres!=null ? String(ap.insuredAcres) : "",
insuranceUnits: ap?.insuranceUnits || [],
};
});

const cropsUsed = toImport.map(f => apFields.find(a => norm(a.common) === norm(f.name))?.crop).filter(Boolean).map(normalizeCropName);
const ng = ensureGrainsForCrops(cropsUsed, grains);

const nf = [...fields, ...newFields];
setFields(nf); setGrains(ng); save(nf, bins, ng, trucks);
setFLImportModal(false);
};

// ── Import fields directly from AgriPlan (for tenants not using FieldLog) ──
const openAPImport = async () => {
setAPLoading(true); setAPImportModal(true); setAPSelected(new Set());
try {
const yr = new Date().getFullYear();
const apData = await dbRead(`${AP_BASE}/fields/${yr}`, token).catch(() => null);
const apAll = obj2arr(apData || {}).filter(Boolean);
// Exclude fields already in AgriScale by name
const existingNames = new Set(fields.map(f => f.name.trim().toLowerCase()));
const newOnly = apAll.filter(a => a?.common && a.crop?.trim().toLowerCase()!=="chem-fallow" && !existingNames.has(a.common.trim().toLowerCase()));
setAPFields(newOnly);
setAPSelected(new Set(newOnly.map(a => a.common)));
setAPAcresOv(Object.fromEntries(newOnly.map(a => [a.common, String(a.acres || "")])));
} catch(e) { setAPFields([]); }
finally { setAPLoading(false); }
};

const importAPFields = async () => {
const toImport = apFields.filter(a => apSelected.has(a.common));
if(!toImport.length) { setAPImportModal(false); return; }

let cropPrices = {};
try {
const cpData = await dbRead(`${AP_BASE}/cropPrices`, token).catch(()=>null);
const cpArr = Array.isArray(cpData) ? cpData : obj2arr(cpData||{});
cpArr.forEach(p=>{ if(p?.crop) cropPrices[p.crop]={priceGuar:p.priceGuar||0,projPrice:p.projPrice||0}; });
} catch(e) {}

const newFields = toImport.map(ap => {
const cp = ap.crop ? cropPrices[ap.crop] : null;
return {
id: genId(),
name: buildImportName(ap.common, ap.farm, ap.fieldNum),
acres: parseFloat(apAcresOv[ap.common]) || 0,
farmId: farmId || "default",
loads: [], costs: {},
grainPrice: cp?.projPrice ? String(cp.projPrice) : "",
// Pull straight from AgriPlan
landlord: ap.landlord || "",
cropShare: ap.sharePercent!=null ? String(ap.sharePercent) : "",
insType: ap.insuranceType || "",
insCoverageLevel: ap.coverageLevel!=null ? String(ap.coverageLevel) : "",
insGuaranteedYield:ap.aphYield!=null ? String(ap.aphYield) : "",
insPriceElection: cp?.priceGuar ? String(cp.priceGuar) : "",
insInsuredAcres: ap.insuredAcres!=null ? String(ap.insuredAcres) : "",
insuranceUnits: ap.insuranceUnits || [],
};
});

const nf = [...fields, ...newFields];
const cropsUsed = toImport.map(a => a.crop).filter(Boolean).map(normalizeCropName);
const ng = ensureGrainsForCrops(cropsUsed, grains);
setFields(nf); setGrains(ng); save(nf, bins, ng, trucks);
setAPImportModal(false);
};

// ── Export harvest to FieldLog ────────────────────────────────────
const openFLExport = async () => {
setFLExporting(false); setFLExportModal(true);
try {
const flBase = (!farmId || farmId === "default")
? `tenants/${tenantId}/fieldlog`
: `tenants/${tenantId}/farms/${farmId}/fieldlog`;
const flFieldData = await dbRead(`${flBase}/fields`, token).catch(() => null);
const flFieldList = obj2arr(flFieldData || {}).filter(Boolean);
const flByName = {};
flFieldList.forEach(f => { flByName[f.name.trim().toLowerCase()] = f; });

// AgriPlan match, for the optional "also send actuals to AgriPlan" path.
// fieldHistory is keyed by AgriPlan's own field.common string, and Firebase
// paths are case-sensitive — so the write below has to use AgriPlan's exact
// common value, not AgriScale's own field name, even though the match here
// is case/whitespace-insensitive. A Set of matched-or-not would silently
// write to the wrong (never-read) key whenever the two names differ only in
// case or spacing.
const yr = new Date().getFullYear();
const apFieldData = await dbRead(`${AP_BASE}/fields/${yr}`, token).catch(() => null);
const apFieldList = obj2arr(apFieldData || {}).filter(Boolean);
const apByName = new Map(apFieldList.map(f => [(f.common||"").trim().toLowerCase(), { common: f.common, acres: parseFloat(f.acres)||0 }]));

// Build export rows — one per AgriScale field with loads.
// Bushels come from each load's own net weight + grainBushelLbs (the value
// actually stored on the load at record time — not a separate grain-name
// lookup, which can drift if that grain's lbs/bu setting changes later).
const rows = safeFields.map(f => {
const loads = (f.loads||[]).filter(Boolean);
if (!loads.length) return null;
const totalLbs = sumLoadsLbs(loads);
const totalBu = sumLoadsBushels(loads);
const apMatch = apByName.get(f.name.trim().toLowerCase()) || null;
// AgriScale's own acres is often left blank — it mostly cares about
// weight, not acreage — so fall back to AgriPlan's acres (a required
// field there) whenever AgriScale doesn't have a usable value. Without
// this, yield/ac silently comes out blank even though bushels are real.
const ownAcres = parseFloat(f.acres) || 0;
const acres = ownAcres > 0 ? ownAcres : (apMatch?.acres || 0);
const yieldPerAc = acres > 0 ? (totalBu / acres).toFixed(1) : "";
const lastDate = lastLoadDateISO(loads);
const flMatch = flByName[f.name.trim().toLowerCase()];
return {
asFieldId: f.id,
name: f.name,
acres,
totalLbs: Math.round(totalLbs),
totalBu: Math.round(totalBu),
yieldPerAc,
grainName: loads[0]?.grainName || "Unknown",
date: lastDate,
flFieldId: flMatch?.id || null,
flBase,
apCommon: apMatch?.common || null,
};
}).filter(Boolean);

setFLExportData(rows);
setFLExportSel(new Set(rows.filter(r => r.flFieldId || r.apCommon).map(r => r.asFieldId)));
} catch(e) { setFLExportData([]); }
};

const exportToFieldLog = async () => {
setFLExporting(true);
try {
const selected = flExportData.filter(r => flExportSel.has(r.asFieldId));
const toFieldLog = selected.filter(r => r.flFieldId);
const toAgriPlan = sendActualsToAgriPlan ? selected.filter(r => r.apCommon) : [];
for (const r of toFieldLog) {
const actId = genId();
const activity = {
id: actId,
fieldId: r.flFieldId,
type: "harvest",
date: r.date,
data: {
crop: r.grainName,
yieldPerAc: r.yieldPerAc,
totalBushels: String(r.totalBu),
acres: String(r.acres),
},
notes: `Exported from AgriScale — ${r.totalLbs.toLocaleString()} lbs`,
};
await dbWrite(`${r.flBase}/activities/${actId}`, activity, token);
}
// Push actual production into AgriPlan's own field-history record — the
// same place its History tab and APH/rotation suggestions already read
// from (crop/yield/acres), just with bushels/lastUpdated/source added on
// top. That's real production data showing up where AgriPlan already
// tracks production, not a second parallel node only this badge reads.
// Separate from the `fields` list AgriPlan owns outright (which it
// overwrites wholesale on every autosave), so this write can't get
// clobbered by an open AgriPlan tab.
const apFailures = [];
for (const r of toAgriPlan) {
try {
const aYr = new Date(r.date).getFullYear();
const url = `${FIREBASE_URL}/${AP_BASE}/fieldHistory/${encodeURIComponent(r.apCommon)}/${aYr}.json?auth=${token}`;
const res = await fetch(url, { method: "PUT", headers: { "Content-Type": "application/json" },
body: JSON.stringify({
crop: r.grainName, yield: r.yieldPerAc, acres: String(r.acres),
bushels: r.totalBu, lastUpdated: new Date().toISOString(), source: "agriscale",
}) });
// fetch() only rejects on a real network failure — a 401/403/400 from
// Firebase still resolves normally, so this has to be checked explicitly
// or a permission/auth problem here would silently look like success.
if (!res.ok) {
const body = await res.text().catch(() => "");
apFailures.push(`${r.name}: HTTP ${res.status} ${body}`.trim());
}
} catch(e) { apFailures.push(`${r.name}: ${e.message}`); }
}
setFLExportModal(false);
const parts = [];
const apSent = toAgriPlan.length - apFailures.length;
if (toFieldLog.length) parts.push(`${toFieldLog.length} harvest ${toFieldLog.length===1?"activity":"activities"} added to FieldLog`);
if (apSent) parts.push(`${apSent} field${apSent===1?"":"s"} sent to AgriPlan as actual production`);
if (apFailures.length) parts.push(`⚠ AgriPlan write failed for: ${apFailures.join("; ")}`);
alert(`${apFailures.length ? "⚠️" : "✅"} ${parts.join(" · ")||"Nothing to export"}`);
} catch(e) {
alert("Export failed: " + e.message);
} finally { setFLExporting(false); }
};

const TABS = ["SCALE","BINS","FIELDS","MARKET","COMM",...(perms.canReport?["REPORT"]:[])];
if(loading) return <div style={{textAlign:"center",padding:"60px",fontFamily:"'IBM Plex Mono',monospace",color:"#6a7280"}}>LOADING AGRISCALE...</div>;

return (
<>
<style>{CSS}</style>
<div className="as-wrap" style={{minHeight:"calc(100vh - 50px)",background:AS.pageGradient,display:"flex",alignItems:"flex-start",justifyContent:"center",padding:"16px",fontFamily:"'IBM Plex Mono',monospace"}}>
<div style={{width:"100%",maxWidth:"420px",position:"relative",overflow:"hidden"}}>
<div aria-hidden="true" style={{position:"absolute",right:"-60px",bottom:"-60px",width:"280px",height:"280px",backgroundImage:"url(/icons/icon-512.png)",backgroundSize:"contain",backgroundRepeat:"no-repeat",opacity:0.1,pointerEvents:"none"}}/>

{/* Header */}
<div style={{height:"4px",borderRadius:"4px",background:`linear-gradient(90deg, ${AS.logoGreenSoft}, ${AS.logoGold})`,marginBottom:"12px"}}/>
<div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:"14px"}}>
<div>
<div style={{fontSize:"18px",fontWeight:700,color:AS.textOnDark,letterSpacing:"0.01em"}}>AgriScale</div>
<div style={{fontSize:"12px",color:AS.textOnDarkSoft,marginTop:"1px"}}>{farmName || "Default Farm"}</div>
</div>
<div style={{display:"flex",gap:"5px",flexWrap:"wrap",justifyContent:"flex-end",maxWidth:"180px"}}>
<span style={{fontSize:"10px",color:AS.textSoft,background:AS.cardAlt,border:`1px solid ${AS.border}`,borderRadius:"20px",padding:"3px 9px"}}>{operatorName}</span>
<span style={{fontSize:"10px",fontWeight:600,letterSpacing:"0.02em",color:syncStatus==="live"?AS.tealText:syncStatus==="queued"?AS.danger:AS.textSoft,background:syncStatus==="live"?AS.tealBg:syncStatus==="queued"?AS.dangerBg:AS.cardAlt,borderRadius:"20px",padding:"3px 9px"}}>{syncLabel}</span>
</div>
</div>

{/* Tabs */}
<div style={{display:"flex",gap:"4px",marginBottom:"14px",background:AS.cardAlt,borderRadius:"10px",padding:"4px"}}>
{TABS.map(t=>(
<button key={t} onClick={()=>setTab(t)} style={{cursor:"pointer",flex:1,padding:"8px 4px",fontSize:"12px",fontWeight:500,fontFamily:"'Barlow',sans-serif",borderRadius:"8px",background:tab===t?AS.card:"transparent",color:tab===t?AS.teal:AS.textSoft,border:"none",boxShadow:tab===t?`0 0 0 1px ${AS.border}`:"none",textTransform:"capitalize"}}>
{t.charAt(0)+t.slice(1).toLowerCase()}
</button>
))}
</div>

{/* ── SCALE TAB ── */}
{tab==="SCALE"&&<ScaleTab activeBin={activeBin} activeBinId={activeBinId} activeField={activeField} activeFieldId={activeFieldId} activeUnit={activeUnit} bins={bins} canRecord={canRecord} deleteLoad={deleteLoad} fieldInsUnits={fieldInsUnits} grain={grain} grainIdx={grainIdx} netLbs={netLbs} onKey={onKey} rawLbs={rawLbs} recordLoad={recordLoad} safeGrains={safeGrains} safeTrucks={safeTrucks} setABId={setABId} setAFId={setAFId} setActiveUnit={setActiveUnit} setEL={setEL} setGrainIdx={setGrainIdx} setTare={setTare} setTruckColor={setTruckColor} setUnit={setUnit} sortedBins={sortedBins} sortedFields={sortedFields} tare={tare} truckColor={truckColor} unit={unit}/>}

{/* ── BINS TAB ── */}
{tab==="BINS"&&<BinsTab bins={bins} btnBase={btnBase} farmId={farmId} fields={fields} grains={grains} perms={perms} safeBins={safeBins} save={save} setBins={setBins} setEB={setEB} trucks={trucks}/>}

{/* ── FIELDS TAB ── */}
{tab==="FIELDS"&&<FieldsTab bins={bins} farmId={farmId} fields={fields} grains={grains} openAPImport={openAPImport} openFLImport={openFLImport} perms={perms} safeFields={safeFields} save={save} setEF={setEF} setEL={setEL} setFields={setFields} sortedFields={sortedFields} trucks={trucks}/>}

{/* ── MARKET TAB ── */}
{tab==="MARKET"&&<MarketTab addOrUpdateContract={addOrUpdateContract} addingContract={addingContract} btnBase={btnBase} contracts={contracts} deleteContract={deleteContract} editingContractId={editingContractId} marketingSummary={marketingSummary} perms={perms} safeGrains={safeGrains} setAddingContract={setAddingContract} setEditingContractId={setEditingContractId}/>}

{/* ── COMM TAB ── */}
{tab==="COMM"&&<CommTab bins={bins} btnBase={btnBase} fields={fields} grainIdx={grainIdx} grains={grains} perms={perms} safeGrains={safeGrains} safeTrucks={safeTrucks} save={save} setAG={setAG} setAT={setAT} setEG={setEG} setET={setET} setGrainIdx={setGrainIdx} setGrains={setGrains} setTrucks={setTrucks} trucks={trucks}/>}

{/* ── REPORT TAB ── */}
{tab==="REPORT"&&perms.canReport&&<ReportTab binSummary={binSummary} btnBase={btnBase} guaranteeProgress={guaranteeProgress} openFLExport={openFLExport} perms={perms} safeFields={safeFields} setShowReport={setShowReport} sortedFields={sortedFields} totalLoads={totalLoads} unitBreakdown={unitBreakdown}/>}

</div>
</div>

{/* ── Modals ── */}
{editBin&&<BinMo bin={editBin} grains={grains} onSave={f=>{const nb=safeBins.map(b=>b.id===editBin.id?{...editBin,...f,capacityBu:Number(f.capacityBu),storedLbs:Number(f.storedLbs)}:b);setBins(nb);save(fields,nb,grains,trucks);setEB(null);}} onDelete={()=>{if(bins.length<2)return alert("Need at least one bin.");const nb=bins.filter(b=>b.id!==editBin.id);setBins(nb);save(fields,nb,grains,trucks);setEB(null);}} onClose={()=>setEB(null)} canDelete={bins.length>1}/>}
{editField&&<FieldMo field={editField} perms={perms} onSave={f=>{const nf=safeFields.map(ff=>ff.id===editField.id?{...editField,...f}:ff);setFields(nf);save(nf,bins,grains,trucks);setEF(null);}} onClose={()=>setEF(null)}/>}

{/* ── FieldLog Export Modal ── */}
{flExportModal&&(
<FieldLogExportModal btnBase={btnBase} exportToFieldLog={exportToFieldLog} flExportData={flExportData} flExportSel={flExportSel} flExporting={flExporting} sendActualsToAgriPlan={sendActualsToAgriPlan} setFLExportModal={setFLExportModal} setFLExportSel={setFLExportSel} setSendActualsToAgriPlan={setSendActualsToAgriPlan}/>
)}
{flImportModal&&(
<FieldLogImportModal btnBase={btnBase} buildImportName={buildImportName} fields={fields} flAcresOv={flAcresOv} flApByName={flApByName} flFields={flFields} flLoading={flLoading} flSelected={flSelected} importFLFields={importFLFields} importNameFormat={importNameFormat} includeFieldNum={includeFieldNum} setFLAcresOv={setFLAcresOv} setFLImportModal={setFLImportModal} setFLSelected={setFLSelected} setImportNameFormat={setImportNameFormat} setIncludeFieldNum={setIncludeFieldNum}/>
)}
{apImportModal&&(
<AgriPlanImportModal apAcresOv={apAcresOv} apFields={apFields} apLoading={apLoading} apSelected={apSelected} btnBase={btnBase} buildImportName={buildImportName} fields={fields} importAPFields={importAPFields} importNameFormat={importNameFormat} includeFieldNum={includeFieldNum} setAPAcresOv={setAPAcresOv} setAPImportModal={setAPImportModal} setAPSelected={setAPSelected} setImportNameFormat={setImportNameFormat} setIncludeFieldNum={setIncludeFieldNum}/>
)}
{(addGrain||editGrain)&&<GrainMo grain={editGrain} onSave={f=>{let ng;if(editGrain){ng=safeGrains.map((g,i)=>i===editGrain.idx?{...g,name:f.name.trim().toUpperCase(),bushel_lbs:parseInt(f.bushel_lbs)||60}:g);}else{const color=GRAIN_COLORS[grains.length%GRAIN_COLORS.length];ng=[...grains,{name:f.name.trim().toUpperCase(),bushel_lbs:parseInt(f.bushel_lbs)||60,color}];}setGrains(ng);save(fields,bins,ng,trucks);setAG(false);setEG(null);}} onClose={()=>{setAG(false);setEG(null);}}/>}
{(addTruck||editTruck)&&<TruckMo truck={editTruck} onSave={f=>{let nt;if(editTruck){nt=safeTrucks.map((t,i)=>i===editTruck.idx?{...t,name:f.name.trim().toUpperCase(),hex:f.hex,border:f.hex,text:f.text}:t);}else{nt=[...trucks,{id:genId(),name:f.name.trim().toUpperCase(),hex:f.hex,border:f.hex,text:f.text}];}setTrucks(nt);save(fields,bins,grains,nt);setAT(false);setET(null);}} onClose={()=>{setAT(false);setET(null);}}/>}
{editLoad&&<LoadMo load={editLoad.load} fieldId={editLoad.fieldId} fields={safeFields} bins={safeBins} grains={safeGrains}
insuranceUnits={(safeFields.find(f=>f.id===editLoad.fieldId)?.insuranceUnits||[]).map(u=>typeof u==="string"?u:(u?.name||"")).filter(Boolean)}
onSave={updateLoad} onDelete={deleteLoad} onSplit={splitLoad} onClose={()=>setEL(null)}/>}
{showReport&&<PrintReport fields={safeFields} bins={safeBins} grains={safeGrains} onClose={()=>setShowReport(false)}/>}
</>
);
}