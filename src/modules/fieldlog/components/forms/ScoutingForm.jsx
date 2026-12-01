import { DISEASE_LIST, GROWTH_STAGES, INSECT_LIST, RATING_3, RATING_5, WEED_SPECIES } from "../../constants.js";
import { S, T, mkBtn } from "../../theme.js";
import { genId } from "../../utils.js";

export function ScoutingForm({v,set}){
const weeds = v.weeds || [];
const diseases = v.diseases || [];
const insects = v.insects || [];

const addWeed = ()=>set({...v,weeds: [...weeds, {id:genId(),species:"",pressure:"3 — Moderate / Fair",location:""}]});
const updWeed = (id,f,val)=>set({...v,weeds: weeds.map(x=>x.id===id?{...x,[f]:val}:x)});
const delWeed = (id)=>set({...v,weeds: weeds.filter(x=>x.id!==id)});

const addDisease = ()=>set({...v,diseases:[...diseases,{id:genId(),disease:"",severity:"Low",affectedArea:""}]});
const updDisease = (id,f,val)=>set({...v,diseases:diseases.map(x=>x.id===id?{...x,[f]:val}:x)});
const delDisease = (id)=>set({...v,diseases:diseases.filter(x=>x.id!==id)});

const addInsect = ()=>set({...v,insects: [...insects, {id:genId(),insect:"",pressure:"Low",count:""}]});
const updInsect = (id,f,val)=>set({...v,insects: insects.map(x=>x.id===id?{...x,[f]:val}:x)});
const delInsect = (id)=>set({...v,insects: insects.filter(x=>x.id!==id)});

const secStyle = (bg,border,headColor)=>({background:bg,border:`1px solid ${border}`,borderRadius:"8px",padding:"14px",marginBottom:"14px"});
const rowStyle = (bg,border)=>({background:bg,border:`1px solid ${border}`,borderRadius:"7px",padding:"11px",marginBottom:"8px"});
const addBtn = (col)=>({...mkBtn("ghost"),padding:"4px 10px",fontSize:"12px",borderColor:col,color:col});
const emptyBox = {textAlign:"center",padding:"12px",color:T.faint,fontSize:"13px",border:`1px dashed ${T.border}`,borderRadius:"6px"};

return(
<div>

{/* ── Crop Status ── */}
<div style={secStyle("#F8F4EC","#E0CFA0")}>
<p style={{margin:"0 0 12px",fontSize:"11px",color:"#7A6020",textTransform:"uppercase",letterSpacing:"0.9px",fontWeight:700}}>🌿 Crop Status</p>
<div style={S.g2}>
<div style={S.row}>
<label style={S.label}>Growth Stage</label>
<select style={S.input} value={v.growthStage||""} onChange={e=>set({...v,growthStage:e.target.value})}>
<option value="">Select stage…</option>
{GROWTH_STAGES.map(s=><option key={s}>{s}</option>)}
</select>
</div>
<div style={S.row}>
<label style={S.label}>Crop Health Rating</label>
<select style={S.input} value={v.cropHealth||""} onChange={e=>set({...v,cropHealth:e.target.value})}>
<option value="">Select rating…</option>
{RATING_5.map(r=><option key={r}>{r}</option>)}
</select>
</div>
</div>
<div style={S.g2}>
<div style={S.row}>
<label style={S.label}>Stand Density</label>
<select style={S.input} value={v.standDensity||""} onChange={e=>set({...v,standDensity:e.target.value})}>
<option value="">Select…</option>
{["Excellent (uniform, thick)","Good (minor gaps)","Fair (patchy)","Poor (thin / failed areas)"].map(o=><option key={o}>{o}</option>)}
</select>
</div>
<div style={S.row}>
<label style={S.label}>Estimated Yield Potential</label>
<input style={S.input} type="text" placeholder="e.g. 45 bu/ac, above avg" value={v.yieldPotential||""} onChange={e=>set({...v,yieldPotential:e.target.value})}/>
</div>
</div>
</div>

{/* ── Weed Pressure ── */}
<div style={secStyle("#FDF8F0","#E8C880")}>
<div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:"10px"}}>
<p style={{margin:0,fontSize:"11px",color:"#8A6010",textTransform:"uppercase",letterSpacing:"0.9px",fontWeight:700}}>🌿 Weed Pressure</p>
<button style={addBtn("#C09030")} onClick={addWeed}>+ Add Weed</button>
</div>
<div style={S.g2}>
<div style={S.row}>
<label style={S.label}>Overall Weed Pressure</label>
<select style={S.input} value={v.weedPressure||""} onChange={e=>set({...v,weedPressure:e.target.value})}>
<option value="">Select…</option>{RATING_3.map(r=><option key={r}>{r}</option>)}
</select>
</div>
<div style={S.row}>
<label style={S.label}>Economic Threshold Reached?</label>
<select style={S.input} value={v.weedThreshold||""} onChange={e=>set({...v,weedThreshold:e.target.value})}>
<option value="">Select…</option>
{["No — monitor only","Approaching threshold","Yes — action required"].map(o=><option key={o}>{o}</option>)}
</select>
</div>
</div>
{weeds.length===0&&<div style={emptyBox}>Click "+ Add Weed" to log specific species</div>}
{weeds.map((w,i)=>(
<div key={w.id} style={rowStyle("#FFFFFF","#E8C880")}>
<div style={{display:"flex",gap:"8px",alignItems:"flex-end",flexWrap:"wrap"}}>
<div style={{flex:"2 1 140px"}}>
<label style={S.label}>Species #{i+1}</label>
<select style={S.input} value={w.species} onChange={e=>updWeed(w.id,"species",e.target.value)}>
<option value="">Select species…</option>{WEED_SPECIES.map(s=><option key={s}>{s}</option>)}
</select>
{w.species==="Other"&&<input style={{...S.input,marginTop:"5px"}} type="text" placeholder="Species name" value={w.speciesName||""} onChange={e=>updWeed(w.id,"speciesName",e.target.value)}/>}
</div>
<div style={{flex:"1 1 100px"}}>
<label style={S.label}>Pressure</label>
<select style={S.input} value={w.pressure} onChange={e=>updWeed(w.id,"pressure",e.target.value)}>
{RATING_3.map(r=><option key={r}>{r}</option>)}
</select>
</div>
<div style={{flex:"1 1 120px"}}>
<label style={S.label}>Location in Field</label>
<input style={S.input} type="text" placeholder="e.g. NW corner" value={w.location} onChange={e=>updWeed(w.id,"location",e.target.value)}/>
</div>
<button style={{...mkBtn("ghost"),padding:"7px 9px",color:T.danger,border:"none",background:"transparent",fontSize:"16px"}} onClick={()=>delWeed(w.id)}>✕</button>
</div>
</div>
))}
</div>

