import { useState, useMemo } from "react";
import { getRate } from "../../calc.js";
import { EXP } from "../../constants.js";
import { f$, f2 } from "../../utils.js";

// ── Farm Expenses View ────────────────────────────────────────────────────────
export function FarmExpensesView({ fields, activeYear, onApplyExpenses, onApplyActualExpenses }) {
  const entities = [...new Set(fields.map(f=>f.entity).filter(Boolean))];
  const [activeEntity, setActiveEntity] = useState(()=>entities[0]||"");
  // "projected" edits expenseOverrides (the plan's $/ac rate). "actual" edits
  // actualExpenses (real $ spent, scaled per field by acres) — same total ÷
  // acres mechanism, just a different destination on the field record.
  const [mode, setMode] = useState("projected");
  const emptyTotals = () => { const t = {}; entities.forEach(entity => { t[entity] = {}; EXP.forEach(([key]) => { t[entity][key] = ""; }); }); return t; };
  const [totals, setTotals] = useState(emptyTotals);
  const [actualTotals, setActualTotals] = useState(emptyTotals);
  const [applied, setApplied] = useState(false);

  const entityFields = fields.filter(f => f.entity === activeEntity);
  const totalAcres = entityFields.reduce((s, f) => s + f.acres, 0);

  // Current per-acre rates — projected from expenseOverrides/crop defaults,
  // actual blended from whatever's already been entered on each field
  // (actualExpenses $ ÷ that field's acres, averaged across the entity).
  const currentRates = useMemo(() => {
    const rates = {};
    EXP.forEach(([key]) => {
      const avg = entityFields.length > 0
        ? entityFields.reduce((s, f) => s + getRate(f, key), 0) / entityFields.length
        : 0;
      rates[key] = avg;
    });
    return rates;
  }, [entityFields, activeEntity]);

  const currentActualRates = useMemo(() => {
    const rates = {};
    EXP.forEach(([key]) => {
      const sum = entityFields.reduce((s, f) => s + (parseFloat(f.actualExpenses?.[key]) || 0), 0);
      rates[key] = totalAcres > 0 ? sum / totalAcres : 0;
    });
    return rates;
  }, [entityFields, activeEntity, totalAcres]);

  const activeTotals = mode === "actual" ? actualTotals : totals;
  const setActiveTotals = mode === "actual" ? setActualTotals : setTotals;
  const activeCurrentRates = mode === "actual" ? currentActualRates : currentRates;

  const handleTotalChange = (key, val) => {
    setActiveTotals(t => ({ ...t, [activeEntity]: { ...t[activeEntity], [key]: val } }));
    setApplied(false);
  };

  const getRateFromTotal = (key) => {
    const total = parseFloat(activeTotals[activeEntity]?.[key]);
    if (!total || !totalAcres) return null;
    return total / totalAcres;
  };

  const totalEntered = EXP.reduce((s, [key]) => s + (parseFloat(activeTotals[activeEntity]?.[key]) || 0), 0);
  const totalCurrent = EXP.reduce((s, [key]) => s + activeCurrentRates[key] * totalAcres, 0);

  const handleApply = () => {
    const updates = {};
    EXP.forEach(([key]) => {
      const rate = getRateFromTotal(key);
      if (rate !== null) updates[key] = Math.round(rate * 100) / 100;
    });
    if (mode === "actual") onApplyActualExpenses(activeEntity, updates);
    else onApplyExpenses(activeEntity, updates);
    setApplied(true);
    setTimeout(() => setApplied(false), 2500);
  };

  const handleLoadCurrent = () => {
    // Pre-fill totals from current $/ac × acres
    const t = {};
    EXP.forEach(([key]) => {
      const total = activeCurrentRates[key] * totalAcres;
      t[key] = total > 0 ? f2(total) : "";
    });
    setActiveTotals(prev => ({ ...prev, [activeEntity]: t }));
    setApplied(false);
  };

  return (
    <div style={{padding:"24px",maxWidth:1100,margin:"0 auto"}}>
      {/* Header */}
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:14,flexWrap:"wrap",gap:10}}>
        <div>
          <div style={{fontFamily:"'Playfair Display',serif",fontSize:22,color:"#1a3010"}}>Farm Expenses — {activeYear}</div>
          <div style={{fontSize:12,color:"#7a9260",marginTop:2}}>
            {mode === "actual"
              ? "Enter what was actually spent, total — the app divides by total acres and scales real $ back out to each field"
              : "Enter total dollar amounts — the app divides by total acres to calculate per-acre rates for each field"}
          </div>
        </div>
        <div style={{display:"flex",gap:8,alignItems:"center"}}>
          <button onClick={handleLoadCurrent}
            style={{background:"#f4f8ee",border:"1px solid #b8d09a",borderRadius:5,padding:"7px 14px",fontSize:11,cursor:"pointer",color:"#3a6020",fontFamily:"'Barlow',sans-serif"}}>
            ↻ Load Current {mode==="actual"?"Actuals":"Rates"}
          </button>
          <button onClick={handleApply}
            disabled={totalEntered === 0}
            style={{background:applied?"#4a9030":totalEntered>0?"#2a7a18":"#aac890",border:"none",borderRadius:5,padding:"7px 18px",fontSize:12,fontWeight:600,cursor:totalEntered>0?"pointer":"not-allowed",color:"#fff",fontFamily:"'Barlow',sans-serif"}}>
            {applied ? "✓ Applied!" : `Apply ${mode==="actual"?"Actual":""} to All ${activeEntity} Fields`}
          </button>
        </div>
      </div>

      {/* Projected / Actual mode toggle */}
      <div style={{display:"flex",gap:6,marginBottom:16}}>
        {[["projected","📋 Projected (Budget)"],["actual","💰 Actual (Real $ Spent)"]].map(([m,l])=>(
          <button key={m} onClick={()=>{setMode(m);setApplied(false);}}
            style={{padding:"7px 16px",borderRadius:5,border:"none",cursor:"pointer",fontSize:12,fontWeight:700,
              background:mode===m?"#8a5030":"#f4ecd8",
              color:mode===m?"#fff":"#8a5030"}}>
            {l}
          </button>
        ))}
      </div>

      {/* Entity tabs */}
      <div style={{display:"flex",gap:8,marginBottom:20}}>
        {entities.map(e => (
          <button key={e} onClick={()=>{setActiveEntity(e);setApplied(false);}}
            style={{padding:"6px 18px",borderRadius:5,border:"none",cursor:"pointer",fontSize:12,fontWeight:600,
              background:e===activeEntity?"#2a7010":"#e8f0d8",
              color:e===activeEntity?"#fff":"#2a7010"}}>
            {e} — {fields.filter(f=>f.entity===e).reduce((s,f)=>s+f.acres,0).toFixed(0)} ac
          </button>
        ))}
      </div>

      {/* Summary strip */}
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:12,marginBottom:20}}>
        <div style={{background:"#fff",border:"1px solid #ccdda0",borderRadius:8,padding:"12px 16px"}}>
          <div style={{fontSize:10,color:"#7a9260",textTransform:"uppercase",letterSpacing:0.8,marginBottom:4}}>Total Acres</div>
          <div style={{fontFamily:"'IBM Plex Mono',monospace",fontSize:18,fontWeight:700,color:"#1a3010"}}>{totalAcres.toFixed(0)}</div>
        </div>
        <div style={{background:"#fff",border:"1px solid #ccdda0",borderRadius:8,padding:"12px 16px"}}>
          <div style={{fontSize:10,color:"#7a9260",textTransform:"uppercase",letterSpacing:0.8,marginBottom:4}}>Current {mode==="actual"?"Actual":"Total"} Expenses</div>
          <div style={{fontFamily:"'IBM Plex Mono',monospace",fontSize:18,fontWeight:700,color:"#c05010"}}>{f$(totalCurrent)}</div>
          <div style={{fontSize:10,color:"#8a9a70"}}>${f2(totalAcres>0?totalCurrent/totalAcres:0)}/ac</div>
        </div>
        <div style={{background:totalEntered>0?"#f4fce8":"#f8fbf5",border:`1px solid ${totalEntered>0?"#88c878":"#ccdda0"}`,borderRadius:8,padding:"12px 16px"}}>
          <div style={{fontSize:10,color:"#7a9260",textTransform:"uppercase",letterSpacing:0.8,marginBottom:4}}>New Total Entered</div>
          <div style={{fontFamily:"'IBM Plex Mono',monospace",fontSize:18,fontWeight:700,color:totalEntered>0?"#2a7010":"#aab8a0"}}>{totalEntered>0?f$(totalEntered):"—"}</div>
          <div style={{fontSize:10,color:"#8a9a70"}}>{totalEntered>0&&totalAcres>0?`$${f2(totalEntered/totalAcres)}/ac`:""}</div>
        </div>
      </div>

      {/* Expense rows */}
      <div style={{background:"#fff",border:"1px solid #ccdda0",borderRadius:8,overflow:"hidden"}}>
        {/* Column headers */}
        <div style={{display:"grid",gridTemplateColumns:"1fr 150px 130px 130px 110px",gap:0,background:mode==="actual"?"#4a2e18":"#1e3a18",padding:"8px 16px"}}>
          {["Category","Total $ Entered","÷ Acres","= $/Ac",`Current ${mode==="actual"?"Actual":""} $/Ac`].map((h,i)=>(
            <div key={h} style={{fontSize:9,color:mode==="actual"?"#f0c8a0":"#c8e8a0",textTransform:"uppercase",letterSpacing:0.7,textAlign:i>0?"right":"left"}}>{h}</div>
          ))}
        </div>

        {EXP.map(([key, label], i) => {
          const calcRate = getRateFromTotal(key);
          const curRate = activeCurrentRates[key];
          const diff = calcRate !== null ? calcRate - curRate : null;
          return (
            <div key={key}
              style={{display:"grid",gridTemplateColumns:"1fr 150px 130px 130px 110px",gap:0,padding:"8px 16px",
                background:i%2===0?"#f8fbf5":"#fff",borderBottom:"1px solid #eef4e8",alignItems:"center"}}>
              {/* Label */}
              <div style={{fontSize:12,color:"#1a3010",fontWeight:500}}>{label}</div>
              {/* Total input */}
              <div style={{textAlign:"right"}}>
                <div style={{display:"flex",alignItems:"center",justifyContent:"flex-end",gap:4}}>
                  <span style={{fontSize:11,color:"#7a9260"}}>$</span>
                  <input type="number" min="0" step="100"
                    value={activeTotals[activeEntity]?.[key] ?? ""}
                    onChange={e=>handleTotalChange(key, e.target.value)}
                    placeholder={f2(curRate * totalAcres)}
                    style={{width:110,textAlign:"right",background:mode==="actual"?"#fff8f0":"#f0f8e8",border:`1px solid ${mode==="actual"?"#e0b078":"#b8d09a"}`,
                      borderRadius:4,padding:"5px 8px",fontSize:12,fontFamily:"'IBM Plex Mono',monospace",
                      color:"#1a3010",outline:"none"}}/>
                </div>
              </div>
              {/* Acres */}
              <div style={{textAlign:"right",fontSize:11,color:"#8a9a70",fontFamily:"'IBM Plex Mono',monospace"}}>
                ÷ {totalAcres.toFixed(0)}
              </div>
              {/* Calculated $/ac */}
              <div style={{textAlign:"right",fontFamily:"'IBM Plex Mono',monospace",fontSize:12,
                color:calcRate!==null?(diff>0.5?"#c05010":diff<-0.5?"#2a7010":"#1a3010"):"#b0c0a0",fontWeight:calcRate!==null?600:400}}>
                {calcRate !== null ? (
                  <span>${f2(calcRate)}
                    {diff!==null&&Math.abs(diff)>0.1&&<span style={{fontSize:9,marginLeft:4,color:diff>0?"#c05010":"#2a7010"}}>
                      ({diff>0?"+":""}{f2(diff)})
                    </span>}
                  </span>
                ) : <span style={{color:"#c0c8b0"}}>—</span>}
              </div>
              {/* Current $/ac */}
              <div style={{textAlign:"right",fontFamily:"'IBM Plex Mono',monospace",fontSize:11,color:"#7a9260"}}>
                ${f2(curRate)}
              </div>
            </div>
          );
        })}

        {/* Total row */}
        <div style={{display:"grid",gridTemplateColumns:"1fr 150px 130px 130px 110px",gap:0,padding:"10px 16px",background:mode==="actual"?"#4a2e18":"#1e3a18",alignItems:"center"}}>
          <div style={{fontSize:11,fontWeight:700,color:mode==="actual"?"#f0c8a0":"#c8e8a0",textTransform:"uppercase",letterSpacing:0.8}}>Total</div>
          <div style={{textAlign:"right",fontFamily:"'IBM Plex Mono',monospace",fontSize:13,fontWeight:700,color:totalEntered>0?"#90e870":"#5a7a50"}}>{totalEntered>0?`$${f$(totalEntered)}`:"—"}</div>
          <div/>
          <div style={{textAlign:"right",fontFamily:"'IBM Plex Mono',monospace",fontSize:13,fontWeight:700,color:"#90e870"}}>{totalEntered>0&&totalAcres>0?`$${f2(totalEntered/totalAcres)}/ac`:""}</div>
          <div style={{textAlign:"right",fontFamily:"'IBM Plex Mono',monospace",fontSize:11,color:mode==="actual"?"#e0b090":"#5a8a50"}}>${f2(totalAcres>0?totalCurrent/totalAcres:0)}</div>
        </div>
      </div>

      <div style={{fontSize:10,color:"#8a9a70",marginTop:10,fontStyle:"italic"}}>
        {mode === "actual"
          ? `Clicking "Apply" sets real $ spent (scaled to each field's own acres) on every ${activeEntity} field's actualExpenses — that's what each field's Expenses tab compares against its projected rate, and what rolls into the Home dashboard's actual net figure.`
          : `Clicking "Apply" sets the $/ac rate as an override on every ${activeEntity} field. Individual fields can still be overridden separately in the field detail view.`}
        {" "}Use "↻ Load Current {mode==="actual"?"Actuals":"Rates"}" to pre-fill with existing values.
      </div>
    </div>
  );
}
