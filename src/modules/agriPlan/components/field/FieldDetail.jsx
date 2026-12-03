import { useState, useMemo, useEffect } from "react";
import { PERMS, REDACTED } from "../../../../core/permissions.js";
import { calc, calcActual, getCropDefault, getRate } from "../../calc.js";
import { CropSelect } from "../CropSelect.jsx";
import { SCard } from "../SCard.jsx";
import { FieldHistoryTab } from "./FieldHistoryTab.jsx";
import { FieldTrendsTab } from "./FieldTrendsTab.jsx";
import { SeedLogSection } from "./SeedLogSection.jsx";
import { ALL_CROPS, EXP } from "../../constants.js";
import { GLOBALLY_INELIGIBLE, YEAR_LABELS } from "../../farmData/flatAcre.js";
import { ps } from "../../planState.js";
import { computeEligibleCrops, getPlantbackWarnings, getRotationRules, resolveFieldHistoryEntry } from "../../rotation.js";
import { decOnly, f$, f2 } from "../../utils.js";

// ── Field Detail ─────────────────────────────────────────────────────────────
export function FieldDetail({field,plannedNextCrop=null,onPlanNextYear,onUpdateIncome,onUpdateExpense,onResetExpense,onUpdateActualExpense,onSaveActualBushels,onUpdate,onDelete,activeYear,allFields,years,createYear,switchYear,fieldRestrictions={},tenantId,token,fieldHistory={},flSeedLogs={},onSaveFieldHistory,perms}){
  // Operators/managers without the right flag never see raw dollar figures —
  // same PERMS model AgriScale already enforces, see core/permissions.js.
  const p=perms||PERMS.owner;
  // ── Chemical plantback warnings — shared helper, see getPlantbackWarnings ──
  const chemWarnings = useMemo(() => getPlantbackWarnings(fieldRestrictions, field.common, field.crop), [field.crop, field.common, fieldRestrictions]);

  // ── Rotation / insurance-rule warnings for the crop currently selected on
  // this field — same rules engine the History tab's suggestions and the
  // Rotation Rules editor use (getRotationRules), just evaluated for THIS
  // year instead of next year, since this is checking the crop you already
  // picked rather than suggesting one.
  const cropHistEntry = useMemo(() => resolveFieldHistoryEntry(field, fieldHistory[field.common] || {}, tenantId), [field.common, field.fieldNum, field.legal, fieldHistory, tenantId]);
  const rotationWarnings = useMemo(() => {
    if (!field.crop || !cropHistEntry) return [];
    const checker = getRotationRules()[field.crop];
    return checker ? checker(cropHistEntry.history, activeYear || "2026") : [];
  }, [field.crop, cropHistEntry, activeYear]);
  const[tab,setTab]=useState("summary");
  // Crop eligibility is derived live from this field's own recorded history
  // (APH-imported + manually entered — see computeEligibleCrops) for every
  // real AgriLogix tenant. The old field.eligibleCrops property is left
  // alone in Firebase (harmless) but no longer drives what's selectable, so
  // there's nothing to keep in sync and it can never go stale. Standalone
  // (no-login) mode keeps the original manual-checkbox behavior since it has
  // no tenant-scoped history to compute from.
  const eligibility = useMemo(() => {
    if (!ps.isAgriLogixTenant) {
      const raw = field.eligibleCrops;
      const crops = Array.isArray(raw) ? raw : raw && typeof raw === "object" ? Object.values(raw) : (ps.tenantCrops || ALL_CROPS);
      return { crops, years: null };
    }
    return computeEligibleCrops(field, fieldHistory, ps.aphData, ps.tenantCrops);
  }, [field.common, field.eligibleCrops, fieldHistory]);
  // Default to the newest year on file (last key in YEAR_LABELS), not the
  // oldest — this remounts fresh every time a field is opened (FieldDetail
  // unmounts when you go back to the table), so a hardcoded starting year
  // would always win over whatever year you actually want to compare to.
  const[priorYear,setPriorYear]=useState(()=>{const ks=Object.keys(YEAR_LABELS);return ks[ks.length-1];});
  const[editing,setEditing]=useState(false);
  // Manual actual-bushels entry — closes the loop for tenants not on
  // AgriScale, who'd otherwise have no way to record what a field actually
  // yielded. Writes into the same fieldHistory[common][year] record AgriScale
  // pushes into, so every downstream consumer (reports, Home, calcFieldActuals)
  // just works without knowing where the number came from.
  const[bushelsEdit,setBushelsEdit]=useState(null);
  useEffect(()=>{ setBushelsEdit(null); },[field.id, activeYear]);
  const[editDraft,setEditDraft]=useState({});
  const[newUnitText,setNewUnitText]=useState("");
  const[newUnitAcres,setNewUnitAcres]=useState("");
  const c=calc(field);
  // YEAR_LABELS (ACTUALS_2023/BUDGET_2024/etc) is Flat Acre Farms' own real
  // historical budget/actual $/ac data, same category as HISTORY_DATA and
  // WORKBOOK_PRODUCTION — gated the same way so no other tenant sees it as if
  // it were a generic benchmark. Everyone else just doesn't get a prior-year
  // comparison here (no fabricated substitute) until they've entered their
  // own actuals over a few seasons.
  const showPriorYearCompare=ps.flatAcreData;
  const priorRates=showPriorYearCompare?YEAR_LABELS[priorYear]:null;
  const actual=calcActual(field);
  const SECTION={fontSize:11,fontWeight:700,color:"#2a5a18",textTransform:"uppercase",letterSpacing:1,marginBottom:12,paddingBottom:6,borderBottom:"1px solid #dde8cc"};
  const TB=(t,l)=>(<button onClick={()=>setTab(t)} style={{padding:"8px 18px",fontSize:11,cursor:"pointer",border:"none",background:"none",color:tab===t?"#1a7010":"#6a8a50",borderBottom:tab===t?"2px solid #5cb850":"2px solid transparent",fontFamily:"'Barlow',sans-serif",textTransform:"uppercase",letterSpacing:0.8}}>{l}</button>);

  return(<div>
    {/* Header */}
    {editing ? (
      <div style={{background:"#f6fbf0",border:"2px solid #5cb850",borderRadius:10,padding:20,marginBottom:18}}>
        <div style={{fontFamily:"'Playfair Display',serif",fontSize:16,color:"#1a4010",marginBottom:14}}>✏️ Edit Field Info</div>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:10,marginBottom:10}}>
          {[["Entity","entity"],["Farm / Landlord","farm"],["Farm Number","farmNumber"]].map(([lbl,key])=>(
            <label key={key} style={{display:"flex",flexDirection:"column",gap:3}}>
              <span style={{fontSize:10,color:"#527a38",textTransform:"uppercase",letterSpacing:0.8}}>{lbl}</span>
              <input value={editDraft[key]??""} onChange={e=>setEditDraft(p=>({...p,[key]:e.target.value}))}
                style={{background:"#fff",border:"1px solid #2a4030",borderRadius:4,padding:"6px 9px",fontSize:13,color:"#1a3010",fontFamily:"'Barlow',sans-serif",outline:"none"}}/>
            </label>
          ))}
        </div>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:10,marginBottom:10}}>
          {[["Legal Description","legal"],["Common Name *","common"],["Field Number(s)","fieldNum"]].map(([lbl,key])=>(
            <label key={key} style={{display:"flex",flexDirection:"column",gap:3}}>
              <span style={{fontSize:10,color:"#527a38",textTransform:"uppercase",letterSpacing:0.8}}>{lbl}</span>
              <input value={editDraft[key]??""} onChange={e=>setEditDraft(p=>({...p,[key]:e.target.value}))}
                style={{background:"#fff",border:"1px solid #2a4030",borderRadius:4,padding:"6px 9px",fontSize:13,color:"#1a3010",fontFamily:"'Barlow',sans-serif",outline:"none"}}/>
            </label>
          ))}
        </div>
        <div style={{display:"grid",gridTemplateColumns:"120px 1fr",gap:10,marginBottom:16,alignItems:"end"}}>
          <label style={{display:"flex",flexDirection:"column",gap:3}}>
            <span style={{fontSize:10,color:"#527a38",textTransform:"uppercase",letterSpacing:0.8}}>Acres *</span>
            <input type="number" value={editDraft.acres??""} onChange={e=>setEditDraft(p=>({...p,acres:e.target.value}))}
              style={{background:"#fff",border:"1px solid #2a4030",borderRadius:4,padding:"6px 9px",fontSize:13,color:"#1a3010",fontFamily:"'IBM Plex Mono',monospace",outline:"none"}}/>
          </label>
          <div/>
        </div>
        <div style={{marginBottom:16}}>
          <span style={{fontSize:10,color:"#527a38",textTransform:"uppercase",letterSpacing:0.8}}>Insurance Unit(s)</span>
          <div style={{marginTop:6,marginBottom:8}}>
            {(editDraft.insuranceUnits||[]).length===0 && <div style={{fontSize:12,color:"#8a9a7a",fontStyle:"italic",marginBottom:6}}>None</div>}
            {(editDraft.insuranceUnits||[]).map((u,i)=>{
              const uName=typeof u==="string"?u:(u?.name||"");
              const uAcres=typeof u==="string"?"":(u?.acres??"");
              const updUnit=(k,v)=>setEditDraft(p=>({...p,insuranceUnits:(p.insuranceUnits||[]).map((uu,ix)=>ix!==i?uu:{name:k==="name"?v:uName,acres:k==="acres"?v:uAcres})}));
              return(
              <div key={i} style={{display:"flex",gap:6,alignItems:"center",marginBottom:6,background:"#eaf4dc",border:"1px solid #4a8030",borderRadius:6,padding:"6px 8px"}}>
                <input value={uName} onChange={e=>updUnit("name",e.target.value)}
                  style={{flex:2,background:"#fff",border:"1px solid #2a4030",borderRadius:4,padding:"6px 8px",fontSize:13,fontWeight:600,color:"#1a4010",fontFamily:"'Barlow',sans-serif",outline:"none"}}/>
                <input type="text" inputMode="decimal" value={uAcres} onChange={e=>updUnit("acres",decOnly(e.target.value))} placeholder="Acres"
                  style={{flex:1,background:"#fff",border:"1px solid #2a4030",borderRadius:4,padding:"6px 8px",fontSize:13,fontWeight:600,color:"#1a4010",fontFamily:"'IBM Plex Mono',monospace",outline:"none"}}/>
                <button onClick={()=>setEditDraft(p=>({...p,insuranceUnits:(p.insuranceUnits||[]).filter((_,ix)=>ix!==i)}))}
                  style={{background:"none",border:"none",color:"#c02020",cursor:"pointer",fontSize:18,lineHeight:1,padding:"0 4px",fontWeight:700}}>×</button>
              </div>
              );
            })}
          </div>
          <div style={{display:"flex",gap:6}}>
            <input value={newUnitText} onChange={e=>setNewUnitText(e.target.value)}
              onKeyDown={e=>{if(e.key==="Enter"){e.preventDefault();const v=newUnitText.trim();if(v){setEditDraft(p=>({...p,insuranceUnits:[...(p.insuranceUnits||[]),{name:v,acres:newUnitAcres?+newUnitAcres:""}]}));setNewUnitText("");setNewUnitAcres("");}}}}
              placeholder="e.g. Unit 0102" style={{flex:2,background:"#fff",border:"1px solid #2a4030",borderRadius:4,padding:"6px 9px",fontSize:12,color:"#1a3010",fontFamily:"'Barlow',sans-serif",outline:"none"}}/>
            <input type="text" inputMode="decimal" value={newUnitAcres} onChange={e=>setNewUnitAcres(decOnly(e.target.value))}
              onKeyDown={e=>{if(e.key==="Enter"){e.preventDefault();const v=newUnitText.trim();if(v){setEditDraft(p=>({...p,insuranceUnits:[...(p.insuranceUnits||[]),{name:v,acres:newUnitAcres?+newUnitAcres:""}]}));setNewUnitText("");setNewUnitAcres("");}}}}
              placeholder="Acres" style={{flex:1,background:"#fff",border:"1px solid #2a4030",borderRadius:4,padding:"6px 9px",fontSize:12,color:"#1a3010",fontFamily:"'IBM Plex Mono',monospace",outline:"none"}}/>
            <button onClick={()=>{const v=newUnitText.trim();if(v){setEditDraft(p=>({...p,insuranceUnits:[...(p.insuranceUnits||[]),{name:v,acres:newUnitAcres?+newUnitAcres:""}]}));setNewUnitText("");setNewUnitAcres("");}}}
              style={{background:"#f0f8e8",border:"1px solid #4a8030",borderRadius:4,padding:"6px 12px",color:"#2a6010",fontSize:12,cursor:"pointer",fontFamily:"'Barlow',sans-serif"}}>+ Add</button>
          </div>
        </div>
        <div style={{display:"flex",gap:8,justifyContent:"flex-end"}}>
          <button onClick={()=>setEditing(false)}
            style={{background:"#fff0f0",border:"1px solid #4a2020",borderRadius:4,padding:"6px 16px",color:"#c02020",fontSize:12,cursor:"pointer",fontFamily:"'Barlow',sans-serif"}}>Cancel</button>
          <button onClick={()=>{
            if(!editDraft.common?.trim()||!editDraft.acres) return alert("Name and acres are required.");
            onUpdate(field.id,{...editDraft,acres:+editDraft.acres,insuranceUnits:editDraft.insuranceUnits||[]});
            setEditing(false);
          }} style={{background:"#2a7a18",border:"none",borderRadius:4,padding:"6px 18px",color:"#fff",fontSize:12,cursor:"pointer",fontFamily:"'Barlow',sans-serif",fontWeight:700}}>Save Changes</button>
        </div>
      </div>
    ) : (
    <div style={{display:"flex",alignItems:"flex-start",justifyContent:"space-between",marginBottom:18}}>
      <div>
        <div style={{fontFamily:"'Playfair Display',serif",fontSize:22,fontWeight:700,color:"#1a3010"}}>{field.common}{field.fieldNum&&<span style={{fontSize:14,color:"#6a8a50"}}> — Field #{field.fieldNum}</span>}</div>
        <div style={{fontSize:12,color:"#6a8a50",marginTop:2}}>
          <span style={{background:"#d4ecc0",padding:"1px 7px",borderRadius:3,fontSize:10,color:"#2a7010",marginRight:6}}>{field.entity}</span>
          {field.farm} · {field.legal||"—"} · {field.acres.toLocaleString()} ac
        </div>
        {(field.insuranceUnits||[]).length>0 && (
          <div style={{marginTop:5,display:"flex",flexWrap:"wrap",gap:5}}>
            {field.insuranceUnits.map((u,i)=>{
              const uName=typeof u==="string"?u:(u?.name||"");
              const uAcres=typeof u==="string"?"":(u?.acres||"");
              return(<span key={i} style={{background:"#eaf4dc",border:"1px solid #9ac07a",borderRadius:10,padding:"1px 8px",fontSize:10,color:"#2a5010"}}>🛡 {uName}{uAcres?` — ${uAcres} ac`:""}</span>);
            })}
          </div>
        )}
      </div>
      <div style={{display:"flex",gap:8,alignItems:"center"}}>
        <CropSelect value={field.crop} onChange={v=>onUpdate(field.id,{crop:v})} eligibleCrops={eligibility.crops} fieldRestrictions={fieldRestrictions} fieldCommon={field.common} hist={cropHistEntry?.history} targetYear={activeYear||"2026"}/>
        <button onClick={()=>{setEditDraft({entity:field.entity||"",farm:field.farm||"",farmNumber:field.farmNumber||"",legal:field.legal||"",common:field.common||"",fieldNum:field.fieldNum||"",acres:field.acres||"",insuranceUnits:field.insuranceUnits||[]});setEditing(true);}}
          style={{background:"#f0f8e8",border:"1px solid #4a8030",borderRadius:4,padding:"6px 10px",color:"#2a6010",fontSize:11,cursor:"pointer",fontFamily:"'Barlow',sans-serif"}}>✏️ Edit</button>
        <button onClick={()=>{if(window.confirm("Delete this field?"))onDelete(field.id);}} style={{background:"#fff0f0",border:"1px solid #4a2020",borderRadius:4,padding:"6px 10px",color:"#c02020",fontSize:11,cursor:"pointer",fontFamily:"'Barlow',sans-serif"}}>Delete</button>
      </div>
    </div>
    )}
    {/* Summary */}
    <div style={{display:"grid",gridTemplateColumns:"repeat(5,1fr)",gap:10,marginBottom:20}}>
      {p.canViewInsurance
        ? <SCard label="Ins. Guarantee" val={f$(c.guarantee)} color="#7a6010" sub={`$${f2(c.valAcre)}/ac`}/>
        : <SCard label="Ins. Guarantee" val={REDACTED} color="#7a6010" sub="restricted"/>}
      {p.canViewCosts
        ? <SCard label="Projected Revenue" val={f$(c.revenue)} color="#1a7010" sub={`${f2(field.income.bushelProjection)} bu × $${f2(field.income.currentPrice)}`}/>
        : <SCard label="Projected Revenue" val={REDACTED} color="#1a7010" sub="restricted"/>}
      {p.canViewCosts
        ? <SCard label="Upside / Risk" val={f$(c.risk,true)} color={c.risk>=0?"#1a7010":"#c02020"} sub="vs. guarantee"/>
        : <SCard label="Upside / Risk" val={REDACTED} color="#6a8a50" sub="restricted"/>}
      {p.canViewCosts
        ? <SCard label="Total Expenses" val={f$(c.expenses)} color="#c05010" sub={`$${f2(c.expRate)}/ac`}/>
        : <SCard label="Total Expenses" val={REDACTED} color="#c05010" sub="restricted"/>}
      {p.canViewCosts
        ? <SCard label="Net Income" val={f$(c.net,true)} color={c.net>=0?"#1a7010":"#c02020"} sub="rev − expenses"/>
        : <SCard label="Net Income" val={REDACTED} color="#6a8a50" sub="restricted"/>}
    </div>
    {/* Actual vs Projected — only shows once real $ has been entered on the Expenses tab */}
    {p.canViewCosts && actual && (()=>{
      const over = actual.total > c.expenses;
      const diff = actual.total - c.expenses;
      return (
        <div style={{display:"flex",gap:18,alignItems:"center",flexWrap:"wrap",padding:"10px 16px",marginBottom:16,
          background:over?"#fff4f0":"#f0f8ec",border:`1px solid ${over?"#e0a090":"#a8d888"}`,borderRadius:8}}>
          <div style={{fontSize:12,fontWeight:700,color:"#3a5a28"}}>💰 Actual vs Projected — {activeYear}</div>
          <div style={{fontSize:12,color:"#5a7a48"}}>Actual spent: <strong style={{color:"#c05010"}}>{f$(actual.total)}</strong> <span style={{color:"#8a9a7a"}}>(${f2(actual.rate)}/ac · {actual.categoriesEntered} of {EXP.length} categories)</span></div>
          <div style={{fontSize:12,color:"#5a7a48"}}>Projected: <strong>{f$(c.expenses)}</strong></div>
          <div style={{fontSize:12,fontWeight:700,color:over?"#c02020":"#1a7010"}}>{over?"+":""}{f$(diff,true)} vs plan</div>
        </div>
      );
    })()}
    {/* Chemical plantback warnings */}
    {chemWarnings.length > 0 && (
      <div style={{background:"#fff8e0",border:"2px solid #c07010",borderRadius:8,padding:"12px 16px",marginBottom:16}}>
        <div style={{fontSize:12,fontWeight:700,color:"#7a4a00",marginBottom:8,display:"flex",alignItems:"center",gap:6}}>
          ⚗️ Chemical Plantback Restrictions — <span style={{fontWeight:400}}>{field.crop} cannot be planted yet on this field</span>
        </div>
        {chemWarnings.map(w=>(
          <div key={w.chemName} style={{display:"flex",alignItems:"baseline",gap:8,fontSize:11,color:"#5a3800",padding:"4px 0",borderTop:"1px solid #e0c060"}}>
            <span style={{fontSize:14}}>🚫</span>
            <div style={{flex:1}}>
              <strong>{w.chemName}</strong> — applied {w.appliedDate} ({w.daysAgo} days ago)
              <span style={{marginLeft:8,background:"#c07010",color:"#fff",borderRadius:3,padding:"1px 7px",fontSize:10,fontWeight:700}}>
                {w.daysRemaining} days remaining
              </span>
              <span style={{marginLeft:6,color:"#9a7020",fontSize:10}}>({w.totalDays}-day plantback for {field.crop})</span>
            </div>
          </div>
        ))}
        <div style={{fontSize:10,color:"#9a7020",marginTop:8,paddingTop:6,borderTop:"1px solid #e0c060"}}>
          ⚠️ Spraying data from FieldLog. Verify with your agronomist before planting.
        </div>
      </div>
    )}
    {/* Rotation / insurance-rule warnings */}
    {rotationWarnings.length > 0 && (
      <div style={{background:"#f0f4fc",border:"2px solid #3a5a9a",borderRadius:8,padding:"12px 16px",marginBottom:16}}>
        <div style={{fontSize:12,fontWeight:700,color:"#1a3a7a",marginBottom:8,display:"flex",alignItems:"center",gap:6}}>
          🛡 Rotation / Insurance Rule — <span style={{fontWeight:400}}>{field.crop} may not be insurable on this field this year</span>
        </div>
        {rotationWarnings.map((msg,i)=>(
          <div key={i} style={{display:"flex",alignItems:"baseline",gap:8,fontSize:11,color:"#2a3a6a",padding:"4px 0",borderTop:"1px solid #c0cce8"}}>
            <span style={{fontSize:14}}>⚠️</span>
            <div style={{flex:1}}>{msg}</div>
          </div>
        ))}
        <div style={{fontSize:10,color:"#5a6a9a",marginTop:8,paddingTop:6,borderTop:"1px solid #c0cce8"}}>
          Based on crop history and your Rotation Rules config. Confirm with your insurance agent before planting.
        </div>
      </div>
    )}
    {/* ── Seeding Log from AgriField ───────────────────────────────── */}
    <SeedLogSection fieldName={field.common} plannedCrop={field.crop} logs={(flSeedLogs||{})[field.common]||[]} tenantId={tenantId}/>

    {/* Tabs */}
    <div style={{borderBottom:"1px solid #1e3020",marginBottom:20}}>{TB("summary","Summary")}{TB("crops","Crops")}{TB("costs","Costs")}</div>

    {/* Income Tab */}
    {tab==="summary"&&(<div>
      {(()=>{
        const act=fieldHistory?.[field.common]?.[activeYear];
        const hasAct=act&&act.bushels>0;
        const projBu=(field.income?.bushelProjection||0)*field.acres;
        const diff=hasAct&&projBu>0?Math.round((act.bushels-projBu)/projBu*100):null;
        const estRevenue=hasAct?act.bushels*(field.income?.currentPrice||0):0;
        const isManual=act?.source==="manual";
        const editing=bushelsEdit!=null;
        return (
          <div style={{background:hasAct?"#f0f8ec":"#fbfbf5",border:`1px solid ${hasAct?"#a8d888":"#d8ceb8"}`,borderRadius:8,padding:"12px 16px",marginBottom:16,
            display:"flex",alignItems:"center",gap:16,flexWrap:"wrap"}}>
            <div style={{fontSize:20}}>{hasAct?"✓":"🌾"}</div>
            <div style={{flex:1,minWidth:220}}>
              {hasAct?(<>
                <div style={{fontSize:12,fontWeight:700,color:"#2a5a18"}}>
                  {Math.round(act.bushels).toLocaleString()} bu actual ({act.yieldPerAc||Math.round(act.bushels/(field.acres||1))} bu/ac)
                  {diff!=null&&<span style={{color:diff>=0?"#2a8010":"#c05010",marginLeft:8}}>{diff>=0?"+":""}{diff}% vs. projected</span>}
                </div>
                <div style={{fontSize:11,color:"#5a7a48",marginTop:2}}>
                  {isManual?"Manually entered":"From AgriScale weigh tickets"}{act.lastUpdated?` · updated ${new Date(act.lastUpdated).toLocaleDateString()}`:""}{p.canViewCosts?` · est. ${f$(estRevenue)} at $${f2(field.income?.currentPrice||0)}/bu`:""}
                </div>
              </>):(
                <div style={{fontSize:12,color:"#8a9a70",fontStyle:"italic"}}>No actual harvest recorded yet for {activeYear}.</div>
              )}
            </div>
            {onSaveActualBushels&&(editing?(
              <div style={{display:"flex",alignItems:"center",gap:6}}>
                <input type="number" autoFocus value={bushelsEdit} placeholder="bushels" onChange={e=>setBushelsEdit(e.target.value)}
                  style={{width:100,border:"1px solid #4a8030",borderRadius:4,padding:"5px 8px",fontSize:12,fontFamily:"'IBM Plex Mono',monospace",color:"#1a3010",outline:"none"}}/>
                <button onClick={()=>{onSaveActualBushels(field.common,activeYear,bushelsEdit);setBushelsEdit(null);}}
                  style={{background:"#2a7a18",border:"none",borderRadius:4,padding:"5px 12px",color:"#fff",fontSize:11,fontWeight:700,cursor:"pointer",fontFamily:"'Barlow',sans-serif"}}>Save</button>
                <button onClick={()=>setBushelsEdit(null)} style={{background:"none",border:"1px solid #ccc",borderRadius:4,padding:"5px 10px",fontSize:11,cursor:"pointer",color:"#888",fontFamily:"'Barlow',sans-serif"}}>Cancel</button>
              </div>
            ):(
              <button onClick={()=>setBushelsEdit(hasAct?String(act.bushels):"")}
                style={{background:"#fff",border:"1px solid #4a8030",borderRadius:4,padding:"5px 12px",fontSize:11,cursor:"pointer",color:"#2a6010",fontWeight:600,fontFamily:"'Barlow',sans-serif"}}>
                {hasAct?"✏️ Edit":"+ Enter Actual"}
              </button>
            ))}
          </div>
        );
      })()}
      <div style={{display:"grid",gridTemplateColumns:"200px 140px 1fr 140px",gap:12,padding:"6px 0",borderBottom:"1px solid #1a2a1a",marginBottom:4}}>
        {["","Per Acre","Calculation","Total"].map((h,i)=>(<div key={i} style={{fontSize:10,color:"#7a9260",textTransform:"uppercase",letterSpacing:0.8,textAlign:i>1?"right":"left"}}>{h}</div>))}
      </div>
      {[["Bushel Guarantee","bushelGuarantee","bu",field.income.bushelGuarantee,v=>`${v} bu × $${f2(field.income.priceGuarantee)} = $${f2(v*field.income.priceGuarantee)}/ac`,f$(c.guarantee),p.canViewInsurance],
        ["Price Guarantee","priceGuarantee","$",field.income.priceGuarantee,v=>`Guarantee: $${f2(field.income.bushelGuarantee*v)}/ac`,"",p.canViewInsurance],
        ["Bushel Projection","bushelProjection","bu",field.income.bushelProjection,v=>`${v} bu × $${f2(field.income.currentPrice)} = $${f2(v*field.income.currentPrice)}/ac`,f$(c.revenue),p.canViewCosts],
        ["Projected Price","currentPrice","$",field.income.currentPrice,v=>`Revenue: $${f2(field.income.bushelProjection*v)}/ac`,"",p.canViewCosts],
      ].map(([label,key,unit,val,desc,total,visible])=>(<div key={key} style={{display:"grid",gridTemplateColumns:"200px 140px 1fr 140px",gap:12,alignItems:"center",padding:"8px 0",borderBottom:"1px solid #121e12"}}>
        <div style={{fontSize:12,color:"#5a7a48"}}>{label}</div>
        {visible?(<>
          <div style={{display:"flex",alignItems:"center",gap:6}}>
            {unit==="$"&&<span style={{color:"#4a8a30",fontSize:12}}>$</span>}
            <input type="number" value={val} step="0.01" onChange={e=>onUpdateIncome(field.id,key,e.target.value)}
              style={{background:"#ffffff",border:"1px solid #1e3020",borderRadius:4,padding:"5px 8px",color:"#1a4010",fontFamily:"'IBM Plex Mono',monospace",fontSize:13,width:unit==="$"?90:80,outline:"none"}}/>
            {unit==="bu"&&<span style={{color:"#4a8a30",fontSize:12}}>bu</span>}
          </div>
          <div style={{fontSize:11,color:"#7a9260",fontFamily:"'IBM Plex Mono',monospace"}}>{desc(val)}</div>
          <div style={{fontFamily:"'IBM Plex Mono',monospace",fontSize:13,color:"#1a7010",textAlign:"right"}}>{total}</div>
        </>):(<>
          <div style={{fontFamily:"'IBM Plex Mono',monospace",fontSize:13,color:"#8a9a7a"}}>{REDACTED}</div>
          <div style={{fontSize:11,color:"#8a9a7a",fontStyle:"italic"}}>restricted</div>
          <div style={{fontFamily:"'IBM Plex Mono',monospace",fontSize:13,color:"#8a9a7a",textAlign:"right"}}>{REDACTED}</div>
        </>)}
      </div>))}
    </div>)}

    {/* Expenses Tab */}
    {tab==="costs"&&!p.canViewCosts&&(
      <div style={{padding:"24px 16px",textAlign:"center",color:"#8a9a7a",fontSize:12,fontStyle:"italic"}}>
        🔒 Expense figures are restricted for your role. Ask an owner or manager if you need this data.
      </div>
    )}
    {tab==="costs"&&p.canViewCosts&&(<div>
      {/* Prior year toggle — Flat Acre's own tenant only, see showPriorYearCompare above */}
      {showPriorYearCompare && (
        <div style={{display:"flex",alignItems:"center",gap:12,marginBottom:14,padding:"8px 12px",background:"#ffffff",borderRadius:6,border:"1px solid #1e3020"}}>
          <span style={{fontSize:10,color:"#527a38",textTransform:"uppercase",letterSpacing:0.8}}>Compare to:</span>
          {Object.keys(YEAR_LABELS).map(yr=>(<button key={yr} onClick={()=>setPriorYear(yr)} style={{background:priorYear===yr?"#2a7a18":"transparent",border:"1px solid #2a4030",borderRadius:3,padding:"4px 10px",color:priorYear===yr?"#ffffff":"#6a8a50",fontSize:10,fontWeight:priorYear===yr?700:400,cursor:"pointer",fontFamily:"'Barlow',sans-serif"}}>{yr}</button>))}
        </div>
      )}
      {/* Actual $ can be entered for the whole farm on Budget → Costs; it shows
          up here split out by acres. Change any category below if this field
          ran different. */}
      {actual && (
        <div style={{display:"flex",alignItems:"center",gap:10,flexWrap:"wrap",marginBottom:14,padding:"8px 12px",background:"#fff8f0",border:"1px solid #e0c090",borderRadius:6}}>
          <span style={{fontSize:11,color:"#9a7a50"}}>💰 Actual $ includes amounts entered on Budget → Costs — change any category below for just this field.</span>
          <span style={{marginLeft:"auto",fontSize:11,color:"#8a5030",fontWeight:600}}>Currently: {f$(actual.total)}</span>
        </div>
      )}
      {/* One row per category: where the $/ac comes from, budget, actual. */}
      {(()=>{
        const cols=showPriorYearCompare?"minmax(150px,1.4fr) 120px 96px 96px 90px 104px 96px":"minmax(150px,1.4fr) 130px 104px 104px 116px 104px";
        const hd=["Category","Source","Budget $/ac","Budget $",...(showPriorYearCompare?["vs prior yr"]:[]),"Actual $","vs budget"];
        const mono={fontFamily:"'IBM Plex Mono',monospace",fontSize:12,textAlign:"right"};
        return(<div style={{background:"#fff",border:"1px solid #ccdda8",borderRadius:8,overflow:"hidden"}}>
          <div style={{display:"grid",gridTemplateColumns:cols,gap:8,padding:"8px 12px",background:"#1e3a18"}}>
            {hd.map((h,i)=>(<div key={h} style={{fontSize:9,color:i>=hd.length-2?"#f0d0a8":"#c8e8a0",textTransform:"uppercase",letterSpacing:0.7,fontWeight:700,textAlign:i>1?"right":"left"}}>{h}</div>))}
          </div>
          {EXP.map(([key,label],i)=>{
            const rate=getRate(field,key);const cropDef=getCropDefault(field.crop,key);
            const isOv=field.expenseOverrides&&field.expenseOverrides[key]!==undefined;
            const fromCrop=ps.cropRates?.[field.crop]?.[key]!==undefined;
            const prior=priorRates?priorRates[key]:null;const chg=prior!=null?rate-prior:null;const tot=rate*field.acres;
            const actualVal=field.actualExpenses&&field.actualExpenses[key]!==undefined?field.actualExpenses[key]:"";
            const hasActual=actualVal!==""&&actualVal!==undefined&&!isNaN(actualVal);
            const catVariance=hasActual?(+actualVal-tot):null;
            const src=isOv?["Entered","#e6f0fa","#2a5a8a",`Entered for this field (default would be $${f2(cropDef)}/ac)`]
              :fromCrop?["Crop default","#eef3e6","#5a7a40",`${field.crop||"Crop"} default from ⚙ Settings → Default costs per acre`]
              :["Default","#eef3e6","#5a7a40","Farm default from ⚙ Settings → Default costs per acre"];
            return(<div key={key} style={{display:"grid",gridTemplateColumns:cols,gap:8,alignItems:"center",padding:"5px 12px",background:i%2?"#fff":"#f9fbf6",borderBottom:"1px solid #eef3e6"}}>
              <div style={{fontSize:12,color:"#1a3010"}}>{label}</div>
              <div style={{display:"flex",alignItems:"center",gap:5}}>
                <span title={src[3]} style={{background:src[1],color:src[2],borderRadius:10,padding:"1px 8px",fontSize:10,fontWeight:600,whiteSpace:"nowrap",cursor:"help"}}>{src[0]}</span>
                {isOv&&(<button onClick={()=>onResetExpense(field.id,key)} title={`Use the default ($${f2(cropDef)}/ac)`} style={{background:"none",border:"none",padding:0,color:"#7a9260",fontSize:12,cursor:"pointer"}}>↺</button>)}
              </div>
              <div style={{display:"flex",alignItems:"center",gap:3,justifyContent:"flex-end"}}>
                <span style={{color:"#7a9260",fontSize:11}}>$</span>
                <input type="number" value={rate} step="0.01" onChange={e=>onUpdateExpense(field.id,key,e.target.value)}
                  style={{background:"#fff",border:`1px solid ${isOv?"#8ab0d8":"#d4e0c4"}`,borderRadius:4,padding:"4px 6px",color:"#1a3010",fontFamily:"'IBM Plex Mono',monospace",fontSize:12,width:70,outline:"none",textAlign:"right"}}/>
              </div>
              <div style={{...mono,color:"#7a9260"}}>{f$(tot)}</div>
              {showPriorYearCompare&&<div title={prior!=null?`Prior year $${f2(prior)}/ac`:""} style={{...mono,fontSize:11,color:chg==null?"#c0c8b8":chg>0?"#c02020":chg<0?"#1a7010":"#6a8a50"}}>{chg==null?"—":`${chg>0?"+":""}${f2(chg)}`}</div>}
              <div style={{display:"flex",alignItems:"center",gap:3,justifyContent:"flex-end"}}>
                <span style={{color:"#8a5030",fontSize:11}}>$</span>
                <input type="number" value={actualVal} step="1" placeholder="—" onChange={e=>onUpdateActualExpense(field.id,key,e.target.value)}
                  style={{background:hasActual?"#fff8f0":"#fdfaf5",border:`1px solid ${hasActual?"#e0a878":"#e4dccb"}`,borderRadius:4,padding:"4px 6px",color:"#8a5030",fontFamily:"'IBM Plex Mono',monospace",fontSize:12,width:84,outline:"none",textAlign:"right"}}/>
              </div>
              <div style={{...mono,fontSize:11,color:!hasActual?"#c0c8b8":catVariance>0.5?"#c02020":"#1a7010"}}>{hasActual?`${catVariance>0?"+":catVariance<0?"−":""}${f$(Math.abs(catVariance))}`:"—"}</div>
            </div>);
          })}
          <div style={{display:"grid",gridTemplateColumns:cols,gap:8,alignItems:"center",padding:"9px 12px",borderTop:"2px solid #c8d4b8",background:"#f2f7ea",fontWeight:700}}>
            <div style={{fontSize:12,color:"#1a3010"}}>Total</div>
            <div/>
            <div style={{...mono,color:"#c05010"}}>${f2(c.expRate)}</div>
            <div style={{...mono,color:"#c05010"}}>{f$(c.expenses)}</div>
            {showPriorYearCompare&&<div style={{...mono,fontSize:11,color:"#7a9260"}}>{priorRates?`$${f2(Object.values(priorRates).reduce((s,v)=>s+v,0))}`:"—"}</div>}
            <div style={{...mono,color:"#8a5030"}}>{actual?f$(actual.total):"—"}</div>
            <div style={{...mono,color:!actual?"#c0c8b8":actual.total>c.expenses?"#c02020":"#1a7010"}}>{actual?`${actual.total>c.expenses?"+":actual.total<c.expenses?"−":""}${f$(Math.abs(actual.total-c.expenses))}`:"—"}</div>
          </div>
        </div>);
      })()}
      <div style={{fontSize:10,color:"#8a9a70",marginTop:8,fontStyle:"italic"}}>
        Changing a budget $/ac here only affects this field. To enter a cost for the whole farm or an entity at once, use Budget → Costs.
      </div>
    </div>)}

    {tab==="crops"&&(<FieldHistoryTab field={field} plannedNextCrop={plannedNextCrop} onPlanNextYear={onPlanNextYear} activeYear={activeYear||"2026"} allFields={allFields} years={years} createYear={createYear} switchYear={switchYear} onUpdate={onUpdate} tenantId={tenantId} manualHistory={fieldHistory[field.common]||{}} fieldRestrictions={fieldRestrictions} onSaveHistory={hist=>onSaveFieldHistory&&onSaveFieldHistory(field.common,hist)}/>)}
    {/* Crop eligibility (Crops tab, under history & plan) */}
    {tab==="crops"&&(<div style={{marginTop:28}}>
      <div style={SECTION}>Crop eligibility</div>
      <p style={{fontSize:12,color:"#5a7a40",marginBottom:16}}>
        {ps.isAgriLogixTenant ? (
          eligibility.years.length<=1
            ? `Automatically computed from this field's history — imported via APH or entered above. Only ${eligibility.years.length===0?"no years":`1 year (${eligibility.years[0]})`} on file so far, so every crop shows as eligible until there's at least 2 years to narrow it down from.`
            : `Automatically computed from ${eligibility.years.length} years of recorded history on this field (${eligibility.years.join(", ")}). A crop outside this list still works in the picker above — it'll just show a ⚠️ warning instead of being blocked.`
        ) : "Toggle crops with APH history on this field. Unchecked crops show red and cannot be planted."}
      </p>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:8,marginBottom:16}}>
        {(ps.tenantCrops||ALL_CROPS).filter(c=>!(ps.globallyIneligible||GLOBALLY_INELIGIBLE).has(c)).map(c=>{
          if(ps.isAgriLogixTenant){
            const on=eligibility.crops.includes(c);
            return(<div key={c} style={{display:"flex",alignItems:"center",gap:8,padding:"8px 12px",background:on?"#e8f8e0":"#fdf4f0",border:`1px solid ${on?"#2a7a18":"#e0c090"}`,borderRadius:5,fontSize:12,color:on?"#1a7010":"#a07030"}}>
              <span style={{width:8,height:8,borderRadius:"50%",background:on?"#3a9020":"#c07010",flexShrink:0}}/>{c}
              {!on&&<span style={{marginLeft:"auto",fontSize:9,color:"#a07030"}}>⚠ no history</span>}
            </div>);
          }
          // Standalone (no-login) legacy mode only — real tenants never reach here.
          const _raw=field.eligibleCrops;
          const _ec=Array.isArray(_raw)?_raw:_raw&&typeof _raw==="object"?Object.values(_raw):(ps.tenantCrops||ALL_CROPS);
          const on=_ec.includes(c);
          return(<label key={c} style={{display:"flex",alignItems:"center",gap:8,padding:"8px 12px",background:on?"#e8f8e0":"#fdf4f4",border:`1px solid ${on?"#2a7a18":"#ddb0b0"}`,borderRadius:5,cursor:"pointer",fontSize:12,color:on?"#1a7010":"#904040"}}>
          <input type="checkbox" checked={on} onChange={()=>{ onUpdate(field.id,{eligibleCrops:on?_ec.filter(x=>x!==c):[..._ec,c]}); }} style={{accentColor:"#3a9020"}}/>
          <span style={{width:8,height:8,borderRadius:"50%",background:on?"#3a9020":"#7a3030",flexShrink:0}}/>{c}
        </label>);})}
      </div>
      {/* GLOBALLY_INELIGIBLE (Corn/Hemp/Chem-Fallow/Soybeans/Cotton/Rice) was
          Flat Acre Farms' own real regional/policy restriction, hardcoded
          before multi-tenancy existed. Every real tenant — including Flat
          Acre's own live account — now gets an empty set here (see
          _globallyIneligible assignment above), so this box only renders
          when there's actually something in it, instead of showing an
          always-empty "Always Ineligible" panel to everyone. */}
      {(ps.globallyIneligible||GLOBALLY_INELIGIBLE).size>0&&(
      <div style={{padding:"12px 14px",background:"#fdf4f4",borderRadius:6,border:"1px solid #2a1a1a"}}>
        <div style={{fontSize:10,color:"#904040",textTransform:"uppercase",letterSpacing:0.8,marginBottom:6}}>Always Ineligible (Region/Policy)</div>
        <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>{[...(ps.globallyIneligible||GLOBALLY_INELIGIBLE)].map(c=>(<span key={c} style={{padding:"3px 10px",background:"#fff0f0",border:"1px solid #4a2020",borderRadius:3,fontSize:11,color:"#904040"}}>{c}</span>))}</div>
      </div>)}

    </div>)}
    {tab==="summary"&&(<div style={{marginTop:28}}><div style={SECTION}>Trends</div><FieldTrendsTab field={field} years={years} activeYear={activeYear||"2026"} fieldHistory={fieldHistory} perms={perms}/></div>)}
  </div>);
}
