import { fbSaveYears, fbSaveFields, fbSaveHistRevenue } from "./firebase.js";
import { DATA_VERSION } from "./constants.js";
import { INITIAL_FIELDS } from "./farmData/flatAcre.js";
import { ps } from "./planState.js";

// ── Historical Revenue Storage ────────────────────────────────────────────────
export function loadHistRevenue() { return loadHistRevCache(); }
export function saveHistRevenue(data) {
  saveHistRevCache(data);
  fbSaveHistRevenue(data).catch(()=>{});
}
// ── Sync helpers — write to Firebase, mirror to localStorage as offline cache ──
// Set to true when running inside Agri Logix (tenantId present) — skips localStorage
/* _isAgriLogixTenant → ps.isAgriLogixTenant (planState) */
/* _expRates → ps.expRates (planState) */
/* _cropRates → ps.cropRates (planState) */
/* _tenantCrops → ps.tenantCrops (planState) */
/* _globallyIneligible → ps.globallyIneligible (planState) */
/* _aphData → ps.aphData (planState) */
/* _fieldHistory → ps.fieldHistory (planState) */
/* _cropPrices → ps.cropPrices (planState) */
/* _tenantIdCache → ps.tenantIdCache (planState) */

// ── Tenant-mode offline cache (mirrors AgriScale's queue/retry pattern) ──────
function tenantCacheKey(tid, year){ return `agriplan_tenant_${tid}_${year}`; }
function tenantQueueKey(tid, year){ return `agriplan_tenant_queue_${tid}_${year}`; }
export function loadTenantFieldsCache(tid, year){
  try{ const r=localStorage.getItem(tenantCacheKey(tid,year)); return r?JSON.parse(r):null; }
  catch{ return null; }
}
export function saveTenantFieldsCache(tid, year, fields){
  try{ localStorage.setItem(tenantCacheKey(tid,year), JSON.stringify(fields)); }catch{}
}
export function loadTenantQueue(tid, year){
  try{ const r=localStorage.getItem(tenantQueueKey(tid,year)); return r?JSON.parse(r):null; }
  catch{ return null; }
}
function saveTenantQueue(tid, year, fields){
  try{ localStorage.setItem(tenantQueueKey(tid,year), JSON.stringify({fields,savedAt:Date.now()})); }catch{}
}
export function clearTenantQueue(tid, year){
  try{ localStorage.removeItem(tenantQueueKey(tid,year)); }catch{}
}
export function lsKey(year){ return `agriplan_fields_${year}`; }
export function loadYears(){
  try{ const y=localStorage.getItem("agriplan_years"); return y?JSON.parse(y):["2026"]; }
  catch{ return ["2026"]; }
}
export function saveYears(years){
  try{ localStorage.setItem("agriplan_years",JSON.stringify(years)); }catch{}
  fbSaveYears(years).catch(()=>{});
}
export function loadFields(year){
  if(ps.isAgriLogixTenant) return ps.tenantIdCache ? (loadTenantFieldsCache(ps.tenantIdCache, year) || []) : [];
  // Try localStorage cache first (fast/offline)
  try{
    const raw=localStorage.getItem(lsKey(year));
    if(raw){
      const parsed=JSON.parse(raw);
      const savedVersion=localStorage.getItem('agriplan_data_version');
      if(parsed&&parsed.length>0&&savedVersion===DATA_VERSION) return parsed;
    }
  }catch{}
  // Fall back to INITIAL_FIELDS for 2026
  if(year==="2026"){
    const fresh=INITIAL_FIELDS.map(f=>({...f,expenseOverrides:{...f.expenseOverrides}}));
    try{
      localStorage.setItem(lsKey(year),JSON.stringify(fresh));
      localStorage.setItem('agriplan_data_version',DATA_VERSION);
    }catch{}
    return fresh;
  }
  return [];
}
export function saveFields(year, fields, onStatus){
  if(!ps.isAgriLogixTenant){
    try{ localStorage.setItem(lsKey(year),JSON.stringify(fields)); }catch{}
  } else if(ps.tenantIdCache){
    // Local-first, same as AgriScale: cache + queue BEFORE attempting the network write,
    // so a dropped connection never loses data — only delays the sync.
    saveTenantFieldsCache(ps.tenantIdCache, year, fields);
    saveTenantQueue(ps.tenantIdCache, year, fields);
  }
  if(onStatus) onStatus('saving');
  fbSaveFields(year, fields)
    .then(()=>{
      if(ps.isAgriLogixTenant && ps.tenantIdCache) clearTenantQueue(ps.tenantIdCache, year);
      if(onStatus) onStatus('saved');
    })
    .catch((e)=>{
      console.error("🔴 AgriPlan Firebase save FAILED:",e.message);
      // Distinguish "genuinely offline, safely queued" from "server rejected it" —
      // the former shouldn't read as alarming since nothing was lost.
      if(onStatus) onStatus(navigator.onLine ? 'error' : 'queued');
    });
}
function loadHistRevCache(){
  try{ const r=localStorage.getItem('agriplan_hist_revenue'); return r?JSON.parse(r):{} }
  catch{ return {}; }
}
export function saveHistRevCache(data){
  try{ localStorage.setItem('agriplan_hist_revenue',JSON.stringify(data)); }catch{}
}
