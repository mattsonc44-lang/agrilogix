import { useState } from "react";
import { FIREBASE_URL } from "../../../../core/config.js";
import { ALL_CROPS } from "../../constants.js";
import { apBase } from "../../utils.js";

// ── Manage Crops Modal ────────────────────────────────────────────────────────
export function ManageCropsModal({ tenantId, token, farmId, tenantCrops, onSave, onClose }) {
  const [crops, setCrops] = useState(tenantCrops.length > 0 ? [...tenantCrops] : [...ALL_CROPS]);
  const [newCrop, setNewCrop] = useState("");
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");

  const add = () => {
    const name = newCrop.trim();
    if (!name) return;
    if (crops.find(c => c.toLowerCase() === name.toLowerCase())) { setErr("Crop already exists"); return; }
    setCrops(p => [...p, name]);
    setNewCrop(""); setErr("");
  };

  const remove = (c) => setCrops(p => p.filter(x => x !== c));

  const save = async () => {
    setSaving(true);
    try {
      const res = await fetch(
        `${FIREBASE_URL}/${apBase(tenantId,farmId)}/crops.json?auth=${token}`,
        { method:"PUT", headers:{"Content-Type":"application/json"}, body:JSON.stringify(crops) }
      );
      if (!res.ok) throw new Error(`Save failed: ${res.status}`);
      onSave(crops);
      onClose();
    } catch(e) { setErr(e.message); }
    finally { setSaving(false); }
  };

  return (
    <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.5)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:4000}}>
      <div style={{background:"#fff",borderRadius:12,padding:28,width:520,maxHeight:"82vh",overflowY:"auto",
        boxShadow:"0 20px 60px rgba(0,0,0,0.3)",border:"1px solid #ccdda0",fontFamily:"'Barlow',sans-serif"}}>

        <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:18}}>
          <div>
            <div style={{fontFamily:"'Playfair Display',serif",fontSize:20,color:"#1a3010"}}>🌾 Manage Crops</div>
            <div style={{fontSize:12,color:"#7a9260",marginTop:3}}>Add or remove crops available for planning on this account. All new fields will have all crops eligible by default.</div>
          </div>
          <button onClick={onClose} style={{background:"none",border:"1px solid #ccdda0",borderRadius:6,padding:"4px 12px",cursor:"pointer",color:"#7a9260",fontSize:13}}>✕</button>
        </div>

        {err && <div style={{background:"#fff0f0",border:"1px solid #e08080",borderRadius:5,padding:"6px 10px",fontSize:12,color:"#c02020",marginBottom:12}}>{err}</div>}

        {/* Add new crop */}
        <div style={{display:"flex",gap:8,marginBottom:16}}>
          <input value={newCrop} onChange={e=>{setNewCrop(e.target.value);setErr("");}}
            onKeyDown={e=>e.key==="Enter"&&add()}
            placeholder="Enter crop name…"
            style={{flex:1,border:"1px solid #2a4030",borderRadius:5,padding:"7px 10px",fontSize:13,
              color:"#1a3010",fontFamily:"inherit",outline:"none",background:"#f8fbf5"}}/>
          <button onClick={add} style={{background:"#2a7a18",color:"#fff",border:"none",borderRadius:5,
            padding:"7px 18px",fontSize:13,fontWeight:700,cursor:"pointer",fontFamily:"inherit",whiteSpace:"nowrap"}}>
            + Add Crop
          </button>
        </div>

        {/* Crop list */}
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:6,marginBottom:20}}>
          {crops.map(c => (
            <div key={c} style={{display:"flex",alignItems:"center",justifyContent:"space-between",
              background:"#f0f8e8",border:"1px solid #b8d8a0",borderRadius:5,padding:"6px 10px"}}>
              <span style={{fontSize:13,color:"#1a4010",fontWeight:600}}>{c}</span>
              <button onClick={()=>remove(c)} style={{background:"none",border:"none",color:"#c04040",
                cursor:"pointer",fontSize:16,lineHeight:1,padding:"0 4px",fontFamily:"inherit"}}>×</button>
            </div>
          ))}
          {crops.length === 0 && <div style={{gridColumn:"1/-1",textAlign:"center",color:"#9aaa80",fontSize:13,padding:20}}>No crops added yet.</div>}
        </div>

        <div style={{display:"flex",gap:8,justifyContent:"flex-end",borderTop:"1px solid #e0eccc",paddingTop:16}}>
          <button onClick={onClose} style={{background:"#f8fbf5",border:"1px solid #ccdda0",borderRadius:6,padding:"7px 18px",fontSize:13,cursor:"pointer",color:"#7a9260",fontFamily:"inherit"}}>Cancel</button>
          <button onClick={save} disabled={saving} style={{background:saving?"#8ab870":"#2a7a18",border:"none",borderRadius:6,padding:"7px 22px",fontSize:13,color:"#fff",fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>
            {saving?"Saving…":"Save Crops"}
          </button>
        </div>
      </div>
    </div>
  );
}
