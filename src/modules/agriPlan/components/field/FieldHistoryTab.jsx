import { useState, useMemo, useEffect } from "react";
import { fbSaveFields } from "../../firebase.js";
import { calc, getCropProfitability } from "../../calc.js";
import { RevenueInputModal } from "../modals/RevenueInputModal.jsx";
import { ALL_CROPS, EXP } from "../../constants.js";
import { CROP_EXP_DEFAULTS, DEFAULT_RATES, WORKBOOK_PRODUCTION } from "../../farmData/flatAcre.js";
import { ps } from "../../planState.js";
import { getCropSuggestions, resolveFieldHistoryEntry } from "../../rotation.js";
import { loadHistRevenue, saveHistRevenue } from "../../storage.js";
import { cropColor, f$, f2, getRevKey } from "../../utils.js";

export function FieldHistoryTab({ field, plannedNextCrop=null, onPlanNextYear, activeYear, allFields, years, createYear, switchYear, onUpdate, tenantId, manualHistory={}, onSaveHistory, fieldRestrictions={} }) {
  // Prefer this field's OWN history — whatever the grower actually entered for it
  // via this History tab (manualHistory, keyed by year -> {crop,yield,acres}) —
  // over the legacy HISTORY_DATA seed table. That table is old demo/import data
  // for a completely different set of farms and matching against it by common
  // name alone was silently handing back someone else's crop history whenever a
  // name happened to collide. See resolveFieldHistoryEntry (shared with the
  // CropSelect header picker, so both read the exact same history).
  const histEntry = useMemo(() => resolveFieldHistoryEntry(field, manualHistory, tenantId), [field.common, field.fieldNum, field.legal, manualHistory, tenantId]);

  // This year's crop counts toward next year's rotation even if it was never
  // typed into the history list (same as the Crop Plan grid).
  const suggestEntry = useMemo(() => {
    const history = { ...(histEntry?.history || {}) };
    if (field.crop && !history[activeYear]) history[activeYear] = field.crop;
    return Object.keys(history).length ? { ...(histEntry || {}), common: field.common, history } : null;
  }, [histEntry, field.crop, field.common, activeYear]);
  const suggestions = useMemo(() => getCropSuggestions(suggestEntry, activeYear, fieldRestrictions, field.common), [suggestEntry, activeYear, fieldRestrictions, field.common]);
  const HIST_YEARS_ALL = ["2015","2016","2017","2018","2019","2020","2021","2022","2023","2024","2025","2026"];

  // ── Manual history state ──────────────────────────────────────────────────
  const [manHist, setManHist] = useState({...manualHistory});
  const [addingYear, setAddingYear] = useState(false);
  const [newRow, setNewRow] = useState({year:"", crop:"", yield:"", acres:""});
  const [editingYear, setEditingYear] = useState(null);
  const [editRow, setEditRow] = useState({});
  useEffect(()=>{ setManHist({...manualHistory}); },[manualHistory]);

  // APH-imported years for this field, merged in alongside manual entries so
  // this table matches what "All History" already shows for the same field
  // (see HistoryView) instead of only ever showing what's been typed here by
  // hand. Read-only — edit by re-importing the APH PDF, not inline — and
  // manual entries win if a year somehow exists in both.
  const aphYearsForField = useMemo(() => {
    const entry = (ps.aphData && ps.aphData[field.common]) || {};
    const out = {};
    Object.entries(entry).forEach(([crop, cropData]) => {
      Object.entries(cropData?.years || {}).forEach(([y, yd]) => {
        if (!manHist[y]) out[y] = { crop, yield: yd?.yield || "", acres: yd?.acres || "", source: "aph" };
      });
    });
    return out;
  }, [field.common, manHist]);

  const allEnteredYears = [...new Set([...Object.keys(manHist), ...Object.keys(aphYearsForField)])].sort((a,b)=>b.localeCompare(a));
  const rowData = { ...aphYearsForField, ...manHist };

  const saveRow = (year, data) => {
    const updated = {...manHist, [year]: data};
    setManHist(updated);
    onSaveHistory && onSaveHistory(updated);
  };

  const deleteRow = year => {
    const updated = {...manHist};
    delete updated[year];
    setManHist(updated);
    onSaveHistory && onSaveHistory(updated);
  };

  const commitNew = () => {
    if(!newRow.year || !newRow.crop) return;
    saveRow(newRow.year, {crop:newRow.crop, yield:newRow.yield||"", acres:newRow.acres||""});
    setNewRow({year:"", crop:"", acres:""}); setAddingYear(false);
  };

  const commitEdit = () => {
    if(!editingYear) return;
    saveRow(editingYear, {crop:editRow.crop, yield:editRow.yield||"", acres:editRow.acres||""});
    setEditingYear(null);
  };

  const cropOpts = (ps.tenantCrops||ALL_CROPS);
  const inpS = {border:"1px solid #2a4030",borderRadius:4,padding:"4px 7px",fontSize:12,color:"#1a3010",fontFamily:"'Barlow',sans-serif",outline:"none",background:"#fff"};

  // Revenue modal state
  const [editYear, setEditYear] = useState(null);
  const [histRev, setHistRev] = useState(() => loadHistRevenue());

  const saveRev = (year, entry) => {
    const updated = { ...histRev };
    const key = getRevKey(field, year);
    if (entry === null) { delete updated[key]; }
    else { updated[key] = entry; }
    setHistRev(updated);
    saveHistRevenue(updated);
    setEditYear(null);
  };

  // Build financial data for each year
  const yearNetMap = useMemo(() => {
    const map = {};
    const fieldKey = field.common + '|' + field.fieldNum;

    // 1. Active year from live fields (highest priority)
    if (allFields) {
      const match = allFields.find(f => f.common === field.common && f.legal === field.legal && f.fieldNum === field.fieldNum)
      || allFields.find(f => f.common === field.common && f.legal === field.legal);
      if (match) {
        const c = calc(match);
        map[activeYear] = { net: c.net, revenue: c.revenue, expenses: c.expenses, expRate: c.expRate, crop: match.crop, source: 'plan' };
      }
    }
    // 2. Other AgriPlan years from localStorage
    for (const yr of HIST_YEARS_ALL) {
      if (yr === activeYear) continue;
      try {
        const raw = localStorage.getItem('agriplan_fields_' + yr);
        if (!raw) continue;
        const saved = JSON.parse(raw);
        const match = saved.find(f => f.common === field.common && f.legal === field.legal && f.fieldNum === field.fieldNum)
          || saved.find(f => f.common === field.common && f.legal === field.legal);
        if (match) {
          const c = calc(match);
          map[yr] = { net: c.net, revenue: c.revenue, expenses: c.expenses, expRate: c.expRate, crop: match.crop, source: 'plan' };
        }
      } catch {}
    }
    // 3. Workbook production data (col S × T) - fills in gaps.
    // WORKBOOK_PRODUCTION, like HISTORY_DATA, is Flat Acre Farms' own real
    // imported revenue/yield numbers — gated the same way so another tenant
    // with a same-named field never has Flat Acre's actual $ figures folded
    // into their history table.
  const wbFieldKey2 = field.common + '|' + field.fieldNum;
  const wbField = ps.flatAcreData ? (WORKBOOK_PRODUCTION[fieldKey] || WORKBOOK_PRODUCTION[wbFieldKey2]) : null;
    if (wbField) {
      for (const yr of HIST_YEARS_ALL) {
        if (map[yr]) continue;
        const wd = wbField[yr];
        if (!wd) continue;
        const expRate = EXP.reduce((s,[k]) => {
          const cd = CROP_EXP_DEFAULTS[wd.crop];
          const _rates=ps.expRates||DEFAULT_RATES; const _crd=ps.cropRates||CROP_EXP_DEFAULTS; const _cd=_crd[field.crop]; return s + (_cd && _cd[k] !== undefined ? _cd[k] : _rates[k]??0);
        }, 0);
        const expenses = expRate * field.acres;
        const revenue = wd.revenue || 0;
        map[yr] = {
          revenue,
          expenses: revenue > 0 ? expenses : null,
          expRate: revenue > 0 ? expRate : null,
          net: revenue > 0 ? revenue - expenses : null,
          crop: wd.crop,
          bu_per_ac: wd.bu_per_ac,
          sold_price: wd.sold_price,
          total_bu: wd.total_bu,
          source: wd.revenue ? 'workbook' : 'workbook_yield',
        };
      }
    }
    // 4. Manually entered data - fills remaining gaps
    for (const yr of HIST_YEARS_ALL) {
      if (map[yr]) continue;
      const key = getRevKey(field, yr);
      if (histRev[key]) {
        const d = histRev[key];
        map[yr] = {
          net: d.revenue - d.totalExpenses,
          revenue: d.revenue,
          expenses: d.totalExpenses,
          expRate: field.acres > 0 ? d.totalExpenses / field.acres : 0,
          crop: d.crop,
          source: 'manual',
        };
      }
    }
    return map;
  }, [field.common, field.legal, activeYear, allFields, histRev]);

  const nextYear = String(+activeYear + 1);
  const hasCropData = histEntry && Object.keys(histEntry.history).length > 0;

  const handlePlant = (crop) => {
    // Inside AgriPlan this saves straight to next year's plan (same as the
    // Crop Plan grid) without switching years.
    if (onPlanNextYear) { onPlanNextYear([{ common: field.common, fieldNum: field.fieldNum, acres: field.acres, crop }]); return; }
    const ny = nextYear;
    const yearExists = years && years.includes(ny);

    const applyToYear = () => {
      // Read the saved fields for nextYear from localStorage
      try {
        const raw = localStorage.getItem('agriplan_fields_' + ny);
        if (raw) {
          const savedFields = JSON.parse(raw);
          const match = savedFields.find(f => f.common === field.common && f.fieldNum === field.fieldNum)
                     || savedFields.find(f => f.common === field.common && Math.abs(f.acres - field.acres) < 1);
          if (match) {
            const updated = savedFields.map(f => f.id === match.id ? {...f, crop} : f);
            localStorage.setItem('agriplan_fields_' + ny, JSON.stringify(updated));
            fbSaveFields(ny, updated).catch(() => {});
          }
        }
      } catch(e) { console.warn('handlePlant error:', e); }
      switchYear && switchYear(ny);
    };

    if (!yearExists) {
      // Create the year as a copy of active year first, then apply
      createYear && createYear(ny, 'copy', activeYear);
      // createYear switches to the new year, so we wait a tick then update
      setTimeout(applyToYear, 600);
    } else {
      applyToYear();
    }
  };

  return (
    <div>
      {/* ── Manual crop history entry ───────────────────────────────────── */}
      {(tenantId || Object.keys(manHist).length > 0) && (
        <div style={{background:"#f6f9f0",border:"1px solid #c8e0a8",borderRadius:8,padding:16,marginBottom:20}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10}}>
            <div style={{fontWeight:700,fontSize:13,color:"#1a4010"}}>📋 Crop History — {field.common}</div>
            {!addingYear&&<button onClick={()=>{setAddingYear(true);setNewRow({year:"",crop:"",yield:"",acres:String(field.acres||"")});}} style={{background:"#2a7a18",color:"#fff",border:"none",borderRadius:4,padding:"4px 14px",fontSize:11,fontWeight:700,cursor:"pointer",fontFamily:"'Barlow',sans-serif"}}>+ Add Year</button>}
          </div>
          {allEnteredYears.length===0&&!addingYear&&<div style={{fontSize:12,color:"#9aaa80",textAlign:"center",padding:"12px 0"}}>No history entered yet — click + Add Year to start</div>}
          {(allEnteredYears.length>0||addingYear)&&(
            <table style={{width:"100%",borderCollapse:"collapse",fontSize:12}}>
              <thead><tr style={{background:"#1e3a18",color:"#c8e8a0"}}>
                {["Year","Crop","Yield (bu/ac)","Acres",""].map(h=><th key={h} style={{padding:"5px 8px",textAlign:"left",fontSize:10,letterSpacing:0.5}}>{h}</th>)}
              </tr></thead>
              <tbody>
                {allEnteredYears.map((yr,i)=>(
                  editingYear===yr?(
                    <tr key={yr} style={{background:"#eaf5e0"}}>
                      <td style={{padding:"4px 6px",fontWeight:700,color:"#1a4010"}}>{yr}</td>
                      <td style={{padding:"4px 6px"}}><select value={editRow.crop||""} onChange={e=>setEditRow(p=>({...p,crop:e.target.value}))} style={{border:"1px solid #2a4030",borderRadius:4,padding:"4px 7px",fontSize:12,fontFamily:"'Barlow',sans-serif",outline:"none",width:"100%"}}><option value="">—</option>{cropOpts.map(c=><option key={c}>{c}</option>)}</select></td>
                      <td style={{padding:"4px 6px"}}><input type="number" value={editRow.yield||""} onChange={e=>setEditRow(p=>({...p,yield:e.target.value}))} style={{border:"1px solid #2a4030",borderRadius:4,padding:"4px 7px",fontSize:12,fontFamily:"'Barlow',sans-serif",outline:"none",width:70}}/></td>
                      <td style={{padding:"4px 6px"}}><input type="number" value={editRow.acres||""} onChange={e=>setEditRow(p=>({...p,acres:e.target.value}))} style={{border:"1px solid #2a4030",borderRadius:4,padding:"4px 7px",fontSize:12,fontFamily:"'Barlow',sans-serif",outline:"none",width:70}}/></td>
                      <td style={{padding:"4px 6px"}}><button onClick={commitEdit} style={{background:"#2a7a18",color:"#fff",border:"none",borderRadius:3,padding:"3px 10px",fontSize:11,cursor:"pointer",marginRight:4}}>✓</button><button onClick={()=>setEditingYear(null)} style={{background:"#f0f0f0",border:"1px solid #ccc",borderRadius:3,padding:"3px 8px",fontSize:11,cursor:"pointer"}}>✕</button></td>
                    </tr>
                  ):aphYearsForField[yr]?(
                    <tr key={yr} style={{background:i%2===0?"#f6f4e8":"#fffdf6",borderBottom:"1px solid #ecdfc0"}} title="Imported from an APH PDF — edit by re-importing, not inline">
                      <td style={{padding:"5px 8px",fontWeight:700,color:"#7a5a1a"}}>{yr}</td>
                      <td style={{padding:"5px 8px"}}><span style={{background:"#f0e2b8",padding:"1px 8px",borderRadius:3,fontSize:11,fontWeight:600,color:"#7a5a1a"}}>{aphYearsForField[yr].crop||"—"}</span></td>
                      <td style={{padding:"5px 8px",fontFamily:"'IBM Plex Mono',monospace"}}>{aphYearsForField[yr].yield||"—"}</td>
                      <td style={{padding:"5px 8px",fontFamily:"'IBM Plex Mono',monospace"}}>{aphYearsForField[yr].acres||"—"}</td>
                      <td style={{padding:"5px 8px",fontSize:10,color:"#a08040"}}>📄 APH</td>
                    </tr>
                  ):(
                    <tr key={yr} style={{background:i%2===0?"#f6f9f0":"#fff",borderBottom:"1px solid #e0eccc"}}>
                      <td style={{padding:"5px 8px",fontWeight:700,color:"#1a4010"}}>{yr}</td>
                      <td style={{padding:"5px 8px"}}><span style={{background:"#d4ecc0",padding:"1px 8px",borderRadius:3,fontSize:11,fontWeight:600,color:"#2a6010"}}>{manHist[yr].crop||"—"}</span></td>
                      <td style={{padding:"5px 8px",fontFamily:"'IBM Plex Mono',monospace"}}>{manHist[yr].yield||"—"}</td>
                      <td style={{padding:"5px 8px",fontFamily:"'IBM Plex Mono',monospace"}}>{manHist[yr].acres||"—"}</td>
                      <td style={{padding:"5px 8px"}}><button onClick={()=>{setEditingYear(yr);setEditRow({...manHist[yr]});}} style={{background:"none",border:"1px solid #5a9040",borderRadius:3,padding:"2px 8px",fontSize:10,cursor:"pointer",color:"#3a7020",marginRight:4}}>✏️</button><button onClick={()=>deleteRow(yr)} style={{background:"none",border:"1px solid #c04040",borderRadius:3,padding:"2px 8px",fontSize:10,cursor:"pointer",color:"#c04040"}}>✕</button></td>
                    </tr>
                  )
                ))}
                {addingYear&&(
                  <tr style={{background:"#eaf5e0"}}>
                    <td style={{padding:"4px 6px"}}><select value={newRow.year} onChange={e=>setNewRow(p=>({...p,year:e.target.value}))} style={{border:"1px solid #2a4030",borderRadius:4,padding:"4px 7px",fontSize:12,fontFamily:"'Barlow',sans-serif",outline:"none",width:"100%"}}><option value="">Year</option>{HIST_YEARS_ALL.filter(y=>!manHist[y]).map(y=><option key={y}>{y}</option>)}</select></td>
                    <td style={{padding:"4px 6px"}}><select value={newRow.crop} onChange={e=>setNewRow(p=>({...p,crop:e.target.value}))} style={{border:"1px solid #2a4030",borderRadius:4,padding:"4px 7px",fontSize:12,fontFamily:"'Barlow',sans-serif",outline:"none",width:"100%"}}><option value="">Crop</option>{cropOpts.map(c=><option key={c}>{c}</option>)}</select></td>
                    <td style={{padding:"4px 6px"}}><input type="number" placeholder="bu/ac" value={newRow.yield} onChange={e=>setNewRow(p=>({...p,yield:e.target.value}))} style={{border:"1px solid #2a4030",borderRadius:4,padding:"4px 7px",fontSize:12,fontFamily:"'Barlow',sans-serif",outline:"none",width:70}}/></td>
                    <td style={{padding:"4px 6px"}}><input type="number" placeholder="ac" value={newRow.acres} onChange={e=>setNewRow(p=>({...p,acres:e.target.value}))} style={{border:"1px solid #2a4030",borderRadius:4,padding:"4px 7px",fontSize:12,fontFamily:"'Barlow',sans-serif",outline:"none",width:70}}/></td>
                    <td style={{padding:"4px 6px"}}><button onClick={commitNew} disabled={!newRow.year||!newRow.crop} style={{background:(!newRow.year||!newRow.crop)?"#aac890":"#2a7a18",color:"#fff",border:"none",borderRadius:3,padding:"3px 10px",fontSize:11,cursor:"pointer",marginRight:4}}>✓ Add</button><button onClick={()=>setAddingYear(false)} style={{background:"#f0f0f0",border:"1px solid #ccc",borderRadius:3,padding:"3px 8px",fontSize:11,cursor:"pointer"}}>✕</button></td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
          {allEnteredYears.length>0&&<div style={{fontSize:10,color:"#9aaa80",marginTop:8}}>History is used for rotation planning and crop suggestions. Yield and acres are optional.</div>}
        </div>
      )}

      {/* Revenue Input Modal */}
      {editYear && (
        <RevenueInputModal
          field={field}
          year={editYear}
          crop={yearNetMap[editYear]?.crop || histEntry?.history[editYear] || ''}
          existingData={histRev[getRevKey(field, editYear)] || null}
          onSave={entry => saveRev(editYear, entry)}
          onClose={() => setEditYear(null)}
        />
      )}

      <div style={{display:"grid",gridTemplateColumns:"1fr 280px",gap:20,alignItems:"start"}}>
        {/* History table */}
        <div>
          <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:10}}>
            <div style={{fontSize:11,fontWeight:600,color:"#3a6020",textTransform:"uppercase",letterSpacing:0.8}}>
              Crop & Revenue History — {field.common}
            </div>
            <div style={{fontSize:10,color:"#7a9260",fontStyle:"italic"}}>Click ✏ to enter revenue for any year</div>
          </div>

          {!hasCropData && (
            <div style={{padding:"16px",background:"#f8fbf5",border:"1px solid #ccdda0",borderRadius:6,color:"#7a9260",fontSize:12}}>
              No crop or revenue history for this field yet — add past years above.
            </div>
          )}

          {hasCropData && (
            <table style={{width:"100%",borderCollapse:"collapse",fontSize:12}}>
              <thead>
                <tr>
                  <th style={{padding:"5px 10px",background:"#1e3a18",color:"#c8e8a0",fontSize:9,textTransform:"uppercase",letterSpacing:0.6,textAlign:"left",width:55}}>Year</th>
                  <th style={{padding:"5px 10px",background:"#1e3a18",color:"#c8e8a0",fontSize:9,textTransform:"uppercase",letterSpacing:0.6,textAlign:"left"}}>Crop</th>
                  <th style={{padding:"5px 10px",background:"#1e3a18",color:"#c8e8a0",fontSize:9,textTransform:"uppercase",letterSpacing:0.6,textAlign:"right"}}>Revenue</th>
                  <th style={{padding:"5px 10px",background:"#1e3a18",color:"#c8e8a0",fontSize:9,textTransform:"uppercase",letterSpacing:0.6,textAlign:"right"}}>Exp $/ac</th>
                  <th style={{padding:"5px 10px",background:"#1e3a18",color:"#c8e8a0",fontSize:9,textTransform:"uppercase",letterSpacing:0.6,textAlign:"right"}}>Net Income</th>
                  <th style={{padding:"5px 4px",background:"#1e3a18",color:"#c8e8a0",fontSize:9,textAlign:"center",width:32}}></th>
                </tr>
              </thead>
              <tbody>
                {HIST_YEARS_ALL.map((yr,i) => {
                  const histCrop = histEntry?.history[yr];
                  const fin = yearNetMap[yr];
                  const isActive = yr === activeYear;
                  const cropToShow = fin?.crop || histCrop;
                  const isManual = fin?.source === 'manual';

                  if (!cropToShow && !fin) return (
                    <tr key={yr} style={{background:i%2===0?"#f6f9f0":"#fff"}}>
                      <td style={{padding:"4px 10px",fontFamily:"'IBM Plex Mono',monospace",fontSize:10,color:"#b0c0a0",borderBottom:"1px solid #eef4e8"}}>{yr}</td>
                      <td colSpan={4} style={{padding:"4px 10px",color:"#c0cdb0",fontSize:10,borderBottom:"1px solid #eef4e8"}}>No data</td>
                      <td style={{padding:"4px 4px",borderBottom:"1px solid #eef4e8",textAlign:"center"}}>
                        <button onClick={()=>setEditYear(yr)} title="Enter revenue data"
                          style={{background:"none",border:"1px solid #c8dda0",borderRadius:3,padding:"2px 5px",fontSize:10,cursor:"pointer",color:"#7a9260"}}>✏</button>
                      </td>
                    </tr>
                  );

                  return (
                    <tr key={yr} style={{background:isActive?"#e8f8d8":i%2===0?"#f6f9f0":"#fff",borderLeft:isActive?"3px solid #3a9020":"3px solid transparent"}}>
                      <td style={{padding:"5px 10px",fontFamily:"'IBM Plex Mono',monospace",fontSize:11,fontWeight:isActive?700:400,color:isActive?"#1a5010":"#527a38",borderBottom:"1px solid #e0eccc"}}>
                        {yr}{isActive&&<span style={{fontSize:8,marginLeft:3,color:"#3a9020"}}>▶</span>}
                      </td>
                      <td style={{padding:"5px 10px",borderBottom:"1px solid #e0eccc"}}>
                        {cropToShow
                          ? <span style={{background:cropColor(cropToShow),color:"#fff",padding:"1px 7px",borderRadius:3,fontSize:10,fontWeight:600}}>{cropToShow}</span>
                          : <span style={{color:"#ccc",fontSize:10}}>—</span>}
                      </td>
                      <td style={{padding:"5px 10px",textAlign:"right",fontFamily:"'IBM Plex Mono',monospace",fontSize:11,borderBottom:"1px solid #e0eccc",color:fin?"#1a5010":"#b0c0a0"}}>
                        {fin && fin.revenue > 0 ? (
                          <div>
                            <div>{f$(fin.revenue)}
                              {isManual&&<span style={{fontSize:8,color:"#7a9260",marginLeft:3}}>M</span>}
                              {fin.source==="workbook"&&<span style={{fontSize:8,color:"#3a7a50",marginLeft:3}}>W</span>}
                            </div>
                            {fin.bu_per_ac&&<div style={{fontSize:8,color:"#7a9a70"}}>{fin.bu_per_ac.toFixed(1)}bu/ac{fin.sold_price?` × $${fin.sold_price}`:""}</div>}
                          </div>
                        ) : fin && fin.bu_per_ac ? (
                          <div>
                            <div style={{color:"#b0c0a0"}}>no price</div>
                            <div style={{fontSize:8,color:"#7a9a70"}}>{fin.bu_per_ac.toFixed(1)} bu/ac</div>
                          </div>
                        ) : "—"}
                      </td>
                      <td style={{padding:"5px 10px",textAlign:"right",fontFamily:"'IBM Plex Mono',monospace",fontSize:11,color:fin?"#8a5030":"#b0c0a0",borderBottom:"1px solid #e0eccc"}}>
                        {fin ? "$"+f2(fin.expRate) : "—"}
                      </td>
                      <td style={{padding:"5px 10px",textAlign:"right",fontFamily:"'IBM Plex Mono',monospace",fontSize:11,fontWeight:fin?600:400,borderBottom:"1px solid #e0eccc",color:!fin?"#b0c0a0":fin.net>=0?"#1a6010":"#c02020"}}>
                        {fin ? f$(fin.net,true) : "—"}
                      </td>
                      <td style={{padding:"5px 4px",borderBottom:"1px solid #e0eccc",textAlign:"center"}}>
                        {!isActive && (
                          <button onClick={()=>setEditYear(yr)} title={isManual?"Edit revenue data":"Enter revenue data"}
                            style={{background:isManual?"#e8f8e0":"none",border:`1px solid ${isManual?"#88c870":"#c8dda0"}`,borderRadius:3,padding:"2px 5px",fontSize:10,cursor:"pointer",color:isManual?"#2a7010":"#7a9260"}}>
                            {isManual?"✓":"✏"}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
          <div style={{fontSize:10,color:"#8a9a70",marginTop:6,display:"flex",gap:12}}>
            <span>📋 Crop history from workbook</span>
            <span>💰 Plan data · <span style={{color:"#3a7a50"}}>W = Workbook (col S×T)</span></span>
            <span style={{color:"#2a7010"}}>M = Manually entered</span>
            <span>✏ = Click to add revenue</span>
          </div>
        </div>

        {/* Crop Suggestions */}
        <div style={{background:"#fff",border:"1px solid #ccdda0",borderRadius:8,padding:"18px"}}>
          <div style={{fontSize:15,fontWeight:700,color:"#2a5a18",marginBottom:4}}>
            {nextYear} Crop Suggestions
          </div>
          <div style={{fontSize:12,color:"#7a9260",marginBottom:12}}>
            Profitability based on your actual APH where available, typical values otherwise
          </div>


          {/* Eligible crops with profitability */}
          <div style={{fontSize:12,color:"#3a7020",textTransform:"uppercase",letterSpacing:0.7,marginBottom:8,fontWeight:700}}>✓ Rotation Eligible</div>
          {suggestions.filter(s=>s.eligible).map(s=>{
            const p = getCropProfitability(s.crop, field.acres, field.common);
            return(
            <div key={s.crop} style={{marginBottom:10,padding:"11px 13px",background:"#f4fcee",borderRadius:6,border:"1px solid #cce8b0"}}>
              {/* Crop name + last grown + plant button */}
              <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:6,gap:8}}>
                <div style={{display:"flex",alignItems:"center",gap:8,flex:1,minWidth:0}}>
                  <span style={{background:cropColor(s.crop),color:"#fff",padding:"4px 12px",borderRadius:4,fontSize:13,fontWeight:700,flexShrink:0}}>{s.crop}</span>
                  <span style={{fontSize:11,color:"#8a9a70",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{s.lastUsed?`Last: ${s.lastUsed}`:"No prior history"}</span>
                </div>
                {plannedNextCrop===s.crop
                  ? <span style={{background:"#e4f4d8",border:"1px solid #8ac870",borderRadius:5,padding:"5px 12px",fontSize:11,fontWeight:700,color:"#2a6a18",whiteSpace:"nowrap",flexShrink:0}}>✓ Planned for {nextYear}</span>
                  : <button onClick={()=>handlePlant(s.crop)}
                  style={{background:"#2a7a18",border:"none",borderRadius:5,padding:"5px 12px",fontSize:11,fontWeight:700,color:"#fff",cursor:"pointer",whiteSpace:"nowrap",flexShrink:0}}>
                  ✓ Plant {nextYear}
                </button>}
              </div>
              {p && (<>
                {/* Guarantee row */}
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:4,marginBottom:4}}>
                  <div style={{background:"#e8f4d8",borderRadius:3,padding:"4px 7px"}}>
                    <div style={{fontSize:10,color:"#527a38",textTransform:"uppercase",letterSpacing:0.5,marginBottom:2}}>🛡 Ins. Guarantee Net</div>
                    <div style={{fontFamily:"'IBM Plex Mono',monospace",fontSize:16,fontWeight:700,color:p.guarNet>=0?"#1a6010":"#c02020"}}>
                      {f$(p.guarNet,true)}
                    </div>
                    <div style={{fontSize:10,color:p.fieldAph?"#2a7010":"#8a9a70",fontWeight:p.fieldAph?600:400}}>${f2(p.guarNetPerAc)}/ac · {p.aphNote}</div>
                  </div>
                  <div style={{background:"#f0f8e8",borderRadius:3,padding:"4px 7px"}}>
                    <div style={{fontSize:10,color:"#527a38",textTransform:"uppercase",letterSpacing:0.5,marginBottom:2}}>📈 Projected Net</div>
                    <div style={{fontFamily:"'IBM Plex Mono',monospace",fontSize:16,fontWeight:700,color:p.projNet>=0?"#1a6010":"#c02020"}}>
                      {f$(p.projNet,true)}
                    </div>
                    <div style={{fontSize:10,color:p.fieldAph?"#2a7010":"#8a9a70",fontWeight:p.fieldAph?600:400}}>${f2(p.projNetPerAc)}/ac · {p.fieldAph?"Your APH":"Typical"} @ ${f2(p.soldPrice)}/bu sold</div>
                  </div>
                </div>
                <div style={{display:"flex",gap:8,marginTop:8}}>
                  <div style={{background:"#fff0e8",borderRadius:5,padding:"8px 12px",flex:1,textAlign:"center"}}>
                    <div style={{fontSize:10,color:"#8a5030",textTransform:"uppercase",letterSpacing:0.5,marginBottom:2}}>Est. Expenses</div>
                    <div style={{fontFamily:"'IBM Plex Mono',monospace",fontSize:16,fontWeight:700,color:"#c05010"}}>${f2(p.expRate)}/ac</div>
                  </div>
                  <div style={{background:"#e8f4e0",borderRadius:5,padding:"8px 12px",flex:1,textAlign:"center"}}>
                    <div style={{fontSize:10,color:"#3a6020",textTransform:"uppercase",letterSpacing:0.5,marginBottom:2}}>Guar Revenue</div>
                    <div style={{fontFamily:"'IBM Plex Mono',monospace",fontSize:16,fontWeight:700,color:"#2a7010"}}>${f2(p.guarRevPerAc)}/ac</div>
                  </div>
                </div>
              </>)}
            </div>
          );})}

          {/* Rotation-eligible but chemically restricted */}
          {suggestions.some(s=>s.rotationEligible && s.plantbackViolations.length>0) && (<>
            <div style={{fontSize:12,color:"#8a6010",textTransform:"uppercase",letterSpacing:0.7,marginBottom:8,fontWeight:700,marginTop:16}}>⚗️ Plantback Restricted</div>
            {suggestions.filter(s=>s.rotationEligible && s.plantbackViolations.length>0).map(s=>(
              <div key={s.crop} style={{marginBottom:6,padding:"9px 11px",background:"#fff8e0",borderRadius:5,border:"1px solid #e0c060"}}>
                <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:2}}>
                  <span style={{background:cropColor(s.crop),color:"#fff",padding:"3px 10px",borderRadius:3,fontSize:12,fontWeight:600,opacity:0.6}}>{s.crop}</span>
                </div>
                {s.plantbackViolations.map((v,i)=><div key={i} style={{fontSize:11,color:"#8a6010",marginTop:3}}>• {v}</div>)}
              </div>
            ))}
          </>)}

          {/* Ineligible by rotation/insurance rule */}
          <div style={{fontSize:12,color:"#904040",textTransform:"uppercase",letterSpacing:0.7,marginBottom:8,fontWeight:700,marginTop:16}}>✗ Rotation Conflict</div>
          {suggestions.filter(s=>!s.rotationEligible).map(s=>(
            <div key={s.crop} style={{marginBottom:6,padding:"9px 11px",background:"#fff8f0",borderRadius:5,border:"1px solid #f0c090"}}>
              <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:2}}>
                <span style={{background:cropColor(s.crop),color:"#fff",padding:"3px 10px",borderRadius:3,fontSize:12,fontWeight:600,opacity:0.6}}>{s.crop}</span>
              </div>
              {s.violations.map((v,i)=><div key={i} style={{fontSize:11,color:"#c05010",marginTop:3}}>• {v}</div>)}
              {s.plantbackViolations.map((v,i)=><div key={"pb"+i} style={{fontSize:11,color:"#8a6010",marginTop:3}}>• ⚗️ {v}</div>)}
            </div>
          ))}
          <div style={{fontSize:10,color:"#b0b8a8",marginTop:12,fontStyle:"italic",lineHeight:1.5}}>
            Profitability uses imported APH or entered history. Actual guarantees depend on your policy and field APH. Expenses from configured rates.
          </div>
        </div>
      </div>
    </div>
  );
}
