import { useState } from "react";
import { FIREBASE_URL } from "../../../../core/config.js";
import { VIA_TERRA_FARM_ID } from "../../farmData/flatAcre.js";

// ── One-time Flat Acre Farms / Via Terra workbook import ───────────────────
// Uses the currently logged-in user's own Firebase session (tenantId/token from
// props) — no separate credentials ever change hands. Reads the pre-built data
// file at /flatAcreImportData.json and safely merges it in: anything already
// saved at a given path is left untouched, only missing records get added.
export function ImportWorkbookModal({ tenantId, token, onClose }) {
  const [status, setStatus] = useState("idle"); // idle | running | done | error
  const [log, setLog] = useState([]);
  const addLog = (msg) => setLog(l => [...l, msg]);
    const DB = FIREBASE_URL;
  const fieldKey = (f) => `${(f.common||"").trim().toLowerCase()}|${String(f.fieldNum||"").trim().toLowerCase()}`;

  async function dbGet(path) {
    const res = await fetch(`${DB}/${path}.json?auth=${token}`);
    if (!res.ok) throw new Error(`GET ${path} -> ${res.status}`);
    return res.json();
  }
  async function dbPut(path, value) {
    const res = await fetch(`${DB}/${path}.json?auth=${token}`, {
      method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(value),
    });
    if (!res.ok) throw new Error(`PUT ${path} -> ${res.status}: ${await res.text()}`);
  }

  async function importAgriPlanYears(entityFields, basePath, label) {
    for (const [year, newFields] of Object.entries(entityFields || {})) {
      if (!newFields.length) continue;
      const path = `tenants/${tenantId}/${basePath}/fields/${year}`;
      const existingObj = (await dbGet(path)) || {};
      const existingByKey = new Map(Object.values(existingObj).map(f => [fieldKey(f), f]));
      const merged = { ...existingObj };
      let nextIdx = Object.keys(existingObj).length, added = 0, skipped = 0;
      for (const f of newFields) {
        if (existingByKey.has(fieldKey(f))) { skipped++; continue; }
        merged[String(nextIdx++)] = f; added++;
      }
      await dbPut(path, merged);
      addLog(`${label} ${year}: +${added} new field-years, ${skipped} already present`);
    }
  }

  async function importListPath(path, list, keyFn, label) {
    const existingObj = (await dbGet(path)) || {};
    const existingKeys = new Set(Object.values(existingObj).map(keyFn));
    const merged = { ...existingObj };
    let nextIdx = Object.keys(existingObj).length, added = 0;
    for (const f of (list || [])) {
      if (existingKeys.has(keyFn(f))) continue;
      merged[f.id != null ? String(f.id) : String(nextIdx++)] = f; added++;
    }
    await dbPut(path, merged);
    addLog(`${label}: +${added} new`);
  }

  const run = async () => {
    setStatus("running"); setLog([]);
    try {
      const resp = await fetch("/flatAcreImportData.json");
      if (!resp.ok) throw new Error("Could not load /flatAcreImportData.json");
      const { agriPlanFields, currentFields } = await resp.json();

      const farmPath = `tenants/${tenantId}/farms/${VIA_TERRA_FARM_ID}/profile`;
      const existingFarm = await dbGet(farmPath);
      if (!existingFarm) {
        await dbPut(farmPath, { id: VIA_TERRA_FARM_ID, name: "Via Terra", color: "#1a4a80", createdAt: new Date().toISOString() });
        addLog("Created Via Terra farm.");
      } else {
        addLog("Via Terra farm already exists — leaving it as-is.");
      }

      addLog("Importing AgriPlan — Flat Acre Farms…");
      await importAgriPlanYears(agriPlanFields.flatAcre, "agriPlan", "Flat Acre Farms");
      addLog("Importing AgriPlan — Via Terra…");
      await importAgriPlanYears(agriPlanFields.viaTerra, `farms/${VIA_TERRA_FARM_ID}/agriPlan`, "Via Terra");

      addLog("Importing AgriScale field lists…");
      await importListPath(`tenants/${tenantId}/agriScale/fields`, currentFields.flatAcre.agriScaleFields, f=>(f.name||"").trim().toLowerCase(), "Flat Acre Farms AgriScale");
      await importListPath(`tenants/${tenantId}/farms/${VIA_TERRA_FARM_ID}/agriScale/fields`, currentFields.viaTerra.agriScaleFields, f=>(f.name||"").trim().toLowerCase(), "Via Terra AgriScale");

      addLog("Importing FieldLog field lists…");
      await importListPath(`tenants/${tenantId}/fieldlog/fields`, currentFields.flatAcre.fieldLogFields, f=>(f.name||"").trim().toLowerCase(), "Flat Acre Farms FieldLog");
      await importListPath(`tenants/${tenantId}/farms/${VIA_TERRA_FARM_ID}/fieldlog/fields`, currentFields.viaTerra.fieldLogFields, f=>(f.name||"").trim().toLowerCase(), "Via Terra FieldLog");

      addLog("Done — switch farms using the picker at the top to see Via Terra.");
      setStatus("done");
    } catch (e) {
      addLog("ERROR: " + e.message);
      setStatus("error");
    }
  };

  return (<div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.7)",zIndex:300,display:"flex",alignItems:"center",justifyContent:"center"}}>
    <div style={{background:"#fff",borderRadius:10,padding:24,width:560,maxHeight:"80vh",overflowY:"auto"}}>
      <div style={{fontFamily:"'Playfair Display',serif",fontSize:20,marginBottom:12,color:"#1a4010"}}>Import Flat Acre / Via Terra Workbook Data</div>
      <div style={{fontSize:13,color:"#527a38",marginBottom:16,lineHeight:1.5}}>
        Imports 12 years of crop-plan data (2015-2026) and 9 years of expenses (2018-2026) for both Flat
        Acre Farms and Via Terra. Creates the Via Terra farm if it doesn't exist yet. Safe to run more than
        once — anything already saved is left alone, only missing records get added.
      </div>
      {status==="idle" && <button onClick={run} style={{padding:"10px 18px",background:"#2a7010",color:"#fff",border:"none",borderRadius:6,cursor:"pointer",fontSize:14}}>Start Import</button>}
      {status!=="idle" && <div style={{background:"#f4f8ef",border:"1px solid #ccdda0",borderRadius:6,padding:12,fontFamily:"'IBM Plex Mono',monospace",fontSize:11,maxHeight:300,overflowY:"auto"}}>
        {log.map((l,i)=><div key={i}>{l}</div>)}
        {status==="running" && <div>Working…</div>}
      </div>}
      <div style={{marginTop:16,display:"flex",justifyContent:"flex-end",gap:8}}>
        <button onClick={onClose} style={{padding:"8px 16px",background:"transparent",border:"1px solid #ccc",borderRadius:6,cursor:"pointer"}}>{status==="done"?"Close & Refresh":"Cancel"}</button>
      </div>
    </div>
  </div>);
}
