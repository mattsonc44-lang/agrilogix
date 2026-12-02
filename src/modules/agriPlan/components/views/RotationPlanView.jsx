import { useState, useMemo } from "react";
import { PERMS } from "../../../../core/permissions.js";
import { getCropProfitability } from "../../calc.js";
import { PlanCropPicker } from "../PlanCropPicker.jsx";
import { ALL_CROPS } from "../../constants.js";
import { ps } from "../../planState.js";
import { getCropSuggestions, getFertilityWarning, getRotationRules, resolveFieldHistoryEntry } from "../../rotation.js";
import { cropColor, f$ } from "../../utils.js";

// ── Rotation Planner (multi-field "plan next year" view) ──────────────────────
// Reuses getCropSuggestions (the same rotation + plantback-aware scoring
// engine the single-field History tab already uses via handlePlant) across
// every field at once, so a grower can review and apply next year's crop
// plan farm-wide from one screen instead of visiting each field separately.
// Nothing here is a new rules engine — it's the existing suggestion/warning
// logic, just applied in bulk.
export function RotationPlanView({ fields, fieldHistory, activeYear, fieldRestrictions, soilTests, tenantId, onApplyPlan, perms }) {
  const p = perms || PERMS.owner;
  const nextYear = String(+activeYear + 1);
  const cropOpts = ps.tenantCrops || ALL_CROPS;
  const soilKey = c => (c || "").replace(/[.#$[\]\/]/g, '_').replace(/\s+/g, '_');

  const fieldPlans = useMemo(() => {
    return fields.map(f => {
      const histEntry = resolveFieldHistoryEntry(f, fieldHistory[f.common] || {}, tenantId);
      const suggestions = getCropSuggestions(histEntry, activeYear, fieldRestrictions, f.common);
      const top = suggestions.find(s => s.eligible) || suggestions[0] || null;
      const soil = (soilTests || {})[soilKey(f.common)] || null;
      return { field: f, histEntry, suggestions, top, defaultCrop: top?.crop || f.crop || "", soil };
    });
  }, [fields, fieldHistory, activeYear, fieldRestrictions, soilTests, tenantId]);

  const [plan, setPlan] = useState({}); // fieldId -> manual override, falls back to defaultCrop
  const [applying, setApplying] = useState(false);
  const cropFor = fp => plan[fp.field.id] ?? fp.defaultCrop;

  const warningFor = (fp, crop) => {
    if (!crop) return null;
    const checker = getRotationRules()[crop];
    const violations = checker ? checker(fp.histEntry?.history || {}, nextYear) : [];
    const rotWarn = violations.length > 0 ? violations[0] : null;
    const fertWarns = getFertilityWarning(crop, fp.soil);
    return [rotWarn, ...fertWarns].filter(Boolean).join(" · ") || null;
  };

  const buildEntry = fp => ({ common: fp.field.common, fieldNum: fp.field.fieldNum, acres: fp.field.acres, crop: cropFor(fp) });

  const applyAll = () => {
    const planByField = fieldPlans.map(buildEntry).filter(p => p.crop);
    if (planByField.length === 0) return;
    setApplying(true);
    onApplyPlan(planByField);
  };

  const applyOne = fp => {
    const entry = buildEntry(fp);
    if (!entry.crop) return;
    onApplyPlan([entry]);
  };

  const warnCount = fieldPlans.filter(fp => warningFor(fp, cropFor(fp))).length;

  return (
    <div style={{padding:"24px",maxWidth:1000,margin:"0 auto"}}>
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:16,flexWrap:"wrap",gap:10}}>
        <div>
          <div style={{fontFamily:"'Playfair Display',serif",fontSize:22,color:"#1a3010"}}>Plan {nextYear} rotation</div>
          <div style={{fontSize:12,color:"#7a9260",marginTop:2}}>Suggestions use the same rotation + plantback rules as the crop picker — {fieldPlans.length} field{fieldPlans.length!==1?"s":""}{warnCount>0?`, ${warnCount} flagged`:""}.</div>
        </div>
        <button onClick={applyAll} disabled={applying}
          style={{background:applying?"#4a9030":"#2a7a18",border:"none",borderRadius:5,padding:"8px 18px",fontSize:12,fontWeight:600,cursor:applying?"default":"pointer",color:"#fff",fontFamily:"'Barlow',sans-serif"}}>
          {applying?"Applying…":`Apply all to ${nextYear}`}
        </button>
      </div>

      <table style={{width:"100%",borderCollapse:"collapse",fontSize:12}}>
        <thead><tr style={{background:"#1e3a18",color:"#c8e8a0"}}>
          {["Field","History","Soil","Suggested","Plan",...(p.canViewCosts?["Est. Net (of Plan)"]:[]),""].map(h=><th key={h} style={{padding:"6px 10px",textAlign:"left",fontSize:9,textTransform:"uppercase",letterSpacing:0.6}}>{h}</th>)}
        </tr></thead>
        <tbody>
          {fieldPlans.map((fp,i) => {
            const hist = fp.histEntry?.history || {};
            const thisYr = hist[activeYear] || fp.field.crop;
            const lastYr = hist[String(+activeYear-1)];
            const crop = cropFor(fp);
            const warn = warningFor(fp, crop);
            // Same profitability engine the field's own History tab suggestion
            // cards use (getCropProfitability) — re-run here for whatever crop
            // is currently planned, not just the top suggestion, so the number
            // stays accurate if the plan is changed away from the suggestion.
            const prof = p.canViewCosts && crop ? getCropProfitability(crop, fp.field.acres, fp.field.common) : null;
            return (
              <tr key={fp.field.id} style={{background:i%2===0?"#f6f9f0":"#fff",borderBottom:"1px solid #e0eccc"}}>
                <td style={{padding:"6px 10px",fontWeight:600,color:"#1a3010"}}>{fp.field.common}</td>
                <td style={{padding:"6px 10px"}}>
                  <div style={{display:"flex",gap:4,flexWrap:"wrap"}}>
                    {thisYr?<span style={{background:cropColor(thisYr),padding:"1px 7px",borderRadius:3,fontSize:10,color:"#fff",fontWeight:600}}>{thisYr}</span>:<span style={{color:"#ccc",fontSize:10}}>—</span>}
                    {lastYr&&<span style={{background:cropColor(lastYr),padding:"1px 7px",borderRadius:3,fontSize:10,color:"#fff",fontWeight:600,opacity:0.7}}>{lastYr}</span>}
                  </div>
                </td>
                <td style={{padding:"6px 10px",fontSize:10}}>
                  {fp.soil ? (
                    <div>
                      <div style={{color:"#3a5028"}}>pH {fp.soil.ph||"—"} · P {fp.soil.phosphorus||"—"} · K {fp.soil.potassium||"—"}</div>
                      <div style={{fontSize:9,color:"#8a9a70"}}>{fp.soil.date?new Date(fp.soil.date).toLocaleDateString("en-US",{month:"short",year:"numeric"}):""}</div>
                    </div>
                  ) : <span style={{color:"#ccc"}}>No test yet</span>}
                </td>
                <td style={{padding:"6px 10px",fontSize:11,color:fp.top?"#2a7010":"#c07010"}}>
                  {fp.top ? `🌱 ${fp.top.crop}` : "no eligible pick"}
                  {fp.top&&<div style={{fontSize:9,color:"#8a9a70"}}>{fp.top.lastUsed?`last grown ${fp.top.lastUsed}`:"not grown before"}</div>}
                </td>
                <td style={{padding:"5px 10px"}}>
                  <div style={{display:"flex",alignItems:"center",gap:6}}>
                    <PlanCropPicker value={crop} onChange={c=>setPlan(pr=>({...pr,[fp.field.id]:c}))}
                      cropOpts={cropOpts} acres={fp.field.acres} fieldCommon={fp.field.common}
                      warnFor={c=>warningFor(fp,c)} canViewCosts={p.canViewCosts}/>
                    {warn&&<span title={warn} style={{fontSize:12}}>⚠️</span>}
                  </div>
                </td>
                {p.canViewCosts&&(
                  <td style={{padding:"5px 10px"}}>
                    {prof ? (
                      <div style={{display:"flex",gap:10}}>
                        <div>
                          <div style={{fontSize:8,color:"#8a9a70",textTransform:"uppercase",letterSpacing:0.5}}>Guar</div>
                          <div style={{fontFamily:"'IBM Plex Mono',monospace",fontSize:12,fontWeight:700,color:prof.guarNet>=0?"#1a6010":"#c02020"}}>{f$(prof.guarNet,true)}</div>
                        </div>
                        <div>
                          <div style={{fontSize:8,color:"#8a9a70",textTransform:"uppercase",letterSpacing:0.5}}>Proj</div>
                          <div style={{fontFamily:"'IBM Plex Mono',monospace",fontSize:12,fontWeight:700,color:prof.projNet>=0?"#1a6010":"#c02020"}}>{f$(prof.projNet,true)}</div>
                        </div>
                      </div>
                    ) : <span style={{color:"#ccc",fontSize:10}}>—</span>}
                  </td>
                )}
                <td style={{padding:"5px 10px"}}>
                  <button onClick={()=>applyOne(fp)} disabled={!crop}
                    style={{background:"none",border:"1px solid #5a9040",borderRadius:3,padding:"3px 10px",fontSize:10,cursor:crop?"pointer":"not-allowed",color:"#3a7020",opacity:crop?1:0.5}}>Apply</button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <div style={{fontSize:10,color:"#8a9a70",marginTop:10,fontStyle:"italic"}}>
        ⚠️ flags a rotation-rule conflict on the selected crop — applying still saves it, nothing is blocked. "Apply" creates {nextYear} (copied from {activeYear}) the first time it's used, then just updates that field's crop.
        {p.canViewCosts&&" Est. Net uses your imported APH where available, same as the field's own History tab suggestions."}
      </div>
    </div>
  );
}
