import { useState } from "react";
import { COMMON_CHEMICALS_DB } from "../chemicalsDb.js";
import { ChemicalPickerModal } from "./ChemicalPickerModal.jsx";
import { CHEMICALS, CHEM_TYPES, getCropList } from "../constants.js";
import { S, T, mkBtn } from "../theme.js";
import { genId, useVoiceInput } from "../utils.js";
import { parseSpokenTankMix } from "../voiceTankMix.js";

export function ProductsModal({ products, onSave, onClose, token }) {
const [tab, setTab] = useState("seeds");
const [pickerOpen, setPickerOpen] = useState(false);
const [items, setItems] = useState({
seeds: (products?.seeds || []).map(x=>({...x})),
chemicals: (products?.chemicals || []).map(x=>({...x})),
fertilizers: (products?.fertilizers || []).map(x=>({...x})),
inoculants: (products?.inoculants || []).map(x=>({...x})),
tankMixPresets: (products?.tankMixPresets || []).map(x=>({...x, chemicals:(x.chemicals||[]).map(c=>({...c}))})),
});

// 🎤 Speak a tank mix → a new preset (reviewed here, saved with Save Products)
const voice = useVoiceInput();
const canListen = typeof window !== "undefined" && !!(window.SpeechRecognition || window.webkitSpeechRecognition);
const [speakMix, setSpeakMix] = useState(null); // null | {text, busy, msg}
const [mixAdded, setMixAdded] = useState("");
const createSpokenMix = async () => {
voice.stop();
const text = (speakMix?.text||"").trim();
if(!text) return;
setSpeakMix(m=>({...m,busy:true,msg:""}));
// No presets passed: this makes a new mix, it shouldn't copy an old one.
const r = await parseSpokenTankMix(text, {chemicals:items.chemicals}, token);
if(!r.tankMix.length){
setSpeakMix(m=>({...m,busy:false,msg:r.ok?"Didn't catch any products. Try naming each product and its rate.":"Couldn't reach the assistant. Check your connection and try again."}));
return;
}
const name = (typeof r.parsed?.name==="string"&&r.parsed.name.trim()) || r.purpose || "Spoken mix";
setItems(p=>({...p, tankMixPresets:[...p.tankMixPresets,{id:genId(),name,waterVol:r.waterVol||"",purpose:r.purpose||"",chemicals:r.tankMix.map(c=>({chemicalName:"",...c}))}]}));
setSpeakMix(null);
setMixAdded(name);
};
// Tank mix preset helpers
// Plantback restriction helpers
// ── Label lookup state ──
const [lookupState, setLookupState] = useState({}); // {[chemId]: 'loading' | 'done' | 'error'}

const lookupLabel = async (cid, chemName) => {
if(!chemName?.trim()) { alert("Enter a chemical name first."); return; }
setLookupState(p => ({...p, [cid]: 'loading'}));
try {
const res = await fetch('/.netlify/functions/label-lookup', {
method: 'POST',
headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
body: JSON.stringify({ chemicalName: chemName.trim() }),
});
const data = await res.json();
if(!data.found) {
setLookupState(p => ({...p, [cid]: 'notfound'}));
return;
}
// Apply returned data to this chemical
// label-lookup returns {found, productName, type, registeredCrops, plantback:{Crop:days}, applicationRate:"0.5 L/ac", notes}
// — different field names/shapes than what this app stores (defaultRate/unit/labeledCrops/plantback:[{crop,days}]).
const rateMatch = String(data.applicationRate||"").match(/([\d.]+)\s*(?:-\s*[\d.]+\s*)?(fl\s*oz|oz|ml|L|lbs?|pt|qt)\s*\/?\s*(?:100\s*)?(?:ac|acre)?/i);
const unitMap = {"fl oz":"fl oz/ac","oz":"oz/ac","ml":"ml/ac","l":"L/ac","lb":"lbs/ac","lbs":"lbs/ac","pt":"pt/ac","qt":"qt/ac"};
const parsedRate = rateMatch ? rateMatch[1] : "";
const parsedUnit = rateMatch ? (unitMap[rateMatch[2].toLowerCase().replace(/\s+/g," ")]||"") : "";
const plantbackArr = data.plantback && typeof data.plantback==="object" && !Array.isArray(data.plantback)
? Object.entries(data.plantback).map(([crop,days])=>({crop,days}))
: (Array.isArray(data.plantback) ? data.plantback : []);
setItems(p => ({...p, chemicals: p.chemicals.map(c => {
if(c.id !== cid) return c;
const updated = {...c};
if(data.type) updated.type = data.type.charAt(0).toUpperCase()+data.type.slice(1);
if(parsedRate) updated.defaultRate = parsedRate;
if(parsedUnit) updated.unit = parsedUnit;
if(data.registeredCrops?.length) updated.labeledCrops = data.registeredCrops;
if(plantbackArr.length) updated.plantback = plantbackArr;
return updated;
})}));
setLookupState(p => ({...p, [cid]: 'done'}));
} catch(e) {
console.error('Label lookup error:', e);
setLookupState(p => ({...p, [cid]: 'error'}));
}
};

const addPlantback = (cid) => setItems(p=>({...p, chemicals:p.chemicals.map(c=>c.id===cid?{...c,plantback:[...(c.plantback||[]),{crop:"",days:""}]}:c)}));
const updPlantback = (cid,idx,k,v) => setItems(p=>({...p, chemicals:p.chemicals.map(c=>c.id===cid?{...c,plantback:(c.plantback||[]).map((pb,i)=>i===idx?{...pb,[k]:v}:pb)}:c)}));
const delPlantback = (cid,idx) => setItems(p=>({...p, chemicals:p.chemicals.map(c=>c.id===cid?{...c,plantback:(c.plantback||[]).filter((_,i)=>i!==idx)}:c)}));
const toggleCropLabel = (cid,crop,checked) => setItems(p=>({...p, chemicals:p.chemicals.map(c=>c.id===cid?{...c,labeledCrops:checked?[...(c.labeledCrops||[]),crop]:(c.labeledCrops||[]).filter(x=>x!==crop)}:c)}));

const addPreset = () => setItems(p=>({...p, tankMixPresets:[...p.tankMixPresets, {id:genId(),name:"",waterVol:"",purpose:"",chemicals:[]}]}));
const updPreset = (id,k,v) => setItems(p=>({...p, tankMixPresets:p.tankMixPresets.map(x=>x.id===id?{...x,[k]:v}:x)}));
const delPreset = (id) => setItems(p=>({...p, tankMixPresets:p.tankMixPresets.filter(x=>x.id!==id)}));
const addPresetChem = (pid) => setItems(p=>({...p, tankMixPresets:p.tankMixPresets.map(x=>x.id===pid?{...x,chemicals:[...x.chemicals,{id:genId(),chemical:"",oz:"",unit:"oz/ac",chemicalName:""}]}:x)}));
const updPresetChem = (pid,cid,k,v) => setItems(p=>({...p, tankMixPresets:p.tankMixPresets.map(x=>x.id===pid?{...x,chemicals:x.chemicals.map(c=>c.id===cid?{...c,[k]:v}:c)}:x)}));
const delPresetChem = (pid,cid) => setItems(p=>({...p, tankMixPresets:p.tankMixPresets.map(x=>x.id===pid?{...x,chemicals:x.chemicals.filter(c=>c.id!==cid)}:x)}));

const UNITS_CHEM = ["oz/ac","fl oz/ac","ml/ac","L/ac","lbs/ac","pt/ac","qt/ac","qt/100 gal","gal/100 gal","g/ac"];
const UNITS_FERT = ["lbs/ac","kg/ac","gal/ac","L/ac","tons/ac"];
// Bulk container units for on-hand chemical inventory — deliberately separate
// from UNITS_CHEM (which is per-acre application rate), since what's sitting
// in the shed is a total quantity, not a rate.
const UNITS_INV = ["gal","L","lbs","qt","totes"];

const add = (cat, defaults) => setItems(p => ({ ...p, [cat]: [...p[cat], { id: genId(), ...defaults }] }));
const upd = (cat, id, k, v) => setItems(p => ({ ...p, [cat]: p[cat].map(x => x.id === id ? { ...x, [k]: v } : x) }));
const del = (cat, id) => setItems(p => ({ ...p, [cat]: p[cat].filter(x => x.id !== id) }));

const save = () => { onSave(items); onClose(); };

const TAB_CONFIG = [
{ id: "seeds", icon: "🌱", label: "Seeds", color: "#4A8A4A" },
{ id: "chemicals", icon: "💧", label: "Chemicals", color: "#2563EB" },
{ id: "fertilizers", icon: "⚗️", label: "Fertilizers", color: "#C07010" },
{ id: "inoculants", icon: "🧪", label: "Inoculants", color: "#2A6A28" },
{ id: "tankMixPresets", icon: "🧪", label: "Tank Mixes", color: "#7A3090" },
];

return (
<div style={{ position:"fixed",inset:0,background:"rgba(0,0,0,0.55)",zIndex:400,display:"flex",alignItems:"flex-start",justifyContent:"center",padding:"20px 12px",overflowY:"auto" }}>
<div style={{ background:"#FDFAF4",border:`1px solid ${T.borderHi}`,borderRadius:"12px",width:"100%",maxWidth:"860px",padding:"24px",marginTop:"10px" }}>

{/* Header */}
<div style={{ display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:"18px" }}>
<h2 style={{ fontFamily:"'Playfair Display',serif",fontSize:"20px",color:T.gold,margin:0 }}>📦 Products Library</h2>
<button style={{ ...mkBtn("ghost"),padding:"5px 10px" }} onClick={onClose}>✕</button>
</div>

{/* Tabs */}
<div style={{ display:"flex",gap:0,marginBottom:"18px",borderBottom:`1px solid ${T.border}` }}>
{TAB_CONFIG.map(t => (
<button key={t.id} onClick={() => setTab(t.id)} style={{
padding:"9px 18px",border:"none",borderBottom:`2px solid ${tab===t.id?t.color:"transparent"}`,
background:"transparent",color:tab===t.id?t.color:T.muted,fontWeight:tab===t.id?700:400,
fontSize:"13px",cursor:"pointer",fontFamily:"inherit",marginBottom:"-1px",
}}>{t.icon} {t.label} ({items[t.id].length})</button>
))}
</div>

{/* ── Seeds Tab ── */}
{tab === "seeds" && (
<div>
{items.seeds.length === 0 && (
<div style={{ textAlign:"center",padding:"20px",color:T.faint,fontSize:"13px",border:`1px dashed ${T.border}`,borderRadius:"6px",marginBottom:"12px" }}>
No seeds saved yet. Add your varieties below.
</div>
)}
{items.seeds.map((s, i) => (
<div key={s.id} style={{ background:"#F0F7F0",border:"1px solid #A8CCA8",borderRadius:"7px",padding:"10px",marginBottom:"8px" }}>
<div style={{ display:"grid",gridTemplateColumns:"1fr 1fr 90px 90px 32px",gap:"6px",alignItems:"flex-end" }}>
<div>
{i===0&&<label style={S.label}>Variety / Brand</label>}
<input style={S.input} placeholder="e.g. AC Carberry" value={s.name||""} onChange={e=>upd("seeds",s.id,"name",e.target.value)}/>
</div>
<div>
{i===0&&<label style={S.label}>Crop Type</label>}
<select style={S.input} value={s.cropType||""} onChange={e=>upd("seeds",s.id,"cropType",e.target.value)}>
<option value="">Select crop…</option>
{(getCropList()).map(c=><option key={c}>{c}</option>)}
</select>
</div>
<div>
{i===0&&<label style={S.label}>Rate</label>}
<input style={S.input} type="number" step="0.5" placeholder="e.g. 90" value={s.defaultRate||""} onChange={e=>upd("seeds",s.id,"defaultRate",e.target.value)}/>
</div>
<div>
{i===0&&<label style={S.label}>Unit</label>}
<select style={S.input} value={s.unit||"lbs/ac"} onChange={e=>upd("seeds",s.id,"unit",e.target.value)}>
{["lbs/ac","kg/ac","seeds/ac","bu/ac"].map(u=><option key={u}>{u}</option>)}
</select>
</div>
<button onClick={()=>del("seeds",s.id)} style={{ ...mkBtn("ghost"),padding:"7px",color:T.danger,border:"none",background:"transparent",fontSize:"15px",alignSelf:"flex-end" }}>✕</button>
</div>
</div>
))}
<button onClick={()=>add("seeds",{name:"",cropType:"",defaultRate:"",unit:"lbs/ac"})}
style={{ ...mkBtn("ghost"),width:"100%",justifyContent:"center",borderColor:"#A8CCA8",color:"#2A6A28",fontSize:"12px" }}>
+ Add Seed Variety
</button>
</div>
)}

{/* ── Chemicals Tab ── */}
{tab === "chemicals" && (
<div>
{(()=>{
const low=items.chemicals.filter(c=>c.onHand!==""&&c.onHand!=null&&c.reorderPoint!==""&&c.reorderPoint!=null&&Number(c.onHand)<=Number(c.reorderPoint));
return low.length>0 ? (
<div style={{ background:"#FDF0EE",border:"1px solid #E0A0A0",borderRadius:"7px",padding:"10px 12px",marginBottom:"12px",display:"flex",gap:"10px",alignItems:"flex-start" }}>
<span style={{fontSize:"16px"}}>⚠️</span>
<div>
<div style={{fontSize:"13px",fontWeight:700,color:"#8A3020"}}>{low.length} chemical{low.length!==1?"s":""} at or below reorder point</div>
<div style={{fontSize:"11px",color:"#8A5030"}}>{low.map(c=>c.name||"Unnamed").join(" · ")}</div>
</div>
</div>
) : null;
})()}
{items.chemicals.length === 0 && (
<div style={{ textAlign:"center",padding:"20px",color:T.faint,fontSize:"13px",border:`1px dashed ${T.border}`,borderRadius:"6px",marginBottom:"12px" }}>
No chemicals saved yet. Add your products below.
</div>
)}
{items.chemicals.map((c, i) => (
<div key={c.id} style={{ background:"#EEF3FC",border:"1px solid #A8C0E8",borderRadius:"7px",padding:"10px",marginBottom:"8px" }}>
{/* Row 1: Product name + lookup button — full width */}
<div style={{ display:"flex",gap:"8px",alignItems:"flex-end",marginBottom:"6px" }}>
<div style={{flex:1}}>
{i===0&&<label style={S.label}>Product Name</label>}
<input style={{...S.input,marginBottom:0}} placeholder="e.g. Ally XP, Varro, Axial BIA, Roundup WeatherMax..." value={c.name||""} onChange={e=>upd("chemicals",c.id,"name",e.target.value)}/>
</div>
<button
onClick={()=>lookupLabel(c.id, c.name)}
title="Look up label data for this product using AI"
style={{...mkBtn("ghost"),padding:"7px 14px",fontSize:"13px",whiteSpace:"nowrap",flexShrink:0,
borderColor: lookupState[c.id]==="done"?"#2A8A2A": lookupState[c.id]==="error"||lookupState[c.id]==="notfound"?"#C04040":"#2563EB",
color: lookupState[c.id]==="done"?"#2A8A2A": lookupState[c.id]==="error"||lookupState[c.id]==="notfound"?"#C04040":"#2563EB",
background: lookupState[c.id]==="done"?"#F0FAF0": lookupState[c.id]==="loading"?"#EEF4FF":"transparent",
}}>
{lookupState[c.id]==="loading" ? "⏳ Looking up…" :
lookupState[c.id]==="done" ? "✓ Label loaded" :
lookupState[c.id]==="notfound" ? "? Not found" :
lookupState[c.id]==="error" ? "✗ Error" :
"🔍 Look up label"}
</button>
<button onClick={()=>del("chemicals",c.id)} style={{ ...mkBtn("ghost"),padding:"7px",color:T.danger,border:"none",background:"transparent",fontSize:"15px",flexShrink:0 }}>✕</button>
</div>
{/* Row 2: Type / Rate / Unit */}
<div style={{ display:"grid",gridTemplateColumns:"1fr 100px 110px",gap:"6px",alignItems:"flex-end" }}>
<div>
{i===0&&<label style={S.label}>Type</label>}
<select style={S.input} value={c.type||""} onChange={e=>upd("chemicals",c.id,"type",e.target.value)}>
<option value="">Type…</option>
{CHEM_TYPES.map(t=><option key={t}>{t}</option>)}
</select>
</div>
<div>
{i===0&&<label style={S.label}>Default Rate</label>}
<input style={S.input} type="number" step="0.1" placeholder="e.g. 1.2" value={c.defaultRate||""} onChange={e=>upd("chemicals",c.id,"defaultRate",e.target.value)}/>
</div>
<div>
{i===0&&<label style={S.label}>Unit</label>}
<select style={S.input} value={c.unit||"L/ac"} onChange={e=>upd("chemicals",c.id,"unit",e.target.value)}>
{UNITS_CHEM.map(u=><option key={u}>{u}</option>)}
</select>
</div>
</div>
{/* Row: On-hand inventory */}
<div style={{ marginTop:"8px",paddingTop:"8px",borderTop:"1px solid #C8D8F0" }}>
<div style={{ display:"flex",alignItems:"center",gap:"6px",marginBottom:"5px" }}>
<span style={{ fontSize:"11px",color:"#8A6010",fontWeight:700,textTransform:"uppercase",letterSpacing:"0.08em" }}>📦 On-hand inventory</span>
{c.onHand!==""&&c.onHand!=null&&c.reorderPoint!==""&&c.reorderPoint!=null&&Number(c.onHand)<=Number(c.reorderPoint)&&(
<span style={{ fontSize:"10px",fontWeight:700,padding:"1px 8px",borderRadius:"10px",background:"#FDECEC",color:"#B02020",border:"1px solid #E8A0A0" }}>⚠ Low stock</span>
)}
</div>
<div style={{ display:"grid",gridTemplateColumns:"1fr 1fr 90px",gap:"6px" }}>
<div>
<label style={{...S.label,fontSize:"10px",marginBottom:"3px"}}>On hand</label>
<input style={{...S.input,marginBottom:0}} type="number" step="0.1" min="0" placeholder="e.g. 40" value={c.onHand??""} onChange={e=>upd("chemicals",c.id,"onHand",e.target.value)}/>
</div>
<div>
<label style={{...S.label,fontSize:"10px",marginBottom:"3px"}}>Reorder point</label>
<input style={{...S.input,marginBottom:0}} type="number" step="0.1" min="0" placeholder="e.g. 20" value={c.reorderPoint??""} onChange={e=>upd("chemicals",c.id,"reorderPoint",e.target.value)}/>
</div>
<div>
<label style={{...S.label,fontSize:"10px",marginBottom:"3px"}}>Unit</label>
<select style={{...S.input,marginBottom:0}} value={c.invUnit||"gal"} onChange={e=>upd("chemicals",c.id,"invUnit",e.target.value)}>
{UNITS_INV.map(u=><option key={u}>{u}</option>)}
</select>
</div>
</div>
<div style={{ fontSize:"10px",color:T.faint,marginTop:"4px" }}>Amount used in a spray log is subtracted automatically once you save the activity.</div>
</div>
{/* Row 2: Labeled crops */}
<div style={{ marginTop:"8px",paddingTop:"8px",borderTop:"1px solid #C8D8F0" }}>
<div style={{ fontSize:"11px",color:"#2563EB",fontWeight:700,textTransform:"uppercase",letterSpacing:"0.08em",marginBottom:"5px" }}>✅ Labeled for crops (check all that apply)</div>
<div style={{ display:"flex",flexWrap:"wrap",gap:"4px" }}>
{(getCropList()).filter(cr=>cr!=="Other").map(crop=>(
<label key={crop} style={{ display:"flex",alignItems:"center",gap:"3px",fontSize:"11px",cursor:"pointer",padding:"2px 7px",borderRadius:"4px",border:`1px solid ${(c.labeledCrops||[]).includes(crop)?"#2563EB":"#C8D8F0"}`,background:(c.labeledCrops||[]).includes(crop)?"#DBEAFE":"transparent",userSelect:"none" }}>
<input type="checkbox" checked={(c.labeledCrops||[]).includes(crop)} onChange={e=>toggleCropLabel(c.id,crop,e.target.checked)} style={{ accentColor:"#2563EB",width:"11px",height:"11px" }}/>
{crop}
</label>
))}
</div>
</div>
{/* Row 3: Plantback restrictions */}
<div style={{ marginTop:"8px",paddingTop:"8px",borderTop:"1px solid #C8D8F0" }}>
<div style={{ fontSize:"11px",color:"#B05010",fontWeight:700,textTransform:"uppercase",letterSpacing:"0.08em",marginBottom:"5px" }}>⏳ Plantback restrictions</div>
{(c.plantback||[]).map((pb,pbi)=>(
<div key={pbi} style={{ display:"grid",gridTemplateColumns:"1fr 90px 26px",gap:"5px",marginBottom:"5px",alignItems:"center" }}>
<select style={{...S.input,marginBottom:0,fontSize:"12px"}} value={pb.crop||""} onChange={e=>updPlantback(c.id,pbi,"crop",e.target.value)}>
<option value="">Select crop…</option>
{(getCropList()).filter(cr=>cr!=="Other").map(cr=><option key={cr}>{cr}</option>)}
</select>
<div style={{ position:"relative" }}>
<input style={{...S.input,marginBottom:0,fontSize:"12px",paddingRight:"32px"}} type="number" min="1" placeholder="days" value={pb.days||""} onChange={e=>updPlantback(c.id,pbi,"days",e.target.value)}/>
<span style={{ position:"absolute",right:"6px",top:"50%",transform:"translateY(-50%)",fontSize:"10px",color:T.muted }}>days</span>
</div>
<button onClick={()=>delPlantback(c.id,pbi)} style={{ background:"none",border:"none",cursor:"pointer",color:T.danger,fontSize:"14px" }}>✕</button>
</div>
))}
<button onClick={()=>addPlantback(c.id)} style={{ ...mkBtn("ghost"),fontSize:"11px",padding:"3px 10px",borderColor:"#E0A080",color:"#B05010",marginTop:"2px" }}>+ Add restriction</button>
</div>
</div>
))}
<div style={{ display:"flex",gap:"8px",marginTop:"4px" }}>
<button onClick={()=>add("chemicals",{name:"",type:"",defaultRate:"",unit:"L/ac"})}
style={{ ...mkBtn("ghost"),flex:1,justifyContent:"center",borderColor:"#A8C0E8",color:"#2563EB",fontSize:"12px" }}>
+ Add Chemical
</button>
<button onClick={()=>setPickerOpen(true)}
style={{ ...mkBtn("ghost"),justifyContent:"center",borderColor:"#7A3090",color:"#7A3090",fontSize:"12px",whiteSpace:"nowrap" }}
title="Browse common herbicides, adjuvants, fungicides & insecticides and pick which to add">
📥 Browse & Add Chemicals
</button>
<button onClick={()=>{
if(!window.confirm("Clear all saved chemicals and reload common defaults?")) return;
setItems(p=>({...p, chemicals: COMMON_CHEMICALS_DB.map(c=>({...c,id:genId()}))}));
}}
style={{ ...mkBtn("ghost"),justifyContent:"center",borderColor:"#C04040",color:"#C04040",fontSize:"12px",whiteSpace:"nowrap" }}
title="Wipe saved chemicals and reload from common database">
🔄 Reset Chemicals
</button>
</div>
</div>
)}

{/* ── Fertilizers Tab ── */}
{tab === "fertilizers" && (
<div>
{items.fertilizers.length === 0 && (
<div style={{ textAlign:"center",padding:"20px",color:T.faint,fontSize:"13px",border:`1px dashed ${T.border}`,borderRadius:"6px",marginBottom:"12px" }}>
No fertilizers saved yet. Add your products below.
</div>
)}
{items.fertilizers.map((f, i) => (
<div key={f.id} style={{ background:"#FBF6EC",border:"1px solid #D8C090",borderRadius:"7px",padding:"10px",marginBottom:"8px" }}>
<div style={{ display:"grid",gridTemplateColumns:"1fr 100px 80px 90px 32px",gap:"6px",alignItems:"flex-end" }}>
<div>
{i===0&&<label style={S.label}>Product Name</label>}
<input style={S.input} placeholder="e.g. Urea, CAN-17, ESN" value={f.name||""} onChange={e=>upd("fertilizers",f.id,"name",e.target.value)}/>
</div>
<div>
{i===0&&<label style={S.label}>Analysis</label>}
<input style={S.input} placeholder="e.g. 46-0-0" value={f.analysis||""} onChange={e=>upd("fertilizers",f.id,"analysis",e.target.value)}/>
</div>
<div>
{i===0&&<label style={S.label}>Rate</label>}
<input style={S.input} type="number" step="0.5" placeholder="e.g. 80" value={f.defaultRate||""} onChange={e=>upd("fertilizers",f.id,"defaultRate",e.target.value)}/>
</div>
<div>
{i===0&&<label style={S.label}>Unit</label>}
<select style={S.input} value={f.unit||"lbs/ac"} onChange={e=>upd("fertilizers",f.id,"unit",e.target.value)}>
{UNITS_FERT.map(u=><option key={u}>{u}</option>)}
</select>
</div>
<button onClick={()=>del("fertilizers",f.id)} style={{ ...mkBtn("ghost"),padding:"7px",color:T.danger,border:"none",background:"transparent",fontSize:"15px",alignSelf:"flex-end" }}>✕</button>
</div>
</div>
))}
<button onClick={()=>add("fertilizers",{name:"",analysis:"",defaultRate:"",unit:"lbs/ac"})}
style={{ ...mkBtn("ghost"),width:"100%",justifyContent:"center",borderColor:"#D8C090",color:"#7A6020",fontSize:"12px" }}>
+ Add Fertilizer
</button>
</div>
)}

{/* ── Inoculants Tab ── */}
{tab === "inoculants" && (
<div>
{items.inoculants.length === 0 && (
<div style={{ textAlign:"center",padding:"20px",color:T.faint,fontSize:"13px",border:`1px dashed ${T.border}`,borderRadius:"6px",marginBottom:"12px" }}>
No inoculants saved yet. Add your products below.
</div>
)}
{items.inoculants.map((n, i) => (
<div key={n.id} style={{ background:"#EFF7ED",border:"1px solid #A8CCA4",borderRadius:"7px",padding:"10px",marginBottom:"8px" }}>
<div style={{ display:"grid",gridTemplateColumns:"1fr 140px 32px",gap:"6px",alignItems:"flex-end" }}>
<div>
{i===0&&<label style={S.label}>Product Name</label>}
<input style={S.input} placeholder="e.g. Nodulator PRO, TagTeam, Optimize" value={n.name||""} onChange={e=>upd("inoculants",n.id,"name",e.target.value)}/>
</div>
<div>
{i===0&&<label style={S.label}>Default Rate</label>}
<input style={S.input} type="text" placeholder="e.g. 4 oz/cwt" value={n.defaultRate||""} onChange={e=>upd("inoculants",n.id,"defaultRate",e.target.value)}/>
</div>
<button onClick={()=>del("inoculants",n.id)} style={{ ...mkBtn("ghost"),padding:"7px",color:T.danger,border:"none",background:"transparent",fontSize:"15px",alignSelf:"flex-end" }}>✕</button>
</div>
</div>
))}
<button onClick={()=>add("inoculants",{name:"",defaultRate:""})}
style={{ ...mkBtn("ghost"),width:"100%",justifyContent:"center",borderColor:"#A8CCA4",color:"#2A6A28",fontSize:"12px" }}>
+ Add Inoculant
</button>
</div>
)}

{/* ── Tank Mixes Tab ── */}
{tab === "tankMixPresets" && (
<div>
{items.tankMixPresets.length === 0 && (
<div style={{ textAlign:"center",padding:"20px",color:T.faint,fontSize:"13px",border:`1px dashed ${T.border}`,borderRadius:"6px",marginBottom:"12px" }}>
No presets yet. Create your first tank mix below.
</div>
)}
{items.tankMixPresets.map((preset, pi) => (
<div key={preset.id} style={{ background:"#F6F0FC",border:"1px solid #C0A0D8",borderRadius:"8px",padding:"12px",marginBottom:"12px" }}>
{/* Preset header row */}
<div style={{ display:"flex",gap:"8px",alignItems:"flex-end",marginBottom:"10px",flexWrap:"wrap" }}>
<div style={{ flex:"2 1 160px" }}>
{pi===0&&<label style={S.label}>Preset Name</label>}
<input style={S.input} placeholder='e.g. Pre-spray 2026' value={preset.name} onChange={e=>updPreset(preset.id,"name",e.target.value)}/>
</div>
<div style={{ flex:"1 1 80px" }}>
{pi===0&&<label style={S.label}>Water (gal/ac)</label>}
<input style={S.input} type="number" step="1" placeholder="e.g. 15" value={preset.waterVol||""} onChange={e=>updPreset(preset.id,"waterVol",e.target.value)}/>
</div>
<div style={{ flex:"2 1 140px" }}>
{pi===0&&<label style={S.label}>Target / Purpose</label>}
<input style={S.input} placeholder="e.g. Pre-seed burnoff" value={preset.purpose||""} onChange={e=>updPreset(preset.id,"purpose",e.target.value)}/>
</div>
<button onClick={()=>delPreset(preset.id)} style={{ ...mkBtn("ghost"),padding:"7px",color:T.danger,border:"none",background:"transparent",fontSize:"15px",alignSelf:"flex-end" }}>🗑</button>
</div>
{/* Chemicals in this preset */}
<div style={{ background:"rgba(255,255,255,0.6)",borderRadius:"6px",padding:"10px" }}>
<div style={{ fontSize:"11px",color:"#7A3090",fontWeight:700,textTransform:"uppercase",letterSpacing:"0.08em",marginBottom:"8px" }}>Chemicals in this mix</div>
{preset.chemicals.length===0 && (
<div style={{ fontSize:"12px",color:T.faint,textAlign:"center",padding:"8px" }}>No chemicals yet — add below</div>
)}
{preset.chemicals.map((c,ci) => (
<div key={c.id} style={{ display:"grid",gridTemplateColumns:"1fr 70px 90px 28px",gap:"5px",marginBottom:"6px",alignItems:"flex-end" }}>
<div>
{ci===0&&<label style={S.label}>Chemical</label>}
<select style={S.input} value={c.chemical} onChange={e=>updPresetChem(preset.id,c.id,"chemical",e.target.value)}>
<option value="">Select…</option>
{(items.chemicals||[]).length>0&&<optgroup label="── My Products ──">{items.chemicals.map(ch=><option key={ch.id} value={ch.name}>{ch.name}</option>)}</optgroup>}
<optgroup label="── Common ──">{CHEMICALS.map(ch=><option key={ch}>{ch}</option>)}</optgroup>
<option value="Other">Other (custom)</option>
</select>
{c.chemical==="Other"&&<input style={{...S.input,marginTop:"4px"}} placeholder="Chemical name" value={c.chemicalName||""} onChange={e=>updPresetChem(preset.id,c.id,"chemicalName",e.target.value)}/>}
</div>
<div>
{ci===0&&<label style={S.label}>Rate</label>}
<input style={S.input} type="number" step="0.1" placeholder="e.g. 32" value={c.oz||""} onChange={e=>updPresetChem(preset.id,c.id,"oz",e.target.value)}/>
</div>
<div>
{ci===0&&<label style={S.label}>Unit</label>}
<select style={S.input} value={c.unit||"oz/ac"} onChange={e=>updPresetChem(preset.id,c.id,"unit",e.target.value)}>
{["oz/ac","fl oz/ac","ml/ac","L/ac","lbs/ac","pt/ac","qt/ac","qt/100 gal","g/ac"].map(u=><option key={u}>{u}</option>)}
</select>
</div>
<button onClick={()=>delPresetChem(preset.id,c.id)} style={{ background:"none",border:"none",cursor:"pointer",color:T.danger,fontSize:"14px",alignSelf:"flex-end",paddingBottom:"4px" }}>✕</button>
</div>
))}
<button onClick={()=>addPresetChem(preset.id)} style={{ ...mkBtn("ghost"),width:"100%",justifyContent:"center",borderColor:"#C0A0D8",color:"#7A3090",fontSize:"12px",marginTop:"4px" }}>
+ Add Chemical
</button>
</div>
</div>
))}
{mixAdded&&!speakMix&&<div style={{ fontSize:"12px",color:"#2A5A28",background:"#EEF6EE",border:"1px solid #A8CCA8",borderRadius:"6px",padding:"8px 10px",marginBottom:"8px" }}>✓ Added <strong>{mixAdded}</strong> above. Check it over, then press 💾 Save Products.</div>}
{speakMix ? (
<div style={{ background:"#F6F0FC",border:"2px solid #7A3090",borderRadius:"8px",padding:"12px",marginBottom:"10px" }}>
<div style={{ fontSize:"12px",color:"#7A3090",fontWeight:700,marginBottom:"6px" }}>🎤 Speak a tank mix</div>
<div style={{ fontSize:"12px",color:T.muted,marginBottom:"8px" }}>Say a name, the water, and each product with its rate, like <i>"Burnoff mix, 10 gallons, Roundup at 0.67 litres and Heat at 20 grams."</i></div>
{canListen&&<button onClick={()=>voice.toggle(t=>setSpeakMix(m=>({...m,text:t})))} style={{ ...mkBtn("primary", voice.listening?T.danger:"#7A3090"),width:"100%",justifyContent:"center",marginBottom:"8px" }}>{voice.listening?"● Listening… tap to stop":"🎤 Tap to talk"}</button>}
<textarea style={{...S.input,minHeight:"70px",resize:"vertical"}} value={speakMix.text} onChange={e=>setSpeakMix(m=>({...m,text:e.target.value}))} placeholder={canListen?"What you say shows up here. You can fix it before going on.":"Voice isn't available in this browser. Type the mix instead."}/>
{speakMix.msg&&<div style={{ fontSize:"12px",color:T.danger,margin:"6px 0" }}>{speakMix.msg}</div>}
<div style={{ display:"flex",gap:"8px",marginTop:"8px" }}>
<button onClick={()=>{voice.stop();setSpeakMix(null);}} style={{ ...mkBtn("ghost"),flex:1,justifyContent:"center" }}>Cancel</button>
<button onClick={createSpokenMix} disabled={speakMix.busy||!speakMix.text.trim()} style={{ ...mkBtn("primary","#7A3090"),flex:2,justifyContent:"center",opacity:speakMix.busy||!speakMix.text.trim()?0.6:1 }}>{speakMix.busy?"Reading the mix…":"Create mix →"}</button>
</div>
</div>
) : (
<button onClick={()=>{setSpeakMix({text:"",busy:false,msg:""});if(canListen) voice.toggle(t=>setSpeakMix(m=>({...m,text:t})));}} style={{ ...mkBtn("primary","#7A3090"),width:"100%",justifyContent:"center",fontSize:"13px",marginBottom:"8px" }}>
🎤 Speak a tank mix
</button>
)}
<button onClick={addPreset} style={{ ...mkBtn("ghost"),width:"100%",justifyContent:"center",borderColor:"#C0A0D8",color:"#7A3090",fontSize:"12px" }}>
+ New Preset Tank Mix
</button>
</div>
)}

{/* Footer */}
<div style={{ display:"flex",gap:"8px",justifyContent:"flex-end",marginTop:"20px",paddingTop:"16px",borderTop:`1px solid ${T.border}` }}>
<button style={mkBtn("ghost")} onClick={onClose}>Cancel</button>
<button style={mkBtn("primary", T.brand)} onClick={save}>💾 Save Products</button>
</div>
</div>
{pickerOpen && (
<ChemicalPickerModal
existingNames={new Set(items.chemicals.map(c=>c.name))}
onAdd={toAdd => { setItems(p=>({...p, chemicals:[...p.chemicals,...toAdd]})); setPickerOpen(false); }}
onClose={()=>setPickerOpen(false)}
/>
)}
</div>
);
}
