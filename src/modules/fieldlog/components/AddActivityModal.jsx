import { useState, useEffect } from "react";
import { degToCompass, evaluateSprayWindow, HIGH_WIND_MPH, LOW_WIND_MPH, RAIN_PROB_PCT, HIGH_TEMP_F } from "../../../core/weather.js";
import { FIREBASE_URL } from "../../../core/config.js";
import { HarvestForm } from "./forms/HarvestForm.jsx";
import { ScoutingForm } from "./forms/ScoutingForm.jsx";
import { SeedingForm } from "./forms/SeedingForm.jsx";
import { SoilTestForm } from "./forms/SoilTestForm.jsx";
import { SprayingForm } from "./forms/SprayingForm.jsx";
import { ACTIVITY_META, BUILTIN_CHEM_DATA, CHEMICALS, CROP_ROTATION_RULES, getCropList } from "../constants.js";
import { S, T, mkBtn } from "../theme.js";
import { genId, nowLocal, useVoiceInput } from "../utils.js";
import { parseSpokenTankMix } from "../voiceTankMix.js";

export function AddActivityModal({field,onClose,onSave,initial,prefill=null,products={},onAddChemical,onAddProduct,fieldActivities=[],tenantId="",token="",cropList=null,perms}){
const[type,setType]=useState(initial?.type||prefill?.type||"");
const[date,setDate]=useState(initial?.date||prefill?.date||nowLocal());
const[data,setData]=useState(initial?.data||{});
const[notes,setNotes]=useState(initial?.notes||prefill?.notes||"");
const[err,setErr]=useState("");
const[aiParsing,setAIParsing]=useState(false);
const[weatherLoading,setWeatherLoading]=useState(false);
const[weatherErr,setWeatherErr]=useState("");
const getWeather=()=>{
if(!navigator.geolocation){ setWeatherErr("Location isn't available in this browser."); return; }
setWeatherErr(""); setWeatherLoading(true);
navigator.geolocation.getCurrentPosition(
async(pos)=>{
try{
const{latitude,longitude}=pos.coords;
const res=await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,wind_speed_10m,wind_direction_10m,relative_humidity_2m&temperature_unit=fahrenheit&wind_speed_unit=mph`);
const j=await res.json();
const c=j.current;
if(!c) throw new Error("No current data returned");
setData(d=>({...d,weather:{
tempF: Math.round(c.temperature_2m),
windMph: Math.round(c.wind_speed_10m),
windDir: degToCompass(c.wind_direction_10m),
humidity: Math.round(c.relative_humidity_2m),
capturedAt: new Date().toISOString(),
}}));
}catch(e){ setWeatherErr("Couldn't fetch weather — try again or enter it manually below."); }
setWeatherLoading(false);
},
()=>{ setWeatherErr("Location permission denied — enter weather manually below."); setWeatherLoading(false); },
{ enableHighAccuracy:false, timeout:10000 }
);
};
// ── Spray-window forecast — a short-term hourly outlook shown only for the
// spraying activity type, separate from the "current weather" snapshot
// above (which records what it actually was at application time). This is
// forward-looking: check it BEFORE you go spray, not after. See
// core/weather.js's evaluateSprayWindow for the caution-flag logic — this
// only fetches the raw hourly numbers and hands them off to that.
const[sprayForecast,setSprayForecast]=useState(null); // [{time,windMph,precipProb,precipIn,tempF}, ...] next few hours
const[forecastLoading,setForecastLoading]=useState(false);
const[forecastErr,setForecastErr]=useState("");
const getSprayForecast=()=>{
if(!navigator.geolocation){ setForecastErr("Location isn't available in this browser."); return; }
setForecastErr(""); setForecastLoading(true);
navigator.geolocation.getCurrentPosition(
async(pos)=>{
try{
const{latitude,longitude}=pos.coords;
const res=await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&hourly=wind_speed_10m,precipitation_probability,precipitation,temperature_2m&temperature_unit=fahrenheit&wind_speed_unit=mph&forecast_days=2&timezone=auto`);
const j=await res.json();
const h=j.hourly;
if(!h?.time?.length) throw new Error("No forecast data returned");
const now=Date.now();
let start=h.time.findIndex(t=>new Date(t).getTime()>=now);
if(start===-1) start=0;
const hours=h.time.slice(start,start+6).map((t,i)=>{
const idx=start+i;
return{
time:t,
windMph: h.wind_speed_10m ? Math.round(h.wind_speed_10m[idx]) : null,
precipProb: h.precipitation_probability ? h.precipitation_probability[idx] : null,
precipIn: h.precipitation ? h.precipitation[idx] : null,
tempF: h.temperature_2m ? Math.round(h.temperature_2m[idx]) : null,
};
});
setSprayForecast(hours);
}catch(e){ setForecastErr("Couldn't fetch the forecast — try again."); }
setForecastLoading(false);
},
()=>{ setForecastErr("Location permission denied."); setForecastLoading(false); },
{ enableHighAccuracy:false, timeout:10000 }
);
};
const{listening:voiceListening,toggle:voiceToggle,stop:voiceStop}=useVoiceInput();
const activityType=type;
const isEdit = !!initial;

