import { useState, useEffect } from "react";
import { cropColor } from "../../utils.js";

// ── Farm-wide Harvest Entry ─────────────────────────────────────────────────
// Mirrors FarmExpensesView's total-÷-acres mechanism, but for actual bushels
// instead of $ — pick an entity, pick a crop, enter the total bushels
// actually harvested across every field growing that crop, and it splits
// proportional to acres and writes into fieldHistory (source:"manual"). For
// tenants without AgriScale weigh-ticket sync, this is the only way to get
// real yield numbers into the app at all.
export function FarmHarvestView({ fields, activeYear, fieldHistory, onApplyHarvest }) {
  const entities = [...new Set(fields.map(f=>f.entity).filter(Boolean))];
  const [activeEntity, setActiveEntity] = useState(()=>entities[0]||"");
  const entityFields = fields.filter(f=>f.entity===activeEntity);
  const crops = [...new Set(entityFields.map(f=>f.crop).filter(Boolean))];
  const [activeCrop, setActiveCrop] = useState(()=>crops[0]||"");
  useEffect(()=>{ if(!crops.includes(activeCrop)) setActiveCrop(crops[0]||""); },[activeEntity]);

  const cropFields = entityFields.filter(f=>f.crop===activeCrop);
  const totalAcres = cropFields.reduce((s,f)=>s+f.acres,0);
  const [totalBu, setTotalBu] = useState("");
  const [applied, setApplied] = useState(false);

  const currentTotal = cropFields.reduce((s,f)=>s+(parseFloat(fieldHistory?.[f.common]?.[activeYear]?.bushels)||0),0);
  const projTotal = cropFields.reduce((s,f)=>s+(f.income?.bushelProjection||0)*f.acres,0);
  const enteredBu = parseFloat(totalBu)||0;
  const perAcre = totalAcres>0?enteredBu/totalAcres:0;

  const handleApply = () => {
    if (!enteredBu || !totalAcres) return;
    const updates = {};
    cropFields.forEach(f=>{ updates[f.common] = Math.round(perAcre*f.acres*100)/100; });
    onApplyHarvest(updates);
    setApplied(true); setTotalBu(""); setTimeout(()=>setApplied(false),2500);
  };

  return (
    <div style={{padding:"24px",maxWidth:900,margin:"0 auto"}}>
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:16,flexWrap:"wrap",gap:10}}>
        <div>
          <div style={{fontFamily:"'Playfair Display',serif",fontSize:22,color:"#1a3010"}}>Harvest Entry — {activeYear}</div>
          <div style={{fontSize:12,color:"#7a9260",marginTop:2}}>Enter total bushels for one crop across an entity — the app splits it across every field growing that crop, by acres</div>
        </div>
        <button onClick={handleApply} disabled={!enteredBu||!totalAcres}
          style={{background:applied?"#4a9030":enteredBu?"#2a7a18":"#aac890",border:"none",borderRadius:5,padding:"7px 18px",fontSize:12,fontWeight:600,cursor:enteredBu?"pointer":"not-allowed",color:"#fff",fontFamily:"'Barlow',sans-serif"}}>
          {applied?"✓ Applied!":`Apply to All ${activeCrop||"—"} Fields`}
        </button>
      </div>

      <div style={{display:"flex",gap:8,marginBottom:12}}>
        {entities.map(e=>(
          <button key={e} onClick={()=>setActiveEntity(e)} style={{padding:"6px 18px",borderRadius:5,border:"none",cursor:"pointer",fontSize:12,fontWeight:600,background:e===activeEntity?"#2a7010":"#e8f0d8",color:e===activeEntity?"#fff":"#2a7010"}}>
            {e} — {fields.filter(f=>f.entity===e).reduce((s,f)=>s+f.acres,0).toFixed(0)} ac
          </button>
        ))}
      </div>

      {crops.length===0?(
        <div style={{padding:"16px",background:"#f8fbf5",border:"1px solid #ccdda0",borderRadius:6,color:"#7a9260",fontSize:12}}>No crops planted for {activeEntity} this year.</div>
      ):(<>
        <div style={{display:"flex",gap:8,marginBottom:20,flexWrap:"wrap"}}>
          {crops.map(c=>(
            <button key={c} onClick={()=>setActiveCrop(c)} style={{padding:"6px 14px",borderRadius:5,border:`1px solid ${c===activeCrop?"#c07010":"#ccdda0"}`,cursor:"pointer",fontSize:12,fontWeight:600,background:c===activeCrop?cropColor(c):"#fff",color:c===activeCrop?"#fff":"#5a7a48"}}>
              {c}
            </button>
          ))}
        </div>

        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:12,marginBottom:20}}>
          <div style={{background:"#fff",border:"1px solid #ccdda0",borderRadius:8,padding:"12px 16px"}}>
            <div style={{fontSize:10,color:"#7a9260",textTransform:"uppercase",letterSpacing:0.8,marginBottom:4}}>Acres ({activeCrop})</div>
            <div style={{fontFamily:"'IBM Plex Mono',monospace",fontSize:18,fontWeight:700,color:"#1a3010"}}>{totalAcres.toFixed(0)}</div>
            <div style={{fontSize:10,color:"#8a9a70"}}>{cropFields.length} field{cropFields.length!==1?"s":""}</div>
          </div>
          <div style={{background:"#fff",border:"1px solid #ccdda0",borderRadius:8,padding:"12px 16px"}}>
            <div style={{fontSize:10,color:"#7a9260",textTransform:"uppercase",letterSpacing:0.8,marginBottom:4}}>Currently Recorded</div>
            <div style={{fontFamily:"'IBM Plex Mono',monospace",fontSize:18,fontWeight:700,color:"#c05010"}}>{currentTotal>0?Math.round(currentTotal).toLocaleString():"—"}</div>
            <div style={{fontSize:10,color:"#8a9a70"}}>{currentTotal>0&&totalAcres>0?`${(currentTotal/totalAcres).toFixed(1)} bu/ac`:`proj. ${totalAcres>0?(projTotal/totalAcres).toFixed(1):0} bu/ac`}</div>
          </div>
          <div style={{background:enteredBu>0?"#f4fce8":"#f8fbf5",border:`1px solid ${enteredBu>0?"#88c878":"#ccdda0"}`,borderRadius:8,padding:"12px 16px"}}>
            <div style={{fontSize:10,color:"#7a9260",textTransform:"uppercase",letterSpacing:0.8,marginBottom:4}}>New Total Entered</div>
            <div style={{display:"flex",alignItems:"center",gap:6}}>
              <input type="number" min="0" value={totalBu} onChange={e=>setTotalBu(e.target.value)} placeholder={Math.round(currentTotal||projTotal)||"0"}
                style={{width:"100%",background:"#fff",border:"1px solid #b8d09a",borderRadius:4,padding:"5px 8px",fontSize:14,fontFamily:"'IBM Plex Mono',monospace",color:"#1a3010",outline:"none"}}/>
              <span style={{fontSize:11,color:"#7a9260"}}>bu</span>
            </div>
            <div style={{fontSize:10,color:"#8a9a70",marginTop:4}}>{enteredBu>0&&totalAcres>0?`${perAcre.toFixed(1)} bu/ac`:""}</div>
          </div>
        </div>

        <table style={{width:"100%",borderCollapse:"collapse",fontSize:12}}>
          <thead><tr style={{background:"#1e3a18",color:"#c8e8a0"}}>
            {["Field","Acres","Recorded Bu","Recorded Bu/Ac","Will Become (if applied)"].map(h=><th key={h} style={{padding:"5px 8px",textAlign:h==="Field"?"left":"right",fontSize:9,textTransform:"uppercase",letterSpacing:0.6}}>{h}</th>)}
          </tr></thead>
          <tbody>
            {cropFields.map((f,i)=>{
              const rec=parseFloat(fieldHistory?.[f.common]?.[activeYear]?.bushels)||0;
              const willBe=enteredBu>0?Math.round(perAcre*f.acres*100)/100:null;
              return (
                <tr key={f.id} style={{background:i%2===0?"#f8fbf5":"#fff",borderBottom:"1px solid #eef4e8"}}>
                  <td style={{padding:"5px 8px",fontWeight:600,color:"#1a3010"}}>{f.common}</td>
                  <td style={{padding:"5px 8px",textAlign:"right",fontFamily:"'IBM Plex Mono',monospace"}}>{f.acres.toFixed(1)}</td>
                  <td style={{padding:"5px 8px",textAlign:"right",fontFamily:"'IBM Plex Mono',monospace",color:rec>0?"#2a5a18":"#b0c0a0"}}>{rec>0?Math.round(rec).toLocaleString():"—"}</td>
                  <td style={{padding:"5px 8px",textAlign:"right",fontFamily:"'IBM Plex Mono',monospace",color:"#7a9260"}}>{rec>0&&f.acres>0?(rec/f.acres).toFixed(1):"—"}</td>
                  <td style={{padding:"5px 8px",textAlign:"right",fontFamily:"'IBM Plex Mono',monospace",fontWeight:600,color:willBe!=null?"#2a7010":"#c0c8b0"}}>{willBe!=null?Math.round(willBe).toLocaleString():"—"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <div style={{fontSize:10,color:"#8a9a70",marginTop:10,fontStyle:"italic"}}>
          Clicking "Apply" overwrites each {activeCrop} field's recorded bushels for {activeYear} with its acre-weighted share of the total entered above. Individual fields can still be corrected one at a time from their own Summary tab.
        </div>
      </>)}
    </div>
  );
}
