import { useState } from "react";
import { SavePrompt } from "./SavePrompt.jsx";
import { CROPS, FERT_BLENDS, PULSE_CROPS } from "../../constants.js";
import { S, T, mkBtn } from "../../theme.js";
import { genId } from "../../utils.js";

export function SeedingForm({v,set,products={},onAddProduct,cropList=CROPS}){
const mySeeds = products.seeds || [];
const myFerts = products.fertilizers || [];
const myInocs = products.inoculants || [];
// When a saved seed is picked, auto-fill rate
const pickSeed = (cropId, seedName) => {
const found = mySeeds.find(s => s.name === seedName);
const newRate = found?.defaultRate || "";
const newUnit = found?.unit || "lbs/ac";
set({...v, crops: (v.crops||[]).map(c => c.id === cropId
? {...c, variety: seedName, seedRate: newRate || c.seedRate}
: c
)});
};
// When a saved fertilizer is picked, auto-fill rate
const pickFert = (fertId, fertName) => {
const found = myFerts.find(f => f.name === fertName);
set({...v, ferts: (v.ferts||[]).map(f => f.id === fertId
? {...f, blend: fertName, rate: found?.defaultRate || f.rate}
: f
)});
};
// ── Save-to-products prompts ──
const [sp, setSP] = useState({seeds:{}, ferts:{}, inocs:{}});
const dismiss = (cat,id) => setSP(p=>({...p,[cat]:{...p[cat],[id]:"dismissed"}}));
const asking = (cat,id) => setSP(p=>({...p,[cat]:{...p[cat],[id]:"asking"}}));
const addProduct = (cat, item) => { if(onAddProduct) onAddProduct(cat, item); dismiss(cat, item._id); };

// ── Crops (multiple for double-crop) ──
const crops = v.crops || (v.crop ? [{id:genId(),crop:v.crop,seedRate:v.seedRate||"",totalSeed:v.totalSeed||""}] : [{id:genId(),crop:"",seedRate:"",totalSeed:""}]);
const addCrop = ()=>set({...v,crops:[...crops,{id:genId(),crop:"",seedRate:"",totalSeed:""}]});
const updCrop = (id,f,val)=>set({...v,crops:crops.map(c=>c.id===id?{...c,[f]:val}:c)});
const delCrop = (id)=>set({...v,crops:crops.filter(c=>c.id!==id)});

// ── Fertilizers (multiple products) ──
const ferts = v.ferts || (v.fertBlend ? [{id:genId(),blend:v.fertBlend,custom:v.fertCustom||"",rate:v.fertRate||"",total:v.totalFert||"",placement:"Seed-placed"}] : []);
const addFert = ()=>set({...v,ferts:[...ferts,{id:genId(),blend:"",custom:"",rate:"",total:"",placement:"Seed-placed"}]});
const updFert = (id,f,val)=>set({...v,ferts:ferts.map(x=>x.id===id?{...x,[f]:val}:x)});
const delFert = (id)=>set({...v,ferts:ferts.filter(x=>x.id!==id)});

// ── Inoculants (multiple products) ──
const inoculants = v.inoculants || (v.inoculantProduct ? [{id:genId(),product:v.inoculantProduct,rate:v.inoculantRate||""}] : []);
const addInoculant = ()=>set({...v,inoculants:[...inoculants,{id:genId(),product:"",rate:""}]});
const updInoculant = (id,f,val)=>set({...v,inoculants:inoculants.map(x=>x.id===id?{...x,[f]:val}:x)});
const delInoculant = (id)=>set({...v,inoculants:inoculants.filter(x=>x.id!==id)});

const hasPulse = crops.some(c=>PULSE_CROPS.includes(c.crop));
const PLACEMENTS = ["Seed-placed","Side-band","Mid-row band","Broadcast","In-furrow"];

return(
<div>
{/* ── Crops ── */}
<div style={{background:"#F8F4EC",border:`1px solid #E0CFA0`,borderRadius:"8px",padding:"14px",marginBottom:"14px"}}>
<div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:"10px"}}>
<p style={{margin:0,fontSize:"11px",color:"#7A6020",textTransform:"uppercase",letterSpacing:"0.9px",fontWeight:700}}>🌱 Crop(s) Seeded</p>
<button style={{...mkBtn("ghost"),padding:"7px 12px",fontSize:"13px",borderColor:"#C0A040",color:"#7A6020"}} onClick={addCrop}>+ Add Crop</button>
</div>
{crops.map((c,i)=>(
<div key={c.id} style={{background:"#FFFFFF",border:`1px solid #E0CFA0`,borderRadius:"7px",padding:"11px",marginBottom:"8px"}}>
<div style={{display:"flex",gap:"8px",alignItems:"flex-end",flexWrap:"wrap"}}>
<div style={{flex:"2 1 150px"}}>
<label style={S.label}>{crops.length>1?`Crop #${i+1}`:"Crop"} *</label>
<select style={S.input} value={c.crop} onChange={e=>updCrop(c.id,"crop",e.target.value)}>
<option value="">Select crop…</option>{cropList.map(cr=><option key={cr}>{cr}</option>)}
</select>
{mySeeds.filter(s=>!s.cropType||s.cropType===c.crop).length>0&&(
<select style={{...S.input,marginTop:"5px",fontSize:"11px",color:T.brand}}
value={c.variety||""} onChange={e=>pickSeed(c.id,e.target.value)}>
<option value="">📦 Pick saved variety…</option>
{mySeeds.filter(s=>!s.cropType||s.cropType===c.crop).map(s=>(
<option key={s.id} value={s.name}>{s.name} {s.defaultRate?`(${s.defaultRate} ${s.unit})`:""}</option>
))}
</select>
)}
{/* Variety text input — always available */}
<input style={{...S.input,marginTop:"5px"}} type="text" placeholder="Variety / brand (optional)"
value={c.variety||""}
onChange={e=>{
updCrop(c.id,"variety",e.target.value);
if(sp.seeds[c.id]==="dismissed") setSP(p=>({...p,seeds:{...p.seeds,[c.id]:undefined}}));
}}
/>
{/* Save prompt — show when variety typed and not already in saved seeds */}
{(c.variety||"").trim().length>1 && !mySeeds.find(s=>s.name===c.variety) && (
<SavePrompt
name={c.variety}
dismissed={sp.seeds[c.id]==="dismissed"}
onYes={()=>addProduct("seeds",{_id:c.id, name:c.variety, cropType:c.crop, defaultRate:c.seedRate||"", unit:"lbs/ac"})}
onNo={()=>dismiss("seeds",c.id)}
/>
)}
</div>
<div style={{flex:"1 1 90px"}}>
<label style={S.label}>Rate (lbs/ac)</label>
<input style={S.input} type="number" step="0.1" placeholder="e.g. 90" value={c.seedRate} onChange={e=>updCrop(c.id,"seedRate",e.target.value)}/>
</div>
<div style={{flex:"1 1 90px"}}>
<label style={S.label}>Total (lbs)</label>
<input style={S.input} type="number" step="1" placeholder="e.g. 14400" value={c.totalSeed} onChange={e=>updCrop(c.id,"totalSeed",e.target.value)}/>
</div>
{crops.length>1&&<button style={{...mkBtn("ghost"),padding:"7px 9px",color:T.danger,border:"none",background:"transparent",fontSize:"16px"}} onClick={()=>delCrop(c.id)}>✕</button>}
</div>
</div>
))}
</div>

