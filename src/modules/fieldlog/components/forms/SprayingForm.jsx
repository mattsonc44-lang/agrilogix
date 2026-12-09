import { useState } from "react";
import { calcTankMixTotals } from "../../../../core/fieldlog.js";
import { CHEMICALS } from "../../constants.js";
import { S, T, mkBtn } from "../../theme.js";
import { genId } from "../../utils.js";

// ── Spraying Form ─────────────────────────────────────────────────────
export function SprayingForm({v,set,products={},onAddChemical,acres,token=""}){
const mix=v.tankMix||[];
const add=()=>set({...v,tankMix:[...mix,{id:genId(),chemical:"",oz:"",unit:"oz/ac"}]});
const upd=(id,f,val)=>set({...v,tankMix:mix.map(c=>c.id===id?{...c,[f]:val}:c)});
const del=(id)=>set({...v,tankMix:mix.filter(c=>c.id!==id)});
const [savePrompt, setSavePrompt] = useState({});
// Per-chemical unit display: unambiguous liquid units (fl oz/pt/qt/L/mL)
// default to gallons since that's what most growers think in. Plain "oz" is
// ambiguous in this app's chemical DB — could be fluid ounces of a liquid
// (Roundup, 2,4-D) or dry-weight ounces of a WDG product (Ally XP, Glean) —
// so it defaults to its native unit instead of guessing. Either way, each
// line has its own toggle so a grower can switch it either direction.
const [unitOverride, setUnitOverride] = useState({}); // { [itemId]: "gal" | "native" }
const showingGal = (it) => {
const ov = unitOverride[it.id];
if (ov) return ov === "gal";
return it.totalGal != null && !it.totalGalAmbiguous;
};
const toggleUnit = (it) => setUnitOverride(u => ({ ...u, [it.id]: showingGal(it) ? "native" : "gal" }));
const handleAddToProducts = (c) => {
if(onAddChemical) onAddChemical({ name:c.chemicalName, type:"", defaultRate:c.oz||"", unit:c.unit||"L/ac" });
setSavePrompt(p=>({...p,[c.id]:"dismissed"}));
};
return(
<div>
<div style={S.g2}>
<div style={S.row}><label style={S.label}>Water Volume (gal / ac)</label><input style={S.input} type="number" step="0.5" placeholder="e.g. 10" value={v.waterVol||""} onChange={e=>set({...v,waterVol:e.target.value})}/></div>
<div style={S.row}><label style={S.label}>Sprayer / Equipment</label><input style={S.input} type="text" placeholder="e.g. Case 4430" value={v.equipment||""} onChange={e=>set({...v,equipment:e.target.value})}/></div>
</div>
<div style={S.g2}>
<div style={S.row}><label style={S.label}>Tank Size (gal)</label><input style={S.input} type="number" step="10" placeholder="e.g. 1000" value={v.tankSize||""} onChange={e=>set({...v,tankSize:e.target.value})}/></div>
<div style={{...S.row,display:"flex",alignItems:"flex-end"}}><div style={{fontSize:"11px",color:T.muted,paddingBottom:"9px"}}>Fill this in to see how much of each product goes in one tank load, instead of a whole-field total.</div></div>
</div>
<div style={{display:"flex",alignItems:"center",gap:"8px",marginBottom:v.spotSpray?"8px":"14px"}}>
<input type="checkbox" id="spotSprayChk" checked={!!v.spotSpray} onChange={e=>set({...v,spotSpray:e.target.checked})} style={{width:"22px",height:"22px"}}/>
<label htmlFor="spotSprayChk" style={{fontSize:"13px",cursor:"pointer"}}>🎯 Spot-spray system (WeedIt, GreenSeeker, See &amp; Spray, etc.)</label>
</div>
{v.spotSpray && (
<div style={{...S.row,marginBottom:"14px"}}>
<label style={S.label}>Actual Gallons Applied (from system readout)</label>
<input style={S.input} type="number" step="0.5" placeholder="e.g. 145" value={v.actualGal||""} onChange={e=>set({...v,actualGal:e.target.value})}/>
<div style={{fontSize:"11px",color:T.muted,marginTop:"2px"}}>These systems only spray where they sense green, so total volume is usually well under a full-field rate. Enter the actual number off your system's display rather than estimating.</div>
</div>
)}
<div style={{background:"#EEF3FA",border:`1px solid #A8C0DC`,borderRadius:"8px",padding:"14px",marginBottom:"14px"}}>
<div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:"12px"}}>
<p style={{margin:0,fontSize:"11px",color:"#2A5080",textTransform:"uppercase",letterSpacing:"0.9px",fontWeight:700}}>💧 Tank Mix</p>
<div style={{display:"flex",gap:"6px",alignItems:"center"}}>
{(products.tankMixPresets||[]).length>0&&(
<select style={{...S.input,marginBottom:0,fontSize:"14px",color:"#7A3090",borderColor:"#C0A0D8",background:"#F8F0FF",maxWidth:"180px"}}
value=""
onChange={e=>{
const preset=(products.tankMixPresets||[]).find(p=>p.id===e.target.value);
if(!preset) return;
set({...v,
waterVol: preset.waterVol||v.waterVol||"",
purpose: preset.purpose||v.purpose||"",
tankMix: preset.chemicals.map(c=>({...c,id:genId()}))
});
}}>
<option value="">🧪 Apply preset…</option>
{(products.tankMixPresets||[]).map(p=>(
<option key={p.id} value={p.id}>{p.name}</option>
))}
</select>
)}
<button style={{...mkBtn("ghost"),padding:"8px 14px",fontSize:"13px",borderColor:"#1E5078",color:"#1E5078"}} onClick={add}>+ Add Chemical</button>
</div>
</div>
{mix.length===0&&<div style={{textAlign:"center",padding:"18px",color:T.faint,fontSize:"13px",border:`1px dashed ${T.border}`,borderRadius:"6px"}}>Click "+ Add Chemical" to build your tank mix</div>}
{mix.map((c,i)=>(
<div key={c.id} style={{background:"#F4F6FB",border:`1px solid #C0CCE0`,borderRadius:"8px",padding:"12px",marginBottom:"8px"}}>
<div style={{display:"flex",gap:"8px",alignItems:"flex-end",flexWrap:"wrap"}}>
<div style={{flex:"3 1 160px"}}>
<label style={S.label}>Chemical #{i+1}</label>
<select style={S.input} value={c.chemical} onChange={e=>{
const name=e.target.value;
const saved=(products.chemicals||[]).find(p=>p.name===name);
// Single set call to avoid stale closure overwriting chemical with ""
set({...v, tankMix:mix.map(x=>x.id===c.id
?{...x, chemical:name, ...(saved?{oz:saved.defaultRate||"",unit:saved.unit||"L/ac"}:{})}
: x)});
}}>
<option value="">Select chemical…</option>
{(products.chemicals||[]).length>0&&<optgroup label="── My Products ──">{(products.chemicals||[]).map(ch=><option key={ch.id} value={ch.name}>{ch.name}{ch.type?` (${ch.type})`:""}</option>)}</optgroup>}
<optgroup label="── Common Chemicals ──">{CHEMICALS.map(ch=><option key={ch}>{ch}</option>)}</optgroup>
</select>
{c.chemical==="Other"&&(
<div>
<div style={{display:"flex",gap:"5px",marginTop:"6px",alignItems:"center"}}>
<input
style={{...S.input,marginBottom:0,flex:1}}
type="text"
placeholder="Chemical name (type to look up label)"
value={c.chemicalName||""}
onChange={e=>{
upd(c.id,"chemicalName",e.target.value);
// Reset prompt if user changes name
if(savePrompt[c.id]==="dismissed") setSavePrompt(p=>({...p,[c.id]:undefined}));
}}
/>
</div>{/* end flex row */}
{/* Lookup + Save-to-Products prompt */}
{(c.chemicalName||"").trim().length>1 && !savePrompt[c.id] && (
<div style={{marginTop:"5px",padding:"7px 10px",background:"#EEF6EE",border:"1px solid #A8CCA8",borderRadius:"5px",display:"flex",alignItems:"center",gap:"6px",flexWrap:"wrap"}}>
<span style={{fontSize:"12px",color:"#2A5A28",flex:1}}>Add <strong>{c.chemicalName}</strong> to Products?</span>
<button onClick={async()=>{
setSavePrompt(p=>({...p,[c.id]:"loading"}));
try {
const res = await fetch("/.netlify/functions/label-lookup",{method:"POST",headers:{"Content-Type":"application/json","Authorization":`Bearer ${token}`},body:JSON.stringify({chemicalName:c.chemicalName.trim()})});
const data = await res.json();
// label-lookup returns {found, productName, type, registeredCrops, plantback:{Crop:days}, applicationRate:"0.5 L/ac", notes}
// — different field names/shapes than what this app stores (name/type/defaultRate/unit/labeledCrops/plantback:[{crop,days}]).
const rateMatch = String(data.applicationRate||"").match(/([\d.]+)\s*(?:-\s*[\d.]+\s*)?(fl\s*oz|oz|ml|L|lbs?|pt|qt)\s*\/?\s*(?:100\s*)?(?:ac|acre)?/i);
const unitMap = {"fl oz":"fl oz/ac","oz":"oz/ac","ml":"ml/ac","l":"L/ac","lb":"lbs/ac","lbs":"lbs/ac","pt":"pt/ac","qt":"qt/ac"};
const parsedRate = rateMatch ? rateMatch[1] : "";
const parsedUnit = rateMatch ? (unitMap[rateMatch[2].toLowerCase().replace(/\s+/g," ")]||"") : "";
const plantbackArr = data.plantback && typeof data.plantback==="object" && !Array.isArray(data.plantback)
? Object.entries(data.plantback).map(([crop,days])=>({crop,days}))
: (Array.isArray(data.plantback) ? data.plantback : []);
const entry = {
name:c.chemicalName,
type: data.type ? data.type.charAt(0).toUpperCase()+data.type.slice(1) : "",
defaultRate: parsedRate || c.oz || "",
unit: parsedUnit || c.unit || "L/ac",
labeledCrops: data.registeredCrops || [],
plantback: plantbackArr,
};
if(onAddChemical) onAddChemical(entry);
} catch(e) { if(onAddChemical) onAddChemical({name:c.chemicalName,type:"",defaultRate:c.oz||"",unit:c.unit||"L/ac",labeledCrops:[],plantback:[]}); }
setSavePrompt(p=>({...p,[c.id]:"dismissed"}));
}} style={{background:"#2A6A28",color:"#fff",border:"none",borderRadius:"4px",padding:"7px 12px",fontSize:"13px",cursor:"pointer",fontWeight:700,fontFamily:"inherit"}}>
{savePrompt[c.id]==="loading"?"⏳ Looking up…":"🔍 Yes + Look up label"}
</button>
<button onClick={()=>{ if(onAddChemical) onAddChemical({name:c.chemicalName,type:"",defaultRate:c.oz||"",unit:c.unit||"L/ac",labeledCrops:[],plantback:[]}); setSavePrompt(p=>({...p,[c.id]:"dismissed"})); }} style={{background:"none",border:"1px solid #A8CCA8",borderRadius:"4px",padding:"7px 12px",fontSize:"13px",cursor:"pointer",color:"#5A7A58",fontFamily:"inherit"}}>Yes (no lookup)</button>
<button onClick={()=>setSavePrompt(p=>({...p,[c.id]:"dismissed"}))} style={{background:"none",border:"none",padding:"7px 12px",fontSize:"13px",cursor:"pointer",color:"#888",fontFamily:"inherit"}}>Skip</button>
</div>
)}
{savePrompt[c.id]==="dismissed" && (c.chemicalName||"").trim().length>1 && (
<div style={{marginTop:"4px",fontSize:"11px",color:"#5A7A58",paddingLeft:"2px"}}>✓ Saved to Products</div>
)}
</div>
)}
</div>
<div style={{flex:"1 1 70px"}}><label style={S.label}>Rate</label><input style={S.input} type="number" step="0.1" placeholder="16" value={c.oz} onChange={e=>upd(c.id,"oz",e.target.value)}/></div>
<div style={{flex:"1 1 80px"}}><label style={S.label}>Unit</label>
<select style={S.input} value={c.unit} onChange={e=>upd(c.id,"unit",e.target.value)}>
{["oz/ac","fl oz/ac","ml/ac","L/ac","lbs/ac","pt/ac","qt/ac","qt/100 gal","g/ac"].map(u=><option key={u}>{u}</option>)}
</select>
</div>
<button style={{...mkBtn("ghost"),padding:"9px 12px",color:T.danger,border:"none",background:"transparent",fontSize:"18px"}} onClick={()=>del(c.id)}>✕</button>
</div>
</div>
))}
{mix.length>0 && (()=>{
const ac = parseFloat(acres)||0;
const galAc = parseFloat(v.waterVol)||0;
const tankSize = parseFloat(v.tankSize)||0;
const spotSpray = !!v.spotSpray;
if(spotSpray && !(parseFloat(v.actualGal)>0)) {
return (
<div style={{marginTop:"10px",paddingTop:"10px",borderTop:"1px solid #C0D0E8",fontSize:"12px",color:T.muted}}>
🎯 Enter actual gallons applied above to calculate product totals for this spot-sprayed pass.
</div>
);
}
// Three mutually-exclusive modes for the override passed to calcTankMixTotals:
//  - spotspray: job's done, actual gallons off the system readout is the
//    real total for the whole pass (retrospective).
//  - tank: nothing's happened yet — tank size tells us how much product
//    goes in THIS tank load, not a whole-field total (prospective mixing).
//  - field (fallback, no tank size entered): the original whole-field
//    acres*rate estimate, unchanged from before tank sizing existed.
let mode, override;
if(spotSpray) { mode="spotspray"; override=v.actualGal; }
else if(tankSize>0 && galAc>0) { mode="tank"; override=tankSize; }
else { mode="field"; override=undefined; }

const { totalWaterGal, effectiveAcres, items } = calcTankMixTotals(mix, ac, v.waterVol, override);
const totalItems = items.filter(it=>it.total!=null);
if(totalWaterGal==null && totalItems.length===0) return null;
// Spot-spray: show what a full blanket application would've used, purely as
// a savings reference — clearly separate from the actual total above.
const blanketGal = mode==="spotspray" && ac>0 && galAc>0 ? ac*galAc : null;
// Tank mode: how many of these tank loads the whole field will take.
const tankLoads = mode==="tank" && effectiveAcres>0 && ac>0 ? ac/effectiveAcres : null;

let label;
if(mode==="spotspray") label = "🎯 Spot-spray totals (actual)";
else if(mode==="tank") label = `🧮 Mix for this tank${effectiveAcres!=null?` — covers ~${Number(effectiveAcres.toFixed(1))} ac`:""}`;
else label = `🧮 Bring to the field${ac>0?` — ${ac} ac`:""}`;

return (
<div style={{marginTop:"10px",paddingTop:"10px",borderTop:"1px solid #C0D0E8"}}>
<div style={{fontSize:"11px",color:"#2A5080",textTransform:"uppercase",letterSpacing:"0.8px",fontWeight:700,marginBottom:"6px"}}>
{label}
</div>
{totalWaterGal!=null && mode==="tank" && <div style={{fontSize:"13px",marginBottom:"4px"}}><span style={{color:T.muted}}>Tank volume:</span> <strong>{Math.round(totalWaterGal).toLocaleString()} gal</strong>{tankLoads!=null&&<span style={{color:T.muted}}> — ≈{tankLoads<10?Number(tankLoads.toFixed(1)):Math.round(tankLoads)} load{tankLoads>1.05?"s":""} to cover this field ({ac} ac)</span>}</div>}
{totalWaterGal!=null && mode!=="tank" && <div style={{fontSize:"13px",marginBottom:"4px"}}><span style={{color:T.muted}}>Total spray solution:</span> <strong>{Math.round(totalWaterGal).toLocaleString()} gal</strong>{blanketGal!=null&&blanketGal>totalWaterGal&&<span style={{color:T.muted}}> (vs. ~{Math.round(blanketGal).toLocaleString()} gal for a full-field pass)</span>}</div>}
{totalItems.map(it=>{
const gal = showingGal(it);
return (
<div key={it.id} style={{display:"flex",justifyContent:"space-between",alignItems:"center",fontSize:"13px",padding:"2px 0"}}>
<span>{it.name}</span>
<span style={{display:"flex",alignItems:"center",gap:"6px"}}>
<strong style={{color:"#1E5078"}}>{gal?`${Number(it.totalGal.toFixed(2))} gal`:`${Number(it.total.toFixed(2))} ${it.totalUnit}`}</strong>
{it.totalGal!=null && (
<button type="button" onClick={()=>toggleUnit(it)} title="Switch units" style={{background:"none",border:"1px solid #C0D0E8",borderRadius:"3px",padding:"4px 8px",fontSize:"12px",cursor:"pointer",color:"#6A85A8",fontFamily:"inherit"}}>
{gal?it.totalUnit:"gal"}
</button>
)}
</span>
</div>
);
})}
</div>
);
})()}
</div>
<div style={S.row}><label style={S.label}>Target / Purpose</label><input style={S.input} type="text" placeholder="e.g. Pre-seed burnoff, broadleaf weeds" value={v.purpose||""} onChange={e=>set({...v,purpose:e.target.value})}/></div>
</div>
);
}