// AgriPlan integration — fetch planned crop when seeding modal opens
const [agriPlanSuggestion, setAgriPlanSuggestion] = useState(null);
const [agriPlanApplied, setAgriPlanApplied] = useState(false);
useEffect(() => {
if(type !== "seeding" || !tenantId || !token || !field?.name) return;
setAgriPlanSuggestion(null); setAgriPlanApplied(false);
const year = new Date().getFullYear();
fetch(`${FIREBASE_URL}/tenants/${tenantId}/agriPlan/fields/${year}.json?auth=${token}`)
.then(r => r.json())
.then(d => {
if(!d) return;
const match = Object.values(d).find(f => f.common === field.name);
if(match?.crop) setAgriPlanSuggestion(match);
})
.catch(() => {});
}, [type, tenantId, token, field?.name]);

// ── Compliance checks ─────────────────────────────────────────────────
const complianceWarnings = (() => {
const warnings = [];
const myChems = products.chemicals || [];

if(type === "spraying") {
// Find all crops on this field from the most recent seeding
const lastSeeding = [...fieldActivities]
.filter(a => a.type === "seeding" && (a.data?.crops?.length || a.data?.crop))
.sort((a,b) => new Date(b.date) - new Date(a.date))[0];
// Handle both old format (data.crop = "Wheat") and new format (data.crops = [{crop:"Wheat",...}])
const currentCrops = lastSeeding
? (lastSeeding.data?.crops?.length
? lastSeeding.data.crops.map(c => typeof c === "string" ? c : c.crop).filter(Boolean)
: lastSeeding.data?.crop ? [lastSeeding.data.crop] : [])
: [];

if(currentCrops.length > 0 && (data.tankMix||[]).length > 0) {
for(const chem of (data.tankMix||[])) {
const chemName = chem.chemical === "Other" ? chem.chemicalName : chem.chemical;
if(!chemName) continue;
// Check user's products library first, then fall back to built-in data
const product = myChems.find(p => p.name === chemName);
const labeledCrops = product?.labeledCrops?.length > 0
? product.labeledCrops
: BUILTIN_CHEM_DATA[chemName]?.labeledCrops;
if(labeledCrops !== undefined) { // undefined = no data; empty array [] = warn for all
const unlabeled = currentCrops.filter(crop => !labeledCrops.includes(crop));
unlabeled.forEach(crop => {
const note = BUILTIN_CHEM_DATA[chemName]?.note;
warnings.push({ type:"label", chemical:chemName, crop,
msg:`⚠️ ${chemName} may not be labeled for ${crop}${note?" — "+note:" — verify the product label before applying."}` });
});
}
}
}
}

if(type === "seeding") {
const selectedCrops = (data.crops||[]).map(c=>c.crop).filter(Boolean);
if(selectedCrops.length > 0) {
const today = new Date();

// ── Rotation check (crop insurance eligibility) ──────────────────────
const seedingYear = new Date(date).getFullYear();
// Build a map of year → [crops seeded that year] from prior activities
const seedingsByYear = {};
fieldActivities
.filter(a => a.type === "seeding")
.forEach(a => {
const yr = new Date(a.date).getFullYear();
if(yr >= seedingYear) return; // only look at past years
if(!seedingsByYear[yr]) seedingsByYear[yr] = [];
const crops = a.data?.crops?.map(c => typeof c==="string"?c:c.crop).filter(Boolean)
|| (a.data?.crop ? [a.data.crop] : []);
seedingsByYear[yr].push(...crops);
});

for(const crop of selectedCrops) {
const rule = CROP_ROTATION_RULES[crop];
if(!rule) continue;
// Self-gap check
for(let gap = 1; gap <= rule.selfGap; gap++) {
const yr = seedingYear - gap;
if(seedingsByYear[yr]?.includes(crop)) {
warnings.push({ type:"rotation", crop,
msg:`🔄 ${crop} was seeded in ${yr} (${gap} yr ago). Crop insurance requires a ${rule.selfGap}-year gap between ${crop} crops.` });
}
}
// Conflict-gap check
if(rule.conflictGap > 0) {
for(let gap = 1; gap <= rule.conflictGap; gap++) {
const yr = seedingYear - gap;
if(seedingsByYear[yr]) {
rule.conflicts.forEach(conflict => {
if(seedingsByYear[yr].includes(conflict)) {
warnings.push({ type:"rotation", crop,
msg:`🔄 ${conflict} was seeded in ${yr}. ${crop} after ${conflict} may affect crop insurance eligibility.` });
}
});
}
}
}
}

// ── Plantback check (prior spraying restrictions) ────────────────────
const sprayingActs = fieldActivities
.filter(a => a.type === "spraying")
.sort((a,b) => new Date(b.date) - new Date(a.date));

for(const act of sprayingActs) {
const daysAgo = Math.floor((today - new Date(act.date)) / 86400000);
for(const chem of (act.data?.tankMix || [])) {
const chemName = chem.chemical === "Other" ? chem.chemicalName : chem.chemical;
if(!chemName) continue;
const product = myChems.find(p => p.name === chemName);
// Use user's products plantback OR built-in data
const getPlantbackDays = (crop) => {
if(product?.plantback?.length) {
const pb = product.plantback.find(r => r.crop === crop && r.days);
return pb ? Number(pb.days) : null;
}
const builtinDays = BUILTIN_CHEM_DATA[chemName]?.plantback?.[crop];
return builtinDays || null;
};
for(const selectedCrop of selectedCrops) {
const days = getPlantbackDays(selectedCrop);
if(days && daysAgo < days) {
const remaining = days - daysAgo;
warnings.push({ type:"plantback", chemical:chemName, crop:selectedCrop,
msg:`🚫 ${chemName} was applied ${daysAgo} days ago (${act.date?.slice(0,10)}). Min plantback for ${selectedCrop}: ${days} days — ${remaining} days remaining.` });
}
}
}
}
}
}

return warnings;
})();

