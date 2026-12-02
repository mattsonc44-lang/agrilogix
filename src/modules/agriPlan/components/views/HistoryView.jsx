import { useState, useMemo } from "react";
import { HIST_YEARS } from "../../constants.js";
import { HISTORY_DATA } from "../../farmData/flatAcre.js";
import { ps } from "../../planState.js";
import { checkRotationViolations } from "../../rotation.js";
import { cropColor } from "../../utils.js";

export function HistoryView({ fields, allFields, onSelectField, aphData=null, fieldHistory=null, onDeleteAphCrop=null, tenantId=null }) {
  const [year, setYear] = useState("2026");
  const [search, setSearch] = useState("");
  const [filterViol, setFilterViol] = useState(false);
  const [sortKey, setSortKey] = useState("farm");

  // Build history data — merges manual fieldHistory (priority) + imported APH.
  // HISTORY_DATA is Flat Acre Farms / Via Terra's own real historical data
  // (Chris's tenant) — it must never be the fallback for anyone else's empty
  // history, or a brand-new tenant with nothing entered yet would see someone
  // else's actual farm/crop data. See resolveFieldHistoryEntry for the same rule.
  const histData = useMemo(() => {
    if (!aphData && !fieldHistory) return ps.flatAcreData ? HISTORY_DATA : {};
    const built = {};

    const ensureField = (fieldCommon) => {
      const apField = allFields.find(f => f.common === fieldCommon);
      const key = `${fieldCommon}|${apField?.fieldNum||""}`;
      if(!built[key]) built[key] = {
        common: fieldCommon, farm: apField?.farm||"", fieldNum: apField?.fieldNum||"",
        acres: apField?.acres||0, history: {}
      };
      return key;
    };

    // Manual history takes priority (user entered, most accurate)
    if(fieldHistory) {
      Object.entries(fieldHistory).forEach(([fieldCommon, years]) => {
        const key = ensureField(fieldCommon);
        Object.entries(years).forEach(([yr, data]) => {
          if(data?.crop) built[key].history[yr] = data.crop;
        });
      });
    }

    // APH data fills gaps not covered by manual entries
    if(aphData) {
      Object.entries(aphData).forEach(([fieldCommon, crops]) => {
        const key = ensureField(fieldCommon);
        Object.entries(crops).forEach(([crop, cropData]) => {
          Object.keys(cropData.years||{}).forEach(yr => {
            if(!built[key].history[yr]) built[key].history[yr] = crop;
          });
        });
      });
    }

    return Object.keys(built).length > 0 ? built : (ps.flatAcreData ? HISTORY_DATA : {});
  }, [aphData, fieldHistory, allFields, tenantId]);

  const [, forceUpdate] = useState(0);
  const violations = useMemo(() => checkRotationViolations(histData, year), [histData, year, forceUpdate]);
  const violKeys = useMemo(() => new Set(violations.map(v => v.key)), [violations]);

  // Build rows for selected year
  const rows = useMemo(() => {
    const yr = year;
    return Object.entries(histData)
      .filter(([key, d]) => {
        if (!d.history[yr]) return false;
        if (filterViol && !violKeys.has(key)) return false;
        if (search) {
          const q = search.toLowerCase();
          if (!d.common.toLowerCase().includes(q) && !(d.fieldNum||"").toLowerCase().includes(q) && !(d.farm||"").toLowerCase().includes(q)) return false;
        }
        return true;
      })
      .sort((a,b) => {
        if (sortKey==="farm") return ((a[1].farm||"")+(a[1].common||"")).localeCompare((b[1].farm||"")+(b[1].common||""),undefined,{numeric:true,sensitivity:"base"});
        if (sortKey==="crop") return (a[1].history[yr]||"").localeCompare(b[1].history[yr]||"");
        if (sortKey==="acres") return b[1].acres - a[1].acres;
        return 0;
      });
  }, [year, search, filterViol, sortKey, violKeys]);

  // Crop summary for year
  const cropSummary = useMemo(() => {
    const cm = {};
    Object.values(histData).forEach(d => {
      const crop = d.history[year];
      if (!crop) return;
      if (!cm[crop]) cm[crop] = { acres: 0, fields: 0 };
      cm[crop].acres += d.acres;
      cm[crop].fields++;
    });
    return Object.entries(cm).sort((a,b) => b[1].acres - a[1].acres);
  }, [year]);

  const totalAcres = rows.reduce((s,[,d]) => s+d.acres, 0);
  const yr = +year;

  const Th = ({label,k}) => (
    <th onClick={()=>setSortKey(k)}
      style={{padding:"6px 10px",background:"#1e3a18",color:sortKey===k?"#c8ffa0":"#c8e8a0",fontSize:9,textTransform:"uppercase",letterSpacing:0.6,cursor:"pointer",textAlign:"left",whiteSpace:"nowrap",fontWeight:sortKey===k?700:500}}>
      {label}{sortKey===k?" ↓":""}
    </th>
  );

  return (
    <div>
      {/* Year nav */}
      <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:16,flexWrap:"wrap"}}>
        <div style={{fontFamily:"'Playfair Display',serif",fontSize:18,color:"#1a4010"}}>Crop History</div>
        <div style={{display:"flex",alignItems:"center",gap:4,background:"#e8f0d8",borderRadius:6,padding:"4px 6px",border:"1px solid #ccdda0"}}>
          <button onClick={()=>setYear(y=>HIST_YEARS[Math.max(0,HIST_YEARS.indexOf(y)-1)])}
            disabled={year===HIST_YEARS[0]}
            style={{background:"none",border:"none",fontSize:16,cursor:"pointer",color:"#3a7020",padding:"0 4px",opacity:year===HIST_YEARS[0]?0.3:1}}>‹</button>
          {HIST_YEARS.map(y=>(
            <button key={y} onClick={()=>setYear(y)}
              style={{padding:"4px 10px",borderRadius:4,border:"none",cursor:"pointer",fontSize:12,fontWeight:y===year?700:400,
                background:y===year?"#1e3a18":"transparent",color:y===year?"#c8ffa0":"#527a38",fontFamily:"'IBM Plex Mono',monospace"}}>
              {y}
            </button>
          ))}
          <button onClick={()=>setYear(y=>HIST_YEARS[Math.min(HIST_YEARS.length-1,HIST_YEARS.indexOf(y)+1)])}
            disabled={year===HIST_YEARS[HIST_YEARS.length-1]}
            style={{background:"none",border:"none",fontSize:16,cursor:"pointer",color:"#3a7020",padding:"0 4px",opacity:year===HIST_YEARS[HIST_YEARS.length-1]?0.3:1}}>›</button>
        </div>
        <input placeholder="🔍 search..." value={search} onChange={e=>setSearch(e.target.value)}
          style={{background:"#fff",border:"1px solid #b8d09a",borderRadius:4,padding:"5px 10px",fontSize:11,outline:"none",width:160,color:"#1a3010"}}/>
        <label style={{display:"flex",alignItems:"center",gap:6,fontSize:11,cursor:"pointer",color:violations.length>0?"#c02020":"#7a9260"}}>
          <input type="checkbox" checked={filterViol} onChange={e=>setFilterViol(e.target.checked)} style={{accentColor:"#c02020"}}/>
          Violations only ({violations.length})
        </label>
        <div style={{marginLeft:"auto",fontSize:11,color:"#7a9260"}}>{rows.length} fields · {totalAcres.toFixed(0)} ac</div>
      </div>

      <div style={{display:"grid",gridTemplateColumns:"1fr 280px",gap:16,alignItems:"start"}}>
        {/* Main table */}
        <div>
          {/* Violation banner */}
          {violations.length > 0 && (
            <div style={{background:"#fff8f0",border:"1px solid #f0c090",borderRadius:8,padding:"10px 14px",marginBottom:12}}>
              <div style={{fontSize:11,fontWeight:600,color:"#8a4010",marginBottom:6}}>
                ⚠ {violations.length} Rotation Violation{violations.length!==1?"s":""} for {year}
              </div>
              <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(280px,1fr))",gap:5}}>
                {violations.map(v=>{
                  // Find matching field in allFields to navigate to
                  const targetField = allFields && allFields.find(f =>
                    f.common === v.common && f.fieldNum === (v.fieldNum||"")
                  ) || (allFields && allFields.find(f => f.common === v.common));
                  const clickable = !!targetField;
                  return(
                    <div key={v.key}
                      onClick={clickable ? ()=>onSelectField(targetField.id) : undefined}
                      style={{background:"#fff",border:"1px solid #f0c090",borderRadius:4,padding:"6px 9px",
                        cursor:clickable?"pointer":"default",
                        transition:"box-shadow 0.15s",
                        boxShadow:clickable?"0 1px 3px rgba(0,0,0,0.06)":""}}
                      onMouseEnter={e=>{if(clickable)e.currentTarget.style.boxShadow="0 3px 10px rgba(200,100,0,0.2)";}}
                      onMouseLeave={e=>{if(clickable)e.currentTarget.style.boxShadow="0 1px 3px rgba(0,0,0,0.06)";}}>
                      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:6,marginBottom:2}}>
                        <div style={{display:"flex",alignItems:"center",gap:6}}>
                          <span style={{background:cropColor(v.crop),padding:"1px 7px",borderRadius:3,fontSize:9,color:"#fff",fontWeight:600}}>{v.crop}</span>
                          <span style={{fontSize:11,fontWeight:600,color:"#1a3010"}}>{v.common}</span>
                          {v.fieldNum&&<span style={{fontSize:9,color:"#8a9a70"}}>#{v.fieldNum}</span>}
                        </div>
                        {clickable&&<span style={{fontSize:9,color:"#c06020",opacity:0.7}}>→ Edit</span>}
                      </div>
                      {v.msgs.map((m,i)=><div key={i} style={{fontSize:9,color:"#c05010"}}>• {m}</div>)}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <table style={{width:"100%",borderCollapse:"collapse",fontSize:12}}>
            <thead>
              <tr>
                <Th label="Farm" k="farm"/>
                <Th label="Field" k="common"/>
                <th style={{padding:"6px 10px",background:"#1e3a18",color:"#c8e8a0",fontSize:9,textTransform:"uppercase",letterSpacing:0.6,textAlign:"left"}}>Field #</th>
                <Th label="Acres" k="acres"/>
                <Th label="Crop" k="crop"/>
                <th style={{padding:"6px 10px",background:"#1e3a18",color:"#c8e8a0",fontSize:9,textTransform:"uppercase",letterSpacing:0.6,textAlign:"left"}}>Prev Year</th>
                <th style={{padding:"6px 10px",background:"#1e3a18",color:"#c8e8a0",fontSize:9,textTransform:"uppercase",letterSpacing:0.6,textAlign:"left"}}>2 Yrs Ago</th>
                <th style={{padding:"6px 10px",background:"#1e3a18",color:"#c8e8a0",fontSize:9,textTransform:"uppercase",letterSpacing:0.6,textAlign:"left"}}>3 Yrs Ago</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(([key,d],i)=>{
                const crop = d.history[year];
                const prev1 = d.history[String(yr-1)];
                const prev2 = d.history[String(yr-2)];
                const prev3 = d.history[String(yr-3)];
                const isViol = violKeys.has(key);
                const CropBadge = ({c}) => c ? (
                  <span style={{display:"inline-block",padding:"2px 7px",borderRadius:3,background:cropColor(c),color:"#fff",fontSize:10,fontWeight:600}}>{c}</span>
                ) : <span style={{color:"#ccc",fontSize:10}}>—</span>;
                return(
                  <tr key={key} style={{background:isViol?"#fff8f0":i%2===0?"#f6f9f0":"#ffffff"}}>
                    <td style={{padding:"5px 10px",color:"#527a38",fontSize:11,borderBottom:"1px solid #e0eccc"}}>{d.farm||"—"}</td>
                    <td style={{padding:"5px 10px",borderBottom:"1px solid #e0eccc"}}>
                      <span style={{fontWeight:600,color:"#1a3010"}}>{d.common}</span>
                      {isViol&&<span style={{marginLeft:5,fontSize:10,color:"#c05010"}}>⚠</span>}
                    </td>
                    <td style={{padding:"5px 10px",color:"#8a9a70",fontSize:10,borderBottom:"1px solid #e0eccc"}}>{d.fieldNum||"—"}</td>
                    <td style={{padding:"5px 10px",color:"#527a38",fontFamily:"'IBM Plex Mono',monospace",fontSize:11,borderBottom:"1px solid #e0eccc"}}>{d.acres.toFixed(0)}</td>
                    <td style={{padding:"5px 10px",borderBottom:"1px solid #e0eccc"}}>
                      <div style={{display:"flex",alignItems:"center",gap:5}}>
                        <CropBadge c={crop}/>
                        {crop&&onDeleteAphCrop&&aphData?.[d.common]?.[crop]&&(
                          <button
                            title={`Remove "${crop}" from ${d.common}'s imported APH history — this cannot be undone`}
                            onClick={()=>{
                              if(window.confirm(`Remove "${crop}" from ${d.common}'s imported APH history? This deletes it for every year, not just ${year}. Use this if a crop got attributed to the wrong field during import.`)){
                                onDeleteAphCrop(d.common,crop);
                              }
                            }}
                            style={{background:"none",border:"none",color:"#c04040",cursor:"pointer",fontSize:11,padding:"0 2px",opacity:0.6}}>✕</button>
                        )}
                      </div>
                    </td>
                    <td style={{padding:"5px 10px",borderBottom:"1px solid #e0eccc"}}><CropBadge c={prev1}/></td>
                    <td style={{padding:"5px 10px",borderBottom:"1px solid #e0eccc"}}><CropBadge c={prev2}/></td>
                    <td style={{padding:"5px 10px",borderBottom:"1px solid #e0eccc"}}><CropBadge c={prev3}/></td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr style={{background:"#e4f0d0"}}>
                <td colSpan={3} style={{padding:"7px 10px",fontSize:11,fontWeight:600,color:"#3a6020"}}>TOTALS — {rows.length} fields</td>
                <td style={{padding:"7px 10px",fontFamily:"'IBM Plex Mono',monospace",fontSize:11,fontWeight:600,color:"#3a6020"}}>{totalAcres.toFixed(0)}</td>
                <td colSpan={4}></td>
              </tr>
            </tfoot>
          </table>
        </div>

        {/* Crop summary sidebar */}
        <div style={{background:"#fff",border:"1px solid #ccdda0",borderRadius:8,padding:"14px",position:"sticky",top:0,maxHeight:"90vh",overflowY:"auto"}}>
          <div style={{fontSize:11,fontWeight:600,color:"#3a6020",textTransform:"uppercase",letterSpacing:0.8,marginBottom:10}}>{year} Crop Summary</div>
          {[["All",null],...([...new Set((allFields||[]).map(f=>f.entity))].filter(Boolean).map(e=>[e,e]))].map(([label,entityFilter])=>{
            // Build crop summary for this entity filter — matched against this
            // tenant's own real fields (allFields), never the hardcoded
            // Flat Acre seed list, so another tenant's entities are what show up.
            const filtered = Object.values(histData).filter(d=>{
              if(!d.history[year]) return false;
              if(!entityFilter) return true;
              const match = (allFields||[]).find(f=>f.common===d.common&&f.fieldNum===d.fieldNum);
              return match ? match.entity===entityFilter : false;
            });
            if(entityFilter&&filtered.length===0) return null;
            const cm={};
            filtered.forEach(d=>{
              const crop=d.history[year];
              if(!cm[crop]) cm[crop]={acres:0,fields:0};
              cm[crop].acres+=d.acres; cm[crop].fields++;
            });
            const totalAc=filtered.reduce((s,d)=>s+d.acres,0);
            const sorted=Object.entries(cm).sort((a,b)=>b[1].acres-a[1].acres);
            if(sorted.length===0) return null;
            return(
              <div key={label} style={{marginBottom:16}}>
                <div style={{fontSize:10,color:"#3a6020",
                  textTransform:"uppercase",letterSpacing:0.8,fontWeight:700,marginBottom:8,
                  background:entityFilter?"#e8f8e0":"transparent",
                  padding:label!=="All"?"3px 7px":"0",borderRadius:3,display:"inline-block"}}>
                  {label} — {totalAc.toFixed(0)} ac
                </div>
                {sorted.map(([crop,d])=>{
                  const pct=(d.acres/totalAc*100).toFixed(1);
                  return(
                    <div key={crop} style={{marginBottom:7}}>
                      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:2}}>
                        <span style={{background:cropColor(crop),color:"#fff",padding:"1px 7px",borderRadius:3,fontSize:10,fontWeight:600}}>{crop}</span>
                        <span style={{fontFamily:"'IBM Plex Mono',monospace",fontSize:10,color:"#527a38"}}>{d.acres.toFixed(0)} ac</span>
                      </div>
                      <div style={{height:5,background:"#e8f0d8",borderRadius:3,overflow:"hidden"}}>
                        <div style={{height:"100%",background:cropColor(crop),width:pct+"%",borderRadius:3,opacity:0.8}}/>
                      </div>
                      <div style={{fontSize:9,color:"#8a9a70",marginTop:1}}>{pct}% · {d.fields} field{d.fields!==1?"s":""}</div>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