{/* ── Fertilizers ── */}
<div style={{background:"#FBF6EC",border:`1px solid #E0CFA0`,borderRadius:"8px",padding:"14px",marginBottom:"14px"}}>
<div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:"10px"}}>
<p style={{margin:0,fontSize:"11px",color:T.muted,textTransform:"uppercase",letterSpacing:"0.9px",fontWeight:700}}>⚗️ Fertilizer Products</p>
<button style={{...mkBtn("ghost"),padding:"7px 12px",fontSize:"13px",borderColor:"#C0A040",color:"#7A6020"}} onClick={addFert}>+ Add Fertilizer</button>
</div>
{ferts.length===0&&<div style={{textAlign:"center",padding:"14px",color:T.faint,fontSize:"13px",border:`1px dashed ${T.border}`,borderRadius:"6px"}}>Click "+ Add Fertilizer" to log products applied</div>}
{ferts.map((f,i)=>(
<div key={f.id} style={{background:"#FFFFFF",border:`1px solid #E0CFA0`,borderRadius:"7px",padding:"11px",marginBottom:"8px"}}>
<div style={{display:"flex",gap:"8px",alignItems:"flex-end",flexWrap:"wrap"}}>
<div style={{flex:"2 1 150px"}}>
<label style={S.label}>Product #{i+1}</label>
<select style={S.input} value={f.blend} onChange={e=>{ pickFert(f.id,e.target.value); setSP(p=>({...p,ferts:{...p.ferts,[f.id]:undefined}})); }}>
<option value="">Select product…</option>
{myFerts.length>0&&<optgroup label="── My Products ──">{myFerts.map(mf=><option key={mf.id} value={mf.name}>{mf.name}{mf.analysis?` (${mf.analysis})`:""}</option>)}</optgroup>}
<optgroup label="── Standard Blends ──">{FERT_BLENDS.map(b=><option key={b}>{b}</option>)}</optgroup>
</select>
{/* Offer to save standard blend to My Products */}
{f.blend && f.blend!=="Custom Blend" && f.blend!=="" && !myFerts.find(mf=>mf.name===f.blend) && (
<SavePrompt
name={f.blend}
dismissed={sp.ferts[f.id]==="dismissed"}
onYes={()=>addProduct("fertilizers",{_id:f.id, name:f.blend, analysis:f.blend.split(" ")[0]||"", defaultRate:f.rate||"", unit:"lbs/ac"})}
onNo={()=>dismiss("ferts",f.id)}
/>
)}
{f.blend==="Custom Blend"&&(
<div>
<input style={{...S.input,marginTop:"6px"}} type="text" placeholder="e.g. 16-20-10-5S"
value={f.custom}
onChange={e=>{
updFert(f.id,"custom",e.target.value);
if(sp.ferts[f.id]==="dismissed") setSP(p=>({...p,ferts:{...p.ferts,[f.id]:undefined}}));
}}
/>
<SavePrompt
name={f.custom}
dismissed={sp.ferts[f.id]==="dismissed"}
onYes={()=>addProduct("fertilizers",{_id:f.id, name:f.custom, analysis:"", defaultRate:f.rate||"", unit:"lbs/ac"})}
onNo={()=>dismiss("ferts",f.id)}
/>
</div>
)}
</div>
<div style={{flex:"1 1 80px"}}>
<label style={S.label}>Rate (lbs/ac)</label>
<input style={S.input} type="number" step="0.1" placeholder="e.g. 40" value={f.rate} onChange={e=>updFert(f.id,"rate",e.target.value)}/>
</div>
<div style={{flex:"1 1 80px"}}>
<label style={S.label}>Total (lbs)</label>
<input style={S.input} type="number" step="1" placeholder="e.g. 6400" value={f.total} onChange={e=>updFert(f.id,"total",e.target.value)}/>
</div>
<div style={{flex:"1 1 110px"}}>
<label style={S.label}>Placement</label>
<select style={S.input} value={f.placement} onChange={e=>updFert(f.id,"placement",e.target.value)}>
{PLACEMENTS.map(p=><option key={p}>{p}</option>)}
</select>
</div>
<button style={{...mkBtn("ghost"),padding:"7px 9px",color:T.danger,border:"none",background:"transparent",fontSize:"16px"}} onClick={()=>delFert(f.id)}>✕</button>
</div>
</div>
))}
</div>