const aiSmartFill = async () => {
if(!notes.trim()||!type) return;
setAIParsing(true);
// Spraying: tank mix rows matched to My Products / saved tank mixes.
if(type==="spraying"){
try{
const r=await parseSpokenTankMix(notes,products,token,`Field: "${field.name}" | Activity: spraying`);
setData(prev=>({...prev,
...(r.waterVol?{waterVol:r.waterVol}:{}),
...(r.purpose?{purpose:r.purpose}:{}),
...(r.tankMix.length?{tankMix:r.tankMix}:{})}));
if(typeof r.parsed?.notes==="string"&&r.parsed.notes.trim()) setNotes(r.parsed.notes.trim());
}catch(e){ /* keep notes as-is */ }
setAIParsing(false);
return;
}
try {
const fieldMap = {
seeding: '{"crop":"","variety":"","seedingRate":"","rowSpacing":"","seedTreatment":"","notes":""}',
spraying: `{"waterVol":"","purpose":"","tankMix":[{"chemical":"CHEMICAL_NAME","oz":"RATE_NUMBER","unit":"UNIT"}],"notes":""}\nFor tankMix: extract each chemical. chemical must match one of: ${CHEMICALS.join(", ")}. If not in list use "Other". unit options: oz/ac, fl oz/ac, ml/ac, L/ac, lbs/ac, pt/ac, qt/ac, qt/100 gal. oz is numeric rate only.`,
scouting: '{"pestsPressure":"","diseaseRisk":"","weedPressure":"","recommendations":"","notes":""}',
harvest: '{"crop":"","yieldPerAc":"","moisture":"","testWeight":"","notes":""}',
tillage: '{"details":"","depth":"","notes":""}',
rockPicking: '{"details":"","notes":""}',
other: '{"details":"","notes":""}',
};
const schema = fieldMap[type] || '{"details":"","notes":""}';
const resp = await fetch("/.netlify/functions/ai-parse",{
method:"POST",
headers:{"Content-Type":"application/json","Authorization":`Bearer ${token}`},
body:JSON.stringify({
prompt:`A farmer said: "${notes}"\n\nField: "${field.name}" | Activity: ${type}\n\nExtract into this JSON schema. Return ONLY raw JSON with no markdown or backticks:\n${schema}`
})
});
const result = await resp.json();
const raw = result.text||"{}";
const parsed = JSON.parse(raw.replace(/\`\`\`json|\`\`\`/g,"").trim());
const {notes:parsedNotes,...parsedData} = parsed;
if(parsedNotes) setNotes(parsedNotes);
else setNotes(notes);
// For spraying: add genId() to each tankMix entry
if(parsedData.tankMix && Array.isArray(parsedData.tankMix)) {
parsedData.tankMix = parsedData.tankMix
.filter(c=>c.chemical)
.map(c=>({id:genId(),chemical:c.chemical||"",oz:String(c.oz||""),unit:c.unit||"L/ac"}));
}
setData(prev=>({...prev,...Object.fromEntries(Object.entries(parsedData).filter(([,v])=>v!==undefined&&v!==""))}));
} catch(e){ /* keep notes as-is on error */ }
setAIParsing(false);
};
// Arrived from Home's 🎤 Speak an activity: fill the form's details
// (products, rates, crop…) from what was said, once, on open.
useEffect(()=>{ if(prefill?.notes&&prefill?.type&&!initial) aiSmartFill(); },[]);
const save=()=>{
if(!type){setErr("Please select an activity type.");return;}
onSave(isEdit
? {...initial,type,date,data,notes} // update existing
: {id:genId(),fieldId:field.id,type,date,data,notes} // new
);
onClose();
};
return(
<div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.88)",zIndex:200,overflowY:"auto",display:"flex",justifyContent:"center",padding:"20px 12px"}}>
<style>{`@keyframes fl-pulse{0%,100%{opacity:1}50%{opacity:0.4}}`}</style>
<div style={{background:"#E8DFD0",border:`1px solid ${T.borderHi}`,borderRadius:"12px",width:"100%",maxWidth:"620px",padding:"22px",alignSelf:"flex-start",marginTop:"10px"}}>
<div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:"18px"}}>
<h2 style={{fontFamily:"'Playfair Display',serif",fontSize:"20px",color:T.gold,margin:0}}>{isEdit?"Edit Activity":"Log Activity"} — <span style={{color:T.text}}>{field.name}</span></h2>
<button style={{...mkBtn("ghost"),padding:"5px 10px"}} onClick={onClose}>✕</button>
</div>
<div style={S.row}><label style={S.label}>Date & Time</label><input style={S.input} type="datetime-local" value={date} onChange={e=>setDate(e.target.value)}/></div>
<div style={S.row}>
<label style={S.label}>Weather</label>
<div style={{display:"flex",gap:"8px",alignItems:"center",flexWrap:"wrap",marginBottom:data.weather?"8px":0}}>
<button type="button" onClick={getWeather} disabled={weatherLoading} style={{...mkBtn("outline"),padding:"7px 14px",fontSize:"12px"}}>
{weatherLoading?"Getting weather…":(data.weather?"🔄 Refresh":"📍 Get current weather")}
</button>
{!data.weather && <span style={{fontSize:"11px",color:T.muted,cursor:"pointer",textDecoration:"underline"}} onClick={()=>setData(d=>({...d,weather:{}}))}>enter manually</span>}
{weatherErr && <span style={{fontSize:"11px",color:T.danger}}>{weatherErr}</span>}
</div>
{data.weather && (
<div style={S.g3}>
<div><label style={{...S.label,fontSize:"10px"}}>Temp (°F)</label><input style={S.input} type="number" value={data.weather.tempF??""} onChange={e=>setData(d=>({...d,weather:{...d.weather,tempF:e.target.value}}))}/></div>
<div><label style={{...S.label,fontSize:"10px"}}>Wind (mph)</label><input style={S.input} type="number" value={data.weather.windMph??""} onChange={e=>setData(d=>({...d,weather:{...d.weather,windMph:e.target.value}}))}/></div>
<div><label style={{...S.label,fontSize:"10px"}}>Wind Dir</label><input style={S.input} placeholder="e.g. SW" value={data.weather.windDir??""} onChange={e=>setData(d=>({...d,weather:{...d.weather,windDir:e.target.value}}))}/></div>
</div>
)}
</div>
<div style={S.row}>
<label style={S.label}>Activity Type</label>
<div style={S.g3}>
{Object.entries(ACTIVITY_META).map(([k,m])=>(
<button key={k} style={{...mkBtn("ghost"),justifyContent:"center",flexDirection:"column",padding:"14px 8px",fontSize:"13px",gap:"3px",background:type===k?m.color:T.card,color:type===k?"#FDFAF4":T.muted,border:`1px solid ${type===k?m.color:T.border}`,borderRadius:"8px"}} onClick={()=>{setType(k);setData({});setErr("");}}>
<span style={{fontSize:"20px"}}>{m.icon}</span><span style={{fontWeight:700}}>{m.label}</span>
</button>
))}
</div>
</div>
{type==="seeding" &&<>
{agriPlanSuggestion && !agriPlanApplied && (
<div style={{background:"#EAF5E0",border:"2px solid #2A7010",borderRadius:"8px",padding:"10px 14px",margin:"4px 0 10px",display:"flex",alignItems:"center",gap:"12px",flexWrap:"wrap"}}>
<span style={{fontSize:"13px",color:"#1A4A08",flex:1}}>
📋 <strong>AgriPlan</strong> has <strong>{agriPlanSuggestion.crop}</strong> planned for <strong>{field.name}</strong> in {new Date().getFullYear()}
</span>
<button onClick={()=>{
const newCrops = (data.crops||[]).length > 0
? data.crops.map((c,i)=>i===0?{...c,crop:agriPlanSuggestion.crop}:c)
: [{id:String(Date.now()),crop:agriPlanSuggestion.crop,seedRate:"",totalSeed:"",variety:"",rowSpacing:"",seedTreatment:""}];
setData(d=>({...d,crops:newCrops}));
setAgriPlanApplied(true);
}} style={{background:"#2A7010",color:"#fff",border:"none",borderRadius:"5px",padding:"8px 18px",fontSize:"13px",fontWeight:700,cursor:"pointer",fontFamily:"inherit",whiteSpace:"nowrap"}}>
✓ Use this crop
</button>
<button onClick={()=>setAgriPlanApplied(true)} style={{background:"none",border:"1px solid #5A9040",borderRadius:"5px",padding:"8px 14px",fontSize:"12px",cursor:"pointer",color:"#5A9040",fontFamily:"inherit"}}>
Dismiss
</button>
</div>
)}
{agriPlanApplied && agriPlanSuggestion && (
<div style={{fontSize:"11px",color:"#3A7020",padding:"4px 8px",marginBottom:"6px"}}>
✓ AgriPlan crop applied — <span style={{cursor:"pointer",textDecoration:"underline"}} onClick={()=>setAgriPlanApplied(false)}>undo</span>
</div>
)}
<SeedingForm v={data} set={setData} products={products} onAddProduct={onAddProduct} cropList={cropList||getCropList()}/>
{complianceWarnings.filter(w=>w.type==="rotation").length > 0 && (
<div style={{background:"#F0F4FF",border:"2px solid #4060C0",borderRadius:"6px",padding:"10px 14px",margin:"8px 0"}}>
<div style={{fontWeight:700,color:"#1A2A80",fontSize:"12px",marginBottom:"5px"}}>🔄 ROTATION CHECK — Crop Insurance Eligibility</div>
{complianceWarnings.filter(w=>w.type==="rotation").map((w,i)=>(
<div key={i} style={{fontSize:"12px",color:"#1A2A60",lineHeight:"1.6",borderLeft:"3px solid #4060C0",paddingLeft:"8px",marginBottom:"4px"}}>{w.msg}</div>
))}
</div>
)}
{complianceWarnings.filter(w=>w.type==="plantback").length > 0 && (
<div style={{background:"#FFF0F0",border:"2px solid #C04040",borderRadius:"6px",padding:"10px 14px",margin:"8px 0"}}>
<div style={{fontWeight:700,color:"#7A0808",fontSize:"12px",marginBottom:"5px"}}>🚫 PLANTBACK RESTRICTION</div>
{complianceWarnings.filter(w=>w.type==="plantback").map((w,i)=>(
<div key={i} style={{fontSize:"12px",color:"#5A0808",lineHeight:"1.6",borderLeft:"3px solid #C04040",paddingLeft:"8px",marginBottom:"4px"}}>{w.msg}</div>
))}
</div>
)}
</>}
{type==="spraying" &&<>
<SprayingForm v={data} set={setData} products={products} onAddChemical={onAddChemical} acres={field?.acres} token={token}/>
<div style={{background:"#F0F6FF",border:"2px solid #6090C0",borderRadius:"6px",padding:"10px 14px",margin:"8px 0"}}>
<div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:"6px"}}>
<div style={{fontWeight:700,color:"#1A3A5C",fontSize:"12px"}}>🌬️ SPRAY CONDITIONS</div>
<button type="button" onClick={getSprayForecast} disabled={forecastLoading} style={{fontSize:"12px",padding:"7px 12px",borderRadius:"5px",border:"1px solid #6090C0",background:"#fff",color:"#1A3A5C",fontWeight:600,cursor:forecastLoading?"default":"pointer"}}>
{forecastLoading ? "Checking…" : sprayForecast ? "🔄 Refresh" : "📍 Check forecast"}
</button>
</div>
{forecastErr && <div style={{fontSize:"12px",color:"#7A0808"}}>{forecastErr}</div>}
{sprayForecast && sprayForecast.length>0 && <>
<div style={{display:"flex",gap:"6px",overflowX:"auto",padding:"2px 0 6px"}}>
{sprayForecast.map((h,i)=>{
const hot = h.windMph!=null && h.windMph>HIGH_WIND_MPH;
const calm = h.windMph!=null && h.windMph<LOW_WIND_MPH;
const wet = (h.precipProb!=null && h.precipProb>=RAIN_PROB_PCT) || (h.precipIn!=null && h.precipIn>0);
const hotTemp = h.tempF!=null && h.tempF>HIGH_TEMP_F;
return (
<div key={i} style={{flex:"0 0 auto",minWidth:"64px",textAlign:"center",background:"#fff",border:`1px solid ${hot||calm||hotTemp?"#D09020":"#BCD4EA"}`,borderRadius:"5px",padding:"5px 6px"}}>
<div style={{fontSize:"10px",color:"#4A6A8A",fontWeight:600}}>{new Date(h.time).toLocaleTimeString([], {hour:"numeric"})}</div>
<div style={{fontSize:"12px",fontWeight:700,color:hot||calm?"#B06000":"#1A3A5C"}}>{h.windMph!=null?`${h.windMph}mph`:"—"}</div>
<div style={{fontSize:"11px",fontWeight:600,color:hotTemp?"#B06000":"#3A5A7A"}}>{h.tempF!=null?`${h.tempF}°F`:""}</div>
<div style={{fontSize:"10px",color:wet?"#2060A0":"#7A8FA0"}}>{h.precipProb!=null?`${h.precipProb}% rain`:""}</div>
</div>
);
})}
</div>
{evaluateSprayWindow(sprayForecast).map((f,i)=>(
<div key={i} style={{fontSize:"12px",color:"#7A4A08",lineHeight:"1.6",borderLeft:"3px solid #D09020",paddingLeft:"8px",marginBottom:"4px",background:"#FFF8E8",padding:"4px 8px",borderRadius:"3px"}}>⚠️ {f.msg}</div>
))}
<div style={{fontSize:"11px",color:"#4A6A8A",fontStyle:"italic",marginTop:"4px"}}>General guidance only, not a substitute for your product's actual label — always confirm wind and rainfast requirements against the label before spraying.</div>
</>}
{!sprayForecast && !forecastErr && !forecastLoading && <div style={{fontSize:"11px",color:"#4A6A8A"}}>Check the upcoming wind and rain outlook before you spray.</div>}
</div>
{complianceWarnings.filter(w=>w.type==="label").length > 0 && (
<div style={{background:"#FFF8E8",border:"2px solid #D09020",borderRadius:"6px",padding:"10px 14px",margin:"8px 0"}}>
<div style={{fontWeight:700,color:"#7A4A08",fontSize:"12px",marginBottom:"5px"}}>⚠️ COMPLIANCE NOTICE</div>
{complianceWarnings.filter(w=>w.type==="label").map((w,i)=>(
<div key={i} style={{fontSize:"12px",color:"#5A3A08",lineHeight:"1.6",borderLeft:"3px solid #D09020",paddingLeft:"8px",marginBottom:"4px"}}>{w.msg}</div>
))}
</div>
)}
</>}
{type==="scouting" &&<ScoutingForm v={data} set={setData}/>}
{type==="harvest" &&<HarvestForm v={data} set={setData} cropList={getCropList()} perms={perms}/>}
{type==="soilTest" &&<SoilTestForm v={data} set={setData}/>}
{["rockPicking","tillage","other"].includes(type)&&<div style={S.row}><label style={S.label}>Details / Equipment</label><input style={S.input} type="text" placeholder="Describe equipment, area, conditions…" value={data.details||""} onChange={e=>setData({...data,details:e.target.value})}/></div>}
{type&&(
<div style={S.row}>
<label style={{...S.label,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
<span>Notes</span>
{voiceListening&&<span style={{fontSize:"11px",color:"#E05050",fontWeight:600,animation:"fl-pulse 1s infinite"}}>🔴 Listening…</span>}
</label>
<div style={{position:"relative"}}>
<textarea
style={{...S.input,height:"60px",resize:"vertical",paddingRight:"44px"}}
placeholder={voiceListening?"🎤 Speak now — transcript will appear here…":"Weather, observations… or tap 🎤 to speak"}
value={notes}
onChange={e=>setNotes(e.target.value)}
/>
<button onClick={()=>voiceToggle(t=>setNotes(t))} title={voiceListening?"Stop recording":"Speak to fill notes"} style={{position:"absolute",right:"6px",top:"6px",width:"40px",height:"40px",borderRadius:"50%",border:"none",cursor:"pointer",background:voiceListening?"#E05050":T.gold,color:"#FFF",fontSize:"16px",display:"flex",alignItems:"center",justifyContent:"center",boxShadow:voiceListening?"0 0 0 3px rgba(224,80,80,0.3)":"none"}}>
{voiceListening?"⏹":"🎤"}
</button>
</div>
{notes.trim()&&activityType&&(
<button onClick={aiSmartFill} disabled={aiParsing} style={{...mkBtn("ghost"),fontSize:"11px",marginTop:"6px",color:T.brand,borderColor:T.brand+"40"}}>
{aiParsing?"⏳ Parsing…":"✨ AI smart-fill from notes"}
</button>
)}
</div>
)}
{err&&<p style={{color:"#E05050",fontSize:"13px",margin:"0 0 10px"}}>{err}</p>}
<div style={{display:"flex",gap:"8px",justifyContent:"flex-end"}}>
<button style={mkBtn("ghost")} onClick={onClose}>Cancel</button>
<button style={mkBtn("primary")} onClick={save} disabled={!type}>{isEdit?"Save Changes":"Save Activity"}</button>
</div>
</div>
</div>
);
}
