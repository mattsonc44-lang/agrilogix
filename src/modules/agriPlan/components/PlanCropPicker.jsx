import { useState, useEffect, useRef } from "react";
import { getCropProfitability } from "../calc.js";
import { f$ } from "../utils.js";

// Crop dropdown for the rotation planner that shows each option's projected
// net $/ac right in the list (getCropProfitability, same engine the field's
// own History tab suggestion cards use) instead of a bare crop name — so you
// can compare options without opening each one individually. A native
// <select> can't style its <option> rows this way, hence the custom popover.
// `suggested`: the value is only a suggestion, not saved yet — drawn dashed.
export function PlanCropPicker({ value, onChange, cropOpts, acres, fieldCommon, warnFor, canViewCosts, suggested = false }) {
  const [open, setOpen] = useState(false);
  const ref = useRef();
  useEffect(() => {
    const h = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);
  return (
    <div ref={ref} style={{position:"relative",display:"inline-block"}}>
      <button onClick={()=>setOpen(o=>!o)} style={{background:suggested?"#fbfdf8":"#fff",border:suggested?"1px dashed #7aa060":"1px solid #2a4030",fontStyle:suggested?"italic":"normal",borderRadius:4,padding:"4px 8px",fontSize:12,fontFamily:"'Barlow',sans-serif",color:"#1a3010",cursor:"pointer",display:"flex",alignItems:"center",gap:6,width:150,textAlign:"left"}}>
        <span style={{flex:1,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{value||"— select —"}</span>
        <span style={{fontSize:9,opacity:0.5,flexShrink:0}}>▾</span>
      </button>
      {open&&(
        <div style={{position:"absolute",top:"100%",left:0,zIndex:200,background:"#fff",border:"1px solid #2a4030",borderRadius:5,width:270,maxHeight:320,overflowY:"auto",boxShadow:"0 8px 24px rgba(0,0,0,.35)",marginTop:2}}>
          {canViewCosts&&(
            <div style={{padding:"5px 10px 3px",fontSize:8,color:"#8a9a70",textTransform:"uppercase",letterSpacing:0.6,display:"flex",justifyContent:"flex-end",gap:10}}>
              <span style={{width:52,textAlign:"right"}}>Guar</span><span style={{width:52,textAlign:"right"}}>Proj</span>
            </div>
          )}
          {cropOpts.map(c=>{
            const prof = canViewCosts ? getCropProfitability(c, acres, fieldCommon) : null;
            const warn = warnFor(c);
            return (
              <div key={c} onClick={()=>{onChange(c);setOpen(false);}}
                style={{padding:"6px 10px",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"space-between",gap:8,background:c===value?"#e8f8e0":"transparent"}}
                onMouseEnter={e=>e.currentTarget.style.background="#f0f8e8"}
                onMouseLeave={e=>e.currentTarget.style.background=c===value?"#e8f8e0":"transparent"}>
                <span style={{fontSize:12,color:"#1a3010",display:"flex",alignItems:"center",gap:5,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>
                  {c}{warn&&<span style={{fontSize:11,flexShrink:0}} title={warn}>⚠️</span>}
                </span>
                {prof&&(
                  <span style={{display:"flex",gap:10,flexShrink:0}}>
                    <span style={{width:52,textAlign:"right",fontSize:10,fontFamily:"'IBM Plex Mono',monospace",color:prof.guarNet>=0?"#1a6010":"#c02020"}}>{f$(prof.guarNet,true)}</span>
                    <span style={{width:52,textAlign:"right",fontSize:10,fontFamily:"'IBM Plex Mono',monospace",color:prof.projNet>=0?"#1a6010":"#c02020"}}>{f$(prof.projNet,true)}</span>
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
