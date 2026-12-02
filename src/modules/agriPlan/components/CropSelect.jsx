import { useState, useEffect, useRef } from "react";
import { ALL_CROPS } from "../constants.js";
import { GLOBALLY_INELIGIBLE } from "../farmData/flatAcre.js";
import { ps } from "../planState.js";
import { getPlantbackWarnings, getRotationRules } from "../rotation.js";

export function CropSelect({value,onChange,eligibleCrops,fieldRestrictions,fieldCommon,hist,targetYear}){
  const[open,setOpen]=useState(false);const ref=useRef();
  useEffect(()=>{const h=e=>{if(ref.current&&!ref.current.contains(e.target))setOpen(false)};document.addEventListener("mousedown",h);return()=>document.removeEventListener("mousedown",h);},[]);
  const _ec=Array.isArray(eligibleCrops)?eligibleCrops:eligibleCrops&&typeof eligibleCrops==="object"?Object.values(eligibleCrops):[];
  const isRegionBlocked=c=>(ps.globallyIneligible||GLOBALLY_INELIGIBLE).has(c);
  const noHistory=c=>!(_ec.length>0?_ec:(ps.tenantCrops||ALL_CROPS)).includes(c);
  // Chemical plantback + rotation/insurance-rule warnings, plus "no recorded
  // history for this crop on this field" — none of these block selection.
  // Eligibility is now computed automatically from history (see
  // computeEligibleCrops) with no manual per-field override left to fall
  // back on if the computed rule gets it wrong for a given year, so the
  // worst a mismatch does is show a warning, never lock the crop out.
  // Region/policy exclusions (GLOBALLY_INELIGIBLE) are the one thing still
  // treated as a hard stop.
  const warningsFor = c => {
    const pb = getPlantbackWarnings(fieldRestrictions, fieldCommon, c);
    const checker = hist && targetYear ? getRotationRules()[c] : null;
    const rot = checker ? checker(hist, targetYear) : [];
    const noHist = (noHistory(c) && !isRegionBlocked(c)) ? ["No recorded history for this crop on this field"] : [];
    return { pb, rot, noHist };
  };
  const valueWarnings = warningsFor(value);
  const hasValueWarning = valueWarnings.pb.length>0 || valueWarnings.rot.length>0 || valueWarnings.noHist.length>0;
  return(<div ref={ref} style={{position:"relative",display:"inline-block"}}>
    <button onClick={()=>setOpen(!open)} style={{background:"#ffffff",border:`1px solid ${hasValueWarning?"#c07010":"#2a4030"}`,borderRadius:5,padding:"7px 12px",color:"#1a3010",cursor:"pointer",fontSize:13,fontFamily:"'Barlow',sans-serif",display:"flex",alignItems:"center",gap:8,minWidth:185}}>
      <span style={{width:8,height:8,borderRadius:"50%",background:isRegionBlocked(value)?"#c02020":hasValueWarning?"#c07010":"#3a9020",flexShrink:0}}/>
      <span style={{flex:1,textAlign:"left"}}>{value}</span>
      {hasValueWarning&&<span title="This crop has chemical plantback, rotation/insurance, or history warnings — see below" style={{fontSize:13}}>⚠️</span>}
      <span style={{fontSize:10,opacity:0.5}}>▾</span>
    </button>
    {open&&(<div style={{position:"absolute",top:"100%",left:0,zIndex:200,background:"#f8fbf5",border:"1px solid #2a4030",borderRadius:5,width:280,maxHeight:320,overflowY:"auto",boxShadow:"0 8px 32px rgba(0,0,0,.7)",marginTop:2}}>
      <div style={{padding:"6px 10px 2px",fontSize:9,color:"#4a8a30",textTransform:"uppercase",letterSpacing:1}}>✓ In your history</div>
      {(ps.tenantCrops||ALL_CROPS).filter(c=>!isRegionBlocked(c)&&!noHistory(c)).map(c=>{
        const w=warningsFor(c); const warn=w.pb.length>0||w.rot.length>0;
        const title=warn?[...w.pb.map(x=>`⚗️ ${x.chemName} — ${x.daysRemaining}d plantback remaining`),...w.rot.map(x=>`🛡 ${x}`)].join("\n"):"";
        return(<div key={c} onClick={()=>{onChange(c);setOpen(false);}} title={title} style={{padding:"7px 12px",fontSize:12,cursor:"pointer",display:"flex",alignItems:"center",gap:8,color:c===value?"#1a6010":"#1a4010",background:c===value?"#d4ecc0":"transparent"}} onMouseEnter={e=>e.currentTarget.style.background="#d4ecc0"} onMouseLeave={e=>e.currentTarget.style.background=c===value?"#d4ecc0":"transparent"}>
          <span style={{width:6,height:6,borderRadius:"50%",background:warn?"#c07010":"#3a9020",flexShrink:0}}/>
          {c}
          {warn&&<span style={{fontSize:11}}>⚠️</span>}
          {c===value&&<span style={{marginLeft:"auto",fontSize:10,color:"#3a8020"}}>✓</span>}
        </div>);
      })}
      {(ps.tenantCrops||ALL_CROPS).some(c=>!isRegionBlocked(c)&&noHistory(c))&&(<>
      <div style={{padding:"8px 10px 2px",fontSize:9,color:"#a07030",textTransform:"uppercase",letterSpacing:1,borderTop:"1px solid #2a2010",marginTop:4}}>⚠ No history yet — still selectable</div>
      {(ps.tenantCrops||ALL_CROPS).filter(c=>!isRegionBlocked(c)&&noHistory(c)).map(c=>(
        <div key={c} onClick={()=>{onChange(c);setOpen(false);}} title="Not yet grown/recorded on this field — selectable, just flagged" style={{padding:"7px 12px",fontSize:12,cursor:"pointer",display:"flex",alignItems:"center",gap:8,color:c===value?"#8a5010":"#a07030",background:c===value?"#f4e4c0":"transparent"}} onMouseEnter={e=>e.currentTarget.style.background="#f4e4c0"} onMouseLeave={e=>e.currentTarget.style.background=c===value?"#f4e4c0":"transparent"}>
          <span style={{width:6,height:6,borderRadius:"50%",background:"#c07010",flexShrink:0}}/>
          {c}<span style={{fontSize:11}}>⚠️</span>
          {c===value&&<span style={{marginLeft:"auto",fontSize:10,color:"#8a5010"}}>✓</span>}
        </div>
      ))}
      </>)}
      {(ps.globallyIneligible||GLOBALLY_INELIGIBLE).size>0&&(<>
      <div style={{padding:"8px 10px 2px",fontSize:9,color:"#904040",textTransform:"uppercase",letterSpacing:1,borderTop:"1px solid #2a2010",marginTop:4}}>✗ Not eligible (Region/Policy)</div>
      {(ps.tenantCrops||ALL_CROPS).filter(isRegionBlocked).map(c=>(<div key={c} style={{padding:"7px 12px",fontSize:12,display:"flex",alignItems:"center",gap:8,color:"#7a3030",cursor:"not-allowed",opacity:0.7}} title="Region ineligible"><span style={{width:6,height:6,borderRadius:"50%",background:"#c02020",flexShrink:0}}/>{c}<span style={{marginLeft:"auto",fontSize:9,color:"#904040"}}>Region</span></div>))}
      </>)}
    </div>)}
  </div>);
}
