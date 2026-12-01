import { useState } from "react";
import { COMMON_CHEMICALS_DB } from "../chemicalsDb.js";
import { CHEM_TYPES } from "../constants.js";
import { mkBtn } from "../theme.js";
import { genId } from "../utils.js";

// ── Settings Modal ────────────────────────────────────────────────────

// ── Chemical Picker Modal ──────────────────────────────────────────────
// Browsable, checkbox-select version of "Load Common Chemicals" — the whole
// COMMON_CHEMICALS_DB list (herbicides, adjuvants, fungicides, insecticides)
// grouped by type with a search box, so the grower can pick exactly which
// ones to add instead of getting every entry dumped in at once.
export function ChemicalPickerModal({ existingNames, onAdd, onClose }) {
const [query, setQuery] = useState("");
const [checked, setChecked] = useState(() => new Set());

const available = COMMON_CHEMICALS_DB.filter(c => !existingNames.has(c.name));
const q = query.trim().toLowerCase();
const filtered = q ? available.filter(c => c.name.toLowerCase().includes(q) || c.type.toLowerCase().includes(q)) : available;

const groups = CHEM_TYPES.filter(t=>t!=="Other").map(type => ({
type,
items: filtered.filter(c => c.type === type),
})).filter(g => g.items.length > 0);

const toggle = (name) => setChecked(p => { const n = new Set(p); n.has(name) ? n.delete(name) : n.add(name); return n; });
const toggleGroup = (items, allOn) => setChecked(p => {
const n = new Set(p);
items.forEach(c => allOn ? n.delete(c.name) : n.add(c.name));
return n;
});

const doAdd = () => {
const toAdd = COMMON_CHEMICALS_DB.filter(c => checked.has(c.name)).map(c => ({...c, id: genId()}));
if(toAdd.length === 0) { onClose(); return; }
onAdd(toAdd);
};

const TYPE_COLOR = { Herbicide:"#2563EB", Adjuvant:"#7A3090", Fungicide:"#C07010", Insecticide:"#C04040" };

return (
<div style={{ position:"fixed",inset:0,background:"rgba(0,0,0,0.6)",zIndex:410,display:"flex",alignItems:"flex-start",justifyContent:"center",padding:"20px 12px",overflowY:"auto" }}>
<div style={{ background:"#FDFAF4",border:"1px solid #D8C090",borderRadius:"12px",width:"100%",maxWidth:"640px",padding:"22px",marginTop:"10px",maxHeight:"90vh",display:"flex",flexDirection:"column" }}>
<div style={{ display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:"10px" }}>
<h3 style={{ fontFamily:"'Playfair Display',serif",fontSize:"18px",color:"#7A3090",margin:0 }}>📥 Add Common Chemicals</h3>
<button style={{ background:"none",border:"none",cursor:"pointer",fontSize:"16px",color:"#888" }} onClick={onClose}>✕</button>
</div>
<div style={{ fontSize:"12px",color:"#7A6858",marginBottom:"10px" }}>
Herbicides, adjuvants, fungicides & insecticides — generic name shown with the common brand name. Check the ones you want, then add.
</div>
<input
type="text" placeholder="🔍 Search by name or type…" value={query} onChange={e=>setQuery(e.target.value)}
style={{ width:"100%",boxSizing:"border-box",padding:"8px 10px",fontSize:"13px",border:"1px solid #D8C090",borderRadius:"6px",marginBottom:"12px",fontFamily:"inherit" }}
/>
<div style={{ overflowY:"auto",flex:1,paddingRight:"4px" }}>
{groups.length === 0 && (
<div style={{ textAlign:"center",padding:"20px",color:"#A89880",fontSize:"13px" }}>
{available.length===0 ? "Every common chemical is already in your list." : "No matches."}
</div>
)}
{groups.map(g => {
const allOn = g.items.every(c => checked.has(c.name));
return (
<div key={g.type} style={{ marginBottom:"14px" }}>
<div style={{ display:"flex",alignItems:"center",justifyContent:"space-between",borderBottom:`1px solid ${TYPE_COLOR[g.type]}33`,paddingBottom:"4px",marginBottom:"6px" }}>
<span style={{ fontSize:"12px",fontWeight:700,color:TYPE_COLOR[g.type],textTransform:"uppercase",letterSpacing:"0.06em" }}>{g.type} ({g.items.length})</span>
<button onClick={()=>toggleGroup(g.items, allOn)} style={{ background:"none",border:"none",cursor:"pointer",fontSize:"11px",color:TYPE_COLOR[g.type],textDecoration:"underline",fontFamily:"inherit" }}>
{allOn ? "Unselect all" : "Select all"}
</button>
</div>
{g.items.map(c => (
<label key={c.name} style={{ display:"flex",alignItems:"center",gap:"8px",padding:"5px 6px",borderRadius:"5px",cursor:"pointer",fontSize:"13px",background:checked.has(c.name)?`${TYPE_COLOR[g.type]}14`:"transparent" }}>
<input type="checkbox" checked={checked.has(c.name)} onChange={()=>toggle(c.name)} style={{ accentColor:TYPE_COLOR[g.type],width:"14px",height:"14px",flexShrink:0 }}/>
<span>{c.name}</span>
</label>
))}
</div>
);
})}
</div>
<div style={{ display:"flex",gap:"8px",marginTop:"14px",paddingTop:"12px",borderTop:"1px solid #E8DCC4" }}>
<button onClick={onClose} style={{ ...mkBtn("ghost"),flex:1,justifyContent:"center",fontSize:"13px" }}>Cancel</button>
<button onClick={doAdd} disabled={checked.size===0} style={{ ...mkBtn("primary"),flex:1,justifyContent:"center",fontSize:"13px",opacity:checked.size===0?0.5:1,background:"#7A3090",borderColor:"#7A3090" }}>
Add {checked.size>0?checked.size:""} Selected
</button>
</div>
</div>
</div>
);
}
