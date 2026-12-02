import { useState } from "react";

// ── New Year Modal ────────────────────────────────────────────────────────────
export function NewYearModal({existingYears,onConfirm,onClose}){
  const nextYr = String(Math.max(...existingYears.map(Number))+1);
  const [newYear,setNewYear]=useState(nextYr);
  const [copyFrom,setCopyFrom]=useState(existingYears[existingYears.length-1]);
  const [mode,setMode]=useState("copy"); // "copy" | "blank"

  const yearValid = /^20\d{2}$/.test(newYear) && !existingYears.includes(newYear);

  return(
    <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.45)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:1000}}>
      <div style={{background:"#fff",borderRadius:12,padding:32,width:460,boxShadow:"0 20px 60px rgba(0,0,0,0.25)",border:"1px solid #ccdda0"}}>
        <div style={{fontFamily:"'Playfair Display',serif",fontSize:22,color:"#1a3010",marginBottom:6}}>Start a New Year</div>
        <div style={{fontSize:12,color:"#7a9260",marginBottom:24}}>Create a new crop plan year. Your current year's data is saved and you can switch back any time.</div>

        <div style={{marginBottom:16}}>
          <label style={{fontSize:11,color:"#527a38",textTransform:"uppercase",letterSpacing:0.8,display:"block",marginBottom:6}}>New Plan Year</label>
          <input type="number" value={newYear} onChange={e=>setNewYear(e.target.value)} min="2020" max="2040"
            style={{background:"#f4f8ee",border:`2px solid ${yearValid?"#3a9020":"#cc9090"}`,borderRadius:6,padding:"10px 14px",fontSize:18,fontFamily:"'IBM Plex Mono',monospace",color:"#1a3010",width:"100%",outline:"none"}}/>
          {existingYears.includes(newYear)&&<div style={{fontSize:11,color:"#c02020",marginTop:4}}>Year {newYear} already exists — switch to it using the year selector in the header.</div>}
        </div>

        <div style={{marginBottom:20}}>
          <label style={{fontSize:11,color:"#527a38",textTransform:"uppercase",letterSpacing:0.8,display:"block",marginBottom:8}}>Starting Point</label>
          <div style={{display:"flex",flexDirection:"column",gap:8}}>
            <label style={{display:"flex",alignItems:"flex-start",gap:10,padding:"10px 12px",borderRadius:6,border:`2px solid ${mode==="copy"?"#3a9020":"#ccdda0"}`,cursor:"pointer",background:mode==="copy"?"#f0fce8":"#fff"}}>
              <input type="radio" checked={mode==="copy"} onChange={()=>setMode("copy")} style={{marginTop:2,accentColor:"#3a9020"}}/>
              <div>
                <div style={{fontSize:12,fontWeight:600,color:"#1a3010"}}>Copy fields from a previous year</div>
                <div style={{fontSize:11,color:"#7a9260",marginTop:2}}>Copies all field structure, acres, and eligibility. Income and expenses reset to crop defaults — you'll update them when you get new projections.</div>
                {mode==="copy"&&(
                  <div style={{marginTop:8,display:"flex",alignItems:"center",gap:8}}>
                    <span style={{fontSize:11,color:"#527a38"}}>Copy from:</span>
                    <select value={copyFrom} onChange={e=>setCopyFrom(e.target.value)}
                      style={{background:"#fff",border:"1px solid #b8d09a",borderRadius:4,padding:"3px 8px",fontSize:12,color:"#1a3010"}}>
                      {existingYears.map(y=><option key={y} value={y}>{y}</option>)}
                    </select>
                  </div>
                )}
              </div>
            </label>
            <label style={{display:"flex",alignItems:"flex-start",gap:10,padding:"10px 12px",borderRadius:6,border:`2px solid ${mode==="blank"?"#3a9020":"#ccdda0"}`,cursor:"pointer",background:mode==="blank"?"#f0fce8":"#fff"}}>
              <input type="radio" checked={mode==="blank"} onChange={()=>setMode("blank")} style={{marginTop:2,accentColor:"#3a9020"}}/>
              <div>
                <div style={{fontSize:12,fontWeight:600,color:"#1a3010"}}>Start completely blank</div>
                <div style={{fontSize:11,color:"#7a9260",marginTop:2}}>Empty field list — add fields manually or import data later.</div>
              </div>
            </label>
          </div>
        </div>

        <div style={{display:"flex",gap:10,justifyContent:"flex-end"}}>
          <button onClick={onClose} style={{background:"#fff",border:"1px solid #ccdda0",borderRadius:6,padding:"9px 20px",fontSize:12,cursor:"pointer",color:"#7a9260",fontFamily:"'Barlow',sans-serif"}}>Cancel</button>
          <button onClick={()=>yearValid&&onConfirm(newYear,mode,copyFrom)}
            disabled={!yearValid}
            style={{background:yearValid?"#2a7a18":"#ccc",border:"none",borderRadius:6,padding:"9px 24px",fontSize:12,cursor:yearValid?"pointer":"not-allowed",color:"#fff",fontFamily:"'Barlow',sans-serif",fontWeight:600}}>
            Create {newYear} Plan →
          </button>
        </div>
      </div>
    </div>
  );
}
