import { useState } from "react";
import { cropColor, f$, f2 } from "../../utils.js";

// ── Revenue Input Modal ────────────────────────────────────────────────────────
export function RevenueInputModal({ field, year, crop, existingData, onSave, onClose }) {
  const [revenue, setRevenue] = useState(existingData?.revenue ?? '');
  const [totalExpenses, setTotalExpenses] = useState(existingData?.totalExpenses ?? '');
  const [bushelYield, setBushelYield] = useState(existingData?.bushelYield ?? '');
  const [soldPrice, setSoldPrice] = useState(existingData?.soldPrice ?? '');

  const acres = field.acres;
  const buYield = parseFloat(bushelYield) || 0;
  const price = parseFloat(soldPrice) || 0;
  // Auto-calculate revenue from bu/ac x acres x price; override with manual entry
  const calcedRevenue = buYield > 0 && price > 0 ? buYield * acres * price : 0;
  const revManual = parseFloat(revenue) || 0;
  const rev = revenue !== '' ? revManual : calcedRevenue;
  const autoCalc = calcedRevenue > 0 && revenue === '';
  const exp = parseFloat(totalExpenses) || 0;
  const net = rev - exp;
  const expPerAc = acres > 0 ? exp / acres : 0;

  const inp = (label, val, setter, prefix, readOnly, hint) => (
    <label style={{display:"flex",flexDirection:"column",gap:4}}>
      <span style={{fontSize:10,color:"#527a38",textTransform:"uppercase",letterSpacing:0.8,display:"flex",justifyContent:"space-between"}}>
        <span>{label}</span>
        {hint&&<span style={{color:"#8a9a70",fontSize:9,fontStyle:"italic",textTransform:"none"}}>{hint}</span>}
      </span>
      <div style={{display:"flex",alignItems:"center",gap:6}}>
        {prefix&&<span style={{color:"#527a38",fontSize:13}}>{prefix}</span>}
        <input type="number" value={readOnly ? f2(rev) : val} onChange={e=>!readOnly&&setter(e.target.value)} step="0.01"
          readOnly={readOnly}
          style={{background:readOnly?"#eef8e8":"#f4f8ee",border:"1px solid "+(readOnly?"#88c878":"#b8d09a"),borderRadius:5,padding:"8px 10px",fontSize:14,fontFamily:"'IBM Plex Mono',monospace",color:readOnly?"#2a6010":"#1a3010",width:"100%",outline:"none"}}/>
      </div>
    </label>
  );

  const handleSave = () => {
    onSave({ revenue: rev, totalExpenses: exp, bushelYield: buYield, soldPrice: price, crop: crop||'', acres });
  };

  return (
    <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.4)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:2000}}>
      <div style={{background:"#fff",borderRadius:12,padding:28,width:480,boxShadow:"0 20px 60px rgba(0,0,0,0.2)",border:"1px solid #ccdda0"}}>
        {/* Header */}
        <div style={{marginBottom:20}}>
          <div style={{fontFamily:"'Playfair Display',serif",fontSize:20,color:"#1a3010",marginBottom:4}}>
            Input Revenue Data
          </div>
          <div style={{display:"flex",alignItems:"center",gap:8,fontSize:12,color:"#7a9260"}}>
            <span style={{fontFamily:"'IBM Plex Mono',monospace",fontWeight:700,color:"#1a5010"}}>{year}</span>
            <span>·</span>
            <span style={{background:cropColor(crop||''),color:"#fff",padding:"1px 8px",borderRadius:3,fontSize:11,fontWeight:600}}>{crop||"Unknown crop"}</span>
            <span>·</span>
            <span>{field.common}</span>
            <span>·</span>
            <span>{acres.toFixed(0)} ac</span>
          </div>
        </div>

        {/* Step 1: yield + price → auto revenue */}
        <div style={{fontSize:10,color:"#527a38",textTransform:"uppercase",letterSpacing:0.8,marginBottom:6}}>Step 1 — Yield & Price</div>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,marginBottom:8}}>
          {inp("Bushels / Acre",bushelYield,setBushelYield,"")}
          {inp("Sold Price $/bu",soldPrice,setSoldPrice,"$")}
        </div>
        {/* Step 2: auto or manual revenue */}
        <div style={{fontSize:10,color:"#527a38",textTransform:"uppercase",letterSpacing:0.8,marginBottom:6,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
          <span>Step 2 — Revenue</span>
          {autoCalc&&<span style={{fontSize:9,color:"#2a7010",background:"#e8f8e0",padding:"1px 7px",borderRadius:3}}>✓ Auto-calculated from yield × price × {acres.toFixed(0)} ac</span>}
        </div>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,marginBottom:20}}>
          <div>
            {autoCalc
              ? (<label style={{display:"flex",flexDirection:"column",gap:4}}>
                  <span style={{fontSize:10,color:"#2a7010",textTransform:"uppercase",letterSpacing:0.8}}>Total Revenue $ (auto)</span>
                  <div style={{display:"flex",alignItems:"center",gap:6}}>
                    <span style={{color:"#2a7010",fontSize:13}}>$</span>
                    <div style={{background:"#eef8e8",border:"1px solid #88c878",borderRadius:5,padding:"8px 10px",fontSize:14,fontFamily:"'IBM Plex Mono',monospace",color:"#2a6010",flex:1,fontWeight:600}}>
                      {rev.toLocaleString("en-US",{maximumFractionDigits:0})}
                    </div>
                  </div>
                  <span style={{fontSize:10,color:"#7a9a70"}}>Override: <input type="number" value={revenue} onChange={e=>setRevenue(e.target.value)} placeholder="type to override" step="1" style={{background:"#f4f8ee",border:"1px solid #b8d09a",borderRadius:3,padding:"3px 7px",fontSize:11,fontFamily:"'IBM Plex Mono',monospace",color:"#1a3010",width:130,outline:"none"}}/></span>
                </label>)
              : inp("Total Revenue $",revenue,setRevenue,"$","","or enter manually")
            }
          </div>
          {inp("Total Expenses $",totalExpenses,setTotalExpenses,"$")}
        </div>

        {/* Live calc */}
        {(rev > 0 || exp > 0) && (
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:8,marginBottom:20,padding:"12px",background:"#f4f8ee",borderRadius:6,border:"1px solid #ccdda0"}}>
            <div style={{textAlign:"center"}}>
              <div style={{fontSize:9,color:"#7a9260",textTransform:"uppercase",letterSpacing:0.8,marginBottom:3}}>Revenue/Ac</div>
              <div style={{fontFamily:"'IBM Plex Mono',monospace",fontSize:14,color:"#1a6010",fontWeight:600}}>${f2(acres>0?rev/acres:0)}</div>
            </div>
            <div style={{textAlign:"center"}}>
              <div style={{fontSize:9,color:"#7a9260",textTransform:"uppercase",letterSpacing:0.8,marginBottom:3}}>Exp/Ac</div>
              <div style={{fontFamily:"'IBM Plex Mono',monospace",fontSize:14,color:"#c05010",fontWeight:600}}>${f2(expPerAc)}</div>
            </div>
            <div style={{textAlign:"center"}}>
              <div style={{fontSize:9,color:"#7a9260",textTransform:"uppercase",letterSpacing:0.8,marginBottom:3}}>Net Income</div>
              <div style={{fontFamily:"'IBM Plex Mono',monospace",fontSize:14,fontWeight:600,color:net>=0?"#1a6010":"#c02020"}}>{f$(net,true)}</div>
            </div>
          </div>
        )}

        <div style={{display:"flex",gap:10,justifyContent:"space-between",alignItems:"center"}}>
          {existingData && (
            <button onClick={()=>onSave(null)} style={{background:"#fff0f0",border:"1px solid #cc9090",borderRadius:5,padding:"8px 14px",fontSize:11,cursor:"pointer",color:"#c02020",fontFamily:"'Barlow',sans-serif"}}>
              Remove Data
            </button>
          )}
          <div style={{display:"flex",gap:10,marginLeft:"auto"}}>
            <button onClick={onClose} style={{background:"#fff",border:"1px solid #ccdda0",borderRadius:5,padding:"8px 18px",fontSize:12,cursor:"pointer",color:"#7a9260",fontFamily:"'Barlow',sans-serif"}}>Cancel</button>
            <button onClick={handleSave} style={{background:"#2a7a18",border:"none",borderRadius:5,padding:"8px 22px",fontSize:12,cursor:"pointer",color:"#fff",fontFamily:"'Barlow',sans-serif",fontWeight:600}}>
              Save
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