{/* ── Disease Pressure ── */}
<div style={secStyle("#FDF0F0","#E8B0A0")}>
<div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:"10px"}}>
<p style={{margin:0,fontSize:"11px",color:"#8A2010",textTransform:"uppercase",letterSpacing:"0.9px",fontWeight:700}}>🦠 Disease Pressure</p>
<button style={addBtn("#C04030")} onClick={addDisease}>+ Add Disease</button>
</div>
{diseases.length===0&&<div style={emptyBox}>Click "+ Add Disease" to log observations</div>}
{diseases.map((d,i)=>(
<div key={d.id} style={rowStyle("#FFFFFF","#E8B0A0")}>
<div style={{display:"flex",gap:"8px",alignItems:"flex-end",flexWrap:"wrap"}}>
<div style={{flex:"2 1 140px"}}>
<label style={S.label}>Disease #{i+1}</label>
<select style={S.input} value={d.disease} onChange={e=>updDisease(d.id,"disease",e.target.value)}>
<option value="">Select disease…</option>{DISEASE_LIST.map(x=><option key={x}>{x}</option>)}
</select>
{d.disease==="Other"&&<input style={{...S.input,marginTop:"5px"}} type="text" placeholder="Disease name" value={d.diseaseName||""} onChange={e=>updDisease(d.id,"diseaseName",e.target.value)}/>}
</div>
<div style={{flex:"1 1 90px"}}>
<label style={S.label}>Severity</label>
<select style={S.input} value={d.severity} onChange={e=>updDisease(d.id,"severity",e.target.value)}>
{RATING_3.map(r=><option key={r}>{r}</option>)}
</select>
</div>
<div style={{flex:"1 1 110px"}}>
<label style={S.label}>% Field Affected</label>
<input style={S.input} type="text" placeholder="e.g. 10%, patchy" value={d.affectedArea} onChange={e=>updDisease(d.id,"affectedArea",e.target.value)}/>
</div>
<button style={{...mkBtn("ghost"),padding:"7px 9px",color:T.danger,border:"none",background:"transparent",fontSize:"16px"}} onClick={()=>delDisease(d.id)}>✕</button>
</div>
</div>
))}
</div>

