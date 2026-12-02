import { useState } from "react";
import { FIREBASE_URL } from "../../../../core/config.js";
import { ALL_CROPS, CROP_TYPICAL } from "../../constants.js";
import { apBase } from "../../utils.js";
import { ps } from "../../planState.js";

// ── Crop Prices Editor ────────────────────────────────────────────────────────
export function CropPricesModal({ tenantId, token, farmId, tenantCrops, cropPrices, onSave, onClose }) {
  // Built-in typical prices are Flat Acre's numbers: only their farms (and the
  // standalone app) get them pre-filled. Every other farm starts blank.
  const builtIn = ps.flatAcreData || !tenantId;
  const typical = (c) => (builtIn && CROP_TYPICAL[c]) || {};
  const crops = tenantCrops.length > 0 ? tenantCrops : (builtIn ? ALL_CROPS.filter(c => CROP_TYPICAL[c]) : ALL_CROPS);
  const [prices, setPrices] = useState(() => {
    const init = {};
    crops.forEach(c => {
      const t = typical(c);
      const saved = cropPrices[c] || {};
      init[c] = {
        priceGuar: saved.priceGuar ?? t.priceGuar ?? 0,
        projPrice: saved.projPrice ?? t.projPrice ?? 0,
        // 75% matches the flat assumption getCropProfitability used before this
        // was editable — same default, just now overridable per crop instead of
        // hardcoded, so it can match your actual elected coverage level.
        coverageLevel: saved.coverageLevel ?? 75,
      };
    });
    return init;
  });
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");

  const upd = (crop, key, val) => { const n=parseFloat(val); setPrices(p => ({...p, [crop]: {...p[crop], [key]: isFinite(n)?n:0}})); };

  const copyDefaults = () => {
    const init = {};
    crops.forEach(c => {
      const t = typical(c);
      init[c] = { priceGuar: t.priceGuar || 0, projPrice: t.projPrice || 0, coverageLevel: 75 };
    });
    setPrices(init);
  };

  const save = async () => {
    setSaving(true); setErr("");
    try {
      // Sanitize values and store as array (crop names as values, not keys — avoids Firebase key restrictions)
      const asArray = Object.entries(prices).map(([crop, vals]) => {
        const pg = parseFloat(vals.priceGuar);
        const pp = parseFloat(vals.projPrice);
        const cl = parseFloat(vals.coverageLevel);
        return { crop, priceGuar: isFinite(pg)?pg:0, projPrice: isFinite(pp)?pp:0, coverageLevel: (isFinite(cl)&&cl>0)?cl:75 };
      });
      const res = await fetch(
        `${FIREBASE_URL}/${apBase(tenantId,farmId)}/cropPrices.json?auth=${token}`,
        { method:"PUT", headers:{"Content-Type":"application/json"}, body:JSON.stringify(asArray) }
      );
      if (!res.ok) {
        const errBody = await res.text().catch(()=>"");
        throw new Error(`Save failed: ${res.status} — ${errBody.slice(0,120)}`);
      }
      // Convert back to {crop: {priceGuar, projPrice, coverageLevel}} for local state
      const clean = {};
      asArray.forEach(({crop,priceGuar,projPrice,coverageLevel}) => { clean[crop]={priceGuar,projPrice,coverageLevel}; });
      onSave(clean);
      onClose();
    } catch(e) { setErr(e.message); }
    finally { setSaving(false); }
  };

  const inp = (val, onChange) => (
    <input type="number" step="0.01" value={val||""} onChange={e=>onChange(e.target.value)}
      style={{width:"100%",border:"1px solid #2a4030",borderRadius:4,padding:"4px 7px",
        fontSize:12,color:"#1a3010",fontFamily:"'IBM Plex Mono',monospace",outline:"none",
        background:"#fff",textAlign:"right"}}/>
  );

  return (
    <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.5)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:4000}}>
      <div style={{background:"#fff",borderRadius:12,padding:28,width:680,maxHeight:"88vh",overflowY:"auto",
        boxShadow:"0 20px 60px rgba(0,0,0,0.3)",border:"1px solid #ccdda0",fontFamily:"'Barlow',sans-serif"}}>

        <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:18}}>
          <div>
            <div style={{fontFamily:"'Playfair Display',serif",fontSize:20,color:"#1a3010"}}>💲 Crop Prices</div>
            <div style={{fontSize:12,color:"#7a9260",marginTop:3}}>
              Set your crop insurance price elections, projected sell prices, and coverage level for budget calculations.
              These override the built-in defaults for your account.
            </div>
          </div>
          <div style={{display:"flex",gap:8}}>
            {builtIn && <button onClick={copyDefaults} style={{background:"#f0f4e8",border:"1px solid #8ab870",borderRadius:5,
              padding:"5px 12px",fontSize:11,cursor:"pointer",color:"#3a6020",fontFamily:"inherit",whiteSpace:"nowrap"}}>
              Copy AgriLogix Defaults
            </button>}
            <button onClick={onClose} style={{background:"none",border:"1px solid #ccdda0",borderRadius:6,
              padding:"4px 12px",cursor:"pointer",color:"#7a9260",fontSize:13}}>✕</button>
          </div>
        </div>

        {err && <div style={{background:"#fff0f0",border:"1px solid #e08080",borderRadius:5,
          padding:"6px 10px",fontSize:12,color:"#c02020",marginBottom:12}}>{err}</div>}

        <table style={{width:"100%",borderCollapse:"collapse",fontSize:12,marginBottom:16}}>
          <thead>
            <tr style={{background:"#1e3a18",color:"#c8e8a0"}}>
              <th style={{padding:"7px 10px",textAlign:"left",fontSize:10,letterSpacing:0.5}}>Crop</th>
              <th style={{padding:"7px 10px",textAlign:"center",fontSize:10,letterSpacing:0.5,width:160}}>
                Insurance Price Election<br/>
                <span style={{fontSize:9,opacity:0.7,fontWeight:400}}>($/bu — RMA sets each spring)</span>
              </th>
              <th style={{padding:"7px 10px",textAlign:"center",fontSize:10,letterSpacing:0.5,width:160}}>
                Projected Sell Price<br/>
                <span style={{fontSize:9,opacity:0.7,fontWeight:400}}>($/bu — your market estimate)</span>
              </th>
              <th style={{padding:"7px 10px",textAlign:"center",fontSize:10,letterSpacing:0.5,width:120}}>
                Coverage Level<br/>
                <span style={{fontSize:9,opacity:0.7,fontWeight:400}}>(% — your policy election)</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {crops.filter(c => !builtIn || CROP_TYPICAL[c]).map((crop,i) => (
              <tr key={crop} style={{background:i%2===0?"#f6f9f0":"#fff",borderBottom:"1px solid #e0eccc"}}>
                <td style={{padding:"5px 10px",fontWeight:600,color:"#1a4010"}}>{crop}</td>
                <td style={{padding:"4px 8px"}}>
                  {inp(prices[crop]?.priceGuar, v=>upd(crop,"priceGuar",v))}
                </td>
                <td style={{padding:"4px 8px"}}>
                  {inp(prices[crop]?.projPrice, v=>upd(crop,"projPrice",v))}
                </td>
                <td style={{padding:"4px 8px"}}>
                  {inp(prices[crop]?.coverageLevel, v=>upd(crop,"coverageLevel",v))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div style={{fontSize:11,color:"#9aaa80",marginBottom:16}}>
          💡 Insurance Price Election is published by RMA each spring — check with your agent for current values.
          Projected Sell Price is your own estimate for planning purposes.
          Coverage Level is your elected APH percentage (typically 50–85%) — it sets the insurance-guarantee bushels used in Crop Suggestions and the rotation planner. Defaults to 75% until set.
        </div>

        <div style={{display:"flex",gap:8,justifyContent:"flex-end",borderTop:"1px solid #e0eccc",paddingTop:16}}>
          <button onClick={onClose} style={{background:"#f8fbf5",border:"1px solid #ccdda0",borderRadius:6,
            padding:"7px 18px",fontSize:13,cursor:"pointer",color:"#7a9260",fontFamily:"inherit"}}>Cancel</button>
          <button onClick={save} disabled={saving} style={{background:saving?"#8ab870":"#2a7a18",border:"none",
            borderRadius:6,padding:"7px 22px",fontSize:13,color:"#fff",fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>
            {saving?"Saving…":"Save Prices"}
          </button>
        </div>
      </div>
    </div>
  );
}