{/* ── Inoculants — always available, not just for peas ── */}
<div style={{background:"#EFF7ED",border:`1px solid #A8CCA4`,borderRadius:"8px",padding:"14px",marginBottom:"14px"}}>
<div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:"10px"}}>
<p style={{margin:0,fontSize:"11px",color:"#2A6A28",textTransform:"uppercase",letterSpacing:"0.9px",fontWeight:700}}>🧪 Inoculant / Seed Treatment</p>
<button style={{...mkBtn("ghost"),padding:"7px 12px",fontSize:"13px",borderColor:"#80B87C",color:"#2A6A28"}} onClick={addInoculant}>+ Add Inoculant</button>
</div>
{inoculants.length===0&&<div style={{textAlign:"center",padding:"14px",color:T.faint,fontSize:"13px",border:`1px dashed #C0DCC0`,borderRadius:"6px"}}>{hasPulse?"Pulse crop detected — ":""}Click "+ Add Inoculant" to log treatments</div>}
{inoculants.map((n,i)=>(
<div key={n.id} style={{background:"#FFFFFF",border:`1px solid #A8CCA4`,borderRadius:"7px",padding:"11px",marginBottom:"8px"}}>
<div style={{display:"flex",gap:"8px",alignItems:"flex-end",flexWrap:"wrap"}}>
<div style={{flex:"2 1 180px"}}>
<label style={S.label}>Product #{i+1}</label>
{myInocs.length>0&&(
<select style={{...S.input,marginBottom:"6px"}} value="" onChange={e=>{
const val=e.target.value;
if(!val) return;
const saved=myInocs.find(mi=>mi.name===val);
updInoculant(n.id,"product",val);
if(saved && saved.defaultRate) updInoculant(n.id,"rate",saved.defaultRate);
if(sp.inocs[n.id]==="dismissed") setSP(p=>({...p,inocs:{...p.inocs,[n.id]:undefined}}));
}}>
<option value="">── Pick from My Products (or type below) ──</option>
{myInocs.map(mi=><option key={mi.id} value={mi.name}>{mi.name}</option>)}
</select>
)}
<div>
<input style={S.input} type="text" placeholder="e.g. Nodulator PRO, TagTeam, Optimize"
value={n.product}
onChange={e=>{
updInoculant(n.id,"product",e.target.value);
if(sp.inocs[n.id]==="dismissed") setSP(p=>({...p,inocs:{...p.inocs,[n.id]:undefined}}));
}}
/>
<SavePrompt
name={n.product}
dismissed={sp.inocs[n.id]==="dismissed"}
onYes={()=>addProduct("inoculants",{_id:n.id, name:n.product, defaultRate:n.rate||""})}
onNo={()=>dismiss("inocs",n.id)}
/>
</div>
</div>
<div style={{flex:"1 1 120px"}}>
<label style={S.label}>Rate</label>
<input style={S.input} type="text" placeholder="e.g. 4 oz/cwt" value={n.rate} onChange={e=>updInoculant(n.id,"rate",e.target.value)}/>
</div>
<button style={{...mkBtn("ghost"),padding:"7px 9px",color:T.danger,border:"none",background:"transparent",fontSize:"16px"}} onClick={()=>delInoculant(n.id)}>✕</button>
</div>
</div>
))}
</div>

{/* ── Equipment ── */}
<div style={S.g2}>
<div style={S.row}><label style={S.label}>Seeder / Equipment</label><input style={S.input} type="text" placeholder="e.g. JD 1910 Air Cart" value={v.equipment||""} onChange={e=>set({...v,equipment:e.target.value})}/></div>
<div style={S.row}><label style={S.label}>Seeding Depth (in)</label><input style={S.input} type="number" step="0.25" placeholder="e.g. 1.5" value={v.depth||""} onChange={e=>set({...v,depth:e.target.value})}/></div>
</div>
</div>
);
}