{/* ── Insect Pressure ── */}
<div style={secStyle("#F5F0FC","#C8A8E0")}>
<div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:"10px"}}>
<p style={{margin:0,fontSize:"11px",color:"#5A2080",textTransform:"uppercase",letterSpacing:"0.9px",fontWeight:700}}>🐛 Insect Pressure</p>
<button style={addBtn("#7A40A0")} onClick={addInsect}>+ Add Insect</button>
</div>
{insects.length===0&&<div style={emptyBox}>Click "+ Add Insect" to log observations</div>}
{insects.map((n,i)=>(
<div key={n.id} style={rowStyle("#FFFFFF","#C8A8E0")}>
<div style={{display:"flex",gap:"8px",alignItems:"flex-end",flexWrap:"wrap"}}>
<div style={{flex:"2 1 140px"}}>
<label style={S.label}>Insect #{i+1}</label>
<select style={S.input} value={n.insect} onChange={e=>updInsect(n.id,"insect",e.target.value)}>
<option value="">Select insect…</option>{INSECT_LIST.map(x=><option key={x}>{x}</option>)}
</select>
{n.insect==="Other"&&<input style={{...S.input,marginTop:"5px"}} type="text" placeholder="Insect name" value={n.insectName||""} onChange={e=>updInsect(n.id,"insectName",e.target.value)}/>}
</div>
<div style={{flex:"1 1 90px"}}>
<label style={S.label}>Pressure</label>
<select style={S.input} value={n.pressure} onChange={e=>updInsect(n.id,"pressure",e.target.value)}>
{RATING_3.map(r=><option key={r}>{r}</option>)}
</select>
</div>
<div style={{flex:"1 1 110px"}}>
<label style={S.label}>Count / Density</label>
<input style={S.input} type="text" placeholder="e.g. 3/ft², 12/plant" value={n.count} onChange={e=>updInsect(n.id,"count",e.target.value)}/>
</div>
<button style={{...mkBtn("ghost"),padding:"7px 9px",color:T.danger,border:"none",background:"transparent",fontSize:"16px"}} onClick={()=>delInsect(n.id)}>✕</button>
</div>
</div>
))}
</div>

{/* ── Soil & Organic Matter ── */}
<div style={secStyle("#F0F5F0","#A0C8A0")}>
<p style={{margin:"0 0 12px",fontSize:"11px",color:"#2A5020",textTransform:"uppercase",letterSpacing:"0.9px",fontWeight:700}}>🌍 Soil Observations</p>
<div style={S.g2}>
<div style={S.row}>
<label style={S.label}>Organic Matter</label>
<input style={S.input} type="text" placeholder="e.g. 4.2%, High" value={v.organicMatter||""} onChange={e=>set({...v,organicMatter:e.target.value})}/>
</div>
<div style={S.row}>
<label style={S.label}>Soil Moisture</label>
<select style={S.input} value={v.soilMoisture||""} onChange={e=>set({...v,soilMoisture:e.target.value})}>
<option value="">Select…</option>
{["Dry / Drought stress","Below average","Average","Above average","Saturated / Wet"].map(o=><option key={o}>{o}</option>)}
</select>
</div>
<div style={S.row}>
<label style={S.label}>Soil Compaction</label>
<select style={S.input} value={v.soilCompaction||""} onChange={e=>set({...v,soilCompaction:e.target.value})}>
<option value="">Select…</option>{RATING_3.map(r=><option key={r}>{r}</option>)}
</select>
</div>
<div style={S.row}>
<label style={S.label}>Soil pH (if known)</label>
<input style={S.input} type="text" placeholder="e.g. 7.2" value={v.soilPH||""} onChange={e=>set({...v,soilPH:e.target.value})}/>
</div>
</div>
<div style={S.row}>
<label style={S.label}>Soil Observations</label>
<textarea style={{...S.input,height:"56px",resize:"vertical"}} placeholder="Salinity patches, erosion, crusting, tile issues…" value={v.soilNotes||""} onChange={e=>set({...v,soilNotes:e.target.value})}/>
</div>
</div>

{/* ── Recommended Action ── */}
<div style={S.row}>
<label style={S.label}>Recommended Action</label>
<select style={S.input} value={v.recommendedAction||""} onChange={e=>set({...v,recommendedAction:e.target.value})}>
<option value="">Select…</option>
{["No action required — monitor","Scout again in 5-7 days","Apply herbicide","Apply fungicide","Apply insecticide","Apply fertilizer","Soil test recommended","Other — see notes"].map(o=><option key={o}>{o}</option>)}
</select>
</div>

</div>
);
}
